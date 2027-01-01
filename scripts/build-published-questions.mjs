#!/usr/bin/env node
// 公開ボタン（.github/workflows/publish-questions.yml）から呼ばれる変換処理。
// シートのCSVを読み、①②のチェックと③の自動検査に合格した問題だけを
// data/published/questions.csv に書き出す。生徒の問題ページはこのファイルを読む。
//
// 使い方:
//   node scripts/build-published-questions.mjs --sheet sheet.csv [--out data/published] [--dry-run]
//        [--allow-decrease] [--carryover data/published/carryover.json] [--report report.md] [--today YYYY-MM-DD]
//
// ルール（設計書「問題公開ルート再設計」）:
// - シートに check1_answer / check2_content 列が無い間は、公開中と同じ内容の行だけを継続する。
//   新しい問題・内容を変えた問題は①②が確認できないため公開しない（チェック待ち）。
// - 列がある場合は、①②の両方がOKの行だけを公開する。どちらかが「保留」なら非公開にする。
// - チェックした後に問題の中身が変わったのに checked_at が同じなら「要再チェック」。前回公開した内容を残す。
// - ③は worker.js と同じ検査関数で1行ずつ確認し、不合格の行だけを見送る（他の行は公開する）。
// - 公開中の問題が大きく減るときは止める（--allow-decrease で解除）。
// - 公開中の問題の掲載順は前回のまま。新しい問題は末尾に足す。
// - row_mode 列がある場合（新DBを読むとき。scripts/fetch-new-db.mjs が付ける）は行ごとに判定する。
//   legacy＝移行済みの問題（公開中と同じ内容なら継続）、hold＝新DBで取り下げた問題（非公開）、
//   check＝下書きタブの問題（①②とstatusで判定）。
//   check の行は status が「①②OK」で、①②が両方OK、checked_at が入っているときだけ公開する。
//   公開中の移行済みの問題と同じIDの行が下書きタブにあれば「修正版」とみなし、上の条件がそろったときだけ
//   元の行より優先する。チェック前の修正版は使わない。元の行が取り下げ（hold）なら取り下げが優先。
// - --only-priority（重要度だけ更新）は、公開中の問題の★だけを新DBの値にする。
//   問題の追加・取り下げ・内容の変更はせず、新DBの★が空の問題は公開中の値を残す。
// - 継続リスト（carryover.json）に載っている問題は、シートに無くても前回の内容のまま公開を続ける。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const BASE_COLUMNS = ['question_id','version','subject','grade','unit_major','unit_minor','question_type','question_text','choice_a','choice_b','choice_c','choice_d','correct_answer','explanation','source_url'];
const CONTENT_COLUMNS = BASE_COLUMNS.filter(c => c !== 'question_id' && c !== 'version');
const OK_VALUES = new Set(['OK','ok','Ok','TRUE','true','✓','○']);
const HOLD_VALUES = new Set(['保留','HOLD','hold','NG','ng']);

export function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') {
      if (cell) throw Error('CSVの引用符が不正です');
      quoted = true;
    } else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\r' || c === '\n') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); if (row.some(x => x !== '')) rows.push(row);
      row = []; cell = '';
    } else cell += c;
  }
  if (quoted) throw Error('CSVの引用符が閉じていません');
  row.push(cell); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}

const quote = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
// 見出し行は引用符なし（worker.js が見出しを文字列のまま照合するため）。データ行はすべて引用符で囲む。
export const toCsv = (header, rows) => [header.join(','), ...rows.map(r => r.map(quote).join(','))].join('\n') + '\n';

export function fingerprint(rec) {
  return crypto.createHash('sha256').update(JSON.stringify(CONTENT_COLUMNS.map(c => rec[c] ?? ''))).digest('hex').slice(0, 16);
}

let workerApi;
export async function loadWorkerValidator() {
  if (workerApi) return workerApi;
  const src = fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
  workerApi = await import('data:text/javascript;base64,' + Buffer.from(src + '\nexport {parsePublicCsv as __parsePublicCsv, PUBLIC_HEADER as __PUBLIC_HEADER, MAX_PUBLIC_CSV_CHARS as __MAX_PUBLIC_CSV_CHARS};').toString('base64'));
  return workerApi;
}

// ③ 表示チェック: worker.js が公開時に使うのと同じ検査を1行ずつ行う。
function checkRow(api, header, cells) {
  try { api.__parsePublicCsv(toCsv(header, [cells])); return null; }
  catch (e) { return String(e && e.message || e); }
}

// 重要度だけ更新：公開中の行の15列と順序・監査台帳は一切変えず、16列目の★だけを入れる。
export async function buildPriorityOnly({sheetCsv, previousCsv, ledger = {schema: 1, questions: {}}}) {
  const api = await loadWorkerValidator();
  const [head = [], ...rows] = parseCsv(sheetCsv);
  const col = Object.fromEntries(head.map((h, i) => [h.trim(), i]));
  if (!('question_id' in col) || !('priority' in col) || !('source_tab' in col)) throw Error('重要度だけの更新は新DB専用です（重要度の列がありません）');
  const old = previousCsv ? parseCsv(previousCsv).slice(1) : [];
  if (!old.length) throw Error('重要度だけの更新には公開中の問題ファイルが必要です');
  const star = new Map(), duplicate = new Set();
  for (const r of rows) {
    const id = (r[col.question_id] ?? '').trim(), v = (r[col.priority] ?? '').trim();
    if (!id) continue;
    if (star.has(id)) duplicate.add(id);
    star.set(id, /^[123]$/.test(v) ? v : '');
  }
  const N = BASE_COLUMNS.length, count = {};
  let updated = 0, blank = 0, notFound = 0;
  const out = old.map(r => {
    const id = r[0], before = r[N] ?? '', next = duplicate.has(id) ? '' : star.get(id) ?? '';
    if (!star.has(id)) notFound++; else if (!next) blank++;
    const value = next || before;
    if (value !== before) updated++;
    const s = count[r[2]] ??= {'1': 0, '2': 0, '3': 0, '': 0};
    s[value]++;
    return [...r.slice(0, N), value];
  });
  const csv = toCsv([...BASE_COLUMNS, 'priority'], out);
  api.__parsePublicCsv(csv);
  if (out.length !== old.length || out.some((r, i) => BASE_COLUMNS.some((_, c) => r[c] !== old[i][c]))) throw Error('重要度だけの更新の不変条件違反：問題の内容または順序が変わりました');
  const size = {chars: csv.length, limit: api.__MAX_PUBLIC_CSV_CHARS};
  size.percent = Math.round(size.chars / size.limit * 100);
  size.blocked = size.chars > size.limit;
  return {csv, ledger, report: {priorityOnly: true, total: out.length, updated, blank, notFound, duplicate: [...duplicate].filter(id => old.some(r => r[0] === id)).length, count, size, blocked: size.blocked, changed: csv !== previousCsv}};
}

export function renderPriorityReport(r, {dryRun}) {
  return [`# 重要度（★）だけ更新の結果（${dryRun ? '確認だけ・サイトは変わりません' : '公開'}）`, '',
    ...(r.size.blocked ? ['**止めました：** 公開データの大きさがサイトの上限を超えます。', ''] : []),
    `- 公開中の問題：${r.total} 問（追加・取り下げ・内容の変更なし）`,
    `- ★を入れる・変える：${r.updated} 問`,
    `- 新DBの★が空か読めない：${r.blank} 問 ／ 新DBに見つからない：${r.notFound} 問 ／ 新DBでIDが重複：${r.duplicate} 問（公開中の値のまま）`,
    `- 公開データの大きさ：${r.size.chars.toLocaleString('en-US')} 字（上限の${r.size.percent}%）`, '',
    '| 教科 | ★★★ | ★★ | ★ | なし |', '| --- | --- | --- | --- | --- |',
    ...Object.entries(r.count).map(([s, c]) => `| ${s} | ${c['3']} | ${c['2']} | ${c['1']} | ${c['']} |`)].join('\n') + '\n';
}

const REASON_JA = {
  'Bad public question': '必須項目（ID・問題文・教科・学年・単元）が空か、IDが重複しています',
  'Bad public answer or missing audit fields': '選択肢が4つそろっていない・重複している、正答が選択肢にない、解説か出典が空、または4択ではありません',
  'Unmapped published history grade': '社会・歴史の学年が中1〜中3のどれにも当てはまりません',
  'Bad public question row': '列の数が合いません',
  'Bad public true/false question': '〇✖問題の形が正しくありません（選択肢Aは〇・Bは✖・C/Dは空、正答はAかB、解説と出典が必要）',
};
const reasonJa = r => REASON_JA[r] || r;

// 公開中の移行済みの問題（教科タブの legacy 行）と、同じIDの下書きタブの行（修正版）の組を探す。
// use＝元の行の代わりに修正版を判定に使う。
function findRevisions(rows, {get, previous, ledger}) {
  const originals = new Map(), revisions = new Map();
  for (const cells of rows) {
    const id = get(cells, 'question_id'), mode = get(cells, 'row_mode');
    if (!previous.has(id)) continue;
    if (mode !== 'check') { if (!originals.has(id)) originals.set(id, {cells, mode}); continue; }
    const original = originals.get(id);
    if (!original || original.mode !== 'legacy' || revisions.has(id)) continue;
    const c1 = get(cells, 'check1_answer'), c2 = get(cells, 'check2_content'), status = get(cells, 'status');
    const ready = OK_VALUES.has(c1) && OK_VALUES.has(c2) && status === '①②OK' && get(cells, 'checked_at') !== '';
    // 修正版をすでに公開したあとの「保留」は、ほかの下書きの問題と同じく取り下げとして扱う。
    const held = HOLD_VALUES.has(c1) || HOLD_VALUES.has(c2) || status === '保留';
    const live = (ledger.questions[id]?.checked_at ?? 'legacy') !== 'legacy';
    revisions.set(id, {original: original.cells, draft: cells, use: ready || (held && live)});
  }
  return revisions;
}

export async function buildPublished({sheetCsv, previousCsv = null, ledger = {schema: 1, questions: {}}, allowDecrease = false, carryover = [], onlyNewFourChoice = false, onlyNewTrueFalse = false, expectedAdditions = null, today = new Date().toISOString().slice(0, 10)}) {
  if (onlyNewFourChoice && onlyNewTrueFalse) throw Error('「新規四択だけ追加」と「新規〇✖だけ追加」は同時に使えません');
  // 新規追加専用モード：形式と出所のタブの両方で絞り、既公開の行には触らない。
  const only = onlyNewFourChoice ? {name: '四択', type: '4択', tab: '10｜新規作問下書き'} : onlyNewTrueFalse ? {name: '〇✖', type: '〇✖', tab: '11｜〇✖下書き'} : null;
  const api = await loadWorkerValidator();
  const rows = parseCsv(sheetCsv);
  if (!rows.length) throw Error('シートが空です');
  const head = rows[0].map(h => h.trim());
  const col = Object.fromEntries(head.map((h, i) => [h, i]));
  const missing = BASE_COLUMNS.filter(c => !(c in col));
  if (missing.length) throw Error('シートに必要な列がありません: ' + missing.join(', '));
  const hasPriority = 'priority' in col;
  const perRow = 'row_mode' in col;
  const checkMode = perRow || 'check1_answer' in col || 'check2_content' in col;
  if (checkMode && !('check1_answer' in col && 'check2_content' in col)) throw Error('check1_answer と check2_content の列は両方必要です');
  const carry = new Set(carryover);

  const prevRows = previousCsv ? parseCsv(previousCsv) : [];
  const prevHead = prevRows[0] || [];
  if (only && (!perRow || !('source_tab' in col) || !prevRows.length || !prevRows.slice(1).length)) throw Error(only.name + 'の新規追加のみは新DBと既存公開ファイルが必要です');
  if (expectedAdditions !== null && (!Number.isSafeInteger(expectedAdditions) || expectedAdditions < 0)) throw Error('想定追加件数は0以上の整数にしてください');
  const prevHasPriority = prevHead.length === BASE_COLUMNS.length + 1;
  // 新DBからの公開では、★の列は「重要度だけ更新」で一度入れてから同期する（ほかの公開範囲で全問が更新扱いにならないように）。
  const outHasPriority = only || (perRow && prevRows.length) ? prevHasPriority : (hasPriority || prevHasPriority);
  const outHeader = outHasPriority ? [...BASE_COLUMNS, 'priority'] : [...BASE_COLUMNS];
  const fit = cells => outHasPriority ? [...cells.slice(0, BASE_COLUMNS.length), cells[BASE_COLUMNS.length] ?? ''] : cells.slice(0, BASE_COLUMNS.length);
  const previous = new Map(prevRows.slice(1).map(c => [c[0], fit(c)]));

  const nextLedger = {schema: 1, questions: {}};
  const out = [], seen = new Set();
  // 新規追加専用モードでは、既公開の行と監査台帳を一切置換・取り下げしない。
  if (only) {
    out.push(...previous.values());
    nextLedger.questions = {...ledger.questions};
  }
  const report = {added: [], updated: [], unchanged: 0, held: [], keptOld: [], skipped: [], waiting: 0, continued: 0, removed: [], carried: [], excluded: [], preserved: only ? previous.size : 0};
  const get = (cells, name) => (cells[col[name]] ?? '').trim();

  const revisions = perRow && !only ? findRevisions(rows.slice(1), {get, previous, ledger}) : new Map();

  for (const [n, cells] of rows.slice(1).entries()) {
    const line = n + 2;
    const revision = revisions.get(get(cells, 'question_id'));
    if (revision && revision.use && cells === revision.original) continue;
    if (revision && !revision.use && cells === revision.draft) {
      report.skipped.push({line, id: get(cells, 'question_id'), reason: '修正版の①②チェックがそろっていないため、まだ使いません（公開中の内容は変わりません）'});
      continue;
    }
    const rec = Object.fromEntries(BASE_COLUMNS.map(c => [c, cells[col[c]] ?? '']));
    const id = rec.question_id.trim();
    if (!id) { report.skipped.push({line, id: '(IDなし)', reason: '問題IDが空です'}); continue; }
    if (seen.has(id)) { report.skipped.push({line, id, reason: '同じ問題IDがシートに2回以上あります'}); continue; }
    seen.add(id);
    const prev = previous.get(id);
    if (only && prev) { report.unchanged++; continue; }
    if (only && (rec.question_type !== only.type || get(cells, 'source_tab') !== only.tab || get(cells, 'row_mode') !== 'check')) {
      // ほかの形式・ほかのタブ・移行候補は今回の追加対象外。形式と出所の両方で絞る。
      report.excluded.push({line, id, reason: `新規${only.name}追加のみの対象外`});
      continue;
    }
    const keep = reason => {
      if (prev) { out.push(prev); report.keptOld.push({line, id, reason}); if (ledger.questions[id]) nextLedger.questions[id] = ledger.questions[id]; }
      else report.skipped.push({line, id, reason});
    };
    const candidate = [...BASE_COLUMNS.map(c => rec[c]), ...(outHasPriority ? [(hasPriority && get(cells, 'priority')) || (perRow || !hasPriority ? prev?.[BASE_COLUMNS.length] ?? '' : '')] : [])];
    const fp = fingerprint(rec);

    const mode = perRow ? get(cells, 'row_mode') : (checkMode ? 'check' : 'legacy');
    if (mode === 'hold') {
      if (prev) report.held.push({line, id, reason: '新DBで取り下げ（status が PUBLIC 以外、または publish_flag が FALSE）のため非公開にしました'});
      continue;
    }
    if (mode !== 'check' && mode !== 'legacy') { report.skipped.push({line, id, reason: 'row_mode が不明です: ' + mode}); continue; }
    if (mode === 'check') {
      const c1 = get(cells, 'check1_answer'), c2 = get(cells, 'check2_content');
      const status = 'status' in col ? get(cells, 'status') : null;
      if (HOLD_VALUES.has(c1) || HOLD_VALUES.has(c2) || status === '保留') {
        if (prev) report.held.push({line, id, reason: '①または②が保留のため非公開にしました'});
        continue;
      }
      const checkedAtMissing = perRow && !get(cells, 'checked_at');
      if (!OK_VALUES.has(c1) || !OK_VALUES.has(c2) || (status !== null && status !== '①②OK') || checkedAtMissing) {
        if (prev) { out.push(prev); report.continued++; if (ledger.questions[id]) nextLedger.questions[id] = ledger.questions[id]; }
        else report.waiting++;
        continue;
      }
      const checkedAt = 'checked_at' in col ? get(cells, 'checked_at') : '';
      const led = ledger.questions[id];
      if (led && led.checked_at === checkedAt && led.fingerprint !== fp) {
        keep('チェック後に問題の中身が変わっています（要再チェック）。checked_at を更新すると公開されます');
        continue;
      }
      const problem = checkRow(api, outHeader, candidate);
      if (problem) { keep('③表示チェック不合格：' + reasonJa(problem)); continue; }
      nextLedger.questions[id] = {fingerprint: fp, checked_at: checkedAt, checked_by: 'checked_by' in col ? get(cells, 'checked_by') : ''};
    } else {
      // チェック列が無い間：①②を確認できないので、公開中と同じ内容の行だけを継続する。
      if (!prev) { report.waiting++; continue; }
      const same = BASE_COLUMNS.every((c, i) => (prev[i] ?? '') === rec[c]);
      if (!same) { keep('チェック列が無いため内容の変更は反映しません（①②のチェック後に公開できます）'); continue; }
      const problem = checkRow(api, outHeader, candidate);
      if (problem) { keep('③表示チェック不合格：' + reasonJa(problem)); continue; }
      nextLedger.questions[id] = ledger.questions[id] ?? {fingerprint: fp, checked_at: 'legacy', checked_by: ''};
    }
    out.push(candidate);
    if (!prev) report.added.push({line, id});
    else if (JSON.stringify(prev) !== JSON.stringify(candidate)) report.updated.push({line, id});
    else report.unchanged++;
  }
  for (const [id, prev] of previous) {
    if (only || seen.has(id)) continue;
    if (carry.has(id)) {
      out.push(prev); report.carried.push({id, reason: '継続リストにあるため前回の内容のまま公開を継続'});
      if (ledger.questions[id]) nextLedger.questions[id] = ledger.questions[id];
    } else report.removed.push({id, reason: 'シートから行がなくなりました'});
  }

  // 掲載順を守る：公開中の問題は前回の順番のまま、新しい問題はシートの順で末尾に足す。
  // （シートの並び順が変わっても、生徒に出る問題の順番は変えない）
  const prevIndex = new Map([...previous.keys()].map((id, i) => [id, i]));
  const order = row => prevIndex.has(row[0]) ? prevIndex.get(row[0]) : Infinity;
  out.sort((x, y) => order(x) - order(y));

  // 最終確認：出来上がったファイル全体を worker.js がそのまま読めること。
  const csv = toCsv(outHeader, out);
  api.__parsePublicCsv(csv);

  const lost = report.held.length + report.removed.length;
  const limit = Math.max(20, Math.floor(previous.size * 0.05));
  const blocked = previous.size > 0 && lost > limit && !allowDecrease;
  // 大きさの確認：worker.js の上限（UTF-16の文字数）を超えるファイルはサイト全体を止めるので、公開しない。
  // 「大きく減っても公開する」では解除しない。
  const size = {chars: csv.length, limit: api.__MAX_PUBLIC_CSV_CHARS};
  size.percent = Math.round(size.chars / size.limit * 100);
  size.blocked = size.chars > size.limit;
  const countBlocked = expectedAdditions !== null && report.added.length !== expectedAdditions;
  if (only) {
    report.unchanged = previous.size;
    // 最終不変条件。公開中の行は値も順序も完全一致、新規は指定した形式だけ。
    const old = prevRows.slice(1);
    if (out.length < old.length || old.some((r, i) => JSON.stringify(r) !== JSON.stringify(out[i])) || out.slice(old.length).some(r => r[6] !== only.type)) throw Error(only.name + 'のみ追加の不変条件違反：既公開行・順序または形式が変わりました');
  }
  const changed = csv !== (previousCsv ?? '');
  return {csv, ledger: nextLedger, report: {...report, total: out.length, previousTotal: previous.size, checkMode, perRow, blocked: blocked || size.blocked || countBlocked, decreaseBlocked: blocked, countBlocked, expectedAdditions, onlyNew: only?.name ?? null, size, decreaseLimit: limit, changed, today}};
}

export function renderReport(r, {dryRun}) {
  const lines = [];
  lines.push(`# 問題公開の結果（${dryRun ? '確認だけ・サイトは変わりません' : '公開'}）`, '');
  if (r.size?.blocked) lines.push(`**止めました：** 公開データが ${r.size.chars.toLocaleString('en-US')} 字になり、サイトの上限 ${r.size.limit.toLocaleString('en-US')} 字を超えます。このまま公開するとサイトの問題がすべて表示されなくなります。フォックスに上限の見直しを依頼してください。`, '');
  if (r.decreaseBlocked ?? (r.blocked && !r.size?.blocked)) lines.push(`**止めました：** 公開中の問題が ${r.held.length + r.removed.length} 問減ります（上限 ${r.decreaseLimit} 問）。シートの誤削除がないか確認してください。意図した変更なら「大きく減っても公開する」をオンにして実行し直してください。`, '');
  if (r.countBlocked) lines.push(`**止めました：** 想定追加 ${r.expectedAdditions} 問に対し、公開条件を満たす追加が ${r.added.length} 問です。件数を確認してください。`, '');
  if (r.onlyNew) lines.push(`- 対象：新DBの新規${r.onlyNew}だけ／既公開 ${r.preserved} 行の内容・順序を保持／対象外 ${r.excluded.length} 行（追加なし）`);
  lines.push(`- チェックの扱い：${r.perRow ? '新DB：移行済みの問題は公開中と同じ内容なら継続、下書きタブは status「①②OK」と①②・checked_at で判定' : r.checkMode ? 'シートの①②の列を見て判定' : 'チェック列がまだ無いため、公開中と同じ内容の問題だけを継続しました（新規・変更はチェック待ち）'}`);
  lines.push(`- 公開中の問題：${r.previousTotal} 問 → ${r.total} 問`);
  if (r.size) lines.push(`- 公開データの大きさ：${r.size.chars.toLocaleString('en-US')} 字／上限 ${r.size.limit.toLocaleString('en-US')} 字（${r.size.percent}%）${r.size.percent >= 80 && !r.size.blocked ? '　⚠ 上限の80%を超えました。早めにフォックスへ相談してください' : ''}`);
  lines.push(`- 追加：${r.added.length} 問 ／ 更新：${r.updated.length} 問 ／ 変更なし：${r.unchanged} 問`);
  lines.push(`- 非公開にした（保留）：${r.held.length} 問 ／ シートから消えた：${r.removed.length} 問`);
  lines.push(`- 前回の内容のまま継続：${r.keptOld.length} 問（要再チェック・③不合格・チェック前の変更）／ ①②未記入で公開を継続：${r.continued} 問`);
  lines.push(`- 見送り：${r.skipped.length} 問 ／ チェック待ち（新規）：${r.waiting} 問`);
  lines.push(`- 継続リストで公開を継続（新DBに未移行）：${r.carried.length} 問`, '');
  const table = (title, items, withReason = true) => {
    if (!items.length) return;
    lines.push(`## ${title}（${items.length}）`, '', withReason ? '| 行 | 問題ID | 理由 |' : '| 行 | 問題ID |', withReason ? '| --- | --- | --- |' : '| --- | --- |');
    for (const x of items.slice(0, 200)) lines.push(withReason ? `| ${x.line ?? '-'} | ${x.id} | ${x.reason} |` : `| ${x.line ?? '-'} | ${x.id} |`);
    if (items.length > 200) lines.push('', `ほか ${items.length - 200} 件`);
    lines.push('');
  };
  table('見送り（公開されません）', r.skipped);
  table('前回の内容のまま継続', r.keptOld);
  table('非公開にした', r.held);
  table('シートから消えた', r.removed);
  table('継続リストで公開を継続', r.carried);
  if (r.onlyNew) table('追加対象外（今回は追加しない）', r.excluded);
  table('追加', r.added, false);
  table('更新', r.updated, false);
  return lines.join('\n') + '\n';
}

async function main() {
  const args = process.argv.slice(2);
  const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const sheet = opt('--sheet');
  if (!sheet) { console.error('--sheet が必要です'); process.exit(2); }
  const outDir = path.resolve(opt('--out') || path.join(root, 'data/published'));
  const dryRun = args.includes('--dry-run');
  const csvPath = path.join(outDir, 'questions.csv'), ledgerPath = path.join(outDir, 'check-ledger.json');
  const previousCsv = fs.existsSync(csvPath) ? fs.readFileSync(csvPath, 'utf8') : null;
  const ledger = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) : {schema: 1, questions: {}};
  const carryoverPath = opt('--carryover');
  const carryover = carryoverPath ? JSON.parse(fs.readFileSync(carryoverPath, 'utf8')).ids : [];
  const expectedRaw = opt('--expected-additions');
  if (args.includes('--expected-additions') && (expectedRaw === undefined || !/^\d+$/.test(expectedRaw))) throw Error('想定追加件数は0以上の整数にしてください');
  const onlyPriority = args.includes('--only-priority');
  if (onlyPriority && (expectedRaw !== undefined || args.some(a => ['--only-new-four-choice', '--only-new-true-false', '--allow-decrease'].includes(a)))) throw Error('重要度だけの更新は、ほかの公開範囲・想定追加件数・「大きく減っても公開する」と同時に使えません');
  const result = onlyPriority ? await buildPriorityOnly({sheetCsv: fs.readFileSync(sheet, 'utf8'), previousCsv, ledger}) : await buildPublished({onlyNewFourChoice: args.includes('--only-new-four-choice'), onlyNewTrueFalse: args.includes('--only-new-true-false'), expectedAdditions: expectedRaw === undefined ? null : Number(expectedRaw), sheetCsv: fs.readFileSync(sheet, 'utf8'), previousCsv, ledger, allowDecrease: args.includes('--allow-decrease'), carryover, today: opt('--today')});
  const md = (onlyPriority ? renderPriorityReport : renderReport)(result.report, {dryRun});
  if (opt('--report')) fs.writeFileSync(opt('--report'), md);
  console.log(md);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${result.report.changed && !result.report.blocked}\ntotal=${result.report.total}\n`);
  if (result.report.blocked) process.exit(3);
  if (!dryRun && result.report.changed) {
    fs.mkdirSync(outDir, {recursive: true});
    fs.writeFileSync(csvPath, result.csv);
    fs.writeFileSync(ledgerPath, JSON.stringify(result.ledger, null, 1) + '\n');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error('エラー：' + (e && e.message || e)); process.exit(1); });
}
