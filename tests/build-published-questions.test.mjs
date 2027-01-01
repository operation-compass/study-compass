// Run: node --test tests/build-published-questions.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildPublished, buildPriorityOnly, renderPriorityReport, renderReport, parseCsv, toCsv, BASE_COLUMNS} from '../scripts/build-published-questions.mjs';
import {combineTabs, normalizePriority, OUT_HEADER, SUBJECT_TABS, DRAFT_TAB, TF_TAB} from '../scripts/fetch-new-db.mjs';

const H = BASE_COLUMNS;
const q = (id, over = {}) => ({question_id: id, version: 'v1', subject: '社会', grade: '中3', unit_major: '公民', unit_minor: '政治', question_type: '4択', question_text: id + 'の問題文', choice_a: 'ア', choice_b: 'イ', choice_c: 'ウ', choice_d: 'エ', correct_answer: 'ア', explanation: '解説', source_url: 'https://example.org', ...over});
const sheet = (recs, extra = []) => toCsv([...H, ...extra], recs.map(r => [...H, ...extra].map(c => r[c] ?? '')));
const ids = csv => parseCsv(csv).slice(1).map(r => r[0]);
// 公開中の問題（前回の公開ファイル）を直接作る
const live = recs => toCsv(H, recs.map(r => H.map(c => r[c] ?? '')));
const CHK = ['check1_answer', 'check2_content'];
const ok = r => ({...r, check1_answer: 'OK', check2_content: 'OK'});

test('チェック列が無い間は、公開中と同じ内容の問題だけを継続し、新規・変更は公開しない', async () => {
  const r = await buildPublished({previousCsv: live([q('A1'), q('A2'), q('A3')]), sheetCsv: sheet([q('A1'), q('A2', {explanation: 'チェック前に書き換えた解説'}), q('NEW')])});
  assert.equal(r.report.checkMode, false);
  assert.deepEqual(ids(r.csv), ['A1', 'A2']);
  assert.deepEqual(parseCsv(r.csv)[0], H);
  assert.equal(parseCsv(r.csv)[2][13], '解説');
  assert.equal(r.report.unchanged, 1);
  assert.equal(r.report.added.length, 0);
  assert.equal(r.report.updated.length, 0);
  assert.match(r.report.keptOld[0].reason, /チェック列が無いため/);
  assert.equal(r.report.waiting, 1);
  assert.deepEqual(r.report.removed.map(x => x.id), ['A3']);
});

test('チェック列が無く公開ファイルもまだ無いときは、何も公開しない', async () => {
  const r = await buildPublished({sheetCsv: sheet([q('A1'), q('A2')])});
  assert.deepEqual(ids(r.csv), []);
  assert.equal(r.report.waiting, 2);
});

test('③不合格の行だけ見送り、ほかは公開する', async () => {
  const r = await buildPublished({sheetCsv: sheet([q('A1'), q('BAD', {correct_answer: 'オ'}), q('A3', {choice_b: 'ア'}), q('A4')].map(ok), CHK)});
  assert.deepEqual(ids(r.csv), ['A1', 'A4']);
  assert.deepEqual(r.report.skipped.map(x => x.id), ['BAD', 'A3']);
  assert.match(r.report.skipped[0].reason, /③表示チェック不合格/);
});

test('同じIDが2回あれば2回目を見送る', async () => {
  const r = await buildPublished({sheetCsv: sheet([q('A1'), q('A1', {question_text: '別'})].map(ok), CHK)});
  assert.deepEqual(ids(r.csv), ['A1']);
  assert.equal(r.report.skipped[0].reason, '同じ問題IDがシートに2回以上あります');
});

test('①②が両方OKの行だけ公開し、保留は非公開、未記入の既存問題は継続する', async () => {
  const extra = ['check1_answer', 'check2_content', 'checked_by', 'checked_at'];
  const r = await buildPublished({previousCsv: live([q('OLD1'), q('OLD2')]), sheetCsv: sheet([
    q('OLD1'),
    q('OLD2', {check1_answer: '保留'}),
    q('NEW1', {check1_answer: 'OK', check2_content: 'OK', checked_by: 'オウル', checked_at: '2026-12-16'}),
    q('NEW2', {check1_answer: 'OK'}),
    q('NEW3', {check1_answer: 'TRUE', check2_content: 'TRUE'}),
  ], extra)});
  assert.deepEqual(ids(r.csv), ['OLD1', 'NEW1', 'NEW3']);
  assert.equal(r.report.continued, 1);
  assert.deepEqual(r.report.held.map(x => x.id), ['OLD2']);
  assert.equal(r.report.waiting, 1);
  assert.equal(r.ledger.questions.NEW1.checked_by, 'オウル');
});

test('チェック後に中身が変わったら前回の内容を残し、checked_at を更新すれば新しい内容を公開する', async () => {
  const extra = ['check1_answer', 'check2_content', 'checked_at'];
  const ok = {check1_answer: 'OK', check2_content: 'OK', checked_at: '2026-12-16'};
  const a = await buildPublished({sheetCsv: sheet([q('X1', ok)], extra)});
  const edited = await buildPublished({previousCsv: a.csv, ledger: a.ledger, sheetCsv: sheet([q('X1', {...ok, explanation: '書き換えた解説'})], extra)});
  assert.equal(parseCsv(edited.csv)[1][13], '解説');
  assert.match(edited.report.keptOld[0].reason, /要再チェック/);
  const rechecked = await buildPublished({previousCsv: edited.csv, ledger: edited.ledger, sheetCsv: sheet([q('X1', {...ok, explanation: '書き換えた解説', checked_at: '2026-12-17'})], extra)});
  assert.equal(parseCsv(rechecked.csv)[1][13], '書き換えた解説');
  assert.equal(rechecked.report.updated.length, 1);
});

test('公開中の問題を不合格の内容に書き換えたら、前回の内容のまま残す', async () => {
  const b = await buildPublished({previousCsv: live([q('Y1')]), sheetCsv: sheet([ok(q('Y1', {source_url: ''}))], CHK)});
  assert.deepEqual(ids(b.csv), ['Y1']);
  assert.equal(parseCsv(b.csv)[1][14], 'https://example.org');
  assert.equal(b.report.keptOld.length, 1);
});

test('公開中の問題が大きく減るときは止め、許可すれば進む', async () => {
  const many = Array.from({length: 30}, (_, i) => q('M' + i));
  const a = live(many);
  const shrunk = sheet(many.slice(0, 5));
  assert.equal((await buildPublished({previousCsv: a, sheetCsv: shrunk})).report.blocked, true);
  assert.equal((await buildPublished({previousCsv: a, sheetCsv: shrunk, allowDecrease: true})).report.blocked, false);
});

test('シートに右側の列が増えても公開ファイルは worker.js の形式のまま', async () => {
  const r = await buildPublished({sheetCsv: sheet([ok(q('Z1', {priority: '3', exam: '高校受験', set_id: 'S'}))], ['priority', 'exam', 'set_id', ...CHK])});
  assert.deepEqual(parseCsv(r.csv)[0], [...H, 'priority']);
  assert.equal(parseCsv(r.csv)[1][15], '3');
});

test('必要な列が足りないシートはエラーにする', async () => {
  await assert.rejects(buildPublished({sheetCsv: 'question_id,subject\nA,社会\n'}), /必要な列がありません/);
});

test('コマンド：確認だけではファイルを書かず、公開ではファイルとチェック台帳を書く', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-'));
  const sheetPath = path.join(dir, 'sheet.csv');
  fs.writeFileSync(sheetPath, sheet([ok(q('C1'))], CHK));
  const script = new URL('../scripts/build-published-questions.mjs', import.meta.url).pathname;
  execFileSync('node', [script, '--sheet', sheetPath, '--out', dir, '--dry-run']);
  assert.equal(fs.existsSync(path.join(dir, 'questions.csv')), false);
  execFileSync('node', [script, '--sheet', sheetPath, '--out', dir]);
  assert.deepEqual(ids(fs.readFileSync(path.join(dir, 'questions.csv'), 'utf8')), ['C1']);
  assert.ok(JSON.parse(fs.readFileSync(path.join(dir, 'check-ledger.json'), 'utf8')).questions.C1);
});

test('worker.js は公開ファイルがあればシートではなくそれを読む', async () => {
  const src = fs.readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
  const {default: worker} = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
  const published = (await buildPublished({sheetCsv: sheet([ok(q('FILE1'))], CHK)})).csv;
  const env = {ASSETS: {fetch: async req => new URL(req.url).pathname === '/data/published/questions.csv' ? new Response(published) : new Response('asset')}};
  const prior = globalThis.fetch; let sheetHits = 0;
  globalThis.fetch = async () => { sheetHits++; return new Response('should not be used', {status: 500}); };
  try {
    const res = await worker.fetch(new Request('https://study.example/api/questions.csv'), env);
    assert.equal(res.status, 200);
    assert.deepEqual(ids(await res.text()), ['FILE1']);
    assert.equal(sheetHits, 0);
  } finally { globalThis.fetch = prior; }
});

// ---- 新DB（row_mode 付き）と継続リスト ----

const subjectTab = (name, recs) => ({name, values: [[...H, 'status', 'publish_flag', 'notes'], ...recs.map(r => [...H.map(c => r[c] ?? ''), r.status ?? 'PUBLIC', r.publish_flag ?? 'TRUE', 'メモ'])]});
const DRAFT_COLS = [...H, 'formal_unit_id', 'check1_answer', 'check2_content', 'checked_by', 'checked_at', 'status', 'priority'];
const draftTab = recs => ({name: DRAFT_TAB, values: [DRAFT_COLS, ...recs.map(r => DRAFT_COLS.map(c => r[c] ?? ''))]});
const okDraft = (id, over = {}) => q(id, {check1_answer: 'OK', check2_content: 'OK', checked_by: 'オウル', checked_at: '2026-12-18', status: '①②OK', ...over});

test('新DB：教科タブは公開中と同じ内容なら継続、取り下げ行は非公開、空き行は読み飛ばす', async () => {
  const csv = combineTabs([
    subjectTab(SUBJECT_TABS[4], [q('A1'), q('A2', {status: 'HOLD'}), q('A3', {publish_flag: 'FALSE'}), q('A4', {explanation: '新DBで書き換え'}), {question_id: ''}]),
    draftTab([]),
  ]);
  assert.deepEqual(parseCsv(csv)[0], OUT_HEADER);
  const r = await buildPublished({previousCsv: live([q('A1'), q('A2'), q('A3'), q('A4')]), sheetCsv: csv});
  assert.deepEqual(ids(r.csv), ['A1', 'A4']);
  assert.equal(parseCsv(r.csv)[2][13], '解説'); // 書き換えは①②が無いので反映しない
  assert.deepEqual(r.report.held.map(x => x.id), ['A2', 'A3']);
  assert.match(r.report.keptOld[0].reason, /チェック列が無いため/);
  assert.equal(r.report.skipped.length, 0);
  assert.deepEqual(parseCsv(r.csv)[0], H); // 公開ファイルの列は15列のまま
});

test('新DB：下書きは status「①②OK」・①②OK・checked_at がそろったときだけ公開する（status保留＋チェックOKは公開しない）', async () => {
  const csv = combineTabs([subjectTab(SUBJECT_TABS[0], [q('OLD')]), draftTab([
    okDraft('D1'),
    okDraft('D2', {status: '保留'}),
    okDraft('D3', {status: '下書き'}),
    okDraft('D4', {checked_at: ''}),
    okDraft('D5', {check2_content: '保留', status: '保留'}),
    q('D6', {status: '下書き'}),
    okDraft('D7', {correct_answer: 'オ'}),
  ])]);
  const r = await buildPublished({previousCsv: live([q('OLD')]), sheetCsv: csv});
  assert.deepEqual(ids(r.csv), ['OLD', 'D1']);
  assert.deepEqual(r.report.added.map(x => x.id), ['D1']);
  assert.equal(r.report.waiting, 3); // D3, D4, D6
  assert.deepEqual(r.report.skipped.map(x => x.id), ['D7']);
  assert.equal(r.ledger.questions.D1.checked_by, 'オウル');
});

test('新DB：公開済みの下書きを保留にすると非公開、内容を変えたら checked_at 更新まで前回の内容', async () => {
  const first = await buildPublished({sheetCsv: combineTabs([draftTab([okDraft('D1'), okDraft('D2')])])});
  assert.deepEqual(ids(first.csv), ['D1', 'D2']);
  const next = await buildPublished({previousCsv: first.csv, ledger: first.ledger, sheetCsv: combineTabs([draftTab([okDraft('D1', {status: '保留'}), okDraft('D2', {explanation: '書き換え'})])])});
  assert.deepEqual(next.report.held.map(x => x.id), ['D1']);
  assert.deepEqual(ids(next.csv), ['D2']);
  assert.equal(parseCsv(next.csv)[1][13], '解説');
});

test('新DB：公開中の問題の修正版は、①②OKのときだけ教科タブの元の行より優先し、掲載順は変えない', async () => {
  const prev = live([q('A'), q('B'), q('C')]);
  const legacy = () => ({checked_at: 'legacy', checked_by: '', fingerprint: 'x'});
  const ledger = {schema: 1, questions: {A: legacy(), B: legacy(), C: legacy()}};
  const run = (drafts, over = {}) => buildPublished({sheetCsv: combineTabs([subjectTab(SUBJECT_TABS[1], over.subject ?? [q('A'), q('B'), q('C')]), draftTab(drafts)]), previousCsv: over.prev ?? prev, ledger: over.ledger ?? ledger, allowDecrease: true});
  const text = (r, id) => parseCsv(r.csv).find(x => x[0] === id)?.[7];
  const fixed = over => okDraft('B', {question_text: '直した問題文', ...over});

  const done = await run([fixed()]);
  assert.deepEqual(ids(done.csv), ['A', 'B', 'C']);
  assert.equal(text(done, 'B'), '直した問題文');
  assert.deepEqual(done.report.updated.map(x => x.id), ['B']);
  assert.equal(done.report.skipped.length, 0);
  assert.equal(done.ledger.questions.B.checked_at, '2026-12-18');

  // ①②・status・checked_at のどれかが欠けた修正版と、公開前の保留は、公開中の内容を変えない。
  for (const over of [{check1_answer: ''}, {check2_content: ''}, {status: '下書き'}, {checked_at: ''}, {check1_answer: '保留'}, {status: '保留'}]) {
    const r = await run([fixed(over)]);
    assert.equal(r.csv, prev, JSON.stringify(over));
    assert.deepEqual(r.ledger.questions, ledger.questions);
    assert.match(r.report.skipped[0].reason, /修正版/);
  }
  // ③不合格の修正版も、公開中の内容を変えない。
  const bad = await run([fixed({correct_answer: '選択肢にない'})]);
  assert.equal(bad.csv, prev);
  assert.match(bad.report.keptOld[0].reason, /③/);

  // 教科タブで取り下げた問題は、修正版が①②OKでも公開しない。
  const down = await run([fixed()], {subject: [q('A'), q('B', {publish_flag: 'FALSE'}), q('C')]});
  assert.deepEqual(ids(down.csv), ['A', 'C']);

  // 修正版を公開したあと：同じ内容なら変更なし、書き換えは checked_at 更新まで前の内容、①②を消しても前の内容、保留は非公開。
  const after = {prev: done.csv, ledger: done.ledger};
  assert.equal((await run([fixed()], after)).csv, done.csv);
  assert.equal(text(await run([fixed({question_text: '再変更'})], after), 'B'), '直した問題文');
  assert.equal(text(await run([fixed({question_text: '再変更', checked_at: '2026-12-19'})], after), 'B'), '再変更');
  assert.equal(text(await run([fixed({check1_answer: ''})], after), 'B'), '直した問題文');
  assert.deepEqual(ids((await run([fixed({check1_answer: '保留'})], after)).csv), ['A', 'C']);
});

test('新DB：教科タブにあっても公開していない問題は、下書きタブに同じIDを足しても公開しない', async () => {
  const r = await buildPublished({sheetCsv: combineTabs([subjectTab(SUBJECT_TABS[1], [q('A'), q('N')]), draftTab([okDraft('N')])]), previousCsv: live([q('A')])});
  assert.deepEqual(ids(r.csv), ['A']);
});

test('継続リストの問題はシートに無くても公開を続け、リスト外で消えた問題は数に入る', async () => {
  const prev = live([q('A1'), q('C1'), q('C2'), q('GONE')]);
  const r = await buildPublished({previousCsv: prev, sheetCsv: combineTabs([subjectTab(SUBJECT_TABS[1], [q('A1')])]), carryover: ['C1', 'C2']});
  assert.deepEqual(ids(r.csv), ['A1', 'C1', 'C2']);
  assert.deepEqual(r.report.carried.map(x => x.id), ['C1', 'C2']);
  assert.deepEqual(r.report.removed.map(x => x.id), ['GONE']);
});

test('新DB：必要な列が無いタブは止める', () => {
  assert.throws(() => combineTabs([{name: SUBJECT_TABS[0], values: [[...H]]}]), /status, publish_flag/);
  assert.throws(() => combineTabs([{name: DRAFT_TAB, values: [[...H, 'check1_answer']]}]), /check2_content/);
});

test('継続リスト（data/published/carryover.json）は公開中の問題だけを指している', () => {
  const doc = JSON.parse(fs.readFileSync(new URL('../data/published/carryover.json', import.meta.url), 'utf8'));
  const pub = new Set(ids(fs.readFileSync(new URL('../data/published/questions.csv', import.meta.url), 'utf8')));
  assert.ok(doc.ids.length > 0);
  for (const id of doc.ids) assert.ok(pub.has(id), id);
});

test('シートの並び順が変わっても、公開中の問題は前回の順番のまま、新しい問題は末尾に足す', async () => {
  const prev = live([q('A1'), q('A2'), q('A3')]);
  const csv = combineTabs([subjectTab(SUBJECT_TABS[0], [q('A3'), q('A1')]), subjectTab(SUBJECT_TABS[1], [q('A2')]), draftTab([okDraft('N2'), okDraft('N1')])]);
  const r = await buildPublished({previousCsv: prev, sheetCsv: csv, carryover: []});
  assert.deepEqual(ids(r.csv), ['A1', 'A2', 'A3', 'N2', 'N1']);
  const carried = await buildPublished({previousCsv: prev, sheetCsv: combineTabs([subjectTab(SUBJECT_TABS[0], [q('A3'), q('A1')])]), carryover: ['A2']});
  assert.deepEqual(ids(carried.csv), ['A1', 'A2', 'A3']);
});

test('公開データの大きさを報告し、サイトの上限を超えるときは「大きく減っても公開する」でも止める', async () => {
  const {renderReport} = await import('../scripts/build-published-questions.mjs');
  const small = await buildPublished({sheetCsv: sheet([ok(q('S1'))], CHK)});
  assert.equal(small.report.size.blocked, false);
  assert.equal(small.report.blocked, false);
  assert.equal(small.report.size.limit, 8 * 1024 * 1024);
  assert.equal(small.report.size.chars, small.csv.length);
  assert.match(renderReport(small.report, {dryRun: true}), /公開データの大きさ：[\d,]+ 字／上限 8,388,608 字（0%）/);
  const huge = ok(q('S2', {explanation: 'あ'.repeat(8 * 1024 * 1024)}));
  const big = await buildPublished({sheetCsv: sheet([huge], CHK), allowDecrease: true});
  assert.equal(big.report.size.blocked, true);
  assert.equal(big.report.decreaseBlocked, false);
  assert.equal(big.report.blocked, true);
  const md = renderReport(big.report, {dryRun: true});
  assert.match(md, /サイトの上限 8,388,608 字を超えます/);
  assert.doesNotMatch(md, /大きく減っても公開する/);
});

test('〇✖問題（試作）：正しい形の行は公開し、形が崩れた行は理由つきで見送る', async () => {
  const t = (id, over = {}) => q(id, {question_type: '〇✖', choice_a: '〇', choice_b: '✖', choice_c: '', choice_d: '', correct_answer: 'B', ...over});
  const r = await buildPublished({sheetCsv: sheet([q('A1'), t('TF1'), t('TF2', {choice_c: 'ほか'})].map(ok), CHK)});
  assert.deepEqual(ids(r.csv), ['A1', 'TF1']);
  assert.deepEqual(r.report.skipped.map(x => x.id), ['TF2']);
  assert.match(r.report.skipped[0].reason, /〇✖問題の形が正しくありません/);
});

test('新DB：〇✖の専用タブ「11｜〇✖下書き」も下書きと同じ条件で公開し、タブが無くても他は公開できる', async () => {
  const t = (id, over = {}) => okDraft(id, {question_type: '〇✖', choice_a: '〇', choice_b: '✖', choice_c: '', choice_d: '', correct_answer: 'A', ...over});
  const tfTab = recs => ({name: TF_TAB, values: [DRAFT_COLS, ...recs.map(r => DRAFT_COLS.map(c => r[c] ?? ''))]});
  const csv = combineTabs([draftTab([okDraft('D1')]), tfTab([t('TF1'), t('TF2', {status: '保留'}), t('TF3', {checked_at: ''})])]);
  const r = await buildPublished({sheetCsv: csv});
  assert.deepEqual(ids(r.csv), ['D1', 'TF1']);
  assert.equal(parseCsv(csv).filter(x => x[OUT_HEADER.indexOf('source_tab')] === TF_TAB).length, 3);
  const without = await buildPublished({sheetCsv: combineTabs([draftTab([okDraft('D1')])])});
  assert.deepEqual(ids(without.csv), ['D1']);
});

test('新規四択だけ追加：公開済の四択・〇✖を順序・内容・監査台帳ごと保持し、専用タブ・他形式・未監査を追加しない', async () => {
  const tf = (id, over = {}) => q(id, {question_type: '〇✖', choice_a: '〇', choice_b: '✖', choice_c: '', choice_d: '', correct_answer: 'A', ...over});
  const prev = live([q('OLD4'), tf('OLDTF1'), q('GONE'), tf('OLDTF2')]);
  const ledger = {schema: 1, questions: {OLD4: {fingerprint:'old', checked_at:'old'}, OLDTF1: {fingerprint:'tf', checked_at:'old'}}};
  const csv = combineTabs([
    subjectTab(SUBJECT_TABS[4], [q('OLD4', {status:'HOLD', explanation:'changed'})]),
    draftTab([okDraft('NEW2'), okDraft('OLDTF1', {explanation:'changed'}), okDraft('NEW1'), okDraft('BAD', {choice_c:''}), okDraft('WAIT', {checked_at:''}), okDraft('TF_IN_DRAFT', tf('TF_IN_DRAFT')), okDraft('OLDTF2', {status:'保留'})]),
    {name: TF_TAB, values: [DRAFT_COLS, ...[okDraft('NEWTF', tf('NEWTF')), okDraft('WRONG_TAB')].map(r => DRAFT_COLS.map(c => r[c] ?? ''))]},
  ]);
  const res = await buildPublished({previousCsv:prev, sheetCsv:csv, ledger, onlyNewFourChoice:true, expectedAdditions:2});
  assert.equal(res.report.blocked, false);
  assert.deepEqual(ids(res.csv), ['OLD4','OLDTF1','GONE','OLDTF2','NEW2','NEW1']);
  assert.deepEqual(parseCsv(res.csv).slice(0,5), parseCsv(prev));
  assert.deepEqual(res.report.added.map(x => x.id), ['NEW2','NEW1']);
  assert.deepEqual(res.report.excluded.map(x => x.id), ['TF_IN_DRAFT','NEWTF','WRONG_TAB']);
  assert.equal(res.report.held.length + res.report.removed.length + res.report.updated.length, 0);
  assert.deepEqual(res.ledger.questions.OLD4, ledger.questions.OLD4);
  assert.deepEqual(res.ledger.questions.OLDTF1, ledger.questions.OLDTF1);
  assert.equal(res.report.preserved, 4);
  assert.equal((await buildPublished({previousCsv:prev,sheetCsv:csv,ledger,onlyNewFourChoice:true,expectedAdditions:3})).report.countBlocked,true);
  await assert.rejects(buildPublished({sheetCsv:csv,onlyNewFourChoice:true}),/既存公開ファイルが必要/);
  await assert.rejects(buildPublished({previousCsv:prev,sheetCsv:sheet([ok(q('NEW'))],CHK),onlyNewFourChoice:true}),/新DB/);
});

test('CLI：想定件数不一致の公開も確認も停止し、既公開ファイルも台帳も変更しない', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'publish-only-'));
  const sheetPath = path.join(dir,'sheet.csv'), csvPath = path.join(dir,'questions.csv'), ledgerPath = path.join(dir,'check-ledger.json');
  try {
    const prev = live([q('OLD4')]), oldLedger = JSON.stringify({schema:1,questions:{OLD4:{fingerprint:'old',checked_at:'old'}}});
    fs.writeFileSync(csvPath,prev); fs.writeFileSync(ledgerPath,oldLedger);
    fs.writeFileSync(sheetPath,combineTabs([draftTab([okDraft('NEW')])]));
    const script = new URL('../scripts/build-published-questions.mjs', import.meta.url).pathname;
    const args=[script,'--sheet',sheetPath,'--out',dir,'--only-new-four-choice','--expected-additions'];
    assert.throws(()=>execFileSync('node',[...args,'2'],{stdio:'pipe'}),e=>e.status===3);
    assert.equal(fs.readFileSync(csvPath,'utf8'),prev);
    assert.equal(fs.readFileSync(ledgerPath,'utf8'),oldLedger);
    execFileSync('node',[...args,'1','--dry-run']);
    assert.equal(fs.readFileSync(csvPath,'utf8'),prev);
    assert.equal(fs.readFileSync(ledgerPath,'utf8'),oldLedger);
    execFileSync('node',[...args,'1']);
    assert.deepEqual(ids(fs.readFileSync(csvPath,'utf8')),['OLD4','NEW']);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('新規〇✖だけ追加：公開中の問題は順序・内容・監査台帳ごと保持し、〇✖タブの確認済みだけを足す', async () => {
  const tf = (id, over = {}) => okDraft(id, {question_type: '〇✖', choice_a: '〇', choice_b: '✖', choice_c: '', choice_d: '', correct_answer: 'A', ...over});
  const prev = live([q('OLD4'), tf('OLDTF'), q('GONE')]);
  const ledger = {schema: 1, questions: {OLDTF: {fingerprint: 'tf', checked_at: 'old'}}};
  const csv = combineTabs([
    subjectTab(SUBJECT_TABS[4], [q('OLD4', {status: 'HOLD', explanation: 'changed'})]),
    draftTab([okDraft('NEW4'), tf('TF_IN_DRAFT')]),
    {name: TF_TAB, values: [DRAFT_COLS, ...[tf('TF2'), tf('OLDTF', {explanation: 'changed'}), tf('TF1'), tf('BAD', {choice_c: 'x'}), tf('WAIT', {checked_at: ''}), tf('HOLD', {status: '保留'}), okDraft('FOUR_IN_TF')].map(r => DRAFT_COLS.map(c => r[c] ?? ''))]},
  ]);
  const opts = {previousCsv: prev, sheetCsv: csv, ledger, onlyNewTrueFalse: true};
  const res = await buildPublished({...opts, expectedAdditions: 2});
  assert.equal(res.report.blocked, false);
  assert.deepEqual(ids(res.csv), ['OLD4', 'OLDTF', 'GONE', 'TF2', 'TF1']);
  assert.deepEqual(parseCsv(res.csv).slice(0, 4), parseCsv(prev));
  assert.deepEqual(res.report.excluded.map(x => x.id), ['NEW4', 'TF_IN_DRAFT', 'FOUR_IN_TF']);
  assert.deepEqual(res.report.skipped.map(x => x.id), ['BAD']);
  assert.equal(res.report.held.length + res.report.removed.length + res.report.updated.length, 0);
  assert.deepEqual(res.ledger.questions.OLDTF, ledger.questions.OLDTF);
  assert.match(renderReport(res.report, {dryRun: true}), /対象：新DBの新規〇✖だけ/);
  assert.equal((await buildPublished({...opts, expectedAdditions: 3})).report.countBlocked, true);
  await assert.rejects(buildPublished({...opts, onlyNewFourChoice: true}), /同時に使えません/);
});

// ---- 重要度（★） ----

const STAR = '入試優先度★（暫定）';
const starTab = recs => ({name: SUBJECT_TABS[4], values: [[...H, 'status', 'publish_flag', STAR], ...recs.map(r => [...H.map(c => r[c] ?? ''), r.status ?? 'PUBLIC', 'TRUE', r.star ?? ''])]});

test('重要度：★の文字と1〜3の数字を3段階にそろえ、それ以外は空にする', () => {
  assert.deepEqual(['★', '★★', '★★★', '★★★★', '★★★★★', ' ★★ ', '1', '2.0', '3'].map(normalizePriority), ['1', '2', '3', '2', '3', '2', '1', '2', '3']);
  assert.deepEqual(['', null, undefined, 'mcq', '4', '0', '★★★★★★', '★高', '2.5', '12'].map(normalizePriority), Array(10).fill(''));
});

test('重要度だけ更新：公開中の問題の★だけを入れ、内容・順序・台帳は変えず、追加も取り下げもしない', async () => {
  const csv = combineTabs([
    starTab([q('A2', {star: '★★★★★', explanation: '新DBで書き換え'}), q('A1', {star: '★'}), q('A3', {star: 'mcq'}), q('A4', {star: '★★', status: 'HOLD'}), q('NOTLIVE', {star: '★★★'}), q('DUP', {star: '★★★'}), q('DUP', {star: '★'})]),
    draftTab([okDraft('D1', {priority: '3.0'}), okDraft('NEWD', {priority: '3'})]),
  ]);
  const prev = live(['A1', 'A2', 'A3', 'A4', 'D1', 'GONE', 'DUP'].map(id => q(id))), ledger = {schema: 1, questions: {A1: {fingerprint: 'x', checked_at: 'y'}}};
  const r = await buildPriorityOnly({previousCsv: prev, sheetCsv: csv, ledger});
  const rows = parseCsv(r.csv);
  assert.deepEqual(rows[0], [...H, 'priority']);
  assert.deepEqual(rows.map(x => x.slice(0, 15)), parseCsv(prev));
  assert.deepEqual(rows.slice(1).map(x => x[15]), ['1', '3', '', '2', '3', '', '']);
  assert.deepEqual(r.ledger, ledger);
  assert.deepEqual([r.report.updated, r.report.blank, r.report.notFound, r.report.duplicate], [4, 2, 1, 1]);
  assert.match(renderPriorityReport(r.report, {dryRun: true}), /★を入れる・変える：4 問/);
  // 2回目は変更なし。新DBの★が空になっても、公開中の値は消さない。
  assert.equal((await buildPriorityOnly({previousCsv: r.csv, sheetCsv: csv, ledger})).report.changed, false);
  const kept = await buildPriorityOnly({previousCsv: r.csv, sheetCsv: combineTabs([starTab([q('A1')])]), ledger});
  assert.equal(parseCsv(kept.csv)[1][15], '1');
});

test('重要度だけ更新：旧配信シートや、公開中のファイルが無いときは止める', async () => {
  await assert.rejects(buildPriorityOnly({previousCsv: live([q('A1')]), sheetCsv: sheet([q('A1')])}), /新DB専用/);
  await assert.rejects(buildPriorityOnly({previousCsv: null, sheetCsv: combineTabs([starTab([q('A1', {star: '★'})])])}), /公開中の問題ファイルが必要/);
});

test('新DBからの公開：★の列は「重要度だけ更新」のあとから付き、そのあと追加した問題にも★が付く', async () => {
  const csv = combineTabs([starTab([q('A1', {star: '★★★'})]), draftTab([okDraft('NEW', {priority: '2'})])]);
  const before = await buildPublished({previousCsv: live([q('A1')]), sheetCsv: csv});
  assert.deepEqual(parseCsv(before.csv)[0], H);
  assert.equal(before.report.updated.length, 0);
  const starred = (await buildPriorityOnly({previousCsv: live([q('A1')]), sheetCsv: csv})).csv;
  for (const opt of [{}, {onlyNewFourChoice: true}]) {
    const after = await buildPublished({previousCsv: starred, sheetCsv: csv, ...opt});
    assert.deepEqual(parseCsv(after.csv).slice(1).map(x => [x[0], x[15]]), [['A1', '3'], ['NEW', '2']]);
  }
});

test('コマンド：重要度だけ更新は、ほかの公開範囲や件数指定と同時に使えない', () => {
  const script = new URL('../scripts/build-published-questions.mjs', import.meta.url).pathname;
  for (const extra of [['--only-new-four-choice'], ['--allow-decrease'], ['--expected-additions', '1']])
    assert.throws(() => execFileSync('node', [script, '--sheet', '/dev/null', '--only-priority', '--dry-run', ...extra], {stdio: 'pipe'}), /同時に使えません/);
});
