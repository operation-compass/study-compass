// 毎日の本番点検（読み取りのみ）。サイトの変更・公開は一切しない。
// 失敗したら終了コード1で終わり、GitHub Actions の失敗通知で気づけるようにする。
import fs from "node:fs";

const BASE = process.env.SITE_URL || "https://shirunoera.occompass-info.workers.dev";
const CSV_PATH = process.env.PUBLISHED_CSV || "data/published/questions.csv";
const PAGES = [
  ["/", "SHIRUNOERA"],
  ["/high-school", "SHIRUNOERA"],
  ["/study.html", "SHIRUNOERA"],
  ["/select.html", "SHIRUNOERA"],
  ["/lessons.html", "SHIRUNOERA"],
  ["/study-guides.html", "SHIRUNOERA"],
];
const SLOW_MS = 10000;
const failures = [];
const lines = [];

async function get(path) {
  let last;
  for (let i = 0; i < 3; i++) {
    const t0 = Date.now();
    try {
      const res = await fetch(BASE + path, { signal: AbortSignal.timeout(30000), headers: { "cache-control": "no-cache" } });
      const body = await res.text();
      const ms = Date.now() - t0;
      if (res.status === 200) return { body, ms };
      last = new Error("HTTP " + res.status);
    } catch (e) { last = e; }
    await new Promise(r => setTimeout(r, 5000));
  }
  throw last;
}

// CSV を1行ずつ数える（引用符内の改行に対応）
function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); cell = ""; if (row.some(v => v !== "")) rows.push(row); row = []; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); if (row.some(v => v !== "")) rows.push(row); }
  const [head, ...data] = rows;
  return data.map(r => Object.fromEntries(head.map((h, j) => [h.replace(/^\uFEFF/, ""), r[j] ?? ""])));
}
const bySubject = list => list.reduce((m, q) => (m[q.subject] = (m[q.subject] || 0) + 1, m), {});

for (const [path, mark] of PAGES) {
  try {
    const { body, ms } = await get(path);
    if (!body.includes(mark)) failures.push(`${path}: 期待する文字「${mark}」がない`);
    else if (ms > SLOW_MS) failures.push(`${path}: 応答が遅い（${ms}ms）`);
    lines.push(`${path} 200 ${ms}ms`);
  } catch (e) { failures.push(`${path}: 開けない（${e.message}）`); }
}

const expected = parseCsv(fs.readFileSync(CSV_PATH, "utf8"));
const expectedSubjects = bySubject(expected);
lines.push(`main の公開ファイル: ${expected.length}問 ${JSON.stringify(expectedSubjects)}`);

try {
  const { body } = await get("/api/question-catalog.json");
  const live = JSON.parse(body).questions || [];
  const liveSubjects = bySubject(live);
  lines.push(`本番カタログ: ${live.length}問 ${JSON.stringify(liveSubjects)}`);
  if (live.length !== expected.length) failures.push(`本番カタログの問題数 ${live.length} が公開ファイル ${expected.length} と違う`);
  for (const s of Object.keys({ ...expectedSubjects, ...liveSubjects }))
    if ((liveSubjects[s] || 0) !== (expectedSubjects[s] || 0)) failures.push(`${s}: 本番 ${liveSubjects[s] || 0}問 / 公開ファイル ${expectedSubjects[s] || 0}問`);
} catch (e) { failures.push(`/api/question-catalog.json: 読めない（${e.message}）`); }

try {
  const { body } = await get("/api/questions.csv");
  const n = parseCsv(body).length;
  lines.push(`本番CSV: ${n}問`);
  if (n !== expected.length) failures.push(`本番CSVの問題数 ${n} が公開ファイル ${expected.length} と違う`);
} catch (e) { failures.push(`/api/questions.csv: 読めない（${e.message}）`); }

try {
  const { body } = await get("/api/lesson-counts.json");
  const d = JSON.parse(body);
  if (!Array.isArray(d.counts) || d.counts.length === 0) failures.push("/api/lesson-counts.json: 単元の件数が空");
  else lines.push(`単元件数: ${d.counts.length}件`);
} catch (e) { failures.push(`/api/lesson-counts.json: 読めない（${e.message}）`); }

const report = ["## 毎日の本番点検（読み取りのみ）", "", ...lines.map(l => "- " + l), "",
  failures.length ? "### NG\n" + failures.map(f => "- " + f).join("\n") : "### 結果：すべてOK"].join("\n");
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + "\n");
if (failures.length) process.exit(1);
