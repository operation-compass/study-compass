// 公開時に、学習ページ・一覧・件数の完成品を data/delivery/ に作る（エラー1102対策、2026-12-24）。
// 中身は worker.js 自身に作らせるので、その場で組み立てたものと同じになる。生成物はコミットしない。
// 使い方： node scripts/build-delivery.mjs [出力先]
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2] || 'data/delivery';
const csv = fs.readFileSync('data/published/questions.csv', 'utf8');
const src = fs.readFileSync('worker.js', 'utf8');
const api = await import('data:text/javascript;base64,' + Buffer.from(src + '\nexport {deliveryFile, guideFile, rangeFile, rangeQuestions, currentStudyQuestions, approvedOnlyHtml, UNIT_PRACTICE_SETS, DELIVERY_SUBJECTS};').toString('base64'));
// 公開ファイル以外（古い完成品や外部のシート）は決して読まない。
const env = {ASSETS: {fetch: async r => new URL(r.url).pathname === '/data/published/questions.csv' ? new Response(csv) : new Response('', {status: 404})}};
globalThis.fetch = async () => { throw Error('公開ファイル以外は読みません'); };

const q = o => '?' + new URLSearchParams(o), subjects = Object.keys(api.DELIVERY_SUBJECTS);
const setPage = id => '/study.html' + q({subject: api.UNIT_PRACTICE_SETS[id].subject, major: 'all', unit: 'all', count: '10', mode: 'normal', from: 'configure', unit_set: id});
const required = [
  '/api/question-catalog.json?display=2', '/api/question-catalog.json', '/api/lesson-counts.json', '/api/questions.csv', '/study.html',
  ...subjects.map(subject => '/study.html' + q({subject, from: 'configure'})),
  ...Object.keys(api.UNIT_PRACTICE_SETS).map(id => '/api/unit-count.json' + q({id})),
];
// 〇✖がまだない教科（404）と、10問に足りない単元セット（409）は完成品を作らず、その場の処理に任せる。
const optional = ['/tf.html', ...subjects.map(subject => '/tf.html' + q({subject})), ...Object.keys(api.UNIT_PRACTICE_SETS).map(setPage)];

fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(out, {recursive: true});
let files = 0, bytes = 0;
for (const [list, must] of [[required, true], [optional, false]]) for (const p of list) {
  const url = new URL('https://study.example' + p), file = api.deliveryFile(url);
  const res = await api.default.fetch(new Request(url), env);
  if (!must && [404, 409].includes(res.status)) continue;
  if (!file || res.status !== 200) throw Error(`完成品を作れません: ${p} (${res.status})`);
  const body = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(path.join(out, file), body);
  files++; bytes += body.length;
}
// 単元ページ：その単元と前後の単元だけの小さなファイル。1単元を開くたびに全単元のデータを読ませない。
const guides = JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json', 'utf8')).guides, isUnit = g => g.id.startsWith('SHR-JHS-U-');
for (const g of guides) {
  const file = api.guideFile(new URL('https://study.example/study-guides.html' + q({id: g.id})));
  if (!file) throw Error(`単元のIDの形が違います: ${g.id}`);
  const same = guides.filter(x => x.subject === g.subject && isUnit(x) === isUnit(g)), at = same.indexOf(g);
  const body = Buffer.from(JSON.stringify({schema: 2, release: 'ready', guides: same.slice(Math.max(0, at - 1), at + 2)}));
  fs.writeFileSync(path.join(out, file), body);
  files++; bytes += body.length;
}
// 単元ページ・範囲選択から1単元だけを解くときの問題ページ：その単元の問題だけを入れる。
const approved = api.currentStudyQuestions(csv), ranges = new Map(guides.map(g => [JSON.stringify([g.subject, ...g.path]), g]));
const seen = new Set();
for (const g of ranges.values()) {
  const file = api.rangeFile(new URL('https://study.example/study.html' + q({subject: g.subject, from: 'configure', range: JSON.stringify(g.path)})));
  if (!file || seen.has(file)) throw Error(`単元の問題ページの名前を決められません: ${g.id}`);
  seen.add(file);
  const rows = api.rangeQuestions(approved, g.subject, g.path);
  if (!rows.length) continue;
  const body = Buffer.from(api.approvedOnlyHtml(rows));
  fs.writeFileSync(path.join(out, file), body);
  files++; bytes += body.length;
}
console.log(`完成品 ${files} 件 / ${(bytes / 1048576).toFixed(1)} MB → ${out}`);
