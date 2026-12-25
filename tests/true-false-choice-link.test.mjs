// 〇✖の結果画面「四択5問」ボタン：行き先の四択が5問に足りない範囲は渡さない（2026-12-21 本番点検、2026-12-24）。
// 本番と同じ公開CSVで、行き先に5問以上あること、英語・理科・社会はボタンありを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const published = fs.readFileSync('data/published/questions.csv', 'utf8');
const api = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync('worker.js', 'utf8') + '\nexport{UNIT_PRACTICE_SETS as __sets};').toString('base64'));
const env = {ASSETS: {fetch: () => new Response('asset')}};
async function tfItems(subject, csv = published) {
  const prior = globalThis.fetch;
  globalThis.fetch = async () => new Response(csv, {status: 200});
  try {
    const r = await api.default.fetch(new Request('https://study.example/tf.html?subject=' + encodeURIComponent(subject) + '&count=5'), env);
    if (r.status === 404) return []; // その教科の〇✖がまだ公開されていない
    assert.equal(r.status, 200);
    return JSON.parse(/const all=(\[.*?\]),count=/.exec(await r.text())[1]);
  } finally { globalThis.fetch = prior; }
}
const catalog = JSON.parse(await (async () => {
  const prior = globalThis.fetch;
  globalThis.fetch = async () => new Response(published, {status: 200});
  try { return await (await api.default.fetch(new Request('https://study.example/api/question-catalog.json?display=2'), env)).text(); } finally { globalThis.fetch = prior; }
})()).questions;
test('どの教科の〇✖も、四択が5問以上ある範囲だけを渡す', async () => {
  const paths = q => q.subject === '社会' ? [[q.major, q.display_chapter, q.display_section]] : [[q.major, q.minor], [q.display_major, q.display_minor], [q.science_display_major, q.science_display_minor], q.unit_path || []];
  for (const subject of ['国語', '数学', '英語', '理科', '社会']) for (const {id, r, s} of await tfItems(subject)) {
    assert.ok(r || s, id + ' に四択5問の行き先がありません');
    if (s) { const have = new Set(catalog.map(q => q.id)); assert.ok(id.includes(s[0].slice(10)) && api.__sets[s[0]].ids.filter(i => have.has(i)).length >= 5, id); continue; }
    const n = catalog.filter(q => q.subject === subject && paths(q).some(p => r.every((v, i) => v === p[i]))).length;
    assert.ok(n >= 5, subject + JSON.stringify(r) + n);
  }
});
test('英語：同じ名前の四択が少なくても、同じ単元の四択へつなぐ', async () => {
  const all = (await tfItems('英語')).filter(q => q.id.includes('-ENG-019-') || /現在完了/.test(q.unit));
  assert.ok(all.length >= 5 && all.every(q => q.r?.at(-1) === '現在完了'), JSON.stringify(all.map(q => q.r)));
});
test('理科・社会：四択がある範囲はそのまま渡す', async () => {
  const sci = (await tfItems('理科')).filter(q => q.unit === '電力と発熱');
  assert.ok(sci.length >= 5 && sci.every(q => JSON.stringify(q.r) === JSON.stringify(['物理・電流とその利用', '電力と発熱'])));
  const soc = await tfItems('社会');
  assert.ok(soc.some(q => JSON.stringify(q.r) === JSON.stringify(['歴史', '原始・古代', '縄文時代'])));
  assert.ok(soc.every(q => Array.isArray(q.r)));
});
test('理科：〇✖と四択で分類名が違う単元も、IDの正式単元の四択へつなぐ', async () => {
  const row = 'SHR-JHS-TF-SCI-012-TEST-S01,v1,理科,中1,地学・大地の変化,地震,〇✖,震央は震源の真上の地表の点である。（テスト用）,〇,✖,,,A,〇。震央は震源の真上にある地表の点。,https://www.mext.go.jp/,2\n';
  const q = (await tfItems('理科', published.replace(/\n?$/, '\n') + row)).find(q => q.id === 'SHR-JHS-TF-SCI-012-TEST-S01');
  assert.deepEqual(q.r, ['地学', '地震']);
});
