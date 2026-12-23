// 〇✖の結果画面「四択5問」ボタン：行き先の四択が5問に足りない範囲は渡さない（2026-12-21 本番点検、2026-12-24）。
// 本番と同じ公開CSVで、数学（データの活用／場合の数と確率）はボタンなし、理科・社会はボタンありを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const csv = fs.readFileSync('data/published/questions.csv', 'utf8');
const api = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync('worker.js', 'utf8')).toString('base64'));
const env = {ASSETS: {fetch: () => new Response('asset')}};
async function tfItems(subject) {
  const prior = globalThis.fetch;
  globalThis.fetch = async () => new Response(csv, {status: 200});
  try {
    const r = await api.default.fetch(new Request('https://study.example/tf.html?subject=' + encodeURIComponent(subject) + '&count=5'), env);
    assert.equal(r.status, 200);
    return JSON.parse(/const all=(\[.*?\]),count=/.exec(await r.text())[1]);
  } finally { globalThis.fetch = prior; }
}
test('数学：同じ単元名の四択が5問に足りない〇✖は、四択への範囲を渡さない', async () => {
  const all = await tfItems('数学');
  assert.ok(all.length >= 5);
  assert.ok(all.every(q => q.r === null), JSON.stringify(all.map(q => q.r)));
});
test('理科・社会：四択がある範囲はそのまま渡す', async () => {
  const sci = await tfItems('理科');
  assert.ok(sci.length >= 5 && sci.every(q => JSON.stringify(q.r) === JSON.stringify(['物理・電流とその利用', '電力と発熱'])));
  const soc = await tfItems('社会');
  assert.ok(soc.some(q => JSON.stringify(q.r) === JSON.stringify(['歴史', '原始・古代', '縄文時代'])));
  assert.ok(soc.every(q => Array.isArray(q.r)));
});
