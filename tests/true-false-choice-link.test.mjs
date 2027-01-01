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
  // 2027-01-02：「現在完了進行形」の〇✖も公開されたので、それぞれ自分と同じ単元名の四択へつながることを確かめる。
  assert.ok(all.filter(q => q.unit === '現在完了').length >= 5 && all.every(q => q.r?.at(-1) === q.unit), JSON.stringify(all.map(q => q.r)));
});
test('理科・社会：四択がある範囲はそのまま渡す', async () => {
  const sci = (await tfItems('理科')).filter(q => q.unit === '電力と発熱');
  assert.ok(sci.length >= 5 && sci.every(q => JSON.stringify(q.r) === JSON.stringify(['物理・電流とその利用', '電力と発熱'])));
  const soc = await tfItems('社会');
  assert.ok(soc.some(q => JSON.stringify(q.r) === JSON.stringify(['歴史', '原始・古代', '縄文時代'])));
  // 2027-01-02：分類名で5問に届かない単元は、正式単元の四択5問（s）へつながる。s の中身が5問以上あることは最初のテストで確かめている。
  assert.ok(soc.every(q => Array.isArray(q.r) || q.s));
});
test('正式単元のどれに〇✖を足しても、分類名が違っていても、その単元の四択5問へつながる', async () => {
  const units = JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json', 'utf8')).guides.filter(g => g.id.startsWith('SHR-JHS-U-'));
  const rows = units.map(g => `SHR-JHS-TF-${g.id.slice(10)}-TEST-S01,v1,${g.subject},中1,テスト用の分類,テスト用の単元名,〇✖,${g.id} のテスト用の文。,〇,✖,,,A,〇。テスト用の解説。,https://www.mext.go.jp/,2`).join('\n');
  const items = new Map();
  for (const s of ['国語', '数学', '英語', '理科', '社会']) for (const q of await tfItems(s, published.replace(/\n?$/, '\n') + rows + '\n')) items.set(q.id, q);
  for (const g of units) {
    const q = items.get(`SHR-JHS-TF-${g.id.slice(10)}-TEST-S01`);
    assert.ok(q, g.id);
    if (q.s) assert.equal(q.s[0], g.id); else assert.deepEqual(q.r, g.id === 'SHR-JHS-U-JPN-008' ? ['語彙', '四字熟語'] : g.path, g.id);
  }
});
