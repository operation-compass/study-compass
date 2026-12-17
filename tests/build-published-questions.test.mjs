// Run: node --test tests/build-published-questions.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildPublished, parseCsv, toCsv, BASE_COLUMNS} from '../scripts/build-published-questions.mjs';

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
