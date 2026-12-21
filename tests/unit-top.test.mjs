// 単元トップ（2026-12-21・ドラフト）：英語「英単語の意味と用法」SHR-JHS-U-ENG-001。
// オウル確認済みの公開30問IDだけを固定して出す。正式単元対応表は出題元にしない。既存URLは今までどおり。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const csv = fs.readFileSync('data/published/questions.csv', 'utf8');
const api = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync('worker.js', 'utf8')).toString('base64'));
const env = {ASSETS: {fetch: () => new Response('asset')}};
const IDS = ["SC-ENG-GAP23-000001", "SC-ENG-GAP23-000007", "SC-ENG-GAP27-000001", "SC-ENG-GAP30-000170", "SC-ENG-GAP30-000217", "SC-ENG-GAP23-000002", "SC-ENG-GAP23-000010", "SC-ENG-GAP27-000002", "SC-ENG-GAP30-000181", "SHR-ENG-EXVOC-20261208-001", "SC-ENG-GAP23-000003", "SC-ENG-GAP23-000011", "SC-ENG-GAP27-000005", "SC-ENG-GAP30-000187", "SHR-ENG-EXVOC-20261208-015", "SC-ENG-GAP23-000005", "SC-ENG-GAP23-000016", "SC-ENG-GAP27-000007", "SC-ENG-GAP30-000199", "SHR-ENG-EXVOC-20261208-005", "SC-ENG-GAP23-000013", "SC-ENG-GAP23-000017", "SC-ENG-GAP27-000012", "SC-ENG-GAP30-000201", "SC-ENG-GAP30-000225", "SC-ENG-VOCPLUS-20261205-003", "SC-ENG-VOCPLUS-20261205-006", "SC-ENG-GAP27-000015", "SC-ENG-GAP30-000215", "SC-ENG-GAP30-000070"];
async function call(path, body = csv) {
  const prior = globalThis.fetch;
  globalThis.fetch = async () => new Response(body, {status: 200});
  try { const r = await api.default.fetch(new Request('https://study.example' + path), env); return {status: r.status, body: await r.text()}; }
  finally { globalThis.fetch = prior; }
}
const questionsOf = html => JSON.parse(/<script>const questions=(\[.*?\]);const socialOrder=/s.exec(html)[1]);
const study = extra => '/study.html?' + new URLSearchParams({subject: '英語', major: 'all', unit: 'all', count: '5', mode: 'normal', from: 'configure', unit_set: 'SHR-JHS-U-ENG-001', ...extra});
// 公開CSVから指定IDの行を除く（未公開・取り下げのまね）。
const without = drop => { const lines = csv.split('\n'); return lines.filter((l, i) => i === 0 || !drop.some(id => l.includes('"' + id + '"') || l.startsWith(id + ','))).join('\n'); };

test('単元トップ：公開30問と5問・10問ボタン、解説への戻り', async () => {
  const r = await call('/unit.html?id=SHR-JHS-U-ENG-001');
  assert.equal(r.status, 200);
  assert.match(r.body, /<h1>英単語の意味と用法<\/h1>/);
  assert.match(r.body, /公開問題 30問/);
  assert.match(r.body, /訳を一つ覚える前に、前後を見る/);
  assert.match(r.body, /Aya lent me a ruler/);
  assert.ok(r.body.indexOf('id="counts"') < r.body.indexOf('演習前のヒント'), '問題数ボタンが先、ヒントが後');
  assert.match(r.body, /同じ定規でも/);
  assert.equal(r.body.includes('across the bridge'), false, '固定30問の設問と同じ表現は使わない');
  assert.equal(/副詞・接続詞・前置詞の意味を問う/.test(r.body), false, 'old note removed');
  const hrefs = [...r.body.matchAll(/class="count" href="([^"]+)"/g)].map(m => new URLSearchParams(m[1].replaceAll('&amp;', '&').split('?')[1]));
  assert.deepEqual(hrefs.map(p => p.get('count')), ['5', '10']);
  for (const p of hrefs) { assert.equal(p.get('unit_set'), 'SHR-JHS-U-ENG-001'); assert.equal(p.get('subject'), '英語'); assert.equal(p.has('range'), false); }
  assert.match(r.body, /href="\/study-guides\.html\?id=SHR-JHS-U-ENG-001"/);
  for (const bad of ['', '?id=unknown', '?id=SHR-JHS-U-ENG-001&id=SHR-JHS-U-ENG-001', '?id=__proto__']) assert.equal((await call('/unit.html' + bad)).status, 404, bad);
});

test('出題：固定30問だけ。候補表や同じ単元名の別の問題は混ざらない', async () => {
  for (const count of ['5', '10']) {
    const r = await call(study({count}));
    assert.equal(r.status, 200);
    assert.deepEqual(questionsOf(r.body).map(q => q.id).sort(), [...IDS].sort());
  }
  for (const mode of ['unseen', 'wrong', 'marked']) assert.equal((await call(study({mode}))).status, 200, mode);
});

test('指定がおかしいときは出さない（範囲・分類・20問・別教科・重複）', async () => {
  const bad = [study({count: '20'}), study({count: 'all'}), study({subject: '数学'}), study({major: '英単語'}), study({unit_set: 'SHR-JHS-U-ENG-999'}),
    study() + '&range=' + encodeURIComponent(JSON.stringify(['英単語', '副詞・接続詞・前置詞'])), study() + '&classification=eng-ppg-v1', study() + '&unit_set=SHR-JHS-U-ENG-001', study() + '&practice_set=JPN-READ-SET-1'];
  for (const path of bad) assert.equal((await call(path)).status, 400, path);
});

test('公開から外れたIDは自動で減り、足りない問題数のボタンは出ない', async () => {
  const less = without(IDS.slice(0, 21));
  const top = await call('/unit.html?id=SHR-JHS-U-ENG-001', less);
  assert.match(top.body, /公開問題 9問/);
  assert.deepEqual([...top.body.matchAll(/class="count" href="[^"]*count=(\d+)/g)].map(m => m[1]), ['5']);
  assert.equal((await call(study({count: '10'}), less)).status, 409);
  const five = await call(study({count: '5'}), less);
  assert.equal(five.status, 200);
  assert.deepEqual(questionsOf(five.body).map(q => q.id).sort(), IDS.slice(21).sort());
  const none = await call('/unit.html?id=SHR-JHS-U-ENG-001', without(IDS.slice(0, 26)));
  assert.match(none.body, /準備中/);
  assert.equal(/class="count"/.test(none.body), false);
});

test('既存URLは今までどおり（英語の全問・旧範囲・解説の範囲リンク）', async () => {
  const all = questionsOf((await call('/study.html?' + new URLSearchParams({subject: '英語', major: 'all', unit: 'all', count: '5', mode: 'normal', from: 'configure'}))).body);
  assert.ok(all.length > 1000 && all.every(q => q.subject === '英語'));
  const p = new URLSearchParams({subject: '英語', major: 'all', unit: 'all', count: '5', mode: 'normal', from: 'configure'}); p.append('range', JSON.stringify(['英単語', '副詞・接続詞・前置詞']));
  const old = await call('/study.html?' + p);
  assert.equal(old.status, 200);
  assert.equal(questionsOf(old.body).length, all.length);
});
