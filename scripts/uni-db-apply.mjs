// 大学DB（非公開保存試験シート）に、レビュー済みの変更ファイルだけを書き込む。
// - 本番サイトとは無関係（デプロイ・公開はしない）。
// - リポジトリは公開なので、ログには問題文などシートの中身を出さない（ID・列名・変更値だけ）。
// - 行は行番号ではなくキー列（question_id など）で探す。書く前に「今の値」が expect と一致するか確かめ、
//   1つでも違えば何も書かずに止まる。
// - 公開承認・権利・監査チェックの列は書き換えない（編集長の判断事項）。
// - 問題文など中身を含む変更は、非公開のシート（private_payload）に置き、リポジトリには番号と指紋（sha256）だけを書く。
//   その変更の値はログに出さない。
import fs from 'node:fs';
import crypto from 'node:crypto';

export const UNI_DB_ID = '1uUYwwGNB4FRSS_46wGP-EJttaIya-A09XCNLoA1EuKA';
export const ALLOWED_TABS = ['HOME', 'UNIT_MASTER', 'QUESTION_MASTER', 'OPERATION_LOG'];
export const PROTECTED_COLUMNS = ['publish_approved', 'rights_status', 'check_1', 'check_2', 'check_3', '公開承認'];
const norm = v => (v === null || v === undefined) ? '' : String(v).trim();

export function colLetter(i) { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

export function validateChangeFile(cf) {
  const err = [];
  if (!/^UNIDB-\d{8}-[A-Z0-9-]+$/.test(cf.operation_id || '')) err.push('operation_id は UNIDB-YYYYMMDD-名前 の形にしてください');
  if (!cf.description) err.push('description がありません');
  if (!cf.approved_by) err.push('approved_by（誰の承認か）がありません');
  if (!Array.isArray(cf.changes) || cf.changes.length === 0) err.push('changes が空です');
  if (cf.private_payload && (!/^[A-Za-z0-9_-]{20,}$/.test(cf.private_payload.sheet_id || '') || !/^[0-9a-f]{64}$/.test(cf.private_payload.sha256 || ''))) err.push('private_payload には sheet_id と sha256（64桁）が必要です');
  for (const [i, c] of (cf.changes || []).entries()) {
    const at = `changes[${i}]`;
    if (!ALLOWED_TABS.includes(c.tab)) err.push(`${at}: タブ「${c.tab}」は対象外`);
    if (!['add_column', 'set', 'append_row'].includes(c.type)) err.push(`${at}: type「${c.type}」は対象外`);
    if (c.type === 'add_column' && !c.column) err.push(`${at}: column がありません`);
    if (c.type === 'set') {
      for (const k of ['key_column', 'key', 'column']) if (!c[k]) err.push(`${at}: ${k} がありません`);
      if (!('expect' in c) || !('value' in c)) err.push(`${at}: expect と value の両方が必要です`);
    }
    if (c.type === 'append_row' && (!c.values || typeof c.values !== 'object')) err.push(`${at}: values がありません`);
    if (c.type === 'append_row' && c.snapshot) for (const k of ['tab', 'key_column', 'key', 'into']) if (!c.snapshot[k]) err.push(`${at}: snapshot.${k} がありません`);
    const cols = c.type === 'append_row' ? Object.keys(c.values || {}) : [c.column];
    // 新しい行は「未承認・未確認」の初期値でだけ追加できる（権利は PENDING）
    const initialOk = col => c.type === 'append_row' && (['FALSE', ''].includes(norm(c.values[col]).toUpperCase()) || (col === 'rights_status' && norm(c.values[col]) === 'PENDING'));
    for (const col of cols) if (PROTECTED_COLUMNS.includes(col) && !initialOk(col)) err.push(`${at}: 列「${col}」は書き換え禁止（編集長の判断事項）`);
  }
  return err;
}

// tabs: {タブ名: 2次元配列（1行目が見出し）}。書き込み計画を作る（純粋関数）。
export function plan(cf, tabs) {
  const errors = [], adds = [], sets = [], appends = [], same = [];
  const headers = Object.fromEntries(Object.entries(tabs).map(([t, v]) => [t, (v[0] || []).map(norm)]));
  for (const c of cf.changes.filter(c => c.type === 'add_column')) {
    const h = headers[c.tab];
    if (h.includes(c.column)) { same.push(`${c.tab}: 列 ${c.column} は既にある`); continue; }
    adds.push({tab: c.tab, column: c.column, index: h.length});
    h.push(c.column);
  }
  // キー列そのものを書き換える変更（例：仮IDから正式IDへ）。書き込み後の照合や再実行では、新しい値で行を探す
  const renamed = new Map(cf.changes.filter(c => c.type === 'set' && c.column === c.key_column).map(c => [`${c.tab}\u0000${c.key_column}\u0000${norm(c.key)}`, norm(c.value)]));
  const find = (tab, keyCol, key) => {
    const h = headers[tab], rows = tabs[tab].slice(1), ki = h.indexOf(keyCol);
    if (ki < 0) return {missing: true};
    let hit = rows.map((r, i) => [r, i]).filter(([r]) => norm(r[ki]) === norm(key));
    const alias = renamed.get(`${tab}\u0000${keyCol}\u0000${norm(key)}`);
    if (hit.length === 0 && alias) hit = rows.map((r, i) => [r, i]).filter(([r]) => norm(r[ki]) === alias);
    return {hit};
  };
  const hide = (c, v) => c._private ? '（非公開）' : v;
  for (const c of cf.changes.filter(c => c.type === 'set')) {
    const h = headers[c.tab];
    const ci = h.indexOf(c.column), f = find(c.tab, c.key_column, c.key);
    if (f.missing) { errors.push(`${c.tab}: キー列 ${c.key_column} がない`); continue; }
    if (ci < 0) { errors.push(`${c.tab}: 列 ${c.column} がない`); continue; }
    const hit = f.hit;
    if (hit.length !== 1) { errors.push(`${c.tab}: ${c.key_column}=${c.key} の行が ${hit.length} 件（1件であるべき）`); continue; }
    const [row, i] = hit[0], cur = norm(row[ci]);
    if (cur === norm(c.value)) { same.push(`${c.tab} ${c.key} ${c.column}: 既に ${hide(c, norm(c.value))}`); continue; }
    if (cur !== norm(c.expect)) { errors.push(`${c.tab} ${c.key} ${c.column}: 今の値「${hide(c, cur)}」が expect「${hide(c, norm(c.expect))}」と違う`); continue; }
    sets.push({tab: c.tab, key: c.key, column: c.column, from: hide(c, cur), value: c.value, shown: hide(c, c.value), range: `'${c.tab}'!${colLetter(ci)}${i + 2}`});
  }
  for (const c of cf.changes.filter(c => c.type === 'append_row')) {
    const h = headers[c.tab], rows = tabs[c.tab].slice(1);
    for (const k of Object.keys(c.values)) if (!h.includes(k)) errors.push(`${c.tab}: 追記先に列 ${k} がない`);
    // 重複の確認に使う列（既定は先頭列。単元表のように先頭列が共通の表では key_column を指定する）
    const idCol = c.key_column || h[0], idIdx = h.indexOf(idCol), idVal = norm(c.values[idCol]);
    if (idIdx < 0 || !idVal) { errors.push(`${c.tab}: 追記行の確認用の列 ${idCol} が空かない`); continue; }
    if (rows.some(r => norm(r[idIdx]) === idVal)) { same.push(`${c.tab}: ${idVal} は既に記録済み`); continue; }
    const values = {...c.values};
    if (c.snapshot) {
      // 版を上げる前の行を、そのまま記録に残す（中身はシートの中だけに書き、ログには出さない）
      const sn = c.snapshot, f = find(sn.tab, sn.key_column, sn.key);
      if (f.missing || f.hit.length !== 1) { errors.push(`${c.tab}: 保全する行 ${sn.tab} ${sn.key_column}=${sn.key} が ${f.missing ? 0 : f.hit.length} 件（1件であるべき）`); continue; }
      if (!h.includes(sn.into)) { errors.push(`${c.tab}: 保全先の列 ${sn.into} がない`); continue; }
      const sh = headers[sn.tab], row = f.hit[0][0];
      if (sn.require_version !== undefined && norm(row[sh.indexOf('version')]) !== norm(sn.require_version)) { errors.push(`${c.tab}: 保全する行の version が ${norm(row[sh.indexOf('version')])}（${norm(sn.require_version)} であるべき）`); continue; }
      values[sn.into] = (sn.prefix || '') + JSON.stringify(sh.map((_, j) => row[j] === undefined || row[j] === null ? '' : row[j]));
    }
    appends.push({tab: c.tab, id: idVal, row: h.map(k => k in values ? values[k] : '')});
  }
  return {errors, adds, sets, appends, same};
}

// 追記を表ごとにまとめる（表の中の順番はそのまま）
export function groupAppends(appends) {
  const m = new Map();
  for (const a of appends) { if (!m.has(a.tab)) m.set(a.tab, []); m.get(a.tab).push(a.row); }
  return [...m.entries()];
}

export function report(cf, p, mode) {
  const L = [`## 大学DBへの書き込み（${mode}）`, '', `- 操作ID: ${cf.operation_id}`, `- 内容: ${cf.description}`, `- 承認: ${cf.approved_by}`, '',
    `列の追加 ${p.adds.length} / 値の変更 ${p.sets.length} / 記録の追記 ${p.appends.length} / 変更不要 ${p.same.length} / エラー ${p.errors.length}`, ''];
  if (p.errors.length) L.push('### エラー（何も書き込みません）', ...p.errors.map(e => '- ' + e), '');
  if (p.adds.length) L.push('### 列の追加', ...p.adds.map(a => `- ${a.tab}: ${a.column}`), '');
  if (p.sets.length) L.push('### 値の変更', ...p.sets.map(s => `- ${s.tab} ${s.key} ${s.column}: 「${s.from}」→「${s.shown}」`), '');
  if (p.appends.length) L.push('### 記録の追記', ...p.appends.map(a => `- ${a.tab}: ${a.id}`), '');
  return L.join('\n');
}

const b64url = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
async function token(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({alg: 'RS256', typ: 'JWT'}));
  const claim = b64url(JSON.stringify({iss: sa.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600}));
  const sig = b64url(crypto.createSign('RSA-SHA256').update(`${head}.${claim}`).sign(sa.private_key));
  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}`})});
  if (!res.ok) throw Error(`Googleの認証に失敗しました（${res.status}）`);
  return (await res.json()).access_token;
}
async function api(tk, path, opt = {}) {
  let res;
  // 429（1分あたりの上限）は書き込まれていないので、少し待ってやり直す（最大3回）
  for (let n = 0; ; n++) {
    res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${UNI_DB_ID}${path}`, {...opt, headers: {authorization: `Bearer ${tk}`, 'content-type': 'application/json'}});
    if (res.status !== 429 || n >= 3) break;
    console.log(`Sheets API の上限（429）。${30 * (n + 1)}秒待ってやり直します`);
    await new Promise(r => setTimeout(r, 30000 * (n + 1)));
  }
  if (res.status === 403 || res.status === 404) throw Error(`大学DBにアクセスできません（${res.status}）。大学DBをサービスアカウントのメールアドレスに「編集者」で共有してください`);
  if (!res.ok) throw Error(`Sheets API エラー（${res.status}）`);
  return res.json();
}
async function readTabs(tk) {
  const qs = ALLOWED_TABS.map(n => 'ranges=' + encodeURIComponent(`'${n}'`)).join('&');
  const body = await api(tk, `/values:batchGet?${qs}&valueRenderOption=UNFORMATTED_VALUE&majorDimension=ROWS`);
  return Object.fromEntries(body.valueRanges.map((v, i) => [ALLOWED_TABS[i], v.values || []]));
}

async function main() {
  const [file, mode = '確認だけ'] = process.argv.slice(2);
  if (!file || !file.startsWith('data/uni-db/changes/') || !file.endsWith('.json')) throw Error('変更ファイルは data/uni-db/changes/*.json を指定してください');
  const cf = JSON.parse(fs.readFileSync(file, 'utf8'));
  const bad = validateChangeFile(cf);
  if (bad.length) throw Error('変更ファイルの形式エラー:\n' + bad.join('\n'));
  const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '{}');
  if (!sa.client_email) throw Error('サービスアカウントの鍵がありません');
  const tk = await token(sa);
  if (cf.private_payload) {
    // 非公開シートのA列（1行に1つの変更をJSONで）を読み、指紋が一致するときだけ使う
    const {sheet_id, sha256} = cf.private_payload;
    const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheet_id}/values/A:A?valueRenderOption=UNFORMATTED_VALUE`, {headers: {authorization: `Bearer ${tk}`}});
    if (!r.ok) throw Error(`非公開の本文シートを読めません（${r.status}）。サービスアカウントに「閲覧者」で共有してください`);
    const lines = ((await r.json()).values || []).map(v => String(v[0] ?? '')).filter(Boolean);
    const got = crypto.createHash('sha256').update(lines.join('\n'), 'utf8').digest('hex');
    if (got !== sha256) throw Error('非公開の本文が、監査した内容と一致しません（指紋が違う）。書き込みを止めました');
    const extra = lines.map(l => ({...JSON.parse(l), _private: true}));
    const bad2 = validateChangeFile({...cf, changes: extra});
    if (bad2.length) throw Error('非公開の本文の形式エラー:\n' + bad2.join('\n'));
    cf.changes = [...extra, ...cf.changes];
    console.log(`非公開の本文：${extra.length}件（指紋一致）`);
  }
  const tabs = await readTabs(tk);
  const p = plan(cf, tabs);
  const out = s => { console.log(s); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, s + '\n'); };
  out(report(cf, p, mode));
  if (p.errors.length) process.exit(1);
  if (mode !== '書き込む') { out('\n確認だけのため、シートは変更していません。'); return; }
  if (!p.adds.length && !p.sets.length && !p.appends.length) { out('\n変更はありません（すべて反映済み）。'); return; }
  // 列の追加：グリッドが足りなければ列を増やしてから見出しを書く
  if (p.adds.length) {
    const meta = await api(tk, '?fields=sheets.properties');
    const req = [];
    for (const t of [...new Set(p.adds.map(a => a.tab))]) {
      const pr = meta.sheets.map(s => s.properties).find(x => x.title === t);
      const need = Math.max(...p.adds.filter(a => a.tab === t).map(a => a.index + 1));
      if (need > pr.gridProperties.columnCount) req.push({appendDimension: {sheetId: pr.sheetId, dimension: 'COLUMNS', length: need - pr.gridProperties.columnCount}});
    }
    if (req.length) await api(tk, ':batchUpdate', {method: 'POST', body: JSON.stringify({requests: req})});
    await api(tk, '/values:batchUpdate', {method: 'POST', body: JSON.stringify({valueInputOption: 'RAW', data: p.adds.map(a => ({range: `'${a.tab}'!${colLetter(a.index)}1`, values: [[a.column]]}))})});
  }
  // 列追加後に読み直して、値の変更を計画し直す（行の位置ずれを防ぐ）
  const p2 = plan(cf, await readTabs(tk));
  if (p2.errors.length || p2.adds.length) { out('\n列追加後の再確認でエラー:\n' + p2.errors.join('\n')); process.exit(1); }
  if (p2.sets.length) await api(tk, '/values:batchUpdate', {method: 'POST', body: JSON.stringify({valueInputOption: 'RAW', data: p2.sets.map(s => ({range: s.range, values: [[s.value]]}))})});
  // 追記は表ごとにまとめて1回で送る（1行ずつだと、Googleの1分あたりの書き込み上限に当たる）
  for (const [tab, rows] of groupAppends(p2.appends)) await api(tk, `/values/${encodeURIComponent(`'${tab}'!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {method: 'POST', body: JSON.stringify({values: rows})});
  // 書き込み後の照合
  const p3 = plan(cf, await readTabs(tk));
  if (p3.errors.length || p3.adds.length || p3.sets.length || p3.appends.length) { out('\n書き込み後の照合で不一致があります。作業を止めて確認してください。'); process.exit(1); }
  out(`\n書き込み完了・照合OK（列 ${p.adds.length}・値 ${p2.sets.length}・記録 ${p2.appends.length}）。`);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error('停止: ' + e.message); process.exit(1); });
