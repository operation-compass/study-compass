const PUBLIC_HEADER = "question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url";
const PUBLIC_URL = "https://docs.google.com/spreadsheets/d/1WFYJ-a5V1GBZzr99yglB4MUaW29z-qBze6cZ5m4cM8g/export?format=csv&gid=343531822";

// Bounded headroom for the growing approved-only publication feed.
// Limit is UTF-16 string code units (not UTF-8 bytes); keep strict parsing and fail-closed behavior.
// Measured 2026-12-20: 8,810 questions = 2.68M units, strict parse about 35 ms and 5 MB heap in Node.
// The publish build (scripts/build-published-questions.mjs) refuses a feed over this limit,
// so a publish can never take the live site down by size alone.
const MAX_PUBLIC_CSV_CHARS = 8 * 1024 * 1024;

// Published snapshot written by the manual "publish questions" workflow (data/published/questions.csv).
// Students read this file, not the live sheet. Until the first publish run creates it, fall back to the sheet.
const PUBLISHED_CSV_PATH = "/data/published/questions.csv";
async function fetchPublicFeed(env, ms) {
  try {
    const asset = await env?.ASSETS?.fetch(new Request("https://assets.local" + PUBLISHED_CSV_PATH));
    if (asset && asset.ok) {
      const text = await asset.text();
      const first = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0];
      if (first === PUBLIC_HEADER || first === PUBLIC_HEADER + ",priority") return new Response(text, {status: 200});
    }
  } catch (_) {}
  return fetch(PUBLIC_URL, { signal: AbortSignal.timeout(ms) });
}

// Read only the isolated publication tab. Never read MASTER or review sheets.
function parsePublicRows(csv) {
  const rows = []; let row = [], cell = "", quoted = false, hasEmptyRecord = false;
  // Skip ordinary text and scan only structural delimiters. Inside quoted cells,
  // commas and newlines are data, so jump straight to the next quote.
  const delimiters = /[",\r\n]/g;
  let pos = 0;
  while (pos < csv.length) {
    if (quoted) {
      const end = csv.indexOf('"', pos);
      if (end < 0) throw Error("Unclosed CSV quote");
      cell += csv.slice(pos, end);
      if (csv[end + 1] === '"') { cell += '"'; pos = end + 2; }
      else { quoted = false; pos = end + 1; }
      continue;
    }
    delimiters.lastIndex = pos;
    const match = delimiters.exec(csv);
    if (!match) { cell += csv.slice(pos); pos = csv.length; break; }
    const i = match.index, c = match[0];
    if (i > pos) cell += csv.slice(pos, i);
    pos = i + 1;
    if (c === '"') {
      if (cell) throw Error("Invalid CSV quote");
      quoted = true;
    } else if (c === ",") { row.push(cell); cell = ""; }
    else {
      if (c === "\r" && csv[pos] === "\n") pos++;
      row.push(cell);
      if (row.some(x => x !== "")) rows.push(row); else if (row.length > 1) hasEmptyRecord = true;
      row = []; cell = "";
    }
  }
  if (quoted) throw Error("Unclosed CSV quote");
  row.push(cell); if (row.some(x => x !== "")) rows.push(row); else if (row.length > 1) hasEmptyRecord = true;
  const legacy = PUBLIC_HEADER.split(",");
  if (!rows.length) throw Error("Unexpected public schema");
  const actual = rows[0].map((v,i)=>i===0?v.replace(/^\uFEFF/,""):v);
  const hasPriority = actual.length===legacy.length+1 && actual[legacy.length]==="priority";
  const header = hasPriority ? [...legacy,"priority"] : legacy;
  if (actual.length!==header.length || actual.some((v,i)=>v!==header[i])) throw Error("Unexpected public schema");
  if(rows.slice(1).some(cells=>cells.length!==header.length)) throw Error("Bad public question row");
  return {header, rows:rows.slice(1), hasPriority, hasEmptyRecord};
}
function legacyPublicCsv(csv){
  const parsed=parsePublicRows(csv);
  // 〇✖問題は四択だけを前提にした旧形式のCSVには出さない（2026-12-20）。
  const hasTf=parsed.rows.some(cells=>cells[6]===TF_TYPE);
  if(hasTf)parsed.rows=parsed.rows.filter(cells=>cells[6]!==TF_TYPE);
  // Sheet exports can contain fully empty comma-delimited rows; do not expose phantom question IDs.
  if(!hasTf&&!parsed.hasPriority&&!parsed.hasEmptyRecord)return csv;
  const escape=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  return PUBLIC_HEADER+"\n"+parsed.rows.map(cells=>cells.slice(0,15).map(escape).join(",")).join("\n")+"\n";
}
// Reviewed grade 9 reading priorities for public feed revision v1.0 (2026-12-11).
const ENGLISH_READING_V1_PRIORITY = Object.freeze({
  "SHR-ENG-INSTR-20261211-001": 2,
  "SHR-ENG-INSTR-20261211-002": 3,
  "SHR-ENG-INSTR-20261211-003": 2,
  "SHR-ENG-INSTR-20261211-004": 3,
  "SHR-ENG-INSTR-20261211-005": 2,
  "SHR-ENG-INSTR-20261211-006": 3,
  "SHR-ENG-INSTR-20261211-007": 2,
  "SHR-ENG-INSTR-20261211-008": 2,
  "SHR-ENG-INSTR-20261211-009": 3,
  "SHR-ENG-INSTR-20261211-010": 2,
  "SHR-ENG-INSTR-20261211-011": 2,
  "SHR-ENG-INSTR-20261211-012": 3,
  "SHR-ENG-INSTR-20261211-013": 3,
  "SHR-ENG-INSTR-20261211-014": 2,
  "SHR-ENG-INSTR-20261211-015": 2,
  "SHR-ENG-INSTR-20261211-016": 2,
  "SHR-ENG-INSTR-20261211-017": 3,
  "SHR-ENG-INSTR-20261211-018": 3,
  "SHR-ENG-INSTR-20261211-019": 2,
  "SHR-ENG-INSTR-20261211-020": 2,
  "SHR-ENG-INSTR-20261211-021": 2,
  "SHR-ENG-INSTR-20261211-022": 3,
  "SHR-ENG-INSTR-20261211-023": 2,
  "SHR-ENG-INSTR-20261211-024": 3,
  "SHR-ENG-INSTR-20261211-025": 3,
  "SHR-ENG-CHANGE-20261211-001": 3,
  "SHR-ENG-CHANGE-20261211-002": 3,
  "SHR-ENG-CHANGE-20261211-003": 2,
  "SHR-ENG-CHANGE-20261211-004": 2,
  "SHR-ENG-CHANGE-20261211-005": 2,
  "SHR-ENG-CHANGE-20261211-006": 3,
  "SHR-ENG-CHANGE-20261211-007": 2,
  "SHR-ENG-CHANGE-20261211-008": 2,
  "SHR-ENG-CHANGE-20261211-009": 3,
  "SHR-ENG-CHANGE-20261211-010": 2,
  "SHR-ENG-CHANGE-20261211-011": 3,
  "SHR-ENG-CHANGE-20261211-012": 2,
  "SHR-ENG-CHANGE-20261211-013": 3,
  "SHR-ENG-CHANGE-20261211-014": 3,
  "SHR-ENG-CHANGE-20261211-015": 3,
  "SHR-ENG-CHANGE-20261211-016": 2,
  "SHR-ENG-CHANGE-20261211-017": 2,
  "SHR-ENG-CHANGE-20261211-018": 2,
  "SHR-ENG-CHANGE-20261211-019": 3,
  "SHR-ENG-CHANGE-20261211-020": 2,
  "SHR-ENG-CHANGE-20261211-021": 2,
  "SHR-ENG-CHANGE-20261211-022": 3,
  "SHR-ENG-CHANGE-20261211-023": 3,
  "SHR-ENG-CHANGE-20261211-024": 2,
  "SHR-ENG-CHANGE-20261211-025": 3,
  "SHR-ENG-CHANGE-20261211-026": 2,
  "SHR-ENG-CHANGE-20261211-027": 2,
  "SHR-ENG-CHANGE-20261211-028": 3,
  "SHR-ENG-CHANGE-20261211-029": 3,
  "SHR-ENG-INFO-20261211-001": 3,
  "SHR-ENG-INFO-20261211-002": 2,
  "SHR-ENG-INFO-20261211-003": 3,
  "SHR-ENG-INFO-20261211-004": 2,
  "SHR-ENG-INFO-20261211-005": 3,
  "SHR-ENG-INFO-20261211-006": 2,
  "SHR-ENG-INFO-20261211-007": 3,
  "SHR-ENG-INFO-20261211-008": 2,
  "SHR-ENG-INFO-20261211-009": 2,
  "SHR-ENG-INFO-20261211-010": 3,
  "SHR-ENG-INFO-20261211-011": 3,
  "SHR-ENG-INFO-20261211-012": 3,
  "SHR-ENG-INFO-20261211-013": 2,
  "SHR-ENG-INFO-20261211-014": 3,
  "SHR-ENG-INFO-20261211-015": 2,
  "SHR-ENG-INFO-20261211-016": 3,
  "SHR-ENG-INFO-20261211-017": 2,
  "SHR-ENG-INFO-20261211-018": 3,
  "SHR-ENG-INFO-20261211-019": 3,
  "SHR-ENG-INFO-20261211-020": 3,
  "SHR-ENG-INFO-20261211-021": 2,
  "SHR-ENG-INFO-20261211-022": 3,
  "SHR-ENG-INFO-20261211-023": 3,
  "SHR-ENG-INFO-20261211-024": 2,
  "SHR-ENG-INFO-20261211-025": 3,
  "SHR-ENG-DATA-20261211-001": 3,
  "SHR-ENG-DATA-20261211-002": 3,
  "SHR-ENG-DATA-20261211-003": 2,
  "SHR-ENG-DATA-20261211-004": 2,
  "SHR-ENG-DATA-20261211-005": 2,
  "SHR-ENG-DATA-20261211-006": 3,
  "SHR-ENG-DATA-20261211-007": 3,
  "SHR-ENG-DATA-20261211-008": 3,
  "SHR-ENG-DATA-20261211-009": 3,
  "SHR-ENG-DATA-20261211-010": 3,
  "SHR-ENG-DATA-20261211-011": 2,
  "SHR-ENG-DATA-20261211-012": 2,
  "SHR-ENG-DATA-20261211-013": 3,
  "SHR-ENG-DATA-20261211-014": 3,
  "SHR-ENG-DATA-20261211-015": 3,
  "SHR-ENG-DATA-20261211-016": 2,
  "SHR-ENG-DATA-20261211-017": 2,
  "SHR-ENG-DATA-20261211-018": 3,
  "SHR-ENG-DATA-20261211-019": 3,
  "SHR-ENG-DATA-20261211-020": 3,
  "SHR-ENG-DATA-20261211-021": 3,
  "SHR-ENG-DATA-20261211-022": 3,
  "SHR-ENG-DATA-20261211-023": 2,
  "SHR-ENG-DATA-20261211-024": 2,
  "SHR-ENG-DATA-20261211-025": 3,
  "SHR-ENG-DATA-20261211-026": 3,
  "SHR-ENG-DATA-20261211-027": 3,
  "SHR-ENG-DATA-20261211-028": 3
});

// 〇✖問題（2026-12-20 試作）：question_type「〇✖」、選択肢は A=〇・B=✖ だけ、C・D は空、正答は A か B。
// 検査済みの〇✖は返す配列の .tf に分けて持ち、四択の一覧（学習・目録・単元APIなど）には混ぜない。
const TF_TYPE="〇✖";
function parseTfRow(q){
  const [a,b,c,d]=[q.choice_a,q.choice_b,q.choice_c,q.choice_d].map(v=>v.trim());
  const key=q.correct_answer.trim().toUpperCase();
  if(a!=="〇"||b!=="✖"||c||d||!["A","B"].includes(key)||!q.source_url.trim()||!q.explanation.trim())throw Error("Bad public true/false question");
  return {id:q.question_id,subject:q.subject,grade:q.grade,unit:q.unit_major,...socialFormalMajor(q.subject,q.unit_major),topic_name:q.unit_minor,q:q.question_text,
    answer:key==="A"?"〇":"✖",options:["〇","✖"],ex:q.explanation,format:"tf",priority:/^[123]$/.test(q.priority??"")?Number(q.priority):null};
}
function parsePublicCsv(csv) {
  const parsed=parsePublicRows(csv);
  const {header, rows}=parsed;
  const ids = new Set();
  const tf=[];
  const list=rows.map(cells => {
    if (cells.length !== header.length) throw Error("Bad public question row");
    // Header order has already been strictly validated by parsePublicRows.
    const q = {question_id:cells[0],subject:cells[2],grade:cells[3],unit_major:cells[4],unit_minor:cells[5],question_type:cells[6],question_text:cells[7],choice_a:cells[8],choice_b:cells[9],choice_c:cells[10],choice_d:cells[11],correct_answer:cells[12],explanation:cells[13],source_url:cells[14],priority:cells[15]};
    if (!q.question_id || ids.has(q.question_id) || !q.question_text || !q.subject || !q.grade || !q.unit_major || !q.unit_minor) throw Error("Bad public question");
    ids.add(q.question_id);
    if (q.question_type === TF_TYPE) { tf.push(parseTfRow(q)); return null; }
    const options = [q.choice_a,q.choice_b,q.choice_c,q.choice_d];
    const key = q.correct_answer.trim().toUpperCase();
    // 選択肢の文そのものが「A」「B」のときがある（例：B／同じ／比較できない／A で正答 A）。文が一致すればそれを正解にし、なければ A〜D を選択肢の位置と読む。
    const at = options.some(o=>o.trim()===q.correct_answer.trim()) ? -1 : ["A","B","C","D"].indexOf(key);
    const answer = at >= 0 ? options[at] : q.correct_answer;
    // Trim each choice once; retain the original strict uniqueness and answer checks.
    const a=options[0].trim(),b=options[1].trim(),c=options[2].trim(),d=options[3].trim(),correct=answer.trim();
    if (!a||!b||!c||!d||a===b||a===c||a===d||b===c||b===d||c===d||
        (correct!==a&&correct!==b&&correct!==c&&correct!==d)||!q.source_url.trim()||!q.explanation.trim()||q.question_type!=="4択") throw Error("Bad public answer or missing audit fields");
    // Grade ranges are valid in the publication schema. Do not infer a period from a range.
    const history = q.subject === "社会" && q.unit_major === "歴史";
    const rangeGrade = q.grade === "中1〜中3";
    const period = rangeGrade ? (["古代","中世","近現代"].includes(q.unit_minor) ? q.unit_minor : null) : (q.grade === "中1" ? "古代" : q.grade === "中2" ? "中世" : q.grade === "中3" ? "近現代" : null);
    const basScope=history&&socialBasPriority({id:q.question_id,subject:q.subject,field_name:q.unit_major,topic_name:q.unit_minor,grade:q.grade})!==null;
    const socialUnit = basScope ? "SC-SOC-G1-HIS-BAS" : history ? (period === "古代" ? "SC-SOC-G1-ANC" : period === "中世" ? "SC-SOC-G2-MED" : period === "近現代" ? "SC-SOC-G3-MOD" : null) : null;
    if (history && !socialUnit && !rangeGrade) throw Error("Unmapped published history grade");
    const reviewedPriority = q.subject === "英語" && cells[1] === "v1.0" && Object.hasOwn(ENGLISH_READING_V1_PRIORITY, q.question_id)
      ? ENGLISH_READING_V1_PRIORITY[q.question_id] : null;
    return { id:q.question_id, subject:q.subject, grade:q.grade,
      unit:basScope ? "歴史" : q.unit_major === "歴史" ? (period ? "歴史・" + period : "歴史") : q.unit_major,
      unit_id: socialUnit || undefined,
      ...socialFormalMajor(q.subject,q.unit_major), topic_name:q.unit_minor, q:q.question_text,
      answer, options, ex:q.explanation, priority: reviewedPriority ?? (/^[123]$/.test(q.priority ?? "") ? Number(q.priority) : null) };
  });
  const questions=tf.length?list.filter(Boolean):list;
  // 列挙しない（既存の四択の比較・JSON化に影響させない）。
  Object.defineProperty(questions,"tf",{value:tf});
  return questions;
}
// Single isolate-local memo of an already validated, exact upstream body.
// Always fetch the current export before using it. No TTL, stale fallback, or shared storage.
let studyValidatedSnapshot=null;
function currentStudyQuestions(csv){
  if(csv.length>MAX_PUBLIC_CSV_CHARS){studyValidatedSnapshot=null;throw Error("Public data too large")}
  if(studyValidatedSnapshot?.csv===csv)return studyValidatedSnapshot.questions;
  studyValidatedSnapshot=null;
  const questions=parsePublicCsv(csv);
  studyValidatedSnapshot={csv,questions};
  return questions;
}
async function addPublishedQuestions(html, env, maxQuestions = Infinity) {
  const marker = "const SOCIAL = ", from = html.indexOf(marker);
  if (from < 0) return html;
  const begin = from + marker.length, end = html.indexOf(";", begin);
  if (end < 0) return html;
  const existing = JSON.parse(html.slice(begin,end));
  if (!Array.isArray(existing)) return html;
  const upstream = await fetchPublicFeed(env, 3500);
  if (!upstream.ok) return html;
  const csv = await upstream.text();
  if (csv.length > MAX_PUBLIC_CSV_CHARS) return html;
  const incoming = parsePublicCsv(csv).slice(0, maxQuestions);
  if (!incoming.length) return html;
  const known = new Set(existing.map(x=>x.id));
  if (incoming.some(q=>known.has(q.id))) throw Error("Duplicate question ID");
  return html.slice(0,begin) + JSON.stringify([...existing,...incoming]).replace(/</g, "\\u003c").replace(/>/g, "\\u003e") + html.slice(end);
}



// Display-only snapshot of the 262 already public social questions; no private MASTER data.
// Original field_name/topic_name and question IDs remain unchanged for old links and history.
const SOCIAL_DISPLAY = {
  "SC-SOC-GEO-000015": [
    "世界と日本の姿",
    "地球儀と地図"
  ],
  "SC-SOC-GEO-000016": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-GEO-000017": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-GEO-000018": [
    "世界と日本の姿",
    "世界の姿"
  ],
  "SC-SOC-GEO-000019": [
    "世界と日本の姿",
    "地球儀と地図"
  ],
  "SC-SOC-GEO-000020": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-HIS-000022": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000024": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000027": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000029": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000031": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000036": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-GEO-000039": [
    "世界と日本の姿",
    "地球儀と地図"
  ],
  "SC-SOC-GEO-000041": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000042": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-CIV-000045": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-CIV-000048": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000049": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000050": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000051": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000052": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000053": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000054": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000055": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000057": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000059": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000061": [
    "国際社会",
    "国際社会の仕組み"
  ],
  "SC-SOC-CIV-000062": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000063": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-GEO-000065": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000066": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-HIS-000067": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000068": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000069": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000070": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000071": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000072": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000073": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000074": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000075": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000076": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000077": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000078": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000080": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000081": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000082": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000083": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000084": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000085": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000087": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000088": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000089": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000090": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000091": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000092": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000094": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000095": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000096": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000097": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000098": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000099": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000100": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000101": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000102": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000103": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000104": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000105": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000106": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000107": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000108": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000109": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000110": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000111": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000112": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000113": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000114": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000115": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000116": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000117": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000118": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000119": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000120": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000121": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000122": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000123": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000124": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000125": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000126": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000127": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000128": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000129": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000130": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000131": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000132": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000133": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000134": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000135": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000136": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000137": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000138": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000139": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000140": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000141": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000142": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000143": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000144": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000145": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000146": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000147": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000148": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000149": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000152": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000153": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000154": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000155": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000156": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000157": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000158": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000159": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000160": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000161": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000162": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000163": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000164": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000165": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000166": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000167": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000168": [
    "戦後・現代",
    "高度経済成長"
  ],
  "SC-SOC-HIS-000169": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000170": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000171": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000172": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000173": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000174": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000175": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000176": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000177": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000178": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000179": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000180": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000181": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000182": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000183": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000184": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000185": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000186": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000188": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000189": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000190": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000192": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000194": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000196": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000197": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000198": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000199": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000200": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000201": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000202": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000203": [
    "戦後・現代",
    "高度経済成長"
  ],
  "SC-SOC-GEO-000204": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000205": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000206": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000207": [
    "日本の地域的特色",
    "人口・都市"
  ],
  "SC-SOC-GEO-000208": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-CIV-000209": [
    "民主政治",
    "国会"
  ],
  "SC-SOC-CIV-000210": [
    "民主政治",
    "裁判所"
  ],
  "SC-SOC-CIV-000211": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000212": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000213": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-HIS-000214": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000215": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000216": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000217": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000218": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000220": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000221": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000223": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000224": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000225": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000226": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000227": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000228": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000230": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000231": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000232": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000233": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000234": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000235": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000236": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000237": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000238": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000239": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000240": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000241": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000242": [
    "戦後・現代",
    "高度経済成長"
  ],
  "SC-SOC-GEO-000243": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000244": [
    "世界と日本の姿",
    "地理の基礎"
  ],
  "SC-SOC-GEO-000245": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000246": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000247": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000248": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000249": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000250": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000251": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000252": [
    "世界の諸地域",
    "人口と社会"
  ],
  "SC-SOC-CIV-000253": [
    "民主政治",
    "国会"
  ],
  "SC-SOC-CIV-000254": [
    "民主政治",
    "内閣"
  ],
  "SC-SOC-CIV-000255": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-CIV-000256": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000257": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000258": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000259": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000260": [
    "持続可能な社会",
    "地球規模の課題"
  ],
  "SC-SOC-CIV-000261": [
    "経済と生活",
    "社会保障と労働"
  ],
  "SC-SOC-CIV-000262": [
    "民主政治",
    "裁判所"
  ],
  "SC-SOC-HIS-000263": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000264": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-GEO-000266": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-CIV-000267": [
    "経済と生活",
    "社会保障と労働"
  ],
  "SC-SOC-CIV-000268": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-HIS-000272": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000274": [
    "原始・古代",
    "原始・古代のまとめ"
  ],
  "SC-SOC-HIS-000275": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000279": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000283": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000284": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000288": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000289": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000290": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000291": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000292": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000293": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-GEO-000294": [
    "日本の地域的特色",
    "人口・都市"
  ],
  "SC-SOC-GEO-000295": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000296": [
    "世界の諸地域",
    "世界の産業と貿易"
  ],
  "SC-SOC-GEO-000298": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-CIV-000299": [
    "民主政治",
    "国会"
  ],
  "SC-SOC-CIV-000300": [
    "民主政治",
    "内閣"
  ],
  "SC-SOC-CIV-000301": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000302": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000303": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000304": [
    "国際社会",
    "国際協力"
  ],
  "SC-SOC-CIV-000305": [
    "国際社会",
    "国際協力"
  ],
  "SC-SOC-CIV-000306": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-CIV-000307": [
    "経済と生活",
    "社会保障と労働"
  ],
  "SC-SOC-CIV-000308": [
    "民主政治",
    "裁判所"
  ],
  "SC-SOC-HIS-000309": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000310": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000314": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000315": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000319": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000320": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000321": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000322": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-GAP10-000002": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-GAP10-000003": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-GAP10-000006": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-GAP10-000008": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-GAP10-000010": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-GAP10-000001": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-GAP10-000004": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-GAP10-000005": [
    "原始・古代",
    "平安時代"
  ]
};
const SOCIAL_CHAPTER_ORDER = {"地理":["世界と日本の姿","世界の気候と生活","世界の諸地域","日本の地域的特色","日本の諸地域","地域調査"],"歴史":["歴史の学び方","原始・古代","中世","近世","近代","二つの世界大戦","戦後・現代"],"公民":["現代社会","日本国憲法と人権","民主政治","経済と生活","国際社会","持続可能な社会"]};
// Only explicitly verified published video URLs may be registered here. None verified yet.
const PUBLISHED_EXPLANATIONS = Object.freeze({});
// Exact explicit units only. Never infer broad periods, regions or concepts from keywords.
// ID-specific reviewed mapping always takes precedence; unknown items remain visible in the review bucket.
const SOCIAL_EXACT_UNIT = Object.freeze({
  "地理 / 人口・都市": ["日本の地域的特色","人口・都市"],
  "公民 / 国民生活と財政": ["経済と生活","財政と租税"],
  "公民 / 社会保障と労働": ["経済と生活","社会保障と労働"],
  "公民 / 国際協力": ["国際社会","国際協力"],
  "公民 / 国際社会の仕組み": ["国際社会","国際社会の仕組み"],
  "公民 / 地球規模の課題": ["持続可能な社会","地球規模の課題"],
  "地理 / 自然環境": ["日本の地域的特色","自然環境"],
  "地理 / 産業": ["日本の地域的特色","産業"],
  "地理 / 中国・四国地方": ["日本の諸地域","中国・四国地方"],
  "歴史 / ヨーロッパの変化と大航海時代": ["近世","ヨーロッパの変化と大航海時代"],
  "地理 / 地図・縮尺": ["世界と日本の姿","地球儀と地図"],
  "地理 / 日本の位置と領域": ["世界と日本の姿","日本の位置と領域"],
  "地理 / 世界の姿": ["世界と日本の姿","世界の姿"],
  "地理 / 世界の気候": ["世界の気候と生活","世界の気候"],
  "地理 / アジア州": ["世界の諸地域","アジア"],
  "地理 / ヨーロッパ州": ["世界の諸地域","ヨーロッパ"],
  "地理 / 北海道地方": ["日本の諸地域","北海道"],
  "地理 / アフリカ州": ["世界の諸地域","アフリカ"],
  "歴史 / 宗教の成立と交流（古代）": ["原始・古代","宗教の成立と交流"],
  "歴史 / 宗教の成立と交流（中世）": ["中世","宗教の成立と交流"],
  "歴史 / 戦後世界と日本": ["戦後・現代","戦後世界と日本"],
  "歴史 / 欧米の近代化": ["近代","欧米の近代化"],
  "歴史 / 古代文明と交流": ["原始・古代", "古代文明と交流"],
  "歴史 / 旧石器時代": [
    "原始・古代",
    "旧石器時代"
  ],
  "歴史 / 縄文時代": [
    "原始・古代",
    "縄文時代"
  ],
  "歴史 / 弥生時代": [
    "原始・古代",
    "弥生時代"
  ],
  "歴史 / 古墳時代": [
    "原始・古代",
    "古墳時代"
  ],
  "歴史 / 飛鳥時代": [
    "原始・古代",
    "飛鳥時代"
  ],
  "歴史 / 奈良時代": [
    "原始・古代",
    "奈良時代"
  ],
  "歴史 / 平安時代": [
    "原始・古代",
    "平安時代"
  ],
  "歴史 / 律令国家の成立と大陸交流": ["原始・古代","律令国家の成立と大陸交流"],
  "歴史 / 飛鳥〜奈良時代": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "歴史 / 鎌倉時代": [
    "中世",
    "鎌倉時代"
  ],
  "歴史 / 室町時代": [
    "中世",
    "室町時代"
  ],
  "歴史 / 戦国時代": [
    "中世",
    "戦国時代"
  ],
  "歴史 / 安土桃山時代": [
    "近世",
    "安土桃山時代"
  ],
  "歴史 / 江戸時代": [
    "近世",
    "江戸時代"
  ],
  "歴史 / 幕末・開国": [
    "近代",
    "幕末・開国"
  ],
  "歴史 / 明治時代": [
    "近代",
    "明治時代"
  ],
  "歴史 / 大正時代": [
    "二つの世界大戦",
    "大正時代"
  ],
  "歴史 / 世界恐慌と戦争への道": ["二つの世界大戦","世界恐慌と戦争への道"],
  "歴史 / 日中戦争と第二次世界大戦": ["二つの世界大戦","日中戦争と第二次世界大戦"],
  "歴史 / 昭和戦前": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "歴史 / 昭和戦前・戦中": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "歴史 / 戦後の日本": [
    "戦後・現代",
    "戦後の日本"
  ],
  "歴史 / 高度経済成長": [
    "戦後・現代",
    "高度経済成長"
  ],
  "地理 / 北海道": [
    "日本の諸地域",
    "北海道"
  ],
  "地理 / 東北地方": [
    "日本の諸地域",
    "東北地方"
  ],
  "地理 / 関東地方": [
    "日本の諸地域",
    "関東地方"
  ],
  "地理 / 中部地方": [
    "日本の諸地域",
    "中部地方"
  ],
  "地理 / 近畿地方": [
    "日本の諸地域",
    "近畿地方"
  ],
  "地理 / 中国地方": [
    "日本の諸地域",
    "中国・四国地方"
  ],
  "地理 / 四国地方": [
    "日本の諸地域",
    "中国・四国地方"
  ],
  "地理 / 九州地方": [
    "日本の諸地域",
    "九州地方"
  ],
  "地理 / 沖縄地方": [
    "日本の諸地域",
    "九州地方"
  ],
  "地理 / アジア": [
    "世界の諸地域",
    "アジア"
  ],
  "地理 / ヨーロッパ": [
    "世界の諸地域",
    "ヨーロッパ"
  ],
  "地理 / アフリカ": [
    "世界の諸地域",
    "アフリカ"
  ],
  "地理 / 北アメリカ": [
    "世界の諸地域",
    "北アメリカ"
  ],
  "地理 / 南アメリカ": [
    "世界の諸地域",
    "南アメリカ"
  ],
  "地理 / オセアニア": [
    "世界の諸地域",
    "オセアニア"
  ],
  "公民 / 国会": [
    "民主政治",
    "国会"
  ],
  "公民 / 内閣": [
    "民主政治",
    "内閣"
  ],
  "公民 / 裁判所": [
    "民主政治",
    "裁判所"
  ],
  "公民 / 地方自治": [
    "民主政治",
    "地方自治"
  ],
  "公民 / 基本的人権": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "公民 / 市場経済": [
    "経済と生活",
    "市場経済"
  ],
  "公民 / 金融と経済": [
    "経済と生活",
    "金融と経済"
  ],
  "公民 / 国際連合": [
    "国際社会",
    "国際連合"
  ],
  "地理 / 人口と社会": ["世界の諸地域","人口と社会"],
  "地理 / 世界の産業と貿易": ["世界の諸地域","世界の産業と貿易"],
  "地理 / 自然災害・防災": ["日本の地域的特色","自然災害・防災"],
  "公民 / 憲法の基本原則": ["日本国憲法と人権","憲法の基本原則"],
  "公民 / 三権分立": ["民主政治","三権分立"],
  "歴史 / 原始・古代のまとめ": ["原始・古代","原始・古代のまとめ"]
});
// 新DBの正式単元（社会75単元）→ 問題ページの章・単元名。キーは「公開データの大単元 / 小単元」。
// 公開済みの単元ページが使う単元と、同じ名前の単元は既存の表示先にまとめ、それ以外は正式単元名で出す。
const SOCIAL_FORMAL_UNIT = Object.freeze({
  // 地理 / 世界と日本の地域構成
  "地理 / 世界と日本の地域構成 / 世界の位置と地域構成": ["世界と日本の姿","世界の姿"],
  "地理 / 世界と日本の地域構成 / 緯度・経度と時差": ["世界と日本の姿","緯度・経度と時差"],
  "地理 / 世界と日本の地域構成 / 日本の位置・領域と都道府県": ["世界と日本の姿","日本の位置と領域"],
  // 地理 / 世界の様々な地域
  "地理 / 世界の様々な地域 / 世界の生活・気候・宗教": ["世界の気候と生活","世界の生活・気候・宗教"],
  "地理 / 世界の様々な地域 / アジア州": ["世界の諸地域","アジア"],
  "地理 / 世界の様々な地域 / ヨーロッパ州": ["世界の諸地域","ヨーロッパ"],
  "地理 / 世界の様々な地域 / アフリカ州": ["世界の諸地域","アフリカ"],
  "地理 / 世界の様々な地域 / 北アメリカ州": ["世界の諸地域","北アメリカ"],
  "地理 / 世界の様々な地域 / 南アメリカ州": ["世界の諸地域","南アメリカ"],
  "地理 / 世界の様々な地域 / オセアニア州": ["世界の諸地域","オセアニア"],
  // 地理 / 日本の地域的特色
  "地理 / 日本の地域的特色 / 地形・気候・自然災害": ["日本の地域的特色","地形・気候・自然災害"],
  "地理 / 日本の地域的特色 / 人口と都市": ["日本の地域的特色","人口・都市"],
  "地理 / 日本の地域的特色 / 資源・エネルギーと産業": ["日本の地域的特色","資源・エネルギーと産業"],
  "地理 / 日本の地域的特色 / 交通・通信と地域の結び付き": ["日本の地域的特色","交通・通信と地域の結び付き"],
  // 地理 / 日本の諸地域
  "地理 / 日本の諸地域 / 九州地方": ["日本の諸地域","九州地方"],
  "地理 / 日本の諸地域 / 中国・四国地方": ["日本の諸地域","中国・四国地方"],
  "地理 / 日本の諸地域 / 近畿地方": ["日本の諸地域","近畿地方"],
  "地理 / 日本の諸地域 / 中部地方": ["日本の諸地域","中部地方"],
  "地理 / 日本の諸地域 / 関東地方": ["日本の諸地域","関東地方"],
  "地理 / 日本の諸地域 / 東北地方": ["日本の諸地域","東北地方"],
  "地理 / 日本の諸地域 / 北海道地方": ["日本の諸地域","北海道"],
  // 地理 / 地域調査
  "地理 / 地域調査 / 地形図と地域調査の手法": ["地域調査","地形図と地域調査の手法"],
  "地理 / 地域調査 / 地域の課題と調査・構想": ["地域調査","地域の課題と調査・構想"],
  // 歴史 / 歴史との対話
  "歴史 / 歴史との対話 / 年代と史料の活用": ["歴史の学び方","年代と史料の活用"],
  "歴史 / 歴史との対話 / 身近な地域の歴史": ["歴史の学び方","身近な地域の歴史"],
  // 歴史 / 原始・古代
  "歴史 / 原始・古代 / 人類の登場と旧石器時代": ["原始・古代","旧石器時代"],
  "歴史 / 原始・古代 / 世界の古代文明と宗教のおこり": ["原始・古代","世界の古代文明と宗教のおこり"],
  "歴史 / 原始・古代 / 縄文時代": ["原始・古代","縄文時代"],
  "歴史 / 原始・古代 / 弥生時代": ["原始・古代","弥生時代"],
  "歴史 / 原始・古代 / 古墳時代": ["原始・古代","古墳時代"],
  "歴史 / 原始・古代 / 飛鳥時代": ["原始・古代","飛鳥時代"],
  "歴史 / 原始・古代 / 律令国家のしくみ": ["原始・古代","律令国家の成立と大陸交流"],
  "歴史 / 原始・古代 / 奈良時代": ["原始・古代","奈良時代"],
  "歴史 / 原始・古代 / 平安時代": ["原始・古代","平安時代"],
  // 歴史 / 中世
  "歴史 / 中世 / 鎌倉時代": ["中世","鎌倉時代"],
  "歴史 / 中世 / 室町時代": ["中世","室町時代"],
  "歴史 / 中世 / 中世の世界と交流": ["中世","中世の世界と交流"],
  // 歴史 / 近世
  "歴史 / 近世 / 大航海時代と世界の変化": ["近世","ヨーロッパの変化と大航海時代"],
  "歴史 / 近世 / 戦国・安土桃山時代": ["近世","戦国・安土桃山時代"],
  "歴史 / 近世 / 江戸幕府の成立と対外関係": ["近世","江戸幕府の成立と対外関係"],
  "歴史 / 近世 / 江戸の産業・社会・文化": ["近世","江戸の産業・社会・文化"],
  "歴史 / 近世 / 江戸幕府の改革と社会の変化": ["近世","江戸幕府の改革と社会の変化"],
  // 歴史 / 近代
  "歴史 / 近代 / 欧米の市民革命・産業革命と国民国家の形成": ["近代","欧米の近代化"],
  "歴史 / 近代 / 欧米の進出とアジア": ["近代","欧米の進出とアジア"],
  "歴史 / 近代 / 幕末・開国": ["近代","幕末・開国"],
  "歴史 / 近代 / 明治維新": ["近代","明治維新"],
  "歴史 / 近代 / 立憲国家の成立と近代化": ["近代","立憲国家の成立と近代化"],
  "歴史 / 近代 / 日清・日露戦争と帝国主義": ["近代","日清・日露戦争と帝国主義"],
  "歴史 / 近代 / 第一次世界大戦と国際秩序": ["二つの世界大戦","第一次世界大戦と国際秩序"],
  "歴史 / 近代 / 大正デモクラシーと社会": ["二つの世界大戦","大正デモクラシーと社会"],
  // 歴史 / 現代
  "歴史 / 現代 / 昭和初期・世界恐慌と戦争への過程": ["二つの世界大戦","世界恐慌と戦争への道"],
  "歴史 / 現代 / 第二次世界大戦": ["二つの世界大戦","日中戦争と第二次世界大戦"],
  "歴史 / 現代 / 戦後改革と日本の独立": ["戦後・現代","戦後の日本"],
  "歴史 / 現代 / 冷戦・高度経済成長と世界": ["戦後・現代","冷戦・高度経済成長と世界"],
  "歴史 / 現代 / 冷戦終結後の日本と世界": ["戦後・現代","冷戦終結後の日本と世界"],
  // 公民 / 現代社会
  "公民 / 現代社会 / 現代社会の特色と文化": ["現代社会と私たち","現代社会と文化"],
  "公民 / 現代社会 / 対立・合意と社会のきまり": ["現代社会と私たち","現代社会を捉える枠組み"],
  // 公民 / 政治
  "公民 / 政治 / 日本国憲法と基本原則": ["日本国憲法と人権","憲法の基本原則"],
  "公民 / 政治 / 基本的人権": ["日本国憲法と人権","基本的人権"],
  "公民 / 政治 / 選挙と政治参加": ["民主政治","選挙と政治参加"],
  "公民 / 政治 / 国会": ["民主政治","国会"],
  "公民 / 政治 / 内閣": ["民主政治","内閣"],
  "公民 / 政治 / 裁判所と三権分立": ["民主政治","裁判所と三権分立"],
  "公民 / 政治 / 地方自治": ["民主政治","地方自治"],
  // 公民 / 経済
  "公民 / 経済 / 消費生活と契約": ["経済と生活","消費生活と契約"],
  "公民 / 経済 / 企業・市場と価格": ["経済と生活","企業・市場と価格"],
  "公民 / 経済 / 金融と日本銀行": ["経済と生活","金融と経済"],
  "公民 / 経済 / 労働と雇用": ["経済と生活","労働と雇用"],
  "公民 / 経済 / 財政・租税": ["経済と生活","財政と租税"],
  "公民 / 経済 / 社会保障と政府の役割": ["経済と生活","社会保障と政府の役割"],
  "公民 / 経済 / 国際経済と貿易": ["経済と生活","国際経済と貿易"],
  // 公民 / 国際社会
  "公民 / 国際社会 / 国家と国際社会のしくみ": ["国際社会","国家と国際社会のしくみ"],
  "公民 / 国際社会 / 国際連合・国際協力": ["国際社会","国際連合・国際協力"],
  "公民 / 国際社会 / 国際平和と安全保障": ["国際社会","国際平和と安全保障"],
  "公民 / 国際社会 / 地球環境と持続可能な社会": ["持続可能な社会","地球規模の課題"]
});
// 正式単元の問題は大単元が「公民 / 政治」の形で入る。分野（地理・歴史・公民）と分けて持つ。
function socialFormalMajor(subject,major){
  const m=subject==="社会"?/^(地理|歴史|公民) \/ .+$/.exec(major):null;
  return m?{field_name:m[1],social_formal_major:major}:{field_name:major};
}
// Reviewed display corrections, limited to already published IDs.
const SOCIAL_DISPLAY_CORRECTIONS = Object.freeze({"SC-SOC-GEO-GAP16-000024":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000025":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000026":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000027":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000028":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000029":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000030":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000031":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000032":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000033":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000034":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000035":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000036":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000037":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000038":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000039":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000040":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000041":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000042":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000043":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000044":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000045":["日本の地域的特色","人口・都市"],"SC-SOC-CIV-GAP15-000054":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000055":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000056":["民主政治","地方自治"],"SC-SOC-HIS-EXT-000019":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000020":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000021":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000022":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000023":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000024":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-GEO-000038":["世界と日本の姿","地球儀と地図"],"SC-SOC-CIV-000323":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000324":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000325":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000327":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP15-000002":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP15-000007":["民主政治","国会"],"SC-SOC-CIV-GAP15-000012":["民主政治","内閣"],"SC-SOC-GEO-GAP13-000003":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000014":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP13-000016":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP13-000017":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000019":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000007":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000008":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000009":["世界の諸地域","アフリカ"],"SC-SOC-GEO-GAP13-000010":["世界の諸地域","南アメリカ"],"SC-SOC-GAP49-000012":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000014":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000016":["日本の諸地域","九州地方"],"SC-SOC-GEO-000303":["日本の諸地域","関東地方"],"SC-SOC-GEO-000308":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP5-000003":["日本の諸地域","関東地方"],"SC-SOC-GEO-GAP18-000058":["日本の諸地域","近畿地方"],"SC-SOC-GEO-GAP18-000039":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000040":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000041":["日本の諸地域","関東地方"],"SC-SOC-GEO-GAP18-000042":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000043":["日本の諸地域","東北地方"],"SC-SOC-GEO-GAP18-000044":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP18-000045":["日本の諸地域","近畿地方"],"SC-SOC-GEO-GAP18-000046":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP5-000005":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP5-000008":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000054":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000055":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000060":["日本の地域的特色","産業"],"SC-SOC-GAP49-000005":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000015":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP5-000006":["日本の地域的特色","産業"],"SC-SOC-CIV-000011":["民主政治","国会"],"SC-SOC-CIV-000013":["民主政治","内閣"],"SC-SOC-CIV-GAP7-000001":["民主政治","三権分立"],"SC-SOC-CIV-GAP13-000003":["民主政治","国会"],"SC-SOC-CIV-GAP15-000005":["民主政治","国会"],"SC-SOC-CIV-GAP15-000006":["民主政治","国会"],"SC-SOC-CIV-GAP15-000009":["民主政治","裁判所"],"SC-SOC-CIV-GAP15-000010":["民主政治","国会"],"SC-SOC-CIV-GAP13-000001":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP13-000014":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP13-000015":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP15-000015":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP17-000004":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP17-000005":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP15-000028":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000032":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP15-000033":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP15-000034":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000038":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP17-000007":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP17-000008":["経済と生活","市場経済"],"SC-SOC-CIV-GAP17-000009":["経済と生活","金融と経済"],"SC-SOC-GEO-GAP13-000012":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000015":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000006":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000009":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000010":["日本の諸地域","中国・四国地方"],"SC-SOC-CIV-000321":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000329":["国際社会","国際連合"],"SC-SOC-CIV-000330":["国際社会","国際連合"],"SC-SOC-CIV-000331":["国際社会","国際連合"],"SC-SOC-CIV-000337":["経済と生活","財政と租税"],"SC-SOC-CIV-000338":["経済と生活","市場経済"],"SC-SOC-CIV-000334":["国際社会","国際連合"],"SC-SOC-CIV-GAP15-000049":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000050":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000051":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000052":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP17-000012":["国際社会","国際連合"],"SC-SOC-CIV-GAP13-000010":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP13-000018":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000035":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000042":["国際社会","国際社会の仕組み"],"SC-SOC-GEO-GAP18-000032":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000033":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000038":["日本の地域的特色","自然環境"],"SC-SOC-GAP49-000022":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP13-000006":["民主政治","地方自治"],"SC-SOC-CIV-GAP13-000007":["民主政治","地方自治"],"SC-SOC-CIV-GAP13-000008":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000014":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000040":["経済と生活","社会保障と労働"],"SC-SOC-GEO-GAP18-000029":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000030":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000034":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP18-000036":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000037":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000051":["日本の諸地域","東北地方"],"SC-SOC-GAP49-000023":["経済と生活","社会保障と労働"],"SC-SOC-GAP49-000025":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000039":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP17-000014":["持続可能な社会","地球規模の課題"],"SC-SOC-GEO-GAP18-000052":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP18-000053":["日本の諸地域","近畿地方"],"SC-SOC-GEO-GAP18-000055":["日本の諸地域","中部地方"],"SC-SOC-CIV-000335":["国際社会","国際連合"],"SC-SOC-CIV-GAP15-000029":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000031":["経済と生活","市場経済"],"SC-SOC-GEO-GAP18-000060":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP18-000061":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP18-000062":["日本の地域的特色","自然災害・防災"],"SC-SOC-GAP49-000007":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000011":["日本の諸地域","中国・四国地方"],"SC-SOC-ORIGIN51-00009":["原始・古代","弥生時代"],"SC-SOC-ORIGIN51-00010":["原始・古代","弥生時代"],"SC-SOC-ORIGIN51-00011":["原始・古代","弥生時代"],"SC-SOC-HIS-000325":["原始・古代","旧石器時代"],"SC-SOC-HIS-000326":["原始・古代","旧石器時代"],"SC-SOC-GEO-000299":["世界と日本の姿","日本の位置と領域"],"SHR-HS-HIS-20261126-004":["原始・古代","縄文時代"],"SHR-HS-HIS-20261126-001":["原始・古代","旧石器時代"],"SHR-HS-HIS-20261126-002":["原始・古代","旧石器時代"],"SC-SOC-HIS-000352":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000008":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000009":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000010":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000012":["原始・古代","平安時代"],"SC-SOC-GAP50-000018":["原始・古代","平安時代"],"SC-SOC-GAP50-000022":["原始・古代","平安時代"],"SC-SOC-HIS-000334":["原始・古代","弥生時代"],"SC-SOC-HIS-000345":["原始・古代","飛鳥時代"],"SC-SOC-HIS-000348":["原始・古代","奈良時代"],"SC-SOC-HIS-000351":["原始・古代","平安時代"],"SC-SOC-HIS-000353":["原始・古代","平安時代"],"SC-SOC-HIS-000394":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-EXT-000025":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000026":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000027":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000028":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000029":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000057":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-EXT-000058":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-EXT-000059":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-EXT-000060":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-LEVEL-000011":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-DEEP-000024":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-DEEP-000026":["戦後・現代","戦後の日本"],"SC-SOC-HIS-DEEP-000028":["戦後・現代","戦後の日本"],"SC-SOC-HIS-DEEP-000030":["戦後・現代","戦後世界と日本"],"SHR-HS-HIS-20261129-SHO-001":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-002":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-003":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-004":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-005":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-006":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-007":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-008":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-009":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-010":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-011":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-012":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-013":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-014":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-015":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-016":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-017":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-018":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-019":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-020":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-EXT-000062":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000064":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000065":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000069":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000071":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000072":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000073":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000074":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000075":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000076":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000077":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000078":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-DEEP-000012":["近世","江戸時代"],"SC-SOC-HIS-000372":["近世","江戸時代"],"SC-SOC-HIS-000374":["近世","江戸時代"],"SC-SOC-HIS-000375":["近世","江戸時代"],"SC-SOC-HIS-000386":["二つの世界大戦","大正時代"],"SC-SOC-HIS-000333":["原始・古代","弥生時代"],"SC-SOC-HIS-000368":["近世","江戸時代"],"SC-SOC-HIS-000389":["二つの世界大戦","大正時代"],"SC-SOC-HIS-EXT-000001":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000002":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000003":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000004":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000005":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000006":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000007":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000008":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000009":["原始・古代","宗教の成立と交流"],"SC-SOC-HIS-EXT-000010":["原始・古代","宗教の成立と交流"],"SC-SOC-HIS-EXT-000011":["中世","宗教の成立と交流"],"SC-SOC-HIS-EXT-000012":["中世","宗教の成立と交流"],"SC-SOC-HIS-EXT-000013":["原始・古代","古代文明と交流"],"SC-SOC-GEO-GAP6-000006":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000015":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000016":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000017":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000018":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000019":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000020":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000002":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000001":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000004":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP17-000004":["日本の諸地域","北海道"],"SC-SOC-GEO-GAP18-000027":["日本の諸地域","北海道"],"SC-SOC-GEO-GAP18-000028":["日本の諸地域","北海道"],"SC-SOC-GAP49-000001":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000002":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000003":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000004":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000017":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000047":["日本の諸地域","東北地方"],"SC-SOC-GEO-GAP6-000005":["日本の諸地域","東北地方"],"SC-SOC-GAP49-000018":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000054":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000049":["日本の諸地域","九州地方"],"SC-SOC-GAP49-000008":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000013":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP5-000004":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP17-000007":["世界の諸地域","アジア"],"SC-SOC-GEO-GAP17-000006":["世界の諸地域","アジア"],"SC-SOC-GEO-GAP18-000006":["世界の諸地域","アジア"],"SC-SOC-GEO-GAP18-000001":["世界の諸地域","アジア"],"SC-SOC-GEO-000307":["世界の諸地域","ヨーロッパ"],"SC-SOC-GEO-GAP18-000007":["世界の諸地域","ヨーロッパ"],"SC-SOC-GEO-GAP17-000008":["世界の諸地域","ヨーロッパ"],"SC-SOC-GEO-GAP18-000002":["世界の諸地域","アフリカ"],"SC-SOC-GEO-GAP18-000003":["世界の諸地域","アフリカ"],"SC-SOC-GEO-GAP18-000004":["世界の諸地域","南アメリカ"],"SC-SOC-GEO-GAP17-000009":["世界の諸地域","南アメリカ"],"SC-SOC-GEO-GAP18-000005":["世界の諸地域","北アメリカ"],"SC-SOC-GEO-GAP13-000011":["世界の諸地域","オセアニア"],"SC-SOC-GEO-GAP17-000010":["世界の諸地域","オセアニア"],"SC-SOC-GEO-GAP18-000008":["世界の諸地域","オセアニア"],"SC-SOC-CIV-GAP17-000003":["民主政治","地方自治"],"SC-SOC-CIV-GAP18-000004":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000013":["民主政治","地方自治"],"SC-SOC-CIV-000317":["民主政治","地方自治"],"SC-SOC-GAP49-000024":["民主政治","地方自治"],"SC-SOC-CIV-000012":["民主政治","国会"],"SC-SOC-CIV-GAP15-000011":["民主政治","国会"],"SC-SOC-CIV-GAP13-000002":["民主政治","国会"],"SC-SOC-CIV-GAP18-000003":["民主政治","国会"],"SC-SOC-CIV-GAP15-000001":["民主政治","国会"],"SC-SOC-CIV-000309":["民主政治","国会"],"SC-SOC-CIV-000043":["民主政治","国会"],"SC-SOC-CIV-GAP18-000001":["民主政治","国会"],"SC-SOC-CIV-GAP17-000001":["民主政治","内閣"],"SC-SOC-CIV-000310":["民主政治","内閣"],"SC-SOC-CIV-GAP18-000002":["民主政治","内閣"],"SC-SOC-CIV-000044":["民主政治","内閣"],"SC-SOC-CIV-GAP15-000004":["民主政治","内閣"],"SC-SOC-CIV-000014":["民主政治","裁判所"],"SC-SOC-CIV-000328":["民主政治","裁判所"],"SC-SOC-CIV-GAP18-000009":["民主政治","裁判所"],"SC-SOC-CIV-GAP13-000005":["民主政治","裁判所"],"SC-SOC-CIV-000318":["民主政治","裁判所"],"SC-SOC-CIV-GAP7-000002":["民主政治","裁判所"],"SC-SOC-CIV-GAP7-000004":["国際社会","国際連合"],"SC-SOC-CIV-000315":["国際社会","国際連合"],"SC-SOC-CIV-GAP17-000010":["国際社会","国際連合"],"SC-SOC-CIV-GAP17-000011":["国際社会","国際連合"],"SC-SOC-CIV-000060":["国際社会","国際連合"],"SC-SOC-CIV-GAP18-000010":["国際社会","国際連合"],"SC-SOC-CIV-GAP15-000043":["国際社会","国際連合"],"SC-SOC-CIV-000332":["国際社会","国際協力"],"SC-SOC-CIV-GAP15-000047":["国際社会","国際協力"],"SC-SOC-CIV-GAP18-000012":["国際社会","国際協力"],"SC-SOC-CIV-GAP17-000006":["経済と生活","市場経済"],"SC-SOC-CIV-GAP7-000003":["経済と生活","市場経済"],"SC-SOC-CIV-000336":["経済と生活","市場経済"],"SC-SOC-CIV-000313":["経済と生活","市場経済"],"SC-SOC-CIV-000046":["経済と生活","市場経済"],"SC-SOC-CIV-GAP13-000013":["経済と生活","市場経済"],"SC-SOC-CIV-GAP15-000037":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP13-000009":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP18-000005":["経済と生活","金融と経済"],"SC-SOC-CIV-000047":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP13-000012":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000003":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-000058":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000311":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000322":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000320":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP18-000008":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP13-000017":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000326":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000056":["日本国憲法と人権","基本的人権"],"SC-SOC-GAP49-000021":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP13-000016":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP15-000036":["経済と生活","社会保障と労働"],"SC-SOC-GEO-000310":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP6-000003":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP17-000003":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP14-000052":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000031":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP14-000051":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP14-000053":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP17-000001":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP17-000002":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000007":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000008":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000001":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000018":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000004":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP6-000002":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000006":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-000306":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000005":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-000064":["世界と日本の姿","世界の姿"],"SC-SOC-GEO-GAP18-000035":["世界と日本の姿","日本の位置と領域"],"SC-SOC-GEO-GAP5-000007":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-000305":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000001":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP16-000023":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000048":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000002":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000003":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000004":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP16-000022":["世界の諸地域","人口と社会"],"SC-SOC-GEO-000297":["世界の諸地域","人口と社会"],"SC-SOC-GEO-000304":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-000311":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000036":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000037":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000038":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000039":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000040":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-000309":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000059":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000056":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000058":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000057":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-000301":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP17-000005":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000062":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000063":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000029":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000030":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000031":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000032":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP18-000048":["日本の地域的特色","産業"],"SC-SOC-GEO-000302":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP13-000013":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP5-000001":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP5-000002":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP18-000059":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP18-000057":["日本の諸地域","中部地方"],"SC-SOC-GEO-000040":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP18-000056":["日本の諸地域","関東地方"],"SC-SOC-GEO-GAP14-000050":["世界の諸地域","ヨーロッパ"],"SC-SOC-CIV-GAP13-000004":["民主政治","三権分立"],"SC-SOC-CIV-GAP17-000002":["民主政治","三権分立"],"SC-SOC-CIV-GAP15-000008":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP15-000048":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-000333":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000046":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP17-000013":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000053":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP15-000044":["国際社会","国際協力"],"SC-SOC-CIV-GAP15-000045":["国際社会","国際協力"],"SC-SOC-CIV-GAP18-000011":["国際社会","国際社会の仕組み"],"SC-SOC-CIV-000319":["経済と生活","市場経済"],"SC-SOC-CIV-GAP18-000006":["経済と生活","市場経済"],"SC-SOC-CIV-GAP18-000007":["経済と生活","市場経済"],"SC-SOC-CIV-GAP13-000011":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000030":["経済と生活","金融と経済"],"SC-SOC-GEO-GAP16-000007":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP16-000006":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP16-000009":["日本の諸地域","九州地方"],"SC-SOC-GEO-000244":["世界の諸地域","人口と社会"]});
// Editorial learning priority, not measured past-exam frequency. Individual ratings remain subject to review. Older 3–5 star scale is normalized to 1–3; the reviewed Paleolithic/Jomon three-level scale is retained. No unreviewed ID or private audit data is included.
const PUBLIC_PRIORITY = Object.freeze({
  "SC-SOC-GEO-000015": 2,
  "SC-SOC-GEO-000016": 2,
  "SC-SOC-GEO-000017": 2,
  "SC-SOC-GEO-000018": 2,
  "SC-SOC-GEO-000019": 2,
  "SC-SOC-GEO-000020": 2,
  "SC-SOC-HIS-000022": 3,
  "SC-SOC-HIS-000024": 3,
  "SC-SOC-HIS-000027": 3,
  "SC-SOC-HIS-000029": 2,
  "SC-SOC-HIS-000031": 3,
  "SC-SOC-HIS-000036": 3,
  "SC-SOC-GEO-000039": 2,
  "SC-SOC-GEO-000041": 2,
  "SC-SOC-GEO-000042": 2,
  "SC-SOC-CIV-000045": 2,
  "SC-SOC-CIV-000048": 1,
  "SC-SOC-CIV-000049": 2,
  "SC-SOC-CIV-000050": 3,
  "SC-SOC-CIV-000051": 2,
  "SC-SOC-CIV-000052": 2,
  "SC-SOC-CIV-000053": 3,
  "SC-SOC-CIV-000054": 3,
  "SC-SOC-CIV-000055": 3,
  "SC-SOC-CIV-000057": 3,
  "SC-SOC-CIV-000059": 3,
  "SC-SOC-CIV-000061": 2,
  "SC-SOC-CIV-000062": 3,
  "SC-SOC-CIV-000063": 2,
  "SC-SOC-GEO-000065": 3,
  "SC-SOC-GEO-000066": 2,
  "SC-SOC-HIS-000067": 3,
  "SC-SOC-HIS-000068": 3,
  "SC-SOC-HIS-000069": 3,
  "SC-SOC-HIS-000070": 3,
  "SC-SOC-HIS-000071": 3,
  "SC-SOC-HIS-000072": 3,
  "SC-SOC-HIS-000073": 2,
  "SC-SOC-HIS-000074": 3,
  "SC-SOC-HIS-000075": 3,
  "SC-SOC-HIS-000076": 2,
  "SC-SOC-HIS-000077": 2,
  "SC-SOC-HIS-000078": 3,
  "SC-SOC-HIS-000080": 3,
  "SC-SOC-HIS-000081": 3,
  "SC-SOC-HIS-000082": 3,
  "SC-SOC-HIS-000083": 3,
  "SC-SOC-HIS-000084": 2,
  "SC-SOC-HIS-000085": 3,
  "SC-SOC-HIS-000087": 3,
  "SC-SOC-HIS-000088": 3,
  "SC-SOC-HIS-000089": 3,
  "SC-SOC-HIS-000090": 3,
  "SC-SOC-HIS-000091": 3,
  "SC-SOC-HIS-000092": 3,
  "SC-SOC-HIS-000094": 3,
  "SC-SOC-HIS-000095": 3,
  "SC-SOC-HIS-000096": 3,
  "SC-SOC-HIS-000097": 3,
  "SC-SOC-HIS-000098": 2,
  "SC-SOC-HIS-000099": 2,
  "SC-SOC-HIS-000100": 3,
  "SC-SOC-HIS-000101": 3,
  "SC-SOC-HIS-000102": 3,
  "SC-SOC-HIS-000103": 3,
  "SC-SOC-HIS-000104": 3,
  "SC-SOC-HIS-000105": 3,
  "SC-SOC-HIS-000106": 3,
  "SC-SOC-HIS-000107": 3,
  "SC-SOC-HIS-000108": 3,
  "SC-SOC-HIS-000109": 3,
  "SC-SOC-HIS-000110": 3,
  "SC-SOC-HIS-000111": 3,
  "SC-SOC-HIS-000112": 3,
  "SC-SOC-HIS-000113": 3,
  "SC-SOC-HIS-000114": 3,
  "SC-SOC-HIS-000115": 3,
  "SC-SOC-HIS-000116": 3,
  "SC-SOC-HIS-000117": 3,
  "SC-SOC-HIS-000118": 3,
  "SC-SOC-HIS-000119": 3,
  "SC-SOC-HIS-000120": 3,
  "SC-SOC-HIS-000121": 3,
  "SC-SOC-HIS-000122": 3,
  "SC-SOC-HIS-000123": 3,
  "SC-SOC-HIS-000124": 3,
  "SC-SOC-HIS-000125": 2,
  "SC-SOC-HIS-000126": 2,
  "SC-SOC-HIS-000127": 2,
  "SC-SOC-HIS-000128": 3,
  "SC-SOC-HIS-000129": 2,
  "SC-SOC-HIS-000130": 3,
  "SC-SOC-HIS-000131": 3,
  "SC-SOC-HIS-000132": 3,
  "SC-SOC-HIS-000133": 3,
  "SC-SOC-HIS-000134": 3,
  "SC-SOC-HIS-000135": 3,
  "SC-SOC-HIS-000136": 3,
  "SC-SOC-HIS-000137": 3,
  "SC-SOC-HIS-000138": 3,
  "SC-SOC-HIS-000139": 3,
  "SC-SOC-HIS-000140": 3,
  "SC-SOC-HIS-000141": 3,
  "SC-SOC-HIS-000142": 2,
  "SC-SOC-HIS-000143": 3,
  "SC-SOC-HIS-000144": 3,
  "SC-SOC-HIS-000145": 3,
  "SC-SOC-HIS-000146": 3,
  "SC-SOC-HIS-000147": 3,
  "SC-SOC-HIS-000148": 3,
  "SC-SOC-HIS-000149": 3,
  "SC-SOC-HIS-000152": 3,
  "SC-SOC-HIS-000153": 2,
  "SC-SOC-HIS-000154": 3,
  "SC-SOC-HIS-000155": 3,
  "SC-SOC-HIS-000156": 3,
  "SC-SOC-HIS-000157": 3,
  "SC-SOC-HIS-000158": 3,
  "SC-SOC-HIS-000159": 3,
  "SC-SOC-HIS-000160": 3,
  "SC-SOC-HIS-000161": 3,
  "SC-SOC-HIS-000162": 3,
  "SC-SOC-HIS-000163": 3,
  "SC-SOC-HIS-000164": 2,
  "SC-SOC-HIS-000165": 2,
  "SC-SOC-HIS-000166": 2,
  "SC-SOC-HIS-000167": 2,
  "SC-SOC-HIS-000168": 3,
  "SC-SOC-HIS-000169": 3,
  "SC-SOC-HIS-000170": 3,
  "SC-SOC-HIS-000171": 3,
  "SC-SOC-HIS-000172": 3,
  "SC-SOC-HIS-000173": 3,
  "SC-SOC-HIS-000174": 2,
  "SC-SOC-HIS-000175": 3,
  "SC-SOC-HIS-000176": 3,
  "SC-SOC-HIS-000177": 2,
  "SC-SOC-HIS-000178": 3,
  "SC-SOC-HIS-000179": 3,
  "SC-SOC-HIS-000180": 3,
  "SC-SOC-HIS-000181": 3,
  "SC-SOC-HIS-000182": 2,
  "SC-SOC-HIS-000183": 3,
  "SC-SOC-HIS-000184": 3,
  "SC-SOC-HIS-000185": 3,
  "SC-SOC-HIS-000186": 3,
  "SC-SOC-HIS-000188": 3,
  "SC-SOC-HIS-000189": 3,
  "SC-SOC-HIS-000190": 3,
  "SC-SOC-HIS-000192": 3,
  "SC-SOC-HIS-000194": 3,
  "SC-SOC-HIS-000196": 3,
  "SC-SOC-HIS-000197": 2,
  "SC-SOC-HIS-000198": 3,
  "SC-SOC-HIS-000199": 2,
  "SC-SOC-HIS-000200": 2,
  "SC-SOC-HIS-000201": 3,
  "SC-SOC-HIS-000202": 2,
  "SC-SOC-HIS-000203": 3,
  "SC-SOC-GEO-000204": 3,
  "SC-SOC-GEO-000205": 3,
  "SC-SOC-GEO-000206": 2,
  "SC-SOC-GEO-000207": 3,
  "SC-SOC-GEO-000208": 3,
  "SC-SOC-CIV-000209": 2,
  "SC-SOC-CIV-000210": 2,
  "SC-SOC-CIV-000211": 3,
  "SC-SOC-CIV-000212": 3,
  "SC-SOC-CIV-000213": 3,
  "SC-SOC-HIS-000214": 3,
  "SC-SOC-HIS-000215": 3,
  "SC-SOC-HIS-000216": 2,
  "SC-SOC-HIS-000217": 3,
  "SC-SOC-HIS-000218": 2,
  "SC-SOC-HIS-000220": 3,
  "SC-SOC-HIS-000221": 3,
  "SC-SOC-HIS-000223": 3,
  "SC-SOC-HIS-000224": 3,
  "SC-SOC-HIS-000225": 3,
  "SC-SOC-HIS-000226": 3,
  "SC-SOC-HIS-000227": 3,
  "SC-SOC-HIS-000228": 3,
  "SC-SOC-HIS-000230": 2,
  "SC-SOC-HIS-000231": 3,
  "SC-SOC-HIS-000232": 2,
  "SC-SOC-HIS-000233": 2,
  "SC-SOC-HIS-000234": 2,
  "SC-SOC-HIS-000235": 3,
  "SC-SOC-HIS-000236": 3,
  "SC-SOC-HIS-000237": 3,
  "SC-SOC-HIS-000238": 3,
  "SC-SOC-HIS-000239": 2,
  "SC-SOC-HIS-000240": 2,
  "SC-SOC-HIS-000241": 2,
  "SC-SOC-HIS-000242": 3,
  "SC-SOC-GEO-000243": 3,
  "SC-SOC-GEO-000244": 3,
  "SC-SOC-GEO-000245": 3,
  "SC-SOC-GEO-000246": 3,
  "SC-SOC-GEO-000247": 3,
  "SC-SOC-GEO-000248": 3,
  "SC-SOC-GEO-000249": 2,
  "SC-SOC-GEO-000250": 2,
  "SC-SOC-GEO-000251": 2,
  "SC-SOC-GEO-000252": 3,
  "SC-SOC-CIV-000253": 3,
  "SC-SOC-CIV-000254": 3,
  "SC-SOC-CIV-000255": 3,
  "SC-SOC-CIV-000256": 3,
  "SC-SOC-CIV-000257": 2,
  "SC-SOC-CIV-000258": 3,
  "SC-SOC-CIV-000259": 3,
  "SC-SOC-CIV-000260": 2,
  "SC-SOC-CIV-000261": 3,
  "SC-SOC-CIV-000262": 3,
  "SC-SOC-HIS-000263": 2,
  "SC-SOC-HIS-000264": 3,
  "SC-SOC-GEO-000266": 3,
  "SC-SOC-CIV-000267": 3,
  "SC-SOC-CIV-000268": 2,
  "SC-SOC-HIS-000272": 3,
  "SC-SOC-HIS-000274": 3,
  "SC-SOC-HIS-000275": 3,
  "SC-SOC-HIS-000279": 3,
  "SC-SOC-HIS-000283": 3,
  "SC-SOC-HIS-000284": 2,
  "SC-SOC-HIS-000288": 2,
  "SC-SOC-HIS-000289": 3,
  "SC-SOC-HIS-000290": 2,
  "SC-SOC-HIS-000291": 2,
  "SC-SOC-HIS-000292": 3,
  "SC-SOC-HIS-000293": 3,
  "SC-SOC-GEO-000294": 2,
  "SC-SOC-GEO-000295": 3,
  "SC-SOC-GEO-000296": 2,
  "SC-SOC-GEO-000298": 3,
  "SC-SOC-CIV-000299": 2,
  "SC-SOC-CIV-000300": 3,
  "SC-SOC-CIV-000301": 3,
  "SC-SOC-CIV-000302": 2,
  "SC-SOC-CIV-000303": 2,
  "SC-SOC-CIV-000304": 2,
  "SC-SOC-CIV-000305": 2,
  "SC-SOC-CIV-000306": 2,
  "SC-SOC-CIV-000307": 2,
  "SC-SOC-CIV-000308": 3,
  "SC-SOC-HIS-000309": 3,
  "SC-SOC-HIS-000310": 3,
  "SC-SOC-HIS-000314": 3,
  "SC-SOC-HIS-000315": 3,
  "SC-SOC-HIS-000319": 3,
  "SC-SOC-HIS-000320": 3,
  "SC-SOC-HIS-000321": 2,
  "SC-SOC-HIS-000322": 3,
  "SC-SOC-HIS-000325": 3,
  "SC-SOC-HIS-000326": 3,
  "SC-SOC-GEO-000299": 2,
  "SC-SOC-HIS-GAP10-000001": 1,
  "SC-SOC-HIS-GAP10-000002": 2,
  "SC-SOC-HIS-GAP10-000003": 2,
  "SC-SOC-HIS-GAP10-000004": 1,
  "SC-SOC-HIS-GAP10-000005": 1,
  "SC-SOC-HIS-GAP10-000006": 3,
  "SC-SOC-HIS-GAP10-000008": 3,
  "SC-SOC-HIS-GAP10-000010": 3,
  "SC-SOC-OLDSTONE52-00001": 3,
  "SC-SOC-OLDSTONE52-00002": 3,
  "SC-SOC-OLDSTONE52-00004": 3,
  "SC-SOC-OLDSTONE52-00005": 2,
  "SC-SOC-OLDSTONE52-00006": 3,
  "SC-SOC-OLDSTONE52-00007": 3,
  "SC-SOC-OLDSTONE52-00008": 3,
  "SC-SOC-OLDSTONE53-00001": 2,
  "SC-SOC-OLDSTONE53-00002": 2,
  "SC-SOC-OLDSTONE53-00003": 3,
  "SC-SOC-OLDSTONE53-00005": 3,
  "SC-SOC-OLDSTONE53-00006": 2,
  "SC-SOC-OLDSTONE53-00009": 2,
  "SC-SOC-JOMON54-00001": 2,
  "SC-SOC-JOMON54-00003": 3,
  "SC-SOC-JOMON54-00004": 2,
  "SC-SOC-JOMON54-00005": 3,
  "SC-SOC-JOMON54-00006": 3,
  "SC-SOC-JOMON54-00007": 2,
  "SC-SOC-JOMON54-00008": 2,
  "SC-SOC-JOMON54-00009": 3,
  "SC-SOC-JOMON54-00010": 3,
  "SC-SOC-JOMON54-00011": 3,
  "SHR-HS-HIS-20261126-004": 3,
  "SHR-HS-HIS-20261126-001": 3,
  "SHR-HS-HIS-20261126-PAL-002": 1,
  "SHR-HS-HIS-20261126-PAL-003": 1,
  "SHR-HS-HIS-20261126-PAL-004": 1,
  "SHR-HS-HIS-20261126-PAL-005": 1,
  "SHR-HS-HIS-20261126-003": 3,
  "SHR-HS-HIS-20261126-PAL-006": 1,
  "SHR-HS-HIS-20261126-PAL-007": 1,
  "SHR-HS-HIS-20261126-PAL-001": 1,
  "SHR-HS-HIS-20261126-002": 2
});
const ADDED_PUBLIC_PRIORITY = Object.freeze({"SC-SOC-HIS-000378":2,"SC-SOC-HIS-000327":3,"SC-SOC-GAP50-000003":3,"SC-SOC-ORIGIN51-00008":2,"SHR-HS-HIS-20261127-JOM-001":2,"SHR-HS-HIS-20261127-JOM-002":1,"SHR-HS-HIS-20261127-JOM-003":1,"SHR-HS-HIS-20261127-JOM-004":2,"SC-SOC-HIS-GAP-STD-000003":3,"SC-SOC-GAP50-000002":3,"SC-SOC-ORIGIN51-00007":3,"SHR-HS-HIS-20261128-JOM-001":3,"SHR-HS-HIS-20261128-JOM-002":3,"SC-SOC-ORIGIN51-00009":3,"SC-SOC-ORIGIN51-00010":3,"SC-SOC-ORIGIN51-00011":3,"SC-SOC-YAYOI55-00001":2,"SC-SOC-YAYOI55-00004":2,"SC-SOC-YAYOI55-00005":2,"SC-SOC-YAYOI-DRAFT-20261011-004":3,"SC-SOC-YAYOI-DRAFT-20261011-011":3,"SC-SOC-YAYOI-DRAFT-20261011-013":3,"SC-SOC-YAYOI-BASE-20261011-002":3,"SC-SOC-YAYOI-BASE-20261011-003":3,"SC-SOC-YAYOI-BASE-20261011-007":2,"SC-SOC-YAYOI-DRAFT-20261011-001":3,"SC-SOC-YAYOI-DRAFT-20261011-022":3,"SC-SOC-YAYOI-DRAFT-20261011-025":2,"SC-SOC-YAYOI-DRAFT-20261011-026":2,"SC-SOC-YAYOI-BASE-20261011-001":3,"SC-SOC-YAYOI-BASE-20261011-006":2,"SC-SOC-YAYOI-DRAFT-20261011-017":1,"SC-SOC-YAYOI-DRAFT-20261011-018":2,"SC-SOC-YAYOI-DRAFT-20261011-012":3,"SC-SOC-YAYOI-APP-20261011-007":1,"SC-SOC-YAYOI-DRAFT-20261011-014":2,"SC-SOC-KOFUN-DRAFT-20261011-013":3,"SC-SOC-KOFUN-DRAFT-20261011-015":2,"SC-SOC-KOFUN-DRAFT-20261011-017":2,"SC-SOC-KOFUN-DRAFT-20261011-005":2,"SC-SOC-KOFUN-DRAFT-20261011-009":2,"SC-SOC-HIS-000339":3,"SC-SOC-HIS-000346":3,"SC-SOC-HIS-000347":3,"SC-SOC-HIS-000350":2,"SC-SOC-HIS-000352":3,"SC-SOC-HIS-LEVEL-000014":3,"SC-SOC-HIS-LEVEL-000015":3,"SC-SOC-HIS-LEVEL-000026":3,"SC-SOC-HIS-GAP-STD-000005":3,"SC-SOC-HIS-GAP17-000005":3,"SC-SOC-HIS-GAP17-000007":3,"SC-SOC-HIS-GAP17-000008":3,"SC-SOC-HIS-GAP17-000009":3,"SC-SOC-HIS-GAP17-000010":2,"SC-SOC-HIS-GAP17-000012":2,"SC-SOC-GAP50-000011":2,"SC-SOC-GAP50-000012":3,"SC-SOC-GAP50-000013":3,"SC-SOC-GAP50-000018":2,"SC-SOC-GAP50-000021":3,"SC-SOC-GAP50-000022":3,"SC-SOC-ORIGIN51-00014":3,"SC-SOC-ORIGIN51-00015":3,"SC-SOC-ORIGIN51-00016":2,"SC-SOC-ORIGIN51-00017":2,"SC-SOC-HIS-WEB26-000001":3,"SC-SOC-HIS-WEB26-000002":2,"SC-SOC-HIS-WEB26-000003":2,"SC-SOC-HIS-WEB26-000004":3,"SC-SOC-HIS-WEB26-000006":3,"SC-SOC-KOFUN-DRAFT-20261011-014":3,"SC-SOC-KOFUN-DRAFT-20261011-016":2,"SC-SOC-KOFUN-DRAFT-20261011-003":2,"SC-SOC-KOFUN-DRAFT-20261011-006":2,"SC-SOC-KOFUN-DRAFT-20261011-007":2,"SHR-HS-HIS-20261128-KOF-001":3,"SHR-HS-HIS-20261128-KOF-002":2,"SHR-HS-HIS-20261128-KOF-003":2,"SHR-HS-HIS-20261128-KOF-004":1,"SHR-HS-HIS-20261128-KOF-005":3,"SHR-HS-HIS-20261128-KOF-006":2,"SC-CAND-20261017-001":3,"SC-CAND-20261017-003":3,"SC-CAND-20261017-006":3,"SC-CAND-20261017-007":3,"SC-CAND-20261017-002":2,"SHR-HS-HIS-20261128-ASK-001":3,"SHR-HS-HIS-20261128-ASK-002":3,"SHR-HS-HIS-20261128-ASK-003":3,"SC-CAND-20261017-013":2,"SHR-HS-HIS-20261128-ASK-004":3,"SHR-HS-HIS-20261128-ASK-005":3,"SHR-HS-HIS-20261128-ASK-006":3,"SHR-HS-HIS-20261128-ASK-007":3,"SHR-HS-HIS-20261128-ASK-008":2,"SHR-HS-HIS-20261128-ASK-009":3,"SHR-HS-HIS-20261128-ASK-010":3,"SHR-HS-HIS-20261128-ASK-011":2,"SHR-HS-HIS-20261128-ASK-012":2,"SHR-HS-HIS-20261128-ASK-013":2,"SHR-HS-HIS-20261128-ASK-014":1,"SHR-HS-HIS-20261128-ASK-015":2,"SC-CAND-20261017-009":3,"SC-CAND-20261017-010":2,"SC-CAND-20261017-011":2,"SC-CAND-20261017-014":3,"SC-CAND-20261017-019":3,"SC-CAND-20261017-021":2,"SC-CAND-20261017-018":3,"SC-CAND-20261017-020":2,"SHR-HS-HIS-20261128-NAR-001":3,"SHR-HS-HIS-20261128-NAR-002":3,"SHR-HS-HIS-20261128-NAR-003":3,"SC-CAND-20261017-005":2,"SHR-HS-HIS-20261128-NAR-004":3,"SHR-HS-HIS-20261128-NAR-005":2,"SHR-HS-HIS-20261128-NAR-006":3,"SHR-HS-HIS-20261128-NAR-007":2,"SHR-HS-HIS-20261128-NAR-008":2,"SHR-HS-HIS-20261128-ASKNAR-001":2,"SHR-HS-HIS-20261128-ASKNAR-002":2,"SHR-HS-HIS-20261128-ASKNAR-003":3,"SHR-HS-HIS-20261128-ASKNAR-004":3,"SHR-HS-HIS-20261128-ASKNAR-005":2,"SHR-HS-HIS-20261128-ASKNAR-006":2,"SHR-HS-HIS-20261128-ASKNAR-007":1,"SHR-HS-HIS-20261128-ASKNAR-008":2,"SHR-HS-HIS-20261128-ASKNAR-009":2,"SHR-HS-HIS-20261128-ASKNAR-010":2,"SHR-HS-HIS-20261128-ASKNAR-011":2,"SHR-HS-HIS-20261128-ASKNAR-012":1,"SHR-HS-HIS-20261128-ASKNAR-013":1,"SHR-HS-HIS-20261128-ASKNAR-014":2,"SHR-HS-HIS-20261128-ASKNAR-015":2,"SHR-HS-HIS-20261128-ASKNAR-016":2,"SHR-HS-HIS-20261128-HEI-001":3,"SHR-HS-HIS-20261128-HEI-002":3,"SHR-HS-HIS-20261128-HEI-003":3,"SHR-HS-HIS-20261128-HEI-004":3,"SHR-HS-HIS-20261128-HEI-005":3,"SHR-HS-HIS-20261128-HEI-006":3,"SHR-HS-HIS-20261128-HEI-007":3,"SHR-HS-HIS-20261128-HEI-008":2,"SHR-HS-HIS-20261128-HEI-009":3,"SHR-HS-HIS-20261128-HEI-010":2,"SHR-HS-HIS-20261128-HEI-011":3,"SHR-HS-HIS-20261128-HEI-012":3,"SC-SOC-HIS-000334":2,"SC-SOC-HIS-000345":3,"SC-SOC-HIS-000348":1,"SC-SOC-HIS-000351":2,"SC-SOC-HIS-000353":3,"SC-SOC-HIS-000360":3,"SC-SOC-HIS-000381":3,"SC-SOC-HIS-000383":3,"SC-SOC-HIS-000394":3,"SC-SOC-HIS-EXT-000025":3,"SC-SOC-HIS-EXT-000026":3,"SC-SOC-HIS-EXT-000027":3,"SC-SOC-HIS-EXT-000028":3,"SC-SOC-HIS-EXT-000029":3,"SC-SOC-HIS-EXT-000039":3,"SC-SOC-HIS-EXT-000041":3,"SC-SOC-HIS-EXT-000057":3,"SC-SOC-HIS-EXT-000058":3,"SC-SOC-HIS-EXT-000059":3,"SC-SOC-HIS-EXT-000060":3,"SC-SOC-HIS-LEVEL-000004":3,"SC-SOC-HIS-LEVEL-000009":2,"SC-SOC-HIS-LEVEL-000011":3,"SC-SOC-HIS-LEVEL-000021":3,"SC-SOC-HIS-DEEP-000007":3,"SC-SOC-HIS-DEEP-000017":3,"SC-SOC-HIS-LEVEL-000033":2,"SC-SOC-HIS-DEEP-000006":2,"SC-SOC-HIS-DEEP-000008":3,"SC-SOC-HIS-DEEP-000024":2,"SC-SOC-HIS-DEEP-000026":3,"SC-SOC-HIS-DEEP-000028":3,"SC-SOC-HIS-DEEP-000030":2,"SC-SOC-HIS-DEEP-000032":2,"SC-SOC-HIS-GAP10-000007":3,"SC-SOC-HIS-GAP17-000016":3,"SC-SOC-HIS-GAP17-000017":3,"SC-SOC-HIS-GAP17-000018":3,"SC-SOC-HIS-GAP17-000019":2,"SHR-HS-HIS-20261128-KAM-001":3,"SHR-HS-HIS-20261128-KAM-002":3,"SHR-HS-HIS-20261128-KAM-003":2,"SHR-HS-HIS-20261128-KAM-004":3,"SHR-HS-HIS-20261128-KAM-005":3,"SHR-HS-HIS-20261128-KAM-006":3,"SHR-HS-HIS-20261128-KAM-007":3,"SHR-HS-HIS-20261128-KAM-008":3,"SHR-HS-HIS-20261128-MUR-001":3,"SHR-HS-HIS-20261128-MUR-002":3,"SHR-HS-HIS-20261128-MUR-003":3,"SHR-HS-HIS-20261128-MUR-004":2,"SHR-HS-HIS-20261128-MUR-005":2,"SHR-HS-HIS-20261128-MUR-006":2,"SHR-HS-HIS-20261128-MUR-007":3,"SHR-HS-HIS-20261128-MUR-008":2,"SHR-HS-HIS-20261128-MUR-009":1,"SHR-HS-HIS-20261128-MUR-010":3,"SHR-HS-HIS-20261128-MUR-011":2,"SHR-HS-HIS-20261128-MUR-012":3,"SHR-HS-HIS-20261128-SEN-001":3,"SHR-HS-HIS-20261128-SEN-002":2,"SHR-HS-HIS-20261128-SEN-003":2,"SHR-HS-HIS-20261128-SEN-004":2,"SHR-HS-HIS-20261128-SEN-005":2,"SHR-HS-HIS-20261128-SEN-006":2,"SHR-HS-HIS-20261128-SEN-007":2,"SHR-HS-HIS-20261129-SEN-011":2,"SHR-HS-HIS-20261129-SEN-012":2,"SHR-HS-HIS-20261129-SEN-013":2,"SHR-HS-HIS-20261129-SEN-014":2,"SHR-HS-HIS-20261129-SEN-015":2,"SHR-HS-HIS-20261129-SEN-016":2,"SHR-HS-HIS-20261129-SEN-017":2,"SHR-HS-HIS-20261129-SEN-018":3,"SHR-HS-HIS-20261129-SEN-019":3,"SHR-HS-HIS-20261129-SEN-020":2,"SHR-HS-HIS-20261129-SEN-021":2,"SHR-HS-HIS-20261129-SEN-022":2,"SHR-HS-HIS-20261129-SHO-001":3,"SHR-HS-HIS-20261129-SHO-002":3,"SHR-HS-HIS-20261129-SHO-003":3,"SHR-HS-HIS-20261129-SHO-004":3,"SHR-HS-HIS-20261129-SHO-005":3,"SHR-HS-HIS-20261129-SHO-006":3,"SHR-HS-HIS-20261129-SHO-007":3,"SHR-HS-HIS-20261129-SHO-008":3,"SHR-HS-HIS-20261129-SHO-009":3,"SHR-HS-HIS-20261129-SHO-010":3,"SHR-HS-HIS-20261129-SHO-011":3,"SHR-HS-HIS-20261129-SHO-012":3,"SHR-HS-HIS-20261129-SHO-013":3,"SHR-HS-HIS-20261129-SHO-014":2,"SHR-HS-HIS-20261129-SHO-015":3,"SHR-HS-HIS-20261129-SHO-016":3,"SHR-HS-HIS-20261129-SHO-017":3,"SHR-HS-HIS-20261129-SHO-018":3,"SHR-HS-HIS-20261129-SHO-019":3,"SHR-HS-HIS-20261129-SHO-020":3,"SC-MAT-PRI66-000001":3,"SC-MAT-PRI74-000001":3,"SC-MAT-PRI63-000001":3,"SC-MAT-PRI76-000001":3,"SC-MAT-PRI68-000001":3,"SC-MAT-PRI65-000001":3,"SC-MAT-PRI73-000001":3,"SC-MAT-PRI67-000001":3,"SC-MAT-PRO-000181":2,"SC-MAT-PRI62-000002":2,"SC-MAT-GAP8-000002":3,"SC-MAT-EQU-000188":3,"SC-MAT-PRI75-000001":3,"SC-MAT-GAP3-APP-000002":3,"SC-SCI-EAR-000008":2,"SC-SCI-EAR-000009":2,"SC-ENG-ADD-000009":3,"SC-ENG-ADD-000011":2,"SC-ENG-PRI64-000006":3,"SC-ENG-PRI74-000007":3,"SC-ENG-PRI57-000001":3});
const ANSWER_IMAGE_ID = "SC-SOC-OLDSTONE53-00005";
const ANSWER_IMAGE_PATH = "/media/learning/ice-age-sea-level.svg";
const ICE_AGE_DIAGRAM = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 460\" role=\"img\" aria-labelledby=\"title desc\">\n<title id=\"title\">氷期の海面低下と陸地の広がり</title><desc id=\"desc\">同じ地形を上下に比較。海面が低下すると浅い海底の一部が陸地として現れる。実際の地図や縮尺を表すものではない。</desc>\n<rect width=\"640\" height=\"460\" fill=\"#fffaf0\" rx=\"14\"/><g font-family=\"sans-serif\" fill=\"#302b29\">\n<text x=\"320\" y=\"30\" text-anchor=\"middle\" font-size=\"22\" font-weight=\"bold\">海面が下がると？</text>\n<text x=\"24\" y=\"64\" font-size=\"18\" font-weight=\"bold\">海面が高いとき</text>\n<rect x=\"24\" y=\"78\" width=\"592\" height=\"140\" rx=\"6\" fill=\"#e9f0f5\"/>\n<path d=\"M24 218V108H120L190 126 280 164 340 190 420 212 616 218Z\" fill=\"#b79665\"/>\n<path d=\"M190 126H616V218L420 212 340 190 280 164Z\" fill=\"#61a5c8\"/>\n<path d=\"M24 108H120L190 126 280 164 340 190 420 212 616 218\" stroke=\"#765735\" stroke-width=\"3\" fill=\"none\"/>\n<path d=\"M190 126H616\" stroke=\"#226c9b\" stroke-width=\"3\"/>\n<text x=\"75\" y=\"99\" font-size=\"17\" text-anchor=\"middle\">陸地</text><text x=\"501\" y=\"155\" font-size=\"17\" text-anchor=\"middle\">海</text>\n<text x=\"24\" y=\"258\" font-size=\"18\" font-weight=\"bold\">氷期：海面が低いとき</text>\n<rect x=\"24\" y=\"272\" width=\"592\" height=\"140\" rx=\"6\" fill=\"#e9f0f5\"/>\n<path d=\"M24 412V302H120L190 320 280 358 340 384 420 406 616 412Z\" fill=\"#b79665\"/>\n<path d=\"M340 384H616V412L420 406Z\" fill=\"#61a5c8\"/>\n<path d=\"M190 320L280 358 340 384V412H190Z\" fill=\"#e5bd64\"/>\n<path d=\"M24 302H120L190 320 280 358 340 384 420 406 616 412\" stroke=\"#765735\" stroke-width=\"3\" fill=\"none\"/>\n<path d=\"M190 320H616\" stroke=\"#527b98\" stroke-width=\"2\" stroke-dasharray=\"6 5\"/><path d=\"M340 384H616\" stroke=\"#226c9b\" stroke-width=\"3\"/>\n<path d=\"M470 327V376M461 367L470 376 479 367\" stroke=\"#226c9b\" stroke-width=\"3\" fill=\"none\"/>\n<text x=\"485\" y=\"350\" font-size=\"16\">海面低下</text><text x=\"245\" y=\"397\" font-size=\"16\" text-anchor=\"middle\">新たな陸地</text>\n<text x=\"320\" y=\"444\" text-anchor=\"middle\" font-size=\"15\" fill=\"#5b5350\">模式図（実際の地形・縮尺とは異なります）</text></g></svg>";
const CHIPPED_STONE_IMAGE_PATH = "/media/learning/chipped-stone-tool.svg";
const CHIPPED_STONE_DIAGRAM = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 460\" role=\"img\" aria-labelledby=\"title desc\"><title id=\"title\">打製石器の模式図</title><desc id=\"desc\">石を打ち欠いて形を整えた石器の一例。実物の写真ではない。</desc><rect width=\"640\" height=\"460\" fill=\"#fffdf9\"/><g stroke=\"#51483d\" stroke-width=\"2.5\" stroke-linejoin=\"round\"><path d=\"M322 40 L287 78 254 129 225 193 209 258 228 326 265 382 318 411 369 384 405 328 428 265 411 201 380 138 349 81 Z\" fill=\"#80776b\"/><path d=\"M322 40 287 78 254 129 279 153 321 127 349 81Z\" fill=\"#b6aa98\"/><path d=\"M322 40 349 81 380 138 355 169 321 127Z\" fill=\"#918575\"/><path d=\"M254 129 225 193 209 258 258 248 279 153Z\" fill=\"#9e9383\"/><path d=\"M279 153 321 127 355 169 332 225 258 248Z\" fill=\"#c3b7a5\"/><path d=\"M355 169 380 138 411 201 428 265 384 251 332 225Z\" fill=\"#6c665d\"/><path d=\"M209 258 228 326 265 382 286 326 258 248Z\" fill=\"#776d60\"/><path d=\"M258 248 332 225 384 251 349 312 286 326Z\" fill=\"#a79b88\"/><path d=\"M384 251 428 265 405 328 369 384 349 312Z\" fill=\"#948776\"/><path d=\"M286 326 349 312 369 384 318 411 265 382Z\" fill=\"#b0a38f\"/></g><g fill=\"none\" stroke=\"#e0d6c5\" stroke-width=\"2\" opacity=\".65\"><path d=\"M287 85Q302 98 307 120M239 193Q255 200 266 222M295 164Q304 179 315 188M363 185Q380 203 389 224M286 267Q308 274 329 291M239 287Q251 310 266 322M365 331Q378 345 379 360M291 353Q307 369 318 386\"/></g><g font-family=\"sans-serif\" fill=\"#403b35\"><text x=\"320\" y=\"440\" font-size=\"16\" text-anchor=\"middle\">打製石器の一例（模式図・実物写真ではありません）</text></g></svg>";
function answerImage(q){if(q.id==="SC-SOC-HIS-000170")return {answer_image_url:"/assets/learning/chipped-stone-tool.webp",answer_image_alt:"石を打ち欠いて形を整えた打製石器の一例。AI生成の参考イメージで、実物写真ではありません。",answer_image_caption:"SHIRUNOERA 作成・AI生成参考イメージ（実物写真ではありません）",answer_image_width:800,answer_image_height:600};return q.id===ANSWER_IMAGE_ID?{answer_image_url:ANSWER_IMAGE_PATH,answer_image_alt:"同じ地形で海面が低下すると浅い海底の一部が陸地になる模式図"}:{};}
// ID-scoped metadata for revised, not-yet-published geography questions.
// These entries do not register questions: only the approved CSV is served.
const REVIEWED_GEO_GAP14_METADATA = Object.freeze({
  "SC-SOC-GEO-GAP14-000005": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000006": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000007": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000008": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000009": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000010": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000011": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000012": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000013": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000014": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000033": {
    "display": [
      "日本の地域的特色",
      "産業"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000034": {
    "display": [
      "日本の地域的特色",
      "産業"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000035": {
    "display": [
      "日本の地域的特色",
      "産業"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000041": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000042": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000043": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000044": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000045": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000046": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000047": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  }
});
// Japanese editorial learning priority (provisional; not measured exam frequency).
// Approved public IDs only; matched MASTER AD/AE + PUBLIC/TRUE and exact feed version, 2026-12-10.
const JPN_PUBLIC_PRIORITY = Object.freeze({
  "SC-JPN-GAP48-000078": 3,
  "SC-JPN-GAP48-000081": 2,
  "SC-JPN-GAP48-000083": 2,
  "SC-JPN-GAP48-000088": 2,
  "SC-JPN-GAP48-000090": 3,
  "SHR-HS-JPN-20261214-NOV-001": 3,
  "SHR-HS-JPN-20261214-NOV-002": 2,
  "SHR-HS-JPN-20261214-NOV-003": 2,
  "SHR-HS-JPN-20261214-NOV-004": 3,
  "SHR-HS-JPN-20261214-NOV-005": 2,
  "SHR-HS-JPN-20261214-ARG-001": 3,
  "SHR-HS-JPN-20261214-ARG-002": 3,
  "SHR-HS-JPN-20261214-ARG-003": 3,
  "SHR-HS-JPN-20261214-ARG-004": 2,
  "SHR-HS-JPN-20261214-ARG-005": 2,
  "SHR-HS-JPN-20261214-DAT-001": 3,
  "SHR-HS-JPN-20261214-DAT-002": 3,
  "SHR-HS-JPN-20261214-DAT-003": 3,
  "SHR-HS-JPN-20261214-DAT-004": 2,
  "SHR-HS-JPN-20261214-DAT-005": 2,
  "SHR-HS-JPN-20261214-POE-001": 3,
  "SHR-HS-JPN-20261214-POE-002": 3,
  "SHR-HS-JPN-20261214-POE-003": 3,
  "SHR-HS-JPN-20261214-POE-004": 2,
  "SHR-HS-JPN-20261214-POE-005": 3,
  "SC-JPN-CL2-20261206-001": 1,
  "SC-JPN-CL2-20261206-002": 1,
  "SC-JPN-CL2-20261206-003": 2,
  "SC-JPN-CL2-20261206-004": 1,
  "SC-JPN-CL2-20261206-005": 2,
  "SC-JPN-CL2-20261206-006": 3,
  "SC-JPN-CL2-20261206-007": 3,
  "SC-JPN-CL2-20261206-008": 2,
  "SC-JPN-CL2-20261206-009": 3,
  "SC-JPN-CL2-20261206-010": 2,
  "SC-JPN-CL2-20261206-011": 3,
  "SC-JPN-CL2-20261206-012": 2,
  "SC-JPN-CL2-20261206-013": 2,
  "SC-JPN-CL3-20261209-001": 1,
  "SC-JPN-CL3-20261209-002": 2,
  "SC-JPN-CL3-20261209-003": 2,
  "SC-JPN-CL3-20261209-004": 3,
  "SC-JPN-CL3-20261209-005": 1,
  "SC-JPN-CLS-000025": 1,
  "SC-JPN-CLS-000026": 1,
  "SC-JPN-CLS-000027": 1,
  "SC-JPN-CLS-000028": 1,
  "SC-JPN-CLS-000029": 1,
  "SC-JPN-CLS-000030": 1,
  "SC-JPN-CLS-000039": 2,
  "SC-JPN-CLS-000040": 2,
  "SC-JPN-CLS-000056": 1,
  "SC-JPN-CLS-000057": 1,
  "SC-JPN-CLS-000058": 1,
  "SC-JPN-CLS-000059": 1,
  "SC-JPN-CLS-000060": 1,
  "SC-JPN-CLS-000061": 2,
  "SC-JPN-CLS-000062": 3,
  "SC-JPN-CLS-000063": 1,
  "SC-JPN-CLS-000064": 2,
  "SC-JPN-CLS-000065": 2,
  "SC-JPN-CLS-000066": 2,
  "SC-JPN-CLS-000068": 3,
  "SC-JPN-CLS-000069": 2,
  "SC-JPN-CLS-000071": 2,
  "SC-JPN-CLS-000072": 3,
  "SC-JPN-CLS-000073": 1,
  "SC-JPN-CLS-000074": 2,
  "SC-JPN-CLS-000075": 1,
  "SC-JPN-CLS-000076": 3,
  "SC-JPN-CMP-000001": 1,
  "SC-JPN-CMP-000002": 1,
  "SC-JPN-CMP-000003": 1,
  "SC-JPN-CMP-000004": 1,
  "SC-JPN-CMP-000005": 1,
  "SC-JPN-CMP-000006": 1,
  "SC-JPN-CMP-000007": 3,
  "SC-JPN-CMP-000008": 2,
  "SC-JPN-CMP-000009": 2,
  "SC-JPN-CMP-000010": 3,
  "SC-JPN-CMP-000011": 3,
  "SC-JPN-CMP-000012": 2,
  "SC-JPN-CMP-000013": 2,
  "SC-JPN-CMP-000014": 2,
  "SC-JPN-CMP-000015": 1,
  "SC-JPN-CMP-000016": 1,
  "SC-JPN-CMP-000017": 1,
  "SC-JPN-CMP-000018": 3,
  "SC-JPN-CMP-000019": 2,
  "SC-JPN-CMP-000020": 2,
  "SC-JPN-CMP-000021": 3,
  "SC-JPN-CMP-000022": 2,
  "SC-JPN-CMP-000023": 3,
  "SC-JPN-CMP-000024": 2,
  "SC-JPN-CMP-000025": 3,
  "SC-JPN-CMP-000026": 2,
  "SC-JPN-CMP-000027": 2,
  "SC-JPN-CMP-000028": 2,
  "SC-JPN-CMP-000029": 2,
  "SC-JPN-CMP-000030": 2,
  "SC-JPN-COMP-20261205-001": 1,
  "SC-JPN-COMP-20261205-002": 3,
  "SC-JPN-COMP-20261205-003": 3,
  "SC-JPN-COMP-20261205-004": 3,
  "SC-JPN-COMP-20261205-005": 3,
  "SC-JPN-COMP-20261205-006": 3,
  "SC-JPN-COMP-20261205-007": 3,
  "SC-JPN-COMP-20261205-008": 2,
  "SC-JPN-COMP-20261205-009": 2,
  "SC-JPN-COMP-20261205-010": 3,
  "SC-JPN-COMP-20261205-011": 3,
  "SC-JPN-COMP-20261205-012": 3,
  "SC-JPN-COMP-20261205-013": 3,
  "SC-JPN-COMP-20261205-014": 3,
  "SC-JPN-COMP-20261205-015": 3,
  "SC-JPN-COMP-20261205-016": 3,
  "SC-JPN-COMP-20261205-017": 3,
  "SC-JPN-COMP-20261205-018": 3,
  "SC-JPN-COMP-20261205-019": 3,
  "SC-JPN-COMP-20261205-020": 3,
  "SC-JPN-COMP-20261205-021": 3,
  "SC-JPN-COMP-20261205-022": 3,
  "SC-JPN-COMP-20261205-023": 3,
  "SC-JPN-COMP-20261205-024": 3,
  "SC-JPN-COMP-20261205-025": 3,
  "SC-JPN-COMP-20261205-026": 3,
  "SC-JPN-COMP-20261205-027": 3,
  "SC-JPN-COMP-20261205-028": 3,
  "SC-JPN-COMP-20261205-029": 3,
  "SC-JPN-COMP-20261205-030": 3,
  "SC-JPN-CONN-20261205-001": 3,
  "SC-JPN-CONN-20261205-002": 2,
  "SC-JPN-CONN-20261205-003": 2,
  "SC-JPN-CONN-20261205-004": 2,
  "SC-JPN-CONN-20261205-005": 2,
  "SC-JPN-CONN-20261205-006": 3,
  "SC-JPN-CONN-20261205-007": 2,
  "SC-JPN-CONN-20261205-008": 2,
  "SC-JPN-CONN-20261205-009": 1,
  "SC-JPN-CONN-20261205-010": 1,
  "SC-JPN-CONN-20261205-011": 2,
  "SC-JPN-CONN-20261205-012": 3,
  "SC-JPN-CONN-20261205-013": 2,
  "SC-JPN-CONN-20261205-014": 3,
  "SC-JPN-CONN-20261205-015": 2,
  "SC-JPN-CONN-20261205-016": 2,
  "SC-JPN-CONN-20261205-017": 2,
  "SC-JPN-CONN-20261205-018": 3,
  "SC-JPN-CONN-20261205-019": 3,
  "SC-JPN-CONN-20261205-020": 2,
  "SC-JPN-DAT-20261205-001": 1,
  "SC-JPN-DAT-20261205-002": 2,
  "SC-JPN-DAT-20261205-003": 2,
  "SC-JPN-DAT-20261205-004": 2,
  "SC-JPN-DAT-20261205-005": 2,
  "SC-JPN-DAT-20261205-006": 2,
  "SC-JPN-DAT-20261205-007": 2,
  "SC-JPN-DAT-20261205-008": 2,
  "SC-JPN-DAT-20261205-009": 2,
  "SC-JPN-DAT-20261205-010": 2,
  "SC-JPN-DAT-20261205-011": 2,
  "SC-JPN-DAT-20261205-012": 2,
  "SC-JPN-DAT-20261205-013": 2,
  "SC-JPN-DAT-20261205-014": 2,
  "SC-JPN-DAT-20261205-015": 2,
  "SC-JPN-DAT-20261205-016": 3,
  "SC-JPN-DAT-20261205-017": 3,
  "SC-JPN-DAT-20261205-018": 3,
  "SC-JPN-DAT-20261205-019": 3,
  "SC-JPN-DAT-20261205-020": 3,
  "SC-JPN-DAT-20261205-021": 3,
  "SC-JPN-DAT-20261205-022": 3,
  "SC-JPN-DAT-20261205-023": 3,
  "SC-JPN-DAT-20261205-024": 3,
  "SC-JPN-DAT-20261205-025": 3,
  "SC-JPN-END-20261206-001": 2,
  "SC-JPN-END-20261206-002": 3,
  "SC-JPN-END-20261206-003": 2,
  "SC-JPN-END-20261206-004": 3,
  "SC-JPN-END-20261206-005": 2,
  "SC-JPN-END-20261206-006": 3,
  "SC-JPN-END-20261206-007": 3,
  "SC-JPN-EXP-000041": 2,
  "SC-JPN-EXP-000042": 1,
  "SC-JPN-EXP-000043": 1,
  "SC-JPN-EXP-000044": 1,
  "SC-JPN-EXP-000045": 1,
  "SC-JPN-EXP-000046": 1,
  "SC-JPN-EXP-000047": 1,
  "SC-JPN-EXP-000048": 1,
  "SC-JPN-EXP-000049": 1,
  "SC-JPN-EXP-000050": 1,
  "SC-JPN-EXP-000051": 3,
  "SC-JPN-EXP-000052": 2,
  "SC-JPN-EXP-000053": 2,
  "SC-JPN-EXP-000054": 3,
  "SC-JPN-EXP-000055": 1,
  "SC-JPN-EXP-000056": 3,
  "SC-JPN-EXP-000057": 2,
  "SC-JPN-EXP-000058": 3,
  "SC-JPN-EXP-000059": 2,
  "SC-JPN-EXP-000060": 2,
  "SC-JPN-EXP-000061": 2,
  "SC-JPN-EXP-000062": 2,
  "SC-JPN-EXP-000064": 2,
  "SC-JPN-EXP-000065": 3,
  "SC-JPN-EXP-000066": 2,
  "SC-JPN-EXP-000067": 2,
  "SC-JPN-EXP-000068": 3,
  "SC-JPN-EXPB-20261205-001": 1,
  "SC-JPN-EXPB-20261205-002": 2,
  "SC-JPN-EXPB-20261205-003": 1,
  "SC-JPN-EXPB-20261205-004": 2,
  "SC-JPN-EXPB-20261205-005": 1,
  "SC-JPN-EXPB-20261205-006": 1,
  "SC-JPN-EXPB-20261205-007": 2,
  "SC-JPN-EXPB-20261205-008": 3,
  "SC-JPN-EXPB-20261205-009": 2,
  "SC-JPN-EXPB-20261205-010": 2,
  "SC-JPN-EXPB-20261205-011": 2,
  "SC-JPN-EXPB-20261205-012": 2,
  "SC-JPN-EXPB-20261205-013": 2,
  "SC-JPN-EXPB-20261205-014": 2,
  "SC-JPN-EXPB-20261205-015": 2,
  "SC-JPN-EXPB-20261205-016": 3,
  "SC-JPN-EXPB-20261205-017": 2,
  "SC-JPN-EXPB-20261205-018": 2,
  "SC-JPN-EXPB-20261205-019": 2,
  "SC-JPN-EXPB-20261205-020": 3,
  "SC-JPN-EXPB-20261205-021": 3,
  "SC-JPN-EXPB-20261205-022": 2,
  "SC-JPN-FIN-20261206-001": 1,
  "SC-JPN-FIN-20261206-002": 2,
  "SC-JPN-FIN-20261206-003": 2,
  "SC-JPN-FIN-20261206-004": 2,
  "SC-JPN-FIN-20261206-005": 3,
  "SC-JPN-FIN-20261206-006": 1,
  "SC-JPN-FIN-20261206-007": 2,
  "SC-JPN-FIN-20261206-008": 3,
  "SC-JPN-FIN-20261206-009": 3,
  "SC-JPN-FIN-20261206-010": 2,
  "SC-JPN-FIN-20261206-011": 3,
  "SC-JPN-FIN-20261206-012": 2,
  "SC-JPN-GAP-STD-000001": 1,
  "SC-JPN-GAP-STD-000002": 2,
  "SC-JPN-GAP-STD-000003": 2,
  "SC-JPN-GAP-STD-000004": 1,
  "SC-JPN-GAP-STD-000005": 2,
  "SC-JPN-GAP-STD-000006": 3,
  "SC-JPN-GAP-STD-000007": 1,
  "SC-JPN-GAP-STD-000008": 1,
  "SC-JPN-GAP-STD-000009": 1,
  "SC-JPN-GAP-STD-000011": 2,
  "SC-JPN-GAP-STD-000012": 2,
  "SC-JPN-GAP-STD-000015": 2,
  "SC-JPN-GAP-STD-000016": 1,
  "SC-JPN-GAP-STD-000017": 2,
  "SC-JPN-GAP-STD-000018": 2,
  "SC-JPN-GAP-STD-000019": 3,
  "SC-JPN-GAP-STD-000020": 2,
  "SC-JPN-GAP11-000005": 2,
  "SC-JPN-GAP11-000009": 2,
  "SC-JPN-GAP11-000010": 2,
  "SC-JPN-GAP11-000011": 2,
  "SC-JPN-GAP11-000012": 1,
  "SC-JPN-GAP11-000014": 2,
  "SC-JPN-GAP11-000016": 2,
  "SC-JPN-GAP11-000017": 1,
  "SC-JPN-GAP12-000001": 2,
  "SC-JPN-GAP12-000002": 3,
  "SC-JPN-GAP12-000003": 3,
  "SC-JPN-GAP12-000005": 2,
  "SC-JPN-GAP12-000006": 2,
  "SC-JPN-GAP12-000007": 2,
  "SC-JPN-GAP12-000008": 2,
  "SC-JPN-GAP12-000009": 3,
  "SC-JPN-GAP12-000010": 2,
  "SC-JPN-GAP12-000011": 2,
  "SC-JPN-GAP12-000012": 3,
  "SC-JPN-GAP12-000014": 3,
  "SC-JPN-GAP12-000015": 2,
  "SC-JPN-GAP22-000001": 2,
  "SC-JPN-GAP22-000002": 1,
  "SC-JPN-GAP22-000003": 2,
  "SC-JPN-GAP22-000004": 2,
  "SC-JPN-GAP22-000005": 2,
  "SC-JPN-GAP22-000006": 2,
  "SC-JPN-GAP22-000007": 1,
  "SC-JPN-GAP22-000008": 2,
  "SC-JPN-GAP22-000009": 2,
  "SC-JPN-GAP22-000010": 2,
  "SC-JPN-GAP22-000011": 3,
  "SC-JPN-GAP22-000012": 2,
  "SC-JPN-GAP22-000013": 3,
  "SC-JPN-GAP22-000014": 1,
  "SC-JPN-GAP22-000015": 2,
  "SC-JPN-GAP22-000017": 2,
  "SC-JPN-GAP22-000018": 2,
  "SC-JPN-GAP22-000019": 2,
  "SC-JPN-GAP22-000020": 3,
  "SC-JPN-GAP23-000002": 2,
  "SC-JPN-GAP23-000003": 1,
  "SC-JPN-GAP23-000004": 1,
  "SC-JPN-GAP23-000005": 2,
  "SC-JPN-GAP23-000007": 3,
  "SC-JPN-GAP23-000008": 2,
  "SC-JPN-GAP23-000009": 2,
  "SC-JPN-GAP23-000010": 2,
  "SC-JPN-GAP23-000011": 3,
  "SC-JPN-GAP23-000012": 1,
  "SC-JPN-GAP23-000013": 3,
  "SC-JPN-GAP23-000014": 3,
  "SC-JPN-GAP23-000016": 3,
  "SC-JPN-GAP23-000017": 3,
  "SC-JPN-GAP23-000018": 2,
  "SC-JPN-GAP23-000019": 1,
  "SC-JPN-GAP23-000020": 1,
  "SC-JPN-GAP24-000001": 3,
  "SC-JPN-GAP24-000002": 3,
  "SC-JPN-GAP24-000003": 3,
  "SC-JPN-GAP24-000004": 2,
  "SC-JPN-GAP24-000005": 3,
  "SC-JPN-GAP25-000001": 2,
  "SC-JPN-GAP25-000002": 1,
  "SC-JPN-GAP25-000003": 1,
  "SC-JPN-GAP25-000004": 3,
  "SC-JPN-GAP25-000005": 3,
  "SC-JPN-GAP26-000001": 2,
  "SC-JPN-GAP26-000002": 2,
  "SC-JPN-GAP26-000003": 3,
  "SC-JPN-GAP26-000004": 2,
  "SC-JPN-GAP27-000002": 2,
  "SC-JPN-GAP27-000003": 2,
  "SC-JPN-GAP27-000011": 1,
  "SC-JPN-GAP27-000012": 3,
  "SC-JPN-GAP27-000015": 3,
  "SC-JPN-GAP27-000017": 3,
  "SC-JPN-GAP27-000019": 2,
  "SC-JPN-GAP27-000020": 1,
  "SC-JPN-GAP28-000002": 3,
  "SC-JPN-GAP28-000003": 1,
  "SC-JPN-GAP28-000005": 3,
  "SC-JPN-GAP29-000001": 1,
  "SC-JPN-GAP29-000002": 1,
  "SC-JPN-GAP29-000003": 2,
  "SC-JPN-GAP29-000004": 3,
  "SC-JPN-GAP29-000005": 3,
  "SC-JPN-GAP29-000006": 1,
  "SC-JPN-GAP4-STD-000001": 3,
  "SC-JPN-GAP4-STD-000002": 3,
  "SC-JPN-GAP4-STD-000003": 2,
  "SC-JPN-GAP4-STD-000005": 2,
  "SC-JPN-GAP4-STD-000006": 2,
  "SC-JPN-GAP46-000001": 2,
  "SC-JPN-GAP46-000002": 2,
  "SC-JPN-GAP46-000003": 2,
  "SC-JPN-GAP46-000004": 2,
  "SC-JPN-GAP46-000005": 2,
  "SC-JPN-GAP46-000006": 2,
  "SC-JPN-GAP46-000007": 2,
  "SC-JPN-GAP46-000008": 2,
  "SC-JPN-GAP46-000009": 2,
  "SC-JPN-GAP46-000011": 2,
  "SC-JPN-GAP46-000015": 3,
  "SC-JPN-GAP46-000022": 2,
  "SC-JPN-GAP46-000024": 2,
  "SC-JPN-GAP46-000025": 3,
  "SC-JPN-GAP46-000036": 2,
  "SC-JPN-GAP46-000037": 2,
  "SC-JPN-GAP46-000038": 3,
  "SC-JPN-GAP46-000055": 2,
  "SC-JPN-GAP46-000057": 3,
  "SC-JPN-GAP46-000058": 2,
  "SC-JPN-GAP46-000061": 3,
  "SC-JPN-GAP46-000064": 1,
  "SC-JPN-GAP46-000066": 1,
  "SC-JPN-GAP46-000067": 2,
  "SC-JPN-GAP46-000070": 2,
  "SC-JPN-GAP46-000076": 1,
  "SC-JPN-GAP46-000077": 1,
  "SC-JPN-GAP46-000085": 1,
  "SC-JPN-GAP46-000089": 1,
  "SC-JPN-GAP46-000091": 1,
  "SC-JPN-GAP46-000092": 2,
  "SC-JPN-GAP46-000093": 1,
  "SC-JPN-GAP46-000094": 1,
  "SC-JPN-GAP46-000095": 1,
  "SC-JPN-GAP46-000108": 2,
  "SC-JPN-GAP46-000109": 2,
  "SC-JPN-GAP46-000110": 3,
  "SC-JPN-GAP46-000111": 3,
  "SC-JPN-GAP46-000112": 3,
  "SC-JPN-GAP46-000113": 3,
  "SC-JPN-GAP46-000114": 3,
  "SC-JPN-GAP46-000115": 2,
  "SC-JPN-GAP46-000116": 3,
  "SC-JPN-GAP46-000117": 2,
  "SC-JPN-GAP46-000118": 3,
  "SC-JPN-GAP46-000119": 3,
  "SC-JPN-GAP46-000120": 3,
  "SC-JPN-GAP47-000002": 3,
  "SC-JPN-GAP47-000003": 2,
  "SC-JPN-GAP47-000006": 2,
  "SC-JPN-GAP47-000007": 1,
  "SC-JPN-GAP47-000008": 2,
  "SC-JPN-GAP47-000010": 2,
  "SC-JPN-GAP47-000012": 2,
  "SC-JPN-GAP47-000013": 3,
  "SC-JPN-GAP47-000014": 2,
  "SC-JPN-GAP47-000016": 2,
  "SC-JPN-GAP47-000017": 2,
  "SC-JPN-GAP47-000018": 2,
  "SC-JPN-GAP47-000019": 3,
  "SC-JPN-GAP47-000020": 2,
  "SC-JPN-GAP47-000022": 2,
  "SC-JPN-GAP47-000023": 3,
  "SC-JPN-GAP47-000024": 3,
  "SC-JPN-GAP47-000025": 1,
  "SC-JPN-GAP47-000026": 2,
  "SC-JPN-GAP47-000027": 2,
  "SC-JPN-GAP47-000028": 2,
  "SC-JPN-GAP47-000029": 2,
  "SC-JPN-GAP47-000030": 2,
  "SC-JPN-GAP47-000031": 3,
  "SC-JPN-GAP47-000032": 2,
  "SC-JPN-GAP47-000033": 3,
  "SC-JPN-GAP47-000034": 3,
  "SC-JPN-GAP47-000035": 3,
  "SC-JPN-GAP47-000036": 2,
  "SC-JPN-GAP47-000037": 3,
  "SC-JPN-GAP47-000038": 3,
  "SC-JPN-GAP48-000001": 2,
  "SC-JPN-GAP48-000002": 3,
  "SC-JPN-GAP48-000005": 2,
  "SC-JPN-GAP48-000009": 3,
  "SC-JPN-GAP48-000010": 2,
  "SC-JPN-GAP48-000011": 2,
  "SC-JPN-GAP48-000012": 2,
  "SC-JPN-GAP48-000013": 1,
  "SC-JPN-GAP48-000015": 2,
  "SC-JPN-GAP48-000017": 3,
  "SC-JPN-GAP48-000018": 2,
  "SC-JPN-GAP48-000021": 2,
  "SC-JPN-GAP48-000022": 2,
  "SC-JPN-GAP48-000023": 1,
  "SC-JPN-GAP48-000024": 1,
  "SC-JPN-GAP48-000029": 2,
  "SC-JPN-GAP48-000030": 2,
  "SC-JPN-GAP48-000034": 2,
  "SC-JPN-GAP48-000035": 2,
  "SC-JPN-GAP48-000036": 2,
  "SC-JPN-GAP48-000038": 2,
  "SC-JPN-GAP48-000039": 2,
  "SC-JPN-GAP48-000071": 2,
  "SC-JPN-GAP48-000082": 3,
  "SC-JPN-GAP48-000091": 1,
  "SC-JPN-GAP48-000092": 3,
  "SC-JPN-GAP48-000093": 2,
  "SC-JPN-GAP48-000095": 2,
  "SC-JPN-GAP48-000096": 1,
  "SC-JPN-GAP48-000097": 2,
  "SC-JPN-GAP48-000098": 2,
  "SC-JPN-GAP48-000099": 2,
  "SC-JPN-GAP48-000100": 3,
  "SC-JPN-GAP48-000101": 2,
  "SC-JPN-GAP48-000102": 2,
  "SC-JPN-GAP48-000103": 3,
  "SC-JPN-GAP48-000106": 2,
  "SC-JPN-GAP48-000108": 3,
  "SC-JPN-GAP48-000109": 2,
  "SC-JPN-GAP48-000110": 2,
  "SC-JPN-GAP8-000005": 2,
  "SC-JPN-GAP8-000006": 2,
  "SC-JPN-GRA-000004": 3,
  "SC-JPN-GRA-000005": 2,
  "SC-JPN-GRA-000006": 2,
  "SC-JPN-GRA-000019": 1,
  "SC-JPN-GRA-000020": 1,
  "SC-JPN-GRA-000021": 3,
  "SC-JPN-GRA-000022": 3,
  "SC-JPN-GRA-000023": 1,
  "SC-JPN-GRA-000024": 1,
  "SC-JPN-GRA-000035": 1,
  "SC-JPN-GRA-000036": 1,
  "SC-JPN-GRA-000060": 1,
  "SC-JPN-GRA-000061": 1,
  "SC-JPN-GRA-000062": 1,
  "SC-JPN-GRA-000063": 1,
  "SC-JPN-GRA-000064": 2,
  "SC-JPN-GRA-000065": 1,
  "SC-JPN-GRA-000066": 1,
  "SC-JPN-GRA-000067": 1,
  "SC-JPN-GRA-000068": 3,
  "SC-JPN-GRA-000069": 3,
  "SC-JPN-GRA-000070": 2,
  "SC-JPN-GRA-000071": 1,
  "SC-JPN-GRA-000072": 1,
  "SC-JPN-GRA-000073": 2,
  "SC-JPN-GRA-000074": 2,
  "SC-JPN-GRA-000075": 2,
  "SC-JPN-GRA-000076": 2,
  "SC-JPN-GRA-000077": 2,
  "SC-JPN-GRA-000078": 2,
  "SC-JPN-GRA-000079": 2,
  "SC-JPN-GRA-000080": 2,
  "SC-JPN-GRA-000081": 2,
  "SC-JPN-GRA-000082": 2,
  "SC-JPN-GRA-000083": 2,
  "SC-JPN-GRA-000084": 2,
  "SC-JPN-GRA-000085": 2,
  "SC-JPN-GRA-GAP19-000001": 2,
  "SC-JPN-GRA-GAP19-000002": 1,
  "SC-JPN-GRA-GAP19-000003": 2,
  "SC-JPN-GRA-GAP19-000004": 2,
  "SC-JPN-GRA-GAP19-000005": 3,
  "SC-JPN-GRA-GAP19-000006": 2,
  "SC-JPN-GRA-GAP19-000010": 2,
  "SC-JPN-GRA-GAP19-000011": 3,
  "SC-JPN-GRAMB-20261205-001": 2,
  "SC-JPN-GRAMB-20261205-002": 2,
  "SC-JPN-GRAMB-20261205-003": 2,
  "SC-JPN-GRAMB-20261205-004": 2,
  "SC-JPN-GRAMB-20261205-005": 1,
  "SC-JPN-GRAMB-20261205-006": 1,
  "SC-JPN-GRAMB-20261205-007": 2,
  "SC-JPN-GRAMB-20261205-008": 2,
  "SC-JPN-GRAMB-20261205-009": 2,
  "SC-JPN-GRAMB-20261205-010": 2,
  "SC-JPN-GRAMB-20261205-011": 2,
  "SC-JPN-GRAMB-20261205-012": 3,
  "SC-JPN-GRAMB-20261205-013": 2,
  "SC-JPN-GRAMB-20261205-014": 2,
  "SC-JPN-GRAMB-20261205-015": 1,
  "SC-JPN-GRAMB-20261205-016": 2,
  "SC-JPN-GRAMB-20261205-017": 2,
  "SC-JPN-GRAMB-20261205-018": 2,
  "SC-JPN-GRAMB-20261205-019": 3,
  "SC-JPN-GRAMB-20261207-001": 3,
  "SC-JPN-GRAMB-20261207-002": 2,
  "SC-JPN-GRAMB-20261207-003": 2,
  "SC-JPN-HOM-20261205-001": 2,
  "SC-JPN-HOM-20261205-002": 2,
  "SC-JPN-HOM-20261205-003": 2,
  "SC-JPN-HOM-20261205-004": 2,
  "SC-JPN-HOM-20261205-005": 2,
  "SC-JPN-HOM-20261205-006": 3,
  "SC-JPN-HOM-20261205-007": 3,
  "SC-JPN-HOM-20261205-008": 3,
  "SC-JPN-HOM-20261205-009": 2,
  "SC-JPN-HOM-20261205-010": 2,
  "SC-JPN-HOM-20261205-011": 2,
  "SC-JPN-HOM-20261205-012": 2,
  "SC-JPN-HON-GAP19-000001": 3,
  "SC-JPN-HON-GAP19-000002": 2,
  "SC-JPN-HON-GAP19-000003": 2,
  "SC-JPN-HON-GAP19-000004": 2,
  "SC-JPN-HON-GAP19-000005": 2,
  "SC-JPN-HON-GAP19-000006": 3,
  "SC-JPN-HON-GAP19-000007": 2,
  "SC-JPN-HON-GAP19-000008": 3,
  "SC-JPN-IDI-000001": 2,
  "SC-JPN-IDI-000002": 1,
  "SC-JPN-IDI-000003": 1,
  "SC-JPN-IDI-000004": 1,
  "SC-JPN-IDI-000005": 1,
  "SC-JPN-IDI-000006": 1,
  "SC-JPN-IDI-000007": 2,
  "SC-JPN-IDI-000008": 1,
  "SC-JPN-IDI-000009": 3,
  "SC-JPN-IDI-000010": 2,
  "SC-JPN-IDI-000011": 2,
  "SC-JPN-IDI-000012": 1,
  "SC-JPN-IDI-000013": 1,
  "SC-JPN-IDI-000014": 2,
  "SC-JPN-IDI-000015": 1,
  "SC-JPN-IDI-000016": 2,
  "SC-JPN-IDI-000017": 3,
  "SC-JPN-IDI-000018": 1,
  "SC-JPN-IDI-000019": 2,
  "SC-JPN-IDI-000020": 2,
  "SC-JPN-KAN-000001": 1,
  "SC-JPN-KAN-000011": 1,
  "SC-JPN-KAN-000012": 1,
  "SC-JPN-KAN-20261206-001": 2,
  "SC-JPN-KAN-FRQ-000001": 2,
  "SC-JPN-KAN-FRQ-000002": 3,
  "SC-JPN-KAN-FRQ-000003": 2,
  "SC-JPN-KAN-FRQ-000004": 2,
  "SC-JPN-KAN-FRQ-000005": 1,
  "SC-JPN-KAN-FRQ-000006": 2,
  "SC-JPN-KAN-FRQ-000007": 3,
  "SC-JPN-KAN-FRQ-000008": 2,
  "SC-JPN-KAN-FRQ-000009": 2,
  "SC-JPN-KAN-FRQ-000010": 3,
  "SC-JPN-KAN-FRQ-000011": 2,
  "SC-JPN-KAN-FRQ-000012": 3,
  "SC-JPN-KAN-FRQ-000013": 2,
  "SC-JPN-KAN-FRQ-000014": 3,
  "SC-JPN-KAN-FRQ-000015": 2,
  "SC-JPN-KAN-FRQ-000016": 1,
  "SC-JPN-KAN-FRQ-000017": 2,
  "SC-JPN-KAN-FRQ-000018": 3,
  "SC-JPN-KAN-FRQ-000019": 3,
  "SC-JPN-KAN-FRQ-000020": 3,
  "SC-JPN-KAN-FRQ-000021": 3,
  "SC-JPN-KAN-FRQ-000022": 2,
  "SC-JPN-KAN-FRQ-000023": 2,
  "SC-JPN-KAN-FRQ-000024": 2,
  "SC-JPN-KAN-FRQ-000025": 3,
  "SC-JPN-KAN-FRQ-000026": 2,
  "SC-JPN-KAN-FRQ-000027": 1,
  "SC-JPN-KAN-FRQ-000028": 1,
  "SC-JPN-KAN-FRQ-000029": 3,
  "SC-JPN-KAN-FRQ-000030": 1,
  "SC-JPN-KAN-FRQ-000031": 1,
  "SC-JPN-KAN-FRQ-000032": 1,
  "SC-JPN-KAN-FRQ-000033": 2,
  "SC-JPN-KAN-FRQ-000034": 3,
  "SC-JPN-KAN-FRQ-000035": 1,
  "SC-JPN-KAN-FRQ-000036": 1,
  "SC-JPN-KAN-FRQ-000037": 1,
  "SC-JPN-KAN-FRQ-000038": 1,
  "SC-JPN-KAN-FRQ-000039": 1,
  "SC-JPN-KAN-FRQ-000040": 3,
  "SC-JPN-KAN-FRQ-000041": 3,
  "SC-JPN-KAN-FRQ-000042": 3,
  "SC-JPN-KAN-FRQ-000043": 2,
  "SC-JPN-KAN-FRQ-000044": 3,
  "SC-JPN-KAN-FRQ-000045": 2,
  "SC-JPN-KAN-FRQ-000046": 1,
  "SC-JPN-KAN-FRQ-000047": 1,
  "SC-JPN-KAN-FRQ-000048": 1,
  "SC-JPN-KAN-FRQ-000050": 1,
  "SC-JPN-KAN-GAP20-000001": 1,
  "SC-JPN-KAN-GAP20-000002": 3,
  "SC-JPN-KAN-GAP20-000006": 2,
  "SC-JPN-KAN-GAP20-000008": 2,
  "SC-JPN-KAN-GAP20-000009": 2,
  "SC-JPN-KAN-GAP20-000010": 3,
  "SC-JPN-KAN-GAP20-000012": 2,
  "SC-JPN-KAN-GAP20-000013": 2,
  "SC-JPN-KAN-GAP20-000014": 2,
  "SC-JPN-KAN-GAP20-000015": 1,
  "SC-JPN-KAN-GAP20-000016": 3,
  "SC-JPN-KAN-GAP20-000017": 3,
  "SC-JPN-KAN-GAP20-000019": 2,
  "SC-JPN-KAN-GAP20-000020": 1,
  "SC-JPN-KAN-GAP20-000021": 2,
  "SC-JPN-KAN-GAP20-000022": 3,
  "SC-JPN-KAN-GAP20-000024": 1,
  "SC-JPN-KAN-GAP20-000025": 1,
  "SC-JPN-KAN-GAP20-000026": 1,
  "SC-JPN-KAN-GAP20-000027": 2,
  "SC-JPN-KAN-GAP20-000028": 2,
  "SC-JPN-KAN-GAP20-000029": 1,
  "SC-JPN-KAN-GAP20-000030": 2,
  "SC-JPN-KAN-GAP20-000031": 2,
  "SC-JPN-KAN-GAP20-000032": 3,
  "SC-JPN-KAN-GAP20-000033": 2,
  "SC-JPN-KAN-GAP20-000034": 2,
  "SC-JPN-KAN-GAP20-000035": 1,
  "SC-JPN-KAN-GAP20-000036": 2,
  "SC-JPN-KAN-GAP20-000037": 2,
  "SC-JPN-KAN-GAP20-000038": 1,
  "SC-JPN-KAN-GAP20-000039": 2,
  "SC-JPN-KAN-GAP20-000040": 3,
  "SC-JPN-KAN-GAP21-000001": 1,
  "SC-JPN-KAN-GAP21-000002": 2,
  "SC-JPN-KAN-GAP21-000003": 1,
  "SC-JPN-KAN-GAP21-000004": 1,
  "SC-JPN-KAN-GAP21-000005": 2,
  "SC-JPN-KAN-GAP21-000007": 2,
  "SC-JPN-KAN-GAP21-000008": 3,
  "SC-JPN-KAN-GAP21-000009": 1,
  "SC-JPN-KAN-GAP21-000010": 2,
  "SC-JPN-KAN-GAP21-000012": 1,
  "SC-JPN-KAN-GAP21-000013": 3,
  "SC-JPN-KAN-GAP21-000014": 1,
  "SC-JPN-KAN-GAP21-000015": 2,
  "SC-JPN-KAN-GAP21-000016": 2,
  "SC-JPN-KAN-GAP21-000017": 2,
  "SC-JPN-KAN-GAP21-000018": 3,
  "SC-JPN-KAN-GAP21-000019": 1,
  "SC-JPN-KAN-GAP21-000020": 1,
  "SC-JPN-KAN-GAP21-000022": 2,
  "SC-JPN-KAN-GAP21-000023": 2,
  "SC-JPN-KAN-GAP21-000024": 2,
  "SC-JPN-KAN-GAP21-000025": 1,
  "SC-JPN-KAN-GAP21-000027": 1,
  "SC-JPN-KAN-GAP21-000028": 1,
  "SC-JPN-KAN-GAP21-000030": 2,
  "SC-JPN-KAN-GAP21-000032": 1,
  "SC-JPN-KAN-GAP21-000033": 2,
  "SC-JPN-KAN-GAP21-000034": 2,
  "SC-JPN-KAN-GAP21-000035": 2,
  "SC-JPN-KAN-GAP21-000036": 2,
  "SC-JPN-KAN-GAP21-000037": 3,
  "SC-JPN-KAN-GAP21-000038": 1,
  "SC-JPN-KAN-GAP21-000039": 3,
  "SC-JPN-KAN-GAP21-000040": 3,
  "SC-JPN-KAN-PAST-000001": 1,
  "SC-JPN-KAN-PAST-000002": 1,
  "SC-JPN-KAN-PAST-000003": 1,
  "SC-JPN-KAN-PAST-000004": 1,
  "SC-JPN-KAN-PAST-000005": 1,
  "SC-JPN-KAN-PAST-000006": 1,
  "SC-JPN-KAN-PAST-000007": 1,
  "SC-JPN-KAN-PAST-000008": 3,
  "SC-JPN-KAN-PAST-000009": 2,
  "SC-JPN-KAN-PAST-000010": 1,
  "SC-JPN-KAN-PAST-000011": 1,
  "SC-JPN-KAN-PAST-000012": 2,
  "SC-JPN-KAN-PAST-000013": 2,
  "SC-JPN-KAN-PAST-000014": 1,
  "SC-JPN-KAN-PAST-000015": 2,
  "SC-JPN-KAN-PAST-000016": 2,
  "SC-JPN-KAN-PAST-000017": 3,
  "SC-JPN-KAN-PAST-000018": 1,
  "SC-JPN-KAN-PAST-000019": 1,
  "SC-JPN-KAN-PAST-000020": 2,
  "SC-JPN-KAN-PAST-000021": 2,
  "SC-JPN-KAN-PAST-000022": 1,
  "SC-JPN-KAN-PAST-000023": 2,
  "SC-JPN-KAN-PAST-000024": 3,
  "SC-JPN-KAN-PAST-000025": 2,
  "SC-JPN-KAN-PAST-000026": 2,
  "SC-JPN-KAN-PAST-000027": 3,
  "SC-JPN-KAN-PAST-000028": 2,
  "SC-JPN-KAN-PAST-000029": 2,
  "SC-JPN-KAN-PAST-000030": 3,
  "SC-JPN-KANB-20261205-001": 2,
  "SC-JPN-KANB-20261205-002": 2,
  "SC-JPN-KANB-20261205-003": 3,
  "SC-JPN-KANB-20261205-004": 3,
  "SC-JPN-KANB-20261205-005": 1,
  "SC-JPN-KANB-20261205-006": 2,
  "SC-JPN-KANB-20261205-007": 2,
  "SC-JPN-KANB-20261205-008": 3,
  "SC-JPN-KANB-20261205-009": 3,
  "SC-JPN-KANB-20261205-010": 1,
  "SC-JPN-KANB-20261205-011": 2,
  "SC-JPN-KANB-20261205-012": 2,
  "SC-JPN-KANB-20261205-013": 3,
  "SC-JPN-KANB-20261205-014": 1,
  "SC-JPN-KANB-20261205-015": 3,
  "SC-JPN-KANB-20261205-016": 2,
  "SC-JPN-KANB-20261205-017": 2,
  "SC-JPN-KANB-20261205-018": 2,
  "SC-JPN-KANB-20261205-019": 3,
  "SC-JPN-KANB-20261205-020": 2,
  "SC-JPN-KANB-20261205-021": 2,
  "SC-JPN-KOB-20261205-001": 2,
  "SC-JPN-KOB-20261205-002": 2,
  "SC-JPN-KOB-20261205-003": 2,
  "SC-JPN-KOB-20261205-004": 2,
  "SC-JPN-KOB-20261205-005": 2,
  "SC-JPN-KOB-20261205-006": 2,
  "SC-JPN-KOB-20261205-007": 2,
  "SC-JPN-KOB-20261205-008": 2,
  "SC-JPN-KOB-20261205-009": 2,
  "SC-JPN-KOB-20261205-010": 2,
  "SC-JPN-KOB-20261205-011": 2,
  "SC-JPN-KOB-20261205-012": 2,
  "SC-JPN-KOB-20261205-013": 2,
  "SC-JPN-KOB-20261205-014": 2,
  "SC-JPN-KOB-20261205-015": 3,
  "SC-JPN-KOB-20261205-016": 3,
  "SC-JPN-KOB-20261205-017": 3,
  "SC-JPN-KOB-20261205-018": 3,
  "SC-JPN-KOB-20261205-019": 3,
  "SC-JPN-KOB-20261205-020": 3,
  "SC-JPN-KOB-20261205-021": 3,
  "SC-JPN-KOBGRAM-20261205-001": 2,
  "SC-JPN-KOBGRAM-20261205-002": 2,
  "SC-JPN-KOBGRAM-20261205-003": 2,
  "SC-JPN-KOBGRAM-20261205-004": 3,
  "SC-JPN-KOBGRAM-20261205-005": 2,
  "SC-JPN-KOBGRAM-20261205-006": 2,
  "SC-JPN-KOBGRAM-20261205-007": 2,
  "SC-JPN-KOBGRAM-20261205-008": 2,
  "SC-JPN-KOBGRAM-20261205-009": 2,
  "SC-JPN-KOBGRAM-20261205-010": 2,
  "SC-JPN-KOBGRAM-20261205-011": 2,
  "SC-JPN-KOBGRAM-20261205-012": 2,
  "SC-JPN-KOBGRAM-20261205-013": 2,
  "SC-JPN-KOBGRAM-20261205-014": 2,
  "SC-JPN-KOBGRAM-20261205-015": 2,
  "SC-JPN-KOBGRAM-20261205-016": 2,
  "SC-JPN-KOBGRAM-20261205-017": 2,
  "SC-JPN-KOBGRAM-20261205-018": 2,
  "SC-JPN-KOBGRAM-20261205-019": 2,
  "SC-JPN-KOBGRAM-20261205-020": 2,
  "SC-JPN-KOBGRAM-20261205-021": 2,
  "SC-JPN-KOBGRAM-20261205-022": 2,
  "SC-JPN-KOBGRAM-20261205-023": 3,
  "SC-JPN-KOBGRAM-20261205-024": 3,
  "SC-JPN-KOBGRAM-20261205-025": 2,
  "SC-JPN-KOBGRAM-20261205-026": 2,
  "SC-JPN-KOBGRAM-20261205-027": 2,
  "SC-JPN-KOBGRAM-20261205-028": 2,
  "SC-JPN-KOBGRAM-20261205-029": 2,
  "SC-JPN-KOBGRAM-20261205-030": 3,
  "SC-JPN-KOBREAD-20261205-001": 3,
  "SC-JPN-KOBREAD-20261205-002": 3,
  "SC-JPN-KOBREAD-20261205-003": 3,
  "SC-JPN-KOBREAD-20261205-004": 3,
  "SC-JPN-KOBREAD-20261205-005": 3,
  "SC-JPN-KOBREAD-20261205-006": 3,
  "SC-JPN-KOBREAD-20261205-007": 3,
  "SC-JPN-KOBREAD-20261205-008": 3,
  "SC-JPN-KOBREAD-20261205-009": 3,
  "SC-JPN-KOBREAD-20261205-010": 3,
  "SC-JPN-KOBREAD-20261205-011": 3,
  "SC-JPN-KOBREAD-20261205-012": 3,
  "SC-JPN-KOBREAD-20261205-013": 3,
  "SC-JPN-KOBREAD-20261205-014": 3,
  "SC-JPN-KOBREAD-20261205-015": 3,
  "SC-JPN-KOBREAD-20261205-016": 3,
  "SC-JPN-KOBREAD-20261205-017": 3,
  "SC-JPN-KOBREAD-20261205-018": 3,
  "SC-JPN-KOBREAD-20261205-019": 3,
  "SC-JPN-KOBREAD-20261205-020": 3,
  "SC-JPN-KOBREAD-20261205-021": 3,
  "SC-JPN-KOBREAD-20261205-022": 3,
  "SC-JPN-KOBREAD-20261205-023": 3,
  "SC-JPN-KOBREAD-20261205-024": 3,
  "SC-JPN-KOBREAD-20261205-025": 3,
  "SC-JPN-KOBREAD-20261205-026": 3,
  "SC-JPN-KOBREAD-20261205-027": 3,
  "SC-JPN-KOBREAD-20261205-028": 3,
  "SC-JPN-KOBVOC-20261205-001": 2,
  "SC-JPN-KOBVOC-20261205-002": 2,
  "SC-JPN-KOBVOC-20261205-003": 2,
  "SC-JPN-KOBVOC-20261205-004": 2,
  "SC-JPN-KOBVOC-20261205-005": 2,
  "SC-JPN-KOBVOC-20261205-006": 2,
  "SC-JPN-KOBVOC-20261205-007": 3,
  "SC-JPN-KOBVOC-20261205-008": 3,
  "SC-JPN-KOBVOC-20261205-009": 3,
  "SC-JPN-KOBVOC-20261206-001": 3,
  "SC-JPN-KOBVOC-20261206-002": 2,
  "SC-JPN-KOBVOC-20261206-003": 2,
  "SC-JPN-KOBVOC-20261206-004": 3,
  "SC-JPN-KOBVOC-20261206-005": 2,
  "SC-JPN-KOBVOC-20261206-006": 2,
  "SC-JPN-KOBVOC-20261206-007": 3,
  "SC-JPN-KOBVOC-20261206-008": 2,
  "SC-JPN-KOBVOC-20261206-009": 2,
  "SC-JPN-KOBVOC-20261206-010": 3,
  "SC-JPN-KOBVOC-20261206-011": 2,
  "SC-JPN-KOBVOC-20261206-012": 2,
  "SC-JPN-KOBVOC-20261206-013": 3,
  "SC-JPN-KOBVOC-20261206-014": 2,
  "SC-JPN-KOBVOC-20261206-015": 2,
  "SC-JPN-KOBVOC-20261206-016": 3,
  "SC-JPN-KOBVOC-20261206-017": 2,
  "SC-JPN-KOBVOC-20261206-018": 2,
  "SC-JPN-KOT-000001": 3,
  "SC-JPN-KOT-000002": 3,
  "SC-JPN-KOT-000003": 2,
  "SC-JPN-KOT-000004": 2,
  "SC-JPN-KOT-000005": 3,
  "SC-JPN-KOT-000006": 2,
  "SC-JPN-KOT-000007": 3,
  "SC-JPN-KOT-000008": 2,
  "SC-JPN-KOT-000009": 2,
  "SC-JPN-KOT-000010": 2,
  "SC-JPN-KOT-000011": 2,
  "SC-JPN-KOT-000012": 2,
  "SC-JPN-KOT-000014": 2,
  "SC-JPN-KOT-000015": 2,
  "SC-JPN-KOT-000016": 2,
  "SC-JPN-KOT-000017": 2,
  "SC-JPN-KOT-000018": 2,
  "SC-JPN-KOT-000019": 3,
  "SC-JPN-KOT-000020": 2,
  "SC-JPN-KOT-000021": 2,
  "SC-JPN-KOT-000022": 2,
  "SC-JPN-KOT-000023": 2,
  "SC-JPN-KOT-000024": 2,
  "SC-JPN-KOT-000025": 2,
  "SC-JPN-KOT-000026": 2,
  "SC-JPN-KOT-000027": 2,
  "SC-JPN-KOT-000028": 2,
  "SC-JPN-KOT-000029": 2,
  "SC-JPN-KOT-000030": 1,
  "SC-JPN-KOT-000031": 2,
  "SC-JPN-KOT-20261206-001": 2,
  "SC-JPN-KOT-20261206-002": 3,
  "SC-JPN-KOT-20261206-003": 2,
  "SC-JPN-KOT-20261206-004": 2,
  "SC-JPN-KOT-20261206-005": 2,
  "SC-JPN-KOT-20261208-001": 2,
  "SC-JPN-KOT-20261208-002": 2,
  "SC-JPN-KOT-20261208-003": 2,
  "SC-JPN-KOT-20261208-004": 2,
  "SC-JPN-KUN-20261205-001": 2,
  "SC-JPN-KUN-20261205-002": 3,
  "SC-JPN-KUN-20261205-003": 2,
  "SC-JPN-KUN-20261205-004": 3,
  "SC-JPN-KUN-20261205-005": 2,
  "SC-JPN-KUN-20261205-006": 3,
  "SC-JPN-KUN-20261205-007": 2,
  "SC-JPN-KUN-20261205-008": 2,
  "SC-JPN-KUN-20261205-009": 3,
  "SC-JPN-KUN-20261205-010": 2,
  "SC-JPN-KUN-20261205-011": 2,
  "SC-JPN-KUN-20261205-012": 3,
  "SC-JPN-KUN-20261205-013": 2,
  "SC-JPN-KUN-20261205-014": 3,
  "SC-JPN-KUN-20261205-015": 2,
  "SC-JPN-KUN-20261205-016": 2,
  "SC-JPN-KUN-20261205-017": 2,
  "SC-JPN-KUN-20261205-018": 3,
  "SC-JPN-KUN-20261205-019": 3,
  "SC-JPN-KUN-20261205-020": 3,
  "SC-JPN-KUN-20261205-021": 2,
  "SC-JPN-KUN-20261205-022": 2,
  "SC-JPN-KUN-20261205-023": 2,
  "SC-JPN-KUN-20261205-024": 2,
  "SC-JPN-KUN-20261205-025": 1,
  "SC-JPN-KUN-20261205-026": 3,
  "SC-JPN-KUN-20261205-027": 3,
  "SC-JPN-LAG-000001": 1,
  "SC-JPN-LAG-000002": 1,
  "SC-JPN-LAG-000003": 2,
  "SC-JPN-LAG-000004": 1,
  "SC-JPN-LAG-000005": 2,
  "SC-JPN-LAG-000006": 1,
  "SC-JPN-LAG-000007": 3,
  "SC-JPN-LAG-000008": 2,
  "SC-JPN-LAG-000009": 3,
  "SC-JPN-LAG-000010": 2,
  "SC-JPN-LAG-000011": 2,
  "SC-JPN-LAG-000013": 1,
  "SC-JPN-LAG-000021": 1,
  "SC-JPN-LAG-000022": 1,
  "SC-JPN-LAG-000024": 2,
  "SC-JPN-LAG-000025": 3,
  "SC-JPN-LAG-000027": 3,
  "SC-JPN-LAG-000028": 2,
  "SC-JPN-LIT-000006": 1,
  "SC-JPN-LIT-000007": 3,
  "SC-JPN-NOVB-20261205-001": 2,
  "SC-JPN-NOVB-20261205-002": 2,
  "SC-JPN-NOVB-20261205-003": 2,
  "SC-JPN-NOVB-20261205-004": 2,
  "SC-JPN-NOVB-20261205-005": 2,
  "SC-JPN-NOVB-20261205-006": 2,
  "SC-JPN-NOVB-20261205-007": 3,
  "SC-JPN-NOVB-20261205-008": 2,
  "SC-JPN-NOVB-20261205-009": 2,
  "SC-JPN-NOVB-20261205-010": 2,
  "SC-JPN-NOVB-20261205-011": 2,
  "SC-JPN-NOVB-20261205-012": 2,
  "SC-JPN-NOVB-20261205-013": 3,
  "SC-JPN-NOVB-20261205-014": 2,
  "SC-JPN-NOVB-20261205-015": 3,
  "SC-JPN-NOVB-20261205-016": 2,
  "SC-JPN-NOVB-20261205-017": 2,
  "SC-JPN-NOVB-20261205-018": 2,
  "SC-JPN-NOVB-20261205-019": 2,
  "SC-JPN-NOVB-20261205-020": 2,
  "SC-JPN-NOVB-20261205-021": 3,
  "SC-JPN-NOVB-20261205-022": 2,
  "SC-JPN-NOVB-20261205-023": 2,
  "SC-JPN-NOVB-20261205-024": 3,
  "SC-JPN-NOVB-20261205-025": 3,
  "SC-JPN-NOVB-20261205-026": 3,
  "SC-JPN-POEB-20261205-001": 1,
  "SC-JPN-POEB-20261205-002": 1,
  "SC-JPN-POEB-20261205-003": 1,
  "SC-JPN-POEB-20261205-004": 1,
  "SC-JPN-POEB-20261205-005": 1,
  "SC-JPN-POEB-20261205-006": 2,
  "SC-JPN-POEB-20261205-007": 1,
  "SC-JPN-POEB-20261205-008": 1,
  "SC-JPN-POEB-20261205-009": 1,
  "SC-JPN-POEB-20261205-010": 2,
  "SC-JPN-POEB-20261205-011": 2,
  "SC-JPN-POEB-20261205-012": 3,
  "SC-JPN-POEB-20261205-013": 2,
  "SC-JPN-POEB-20261205-014": 1,
  "SC-JPN-POEB-20261205-015": 2,
  "SC-JPN-POEB-20261205-016": 1,
  "SC-JPN-POEB-20261205-017": 2,
  "SC-JPN-POEB-20261205-018": 1,
  "SC-JPN-POEB-20261205-019": 2,
  "SC-JPN-POEB-20261205-020": 2,
  "SC-JPN-POEB-20261205-021": 3,
  "SC-JPN-POEB-20261205-022": 2,
  "SC-JPN-POEB-20261205-023": 3,
  "SC-JPN-POEB-20261205-024": 2,
  "SC-JPN-POEB-20261205-025": 3,
  "SC-JPN-POEB-20261205-026": 3,
  "SC-JPN-POS-20261205-001": 2,
  "SC-JPN-POS-20261205-002": 2,
  "SC-JPN-POS-20261205-003": 2,
  "SC-JPN-POS-20261205-004": 2,
  "SC-JPN-POS-20261205-005": 2,
  "SC-JPN-POS-20261205-006": 2,
  "SC-JPN-POS-20261205-007": 2,
  "SC-JPN-POS-20261205-008": 2,
  "SC-JPN-POS-20261205-009": 3,
  "SC-JPN-POS-20261205-010": 3,
  "SC-JPN-POS-20261205-011": 3,
  "SC-JPN-POS-20261205-012": 3,
  "SC-JPN-POS-20261205-013": 3,
  "SC-JPN-POS-20261205-014": 3,
  "SC-JPN-POS-20261205-015": 3,
  "SC-JPN-POS-20261205-016": 3,
  "SC-JPN-PRI60-000001": 1,
  "SC-JPN-PRI61-000001": 2,
  "SC-JPN-PRI62-000001": 2,
  "SC-JPN-PRI63-000001": 2,
  "SC-JPN-PRI64-000001": 1,
  "SC-JPN-PRI66-000001": 3,
  "SC-JPN-PRI67-000001": 2,
  "SC-JPN-PRI70-000001": 1,
  "SC-JPN-PRI71-000001": 2,
  "SC-JPN-PRI72-000001": 1,
  "SC-JPN-PRI73-000001": 2,
  "SC-JPN-PRI75-000001": 2,
  "SC-JPN-PRI76-000001": 3,
  "SC-JPN-PRO-000001": 2,
  "SC-JPN-PRO-000002": 2,
  "SC-JPN-PRO-000003": 1,
  "SC-JPN-PRO-000004": 2,
  "SC-JPN-PRO-000005": 1,
  "SC-JPN-PRO-000006": 2,
  "SC-JPN-PRO-000007": 2,
  "SC-JPN-PRO-000008": 2,
  "SC-JPN-PRO-000009": 2,
  "SC-JPN-PRO-000010": 3,
  "SC-JPN-PRO-000011": 3,
  "SC-JPN-PRO-000012": 2,
  "SC-JPN-PRO-000013": 2,
  "SC-JPN-PRO-000014": 2,
  "SC-JPN-PRO-000015": 2,
  "SC-JPN-PRO-000016": 1,
  "SC-JPN-PRO-000017": 3,
  "SC-JPN-PRO-000018": 2,
  "SC-JPN-PRO-000019": 2,
  "SC-JPN-PRO-000020": 2,
  "SC-JPN-PRO-20261206-001": 2,
  "SC-JPN-PRO-20261206-002": 3,
  "SC-JPN-PRO-20261206-003": 2,
  "SC-JPN-PRO-20261206-004": 3,
  "SC-JPN-R2-20261206-001": 2,
  "SC-JPN-R2-20261206-002": 2,
  "SC-JPN-R2-20261206-003": 1,
  "SC-JPN-REA-000008": 3,
  "SC-JPN-REA-000009": 3,
  "SC-JPN-REA-000010": 3,
  "SC-JPN-REA-000031": 1,
  "SC-JPN-REA-000032": 1,
  "SC-JPN-REA-000033": 1,
  "SC-JPN-REA-000034": 1,
  "SC-JPN-REA-000051": 1,
  "SC-JPN-REA-000052": 2,
  "SC-JPN-REA-000053": 1,
  "SC-JPN-REA-000054": 1,
  "SC-JPN-REA-000059": 1,
  "SC-JPN-REA-000060": 1,
  "SC-JPN-REA-000061": 2,
  "SC-JPN-REA-000062": 1,
  "SC-JPN-REA-000063": 1,
  "SC-JPN-REA-000064": 1,
  "SC-JPN-REA-000065": 2,
  "SC-JPN-REA-000066": 3,
  "SC-JPN-REA-000067": 3,
  "SC-JPN-REA-000068": 3,
  "SC-JPN-REA-000069": 2,
  "SC-JPN-REA-000070": 3,
  "SC-JPN-REA-000071": 3,
  "SC-JPN-REA-000072": 1,
  "SC-JPN-REA-000073": 1,
  "SC-JPN-REA-000074": 3,
  "SC-JPN-REA-000075": 3,
  "SC-JPN-REA-000076": 1,
  "SC-JPN-REA-000077": 3,
  "SC-JPN-READ-20261205-001": 3,
  "SC-JPN-READ-20261205-002": 2,
  "SC-JPN-READ-20261205-003": 3,
  "SC-JPN-READ-20261205-004": 3,
  "SC-JPN-READ-20261205-005": 2,
  "SC-JPN-READ-20261205-006": 2,
  "SC-JPN-READ-20261205-007": 3,
  "SC-JPN-READ-20261205-008": 2,
  "SC-JPN-READ-20261205-009": 2,
  "SC-JPN-READ-20261205-010": 1,
  "SC-JPN-READ-20261205-011": 3,
  "SC-JPN-READB-20261207-001": 3,
  "SC-JPN-READB-20261207-002": 2,
  "SC-JPN-READB-20261207-003": 3,
  "SC-JPN-READB-20261207-004": 2,
  "SC-JPN-READB-20261207-005": 2,
  "SC-JPN-READB-20261207-006": 3,
  "SC-JPN-READB-20261207-007": 3,
  "SC-JPN-READB-20261207-008": 3,
  "SC-JPN-REASON-20261205-001": 3,
  "SC-JPN-REASON-20261205-002": 3,
  "SC-JPN-REASON-20261205-003": 3,
  "SC-JPN-REASON-20261205-004": 3,
  "SC-JPN-REASON-20261205-005": 3,
  "SC-JPN-REASON-20261205-006": 3,
  "SC-JPN-REASON-20261205-007": 3,
  "SC-JPN-REASON-20261205-008": 3,
  "SC-JPN-REASON-20261205-009": 3,
  "SC-JPN-REASON-20261205-010": 3,
  "SC-JPN-REASON-20261205-011": 3,
  "SC-JPN-REASON-20261205-012": 3,
  "SC-JPN-REASON-20261205-013": 3,
  "SC-JPN-REASON-20261205-014": 3,
  "SC-JPN-REASON-20261205-015": 3,
  "SC-JPN-REASON-20261205-016": 3,
  "SC-JPN-REASON-20261205-017": 3,
  "SC-JPN-REASON-20261205-018": 3,
  "SC-JPN-REASON-20261205-019": 3,
  "SC-JPN-REASON-20261205-020": 3,
  "SC-JPN-REASON-20261205-021": 3,
  "SC-JPN-REASON-20261205-022": 3,
  "SC-JPN-REASON-20261205-023": 3,
  "SC-JPN-REASON-20261205-024": 3,
  "SC-JPN-REASON-20261205-025": 3,
  "SC-JPN-REASON-20261205-026": 3,
  "SC-JPN-REASON-20261205-027": 3,
  "SC-JPN-REASON-20261205-028": 3,
  "SC-JPN-RVOC-20261205-001": 3,
  "SC-JPN-RVOC-20261205-002": 3,
  "SC-JPN-RVOC-20261205-003": 3,
  "SC-JPN-RVOC-20261205-004": 2,
  "SC-JPN-RVOC-20261205-005": 3,
  "SC-JPN-RVOC-20261205-006": 3,
  "SC-JPN-RVOC-20261205-007": 2,
  "SC-JPN-RVOC-20261205-008": 2,
  "SC-JPN-RVOC-20261205-009": 2,
  "SC-JPN-RVOC-20261205-010": 2,
  "SC-JPN-RVOC-20261205-011": 2,
  "SC-JPN-RVOC-20261205-012": 3,
  "SC-JPN-RVOC-20261205-013": 2,
  "SC-JPN-SENT-20261206-001": 2,
  "SC-JPN-SENT-20261206-002": 2,
  "SC-JPN-SENT-20261206-003": 3,
  "SC-JPN-SENT-20261206-004": 2,
  "SC-JPN-STRUCT-20261206-001": 3,
  "SC-JPN-STRUCT-20261206-002": 2,
  "SC-JPN-STRUCT-20261206-003": 2,
  "SC-JPN-STRUCT-20261206-004": 2,
  "SC-JPN-STRUCT-20261206-005": 3,
  "SC-JPN-STRUCT-20261206-006": 2,
  "SC-JPN-STRUCT-20261206-007": 2,
  "SC-JPN-STRUCT-20261206-008": 3,
  "SC-JPN-STRUCT-20261206-009": 2,
  "SC-JPN-STRUCT-20261206-010": 2,
  "SC-JPN-STRUCT-20261206-011": 2,
  "SC-JPN-STRUCT-20261206-012": 2,
  "SC-JPN-STRUCT-20261206-013": 3,
  "SC-JPN-STRUCT-20261206-014": 2,
  "SC-JPN-STRUCT-20261206-015": 2,
  "SC-JPN-STRUCT-20261206-016": 3,
  "SC-JPN-STRUCT-20261206-017": 2,
  "SC-JPN-STRUCT-20261206-018": 2,
  "SC-JPN-STRUCT-20261206-019": 2,
  "SC-JPN-STRUCT-20261206-020": 3,
  "SC-JPN-STRUCT-20261206-021": 2,
  "SC-JPN-STRUCT-20261206-022": 3,
  "SC-JPN-STRUCT-20261206-023": 3,
  "SC-JPN-STRUCT-20261206-024": 3,
  "SC-JPN-STRUCT-20261206-025": 3,
  "SC-JPN-STRUCT-20261206-026": 2,
  "SC-JPN-STRUCT-20261206-027": 3,
  "SC-JPN-STRUCT-20261206-028": 3,
  "SC-JPN-SUMB-20261205-001": 2,
  "SC-JPN-SUMB-20261205-002": 2,
  "SC-JPN-SUMB-20261205-003": 2,
  "SC-JPN-SUMB-20261205-004": 3,
  "SC-JPN-SUMB-20261205-005": 2,
  "SC-JPN-SUMB-20261205-006": 3,
  "SC-JPN-SUMB-20261205-007": 2,
  "SC-JPN-SUMB-20261205-008": 3,
  "SC-JPN-SUMB-20261205-009": 2,
  "SC-JPN-SUMB-20261205-010": 1,
  "SC-JPN-SUMB-20261205-011": 2,
  "SC-JPN-SUMB-20261205-012": 2,
  "SC-JPN-SUMB-20261205-013": 2,
  "SC-JPN-SUMB-20261205-014": 3,
  "SC-JPN-SUMB-20261205-015": 3,
  "SC-JPN-SUMB-20261205-016": 2,
  "SC-JPN-SUMB-20261205-017": 2,
  "SC-JPN-SYN-000001": 1,
  "SC-JPN-SYN-000002": 1,
  "SC-JPN-SYN-000003": 3,
  "SC-JPN-SYN-000004": 1,
  "SC-JPN-SYN-000005": 2,
  "SC-JPN-SYN-000006": 1,
  "SC-JPN-SYN-000007": 2,
  "SC-JPN-SYN-000008": 2,
  "SC-JPN-SYN-000009": 3,
  "SC-JPN-SYN-000010": 2,
  "SC-JPN-SYN-000011": 1,
  "SC-JPN-SYN-000013": 3,
  "SC-JPN-SYN-000014": 1,
  "SC-JPN-SYN-000015": 1,
  "SC-JPN-SYN-000016": 1,
  "SC-JPN-SYN-000017": 1,
  "SC-JPN-SYN-000018": 1,
  "SC-JPN-SYN-000019": 1,
  "SC-JPN-SYN-000020": 1,
  "SC-JPN-SYN-000021": 2,
  "SC-JPN-SYN-000022": 2,
  "SC-JPN-SYN-000023": 3,
  "SC-JPN-SYN-000024": 2,
  "SC-JPN-SYN-000025": 2,
  "SC-JPN-SYN-000026": 3,
  "SC-JPN-SYN-000027": 3,
  "SC-JPN-SYN-000028": 2,
  "SC-JPN-SYN-000029": 2,
  "SC-JPN-SYN-000030": 3,
  "SC-JPN-SYN-000031": 2,
  "SC-JPN-SYN-000032": 2,
  "SC-JPN-VOC-000013": 1,
  "SC-JPN-VOC-000014": 1,
  "SC-JPN-VOC-000015": 1,
  "SC-JPN-VOC-000016": 1,
  "SC-JPN-VOC-000017": 1,
  "SC-JPN-VOC-000018": 1,
  "SC-JPN-VOC-000037": 1,
  "SC-JPN-VOC-000038": 2,
  "SC-JPN-VOC-GAP19-000003": 3,
  "SC-JPN-VOC-GAP19-000005": 2,
  "SC-JPN-VOC-GAP19-000013": 2,
  "SC-JPN-VOC-GAP19-000014": 2,
  "SC-JPN-VOC-GAP19-000016": 2,
  "SC-JPN-VOC-GAP19-000017": 2,
  "SC-JPN-VOC-GAP19-000018": 2,
  "SC-JPN-VOC-GAP19-000020": 2,
  "SC-JPN-VOCB-20261205-001": 2,
  "SC-JPN-VOCB-20261205-002": 3,
  "SC-JPN-VOCB-20261205-003": 2,
  "SC-JPN-VOCB-20261205-004": 1,
  "SC-JPN-VOCB-20261205-005": 2,
  "SC-JPN-VOCB-20261205-006": 2,
  "SC-JPN-VOCB-20261205-007": 2,
  "SC-JPN-VOCB-20261205-008": 2,
  "SC-JPN-VOCB-20261205-009": 3,
  "SC-JPN-VOCB-20261205-010": 2,
  "SC-JPN-VOCB-20261205-011": 3,
  "SC-JPN-VOCB-20261205-012": 3,
  "SC-JPN-VOCB-20261205-013": 2,
  "SC-JPN-VOCB-20261205-014": 3,
  "SC-JPN-VOCB-20261205-015": 2,
  "SC-JPN-VOCB-20261205-016": 2,
  "SC-JPN-VOCB-20261205-017": 2,
  "SC-JPN-VOCB-20261205-018": 3,
  "SC-JPN-YOJ-000001": 1,
  "SC-JPN-YOJ-000002": 3,
  "SC-JPN-YOJ-000003": 1,
  "SC-JPN-YOJ-000004": 1,
  "SC-JPN-YOJ-000005": 2,
  "SC-JPN-YOJ-000006": 3,
  "SC-JPN-YOJ-000007": 3,
  "SC-JPN-YOJ-000008": 2,
  "SC-JPN-YOJ-000009": 3,
  "SC-JPN-YOJ-000010": 2,
  "SC-JPN-YOJ-000011": 1,
  "SC-JPN-YOJ-000012": 2,
  "SC-JPN-YOJ-000013": 1,
  "SC-JPN-YOJ-000014": 2,
  "SC-JPN-YOJ-000015": 2,
  "SC-JPN-YOJ-000016": 2,
  "SC-JPN-YOJ-000017": 1,
  "SC-JPN-YOJ-000018": 1,
  "SC-JPN-YOJ-000019": 1,
  "SC-JPN-YOJ-000020": 1,
  "SC-JPN-YOJ-000021": 2,
  "SC-JPN-YOJ-000022": 2,
  "SC-JPN-YOJ-000023": 3,
  "SC-JPN-YOJ-000024": 3,
  "SC-JPN-YOJ-000025": 2,
  "SC-JPN-YOJ-000026": 1,
  "SC-JPN-YOJ-000027": 2,
  "SC-JPN-YOJ-000028": 2,
  "SC-JPN-YOJ-000029": 1,
  "SC-JPN-YOJ-000030": 3,
  "SC-JPN-YOJ-000031": 2,
  "SC-JPN-YOJ-000032": 3,
  "SC-JPN-YOJ-000033": 2,
  "SC-JPN-YOJ-000034": 2,
  "SC-JPN-YOJ-000035": 1,
  "SC-JPN-YOJ-000036": 2,
  "SC-JPN-YOJ-000037": 2,
  "SC-JPN-YOJ-000038": 2,
  "SC-JPN-YOJ-000039": 3,
  "SC-JPN-YOJ-000040": 1,
  "SC-JPN-YOJ-000041": 2,
  "SC-JPN-YOJ-000042": 2,
  "SC-JPN-YOJ-000043": 1,
  "SC-JPN-YOJ-000044": 1,
  "SC-JPN-YOJ-000045": 1,
  "SC-JPN-YOJ-000046": 2,
  "SC-JPN-YOJ-000047": 2,
  "SC-JPN-YOJ-000048": 2,
  "SC-JPN-YOJ-000049": 2,
  "SC-JPN-YOJ-000050": 2,
  "SC-JPN-YOJ-20261206-F01": 1,
  "SC-JPN-YOJ-20261206-F02": 1,
  "SC-JPN-YOJ-20261206-F03": 2,
  "SC-JPN-YOJ-20261206-F04": 3,
  "SHR-JPN-FIN-20261209-001": 1,
  "SHR-JPN-FIN-20261209-002": 2,
  "SHR-JPN-FIN-20261209-003": 2,
  "SHR-JPN-FIN-20261209-004": 2,
  "SHR-JPN-FIN-20261209-005": 1,
  "SHR-JPN-FIN-20261209-006": 2,
  "SHR-JPN-FIN-20261209-007": 1,
  "SHR-JPN-FIN-20261209-008": 1,
  "SHR-KAN-20261123-003": 1,
  "SHR-KAN-20261123-005": 1,
  "SHR-KAN-20261123-006": 1,
  "SHR-WEB-20261124-004": 2,
  "SHR-WEB-20261124-005": 2,
  "SHR-WEB-20261124-006": 2,
  "SHR-WEB-20261124-007": 2,
  "SHR-WEB-20261124-008": 3
});
const REVIEWED_SCI_SMR_PRIORITY = Object.freeze({"SHR-HS-SCI-20261213-SMR-001":2,"SHR-HS-SCI-20261213-SMR-002":2,"SHR-HS-SCI-20261213-SMR-003":2,"SHR-HS-SCI-20261213-SMR-004":2,"SHR-HS-SCI-20261213-SMR-005":2,"SHR-HS-SCI-20261213-SMR-006":3,"SHR-HS-SCI-20261213-SMR-007":3,"SHR-HS-SCI-20261213-SMR-008":2,"SHR-HS-SCI-20261213-SMR-009":2,"SHR-HS-SCI-20261213-SMR-010":2,"SHR-HS-SCI-20261213-SMR-011":3,"SHR-HS-SCI-20261213-SMR-012":2,"SHR-HS-SCI-20261213-SMR-013":2,"SHR-HS-SCI-20261213-SMR-014":3,"SHR-HS-SCI-20261213-SMR-015":2,"SHR-HS-SCI-20261213-SMR-016":2,"SHR-HS-SCI-20261213-SMR-017":2,"SHR-HS-SCI-20261213-SMR-018":3,"SHR-HS-SCI-20261213-SMR-019":1,"SHR-HS-SCI-20261213-SMR-020":2,"SHR-HS-SCI-20261213-SMR-021":2,"SHR-HS-SCI-20261213-SMR-022":2,"SHR-HS-SCI-20261213-SMR-023":3,"SHR-HS-SCI-20261213-SMR-024":3,"SHR-HS-SCI-20261213-SMR-025":2});
const REVIEWED_MAT_REG_PRIORITY = Object.freeze({"SC-MAT-NUM-000120":3,"SC-MAT-NUM-000161":2,"SC-MAT-NUM-000183":2,"SC-MAT-NUM-000184":3,"SC-MAT-NUM-000185":2,"SC-MAT-NUM-000119":2,"SC-MAT-NUM-000160":3,"SHR-HS-MAT-20261206-PAT-001":1,"SHR-HS-MAT-20261206-PAT-002":2,"SHR-HS-MAT-20261206-PAT-003":1,"SHR-HS-MAT-20261206-PAT-004":1,"SHR-HS-MAT-20261206-PAT-005":3,"SHR-HS-MAT-20261206-PAT-006":1,"SHR-HS-MAT-20261206-PAT-007":3,"SHR-HS-MAT-20261206-PAT-008":2,"SHR-HS-MAT-20261206-PAT-009":2,"SHR-HS-MAT-20261206-PAT-010":2,"SHR-HS-MAT-20261206-PAT-011":1,"SHR-HS-MAT-20261206-PAT-012":2,"SHR-HS-MAT-20261206-PAT-013":3,"SHR-HS-MAT-20261206-PAT-014":1,"SHR-HS-MAT-20261206-PAT-015":1,"SHR-HS-MAT-20261206-PAT-016":2,"SHR-HS-MAT-20261206-PAT-017":2,"SHR-HS-MAT-20261206-PAT-018":2,"SHR-HS-MAT-20261206-PAT-019":1,"SHR-HS-MAT-20261206-PAT-020":3,"SHR-HS-MAT-20261206-PAT-021":2,"SHR-HS-MAT-20261206-PAT-022":2,"SHR-HS-MAT-20261206-PAT-023":3,"SHR-HS-MAT-20261212-REG-G1-001":3,"SHR-HS-MAT-20261212-REG-G1-002":2,"SHR-HS-MAT-20261212-REG-G1-003":2,"SHR-HS-MAT-20261212-REG-G1-004":2,"SHR-HS-MAT-20261212-REG-G1-005":2,"SHR-HS-MAT-20261212-REG-G1-006":2,"SHR-HS-MAT-20261212-REG-G1-007":3,"SHR-HS-MAT-20261212-REG-G1-008":2,"SHR-HS-MAT-20261212-REG-G3-001":3,"SHR-HS-MAT-20261212-REG-G3-002":3,"SHR-HS-MAT-20261212-REG-G3-003":2,"SHR-HS-MAT-20261212-REG-G3-004":3,"SHR-HS-MAT-20261212-REG-G3-005":2,"SHR-HS-MAT-20261212-REG-G3-006":3,"SHR-HS-MAT-20261212-REG-G3-007":2,"SHR-HS-MAT-20261212-REG-G3-008":2,"SHR-HS-MAT-20261212-REG-G3-009":3,"SHR-HS-MAT-20261212-REG-G3-010":2,"SHR-HS-MAT-20261212-REG-G3-011":3,"SHR-HS-MAT-20261212-REG-G3-012":2,"SHR-HS-MAT-20261212-REG-G3-013":3,"SHR-HS-MAT-20261212-REG-G3-014":2,"SHR-HS-MAT-20261212-REG-G3-015":2,"SHR-HS-MAT-20261212-REG-G3-016":3,"SHR-HS-MAT-20261212-REG-G3-017":3,"SHR-HS-MAT-20261212-REG-G3-018":2,"SHR-HS-MAT-20261212-REG-G3-019":3,"SHR-HS-MAT-20261212-REG-G3-020":2,"SHR-HS-MAT-20261212-REG-G3-021":2,"SHR-HS-MAT-20261212-REG-G3-022":2,"SHR-HS-MAT-20261213-REG-G3-023":2});
// Isolated opt-in pilot: the approved ID set, not raw grade or a substring, defines the scope.
const REVIEWED_ENG_PPG_PRIORITY = Object.freeze({"SC-ENG-GAP3-APP-000006":2,"SC-ENG-GAP29-000001":1,"SC-ENG-PRI56-000005":3,"SC-ENG-PER-20261205-010":2,"SC-ENG-PER-20261205-012":3,"SHR-HS-ENG-20261206-PPG-001":1,"SHR-HS-ENG-20261206-PPG-002":1,"SHR-HS-ENG-20261206-PPG-003":3,"SHR-HS-ENG-20261206-PPG-004":1,"SHR-HS-ENG-20261206-PPG-005":1,"SHR-HS-ENG-20261206-PPG-006":3,"SHR-HS-ENG-20261206-PPG-007":3,"SHR-HS-ENG-20261206-PPG-008":1,"SHR-HS-ENG-20261206-PPG-009":1,"SHR-HS-ENG-20261206-PPG-010":3,"SHR-HS-ENG-20261206-PPG-011":1,"SHR-HS-ENG-20261206-PPG-012":1,"SHR-HS-ENG-20261206-PPG-013":2,"SHR-HS-ENG-20261206-PPG-014":1,"SHR-HS-ENG-20261206-PPG-015":3,"SHR-HS-ENG-20261206-PPG-016":2,"SHR-HS-ENG-20261206-PPG-017":3,"SHR-HS-ENG-20261206-PPG-018":3,"SHR-HS-ENG-20261206-PPG-019":3,"SHR-HS-ENG-20261206-PPG-020":3,"SHR-HS-ENG-20261206-PPG-021":1,"SHR-HS-ENG-20261206-PPG-022":3,"SHR-HS-ENG-20261206-PPG-023":2,"SHR-HS-ENG-20261206-PPG-024":3,"SHR-HS-ENG-20261206-PPG-026":3});
function englishPpgMeta(q){
  if(q.subject==="英語"&&Object.hasOwn(REVIEWED_ENG_PPG_PRIORITY,q.id))return {english_ppg_priority:REVIEWED_ENG_PPG_PRIORITY[q.id]};
  return {};
}
// The pilot must never silently fall back to a broad range or an incomplete approved set.
function englishPpgSet(params,approved){
  if(!params.getAll("classification").includes("eng-ppg-v1"))return null;
  const one=(key,value)=>params.getAll(key).length===1&&params.get(key)===value;
  const path=JSON.stringify(["文法","現在完了進行形","中3"]);
  const valid=one("subject","英語")&&one("classification","eng-ppg-v1")&&one("range",path)&&
    params.getAll("mode").length===1&&["normal","unseen","wrong","marked"].includes(params.get("mode"))&&
    params.getAll("count").length===1&&["5","10","20","all"].includes(params.get("count"))&&
    !params.has("practice_set")&&!params.has("scope_preview");
  if(!valid)throw Error("Invalid English practice set");
  const byId=new Map(approved.map(q=>[q.id,q]));
  const rows=Object.keys(REVIEWED_ENG_PPG_PRIORITY).map(id=>byId.get(id));
  return rows.every(q=>q&&q.subject==="英語"&&["中3","中1〜中3"].includes(q.grade)&&q.field_name==="文法"&&["現在完了","現在完了進行形"].includes(q.topic_name))?rows:[];
}
// Reviewed focus sets use exact approved IDs; raw classification remains unchanged.
const REVIEWED_MAT_ANGLE_PRIORITY=Object.freeze({"SC-MAT-GEO-000007":2,"SC-MAT-GEO-000035":1,"SC-MAT-GEO-000066":1,"SC-MAT-GEO-000068":1,"SC-MAT-GEO-000200":3,"SC-MAT-GEO-000201":2,"SC-MAT-GEO-000202":3,"SC-MAT-GAP-STD-000025":2,"SC-MAT-GAP23-000002":3,"SHR-HS-MAT-20261210-ANGLE-01":3,"SHR-HS-MAT-20261210-ANGLE-02":1,"SHR-HS-MAT-20261210-ANGLE-03":2,"SHR-HS-MAT-20261210-ANGLE-04":2,"SHR-HS-MAT-20261210-ANGLE-05":3,"SHR-HS-MAT-20261210-ANGLE-06":2,"SHR-HS-MAT-20261210-ANGLE-07":1,"SHR-HS-MAT-20261210-ANGLE-08":2,"SHR-HS-MAT-20261210-ANGLE-09":3,"SHR-HS-MAT-20261210-ANGLE-10":2,"SHR-HS-MAT-20261210-ANGLE-11":3,"SHR-HS-MAT-20261210-ANGLE-12":2,"SHR-HS-MAT-20261210-ANGLE-13":2,"SHR-HS-MAT-20261210-ANGLE-14":2,"SHR-HS-MAT-20261210-ANGLE-15":3,"SHR-HS-MAT-20261210-ANGLE-16":2,"SHR-HS-MAT-20261210-ANGLE-17":2,"SHR-HS-MAT-20261210-ANGLE-18":3,"SHR-HS-MAT-20261210-ANGLE-19":2,"SHR-HS-MAT-20261210-ANGLE-20":3,"SHR-HS-MAT-20261210-ANGLE-21":2,"SHR-HS-MAT-20261210-ANGLE-22":2,"SHR-HS-MAT-20261210-ANGLE-23":3,"SHR-HS-MAT-20261210-ANGLE-24":2,"SHR-HS-MAT-20261210-ANGLE-25":3,"SHR-HS-MAT-20261210-ANGLE-26":3});
function mathAngleMeta(q){
  if(q.subject==="数学"&&Object.hasOwn(REVIEWED_MAT_ANGLE_PRIORITY,q.id))return {math_angle_priority:REVIEWED_MAT_ANGLE_PRIORITY[q.id]};
  return {};
}
function mathAngleSet(params,approved){
  if(!params.getAll("classification").includes("mat-angle-v1"))return null;
  const one=(key,value)=>params.getAll(key).length===1&&params.get(key)===value;
  const valid=one("subject","数学")&&one("classification","mat-angle-v1")&&one("range",JSON.stringify(["図形","平行線・角","中2"]))&&
    params.getAll("mode").length===1&&["normal","unseen","wrong","marked"].includes(params.get("mode"))&&
    params.getAll("count").length===1&&["5","10","20","all"].includes(params.get("count"))&&
    !params.has("practice_set")&&!params.has("scope_preview");
  if(!valid)throw Error("Invalid math angle practice set");
  const byId=new Map(approved.map(q=>[q.id,q]));
  const rows=Object.keys(REVIEWED_MAT_ANGLE_PRIORITY).map(id=>byId.get(id));
  return rows.every(q=>q&&q.subject==="数学"&&q.grade==="中2"&&q.field_name==="図形"&&["平行線・角","平面図形","角","平行線"].includes(q.topic_name))?rows:[];
}
// Reviewed grade-3 exam practice: exact approved IDs, including one cross-grade legacy alias.
const REVIEWED_ENG_DATA_PRIORITY=Object.freeze({"SC-ENG-LAG-000039":1,"SC-ENG-PRI77-000008":1,"SHR-ENG-DATA-20261211-001":3,"SHR-ENG-DATA-20261211-002":3,"SHR-ENG-DATA-20261211-003":2,"SHR-ENG-DATA-20261211-004":2,"SHR-ENG-DATA-20261211-005":2,"SHR-ENG-DATA-20261211-006":3,"SHR-ENG-DATA-20261211-007":3,"SHR-ENG-DATA-20261211-008":3,"SHR-ENG-DATA-20261211-009":3,"SHR-ENG-DATA-20261211-010":3,"SHR-ENG-DATA-20261211-011":2,"SHR-ENG-DATA-20261211-012":2,"SHR-ENG-DATA-20261211-013":3,"SHR-ENG-DATA-20261211-014":3,"SHR-ENG-DATA-20261211-015":3,"SHR-ENG-DATA-20261211-016":2,"SHR-ENG-DATA-20261211-017":2,"SHR-ENG-DATA-20261211-018":3,"SHR-ENG-DATA-20261211-019":3,"SHR-ENG-DATA-20261211-020":3,"SHR-ENG-DATA-20261211-021":3,"SHR-ENG-DATA-20261211-022":3,"SHR-ENG-DATA-20261211-023":2,"SHR-ENG-DATA-20261211-024":2,"SHR-ENG-DATA-20261211-025":3,"SHR-ENG-DATA-20261211-026":3,"SHR-ENG-DATA-20261211-027":3,"SHR-ENG-DATA-20261211-028":3});
function englishDataMeta(q){
  if(q.subject!=="英語"||!Object.hasOwn(REVIEWED_ENG_DATA_PRIORITY,q.id))return {};
  const valid=q.id==="SC-ENG-PRI77-000008"?(q.grade==="中1〜中3"&&q.field_name==="読むこと"&&q.topic_name==="資料・比較"):(q.grade==="中3"&&q.field_name==="長文読解"&&q.topic_name==="資料読み取り");
  return valid?{english_data_priority:REVIEWED_ENG_DATA_PRIORITY[q.id]}:{};
}
function englishDataSet(params,approved){
  if(!params.getAll("classification").includes("eng-data-v1"))return null;
  const one=(key,value)=>params.getAll(key).length===1&&params.get(key)===value;
  const valid=one("subject","英語")&&one("classification","eng-data-v1")&&one("range",JSON.stringify(["長文読解","資料読み取り","中3対策"]))&&
    params.getAll("mode").length===1&&["normal","unseen","wrong","marked"].includes(params.get("mode"))&&
    params.getAll("count").length===1&&["5","10","20","all"].includes(params.get("count"))&&
    !params.has("practice_set")&&!params.has("scope_preview");
  if(!valid)throw Error("Invalid English data practice set");
  const byId=new Map(approved.map(q=>[q.id,q]));
  const rows=Object.keys(REVIEWED_ENG_DATA_PRIORITY).map(id=>byId.get(id));
  return rows.every(q=>q&&[1,2,3].includes(englishDataMeta(q).english_data_priority))?rows:[];
}
// 単元ページの出題セット（2026-12-22）：正式単元ごとに、オウルが内容を確認した公開済みIDだけを固定する。
// 新DB「11｜正式単元対応（確認用）」は候補探し用で、ここから自動で出題元にはしない。表に行が増えても、このリストを変えない限り出題は変わらない。
// オウル監査版（12/21 17:14版＋12/22の2問差し替え）の30問。5問×6組の順。
const UNIT_PRACTICE_SETS=Object.freeze({"SHR-JHS-U-ENG-001":Object.freeze({subject:"英語",name:"英単語の意味と用法",ids:Object.freeze(["SC-ENG-GAP23-000001", "SC-ENG-GAP23-000007", "SC-ENG-GAP27-000001", "SC-ENG-GAP30-000170", "SC-ENG-GAP30-000217", "SC-ENG-GAP23-000002", "SC-ENG-GAP23-000010", "SC-ENG-GAP27-000002", "SC-ENG-GAP30-000181", "SHR-ENG-EXVOC-20261208-001", "SC-ENG-GAP23-000003", "SC-ENG-GAP23-000011", "SC-ENG-GAP27-000005", "SC-ENG-GAP30-000187", "SHR-ENG-EXVOC-20261208-015", "SC-ENG-GAP23-000005", "SC-ENG-GAP23-000016", "SC-ENG-GAP27-000007", "SC-ENG-GAP30-000199", "SHR-ENG-EXVOC-20261208-005", "SC-ENG-GAP23-000013", "SC-ENG-GAP23-000017", "SC-ENG-GAP27-000012", "SC-ENG-GAP30-000201", "SC-ENG-GAP30-000225", "SC-ENG-VOCPLUS-20261205-003", "SC-ENG-VOCPLUS-20261205-006", "SC-ENG-GAP27-000015", "SC-ENG-GAP30-000215", "SC-ENG-GAP30-000070"])}),
  "SHR-JHS-U-ENG-035":Object.freeze({subject:"英語",name:"図表・実用文の情報活用",ids:Object.freeze(["SC-ENG-PRI78-000003","SC-ENG-PRI78-000005","SC-ENG-PRI78-000001","SC-ENG-PRI78-000002","SC-ENG-PRI77-000006","SC-ENG-PRI77-000007","SC-ENG-PRI77-000003","SC-ENG-LAG-000025","SC-ENG-LAG-000041","SC-ENG-LAG-000043","SC-ENG-GAP3-APP-000001","SC-ENG-GAP3-APP-000003","SC-ENG-GAP4-STD-000001","SC-ENG-PRI66-000001","SC-ENG-PRI68-000002","SC-ENG-PRI68-000003","SC-ENG-PRI70-000001","SC-ENG-PRI71-000002","SC-ENG-PRI72-000001","SC-ENG-PRI72-000002","SC-ENG-PRI72-000003","SC-ENG-PRI76-000001","SC-ENG-PRI76-000002","SC-ENG-PRI69-000001","SC-ENG-PRI69-000002","SC-ENG-PRI61-000001","SC-ENG-PRI62-000001","SC-ENG-PRI63-000001","SC-ENG-PRI56-000029","SC-ENG-PRI64-000001","SC-ENG-PRI64-000002","SC-ENG-PRI67-000002","SC-ENG-PRI73-000001","SC-ENG-PRI73-000002","SC-ENG-PRI77-000001","SC-ENG-PRI77-000002","SC-ENG-PRI77-000008","SC-ENG-PRI61-000004","SC-ENG-PRI65-000001","SC-ENG-PRI73-000003","SC-ENG-PRI75-000001","SC-ENG-PRI62-000002","SC-ENG-PRI63-000002","SC-ENG-PRI74-000001","SC-ENG-PRI74-000004","SC-ENG-PRI75-000002","SC-ENG-PRI77-000005","SC-ENG-PRI77-000011","SC-ENG-PRI70-000002","SC-ENG-PRI77-000010","SC-ENG-GAP29-000006","SC-ENG-RDTIME-20261206-002","SC-ENG-RDTIME-20261206-005","SHR-ENG-RDTIME-20261208-003","SHR-ENG-RDTIME-20261208-005"])}),
  "SHR-JHS-U-ENG-036":Object.freeze({subject:"英語",name:"会話の目的・応答",ids:Object.freeze(["SC-ENG-ADD-000037", "SC-ENG-ADD-000038", "SC-ENG-WRI-000014", "SC-ENG-WRI-000027", "SC-ENG-LAG-000020", "SC-ENG-ADD-000034", "SC-ENG-WRI-000023", "SC-ENG-WRI-000024", "SC-ENG-WRI-000028", "SC-ENG-PRI56-000026", "SC-ENG-PRI56-000028", "SC-ENG-PRI66-000004", "SC-ENG-PRI68-000004", "SC-ENG-PRI70-000006", "SC-ENG-PRI71-000005", "SC-ENG-PRI72-000004", "SC-ENG-GAP3-APP-000004", "SC-ENG-GAP9-000007", "SC-ENG-GAP24-000007", "SHR-ENG-SUG-20261209-003", "SHR-ENG-SUG-20261209-007", "SHR-ENG-RESP-20261209-005", "SHR-ENG-RESP-20261209-007", "SHR-ENG-RESP-20261209-008", "SHR-ENG-RESP-20261209-011", "SHR-ENG-RESP-20261209-012", "SHR-ENG-RESP-20261209-014", "SHR-ENG-RESP-20261209-015", "SHR-ENG-RESP-20261209-019", "SHR-ENG-OFFER-20261209-005"])}),
  "SHR-JHS-U-JPN-001":Object.freeze({subject:"国語",name:"漢字の読み",ids:Object.freeze(["SC-JPN-KAN-FRQ-000005","SC-JPN-KAN-FRQ-000010","SC-JPN-KAN-FRQ-000011","SC-JPN-KAN-FRQ-000012","SC-JPN-KAN-FRQ-000013","SC-JPN-KAN-FRQ-000015","SC-JPN-KAN-FRQ-000016","SC-JPN-KAN-FRQ-000017","SC-JPN-KAN-FRQ-000018","SC-JPN-KAN-FRQ-000019","SC-JPN-KAN-FRQ-000020","SC-JPN-KAN-FRQ-000022","SC-JPN-KAN-FRQ-000023","SC-JPN-KAN-FRQ-000024","SC-JPN-KAN-FRQ-000025","SC-JPN-KAN-FRQ-000001","SC-JPN-KAN-FRQ-000002","SC-JPN-KAN-FRQ-000003","SC-JPN-KAN-FRQ-000004","SC-JPN-KAN-FRQ-000006","SC-JPN-KAN-FRQ-000007","SC-JPN-KAN-FRQ-000008","SC-JPN-KAN-FRQ-000009","SC-JPN-KAN-FRQ-000014","SC-JPN-KAN-PAST-000001","SC-JPN-KAN-PAST-000002","SC-JPN-KAN-PAST-000004","SC-JPN-KAN-PAST-000005","SC-JPN-KAN-PAST-000008","SC-JPN-KAN-PAST-000009","SC-JPN-KAN-PAST-000010","SC-JPN-KAN-PAST-000011","SC-JPN-KAN-PAST-000012","SC-JPN-KAN-PAST-000013","SC-JPN-KAN-PAST-000014","SC-JPN-KAN-PAST-000015","SC-JPN-KAN-PAST-000016","SC-JPN-KAN-PAST-000017","SC-JPN-KAN-PAST-000018","SC-JPN-KAN-PAST-000019","SC-JPN-KAN-PAST-000020","SC-JPN-KAN-PAST-000021","SC-JPN-KAN-PAST-000022","SC-JPN-KAN-PAST-000023","SC-JPN-KAN-FRQ-000021","SC-JPN-KAN-PAST-000003","SC-JPN-KAN-PAST-000006","SC-JPN-KAN-PAST-000007","SC-JPN-KAN-20261206-001","SC-JPN-KAN-PAST-000025","SC-JPN-KAN-PAST-000026","SC-JPN-KAN-PAST-000027","SC-JPN-R2-20261206-003","SC-JPN-KAN-000001","SC-JPN-KAN-000012"])}),
  "SHR-JHS-U-JPN-002":Object.freeze({subject:"国語",name:"漢字の書き取り",ids:Object.freeze(["SC-JPN-KAN-FRQ-000027","SC-JPN-KAN-FRQ-000028","SC-JPN-KAN-FRQ-000029","SC-JPN-KAN-FRQ-000031","SC-JPN-KAN-FRQ-000026","SC-JPN-KAN-FRQ-000030","SC-JPN-KAN-FRQ-000032","SC-JPN-KAN-FRQ-000033","SC-JPN-KAN-FRQ-000035","SC-JPN-KAN-FRQ-000036","SC-JPN-KAN-FRQ-000037","SC-JPN-KAN-FRQ-000038","SC-JPN-KAN-FRQ-000039","SC-JPN-KAN-FRQ-000041","SC-JPN-KAN-FRQ-000043","SC-JPN-KAN-FRQ-000034","SC-JPN-KAN-FRQ-000040","SC-JPN-KAN-FRQ-000042","SC-JPN-KAN-FRQ-000045","SC-JPN-KAN-FRQ-000046","SC-JPN-KAN-PAST-000024","SC-JPN-KAN-GAP21-000022","SC-JPN-GAP29-000003","SC-JPN-KAN-FRQ-000044","SC-JPN-KAN-FRQ-000047","SC-JPN-KAN-FRQ-000048","SC-JPN-KAN-FRQ-000050","SC-JPN-KAN-PAST-000028","SC-JPN-KAN-PAST-000029","SC-JPN-KAN-PAST-000030","SHR-JHS-Q-JPN-20261224-000134","SHR-JHS-Q-JPN-20261224-000135","SHR-JHS-Q-JPN-20261224-000136","SHR-JHS-Q-JPN-20261224-000137","SHR-JHS-Q-JPN-20261224-000138"])}),
  "SHR-JHS-U-JPN-005":Object.freeze({subject:"国語",name:"語句の意味と用法",ids:Object.freeze(["SC-JPN-RVOC-20261205-002", "SC-JPN-RVOC-20261205-003", "SC-JPN-RVOC-20261205-004", "SC-JPN-RVOC-20261205-005", "SC-JPN-RVOC-20261205-006", "SC-JPN-RVOC-20261205-007", "SC-JPN-RVOC-20261205-008", "SC-JPN-RVOC-20261205-009", "SC-JPN-RVOC-20261205-010", "SC-JPN-RVOC-20261205-011", "SC-JPN-RVOC-20261205-012", "SC-JPN-RVOC-20261205-013", "SC-JPN-VOCB-20261205-001", "SC-JPN-VOCB-20261205-002", "SC-JPN-VOCB-20261205-003", "SC-JPN-VOCB-20261205-004", "SC-JPN-VOCB-20261205-005", "SC-JPN-VOCB-20261205-006", "SC-JPN-VOCB-20261205-007", "SC-JPN-VOCB-20261205-008", "SC-JPN-VOCB-20261205-009", "SC-JPN-VOCB-20261205-010", "SC-JPN-VOCB-20261205-011", "SC-JPN-VOCB-20261205-012", "SC-JPN-VOCB-20261205-013", "SC-JPN-VOCB-20261205-014", "SC-JPN-VOCB-20261205-015", "SC-JPN-VOCB-20261205-016", "SC-JPN-VOCB-20261205-017", "SC-JPN-VOCB-20261205-018"])}),
  "SHR-JHS-U-JPN-012":Object.freeze({subject:"国語",name:"言葉の単位と文の成分",ids:Object.freeze(["SC-JPN-GRA-000020","SC-JPN-GRA-000024","SC-JPN-GRA-000035","SC-JPN-GRA-000061","SC-JPN-GRA-000062","SC-JPN-LAG-000022","SC-JPN-LAG-000021","SC-JPN-GAP29-000002","SC-JPN-GRA-GAP19-000001","SC-JPN-GRA-GAP19-000002","SC-JPN-GRA-GAP19-000003","SC-JPN-GRA-GAP19-000004","SC-JPN-GRA-GAP19-000005","SC-JPN-GAP24-000001","SC-JPN-GAP24-000002","SC-JPN-GAP24-000003","SC-JPN-GAP24-000004","SC-JPN-GAP24-000005","SC-JPN-GAP47-000022","SC-JPN-GAP47-000023","SC-JPN-GAP-STD-000002","SC-JPN-GAP-STD-000003","SC-JPN-GAP-STD-000006","SC-JPN-SENT-20261206-001","SC-JPN-SENT-20261206-003","SC-JPN-SENT-20261206-004","SC-JPN-GRA-000004","SHR-JHS-Q-JPN-20261222-000001","SHR-JHS-Q-JPN-20261222-000002","SHR-JHS-Q-JPN-20261222-000003","SHR-JHS-Q-JPN-20261224-000080","SHR-JHS-Q-JPN-20261224-000081","SHR-JHS-Q-JPN-20261224-000082","SHR-JHS-Q-JPN-20261224-000083","SHR-JHS-Q-JPN-20261224-000084"])}),
  "SHR-JHS-U-JPN-013":Object.freeze({subject:"国語",name:"品詞の識別",ids:Object.freeze(["SC-JPN-GRA-000019", "SC-JPN-GRA-000022", "SC-JPN-GRA-000023", "SC-JPN-GRA-000060", "SC-JPN-GRA-000064", "SC-JPN-GRA-000065", "SC-JPN-GAP-STD-000001", "SC-JPN-GRA-000076", "SC-JPN-GRA-000077", "SC-JPN-GRA-000078", "SC-JPN-GRA-000079", "SC-JPN-GRA-000081", "SC-JPN-GRA-000082", "SC-JPN-GRA-000083", "SC-JPN-GRA-000084", "SC-JPN-GRA-000085", "SC-JPN-POS-20261205-001", "SC-JPN-POS-20261205-002", "SC-JPN-POS-20261205-003", "SC-JPN-POS-20261205-004", "SC-JPN-POS-20261205-005", "SC-JPN-POS-20261205-006", "SC-JPN-POS-20261205-007", "SC-JPN-POS-20261205-008", "SC-JPN-POS-20261205-009", "SC-JPN-POS-20261205-010", "SC-JPN-POS-20261205-011", "SC-JPN-POS-20261205-012", "SC-JPN-POS-20261205-013", "SC-JPN-FIN-20261206-001"])}),
  "SHR-JHS-U-JPN-015":Object.freeze({subject:"国語",name:"助詞",ids:Object.freeze(["SC-JPN-GRAMB-20261205-013","SC-JPN-GRAMB-20261205-014","SC-JPN-GRAMB-20261205-015","SC-JPN-GRAMB-20261205-016","SC-JPN-GRA-GAP19-000006","SHR-JHS-Q-JPN-20261218-000036","SHR-JHS-Q-JPN-20261218-000037","SHR-JHS-Q-JPN-20261218-000038","SHR-JHS-Q-JPN-20261218-000039","SHR-JHS-Q-JPN-20261218-000040","SHR-JHS-Q-JPN-20261220-000001","SHR-JHS-Q-JPN-20261220-000002","SHR-JHS-Q-JPN-20261220-000003","SHR-JHS-Q-JPN-20261220-000004","SHR-JHS-Q-JPN-20261220-000005","SHR-JHS-Q-JPN-20261223-000001","SHR-JHS-Q-JPN-20261223-000002","SHR-JHS-Q-JPN-20261223-000003","SHR-JHS-Q-JPN-20261223-000004","SHR-JHS-Q-JPN-20261223-000005","SHR-JHS-Q-JPN-20261223-000006","SHR-JHS-Q-JPN-20261223-000007","SHR-JHS-Q-JPN-20261223-000008","SHR-JHS-Q-JPN-20261223-000009","SHR-JHS-Q-JPN-20261223-000010","SHR-JHS-Q-JPN-20261223-000011","SHR-JHS-Q-JPN-20261223-000012","SHR-JHS-Q-JPN-20261223-000013","SHR-JHS-Q-JPN-20261223-000014","SC-JPN-GAP29-000001"])}),
  "SHR-JHS-U-JPN-029":Object.freeze({subject:"国語",name:"文章構成と表現技法",ids:Object.freeze(["SC-JPN-REA-000031", "SC-JPN-REA-000032", "SC-JPN-REA-000034", "SC-JPN-GRA-000036", "SC-JPN-EXP-000048", "SC-JPN-EXP-000050", "SC-JPN-REA-000051", "SC-JPN-REA-000052", "SC-JPN-REA-000059", "SC-JPN-EXPB-20261205-009", "SC-JPN-EXPB-20261205-011", "SC-JPN-EXPB-20261205-012", "SC-JPN-EXPB-20261205-014", "SC-JPN-LAG-000001", "SC-JPN-LAG-000002", "SC-JPN-GAP26-000004", "SC-JPN-PRI62-000001", "SC-JPN-PRI67-000001", "SC-JPN-PRI72-000001", "SC-JPN-GAP8-000005", "SC-JPN-GRA-GAP19-000010", "SC-JPN-GRA-GAP19-000011", "SC-JPN-STRUCT-20261206-001", "SC-JPN-STRUCT-20261206-003", "SC-JPN-STRUCT-20261206-005", "SC-JPN-STRUCT-20261206-007", "SC-JPN-STRUCT-20261206-008", "SC-JPN-STRUCT-20261206-027", "SC-JPN-READB-20261207-003", "SC-JPN-EXP-000054"])}),
  "SHR-JHS-U-MAT-006":Object.freeze({subject:"数学",name:"平面図形と作図",ids:Object.freeze(["SC-MAT-GAP27-000015","SHR-HS-MAT-20261205-CIR-004","SHR-HS-MAT-20261205-CIR-006","SHR-HS-MAT-20261205-CIR2-004","SHR-HS-MAT-20261205-CIR2-005","SHR-HS-MAT-20261211-PLA-01","SHR-HS-MAT-20261211-PLA-02","SHR-HS-MAT-20261211-PLA-03","SHR-HS-MAT-20261211-PLA-04","SHR-HS-MAT-20261211-PLA-05","SHR-HS-MAT-20261211-PLA-06","SHR-HS-MAT-20261211-PLA-07","SHR-HS-MAT-20261211-PLA-08","SHR-HS-MAT-20261211-PLA-09","SHR-HS-MAT-20261211-PLA-10","SHR-HS-MAT-20261211-PLA-11","SHR-HS-MAT-20261211-PLA-12","SHR-HS-MAT-20261211-PLA-13","SHR-HS-MAT-20261211-PLA-14","SHR-HS-MAT-20261211-PLA-15","SHR-HS-MAT-20261211-PLA-16","SHR-HS-MAT-20261211-PLA-17","SHR-HS-MAT-20261211-PLA-18","SHR-HS-MAT-20261211-PLA-19","SHR-HS-MAT-20261211-PLA-20","SHR-HS-MAT-20261211-PLA-21","SHR-HS-MAT-20261211-PLA-22","SHR-HS-MAT-20261211-PLA-23","SHR-HS-MAT-20261211-PLA-24","SHR-HS-MAT-20261211-PLA-25","SHR-HS-MAT-20261211-PLA-26","SHR-HS-MAT-20261211-PLA-27","SHR-HS-MAT-20261211-PLA-28","SHR-HS-MAT-20261211-PLA-29","SHR-HS-MAT-20261211-PLA-30","SHR-HS-MAT-20261205-CIR-002","SHR-HS-MAT-20261205-CIR-003","SHR-HS-MAT-20261205-CIR2-009","SC-MAT-FUN-000142","SC-MAT-GAP44-000024","SHR-HS-MAT-20261205-CIR-008","SHR-HS-MAT-20261210-MOVE-08","SHR-HS-MAT-20261210-MOVE-09","SHR-JHS-Q-MAT-20261223-000006","SHR-JHS-Q-MAT-20261223-000007"])}),
  "SHR-JHS-U-MAT-008":Object.freeze({subject:"数学",name:"データの分布と代表値",ids:Object.freeze(["SC-MAT-DAT-000041","SC-MAT-DAT-000049","SC-MAT-DAT-000050","SC-MAT-DAT-000052","SC-MAT-DAT-000053","SC-MAT-DAT-000289","SC-MAT-DAT-000291","SC-MAT-GAP28-000003","SC-MAT-GAP29-000003","SC-MAT-GAP25-000001","SC-MAT-GAP25-000002","SC-MAT-GAP27-000001","SC-MAT-GAP27-000005","SC-MAT-GAP24-000021","SC-MAT-GAP24-000022","SC-MAT-GAP24-000024","SC-MAT-GAP24-000025","SC-MAT-GAP24-000027","SC-MAT-GAP24-000028","SC-MAT-GAP24-000029","SC-MAT-GAP24-000030","SC-MAT-GAP24-000032","SC-MAT-GAP24-000033","SC-MAT-GAP37-000019","SC-MAT-GAP38-000027","SC-MAT-GAP39-000040","SC-MAT-GAP40-000037","SC-MAT-GAP42-000034","SHR-HS-MAT-20261206-REL-001","SHR-HS-MAT-20261206-REL-009","SHR-JHS-Q-MAT-20261224-000090","SHR-JHS-Q-MAT-20261224-000091","SHR-JHS-Q-MAT-20261224-000092","SHR-JHS-Q-MAT-20261224-000093","SHR-JHS-Q-MAT-20261224-000094"])}),
  "SHR-JHS-U-MAT-013":Object.freeze({subject:"数学",name:"平行線と角",ids:Object.freeze(["SC-MAT-GEO-000034", "SC-MAT-GEO-000035", "SC-MAT-GEO-000045", "SC-MAT-GEO-000066", "SC-MAT-GEO-000174", "SC-MAT-GAP-STD-000025", "SC-MAT-GAP12-000033", "SC-MAT-GAP27-000017", "SC-MAT-GAP27-000018", "SC-MAT-GAP38-000020", "SC-MAT-GAP23-000001", "SC-MAT-GAP23-000002", "SC-MAT-GAP23-000004", "SC-MAT-GAP23-000005", "SC-MAT-GAP23-000006", "SC-MAT-GAP23-000007", "SHR-WEB-20261124-001", "SC-MAT-GAP12-000034", "SC-MAT-GAP12-000035", "SC-MAT-GAP12-000036", "SC-MAT-GAP12-000037", "SC-MAT-GAP12-000038", "SC-MAT-GAP12-000039", "SC-MAT-GAP12-000040", "SC-MAT-GAP12-000041", "SC-MAT-GAP12-000042", "SC-MAT-GAP12-000043", "SC-MAT-GAP12-000044", "SC-MAT-GAP12-000045", "SC-MAT-GAP12-000046", "SC-MAT-GAP12-000047", "SC-MAT-GAP12-000048", "SC-MAT-GAP12-000049", "SC-MAT-GAP12-000050", "SC-MAT-GAP12-000051", "SC-MAT-GAP12-000052", "SC-MAT-GAP12-000053", "SC-MAT-GAP12-000054", "SC-MAT-GAP12-000056", "SC-MAT-GAP12-000057", "SC-MAT-GAP12-000058", "SC-MAT-GAP12-000059", "SC-MAT-GAP12-000060", "SHR-HS-MAT-20261206-POLY-001", "SC-MAT-GEO-000007"])}),
  "SHR-JHS-U-MAT-016":Object.freeze({subject:"数学",name:"場合の数と確率",ids:Object.freeze(["SC-MAT-PRO-000181","SC-MAT-PRO-000156","SC-MAT-PRO-000158","SC-MAT-PRO-000118","SC-MAT-PRO-000279","SC-MAT-GAP4-STD-000002","SC-MAT-PRO-000237","SC-MAT-GAP27-000007","SC-MAT-GAP39-000032","SC-MAT-GAP40-000032","SC-MAT-GAP24-000001","SC-MAT-GAP24-000002","SC-MAT-GAP24-000003","SC-MAT-GAP24-000004","SC-MAT-GAP24-000005","SC-MAT-GAP24-000006","SC-MAT-GAP24-000007","SC-MAT-GAP24-000010","SC-MAT-GAP24-000013","SC-MAT-GAP24-000015","SC-MAT-GAP24-000017","SC-MAT-GAP24-000019","SHR-HS-MAT-20261205-PROB-008","SC-MAT-GAP43-000031","SC-MAT-GAP42-000026","SC-MAT-GAP45-000060","SHR-HS-MAT-20261206-TREE-002","SHR-HS-MAT-20261206-TREE-004","SHR-HS-MAT-20261206-TREE-028","SHR-HS-MAT-20261206-CPROB-009","SHR-HS-MAT-20261206-CPROB-002","SHR-JHS-Q-MAT-20261224-000095","SHR-JHS-Q-MAT-20261224-000096","SHR-JHS-Q-MAT-20261224-000097","SHR-JHS-Q-MAT-20261224-000098"])}),
  "SHR-JHS-U-MAT-021":Object.freeze({subject:"数学",name:"関数 y=ax²",ids:Object.freeze(["SC-MAT-FUN-000114","SC-MAT-FUN-000115","SC-MAT-FUN-000129","SC-MAT-FUN-000144","SC-MAT-FUN-000145","SC-MAT-FUN-000167","SC-MAT-FUN-000168","SC-MAT-FUN-000213","SC-MAT-FUN-000214","SC-MAT-FUN-000215","SC-MAT-FUN-000221","SC-MAT-FUN-000222","SC-MAT-FUN-000223","SC-MAT-FUN-000227","SC-MAT-FUN-000228","SC-MAT-FUN-000229","SC-MAT-FUN-000280","SC-MAT-FUN-000281","SC-MAT-FUN-000282","SC-MAT-FUN-000283","SC-MAT-FUN-000250","SC-MAT-FUN-000252","SC-MAT-FUN-000253","SC-MAT-GAP12-000003","SC-MAT-GAP12-000004","SC-MAT-GAP12-000011","SC-MAT-GAP12-000015","SC-MAT-GAP12-000016","SC-MAT-GAP12-000017","SC-MAT-GAP12-000018","SC-MAT-GAP12-000019","SC-MAT-GAP12-000020","SC-MAT-GAP12-000021","SC-MAT-GAP12-000022","SC-MAT-GAP12-000024","SC-MAT-GAP12-000025","SC-MAT-GAP12-000026","SC-MAT-GAP12-000027","SC-MAT-GAP12-000028","SC-MAT-GAP12-000029","SC-MAT-GAP12-000030","SC-MAT-GAP22-000005","SC-MAT-GAP22-000006","SC-MAT-GAP22-000007","SC-MAT-GAP22-000008","SC-MAT-GAP22-000009","SHR-HS-MAT-20261210-MOVE-06","SHR-HS-MAT-20261210-MOVE-14","SHR-HS-MAT-20261210-MOVE-15","SHR-HS-MAT-20261210-MOVE-21","SHR-HS-MAT-20261212-REG-G3-011","SC-MAT-GAP12-000023","SC-MAT-GAP22-000004","SHR-HS-MAT-20261210-MOVE-07","SHR-HS-MAT-20261210-MOVE-10"])}),
  "SHR-JHS-U-SCI-001":Object.freeze({subject:"理科",name:"生物の観察と分類の基礎",ids:Object.freeze(["SC-SCI-BIO-000017", "SC-SCI-BIO-000103", "SC-SCI-BIO-000189", "SC-SCI-BIO-000364", "SC-SCI-GAP24-000001", "SHR-HS-SCI-20261205-ECO-007", "SHR-HS-SCI-20261212-MIC-001", "SHR-HS-SCI-20261212-MIC-002", "SHR-HS-SCI-20261212-MIC-003", "SHR-HS-SCI-20261212-MIC-004", "SHR-HS-SCI-20261212-MIC-005", "SHR-HS-SCI-20261212-MIC-006", "SHR-HS-SCI-20261212-MIC-007", "SHR-HS-SCI-20261212-MIC-008", "SHR-HS-SCI-20261212-MIC-009", "SHR-HS-SCI-20261212-MIC-010", "SHR-HS-SCI-20261212-MIC-011", "SHR-HS-SCI-20261212-MIC-012", "SHR-HS-SCI-20261212-MIC-013", "SHR-HS-SCI-20261212-MIC-014", "SHR-HS-SCI-20261212-MIC-015", "SHR-HS-SCI-20261212-MIC-016", "SHR-HS-SCI-20261212-MIC-017", "SHR-HS-SCI-20261212-MIC-018", "SHR-HS-SCI-20261212-MIC-019", "SHR-HS-SCI-20261212-MIC-020", "SHR-HS-SCI-20261212-MIC-021", "SHR-HS-SCI-20261212-MIC-022", "SHR-HS-SCI-20261212-MIC-023", "SHR-HS-SCI-20261212-MIC-024"])}),
  "SHR-JHS-U-SCI-006":Object.freeze({subject:"理科",name:"水溶液",ids:Object.freeze(["SC-SCI-GAP36-000057","SC-SCI-GAP36-000058","SC-SCI-GAP36-000055","SC-SCI-GAP36-000056","SC-SCI-GAP36-000059","SC-SCI-GAP33-000011","SC-SCI-GAP33-000012","SC-SCI-CHE-000252","SC-SCI-CHE-000254","SHR-HS-SCI-20261205-CON-001","SHR-HS-SCI-20261205-CON-002","SHR-HS-SCI-20261205-CON-003","SHR-HS-SCI-20261205-CON-004","SHR-HS-SCI-20261205-CON-005","SHR-HS-SCI-20261205-CON-006","SHR-HS-SCI-20261205-CON-007","SHR-HS-SCI-20261205-CON-009","SHR-HS-SCI-20261205-CON-010","SHR-HS-SCI-20261206-CON-001","SHR-HS-SCI-20261206-CON-002","SHR-HS-SCI-20261206-CON-004","SHR-HS-SCI-20261206-CON-005","SHR-HS-SCI-20261206-CON-006","SHR-HS-SCI-20261206-CON-007","SHR-HS-SCI-20261206-CON-010","SHR-HS-SCI-20261206-CON-011","SHR-HS-SCI-20261206-CON-013","SHR-HS-SCI-20261206-CON-018","SC-SCI-CHE-000255","SC-SCI-GAP36-000044","SHR-JHS-Q-SCI-20261224-000179","SHR-JHS-Q-SCI-20261224-000180","SHR-JHS-Q-SCI-20261224-000181","SHR-JHS-Q-SCI-20261224-000182","SHR-JHS-Q-SCI-20261224-000183"])}),
  "SHR-JHS-U-SCI-011":Object.freeze({subject:"理科",name:"火山と火成岩",ids:Object.freeze(["SC-SCI-EAR-000383", "SC-SCI-EAR-000384", "SC-SCI-EAR-000387", "SC-SCI-EAR-000197", "SC-SCI-EAR-000382", "SC-SCI-EAR-000390", "SC-SCI-EAR-000237", "SHR-HS-SCI-20261205-IGN-001", "SHR-HS-SCI-20261205-IGN-002", "SHR-HS-SCI-20261205-IGN-003", "SHR-HS-SCI-20261205-IGN-004", "SHR-HS-SCI-20261205-IGN-005", "SHR-HS-SCI-20261205-IGN-006", "SHR-HS-SCI-20261205-IGN-007", "SHR-HS-SCI-20261205-IGN-008", "SHR-HS-SCI-20261205-IGN-009", "SHR-HS-SCI-20261205-IGN-010", "SHR-HS-SCI-20261205-IGN-011", "SHR-HS-SCI-20261205-IGN-014", "SHR-HS-SCI-20261205-IGN-015", "SHR-HS-SCI-20261205-IGN-016", "SHR-HS-SCI-20261205-IGN-020", "SHR-HS-SCI-20261205-VOL-001", "SHR-HS-SCI-20261205-VOL-002", "SHR-HS-SCI-20261205-VOL-003", "SHR-HS-SCI-20261205-VOL-006", "SHR-HS-SCI-20261205-VOL-021", "SHR-HS-SCI-20261206-GAP-IGN-06", "SHR-HS-SCI-20261206-GAP-IGN-05", "SHR-HS-SCI-20261208-IGN-F01"])}),
  "SHR-JHS-U-SCI-014":Object.freeze({subject:"理科",name:"原子・分子と化学式",ids:Object.freeze(["SC-SCI-CHE-000021", "SC-SCI-CHE-000022", "SC-SCI-GAP23-000001", "SC-SCI-GAP23-000002", "SC-SCI-GAP23-000005", "SC-SCI-GAP23-000006", "SC-SCI-GAP23-000007", "SC-SCI-GAP23-000009", "SC-SCI-GAP23-000010", "SC-SCI-GAP23-000013", "SC-SCI-GAP23-000014", "SC-SCI-GAP23-000015", "SC-SCI-GAP23-000017", "SC-SCI-GAP23-000018", "SC-SCI-ADD-000021", "SC-SCI-GAP32-000026", "SC-SCI-GAP32-000027", "SHR-HS-SCI-20261205-REA-003", "SHR-HS-SCI-20261205-ELM-002", "SHR-HS-SCI-20261205-ELM-009", "SHR-HS-SCI-20261205-ELM-011", "SHR-HS-SCI-20261205-ELM-015", "SC-SCI-GAP23-000011", "SC-SCI-GAP23-000012", "SC-SCI-GAP23-000016", "SC-SCI-GAP34-000037", "SC-SCI-GAP36-000032", "SC-SCI-GAP36-000042", "SC-SCI-GAP36-000043", "SC-SCI-GAP36-000035"])}),
  "SHR-JHS-U-SCI-019":Object.freeze({subject:"理科",name:"植物のはたらき",ids:Object.freeze(["SC-SCI-BIO-000044","SC-SCI-PRI65-000002","SC-SCI-GAP36-000073","SC-SCI-GAP36-000074","SC-SCI-ADD-000001","SC-SCI-ADD-000002","SC-SCI-ADD-000063","SC-SCI-GAP28-000004","SC-SCI-GAP35-000004","SC-SCI-BIO-000370","SHR-HS-SCI-20261205-PHO-001","SHR-HS-SCI-20261205-PHO-003","SHR-HS-SCI-20261205-PHO-004","SHR-HS-SCI-20261205-PHO-007","SHR-HS-SCI-20261205-PHO-008","SHR-HS-SCI-20261205-PHO-010","SHR-HS-SCI-20261205-PHO-012","SHR-HS-SCI-20261205-PHO-013","SHR-HS-SCI-20261205-PHO-015","SHR-HS-SCI-20261205-PHO-016","SHR-HS-SCI-20261205-PHO-017","SHR-HS-SCI-20261205-PHO-024","SHR-HS-SCI-20261205-PHO-026","SHR-HS-SCI-20261205-PHO-027","SHR-HS-SCI-20261205-PHO-030","SC-SCI-BIO-000265","SC-SCI-GAP36-000069","SC-SCI-GAP36-000071","SC-SCI-GAP36-000072","SC-SCI-GAP36-000075","SC-SCI-PRI62-000003","SC-SCI-BIO-000221","SHR-HS-SCI-20261205-PHO-002","SHR-HS-SCI-20261205-PHO-006","SHR-HS-SCI-20261205-PHO-014"])}),
  "SHR-JHS-U-SCI-021":Object.freeze({subject:"理科",name:"呼吸・循環・排出",ids:Object.freeze(["SC-SCI-BIO-000302","SC-SCI-BIO-000055","SC-SCI-BIO-000111","SC-SCI-BIO-000054","SC-SCI-LAG-000008","SC-SCI-GAP22-000015","SC-SCI-GAP35-000015","SHR-HS-SCI-20261205-HUM-006","SHR-HS-SCI-20261205-HUM-008","SHR-HS-SCI-20261205-HUM-009","SHR-HS-SCI-20261205-HUM-010","SHR-HS-SCI-20261205-HUM-011","SHR-HS-SCI-20261205-HUM-012","SHR-HS-SCI-20261205-HUM-016","SHR-HS-SCI-20261205-HUM-017","SHR-HS-SCI-20261205-HUM-018","SHR-HS-SCI-20261205-HUM-019","SHR-HS-SCI-20261205-HUM-020","SHR-HS-SCI-20261205-HUM-021","SHR-HS-SCI-20261205-HUM-022","SHR-HS-SCI-20261205-HUM-023","SHR-HS-SCI-20261205-HUM-024","SHR-HS-SCI-20261206-HUM-025","SHR-HS-SCI-20261206-HUM-026","SHR-HS-SCI-20261207-HUMX-02","SHR-HS-SCI-20261207-HUMX-03","SC-SCI-GAP36-000086","SC-SCI-GAP36-000087","SC-SCI-GAP36-000088","SC-SCI-GAP36-000089","SC-SCI-GAP36-000090","SC-SCI-BIO-000144","SC-SCI-BIO-000224","SC-SCI-BIO-000225","SC-SCI-GAP35-000013"])}),
  "SHR-JHS-U-SCI-022":Object.freeze({subject:"理科",name:"感覚・神経と運動",ids:Object.freeze(["SC-SCI-GAP36-000091", "SC-SCI-BIO-000146", "SC-SCI-BIO-000185", "SC-SCI-BIO-000226", "SC-SCI-GAP35-000016", "SHR-HS-SCI-20261213-SMR-006", "SHR-HS-SCI-20261213-SMR-008", "SHR-HS-SCI-20261213-SMR-012", "SHR-HS-SCI-20261213-SMR-014", "SHR-HS-SCI-20261213-SMR-016", "SHR-HS-SCI-20261213-SMR-007", "SHR-HS-SCI-20261213-SMR-009", "SHR-HS-SCI-20261213-SMR-013", "SHR-HS-SCI-20261213-SMR-015", "SHR-HS-SCI-20261213-SMR-025", "SHR-HS-SCI-20261213-SMR-001", "SHR-HS-SCI-20261213-SMR-003", "SHR-HS-SCI-20261213-SMR-004", "SHR-HS-SCI-20261213-SMR-005", "SHR-HS-SCI-20261213-SMR-011", "SHR-HS-SCI-20261213-SMR-002", "SHR-HS-SCI-20261213-SMR-010", "SHR-HS-SCI-20261213-SMR-017", "SHR-HS-SCI-20261213-SMR-018", "SHR-HS-SCI-20261213-SMR-020", "SHR-HS-SCI-20261213-SMR-019", "SHR-HS-SCI-20261213-SMR-021", "SHR-HS-SCI-20261213-SMR-022", "SHR-HS-SCI-20261213-SMR-023", "SHR-HS-SCI-20261213-SMR-024"])}),
  "SHR-JHS-U-SCI-023":Object.freeze({subject:"理科",name:"電流・電圧と回路",ids:Object.freeze(["SC-SCI-PHY-000006", "SC-SCI-PHY-000039", "SC-SCI-PHY-000040", "SC-SCI-PHY-000048", "SC-SCI-PHY-000071", "SC-SCI-ADD-000035", "SC-SCI-GAP22-000001", "SC-SCI-PHY-000337", "SC-SCI-PHY-000339", "SHR-HS-SCI-20261205-ELE-001", "SHR-HS-SCI-20261205-ELE-005", "SHR-HS-SCI-20261205-ELE-007", "SHR-HS-SCI-20261205-ELE-008", "SHR-HS-SCI-20261205-ELE-010", "SHR-HS-SCI-20261205-ELE-011", "SHR-HS-SCI-20261205-ELE-012", "SHR-HS-SCI-20261205-ELE-013", "SHR-HS-SCI-20261205-ELE-015", "SHR-HS-SCI-20261205-CIR-001", "SHR-HS-SCI-20261205-CIR-005", "SHR-HS-SCI-20261205-CIR-006", "SHR-HS-SCI-20261205-CIR-012", "SHR-HS-SCI-20261205-CIR-013", "SHR-HS-SCI-20261205-CIR-015", "SHR-HS-SCI-20261205-CIR-016", "SHR-HS-SCI-20261205-CIR-017", "SHR-HS-SCI-20261205-CIR-019", "SHR-HS-SCI-20261205-CIR-020", "SHR-HS-SCI-20261208-CUR-01", "SHR-HS-SCI-20261208-CUR-02"])}),
  "SHR-JHS-U-SCI-034":Object.freeze({subject:"理科",name:"イオンと電気分解",ids:Object.freeze(["SC-SCI-CHE-000063","SC-SCI-CHE-000176","SC-SCI-CHE-000070","SC-SCI-CHE-000354","SC-SCI-ADD-000025","SC-SCI-ADD-000026","SC-SCI-GAP32-000030","SC-SCI-GAP32-000031","SC-SCI-GAP32-000032","SHR-HS-SCI-20261205-ION-006","SHR-HS-SCI-20261205-ION-007","SHR-HS-SCI-20261205-ION-013","SHR-HS-SCI-20261205-ION-014","SHR-HS-SCI-20261205-ION-016","SHR-HS-SCI-20261205-ION-017","SC-SCI-CHE-000071","SHR-HS-SCI-20261206-ELY-001","SHR-HS-SCI-20261206-ELY-002","SHR-HS-SCI-20261206-ELY-004","SHR-HS-SCI-20261206-ELY-005","SHR-HS-SCI-20261206-ELY-006","SHR-HS-SCI-20261206-ELY-008","SHR-HS-SCI-20261206-ELY-009","SHR-HS-SCI-20261206-ELY-011","SHR-HS-SCI-20261206-ELY-012","SHR-HS-SCI-20261206-ELY-015","SHR-HS-SCI-20261206-ELY-021","SC-SCI-GAP36-000034","SC-SCI-GAP36-000036","SC-SCI-GAP36-000038","SHR-HS-SCI-20261205-ION-015","SHR-HS-SCI-20261206-ELY-003","SHR-HS-SCI-20261206-ELY-010","SHR-HS-SCI-20261208-EV-EL-03","SHR-HS-SCI-20261208-EV-EL-04"])}),
  "SHR-JHS-U-SCI-035":Object.freeze({subject:"理科",name:"酸・アルカリと中和",ids:Object.freeze(["SC-SCI-CHE-000020","SC-SCI-CHE-000138","SC-SCI-CHE-000054","SC-SCI-ADD-000027","SC-SCI-ADD-000028","SC-SCI-LAG-000020","SC-SCI-GAP24-000004","SC-SCI-GAP32-000034","SC-SCI-GAP32-000036","SC-SCI-CHE-000216","SHR-HS-SCI-20261205-ION-001","SHR-HS-SCI-20261205-ION-002","SHR-HS-SCI-20261205-ION-003","SHR-HS-SCI-20261205-ION-004","SHR-HS-SCI-20261205-ION-005","SHR-HS-SCI-20261205-ION-008","SHR-HS-SCI-20261205-ION-009","SHR-HS-SCI-20261205-ION-010","SHR-HS-SCI-20261205-ION-011","SHR-HS-SCI-20261205-ION-012","SHR-HS-SCI-20261205-ION-018","SHR-HS-SCI-20261205-ION-019","SHR-HS-SCI-20261205-ION-020","SHR-HS-SCI-20261205-ION-021","SHR-HS-SCI-20261205-ION-022","SHR-HS-SCI-20261205-ION-023","SHR-HS-SCI-20261205-ION-024","SC-SCI-CHE-000258","SC-SCI-CHE-000256","SC-SCI-CHE-000257","SHR-JHS-Q-SCI-20261224-000119","SHR-JHS-Q-SCI-20261224-000120","SHR-JHS-Q-SCI-20261224-000121","SHR-JHS-Q-SCI-20261224-000122","SHR-JHS-Q-SCI-20261224-000123"])}),
  "SHR-JHS-U-SCI-040":Object.freeze({subject:"理科",name:"生態系と物質循環",ids:Object.freeze(["SC-SCI-GAP36-000093", "SC-SCI-BIO-000307", "SHR-HS-SCI-20261205-ECO-001", "SHR-HS-SCI-20261205-ECO-002", "SHR-HS-SCI-20261205-ECO-003", "SHR-HS-SCI-20261205-ECO-004", "SHR-HS-SCI-20261205-ECO-005", "SHR-HS-SCI-20261205-ECO-006", "SHR-HS-SCI-20261205-ECO-010", "SHR-HS-SCI-20261205-ECO-011", "SHR-HS-SCI-20261205-ECO-012", "SHR-HS-SCI-20261205-ECO-013", "SHR-HS-SCI-20261205-ECO-014", "SHR-HS-SCI-20261205-ECO-015", "SHR-HS-SCI-20261205-ECO-016", "SHR-HS-SCI-20261205-ECO-018", "SHR-HS-SCI-20261205-ECO-019", "SHR-HS-SCI-20261205-ECO-020", "SHR-HS-SCI-20261205-ECO-021", "SHR-HS-SCI-20261205-ECO-022", "SHR-HS-SCI-20261205-ECO-023", "SHR-HS-SCI-20261205-ECO-024", "SHR-HS-SCI-20261205-ECO-025", "SHR-HS-SCI-20261205-ECO-026", "SHR-HS-SCI-20261205-ECO-027", "SHR-HS-SCI-20261208-GE-ECO-01", "SHR-HS-SCI-20261208-GE-ECO-02", "SHR-HS-SCI-20261208-GE-ECO-03", "SHR-JHS-Q-SCI-20261220-000054", "SHR-JHS-Q-SCI-20261220-000055"])}),
  "SHR-JHS-U-SOC-004":Object.freeze({subject:"社会",name:"世界の生活・気候・宗教",ids:Object.freeze(["SC-SOC-GEO-000065", "SC-SOC-GEO-000066", "SC-SOC-GEO-000204", "SC-SOC-GEO-000205", "SC-SOC-GEO-000243", "SC-SOC-GEO-000251", "SC-SOC-GEO-GAP13-000007", "SC-SOC-GEO-GAP13-000008", "SC-SOC-GEO-GAP6-000004", "SC-SOC-GEO-GAP6-000002", "SC-SOC-GEO-GAP14-000050", "SC-SOC-GEO-000064", "SC-SOC-GEO-GAP13-000006", "SC-SOC-GEO-000306", "SC-SOC-GEO-GAP13-000005", "SHR-HS-HIS-20261205-REL-009", "SHR-HS-HIS-20261205-REL-038", "SHR-HS-HIS-20261205-REL-039", "SHR-HS-GEO-20261205-CLI-002", "SHR-HS-GEO-20261205-CLI-003", "SHR-HS-GEO-20261205-CLI-004", "SHR-HS-GEO-20261205-CLI-006", "SHR-HS-GEO-20261205-CLI-007", "SHR-HS-GEO-20261205-CLI-008", "SHR-HS-GEO-20261205-CLI-009", "SHR-HS-GEO-20261205-CLI-010", "SHR-HS-GEO-20261205-CLI-012", "SHR-HS-GEO-20261205-CLI-013", "SHR-HS-GEO-20261205-CLI-016", "SHR-HS-GEO-20261205-CLI-022"])}),
  "SHR-JHS-U-SOC-011":Object.freeze({subject:"社会",name:"地形・気候・自然災害",ids:Object.freeze(["SC-SOC-GEO-000041","SC-SOC-GEO-000206","SC-SOC-GEO-000249","SC-SOC-GEO-000250","SC-SOC-GEO-GAP13-000017","SC-SOC-GEO-GAP13-000019","SC-SOC-GEO-GAP18-000039","SC-SOC-GEO-GAP18-000040","SC-SOC-GEO-GAP13-000012","SC-SOC-GEO-GAP18-000038","SC-SOC-GEO-GAP18-000060","SC-SOC-GEO-GAP18-000061","SC-SOC-GEO-GAP18-000062","SC-SOC-CIV-GAP15-000054","SC-SOC-CIV-GAP15-000055","SC-SOC-CIV-GAP15-000056","SC-SOC-GEO-GAP6-000003","SC-SOC-GEO-000309","SC-SOC-GEO-GAP14-000052","SC-SOC-GEO-GAP18-000031","SC-SOC-GEO-GAP14-000058","SC-SOC-GEO-GAP14-000051","SC-SOC-GEO-GAP14-000053","SC-SOC-GEO-GAP14-000057","SC-SOC-GEO-GAP17-000001","SC-SOC-GEO-GAP17-000002","SC-SOC-GEO-GAP6-000007","SC-SOC-GEO-GAP6-000008","SC-SOC-GEO-000301","SC-SOC-GEO-GAP6-000001","SC-SOC-GEO-GAP13-000018","SHR-HS-GEO-20261206-NAT-001","SHR-HS-GEO-20261206-NAT-002","SHR-HS-GEO-20261206-NAT-003","SC-SOC-GEO-GAP18-000032"])}),
  "SHR-JHS-U-SOC-013":Object.freeze({subject:"社会",name:"資源・エネルギーと産業",ids:Object.freeze(["SC-SOC-GEO-000208","SC-SOC-GEO-000245","SC-SOC-GEO-000246","SC-SOC-GEO-000248","SC-SOC-GEO-000266","SC-SOC-GEO-000295","SC-SOC-GEO-000298","SC-SOC-CIV-GAP17-000014","SC-SOC-GEO-000304","SC-SOC-GEO-GAP17-000003","SC-SOC-GEO-GAP17-000005","SC-SOC-GEO-000311","SC-SOC-GEO-GAP14-000062","SC-SOC-GEO-GAP14-000063","SC-SOC-GEO-GAP14-000032","SC-SOC-GEO-GAP18-000048","SC-SOC-GEO-000302","SC-SOC-GEO-GAP13-000013","SC-SOC-GEO-GAP5-000001","SC-SOC-GEO-GAP5-000002","SHR-HS-GEO-20261206-IND-002","SHR-HS-GEO-20261206-IND-003","SHR-HS-GEO-20261206-IND-004","SHR-HS-GEO-20261206-IND-005","SHR-HS-GEO-20261206-IND-006","SC-SOC-GEO-GAP14-000034","SHR-HS-GEO-20261209-TRD-011","SHR-HS-GEO-20261209-TRD-013","SHR-HS-SOC-20261209-ALIGN-010","SHR-HS-SOC-20261209-ALIGN-011","SHR-HS-GEO-20261206-IND-001","SC-SOC-GEO-GAP14-000033","SC-SOC-GEO-GAP14-000035","SHR-JHS-Q-SOC-20261224-000026","SHR-JHS-Q-SOC-20261224-000027"])}),
  "SHR-JHS-U-SOC-027":Object.freeze({subject:"社会",name:"世界の古代文明と宗教のおこり",ids:Object.freeze(["SC-SOC-HIS-EXT-000001","SC-SOC-HIS-EXT-000002","SC-SOC-HIS-EXT-000003","SC-SOC-HIS-EXT-000004","SC-SOC-HIS-EXT-000005","SC-SOC-HIS-EXT-000006","SC-SOC-HIS-EXT-000008","SC-SOC-HIS-EXT-000009","SC-SOC-HIS-EXT-000010","SC-SOC-HIS-EXT-000013","SHR-HS-HIS-20261205-ANC-001","SHR-HS-HIS-20261205-ANC-002","SHR-HS-HIS-20261205-ANC-003","SHR-HS-HIS-20261205-ANC-005","SHR-HS-HIS-20261205-ANC-006","SHR-HS-HIS-20261205-ANC-008","SHR-HS-HIS-20261205-ANC-010","SHR-HS-HIS-20261205-ANC-011","SHR-HS-HIS-20261205-ANC-012","SHR-HS-HIS-20261205-ANC-014","SHR-HS-HIS-20261205-ANC-015","SHR-HS-HIS-20261205-ANC-018","SHR-HS-HIS-20261205-ANC-019","SHR-HS-HIS-20261205-ANC-021","SHR-HS-HIS-20261205-REL-001","SHR-HS-HIS-20261205-REL-002","SHR-HS-HIS-20261205-REL-005","SHR-HS-HIS-20261205-REL-006","SHR-HS-HIS-20261205-REL-018","SHR-HS-HIS-20261205-REL-026","SC-SOC-HIS-EXT-000007","SHR-HS-HIS-20261205-REL-021","SHR-HS-HIS-20261205-REL-024","SHR-HS-HIS-20261205-REL-027","SHR-HS-HIS-20261205-REL-032"])}),
  "SHR-JHS-U-SOC-037":Object.freeze({subject:"社会",name:"中世の世界と交流",ids:Object.freeze(["SC-SOC-HIS-EXT-000011", "SC-SOC-HIS-EXT-000012", "SHR-HS-HIS-20261205-REL-007", "SHR-HS-HIS-20261205-REL-008", "SHR-HS-HIS-20261205-REL-010", "SHR-HS-HIS-20261205-REL-011", "SHR-HS-HIS-20261205-REL-012", "SHR-HS-HIS-20261205-REL-035", "SHR-HS-HIS-20261205-REL-036", "SHR-HS-HIS-20261205-REL-037", "SHR-HS-HIS-20261205-REL-040", "SHR-HS-HIS-20261205-REL-041", "SHR-HS-HIS-20261205-REL-042", "SHR-HS-HIS-20261205-REL-043", "SHR-HS-HIS-20261205-REL-044", "SHR-HS-HIS-20261205-REL-045", "SHR-HS-HIS-20261205-REL-046", "SHR-HS-HIS-20261205-REL-047", "SHR-HS-HIS-20261205-REL-048", "SHR-HS-HIS-20261205-REL-049", "SHR-HS-HIS-20261205-REL-050", "SHR-HS-HIS-20261205-REL-051", "SHR-HS-HIS-20261205-REL-052", "SHR-HS-HIS-20261205-REL-053", "SHR-HS-HIS-20261205-REL-054", "SHR-HS-HIS-20261205-REL-055", "SHR-HS-HIS-20261205-REL-056", "SC-SOC-HIS-EXT-000018", "SHR-HS-HIS-20261209-ANCSUM-017", "SHR-JHS-Q-SOC-20261223-000063"])}),
  "SHR-JHS-U-SOC-039":Object.freeze({subject:"社会",name:"戦国・安土桃山時代",ids:Object.freeze(["SC-SOC-HIS-000029","SC-SOC-HIS-000098","SC-SOC-HIS-000100","SC-SOC-HIS-000101","SC-SOC-HIS-000147","SC-SOC-HIS-000148","SC-SOC-HIS-000149","SC-SOC-HIS-000188","SC-SOC-HIS-000216","SC-SOC-HIS-000230","SHR-HS-HIS-20261128-AZU-001","SHR-HS-HIS-20261128-AZU-002","SHR-HS-HIS-20261128-AZU-003","SHR-HS-HIS-20261128-AZU-004","SHR-HS-HIS-20261128-AZU-005","SHR-HS-HIS-20261128-AZU-006","SHR-HS-HIS-20261128-AZU-007","SHR-HS-HIS-20261128-AZU-009","SHR-HS-HIS-20261128-AZU-014","SHR-HS-HIS-20261128-AZU-018","SC-SOC-HIS-000364","SHR-HS-HIS-20261129-SEN-010","SC-SOC-HIS-000360","SHR-HS-HIS-20261128-SEN-001","SHR-HS-HIS-20261128-SEN-002","SHR-HS-HIS-20261128-SEN-005","SHR-HS-HIS-20261129-SEN-011","SC-SOC-HIS-000229","SC-SOC-HIS-000357","SC-SOC-HIS-000030","SC-SOC-HIS-000099","SC-SOC-HIS-000278","SC-SOC-HIS-000317","SC-SOC-HIS-000356","SC-SOC-HIS-000358"])}),
  "SHR-JHS-U-SOC-046":Object.freeze({subject:"社会",name:"明治維新",ids:Object.freeze(["SC-SOC-HIS-000117","SC-SOC-HIS-000118","SC-SOC-HIS-000119","SC-SOC-HIS-000161","SC-SOC-HIS-000196","SHR-HS-HIS-20261129-MEI-001","SHR-HS-HIS-20261129-MEI-002","SHR-HS-HIS-20261129-MEI-003","SHR-HS-HIS-20261129-MEI-004","SHR-HS-HIS-20261129-MEI-005","SHR-HS-HIS-20261129-MEI-009","SHR-HS-HIS-20261129-MEI-010","SHR-HS-HIS-20261129-MEI-011","SHR-HS-HIS-20261129-MEI-013","SHR-HS-HIS-20261129-MEI-015","SHR-HS-HIS-20261129-MEI-016","SHR-HS-HIS-20261129-MEI-020","SC-SOC-HIS-EXT-000039","SC-SOC-HIS-EXT-000041","SC-SOC-HIS-LEVEL-000009","SC-SOC-HIS-LEVEL-000033","SC-SOC-HIS-DEEP-000015","SC-SOC-HIS-GAP17-000032","SC-SOC-HIS-000008","SC-SOC-HIS-000033","SHR-JHS-Q-SOC-20261218-000016","SHR-JHS-Q-SOC-20261218-000017","SHR-JHS-Q-SOC-20261218-000018","SHR-JHS-Q-SOC-20261218-000019","SHR-JHS-Q-SOC-20261218-000020","SHR-HS-HIS-20261129-MEI-012","SHR-JHS-Q-SOC-20261224-000052","SHR-JHS-Q-SOC-20261224-000053","SHR-JHS-Q-SOC-20261224-000054","SHR-JHS-Q-SOC-20261224-000055"])}),
  "SHR-JHS-U-SOC-047":Object.freeze({subject:"社会",name:"立憲国家の成立と近代化",ids:Object.freeze(["SC-SOC-HIS-000120", "SC-SOC-HIS-000121", "SC-SOC-HIS-000162", "SC-SOC-HIS-000163", "SC-SOC-HIS-000236", "SHR-HS-HIS-20261129-MEI-006", "SHR-HS-HIS-20261129-MEI-007", "SHR-HS-HIS-20261129-MEI-008", "SHR-HS-HIS-20261129-MEI-014", "SHR-HS-HIS-20261129-MEI-017", "SHR-HS-HIS-20261129-MEI-018", "SHR-HS-HIS-20261129-MEI-019", "SHR-HS-HIS-20261129-MEI-021", "SHR-HS-HIS-20261129-MEI-023", "SHR-HS-HIS-20261129-MEI-024", "SC-SOC-HIS-LEVEL-000021", "SC-SOC-HIS-DEEP-000017", "SC-SOC-HIS-EXT-000043", "SC-SOC-HIS-EXT-000044", "SC-SOC-HIS-000009", "SC-SOC-HIS-000034", "SHR-JHS-Q-SOC-20261219-000018", "SHR-JHS-Q-SOC-20261219-000019", "SHR-JHS-Q-SOC-20261219-000020", "SHR-JHS-Q-SOC-20261219-000021", "SHR-JHS-Q-SOC-20261219-000022", "SHR-JHS-Q-SOC-20261219-000023", "SHR-JHS-Q-SOC-20261219-000024", "SHR-JHS-Q-SOC-20261219-000025", "SHR-JHS-Q-SOC-20261219-000026"])}),
  "SHR-JHS-U-SOC-050":Object.freeze({subject:"社会",name:"大正デモクラシーと社会",ids:Object.freeze(["SC-SOC-HIS-000125","SC-SOC-HIS-000164","SC-SOC-HIS-000165","SC-SOC-HIS-000197","SHR-HS-HIS-20261129-TAI-001","SHR-HS-HIS-20261129-TAI-003","SHR-HS-HIS-20261129-TAI-004","SHR-HS-HIS-20261129-TAI-005","SHR-HS-HIS-20261129-TAI-009","SHR-HS-HIS-20261129-TAI-010","SHR-HS-HIS-20261129-TAI-011","SHR-HS-HIS-20261129-TAI-012","SHR-HS-HIS-20261129-TAI-013","SHR-HS-HIS-20261129-TAI-014","SHR-HS-HIS-20261129-TAI-015","SHR-HS-HIS-20261129-TAI-017","SHR-HS-HIS-20261129-TAI-018","SHR-HS-HIS-20261129-TAI-019","SHR-HS-HIS-20261129-TAI-021","SHR-HS-HIS-20261129-TAI-022","SHR-HS-HIS-20261129-TAI-023","SHR-HS-HIS-20261129-TAI-024","SHR-HS-HIS-20261129-TAI-025","SHR-HS-HIS-20261129-TAI-026","SHR-HS-HIS-20261129-TAI-027","SHR-HS-HIS-20261129-TAI-028","SHR-HS-HIS-20261129-TAI-029","SHR-HS-HIS-20261129-TAI-030","SC-SOC-HIS-000386","SC-SOC-HIS-000389","SC-SOC-HIS-DEEP-000021","SC-SOC-HIS-DATA-000010","SHR-JHS-Q-SOC-20261223-000181","SHR-JHS-Q-SOC-20261223-000182","SHR-JHS-Q-SOC-20261223-000183"])}),
  "SHR-JHS-U-SOC-054":Object.freeze({subject:"社会",name:"冷戦・高度経済成長と世界",ids:Object.freeze(["SC-SOC-HIS-000168", "SC-SOC-HIS-000203", "SC-SOC-HIS-000242", "SC-SOC-HIS-DEEP-000030", "SC-SOC-HIS-EXT-000064", "SC-SOC-HIS-EXT-000065", "SC-SOC-HIS-EXT-000076", "SC-SOC-HIS-EXT-000077", "SC-SOC-HIS-EXT-000078", "SHR-HS-HIS-20261205-POST-013", "SHR-HS-HIS-20261205-POST-014", "SHR-HS-HIS-20261205-POST-015", "SHR-HS-HIS-20261205-GROW-002", "SHR-HS-HIS-20261205-GROW-009", "SHR-HS-HIS-20261205-GROW-022", "SC-SOC-HIS-EXT-000063", "SHR-HS-HIS-20261205-WORLD-001", "SHR-HS-HIS-20261205-WORLD-002", "SHR-HS-HIS-20261205-WORLD-003", "SHR-HS-HIS-20261205-WORLD-004", "SHR-HS-HIS-20261205-WORLD-005", "SHR-HS-HIS-20261205-WORLD-006", "SHR-HS-HIS-20261205-WORLD-007", "SHR-HS-HIS-20261205-WORLD-008", "SHR-HS-HIS-20261205-WORLD-009", "SHR-HS-HIS-20261205-WORLD-010", "SHR-HS-HIS-20261205-WORLD-014", "SHR-HS-HIS-20261205-WORLD-015", "SHR-HS-HIS-20261205-WORLD-016", "SHR-HS-HIS-20261205-WORLD-018"])}),
  "SHR-JHS-U-SOC-063":Object.freeze({subject:"社会",name:"裁判所と三権分立",ids:Object.freeze(["SC-SOC-CIV-000210", "SC-SOC-CIV-000262", "SC-SOC-CIV-000308", "SC-SOC-CIV-GAP7-000001", "SC-SOC-CIV-GAP15-000009", "SC-SOC-CIV-000014", "SC-SOC-CIV-000328", "SC-SOC-CIV-GAP18-000009", "SC-SOC-CIV-GAP13-000005", "SC-SOC-CIV-000318", "SC-SOC-CIV-GAP7-000002", "SHR-HS-CIV-20261205-JUD-001", "SHR-HS-CIV-20261205-JUD-002", "SHR-HS-CIV-20261205-JUD-003", "SHR-HS-CIV-20261205-JUD-004", "SHR-HS-CIV-20261205-JUD-005", "SHR-HS-CIV-20261205-JUD-006", "SHR-HS-CIV-20261205-JUD-007", "SHR-HS-CIV-20261205-JUD-008", "SHR-HS-CIV-20261205-JUD-009", "SHR-HS-CIV-20261205-JUD-010", "SHR-HS-CIV-20261205-JUD-011", "SHR-HS-CIV-20261205-JUD-012", "SHR-HS-CIV-20261205-JUD-013", "SHR-HS-CIV-20261205-JUD-014", "SHR-HS-CIV-20261205-JUD-015", "SHR-HS-CIV-20261209-SEP-001", "SHR-HS-CIV-20261209-SEP-003", "SHR-HS-CIV-20261209-SEP-004", "SHR-HS-CIV-20261209-SEP-016"])}),
  "SHR-JHS-U-SOC-071":Object.freeze({subject:"社会",name:"国際経済と貿易",ids:Object.freeze(["SC-SOC-CIV-000257", "SC-SOC-GEO-000296", "SC-SOC-GEO-GAP5-000005", "SC-SOC-GEO-GAP5-000006", "SC-SOC-CIV-GAP15-000034", "SC-SOC-CIV-GAP15-000042", "SC-SOC-CIV-GAP13-000012", "SC-SOC-CIV-GAP18-000011", "SC-SOC-GEO-GAP14-000038", "SC-SOC-GEO-GAP14-000039", "SC-SOC-GEO-GAP14-000040", "SC-SOC-GEO-GAP14-000041", "SC-SOC-GEO-GAP14-000045", "SC-SOC-GEO-GAP14-000046", "SC-SOC-GEO-GAP14-000047", "SHR-HS-GEO-20261209-TRD-001", "SHR-HS-GEO-20261209-TRD-002", "SHR-HS-GEO-20261209-TRD-003", "SHR-HS-GEO-20261209-TRD-012", "SHR-HS-GEO-20261209-TRD-014", "SHR-HS-GEO-20261209-TRD-015", "SHR-JHS-Q-SOC-20261218-000012", "SHR-JHS-Q-SOC-20261218-000013", "SHR-JHS-Q-SOC-20261218-000014", "SHR-JHS-Q-SOC-20261218-000015", "SHR-JHS-Q-SOC-20261220-000026", "SHR-JHS-Q-SOC-20261220-000027", "SHR-JHS-Q-SOC-20261220-000028", "SHR-JHS-Q-SOC-20261220-000029", "SHR-JHS-Q-SOC-20261220-000030"])}),
  "SHR-JHS-U-SOC-073":Object.freeze({subject:"社会",name:"国際連合・国際協力",ids:Object.freeze(["SC-SOC-CIV-000048","SC-SOC-CIV-000049","SC-SOC-CIV-000055","SC-SOC-CIV-000059","SC-SOC-CIV-000213","SC-SOC-CIV-000259","SC-SOC-CIV-000304","SC-SOC-CIV-000305","SC-SOC-CIV-000329","SC-SOC-CIV-000330","SC-SOC-CIV-000331","SC-SOC-CIV-000334","SC-SOC-CIV-GAP7-000004","SC-SOC-CIV-GAP15-000044","SC-SOC-CIV-GAP15-000047","SC-SOC-CIV-000315","SC-SOC-CIV-000332","SC-SOC-CIV-GAP15-000043","SC-SOC-CIV-GAP17-000010","SC-SOC-CIV-GAP17-000011","SC-SOC-CIV-GAP18-000012","SC-SOC-CIV-GAP18-000010","SC-SOC-CIV-000060","SC-SOC-HIS-EXT-000062","SHR-HS-CIV-20261206-UNO-001","SHR-HS-CIV-20261206-UNO-002","SHR-HS-CIV-20261206-UNO-004","SHR-HS-CIV-20261206-UNO-005","SHR-HS-CIV-20261206-UNO-013","SHR-HS-CIV-20261206-UNO-015","SC-SOC-CIV-000335","SHR-HS-CIV-20261206-COO-017","SHR-HS-CIV-20261206-COO-010","SHR-HS-CIV-20261206-COO-011","SHR-HS-CIV-20261206-UNO-007"])})
});
function unitPracticeRows(set,approved){const byId=new Map(approved.map(q=>[q.id,q]));return set.ids.map(id=>byId.get(id)).filter(q=>q&&q.subject===set.subject)}
function unitPracticeSet(params,approved){
  if(!params.has("unit_set"))return null;
  const one=(key,value)=>params.getAll(key).length===1&&params.get(key)===value;
  const id=params.getAll("unit_set").length===1?params.get("unit_set"):"";
  const set=Object.hasOwn(UNIT_PRACTICE_SETS,id)?UNIT_PRACTICE_SETS[id]:null;
  const valid=set&&one("subject",set.subject)&&one("from","configure")&&one("major","all")&&one("unit","all")&&
    params.getAll("mode").length===1&&["normal","unseen","wrong","marked"].includes(params.get("mode"))&&
    params.getAll("count").length===1&&["5","10"].includes(params.get("count"))&&
    !["range","chapter","section","classification","practice_set","scope_preview","guide_id"].some(k=>params.has(k));
  if(!valid)throw Error("Invalid unit practice set");
  return unitPracticeRows(set,approved);
}
// Reviewed C(4) display/priority metadata only. Questions must still come from the approved CSV.
const REVIEWED_SOC_REG_PRIORITY=Object.freeze({"SHR-HS-GEO-20261214-REG-001":3,"SHR-HS-GEO-20261214-REG-002":2,"SHR-HS-GEO-20261214-REG-003":3,"SHR-HS-GEO-20261214-REG-004":2,"SHR-HS-GEO-20261214-REG-005":3,"SHR-HS-GEO-20261214-REG-006":2,"SHR-HS-GEO-20261214-REG-007":3,"SHR-HS-GEO-20261214-REG-008":2,"SHR-HS-GEO-20261214-REG-009":2,"SHR-HS-GEO-20261214-REG-010":3,"SHR-HS-GEO-20261214-REG-011":2,"SHR-HS-GEO-20261214-REG-012":3,"SHR-HS-GEO-20261214-REG-013":2,"SHR-HS-GEO-20261214-REG-014":2,"SHR-HS-GEO-20261214-REG-015":3,"SHR-HS-GEO-20261214-REG-016":2,"SHR-HS-GEO-20261214-REG-017":3,"SHR-HS-GEO-20261214-REG-018":2,"SHR-HS-GEO-20261214-REG-019":3,"SHR-HS-GEO-20261214-REG-020":2,"SHR-HS-GEO-20261214-REG-021":3,"SHR-HS-GEO-20261214-REG-022":2,"SHR-HS-GEO-20261214-REG-023":2,"SHR-HS-GEO-20261214-REG-024":3,"SHR-HS-GEO-20261214-REG-025":2,"SHR-HS-GEO-20261214-REG-026":3,"SHR-HS-GEO-20261214-REG-027":3,"SHR-HS-GEO-20261214-REG-028":2,"SHR-HS-GEO-20261214-REG-029":3,"SHR-HS-GEO-20261214-REG-030":2});
function socialRegPriority(q){return q.subject==="社会"&&q.field_name==="地理"&&q.topic_name==="地域の在り方"&&q.grade==="中1〜中3"&&Object.hasOwn(REVIEWED_SOC_REG_PRIORITY,q.id)?REVIEWED_SOC_REG_PRIORITY[q.id]:null;}
// Reviewed history A(2) metadata only; no question is added outside the approved CSV.
const REVIEWED_SOC_LOC_PRIORITY=Object.freeze({"SHR-HS-HIS-20261214-LOC-001":3,"SHR-HS-HIS-20261214-LOC-002":2,"SHR-HS-HIS-20261214-LOC-003":3,"SHR-HS-HIS-20261214-LOC-004":2,"SHR-HS-HIS-20261214-LOC-005":3,"SHR-HS-HIS-20261214-LOC-006":2,"SHR-HS-HIS-20261214-LOC-007":3,"SHR-HS-HIS-20261214-LOC-008":2,"SHR-HS-HIS-20261214-LOC-009":3,"SHR-HS-HIS-20261214-LOC-010":2,"SHR-HS-HIS-20261214-LOC-011":3,"SHR-HS-HIS-20261214-LOC-012":2,"SHR-HS-HIS-20261214-LOC-013":3,"SHR-HS-HIS-20261214-LOC-014":2,"SHR-HS-HIS-20261214-LOC-015":2,"SHR-HS-HIS-20261214-LOC-016":3,"SHR-HS-HIS-20261214-LOC-017":3,"SHR-HS-HIS-20261214-LOC-018":2,"SHR-HS-HIS-20261214-LOC-019":3,"SHR-HS-HIS-20261214-LOC-020":2,"SHR-HS-HIS-20261214-LOC-021":3,"SHR-HS-HIS-20261214-LOC-022":2,"SHR-HS-HIS-20261214-LOC-023":2,"SHR-HS-HIS-20261214-LOC-024":3,"SHR-HS-HIS-20261214-LOC-025":2,"SHR-HS-HIS-20261214-LOC-026":3,"SHR-HS-HIS-20261214-LOC-027":2,"SHR-HS-HIS-20261214-LOC-028":2,"SHR-HS-HIS-20261214-LOC-029":3,"SHR-HS-HIS-20261214-LOC-030":2});
function socialLocPriority(q){return q.subject==="社会"&&q.field_name==="歴史"&&q.topic_name==="身近な地域の歴史"&&q.grade==="中1〜中3"&&Object.hasOwn(REVIEWED_SOC_LOC_PRIORITY,q.id)?REVIEWED_SOC_LOC_PRIORITY[q.id]:null;}
// History A(1): exact reviewed IDs and matching approved CSV scope only.
const REVIEWED_SOC_BAS_PRIORITY=Object.freeze({"SHR-HS-HIS-20261214-BAS-001":3,"SHR-HS-HIS-20261214-BAS-002":2,"SHR-HS-HIS-20261214-BAS-003":3,"SHR-HS-HIS-20261214-BAS-004":2,"SHR-HS-HIS-20261214-BAS-005":3,"SHR-HS-HIS-20261214-BAS-006":2,"SHR-HS-HIS-20261214-BAS-007":3,"SHR-HS-HIS-20261214-BAS-008":2,"SHR-HS-HIS-20261214-BAS-009":3,"SHR-HS-HIS-20261214-BAS-010":2,"SHR-HS-HIS-20261214-BAS-011":3,"SHR-HS-HIS-20261214-BAS-012":2,"SHR-HS-HIS-20261214-BAS-013":3,"SHR-HS-HIS-20261214-BAS-014":2,"SHR-HS-HIS-20261214-BAS-015":2,"SHR-HS-HIS-20261214-BAS-016":3,"SHR-HS-HIS-20261214-BAS-017":2,"SHR-HS-HIS-20261214-BAS-018":2,"SHR-HS-HIS-20261214-BAS-019":3,"SHR-HS-HIS-20261214-BAS-020":2,"SHR-HS-HIS-20261214-BAS-021":3,"SHR-HS-HIS-20261214-BAS-022":2,"SHR-HS-HIS-20261214-BAS-023":3,"SHR-HS-HIS-20261214-BAS-024":2,"SHR-HS-HIS-20261214-BAS-025":3,"SC-SOC-HIS-EXT-000081":2,"SC-SOC-HIS-EXT-000082":3,"SC-SOC-HIS-EXT-000083":3,"SC-SOC-HIS-EXT-000085":3,"SC-SOC-HIS-EXT-000084":2});
function socialBasPriority(q){return q.subject==="社会"&&q.field_name==="歴史"&&q.topic_name==="年代と史料の活用"&&q.grade==="中1"&&Object.hasOwn(REVIEWED_SOC_BAS_PRIORITY,q.id)?REVIEWED_SOC_BAS_PRIORITY[q.id]:null;}
// Reviewed C(1) scope: display and priority only, never insert unapproved questions.
const REVIEWED_SOC_SUR_PRIORITY=Object.freeze({"SHR-HS-GEO-20261214-SUR-001":3,"SHR-HS-GEO-20261214-SUR-002":3,"SHR-HS-GEO-20261214-SUR-003":2,"SHR-HS-GEO-20261214-SUR-004":2,"SHR-HS-GEO-20261214-SUR-005":3,"SHR-HS-GEO-20261214-SUR-006":2,"SHR-HS-GEO-20261214-SUR-007":3,"SHR-HS-GEO-20261214-SUR-008":2,"SHR-HS-GEO-20261214-SUR-009":3,"SHR-HS-GEO-20261214-SUR-010":2,"SHR-HS-GEO-20261214-SUR-011":3,"SHR-HS-GEO-20261214-SUR-012":2,"SHR-HS-GEO-20261214-SUR-013":3,"SHR-HS-GEO-20261214-SUR-014":2,"SHR-HS-GEO-20261214-SUR-015":3,"SHR-HS-GEO-20261214-SUR-016":2,"SHR-HS-GEO-20261214-SUR-017":3,"SHR-HS-GEO-20261214-SUR-018":2,"SHR-HS-GEO-20261214-SUR-019":2,"SHR-HS-GEO-20261214-SUR-020":3,"SHR-HS-GEO-20261214-SUR-021":3,"SHR-HS-GEO-20261214-SUR-022":2,"SHR-HS-GEO-20261214-SUR-023":2,"SHR-HS-GEO-20261214-SUR-024":2,"SHR-HS-GEO-20261214-SUR-025":3,"SHR-HS-GEO-20261214-SUR-026":2,"SHR-HS-GEO-20261214-SUR-027":3,"SHR-HS-GEO-20261214-SUR-028":2,"SHR-HS-GEO-20261214-SUR-029":2,"SHR-HS-GEO-20261214-SUR-030":3});
function socialSurPriority(q){return q.subject==="社会"&&q.field_name==="地理"&&q.topic_name==="地域調査の手法"&&q.grade==="中1〜中3"&&Object.hasOwn(REVIEWED_SOC_SUR_PRIORITY,q.id)?REVIEWED_SOC_SUR_PRIORITY[q.id]:null;}
const REVIEWED_SOC_CUL_PRIORITY=Object.freeze({"SHR-HS-CIV-20261214-CUL-001":3,"SHR-HS-CIV-20261214-CUL-002":2,"SHR-HS-CIV-20261214-CUL-003":3,"SHR-HS-CIV-20261214-CUL-004":2,"SHR-HS-CIV-20261214-CUL-005":2,"SHR-HS-CIV-20261214-CUL-006":3,"SHR-HS-CIV-20261214-CUL-007":3,"SHR-HS-CIV-20261214-CUL-008":3,"SHR-HS-CIV-20261214-CUL-009":2,"SHR-HS-CIV-20261214-CUL-010":3,"SHR-HS-CIV-20261214-CUL-011":2,"SHR-HS-CIV-20261214-CUL-012":2,"SHR-HS-CIV-20261214-CUL-013":3,"SHR-HS-CIV-20261214-CUL-014":3,"SHR-HS-CIV-20261214-CUL-015":2,"SHR-HS-CIV-20261214-CUL-016":2,"SHR-HS-CIV-20261214-CUL-017":2,"SHR-HS-CIV-20261214-CUL-018":3,"SHR-HS-CIV-20261214-CUL-019":2,"SHR-HS-CIV-20261214-CUL-020":2,"SHR-HS-CIV-20261214-CUL-021":3,"SHR-HS-CIV-20261214-CUL-022":2,"SHR-HS-CIV-20261214-CUL-023":3,"SHR-HS-CIV-20261214-CUL-024":2,"SHR-HS-CIV-20261214-CUL-025":2,"SHR-HS-CIV-20261214-CUL-026":3,"SHR-HS-CIV-20261214-CUL-027":2,"SHR-HS-CIV-20261214-CUL-028":3,"SHR-HS-CIV-20261214-CUL-029":2,"SHR-HS-CIV-20261214-CUL-030":3});
function socialCulPriority(q){return q.subject==="社会"&&q.field_name==="公民"&&q.topic_name==="現代社会と文化"&&q.grade==="中3"&&Object.hasOwn(REVIEWED_SOC_CUL_PRIORITY,q.id)?REVIEWED_SOC_CUL_PRIORITY[q.id]:null;}
const REVIEWED_SOC_FRM_PRIORITY=Object.freeze({"SHR-HS-CIV-20261214-FRM-001":3,"SHR-HS-CIV-20261214-FRM-002":3,"SHR-HS-CIV-20261214-FRM-003":3,"SHR-HS-CIV-20261214-FRM-004":2,"SHR-HS-CIV-20261214-FRM-005":2,"SHR-HS-CIV-20261214-FRM-006":3,"SHR-HS-CIV-20261214-FRM-007":2,"SHR-HS-CIV-20261214-FRM-008":3,"SHR-HS-CIV-20261214-FRM-009":2,"SHR-HS-CIV-20261214-FRM-010":3,"SHR-HS-CIV-20261214-FRM-011":2,"SHR-HS-CIV-20261214-FRM-012":2,"SHR-HS-CIV-20261214-FRM-013":3,"SHR-HS-CIV-20261214-FRM-014":2,"SHR-HS-CIV-20261214-FRM-015":2,"SHR-HS-CIV-20261214-FRM-016":3,"SHR-HS-CIV-20261214-FRM-017":3,"SHR-HS-CIV-20261214-FRM-018":2,"SHR-HS-CIV-20261214-FRM-019":2,"SHR-HS-CIV-20261214-FRM-020":2,"SHR-HS-CIV-20261214-FRM-021":3,"SHR-HS-CIV-20261214-FRM-022":2,"SHR-HS-CIV-20261214-FRM-023":3,"SHR-HS-CIV-20261214-FRM-024":2,"SHR-HS-CIV-20261214-FRM-025":2,"SHR-HS-CIV-20261214-FRM-026":3,"SHR-HS-CIV-20261214-FRM-027":2,"SHR-HS-CIV-20261214-FRM-028":2,"SHR-HS-CIV-20261214-FRM-029":3,"SHR-HS-CIV-20261214-FRM-030":2});
function socialFrmPriority(q){return q.subject==="社会"&&q.field_name==="公民"&&q.topic_name==="現代社会を捉える枠組み"&&q.grade==="中3"&&Object.hasOwn(REVIEWED_SOC_FRM_PRIORITY,q.id)?REVIEWED_SOC_FRM_PRIORITY[q.id]:null;}
// 監査済みとしてコードに持つ★を優先し、無い問題だけ公開データの★（新DBの値）を使う。
function questionPriority(q){return socialFrmPriority(q)??socialCulPriority(q)??socialSurPriority(q)??socialBasPriority(q)??socialLocPriority(q)??socialRegPriority(q)??((q.subject==="数学"&&Object.hasOwn(REVIEWED_MAT_REG_PRIORITY,q.id))?REVIEWED_MAT_REG_PRIORITY[q.id]:(q.subject==="理科"&&Object.hasOwn(REVIEWED_SCI_SMR_PRIORITY,q.id))?REVIEWED_SCI_SMR_PRIORITY[q.id]:(q.subject==="国語"&&Object.hasOwn(JPN_PUBLIC_PRIORITY,q.id))?JPN_PUBLIC_PRIORITY[q.id]:Object.hasOwn(ADDED_PUBLIC_PRIORITY,q.id)?ADDED_PUBLIC_PRIORITY[q.id]:Object.hasOwn(PUBLIC_PRIORITY,q.id)?PUBLIC_PRIORITY[q.id]:(q.subject==="社会"&&Object.hasOwn(REVIEWED_GEO_GAP14_METADATA,q.id)?REVIEWED_GEO_GAP14_METADATA[q.id].priority:null)??([1,2,3].includes(q.priority)?q.priority:null));}
// 正式単元への振り分け（2026-12-23 オウル確認済み）。問題IDごとに、出題する単元ページの行き先を決める。
// 値は [教科, 単元ページの行き先, 範囲選択での表示先, 問題ID]。問題データ・問題ID・学習履歴・元の分類は変えない。
const UNIT_ASSIGN=Object.freeze({
  "SHR-JHS-U-JPN-002":["国語",["漢字","漢字の書き取り"],["漢字","入試対策漢字"],["SHR-JHS-Q-JPN-20261224-000134","SHR-JHS-Q-JPN-20261224-000135","SHR-JHS-Q-JPN-20261224-000136","SHR-JHS-Q-JPN-20261224-000137","SHR-JHS-Q-JPN-20261224-000138"]],
  "SHR-JHS-U-JPN-014":["国語",["文法","用言の活用"],["文法","用言の活用"],["SC-JPN-GRA-000005","SC-JPN-GRA-000021","SC-JPN-GRAMB-20261205-001","SC-JPN-GRAMB-20261205-002","SC-JPN-GRAMB-20261205-003","SC-JPN-GRAMB-20261205-004","SC-JPN-GRAMB-20261205-005","SC-JPN-GRAMB-20261205-006","SC-JPN-GRAMB-20261205-007","SC-JPN-GRAMB-20261205-008","SC-JPN-GRAMB-20261205-009","SC-JPN-GRAMB-20261205-010","SC-JPN-GRAMB-20261205-011","SC-JPN-GRAMB-20261205-012","SC-JPN-GRAMB-20261207-003"]],
  "SHR-JHS-U-JPN-016":["国語",["文法","助動詞"],["文法","助動詞"],["SC-JPN-FIN-20261206-007","SC-JPN-FIN-20261206-008","SC-JPN-GRAMB-20261205-017","SC-JPN-GRAMB-20261205-018","SC-JPN-GRAMB-20261205-019","SC-JPN-GRAMB-20261207-001","SC-JPN-GRAMB-20261207-002"]],
  "SHR-JHS-U-JPN-017":["国語",["文法","敬語と言葉遣い"],["文法","敬語と言葉遣い"],["SC-JPN-GAP-STD-000004","SC-JPN-GAP29-000005","SC-JPN-GAP46-000111","SC-JPN-GAP46-000112","SC-JPN-GAP46-000113","SC-JPN-GAP46-000114","SC-JPN-GAP46-000115","SC-JPN-GAP46-000118","SC-JPN-GAP46-000120","SC-JPN-GAP8-000006","SC-JPN-GRA-000006","SC-JPN-GRA-000068","SC-JPN-GRA-000073","SC-JPN-GRA-000075","SC-JPN-HON-GAP19-000001","SC-JPN-HON-GAP19-000002","SC-JPN-HON-GAP19-000003","SC-JPN-HON-GAP19-000004","SC-JPN-HON-GAP19-000006","SC-JPN-HON-GAP19-000007","SC-JPN-HON-GAP19-000008"]],
  "SHR-JHS-U-JPN-018":["国語",["古典","古語・歴史的仮名遣い"],["古典","古語・歴史的仮名遣い"],["SC-JPN-CLS-000059","SC-JPN-CLS-000060","SC-JPN-CLS-000061","SC-JPN-CLS-000062","SC-JPN-CLS-000068","SC-JPN-CLS-000069","SC-JPN-CLS-000071","SC-JPN-KOB-20261205-001","SC-JPN-KOB-20261205-002","SC-JPN-KOB-20261205-003","SC-JPN-KOB-20261205-004","SC-JPN-KOB-20261205-005","SC-JPN-KOB-20261205-006","SC-JPN-KOB-20261205-007","SC-JPN-KOB-20261205-008","SC-JPN-KOB-20261205-009","SC-JPN-KOB-20261205-010","SC-JPN-KOB-20261205-011","SC-JPN-KOB-20261205-012","SC-JPN-KOB-20261205-013","SC-JPN-KOB-20261205-014","SHR-JHS-Q-JPN-20261224-000011","SHR-JHS-Q-JPN-20261224-000012","SHR-JHS-Q-JPN-20261224-000013","SHR-JHS-Q-JPN-20261224-000014"]],
  "SHR-JHS-U-JPN-019":["国語",["古典","古文読解"],["古典","古文読解"],["SC-JPN-CL2-20261206-004","SC-JPN-CL2-20261206-005","SC-JPN-CL2-20261206-006","SC-JPN-CL2-20261206-007","SC-JPN-CLS-000027","SC-JPN-CLS-000056","SC-JPN-CLS-000057","SC-JPN-CLS-000065","SC-JPN-KOB-20261205-015","SC-JPN-KOB-20261205-016","SC-JPN-KOB-20261205-017","SC-JPN-KOB-20261205-018","SC-JPN-KOB-20261205-019","SC-JPN-KOB-20261205-020","SC-JPN-KOB-20261205-021","SC-JPN-KOBGRAM-20261205-001","SC-JPN-KOBGRAM-20261205-002","SC-JPN-KOBGRAM-20261205-003","SC-JPN-KOBGRAM-20261205-004","SC-JPN-KOBGRAM-20261205-005","SC-JPN-KOBGRAM-20261205-006","SC-JPN-KOBGRAM-20261205-007","SC-JPN-KOBGRAM-20261205-008","SC-JPN-KOBGRAM-20261205-009","SC-JPN-KOBGRAM-20261205-010","SC-JPN-KOBGRAM-20261205-011","SC-JPN-KOBGRAM-20261205-012","SC-JPN-KOBGRAM-20261205-013","SC-JPN-KOBGRAM-20261205-014","SC-JPN-KOBGRAM-20261205-015","SC-JPN-KOBGRAM-20261205-016","SC-JPN-KOBGRAM-20261205-017","SC-JPN-KOBGRAM-20261205-018","SC-JPN-KOBGRAM-20261205-019","SC-JPN-KOBGRAM-20261205-020","SC-JPN-KOBGRAM-20261205-021","SC-JPN-KOBGRAM-20261205-022","SC-JPN-KOBGRAM-20261205-023","SC-JPN-KOBGRAM-20261205-024","SC-JPN-KOBGRAM-20261205-025","SC-JPN-KOBGRAM-20261205-026","SC-JPN-KOBGRAM-20261205-027","SC-JPN-KOBGRAM-20261205-028","SC-JPN-KOBGRAM-20261205-029","SC-JPN-KOBGRAM-20261205-030"]],
  "SHR-JHS-U-JPN-021":["国語",["古典・言語文化","伝統的な言語文化"],["古典・言語文化","伝統的な言語文化"],["SC-JPN-CL2-20261206-001","SC-JPN-CL2-20261206-002","SC-JPN-CL2-20261206-003","SC-JPN-CLS-000039","SC-JPN-GAP-STD-000016","SHR-JPN-FIN-20261209-001","SHR-JPN-FIN-20261209-002","SHR-JPN-FIN-20261209-003","SHR-JPN-FIN-20261209-004"]],
  "SHR-JHS-U-JPN-022":["国語",["読解","説明文・論説文"],["読解","説明文・論説文"],["SHR-JHS-Q-JPN-20261223-000073","SHR-JHS-Q-JPN-20261223-000074"]],
  "SHR-JHS-U-JPN-023":["国語",["読解","小説・物語"],["読解","小説・物語"],["SC-JPN-LAG-000006","SC-JPN-LAG-000007","SC-JPN-LAG-000008","SC-JPN-PRI70-000001","SC-JPN-REA-000033","SC-JPN-REA-000054","SHR-JHS-Q-JPN-20261223-000075","SHR-JHS-Q-JPN-20261223-000076","SHR-JHS-Q-JPN-20261223-000077","SHR-JHS-Q-JPN-20261223-000078"]],
  "SHR-JHS-U-JPN-026":["国語",["読解","資料読解"],["読解","資料読解"],["SC-JPN-READB-20261207-001","SC-JPN-READB-20261207-002","SHR-JHS-Q-JPN-20261223-000045","SHR-JHS-Q-JPN-20261223-000046","SHR-JHS-Q-JPN-20261223-000047","SHR-JHS-Q-JPN-20261223-000048","SHR-JHS-Q-JPN-20261223-000049","SHR-JHS-Q-JPN-20261223-000050","SHR-JHS-Q-JPN-20261223-000051","SHR-JHS-Q-JPN-20261223-000052","SHR-JHS-Q-JPN-20261223-000053"]],
  "SHR-JHS-U-JPN-027":["国語",["情報の扱い方","情報の関係と整理"],["情報の扱い方","情報の関係と整理"],["SC-JPN-GAP26-000003","SC-JPN-GAP4-STD-000003","SC-JPN-LAG-000003","SC-JPN-LAG-000005","SC-JPN-PRI61-000001","SC-JPN-PRI63-000001","SC-JPN-PRI66-000001","SC-JPN-PRI71-000001","SC-JPN-PRI75-000001","SC-JPN-PRI76-000001","SC-JPN-READB-20261207-004","SC-JPN-READB-20261207-005","SC-JPN-READB-20261207-007"]],
  "SHR-JHS-U-JPN-028":["国語",["情報の扱い方","引用・根拠と情報の信頼性"],["情報の扱い方","引用・根拠と情報の信頼性"],["SC-JPN-DAT-20261205-013","SC-JPN-DAT-20261205-014","SC-JPN-DAT-20261205-015","SC-JPN-DAT-20261205-017","SC-JPN-DAT-20261205-020","SC-JPN-EXP-000049","SC-JPN-GAP29-000004","SC-JPN-GAP4-STD-000001","SC-JPN-GAP4-STD-000002","SC-JPN-LAG-000004","SC-JPN-LAG-000009","SC-JPN-PRI60-000001","SC-JPN-PRI64-000001","SC-JPN-PRI73-000001","SC-JPN-REA-000053","SC-JPN-READB-20261207-006","SC-JPN-READB-20261207-008","SHR-HS-JPN-20261214-DAT-001","SHR-HS-JPN-20261214-DAT-002","SHR-HS-JPN-20261214-DAT-005"]],
  "SHR-JHS-U-MAT-001":["数学",["数と式","整数の性質"],["数と式","整数の性質"],["SC-MAT-NUM-000300","SHR-HS-MAT-20261206-PAT-001","SHR-HS-MAT-20261206-PAT-002","SHR-HS-MAT-20261206-PAT-012","SHR-HS-MAT-20261210-PROOF-B05","SHR-HS-MAT-20261210-PROOF-C08","SHR-HS-MAT-20261210-PROOF-C10","SHR-HS-MAT-20261210-PROOF-C17","SHR-HS-MAT-20261210-PROOF-C20","SHR-HS-MAT-20261212-REG-G1-001","SHR-HS-MAT-20261212-REG-G1-004","SHR-HS-MAT-20261212-REG-G1-006","SHR-HS-MAT-20261212-REG-G3-004"]],
  "SHR-JHS-U-MAT-002":["数学",["数と式","正負の数"],["数と式","正負の数"],["SC-MAT-NUM-000011","SC-MAT-NUM-000014","SC-MAT-NUM-000016","SC-MAT-NUM-000017","SC-MAT-NUM-000196","SC-MAT-NUM-000198","SC-MAT-NUM-000199","SHR-HS-MAT-20261205-ALG-001","SHR-HS-MAT-20261205-ALG-002","SHR-HS-MAT-20261205-ALG-003","SHR-HS-MAT-20261205-ALG-004","SHR-HS-MAT-20261205-ALG-005","SHR-HS-MAT-20261205-ALG-006","SHR-HS-MAT-20261205-ALG-007","SHR-HS-MAT-20261205-ALG-008","SHR-HS-MAT-20261205-ALG-009","SHR-HS-MAT-20261205-ALG-010","SHR-HS-MAT-20261205-ALG-011","SHR-HS-MAT-20261205-ALG-012","SHR-HS-MAT-20261205-ALG-013","SHR-HS-MAT-20261206-PAT-006","SHR-HS-MAT-20261206-PAT-010"]],
  "SHR-JHS-U-MAT-003":["数学",["数と式","文字式"],["数と式","文字式"],["SC-MAT-GAP43-000016","SC-MAT-NUM-000012","SC-MAT-NUM-000013","SC-MAT-NUM-000015","SC-MAT-NUM-000070","SC-MAT-NUM-000071","SC-MAT-NUM-000119","SC-MAT-NUM-000120","SC-MAT-NUM-000133","SC-MAT-NUM-000160","SC-MAT-NUM-000161","SC-MAT-NUM-000183","SC-MAT-NUM-000184","SC-MAT-NUM-000216","SHR-HS-MAT-20261205-ALG-014","SHR-HS-MAT-20261205-ALG-015","SHR-HS-MAT-20261205-ALG-016","SHR-HS-MAT-20261205-ALG-017","SHR-HS-MAT-20261205-ALG-018","SHR-HS-MAT-20261205-ALG-019","SHR-HS-MAT-20261205-ALG-020","SHR-HS-MAT-20261206-PAT-005","SHR-HS-MAT-20261206-PAT-007","SHR-HS-MAT-20261206-PAT-009","SHR-HS-MAT-20261206-PAT-017","SHR-HS-MAT-20261206-PAT-020","SHR-HS-MAT-20261206-PAT-023","SHR-HS-MAT-20261212-REG-G1-003","SHR-HS-MAT-20261212-REG-G1-007","SHR-HS-MAT-20261212-REG-G1-008","SHR-HS-MAT-20261212-REG-G3-005","SHR-HS-MAT-20261212-REG-G3-014","SHR-HS-MAT-20261212-REG-G3-021"]],
  "SHR-JHS-U-MAT-004":["数学",["方程式","一次方程式"],["方程式","一次方程式"],["SC-MAT-EQU-000106","SC-MAT-EQU-000107","SC-MAT-EQU-000151","SC-MAT-EQU-000152","SC-MAT-FUN-000147","SC-MAT-GAP11-000037","SC-MAT-GAP11-000038","SC-MAT-GAP11-000039","SC-MAT-GAP11-000040","SC-MAT-GAP11-000041","SC-MAT-GAP11-000042","SC-MAT-GAP11-000043","SC-MAT-GAP11-000044","SC-MAT-GAP11-000045","SC-MAT-GAP11-000046","SC-MAT-GAP11-000047","SC-MAT-GAP11-000048","SC-MAT-GAP11-000049","SC-MAT-GAP11-000050","SC-MAT-GAP11-000051","SC-MAT-GAP11-000052","SC-MAT-GAP11-000053","SC-MAT-GAP11-000054","SC-MAT-GAP11-000055","SC-MAT-GAP11-000056","SC-MAT-GAP11-000057","SC-MAT-GAP11-000058","SC-MAT-GAP11-000059","SC-MAT-GAP11-000060","SC-MAT-GAP11-000061","SC-MAT-GAP11-000062","SC-MAT-GAP11-000064","SC-MAT-GAP11-000065","SC-MAT-GAP11-000067","SC-MAT-GAP11-000068","SC-MAT-GAP37-000005","SC-MAT-GAP38-000030","SC-MAT-GAP39-000015","SC-MAT-GAP39-000016","SC-MAT-GAP40-000015","SC-MAT-GAP40-000016","SC-MAT-GAP41-000011","SC-MAT-GAP41-000012","SC-MAT-GAP41-000013","SC-MAT-GAP42-000011","SC-MAT-GAP42-000012","SC-MAT-GAP43-000011","SC-MAT-GAP43-000012","SC-MAT-GAP44-000013","SC-MAT-GAP44-000015","SC-MAT-GEO-000127","SC-MAT-NUM-000185","SHR-HS-MAT-20261206-PAT-016","SHR-HS-MAT-20261206-WORD-001","SHR-HS-MAT-20261206-WORD-002","SHR-HS-MAT-20261206-WORD-003","SHR-HS-MAT-20261206-WORD-004","SHR-HS-MAT-20261206-WORD-005","SHR-HS-MAT-20261206-WORD-006","SHR-HS-MAT-20261206-WORD-007","SHR-HS-MAT-20261206-WORD-008","SHR-HS-MAT-20261206-WORD-009","SHR-HS-MAT-20261206-WORD-010","SHR-HS-MAT-20261206-WORD-011","SHR-HS-MAT-20261206-WORD-012","SHR-HS-MAT-20261206-WORD-013","SHR-HS-MAT-20261206-WORD-014","SHR-HS-MAT-20261210-MOVE-02","SHR-HS-MAT-20261210-MOVE-11","SHR-HS-MAT-20261210-MOVE-18","SHR-HS-MAT-20261210-MOVE-24","SHR-HS-MAT-20261212-REG-G3-022","SHR-JHS-Q-MAT-20261223-000015","SHR-JHS-Q-MAT-20261223-000016","SHR-JHS-Q-MAT-20261223-000017","SHR-JHS-Q-MAT-20261223-000018"]],
  "SHR-JHS-U-MAT-005":["数学",["関数","比例・反比例"],["関数","比例・反比例"],["SC-MAT-FUN-000130","SC-MAT-FUN-000171","SC-MAT-GEO-000128","SHR-HS-MAT-20261210-MOVE-16","SHR-HS-MAT-20261210-MOVE-22"]],
  "SHR-JHS-U-MAT-006":["数学",["図形","平面図形と作図"],["図形","平面図形"],["SHR-JHS-Q-MAT-20261223-000006","SHR-JHS-Q-MAT-20261223-000007"]],
  "SHR-JHS-U-MAT-007":["数学",["図形","空間図形"],["図形","空間図形"],["SHR-HS-MAT-20261212-REG-G3-013"]],
  "SHR-JHS-U-MAT-008":["数学",["データの活用","データの分布と代表値"],["データの活用","データの活用（総合）"],["SHR-JHS-Q-MAT-20261224-000090","SHR-JHS-Q-MAT-20261224-000091","SHR-JHS-Q-MAT-20261224-000092","SHR-JHS-Q-MAT-20261224-000093","SHR-JHS-Q-MAT-20261224-000094"]],
  "SHR-JHS-U-MAT-010":["数学",["数と式","式の計算"],["数と式","式の計算"],["SHR-HS-MAT-20261210-PROOF-001","SHR-HS-MAT-20261210-PROOF-002","SHR-HS-MAT-20261210-PROOF-003","SHR-HS-MAT-20261210-PROOF-B01","SHR-HS-MAT-20261210-PROOF-B02","SHR-HS-MAT-20261210-PROOF-B04","SHR-HS-MAT-20261210-PROOF-C01","SHR-HS-MAT-20261210-PROOF-C02","SHR-HS-MAT-20261210-PROOF-C03","SHR-HS-MAT-20261210-PROOF-C04","SHR-HS-MAT-20261210-PROOF-C05","SHR-HS-MAT-20261210-PROOF-C07","SHR-HS-MAT-20261210-PROOF-C11","SHR-HS-MAT-20261210-PROOF-C12","SHR-HS-MAT-20261210-PROOF-C13","SHR-HS-MAT-20261210-PROOF-C15","SHR-HS-MAT-20261210-PROOF-C16","SHR-HS-MAT-20261210-PROOF-C18","SHR-HS-MAT-20261210-PROOF-C19"]],
  "SHR-JHS-U-MAT-011":["数学",["方程式","連立方程式"],["方程式","連立方程式"],["SC-MAT-EQU-000108","SC-MAT-EQU-000109","SC-MAT-EQU-000176","SC-MAT-EQU-000178","SC-MAT-GAP3-APP-000005"]],
  "SHR-JHS-U-MAT-012":["数学",["関数","一次関数"],["関数","一次関数"],["SC-MAT-FUN-000143","SC-MAT-FUN-000170","SC-MAT-GAP-STD-000014","SC-MAT-GAP12-000006","SC-MAT-GAP12-000010","SC-MAT-GAP12-000012","SHR-HS-MAT-20261210-MOVE-03","SHR-HS-MAT-20261210-MOVE-04","SHR-HS-MAT-20261210-MOVE-05","SHR-HS-MAT-20261210-MOVE-13","SHR-HS-MAT-20261210-MOVE-17","SHR-HS-MAT-20261210-MOVE-19","SHR-HS-MAT-20261210-MOVE-20","SHR-HS-MAT-20261210-MOVE-23","SHR-HS-MAT-20261210-MOVE-25"]],
  "SHR-JHS-U-MAT-014":["数学",["図形","合同と証明"],["図形","合同と証明"],["SC-MAT-GAP23-000011","SC-MAT-GAP23-000012","SC-MAT-GAP27-000013","SC-MAT-GEO-000121","SC-MAT-GEO-000122","SC-MAT-GEO-000123","SC-MAT-GEO-000136","SC-MAT-GEO-000137","SC-MAT-GEO-000173","SC-MAT-GEO-000193","SC-MAT-GEO-000194","SC-MAT-GEO-000203","SC-MAT-GEO-000204","SC-MAT-GEO-000232"]],
  "SHR-JHS-U-MAT-015":["数学",["図形","三角形・四角形の性質"],["図形","三角形・四角形の性質"],["SC-MAT-GAP12-000008","SC-MAT-GAP12-000055","SC-MAT-GAP23-000003","SC-MAT-GAP23-000008","SC-MAT-GAP23-000009","SC-MAT-GAP23-000010","SC-MAT-GAP23-000013","SC-MAT-GAP41-000028","SC-MAT-GEO-000067","SC-MAT-GEO-000265","SHR-HS-MAT-20261205-CIR2-001","SHR-HS-MAT-20261210-MOVE-01","SHR-HS-MAT-20261210-MOVE-12"]],
  "SHR-JHS-U-MAT-016":["数学",["データの活用","場合の数と確率"],["確率","基本確率"],["SHR-JHS-Q-MAT-20261224-000095","SHR-JHS-Q-MAT-20261224-000096","SHR-JHS-Q-MAT-20261224-000097","SHR-JHS-Q-MAT-20261224-000098"]],
  "SHR-JHS-U-MAT-017":["数学",["データ","箱ひげ図"],["データの活用","箱ひげ図"],["SC-MAT-GAP24-000034","SC-MAT-GAP27-000006","SC-MAT-GAP29-000004","SC-MAT-GAP8-000002","SC-MAT-PRI62-000002"]],
  "SHR-JHS-U-MAT-018":["数学",["数と式","式の展開と因数分解"],["数と式","式の展開と因数分解"],["SC-MAT-GAP27-000020","SHR-HS-MAT-20261205-EXP-001","SHR-HS-MAT-20261205-EXP-002","SHR-HS-MAT-20261205-EXP-005","SHR-HS-MAT-20261205-EXP-006","SHR-HS-MAT-20261205-EXP-008","SHR-HS-MAT-20261205-EXP2-004","SHR-HS-MAT-20261205-EXP2-008","SHR-HS-MAT-20261206-PAT-008","SHR-HS-MAT-20261206-PAT-018","SHR-HS-MAT-20261210-PROOF-004","SHR-HS-MAT-20261210-PROOF-B03","SHR-HS-MAT-20261210-PROOF-C06","SHR-HS-MAT-20261210-PROOF-C09","SHR-HS-MAT-20261210-PROOF-C14","SHR-HS-MAT-20261212-REG-G3-001","SHR-HS-MAT-20261212-REG-G3-003","SHR-HS-MAT-20261212-REG-G3-006","SHR-HS-MAT-20261212-REG-G3-009","SHR-HS-MAT-20261212-REG-G3-010","SHR-HS-MAT-20261212-REG-G3-012","SHR-HS-MAT-20261212-REG-G3-015","SHR-HS-MAT-20261212-REG-G3-016","SHR-HS-MAT-20261212-REG-G3-018","SHR-HS-MAT-20261213-REG-G3-023"]],
  "SHR-JHS-U-MAT-019":["数学",["数と式","平方根"],["数と式","平方根"],["SHR-HS-MAT-20261212-REG-G3-007","SHR-HS-MAT-20261212-REG-G3-020"]],
  "SHR-JHS-U-MAT-020":["数学",["方程式","二次方程式"],["方程式","二次方程式"],["SC-MAT-EQU-000188","SC-MAT-EQU-000293","SC-MAT-FUN-000254","SC-MAT-GAP12-000009","SC-MAT-GAP2-STD-000001","SHR-HS-MAT-20261212-REG-G3-002","SHR-HS-MAT-20261212-REG-G3-008","SHR-HS-MAT-20261212-REG-G3-019","SHR-JHS-Q-MAT-20261223-000009","SHR-JHS-Q-MAT-20261223-000010"]],
  "SHR-JHS-U-MAT-022":["数学",["図形","相似"],["図形","相似"],["SC-MAT-GAP23-000014","SC-MAT-GAP23-000015","SC-MAT-GAP23-000016","SC-MAT-GEO-000037","SC-MAT-GEO-000124","SC-MAT-GEO-000138","SC-MAT-GEO-000175","SC-MAT-GEO-000219","SC-MAT-PRI75-000001","SHR-HS-MAT-20261205-CIR-007"]],
  "SHR-JHS-U-MAT-023":["数学",["図形","円周角の定理"],["図形","円周角の定理"],["SC-MAT-GAP2-STD-000008","SC-MAT-GAP23-000017","SC-MAT-GAP23-000018","SC-MAT-GAP25-000006","SC-MAT-GAP27-000016","SC-MAT-GAP37-000011","SC-MAT-GAP39-000025","SC-MAT-GAP40-000025","SC-MAT-GAP41-000024","SC-MAT-GAP42-000022","SC-MAT-GEO-000036","SC-MAT-GEO-000100","SC-MAT-GEO-000163","SC-MAT-GEO-000164","SHR-HS-MAT-20261205-CIR-001","SHR-HS-MAT-20261205-CIR-005","SHR-HS-MAT-20261205-CIR2-002","SHR-HS-MAT-20261205-CIR2-003","SHR-HS-MAT-20261205-CIR2-006","SHR-HS-MAT-20261205-CIR2-008","SHR-HS-MAT-20261205-CIR2-010"]],
  "SHR-JHS-U-MAT-024":["数学",["図形","三平方の定理"],["図形","三平方の定理"],["SC-MAT-GAP12-000002","SC-MAT-GAP12-000005","SC-MAT-GAP12-000007","SC-MAT-GAP12-000013","SC-MAT-GAP12-000014","SC-MAT-GAP23-000019","SC-MAT-GAP23-000020","SC-MAT-GAP23-000021","SC-MAT-GEO-000038","SC-MAT-GEO-000125","SC-MAT-GEO-000140","SC-MAT-GEO-000141","SC-MAT-GEO-000224","SC-MAT-GEO-000225","SC-MAT-GEO-000259","SHR-HS-MAT-20261205-CIR2-007","SHR-HS-MAT-20261210-CIRPY-01","SHR-HS-MAT-20261210-CIRPY-02","SHR-HS-MAT-20261210-CIRPY-03","SHR-HS-MAT-20261210-CIRPY-04","SHR-HS-MAT-20261210-CIRPY-05","SHR-HS-MAT-20261210-CIRPY-06","SHR-HS-MAT-20261210-CIRPY-07","SHR-HS-MAT-20261210-CIRPY-08","SHR-HS-MAT-20261210-CIRPY-09","SHR-HS-MAT-20261210-CIRPY-10","SHR-HS-MAT-20261210-CIRPY-11","SHR-HS-MAT-20261210-CIRPY-12","SHR-HS-MAT-20261210-CIRPY-13","SHR-HS-MAT-20261210-CIRPY-14","SHR-HS-MAT-20261210-CIRPY-15","SHR-HS-MAT-20261210-CIRPY-16","SHR-HS-MAT-20261210-CIRPY-17","SHR-HS-MAT-20261210-CIRPY-18","SHR-HS-MAT-20261210-CIRPY-19","SHR-HS-MAT-20261210-CIRPY-20","SHR-HS-MAT-20261210-CIRPY-21","SHR-HS-MAT-20261210-CIRPY-22","SHR-HS-MAT-20261210-CIRPY-23","SHR-HS-MAT-20261210-CIRPY-24","SHR-HS-MAT-20261210-CIRPY-25","SHR-HS-MAT-20261210-CIRPY-26","SHR-HS-MAT-20261210-CIRPY-27"]],
  "SHR-JHS-U-MAT-025":["数学",["データ","標本調査"],["データの活用","標本調査"],["SC-MAT-DAT-000211","SC-MAT-DAT-000212"]],
  "SHR-JHS-U-SCI-002":["理科",["生物","植物分類"],["生物","植物分類"],["SC-SCI-BIO-000373","SC-SCI-BIO-000374","SC-SCI-BIO-000375","SC-SCI-GAP36-000080","SC-SCI-GAP36-000081"]],
  "SHR-JHS-U-SCI-005":["理科",["化学","気体"],["化学","気体"],["SC-SCI-CHE-000213","SC-SCI-CHE-000344","SHR-JHS-Q-SCI-20261222-000009","SHR-JHS-Q-SCI-20261222-000010","SHR-JHS-Q-SCI-20261222-000011","SHR-JHS-Q-SCI-20261222-000012","SHR-JHS-Q-SCI-20261222-000013"]],
  "SHR-JHS-U-SCI-006":["理科",["化学・身の回りの物質","水溶液"],["化学","濃度"],["SHR-JHS-Q-SCI-20261224-000179","SHR-JHS-Q-SCI-20261224-000180","SHR-JHS-Q-SCI-20261224-000181","SHR-JHS-Q-SCI-20261224-000182","SHR-JHS-Q-SCI-20261224-000183"]],
  "SHR-JHS-U-SCI-007":["理科",["化学・身の回りの物質","状態変化と蒸留"],["化学・身の回りの物質","状態変化と蒸留"],["SC-SCI-CHE-000102","SC-SCI-CHE-000180","SC-SCI-CHE-000219","SC-SCI-GAP33-000015","SC-SCI-GAP36-000033","SC-SCI-GAP36-000049","SC-SCI-GAP36-000050","SC-SCI-GAP36-000051","SC-SCI-GAP36-000052","SC-SCI-GAP36-000053","SC-SCI-GAP36-000054"]],
  "SHR-JHS-U-SCI-008":["理科",["物理・身近な物理現象","光の性質"],["物理・身近な物理現象","光の性質"],["SC-SCI-ADD-000029","SC-SCI-GAP32-000001","SC-SCI-GAP32-000002","SC-SCI-GAP32-000003","SC-SCI-GAP32-000005","SC-SCI-PHY-000282","SHR-HS-SCI-20261205-LGT-001","SHR-HS-SCI-20261205-LGT-002","SHR-HS-SCI-20261205-LGT-003","SHR-HS-SCI-20261205-LGT-004","SHR-HS-SCI-20261205-LGT-005","SHR-HS-SCI-20261205-LGT-006","SHR-HS-SCI-20261205-LGT-007","SHR-HS-SCI-20261205-LGT-008","SHR-HS-SCI-20261205-LGT-009","SHR-HS-SCI-20261205-LGT-010","SHR-HS-SCI-20261205-LGT-011","SHR-HS-SCI-20261205-LGT-012","SHR-HS-SCI-20261205-LGT-013","SHR-HS-SCI-20261205-LGT-014","SHR-HS-SCI-20261205-LGT-015","SHR-HS-SCI-20261205-LGT-016","SHR-HS-SCI-20261205-LGT-017","SHR-HS-SCI-20261206-LGT-024","SHR-HS-SCI-20261207-LGTX-01"]],
  "SHR-JHS-U-SCI-009":["理科",["物理・身近な物理現象","音の性質"],["物理・身近な物理現象","音の性質"],["SC-SCI-GAP32-000008","SC-SCI-GAP36-000008","SC-SCI-LAG-000024","SC-SCI-PHY-000062","SC-SCI-PHY-000128","SC-SCI-PHY-000208","SC-SCI-PHY-000323","SHR-HS-SCI-20261205-LGT-018","SHR-HS-SCI-20261205-LGT-019","SHR-HS-SCI-20261205-LGT-020","SHR-HS-SCI-20261205-LGT-021","SHR-HS-SCI-20261205-LGT-022","SHR-HS-SCI-20261205-LGT-023","SHR-HS-SCI-20261206-LGT-025","SHR-HS-SCI-20261207-LGTX-02","SHR-HS-SCI-20261207-LGTX-03"]],
  "SHR-JHS-U-SCI-010":["理科",["物理・身近な物理現象","力の働き"],["物理・身近な物理現象","力の働き"],["SC-SCI-ADD-000033","SC-SCI-GAP32-000009","SC-SCI-GAP36-000009","SC-SCI-PHY-000005","SC-SCI-PHY-000070","SHR-HS-SCI-20261205-FOR-001","SHR-HS-SCI-20261205-FOR-002","SHR-HS-SCI-20261205-FOR-003","SHR-HS-SCI-20261205-FOR-004","SHR-HS-SCI-20261205-FOR-029","SHR-HS-SCI-20261206-GAP-FOR-01"]],
  "SHR-JHS-U-SCI-012":["理科",["地学","地震"],["地学","地震"],["SC-SCI-ADD-000046","SC-SCI-GAP29-000006","SC-SCI-GAP36-000116","SC-SCI-GAP36-000117","SC-SCI-GAP36-000118","SC-SCI-GAP36-000119","SC-SCI-GAP36-000120","SC-SCI-GAP36-000121"]],
  "SHR-JHS-U-SCI-013":["理科",["地学","地層"],["地学","地層"],["SC-SCI-ADD-000047","SC-SCI-EAR-000156","SC-SCI-GAP33-000040","SHR-HS-SCI-20261209-EAR-MIX-001","SHR-HS-SCI-20261209-EAR-MIX-002"]],
  "SHR-JHS-U-SCI-015":["理科",["化学・化学変化と原子・分子","分解・化合と化学反応式"],["化学・化学変化と原子・分子","分解・化合と化学反応式"],["SC-SCI-CHE-000024","SC-SCI-CHE-000042","SC-SCI-CHE-000060","SC-SCI-CHE-000069","SC-SCI-CHE-000097","SC-SCI-CHE-000134","SC-SCI-CHE-000173","SC-SCI-CHE-000214","SC-SCI-CHE-000351","SC-SCI-GAP33-000016","SHR-HS-SCI-20261205-REA-001","SHR-HS-SCI-20261205-REA-002","SHR-HS-SCI-20261205-REA-004","SHR-HS-SCI-20261205-REA-005","SHR-HS-SCI-20261205-REA-006","SHR-HS-SCI-20261205-REA-009","SHR-HS-SCI-20261205-REA-010","SHR-HS-SCI-20261206-ELY-013","SHR-HS-SCI-20261206-ELY-014","SHR-HS-SCI-20261206-ELY-016","SHR-HS-SCI-20261206-ELY-017","SHR-HS-SCI-20261206-ELY-018","SHR-HS-SCI-20261206-ELY-020","SHR-HS-SCI-20261208-EV-EL-01","SHR-HS-SCI-20261208-EV-EL-02"]],
  "SHR-JHS-U-SCI-016":["理科",["化学・化学変化と原子・分子","酸化と還元"],["化学・化学変化と原子・分子","酸化と還元"],["SC-SCI-ADD-000023","SC-SCI-CHE-000018","SC-SCI-CHE-000019","SC-SCI-CHE-000174","SC-SCI-CHE-000357","SC-SCI-LAG-000016"]],
  "SHR-JHS-U-SCI-017":["理科",["化学・化学変化と原子・分子","化学変化と質量・熱"],["化学・化学変化と原子・分子","化学変化と質量・熱"],["SC-SCI-ADD-000060","SC-SCI-CHE-000023","SC-SCI-CHE-000041","SC-SCI-CHE-000072","SC-SCI-CHE-000135","SC-SCI-CHE-000175","SC-SCI-EXAM-000003","SC-SCI-EXAM2-000001","SC-SCI-EXAM2-000002","SC-SCI-GAP33-000013","SC-SCI-LAG-000018","SC-SCI-PRI67-000001","SHR-HS-SCI-20261205-REA-007","SHR-HS-SCI-20261205-REA-008"]],
  "SHR-JHS-U-SCI-018":["理科",["生物・生物の体のつくりとはたらき","細胞"],["生物・生物の体のつくりとはたらき","細胞"],["SC-SCI-GAP36-000063","SC-SCI-GAP36-000064","SC-SCI-GAP36-000065","SC-SCI-GAP36-000067","SC-SCI-GAP36-000068","SC-SCI-GAP36-000070","SHR-HS-SCI-20261205-ECO-008","SHR-HS-SCI-20261205-ECO-009"]],
  "SHR-JHS-U-SCI-020":["理科",["生物・生物の体のつくりとはたらき","消化と吸収"],["生物・生物の体のつくりとはたらき","消化と吸収"],["SC-SCI-ADD-000008","SC-SCI-BIO-000046","SC-SCI-BIO-000053","SC-SCI-BIO-000105","SC-SCI-BIO-000143","SC-SCI-BIO-000183","SC-SCI-BIO-000301","SC-SCI-BIO-000376","SC-SCI-BIO-000377","SC-SCI-BIO-000380","SC-SCI-GAP32-000068","SC-SCI-GAP35-000011","SC-SCI-GAP36-000082","SC-SCI-GAP36-000083","SC-SCI-GAP36-000084","SC-SCI-GAP36-000085","SC-SCI-LAG-000006","SHR-HS-SCI-20261205-HUM-001","SHR-HS-SCI-20261205-HUM-002","SHR-HS-SCI-20261205-HUM-003","SHR-HS-SCI-20261205-HUM-004","SHR-HS-SCI-20261205-HUM-005","SHR-HS-SCI-20261205-HUM-007","SHR-HS-SCI-20261205-HUM-013","SHR-HS-SCI-20261205-HUM-014","SHR-HS-SCI-20261205-HUM-015","SHR-HS-SCI-20261207-HUMX-01"]],
  "SHR-JHS-U-SCI-024":["理科",["物理・電流とその利用","電力と発熱"],["物理・電流とその利用","電力と発熱"],["SC-SCI-ADD-000037","SC-SCI-GAP22-000006","SC-SCI-GAP22-000008","SC-SCI-GAP29-000002","SC-SCI-GAP33-000007","SC-SCI-GAP34-000006","SC-SCI-PHY-000051","SC-SCI-PHY-000202","SC-SCI-PHY-000203","SC-SCI-PHY-000334","SC-SCI-PHY-000335","SC-SCI-PRI71-000001","SHR-HS-SCI-20261205-CIR-021","SHR-HS-SCI-20261205-CIR-022","SHR-HS-SCI-20261205-CIR-023","SHR-HS-SCI-20261205-CIR-024","SHR-HS-SCI-20261205-ELE-017","SHR-HS-SCI-20261206-HEAT-005","SHR-HS-SCI-20261206-HEAT-014","SHR-JHS-Q-SCI-20261221-000003"]],
  "SHR-JHS-U-SCI-025":["理科",["物理","電流と磁界"],["物理","電流と磁界"],["SC-SCI-GAP34-000019","SC-SCI-GAP34-000020","SHR-JHS-Q-SCI-20261219-000032","SHR-JHS-Q-SCI-20261219-000033","SHR-JHS-Q-SCI-20261219-000034","SHR-JHS-Q-SCI-20261219-000035","SHR-JHS-Q-SCI-20261219-000036","SHR-JHS-Q-SCI-20261219-000037","SHR-JHS-Q-SCI-20261219-000038","SHR-JHS-Q-SCI-20261219-000039","SHR-JHS-Q-SCI-20261219-000040","SHR-JHS-Q-SCI-20261219-000041"]],
  "SHR-JHS-U-SCI-027":["理科",["地学・気象とその変化","気象観測・気圧と湿度"],["地学・気象とその変化","気象観測・気圧と湿度"],["SC-SCI-ADD-000049","SC-SCI-ADD-000062","SC-SCI-EAR-000191","SC-SCI-EAR-000231","SC-SCI-GAP28-000005","SC-SCI-GAP36-000107","SC-SCI-GAP36-000108","SC-SCI-GAP36-000109","SC-SCI-GAP36-000110","SC-SCI-GAP36-000111","SC-SCI-GAP36-000112","SC-SCI-LAG-000041","SHR-HS-SCI-20261205-WEA-001","SHR-HS-SCI-20261205-WEA-002","SHR-HS-SCI-20261205-WEA-003","SHR-HS-SCI-20261205-WEA-004","SHR-HS-SCI-20261205-WEA-005","SHR-HS-SCI-20261205-WEA-006","SHR-HS-SCI-20261205-WEA-020","SHR-HS-SCI-20261205-WEA-021","SHR-HS-SCI-20261206-GAP-WEA-03","SHR-HS-SCI-20261206-WEA-023","SHR-HS-SCI-20261207-WEAX-02"]],
  "SHR-JHS-U-SCI-028":["理科",["地学・気象とその変化","雲・前線と天気の変化"],["地学・気象とその変化","雲・前線と天気の変化"],["SC-SCI-EAR-000037","SC-SCI-EAR-000038","SC-SCI-EAR-000082","SC-SCI-EAR-000083","SC-SCI-EAR-000114","SC-SCI-EAR-000194","SC-SCI-EAR-000233","SC-SCI-EAR-000391","SC-SCI-EAR-000395","SC-SCI-EAR-000396","SC-SCI-GAP33-000034","SC-SCI-GAP36-000113","SC-SCI-GAP36-000114","SHR-HS-SCI-20261205-WEA-007","SHR-HS-SCI-20261205-WEA-008","SHR-HS-SCI-20261205-WEA-009","SHR-HS-SCI-20261205-WEA-022","SHR-HS-SCI-20261207-WEAX-01"]],
  "SHR-JHS-U-SCI-029":["理科",["地学・気象とその変化","日本の気象と災害"],["地学・気象とその変化","日本の気象と災害"],["SC-SCI-GAP36-000115","SC-SCI-LAG-000040","SHR-HS-SCI-20261205-WEA-010","SHR-HS-SCI-20261205-WEA-011","SHR-HS-SCI-20261205-WEA-012","SHR-HS-SCI-20261205-WEA-013","SHR-HS-SCI-20261205-WEA-014","SHR-HS-SCI-20261205-WEA-015","SHR-HS-SCI-20261205-WEA-016","SHR-HS-SCI-20261205-WEA-017","SHR-HS-SCI-20261205-WEA-018","SHR-HS-SCI-20261205-WEA-019","SHR-HS-SCI-20261207-WEAX-03"]],
  "SHR-JHS-U-SCI-030":["理科",["物理・運動とエネルギー","力の合成・分解とつり合い"],["物理・運動とエネルギー","力の合成・分解とつり合い"],["SC-SCI-GAP32-000011","SC-SCI-LAG-000034","SC-SCI-PHY-000130","SC-SCI-PHY-000248","SHR-HS-SCI-20261205-FOR-005","SHR-HS-SCI-20261205-FOR-006","SHR-HS-SCI-20261205-FOR-007","SHR-HS-SCI-20261205-FOR-008","SHR-HS-SCI-20261205-FOR-009","SHR-HS-SCI-20261205-FOR-010","SHR-HS-SCI-20261205-FOR-011","SHR-HS-SCI-20261205-FOR-012","SHR-HS-SCI-20261205-FOR-022"]],
  "SHR-JHS-U-SCI-031":["理科",["物理","浮力"],["物理","浮力"],["SC-SCI-GAP32-000010","SHR-JHS-Q-SCI-20261224-000019","SHR-JHS-Q-SCI-20261224-000020","SHR-JHS-Q-SCI-20261224-000021","SHR-JHS-Q-SCI-20261224-000022"]],
  "SHR-JHS-U-SCI-032":["理科",["物理・運動とエネルギー","物体の運動"],["物理・運動とエネルギー","物体の運動"],["SC-SCI-ADD-000039","SC-SCI-ADD-000064","SC-SCI-GAP8-000007","SC-SCI-PHY-000025","SC-SCI-PHY-000026","SC-SCI-PHY-000075","SC-SCI-PHY-000129","SC-SCI-PHY-000204","SHR-HS-SCI-20261205-FOR-013","SHR-HS-SCI-20261205-FOR-014","SHR-HS-SCI-20261205-FOR-015","SHR-HS-SCI-20261205-FOR-016","SHR-HS-SCI-20261205-FOR-017","SHR-HS-SCI-20261205-FOR-018","SHR-HS-SCI-20261205-FOR-019","SHR-HS-SCI-20261205-FOR-020","SHR-HS-SCI-20261205-FOR-021","SHR-HS-SCI-20261205-FOR-023","SHR-HS-SCI-20261205-FOR-024","SHR-HS-SCI-20261205-FOR-025","SHR-HS-SCI-20261205-FOR-026","SHR-HS-SCI-20261205-FOR-027","SHR-HS-SCI-20261205-FOR-028"]],
  "SHR-JHS-U-SCI-033":["理科",["物理","仕事・エネルギー"],["物理","仕事・エネルギー"],["SC-SCI-GAP32-000013","SC-SCI-PHY-000286","SC-SCI-PHY-000287","SC-SCI-PHY-000288","SC-SCI-PHY-000289"]],
  "SHR-JHS-U-SCI-035":["理科",["化学・化学変化とイオン","酸・アルカリと中和"],["化学","イオン・中和"],["SHR-JHS-Q-SCI-20261224-000119","SHR-JHS-Q-SCI-20261224-000120","SHR-JHS-Q-SCI-20261224-000121","SHR-JHS-Q-SCI-20261224-000122","SHR-JHS-Q-SCI-20261224-000123"]],
  "SHR-JHS-U-SCI-036":["理科",["化学","電池"],["化学","電池"],["SC-SCI-CHE-000218","SHR-JHS-Q-SCI-20261218-000031"]],
  "SHR-JHS-U-SCI-037":["理科",["生物・生命の連続性","細胞分裂・成長と生殖"],["生物・生命の連続性","細胞分裂・成長と生殖"],["SC-SCI-ADD-000011","SC-SCI-BIO-000148","SC-SCI-GAP36-000076","SC-SCI-GAP36-000077","SC-SCI-GAP36-000078","SC-SCI-GAP36-000079","SC-SCI-GAP36-000092","SHR-HS-SCI-20261205-ECO-017","SHR-HS-SCI-20261205-GEN-001","SHR-HS-SCI-20261205-GEN-002","SHR-HS-SCI-20261205-GEN-003","SHR-HS-SCI-20261205-GEN-004","SHR-HS-SCI-20261205-GEN-005","SHR-HS-SCI-20261205-GEN-006","SHR-HS-SCI-20261205-GEN-013","SHR-HS-SCI-20261205-GEN-014","SHR-HS-SCI-20261205-GEN-015","SHR-HS-SCI-20261205-GEN-016","SHR-HS-SCI-20261205-GEN-017","SHR-HS-SCI-20261205-GEN-018","SHR-HS-SCI-20261205-GEN-019","SHR-HS-SCI-20261205-GEN-020","SHR-HS-SCI-20261205-GEN-021","SHR-HS-SCI-20261205-GEN-022"]],
  "SHR-JHS-U-SCI-038":["理科",["生物・生命の連続性","遺伝"],["生物・生命の連続性","遺伝"],["SC-SCI-ADD-000012","SC-SCI-ADD-000066","SC-SCI-BIO-000057","SC-SCI-BIO-000058","SC-SCI-BIO-000108","SC-SCI-BIO-000147","SC-SCI-BIO-000186","SC-SCI-BIO-000187","SC-SCI-BIO-000227","SC-SCI-BIO-000270","SC-SCI-BIO-000382","SC-SCI-EXAM-000011","SC-SCI-GAP33-000028","SHR-HS-SCI-20261205-GEN-007","SHR-HS-SCI-20261205-GEN-008","SHR-HS-SCI-20261205-GEN-009","SHR-HS-SCI-20261205-GEN-010","SHR-HS-SCI-20261205-GEN-011","SHR-HS-SCI-20261205-GEN-023","SHR-HS-SCI-20261205-GEN-024"]],
  "SHR-JHS-U-SCI-041":["理科",["地学・地球と宇宙","天体の日周・年周運動"],["地学・地球と宇宙","天体の日周・年周運動"],["SC-SCI-ADD-000054","SC-SCI-ADD-000065","SC-SCI-EAR-000008","SC-SCI-EAR-000009","SC-SCI-EAR-000119","SC-SCI-EAR-000120","SC-SCI-EAR-000199","SC-SCI-EAR-000200","SC-SCI-EAR-000239","SC-SCI-GAP32-000076","SC-SCI-GAP32-000077","SC-SCI-GAP35-000040","SC-SCI-GAP36-000097","SC-SCI-GAP36-000098","SC-SCI-GAP36-000099","SC-SCI-GAP36-000100","SC-SCI-GAP36-000101","SC-SCI-GAP36-000102","SC-SCI-LAG-000043","SHR-HS-SCI-20261205-AST-006","SHR-HS-SCI-20261205-AST-007","SHR-HS-SCI-20261205-AST-008","SHR-HS-SCI-20261205-AST-009","SHR-HS-SCI-20261205-AST-010"]],
  "SHR-JHS-U-SCI-042":["理科",["地学・地球と宇宙","太陽系と宇宙"],["地学・地球と宇宙","太陽系と宇宙"],["SC-SCI-EAR-000159","SC-SCI-GAP36-000094","SC-SCI-GAP36-000095","SC-SCI-GAP36-000096","SC-SCI-LAG-000042","SHR-DRAFT-20261123-030","SHR-HS-SCI-20261205-AST-011","SHR-HS-SCI-20261205-AST-012","SHR-HS-SCI-20261205-AST-013","SHR-HS-SCI-20261205-AST-014","SHR-HS-SCI-20261205-AST-017","SHR-HS-SCI-20261206-AST-001","SHR-HS-SCI-20261206-GAP-AST-02"]],
  "SHR-JHS-U-SCI-043":["理科",["地学・地球と宇宙","月と金星の見え方"],["地学・地球と宇宙","月と金星の見え方"],["SC-SCI-ADD-000055","SC-SCI-EAR-000060","SC-SCI-EAR-000086","SC-SCI-EAR-000238","SC-SCI-GAP36-000103","SC-SCI-GAP36-000104","SC-SCI-GAP36-000105","SC-SCI-GAP36-000106","SHR-DRAFT-20261123-028","SHR-DRAFT-20261123-029","SHR-HS-SCI-20261205-AST-001","SHR-HS-SCI-20261205-AST-002","SHR-HS-SCI-20261205-AST-003","SHR-HS-SCI-20261205-AST-004","SHR-HS-SCI-20261205-AST-005","SHR-HS-SCI-20261205-AST-015","SHR-HS-SCI-20261205-AST-016","SHR-HS-SCI-20261205-AST-018","SHR-HS-SCI-20261206-AST-002","SHR-HS-SCI-20261206-AST-003"]],
  "SHR-JHS-U-SCI-044":["理科",["分野横断・科学技術と人間／自然と人間","自然環境・資源と科学技術"],["分野横断・科学技術と人間／自然と人間","自然環境・資源と科学技術"],["SHR-HS-SCI-20261205-ECO-028","SHR-HS-SCI-20261205-ECO-029","SHR-HS-SCI-20261205-ECO-030","SHR-HS-SCI-20261205-GEN-012"]],
  "SHR-JHS-U-SOC-001":["社会",["地理","世界と日本の姿","世界の姿"],["地理","世界と日本の姿","世界の姿"],["SHR-HS-GEO-20261205-MAP-009","SHR-HS-GEO-20261205-MAP-010"]],
  "SHR-JHS-U-SOC-002":["社会",["地理","世界と日本の姿","緯度・経度と時差"],["地理","世界と日本の姿","緯度・経度と時差"],["SC-SOC-GEO-000015","SC-SOC-GEO-000016","SC-SOC-GEO-000019","SC-SOC-GEO-000038","SC-SOC-GEO-000039","SC-SOC-GEO-000299","SC-SOC-GEO-GAP13-000001","SC-SOC-GEO-GAP13-000002","SC-SOC-GEO-GAP13-000003","SC-SOC-GEO-GAP13-000004"]],
  "SHR-JHS-U-SOC-003":["社会",["地理","世界と日本の姿","日本の位置と領域"],["地理","世界と日本の姿","日本の位置と領域"],["SC-SOC-GEO-GAP18-000033","SC-SOC-GEO-GAP18-000034","SC-SOC-GEO-GAP18-000036","SC-SOC-GEO-GAP18-000037"]],
  "SHR-JHS-U-SOC-004":["社会",["地理","世界の様々な地域","世界の生活・気候・宗教"],["地理","世界の気候と生活","世界の気候"],["SC-SOC-GEO-000064","SC-SOC-GEO-GAP14-000050"]],
  "SHR-JHS-U-SOC-011":["社会",["地理","日本の地域的特色","地形・気候・自然災害"],["地理","日本の地域的特色","自然災害・防災"],["SC-SOC-CIV-GAP15-000054","SC-SOC-CIV-GAP15-000055","SC-SOC-CIV-GAP15-000056"]],
  "SHR-JHS-U-SOC-012":["社会",["地理","日本の地域的特色","人口・都市"],["地理","日本の地域的特色","人口・都市"],["SC-SOC-GEO-000244","SC-SOC-GEO-000252","SC-SOC-GEO-000297","SC-SOC-GEO-GAP14-000048","SHR-HS-GEO-20261209-POP-011"]],
  "SHR-JHS-U-SOC-013":["社会",["地理","日本の地域的特色","資源・エネルギーと産業"],["地理","日本の地域的特色","産業"],["SC-SOC-CIV-GAP17-000014","SHR-JHS-Q-SOC-20261224-000026","SHR-JHS-Q-SOC-20261224-000027"]],
  "SHR-JHS-U-SOC-014":["社会",["地理","日本の地域的特色","交通・通信と地域の結び付き"],["地理","日本の地域的特色","交通・通信と地域の結び付き"],["SC-SOC-GEO-GAP14-000060","SHR-HS-GEO-20261206-IND-007","SHR-HS-GEO-20261209-TRD-004","SHR-HS-GEO-20261209-TRD-005","SHR-HS-GEO-20261209-TRD-006","SHR-HS-GEO-20261209-TRD-007","SHR-HS-GEO-20261209-TRD-008","SHR-HS-GEO-20261209-TRD-009","SHR-HS-GEO-20261209-TRD-010"]],
  "SHR-JHS-U-SOC-015":["社会",["地理","日本の諸地域","九州地方"],["地理","日本の諸地域","九州地方"],["SC-SOC-GEO-GAP13-000016"]],
  "SHR-JHS-U-SOC-016":["社会",["地理","日本の諸地域","中国・四国地方"],["地理","日本の諸地域","中国・四国地方"],["SC-SOC-GEO-GAP13-000014"]],
  "SHR-JHS-U-SOC-017":["社会",["地理","日本の諸地域","近畿地方"],["地理","日本の諸地域","近畿地方"],["SC-SOC-GEO-GAP18-000029"]],
  "SHR-JHS-U-SOC-018":["社会",["地理","日本の諸地域","中部地方"],["地理","日本の諸地域","中部地方"],["SC-SOC-GEO-000247"]],
  "SHR-JHS-U-SOC-019":["社会",["地理","日本の諸地域","関東地方"],["地理","日本の諸地域","関東地方"],["SC-SOC-GEO-GAP18-000030"]],
  "SHR-JHS-U-SOC-022":["社会",["地理","地域調査","地形図と地域調査の手法"],["地理","地域調査","地形図と地域調査の手法"],["SC-SOC-GEO-GAP14-000015","SC-SOC-GEO-GAP14-000016","SC-SOC-GEO-GAP14-000017","SC-SOC-GEO-GAP14-000018","SC-SOC-GEO-GAP14-000019","SC-SOC-GEO-GAP14-000020","SC-SOC-GEO-GAP14-000021","SC-SOC-GEO-GAP14-000022","SC-SOC-GEO-GAP14-000023","SC-SOC-GEO-GAP14-000024","SC-SOC-GEO-GAP14-000026","SC-SOC-GEO-GAP14-000027","SC-SOC-GEO-GAP14-000028","SC-SOC-GEO-GAP14-000056","SC-SOC-GEO-GAP14-000059","SC-SOC-GEO-GAP6-000006","SHR-HS-GEO-20261205-MAP-001","SHR-HS-GEO-20261205-MAP-003","SHR-HS-GEO-20261205-MAP-005","SHR-HS-GEO-20261205-MAP-006"]],
  "SHR-JHS-U-SOC-023":["社会",["地理","地域調査","地域の課題と調査・構想"],["地理","地域調査","地域の課題と調査・構想"],["SHR-HS-GEO-20261214-REG-003","SHR-HS-GEO-20261214-REG-006","SHR-HS-GEO-20261214-REG-007","SHR-HS-GEO-20261214-REG-008","SHR-HS-GEO-20261214-REG-009","SHR-HS-GEO-20261214-REG-010","SHR-HS-GEO-20261214-REG-011","SHR-HS-GEO-20261214-REG-012","SHR-HS-GEO-20261214-REG-013","SHR-HS-GEO-20261214-REG-014","SHR-HS-GEO-20261214-REG-016","SHR-HS-GEO-20261214-REG-017","SHR-HS-GEO-20261214-REG-018","SHR-HS-GEO-20261214-REG-019","SHR-HS-GEO-20261214-REG-020","SHR-HS-GEO-20261214-REG-021","SHR-HS-GEO-20261214-REG-022","SHR-HS-GEO-20261214-REG-023","SHR-HS-GEO-20261214-REG-027","SHR-HS-GEO-20261214-REG-029"]],
  "SHR-JHS-U-SOC-024":["社会",["歴史","歴史の学び方","年代と史料の活用"],["歴史","歴史の学び方","年代と史料の活用"],["SC-SOC-HIS-000274","SC-SOC-HIS-000394","SC-SOC-HIS-DEEP-000024","SC-SOC-HIS-LEVEL-000014","SHR-HS-HIS-20261209-ANCSUM-001","SHR-HS-HIS-20261209-ANCSUM-003","SHR-HS-HIS-20261209-ANCSUM-005","SHR-HS-HIS-20261209-ANCSUM-007","SHR-HS-HIS-20261209-ANCSUM-008","SHR-HS-HIS-20261209-ANCSUM-009","SHR-HS-HIS-20261209-ANCSUM-014","SHR-HS-HIS-20261209-ANCSUM-020","SHR-HS-HIS-20261209-ANCSUM-023","SHR-HS-HIS-20261209-ANCSUM-024","SHR-HS-HIS-20261209-ANCSUM-029"]],
  "SHR-JHS-U-SOC-028":["社会",["歴史","原始・古代","縄文時代"],["歴史","原始・古代","縄文時代"],["SHR-HS-HIS-20261209-ANCSUM-006"]],
  "SHR-JHS-U-SOC-029":["社会",["歴史","原始・古代","弥生時代"],["歴史","原始・古代","弥生時代"],["SHR-HS-HIS-20261209-ANCSUM-002","SHR-HS-HIS-20261209-ANCSUM-004","SHR-HS-HIS-20261209-ANCSUM-025","SHR-HS-HIS-20261209-ANCSUM-026"]],
  "SHR-JHS-U-SOC-031":["社会",["歴史","原始・古代","飛鳥時代"],["歴史","原始・古代","飛鳥時代"],["SC-SOC-HIS-000130","SC-SOC-HIS-000131"]],
  "SHR-JHS-U-SOC-032":["社会",["歴史","原始・古代","律令国家の成立と大陸交流"],["歴史","原始・古代","律令国家の成立と大陸交流"],["SC-SOC-HIS-000134","SC-SOC-HIS-GAP10-000002","SHR-HS-HIS-20261128-NAR-004","SHR-HS-HIS-20261209-ANCSUM-012","SHR-HS-HIS-20261209-ANCSUM-019","SHR-HS-HIS-20261209-ANCSUM-027"]],
  "SHR-JHS-U-SOC-033":["社会",["歴史","原始・古代","奈良時代"],["歴史","原始・古代","奈良時代"],["SC-SOC-HIS-EXT-000014","SHR-HS-HIS-20261128-ASKNAR-009","SHR-HS-HIS-20261128-ASKNAR-016","SHR-HS-HIS-20261209-ANCSUM-010","SHR-HS-HIS-20261209-ANCSUM-013","SHR-HS-HIS-20261209-ANCSUM-015","SHR-HS-HIS-20261209-ANCSUM-021","SHR-HS-HIS-20261209-ANCSUM-028","SHR-HS-HIS-20261209-ASKNAR-003"]],
  "SHR-JHS-U-SOC-034":["社会",["歴史","原始・古代","平安時代"],["歴史","原始・古代","平安時代"],["SHR-HS-HIS-20261209-ANCSUM-011","SHR-HS-HIS-20261209-ANCSUM-018"]],
  "SHR-JHS-U-SOC-035":["社会",["歴史","中世","鎌倉時代"],["歴史","中世","鎌倉時代"],["SHR-HS-HIS-20261209-ANCSUM-016","SHR-HS-HIS-20261209-ANCSUM-022"]],
  "SHR-JHS-U-SOC-036":["社会",["歴史","中世","室町時代"],["歴史","中世","室町時代"],["SC-SOC-HIS-000095","SC-SOC-HIS-000185","SC-SOC-HIS-000186"]],
  "SHR-JHS-U-SOC-040":["社会",["歴史","近世","江戸幕府の成立と対外関係"],["歴史","近世","江戸幕府の成立と対外関係"],["SC-SOC-HIS-000006","SC-SOC-HIS-000007","SC-SOC-HIS-000031","SC-SOC-HIS-000102","SC-SOC-HIS-000103","SC-SOC-HIS-000104","SC-SOC-HIS-000105","SC-SOC-HIS-000106","SC-SOC-HIS-000107","SC-SOC-HIS-000152","SC-SOC-HIS-000153","SC-SOC-HIS-000154","SC-SOC-HIS-000189","SC-SOC-HIS-000190","SC-SOC-HIS-000231","SC-SOC-HIS-LEVEL-000029"]],
  "SHR-JHS-U-SOC-041":["社会",["歴史","近世","江戸の産業・社会・文化"],["歴史","近世","江戸の産業・社会・文化"],["SC-SOC-HIS-000112","SC-SOC-HIS-000113","SC-SOC-HIS-000155","SC-SOC-HIS-000156","SC-SOC-HIS-000157","SC-SOC-HIS-000158","SC-SOC-HIS-000192","SC-SOC-HIS-000218","SC-SOC-HIS-000234","SC-SOC-HIS-000283","SC-SOC-HIS-000284","SC-SOC-HIS-000321","SC-SOC-HIS-000322","SC-SOC-HIS-000368","SC-SOC-HIS-000375","SC-SOC-HIS-000378","SC-SOC-HIS-DEEP-000012"]],
  "SHR-JHS-U-SOC-042":["社会",["歴史","近世","江戸幕府の改革と社会の変化"],["歴史","近世","江戸幕府の改革と社会の変化"],["SC-SOC-HIS-000032","SC-SOC-HIS-000108","SC-SOC-HIS-000109","SC-SOC-HIS-000110","SC-SOC-HIS-000111","SC-SOC-HIS-000217","SC-SOC-HIS-000232","SC-SOC-HIS-000233","SC-SOC-HIS-000279","SC-SOC-HIS-000319","SC-SOC-HIS-000320","SC-SOC-HIS-000372","SC-SOC-HIS-000374"]],
  "SHR-JHS-U-SOC-048":["社会",["歴史","近代","日清・日露戦争と帝国主義"],["歴史","近代","日清・日露戦争と帝国主義"],["SC-SOC-HIS-000035","SC-SOC-HIS-000122","SC-SOC-HIS-000123","SC-SOC-HIS-000237","SC-SOC-HIS-DEEP-000020","SC-SOC-HIS-EXT-000045","SC-SOC-HIS-EXT-000046","SC-SOC-HIS-EXT-000047","SC-SOC-HIS-EXT-000048","SHR-HS-HIS-20261129-MEI-022"]],
  "SHR-JHS-U-SOC-049":["社会",["歴史","二つの世界大戦","第一次世界大戦と国際秩序"],["歴史","二つの世界大戦","第一次世界大戦と国際秩序"],["SC-SOC-HIS-000036","SC-SOC-HIS-000124","SC-SOC-HIS-000238","SC-SOC-HIS-EXT-000050","SC-SOC-HIS-EXT-000051","SHR-HS-HIS-20261129-TAI-002","SHR-HS-HIS-20261129-TAI-006","SHR-HS-HIS-20261129-TAI-007","SHR-HS-HIS-20261129-TAI-008","SHR-HS-HIS-20261129-TAI-016","SHR-HS-HIS-20261129-TAI-020","SHR-HS-SOC-20261209-ALIGN-016","SHR-HS-SOC-20261209-ALIGN-017"]],
  "SHR-JHS-U-SOC-050":["社会",["歴史","近代","大正デモクラシーと社会"],["歴史","二つの世界大戦","大正時代"],["SHR-JHS-Q-SOC-20261223-000181","SHR-JHS-Q-SOC-20261223-000182","SHR-JHS-Q-SOC-20261223-000183"]],
  "SHR-JHS-U-SOC-053":["社会",["歴史","戦後・現代","戦後の日本"],["歴史","戦後・現代","戦後の日本"],["SC-SOC-HIS-EXT-000075"]],
  "SHR-JHS-U-SOC-054":["社会",["歴史","現代","冷戦・高度経済成長と世界"],["歴史","戦後・現代","戦後世界と日本"],["SHR-HS-HIS-20261205-POST-013","SHR-HS-HIS-20261205-POST-014","SHR-HS-HIS-20261205-POST-015"]],
  "SHR-JHS-U-SOC-055":["社会",["歴史","戦後・現代","冷戦終結後の日本と世界"],["歴史","戦後・現代","冷戦終結後の日本と世界"],["SC-SOC-HIS-EXT-000066","SC-SOC-HIS-EXT-000067","SC-SOC-HIS-EXT-000068","SHR-HS-HIS-20261205-WORLD-011","SHR-HS-HIS-20261205-WORLD-012","SHR-HS-HIS-20261205-WORLD-013","SHR-HS-HIS-20261205-WORLD-017"]],
  "SHR-JHS-U-SOC-058":["社会",["公民","日本国憲法と人権","憲法の基本原則"],["公民","日本国憲法と人権","憲法の基本原則"],["SC-SOC-HIS-000202"]],
  "SHR-JHS-U-SOC-061":["社会",["公民","民主政治","国会"],["公民","民主政治","国会"],["SC-SOC-CIV-000013","SHR-HS-CIV-20261209-SEP-006","SHR-HS-CIV-20261209-SEP-008","SHR-HS-CIV-20261209-SEP-009","SHR-HS-CIV-20261209-SEP-011"]],
  "SHR-JHS-U-SOC-062":["社会",["公民","民主政治","内閣"],["公民","民主政治","内閣"],["SC-SOC-CIV-GAP13-000004","SC-SOC-CIV-GAP17-000002","SHR-HS-CIV-20261209-SEP-007","SHR-HS-CIV-20261209-SEP-012","SHR-HS-CIV-20261209-SEP-013","SHR-HS-CIV-20261209-SEP-014"]],
  "SHR-JHS-U-SOC-065":["社会",["公民","経済と生活","消費生活と契約"],["公民","経済と生活","消費生活と契約"],["SC-SOC-CIV-000319","SC-SOC-CIV-000338","SC-SOC-CIV-GAP17-000008","SHR-HS-CIV-20261205-MKT-012","SHR-HS-CIV-20261205-MKT-013","SHR-HS-CIV-20261205-MKT-014","SHR-HS-CIV-20261205-MKT-015","SHR-HS-CIV-20261205-MKT-017","SHR-HS-CIV-20261209-FIN-004","SHR-HS-CIV-20261214-FRM-027"]],
  "SHR-JHS-U-SOC-066":["社会",["公民","経済と生活","企業・市場と価格"],["公民","経済と生活","企業・市場と価格"],["SC-SOC-CIV-000046","SC-SOC-CIV-000051","SC-SOC-CIV-000052","SC-SOC-CIV-000062","SC-SOC-CIV-000063","SC-SOC-CIV-000212","SC-SOC-CIV-000313","SC-SOC-CIV-000336","SC-SOC-CIV-GAP13-000013","SC-SOC-CIV-GAP15-000031","SC-SOC-CIV-GAP15-000035","SC-SOC-CIV-GAP17-000006","SC-SOC-CIV-GAP18-000006","SC-SOC-CIV-GAP18-000007","SC-SOC-CIV-GAP7-000003","SHR-HS-CIV-20261205-MKT-001","SHR-HS-CIV-20261205-MKT-003","SHR-HS-CIV-20261205-MKT-004","SHR-HS-CIV-20261205-MKT-005","SHR-HS-CIV-20261205-MKT-006","SHR-HS-CIV-20261205-MKT-008","SHR-HS-CIV-20261205-MKT-009","SHR-HS-CIV-20261205-MKT-010","SHR-HS-CIV-20261205-MKT-011","SHR-HS-SOC-20261209-ALIGN-001"]],
  "SHR-JHS-U-SOC-068":["社会",["公民","経済と生活","労働と雇用"],["公民","経済と生活","労働と雇用"],["SC-SOC-CIV-000056","SC-SOC-CIV-GAP13-000014","SC-SOC-CIV-GAP13-000015","SC-SOC-CIV-GAP15-000036","SC-SOC-GAP49-000023","SHR-HS-CIV-20261205-MKT-007","SHR-HS-CIV-20261206-WEL-001","SHR-HS-CIV-20261206-WEL-002","SHR-HS-CIV-20261206-WEL-003","SHR-HS-CIV-20261206-WEL-004","SHR-HS-CIV-20261206-WEL-005","SHR-HS-CIV-20261206-WEL-006","SHR-HS-CIV-20261206-WEL-007","SHR-HS-CIV-20261206-WEL-008","SHR-HS-CIV-20261206-WEL-009","SHR-HS-CIV-20261206-WEL-010","SHR-HS-CIV-20261214-CUL-002","SHR-HS-CIV-20261214-CUL-003","SHR-HS-CIV-20261214-CUL-007"]],
  "SHR-JHS-U-SOC-070":["社会",["公民","経済と生活","社会保障と政府の役割"],["公民","経済と生活","社会保障と政府の役割"],["SC-SOC-CIV-000261","SC-SOC-CIV-000267","SC-SOC-CIV-000307","SC-SOC-CIV-000322","SC-SOC-CIV-GAP13-000016","SC-SOC-CIV-GAP15-000039","SC-SOC-CIV-GAP15-000040","SC-SOC-GAP49-000021","SC-SOC-GAP49-000022","SHR-HS-CIV-20261206-WEL-011","SHR-HS-CIV-20261206-WEL-012","SHR-HS-CIV-20261206-WEL-013","SHR-HS-CIV-20261206-WEL-014","SHR-HS-CIV-20261206-WEL-015","SHR-HS-CIV-20261206-WEL-016","SHR-HS-CIV-20261206-WEL-017","SHR-HS-CIV-20261208-WEL-001"]],
  "SHR-JHS-U-SOC-071":["社会",["公民","経済","国際経済と貿易"],["公民","経済と生活","国際経済と貿易"],["SC-SOC-CIV-000257","SC-SOC-CIV-GAP13-000012","SC-SOC-CIV-GAP15-000034"]],
  "SHR-JHS-U-SOC-072":["社会",["公民","国際社会","国家と国際社会のしくみ"],["公民","国際社会","国家と国際社会のしくみ"],["SC-SOC-CIV-000061","SHR-HS-CIV-20261206-INT-001","SHR-HS-CIV-20261206-INT-002","SHR-HS-CIV-20261206-INT-003","SHR-HS-CIV-20261206-INT-004","SHR-HS-CIV-20261206-INT-005","SHR-HS-CIV-20261206-INT-006","SHR-HS-CIV-20261206-INT-007","SHR-HS-CIV-20261206-INT-008","SHR-HS-CIV-20261206-INT-010","SHR-HS-CIV-20261206-INT-011","SHR-HS-CIV-20261206-INT-012","SHR-HS-CIV-20261206-INT-013","SHR-HS-CIV-20261206-INT-014","SHR-HS-CIV-20261206-INT-029","SHR-HS-CIV-20261206-INT-030","SHR-HS-SOC-20261209-ALIGN-006"]],
  "SHR-JHS-U-SOC-074":["社会",["公民","国際社会","国際平和と安全保障"],["公民","国際社会","国際平和と安全保障"],["SC-SOC-CIV-GAP15-000045","SC-SOC-CIV-GAP17-000012","SHR-HS-CIV-20261206-COO-007","SHR-HS-CIV-20261206-COO-018","SHR-HS-CIV-20261206-COO-019","SHR-HS-CIV-20261206-COO-020","SHR-HS-CIV-20261206-COO-021","SHR-HS-CIV-20261206-INT-023","SHR-HS-CIV-20261206-INT-028","SHR-HS-CIV-20261206-UNO-009","SHR-HS-CIV-20261206-UNO-010","SHR-HS-CIV-20261206-UNO-011","SHR-HS-CIV-20261206-UNO-014","SHR-HS-SOC-20261209-ALIGN-002","SHR-HS-SOC-20261209-ALIGN-019"]],
  "SHR-JHS-U-ENG-002":["英語",["英熟語","基本熟語・表現"],["英熟語","基本熟語・表現"],["SHR-JHS-Q-ENG-20261224-000066"]],
  "SHR-JHS-U-ENG-005":["英語",["文法","一般動詞"],["文法","一般動詞"],["SC-ENG-ADD-000049","SHR-JHS-Q-ENG-20261224-000067","SHR-JHS-Q-ENG-20261224-000068","SHR-JHS-Q-ENG-20261224-000069","SHR-JHS-Q-ENG-20261224-000070"]],
  "SHR-JHS-U-ENG-006":["英語",["文法","名詞"],["文法","名詞"],["SHR-JHS-Q-ENG-20261224-000164","SHR-JHS-Q-ENG-20261224-000165","SHR-JHS-Q-ENG-20261224-000166","SHR-JHS-Q-ENG-20261224-000167","SHR-JHS-Q-ENG-20261224-000168"]],
  "SHR-JHS-U-ENG-008":["英語",["文法","疑問詞"],["文法","疑問詞"],["SC-ENG-ADD-000052","SHR-JHS-Q-ENG-20261224-000071","SHR-JHS-Q-ENG-20261224-000072","SHR-JHS-Q-ENG-20261224-000073","SHR-JHS-Q-ENG-20261224-000074"]],
  "SHR-JHS-U-ENG-009":["英語",["文法","命令文"],["文法","命令文"],["SHR-JHS-Q-ENG-20261223-000030","SHR-JHS-Q-ENG-20261223-000031","SHR-JHS-Q-ENG-20261223-000032","SHR-JHS-Q-ENG-20261223-000033","SHR-JHS-Q-ENG-20261223-000034"]],
  "SHR-JHS-U-ENG-010":["英語",["文法","there is"],["文法","there is"],["SC-ENG-MIX-20261205-008","SHR-JHS-Q-ENG-20261224-000075","SHR-JHS-Q-ENG-20261224-000076","SHR-JHS-Q-ENG-20261224-000077","SHR-JHS-Q-ENG-20261224-000078"]],
  "SHR-JHS-U-ENG-012":["英語",["文法","前置詞"],["文法","前置詞"],["SHR-JHS-Q-ENG-20261224-000104","SHR-JHS-Q-ENG-20261224-000105","SHR-JHS-Q-ENG-20261224-000106","SHR-JHS-Q-ENG-20261224-000107","SHR-JHS-Q-ENG-20261224-000108"]],
  "SHR-JHS-U-ENG-013":["英語",["文法","接続詞"],["文法","接続詞"],["SC-ENG-ADD-000058","SC-ENG-GAP22-000010","SC-ENG-MIX-20261205-002","SC-ENG-MIX-20261205-006","SC-ENG-PRI63-000007","SC-ENG-PRI70-000007","SC-ENG-PRI78-000007","SC-ENG-WRI-000021"]],
  "SHR-JHS-U-ENG-015":["英語",["文法","現在進行形"],["文法","現在進行形"],["SC-ENG-GAP22-000003","SHR-JHS-Q-ENG-20261223-000098","SHR-JHS-Q-ENG-20261223-000099","SHR-JHS-Q-ENG-20261223-000100","SHR-JHS-Q-ENG-20261223-000101"]],
  "SHR-JHS-U-ENG-016":["英語",["文法","過去形"],["文法","過去形"],["SC-ENG-ADD-000050","SC-ENG-GAP11-000004","SC-ENG-MIX-20261205-009","SC-ENG-PRI78-000008","SHR-ENG-IRR-20261205-002"]],
  "SHR-JHS-U-ENG-017":["英語",["文法","未来表現"],["文法","未来表現"],["SC-ENG-WRI-000026","SHR-JHS-Q-ENG-20261223-000102","SHR-JHS-Q-ENG-20261223-000103","SHR-JHS-Q-ENG-20261223-000104","SHR-JHS-Q-ENG-20261223-000105"]],
  "SHR-JHS-U-ENG-018":["英語",["文法","助動詞"],["文法","助動詞"],["SC-ENG-GAP22-000020","SC-ENG-LAG-000033","SC-ENG-WRI-000025"]],
  "SHR-JHS-U-ENG-019":["英語",["文法","現在完了"],["文法","現在完了"],["SC-ENG-ADD-000048","SC-ENG-ADD-000054","SC-ENG-GAP22-000004","SC-ENG-GAP22-000011","SC-ENG-GAP22-000019","SC-ENG-LAG-000026","SC-ENG-LAG-000036","SC-ENG-MIX-20261205-001","SC-ENG-PRI61-000009","SC-ENG-PRI65-000007","SC-ENG-PRI66-000005","SC-ENG-PRI68-000006","SC-ENG-PRI71-000008","SC-ENG-PRI72-000005","SC-ENG-WRI-000015","SC-ENG-WRI-000016","SHR-JHS-Q-ENG-20261223-000114","SHR-JHS-Q-ENG-20261223-000115","SHR-JHS-Q-ENG-20261223-000116","SHR-JHS-Q-ENG-20261223-000117"]],
  "SHR-JHS-U-ENG-020":["英語",["文法","現在完了進行形"],["文法","現在完了進行形"],["SHR-JHS-Q-ENG-20261223-000106","SHR-JHS-Q-ENG-20261223-000107","SHR-JHS-Q-ENG-20261223-000108","SHR-JHS-Q-ENG-20261223-000109","SHR-JHS-Q-ENG-20261224-000079"]],
  "SHR-JHS-U-ENG-021":["英語",["文法","不定詞"],["文法","不定詞"],["SC-ENG-GAP22-000006","SC-ENG-GAP22-000018","SC-ENG-LAG-000034","SHR-JHS-Q-ENG-20261223-000118","SHR-JHS-Q-ENG-20261223-000119","SHR-JHS-Q-ENG-20261223-000120","SHR-JHS-Q-ENG-20261223-000121"]],
  "SHR-JHS-U-ENG-022":["英語",["文法","動名詞"],["文法","動名詞"],["SC-ENG-ADD-000051","SC-ENG-GAP22-000016","SHR-JHS-Q-ENG-20261223-000092","SHR-JHS-Q-ENG-20261223-000093","SHR-JHS-Q-ENG-20261223-000094"]],
  "SHR-JHS-U-ENG-023":["英語",["文法","比較"],["文法","比較"],["SC-ENG-ADD-000036","SC-ENG-GAP22-000012","SC-ENG-GAP25-000006","SC-ENG-GAP9-000008","SC-ENG-LAG-000035","SC-ENG-MIX-20261205-012","SC-ENG-PRI62-000008","SC-ENG-PRI65-000006","SC-ENG-PRI71-000009","SC-ENG-PRI77-000020","SC-ENG-WRI-000017","SC-ENG-WRI-000029","SHR-ENG-CMP-20261210-001","SHR-ENG-CMP-20261210-002","SHR-ENG-CMP-20261210-003","SHR-ENG-CMP-20261210-004","SHR-ENG-CMP-20261210-008","SHR-ENG-CMP-20261210-010","SHR-ENG-CMP-20261210-011","SHR-ENG-CMP-20261210-012","SHR-ENG-CMP-20261210-014","SHR-ENG-CMP-20261210-017","SHR-ENG-CMP-20261210-018","SHR-ENG-CMP-20261210-020","SHR-ENG-CMP-20261210-023","SHR-ENG-CMP-20261210-025","SHR-ENG-CMP-20261210-026","SHR-ENG-CMP-20261210-028","SHR-ENG-CMP-20261210-029","SHR-JHS-Q-ENG-20261223-000086"]],
  "SHR-JHS-U-ENG-024":["英語",["文法","受動態"],["文法","受動態"],["SC-ENG-ADD-000055","SC-ENG-GAP22-000005","SC-ENG-PRI61-000010","SC-ENG-PRI62-000007","SC-ENG-PRI68-000005","SC-ENG-PRI74-000007","SC-ENG-PRI78-000009","SC-ENG-WRI-000018","SHR-JHS-Q-ENG-20261223-000088","SHR-JHS-Q-ENG-20261223-000089"]],
  "SHR-JHS-U-ENG-025":["英語",["文法","分詞"],["文法","分詞"],["SHR-JHS-Q-ENG-20261224-000109","SHR-JHS-Q-ENG-20261224-000110","SHR-JHS-Q-ENG-20261224-000111","SHR-JHS-Q-ENG-20261224-000112","SHR-JHS-Q-ENG-20261224-000113"]],
  "SHR-JHS-U-ENG-026":["英語",["文法","関係代名詞"],["文法","関係代名詞"],["SC-ENG-ADD-000056","SC-ENG-GAP22-000008","SC-ENG-LAG-000037","SC-ENG-PRI64-000005","SC-ENG-PRI69-000003","SC-ENG-PRI70-000008","SC-ENG-PRI75-000004","SC-ENG-PRI76-000004","SC-ENG-PRI77-000019","SC-ENG-WRI-000019","SC-ENG-WRI-000030","SHR-JHS-Q-ENG-20261223-000122","SHR-JHS-Q-ENG-20261223-000123","SHR-JHS-Q-ENG-20261223-000124","SHR-JHS-Q-ENG-20261223-000125"]],
  "SHR-JHS-U-ENG-027":["英語",["文法","間接疑問"],["文法","間接疑問"],["SC-ENG-ADD-000057","SC-ENG-GAP22-000009","SC-ENG-PRI60-000003","SC-ENG-WRI-000020"]],
  "SHR-JHS-U-ENG-028":["英語",["文の発展","疑問詞＋不定詞"],["文法","疑問詞＋不定詞"],["SC-ENG-INF-20261205-015","SC-ENG-INF-20261205-016","SC-ENG-MIX-20261205-004","SC-ENG-PRI56-000007","SHR-ENG-INF3-20261212-001","SHR-ENG-INF3-20261212-002","SHR-ENG-INF3-20261212-003"]],
  "SHR-JHS-U-ENG-029":["英語",["文法","仮定法"],["文法","仮定法"],["SC-ENG-MIX-20261205-010","SC-ENG-PRI74-000005","SHR-JHS-Q-ENG-20261223-000095","SHR-JHS-Q-ENG-20261223-000096","SHR-JHS-Q-ENG-20261223-000097"]],
  "SHR-JHS-U-ENG-030":["英語",["文の発展","原形不定詞を含む文"],["文法","原形不定詞を含む文"],["SC-ENG-PRI77-000018"]],
  "SHR-JHS-U-ENG-031":["英語",["文の発展","It is ... for ... to ... の文"],["文法","It is ... for ... to ... の文"],["SC-ENG-GRA-000063","SC-ENG-INF-20261205-017","SC-ENG-PRI60-000005","SC-ENG-PRI61-000011","SHR-ENG-INF-20261212-008","SHR-ENG-INF3-20261212-007","SHR-ENG-INF3-20261212-008"]],
  "SHR-JHS-U-ENG-032":["英語",["長文読解","内容一致"],["長文読解","内容一致"],["SC-ENG-ADD-000040","SC-ENG-ADD-000042","SC-ENG-ADD-000043","SC-ENG-ADD-000046","SC-ENG-LAG-000042","SC-ENG-PRI61-000003","SC-ENG-PRI67-000003","SC-ENG-PRI77-000013","SC-ENG-PRI77-000014","SHR-ENG-CMP-20261210-005","SHR-ENG-CMP-20261210-007","SHR-ENG-CMP-20261210-009","SHR-ENG-CMP-20261210-013","SHR-ENG-CMP-20261210-015","SHR-ENG-CMP-20261210-016","SHR-ENG-CMP-20261210-021","SHR-ENG-CMP-20261210-024","SHR-ENG-RDREASON-20261209-002"]],
  "SHR-JHS-U-ENG-033":["英語",["長文読解","推論"],["長文読解","推論"],["SC-ENG-ADD-000065","SC-ENG-ADD-000067","SC-ENG-ADD-000068","SC-ENG-GAP25-000001","SC-ENG-LAG-000029","SC-ENG-LAG-000032","SC-ENG-PRI61-000005","SC-ENG-PRI74-000003","SC-ENG-PRI76-000003"]],
  "SHR-JHS-U-ENG-034":["英語",["読むこと","概要・要点・理由の把握"],["長文読解","概要・要点・理由の把握"],["SC-ENG-ADD-000062","SC-ENG-GAP28-000005","SC-ENG-GAP3-APP-000002","SC-ENG-GAP4-STD-000002","SC-ENG-PRI61-000002","SC-ENG-PRI62-000003","SC-ENG-PRI63-000003","SC-ENG-PRI63-000010","SC-ENG-PRI64-000003","SC-ENG-PRI65-000002","SC-ENG-PRI66-000003","SC-ENG-PRI67-000004","SC-ENG-PRI70-000003","SC-ENG-PRI71-000004","SC-ENG-PRI74-000002","SC-ENG-PRI74-000008","SC-ENG-PRI75-000006","SC-ENG-PRI76-000006","SC-ENG-PRI76-000008","SC-ENG-PRI77-000009","SC-ENG-PRI77-000015","SC-ENG-PRI78-000004","SHR-ENG-CMP-20261210-006","SHR-ENG-CMP-20261210-019","SHR-ENG-CMP-20261210-022","SHR-ENG-CMP-20261210-027"]],
  "SHR-JHS-U-ENG-035":["英語",["読むこと","図表・実用文の情報活用"],["長文読解","情報活用"],["SC-ENG-PRI70-000001","SC-ENG-PRI77-000002"]]
});
const UNIT_ASSIGN_BY_ID=new Map(Object.values(UNIT_ASSIGN).flatMap(([subject,path,shown,ids])=>ids.map(id=>[id,{subject,path,shown}])));
// 正式単元の四択の範囲（振り分け・単元セットに無い単元）。〇✖の結果画面から四択へつなぐときに使う。
// assets/editorial/guides-v2.json の path と同じ（国語「四字熟語・意味」だけは、問題の分類名「四字熟語」を使う）。全単元がつながることを tests/true-false-choice-link.test.mjs で確認する。
const UNIT_RANGE_PATHS=Object.freeze({
  "SHR-JHS-U-JPN-003":["国語",["漢字","同音異義語"]],
  "SHR-JHS-U-JPN-004":["国語",["漢字","同訓異字"]],
  "SHR-JHS-U-JPN-006":["国語",["語彙","熟語の構成"]],
  "SHR-JHS-U-JPN-007":["国語",["語彙","類義語・対義語"]],
  "SHR-JHS-U-JPN-008":["国語",["語彙","四字熟語"]],
  "SHR-JHS-U-JPN-009":["国語",["語彙","ことわざ"]],
  "SHR-JHS-U-JPN-010":["国語",["語彙","慣用句"]],
  "SHR-JHS-U-JPN-011":["国語",["語彙","故事成語"]],
  "SHR-JHS-U-JPN-020":["国語",["古典","漢文"]],
  "SHR-JHS-U-JPN-024":["国語",["現代文読解","随筆"]],
  "SHR-JHS-U-JPN-025":["国語",["読解","詩・短歌・俳句"]],
  "SHR-JHS-U-MAT-009":["数学",["データの活用","多数回の試行による確率"]],
  "SHR-JHS-U-SCI-003":["理科",["生物・生物の共通点","動物のつくりと分類"]],
  "SHR-JHS-U-SCI-004":["理科",["化学","物質の性質"]],
  "SHR-JHS-U-SCI-026":["理科",["物理・電流とその利用","静電気と放電"]],
  "SHR-JHS-U-SCI-039":["理科",["生物・生命の連続性","生物の多様性と進化"]],
  "SHR-JHS-U-SOC-005":["社会",["地理","世界の諸地域","アジア"]],
  "SHR-JHS-U-SOC-006":["社会",["地理","世界の諸地域","ヨーロッパ"]],
  "SHR-JHS-U-SOC-007":["社会",["地理","世界の諸地域","アフリカ"]],
  "SHR-JHS-U-SOC-008":["社会",["地理","世界の諸地域","北アメリカ"]],
  "SHR-JHS-U-SOC-009":["社会",["地理","世界の諸地域","南アメリカ"]],
  "SHR-JHS-U-SOC-010":["社会",["地理","世界の諸地域","オセアニア"]],
  "SHR-JHS-U-SOC-020":["社会",["地理","日本の諸地域","東北地方"]],
  "SHR-JHS-U-SOC-021":["社会",["地理","日本の諸地域","北海道"]],
  "SHR-JHS-U-SOC-025":["社会",["歴史","歴史の学び方","身近な地域の歴史"]],
  "SHR-JHS-U-SOC-026":["社会",["歴史","原始・古代","旧石器時代"]],
  "SHR-JHS-U-SOC-030":["社会",["歴史","原始・古代","古墳時代"]],
  "SHR-JHS-U-SOC-038":["社会",["歴史","近世","ヨーロッパの変化と大航海時代"]],
  "SHR-JHS-U-SOC-043":["社会",["歴史","近代","欧米の近代化"]],
  "SHR-JHS-U-SOC-044":["社会",["歴史","近代","欧米の進出とアジア"]],
  "SHR-JHS-U-SOC-045":["社会",["歴史","近代","幕末・開国"]],
  "SHR-JHS-U-SOC-051":["社会",["歴史","二つの世界大戦","世界恐慌と戦争への道"]],
  "SHR-JHS-U-SOC-052":["社会",["歴史","二つの世界大戦","日中戦争と第二次世界大戦"]],
  "SHR-JHS-U-SOC-056":["社会",["公民","現代社会と私たち","現代社会と文化"]],
  "SHR-JHS-U-SOC-057":["社会",["公民","現代社会と私たち","現代社会を捉える枠組み"]],
  "SHR-JHS-U-SOC-059":["社会",["公民","日本国憲法と人権","基本的人権"]],
  "SHR-JHS-U-SOC-060":["社会",["公民","民主政治","選挙と政治参加"]],
  "SHR-JHS-U-SOC-064":["社会",["公民","民主政治","地方自治"]],
  "SHR-JHS-U-SOC-067":["社会",["公民","経済と生活","金融と経済"]],
  "SHR-JHS-U-SOC-069":["社会",["公民","経済と生活","財政と租税"]],
  "SHR-JHS-U-SOC-075":["社会",["公民","持続可能な社会","地球規模の課題"]],
  "SHR-JHS-U-ENG-003":["英語",["語彙・音声","発音・アクセント"]],
  "SHR-JHS-U-ENG-004":["英語",["文法","be動詞"]],
  "SHR-JHS-U-ENG-007":["英語",["文法","代名詞"]],
  "SHR-JHS-U-ENG-011":["英語",["基本文と品詞","形容詞・副詞"]],
  "SHR-JHS-U-ENG-014":["英語",["基本文と品詞","文型と語順"]],
});
function unitAssign(q){const a=UNIT_ASSIGN_BY_ID.get(q.id);return a&&a.subject===q.subject?a:null}
// 画面へ渡す印：unit_path＝いまの行き先、old_path＝振り分け前の表示先（古いリンク用）。
function unitAssignMeta(q){
  const a=unitAssign(q);if(!a)return {};
  if(q.subject==="社会"){const d=socialDisplayBase(q);return {unit_path:a.path,old_path:[q.field_name,d.display_chapter,d.display_section||"分類確認中"]}}
  if(q.subject==="国語"){const d=japaneseDisplayV2(q);return {unit_path:a.path,old_path:[d.display_major,d.display_minor]}}
  const d=q.subject==="理科"?scienceSmrDisplayBase(q):englishMathDisplayBase(q);
  return {unit_path:a.path,old_path:[d.display_major||d.science_display_major||q.field_name,d.display_minor||d.science_display_minor||q.topic_name]};
}
// Japanese display-only classification. Raw approved CSV and learning records remain unchanged.
const JPN_DISPLAY_ALIASES = Object.freeze({"ことわざ / 意味・用法":["語彙","ことわざ"],"四字熟語 / 語彙・用法":["語彙","四字熟語"],"慣用句 / 意味・用法":["語彙","慣用句"],"漢字 / 読み":["漢字","漢字の読み"],"漢字 / 漢字の書き":["漢字","書き取り・文脈"],"語彙 / 同音異義語":["漢字","同音異義語"],"文法 / 接続詞":["文法","接続語"],"文法 / 接続詞・接続関係":["文法","接続語"],"文法 / 敬語":["文法","敬語・語法"],"敬語 / 尊敬語":["文法","敬語・語法"],"敬語 / 尊敬語・謙譲語":["文法","敬語・語法"],"敬語 / 意味・用法":["文法","敬語・語法"],"敬語 / 用法":["文法","敬語・語法"],"敬語 / 謙譲語":["文法","敬語・語法"],"古文 / 主語の把握":["古典","古文読解"],"文法 / 主述":["文法","文節・文の成分"],"文法 / 助詞":["文法","品詞"],"文法 / 文の成分":["文法","文節・文の成分"],"文法 / 文節":["文法","文節・文の成分"],"文法 / 連体修飾":["文法","文節・文の成分"],"読解 / 主張と根拠":["読解","説明文・論説文"],"読解 / 論理構成":["読解","説明文・論説文"],"表現 / 意見文":["表現","理由・根拠記述"]});
const JPN_DISPLAY_IDS = Object.freeze({"SC-JPN-CLS-000025":["古典","古語・歴史的仮名遣い"],"SC-JPN-CLS-000026":["古典","古語・歴史的仮名遣い"],"SC-JPN-CLS-000030":["古典","古語・歴史的仮名遣い"],"SC-JPN-CLS-000027":["古典","古文文法"],"SC-JPN-CLS-000028":["古典","漢文"],"SC-JPN-CLS-000029":["古典","漢文"],"SC-JPN-CLS-000040":["古典","漢文"],"SC-JPN-CLS-000039":["古典","古文"],"SC-JPN-GAP-STD-000016":["古典","古文"],"SC-JPN-GRA-000062":["文法","文節・文の成分"],"SC-JPN-GRA-000071":["文法","文節・文の成分"],"SC-JPN-GRA-000072":["文法","文節・文の成分"],"SC-JPN-GRA-000074":["文法","文節・文の成分"],"SC-JPN-GRA-000070":["文法","接続語"],"SC-JPN-GRA-GAP19-000001":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000002":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000003":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000004":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000005":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000006":["文法","接続語"],"SC-JPN-GRA-GAP19-000010":["文法","接続語"],"SC-JPN-GRA-GAP19-000011":["文法","接続語"],"SC-JPN-GAP24-000001":["文法","文節・文の成分"],"SC-JPN-GAP24-000002":["文法","文節・文の成分"],"SC-JPN-GAP24-000003":["文法","文節・文の成分"],"SC-JPN-GAP24-000004":["文法","文節・文の成分"],"SC-JPN-GAP24-000005":["文法","文節・文の成分"],"SC-JPN-GAP46-000091":["文法","文節・文の成分"],"SC-JPN-GAP46-000092":["文法","文節・文の成分"],"SC-JPN-GAP46-000093":["文法","文節・文の成分"],"SC-JPN-GAP46-000095":["文法","文節・文の成分"],"SC-JPN-GAP46-000108":["文法","文節・文の成分"],"SC-JPN-GAP46-000109":["文法","文節・文の成分"],"SC-JPN-GAP46-000110":["文法","文節・文の成分"],"SC-JPN-GAP46-000094":["文法","接続語"]});
function japaneseDisplayV1(q){
  if(q.subject!=="国語")return {};
  const key=q.field_name+" / "+q.topic_name;
  const pair=Object.hasOwn(JPN_DISPLAY_IDS,q.id)?JPN_DISPLAY_IDS[q.id]:Object.hasOwn(JPN_DISPLAY_ALIASES,key)?JPN_DISPLAY_ALIASES[key]:[q.field_name,q.topic_name];
  return {display_major:pair[0],display_minor:pair[1]};
}
// Reviewed display-only ID mappings; raw classification and learning identity are immutable.
const JPN_V2_IDS = Object.freeze({"SC-JPN-GAP22-000001":["漢字","熟語の読み"],"SC-JPN-GAP22-000002":["漢字","熟語の読み"],"SC-JPN-GAP22-000003":["漢字","熟語の読み"],"SC-JPN-GAP22-000004":["漢字","熟語の読み"],"SC-JPN-GAP22-000005":["漢字","熟語の読み"],"SC-JPN-GAP22-000006":["漢字","熟語の読み"],"SC-JPN-GAP22-000007":["漢字","熟語の読み"],"SC-JPN-GAP22-000008":["漢字","熟語の読み"],"SC-JPN-GAP22-000009":["漢字","熟語の読み"],"SC-JPN-GAP22-000010":["漢字","熟語の読み"],"SC-JPN-GAP22-000011":["漢字","熟語の読み"],"SC-JPN-GAP22-000012":["漢字","熟語の読み"],"SC-JPN-GAP22-000013":["漢字","熟語の読み"],"SC-JPN-GAP22-000014":["漢字","熟語の読み"],"SC-JPN-GAP22-000015":["漢字","熟語の読み"],"SC-JPN-GAP22-000017":["漢字","熟語の読み"],"SC-JPN-GAP22-000018":["漢字","熟語の読み"],"SC-JPN-GAP22-000019":["漢字","熟語の読み"],"SC-JPN-GAP22-000020":["漢字","熟語の読み"],"SC-JPN-KAN-000001":["漢字","熟語の読み"],"SC-JPN-KAN-000011":["漢字","熟語の読み"],"SC-JPN-KAN-000012":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000001":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000002":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000006":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000008":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000009":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000010":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000012":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000013":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000014":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000015":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000016":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000017":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000019":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000020":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000021":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000022":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000024":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000025":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000026":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000027":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000028":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000029":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000030":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000031":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000032":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000033":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000034":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000035":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000036":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000037":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000038":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000039":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000040":["漢字","熟語の読み"],"SHR-KAN-20261123-003":["漢字","熟語の読み"],"SHR-KAN-20261123-005":["漢字","熟語の読み"],"SHR-KAN-20261123-006":["漢字","熟語の読み"],"SC-JPN-GAP47-000002":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000003":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000006":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000007":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000008":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000010":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000001":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000002":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000005":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000009":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000010":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000011":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000012":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000013":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000015":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000017":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000018":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000021":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000022":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000023":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000024":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000029":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000030":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000034":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000035":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000036":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000038":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000039":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-001":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-002":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-003":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-004":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-005":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-006":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-007":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-008":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-009":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-010":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-011":["漢字","文脈で読む漢字"],"SC-JPN-GAP27-000002":["語彙","故事成語"],"SC-JPN-GAP11-000005":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000009":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000010":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000011":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000012":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000014":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000016":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000017":["語彙","四字熟語・意味"],"SC-JPN-GAP46-000015":["語彙","四字熟語・意味"],"SC-JPN-GAP46-000036":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000091":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000093":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000095":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000096":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000097":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000098":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000099":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000100":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000101":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000102":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000103":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000106":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000108":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000109":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000110":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000001":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000002":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000003":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000004":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000005":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000006":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000007":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000008":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000009":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000010":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000011":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000012":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000013":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000014":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000015":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000016":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000017":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000018":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000019":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000020":["語彙","四字熟語・意味"],"SC-JPN-GAP46-000001":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000002":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000003":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000004":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000005":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000006":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000007":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000008":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000009":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000011":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000021":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000022":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000023":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000024":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000025":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000026":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000027":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000028":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000029":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000030":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000031":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000032":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000033":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000034":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000035":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000036":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000037":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000038":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000039":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000040":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000041":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000042":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000043":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000044":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000045":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000046":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000047":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000048":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000049":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000050":["語彙","四字熟語・実践"],"SC-JPN-YOJ-20261206-F01":["語彙","四字熟語・実践"],"SC-JPN-YOJ-20261206-F02":["語彙","四字熟語・意味"],"SC-JPN-YOJ-20261206-F03":["語彙","四字熟語・実践"],"SC-JPN-YOJ-20261206-F04":["語彙","四字熟語・意味"]});
function japaneseDisplay(q,version=2){
  if(q.subject!=="国語"||version===1)return japaneseDisplayV1(q);
  const d=japaneseDisplayV2(q),a=unitAssign(q);
  return a?{...d,display_major:a.shown[0],display_minor:a.shown[1]}:d;
}
function japaneseDisplayV2(q){
  const old=japaneseDisplayV1(q);
  const pair=Object.hasOwn(JPN_V2_IDS,q.id)?JPN_V2_IDS[q.id]:[old.display_major,old.display_minor];
  return {display_major:pair[0],display_minor:pair[1],legacy_display_major:old.display_major,legacy_display_minor:old.display_minor};
}
// Display-only mapping for the five reviewed grade-2 stimulus-response IDs. The cross-grade legacy reflection item retains its raw unit and history.
const SCI_SMR_LEGACY_IDS=Object.freeze({"SC-SCI-BIO-000146":true,"SC-SCI-BIO-000185":true,"SC-SCI-BIO-000226":true,"SC-SCI-BIO-000076":true,"SC-SCI-GAP35-000016":true});
function scienceSmrDisplay(q){const a=q.subject==="理科"?unitAssign(q):null;return a?{science_display_major:a.shown[0],science_display_minor:a.shown[1]}:scienceSmrDisplayBase(q)}
function scienceSmrDisplayBase(q){
  if(q.subject!=="理科")return {};
  if(Object.hasOwn(SCI_SMR_LEGACY_IDS,q.id)||(q.field_name==="生命"&&q.topic_name==="刺激と反応"))return {science_display_major:"生命",science_display_minor:"刺激と反応"};
  return {};
}
// 英語・数学の表示用の分類（2026-12-20 編集長決定）。同じ内容の別名だけを画面上でまとめる。
// 問題データ・問題ID・学習履歴は変えない。古いリンクの範囲（元の分類名）もそのまま使える。
const ENG_MAT_DISPLAY_ALIASES = Object.freeze({"英語 / 時制と助動詞 / 助動詞":["文法","助動詞"],"英語 / 基本文と品詞 / 接続詞":["文法","接続詞"],"英語 / 基本文と品詞 / 命令文・感嘆文":["文法","命令文・感嘆文"],"数学 / データ / データの活用":["データの活用","データの活用（総合）"],"数学 / データ / 中央値":["データの活用","中央値"],"数学 / データ / 四分位数":["データの活用","四分位数"],"数学 / データ / 平均":["データの活用","平均値"],"数学 / データ / 平均・中央値":["データの活用","平均値"],"数学 / データ / 平均値":["データの活用","平均値"],"数学 / データ / 度数分布":["データの活用","度数分布"],"数学 / データ / 標本調査":["データの活用","標本調査"],"数学 / データ / 標本調査応用":["データの活用","標本調査"],"数学 / データ / 相対度数":["データの活用","相対度数"],"数学 / データ / 箱ひげ図":["データの活用","箱ひげ図"],"数学 / データ / 累積度数":["データの活用","累積度数"],"数学 / データ / 資料の比較":["データの活用","資料の比較"],"数学 / 資料の活用 / 標本調査の推定":["データの活用","標本調査"],"英語 / 会話 / 予定調整":["会話表現","日常会話"],"英語 / 会話 / 提案の変更":["会話表現","提案・応答"],"英語 / 会話 / 提案への応答":["会話表現","提案・応答"],"英語 / 会話 / 断りと代案":["会話表現","提案・応答"],"英語 / 会話 / 発言の意図":["会話表現","提案・応答"],"英語 / 基本文と品詞 / 形容詞・副詞":["文法","形容詞・副詞"],"英語 / 基本文と品詞 / 文型と語順":["文法","文型と語順"],"英語 / 文の発展 / It is ... for ... to ... の文":["文法","It is ... for ... to ... の文"],"英語 / 文の発展 / 原形不定詞を含む文":["文法","原形不定詞を含む文"],"英語 / 文の発展 / 疑問詞＋不定詞":["文法","疑問詞＋不定詞"],"英語 / 文法 / 現在完了・期間":["文法","現在完了"],"英語 / 文法・会話 / 間接疑問文":["文法","間接疑問"],"英語 / 話すこと / 会話表現":["会話表現","日常会話"],"英語 / 読むこと / 事実と未確定情報":["長文読解","内容一致"],"英語 / 読むこと / 共通長文・持ち物":["長文読解","情報活用"],"英語 / 読むこと / 内容一致":["長文読解","内容一致"],"英語 / 読むこと / 因果関係":["長文読解","理由"],"英語 / 読むこと / 場所の照合":["長文読解","情報活用"],"英語 / 読むこと / 対比":["長文読解","内容一致"],"英語 / 読むこと / 情報抽出":["長文読解","情報活用"],"英語 / 読むこと / 情報検索":["長文読解","情報活用"],"英語 / 読むこと / 意見と根拠":["長文読解","内容一致"],"英語 / 読むこと / 意見の比較":["長文読解","内容一致"],"英語 / 読むこと / 指示語":["長文読解","指示理解"],"英語 / 読むこと / 条件を満たす選択":["長文読解","情報活用"],"英語 / 読むこと / 条件照合":["長文読解","情報活用"],"英語 / 読むこと / 根拠の判断":["長文読解","内容一致"],"英語 / 読むこと / 概要・要点・理由の把握":["長文読解","概要・要点・理由の把握"],"英語 / 読むこと / 理由把握":["長文読解","理由"],"英語 / 読むこと / 目的把握":["長文読解","目的"],"英語 / 読むこと / 確定と未確定":["長文読解","内容一致"],"英語 / 読むこと / 筆者の意図":["長文読解","推論"],"英語 / 読むこと / 表現・目的":["長文読解","目的"],"英語 / 読むこと / 複数意見の要旨":["長文読解","主旨"],"英語 / 読むこと / 複数条件":["長文読解","情報活用"],"英語 / 読むこと / 読解・内容一致":["長文読解","内容一致"],"英語 / 読むこと / 読解・実験条件":["長文読解","資料読み取り"],"英語 / 読むこと / 読解・実験結果":["長文読解","資料読み取り"],"英語 / 読むこと / 読解・時制":["長文読解","内容一致"],"英語 / 読むこと / 読解・期限比較":["長文読解","時刻・資料読み取り"],"英語 / 読むこと / 読解・根拠":["長文読解","内容一致"],"英語 / 読むこと / 読解・理由":["長文読解","理由"],"英語 / 読むこと / 資料・割合":["長文読解","資料読み取り"],"英語 / 読むこと / 資料・時刻比較":["長文読解","時刻・資料読み取り"],"英語 / 読むこと / 資料・時間計算":["長文読解","時刻・資料読み取り"],"英語 / 読むこと / 資料・比較":["長文読解","資料読み取り"],"英語 / 読むこと / 資料・目的把握":["長文読解","目的"],"英語 / 読むこと / 資料・確定判定":["長文読解","資料読み取り"],"英語 / 読むこと / 長文・持参物":["長文読解","情報活用"],"英語 / 読むこと / 長文・時刻":["長文読解","時刻・資料読み取り"],"英語 / 読むこと / 長文・比較":["長文読解","内容一致"],"英語 / 読むこと / 長文・計算":["長文読解","時刻・資料読み取り"],"英語 / 読解 / 反論の理解":["長文読解","推論"],"英語 / 読解 / 因果と目的":["長文読解","目的"],"英語 / 読解 / 情報整理":["長文読解","情報活用"],"英語 / 読解 / 数値情報":["長文読解","資料読み取り"],"英語 / 読解 / 時刻":["長文読解","時刻・資料読み取り"],"英語 / 読解 / 条件判断":["長文読解","情報活用"],"英語 / 読解 / 比較・判断":["長文読解","時刻・資料読み取り"],"英語 / 読解 / 理由と推測":["長文読解","理由"],"英語 / 読解 / 理由説明":["長文読解","理由"],"英語 / 読解 / 目的把握":["長文読解","目的"],"英語 / 読解 / 複合資料・割合":["長文読解","資料読み取り"],"英語 / 読解 / 複合資料・合計":["長文読解","資料読み取り"],"英語 / 読解 / 複数条件":["長文読解","情報活用"],"英語 / 読解 / 要旨":["長文読解","主旨"],"英語 / 読解 / 調査の限界":["長文読解","資料読み取り"],"英語 / 長文読解 / 主旨・助言":["長文読解","主旨"],"英語 / 長文読解 / 予約条件":["長文読解","情報活用"],"英語 / 長文読解 / 共通行事":["長文読解","情報活用"],"英語 / 長文読解 / 必要な持ち物":["長文読解","情報活用"],"英語 / 長文読解 / 持ち物":["長文読解","情報活用"],"英語 / 長文読解 / 数量把握":["長文読解","情報活用"],"英語 / 長文読解 / 数量計算":["長文読解","情報活用"],"英語 / 長文読解 / 時刻・状態":["長文読解","時刻・資料読み取り"],"英語 / 長文読解 / 時刻比較":["長文読解","時刻・資料読み取り"],"英語 / 長文読解 / 時刻計算":["長文読解","時刻・資料読み取り"],"英語 / 長文読解 / 時間比較":["長文読解","時刻・資料読み取り"],"英語 / 長文読解 / 条件と予算":["長文読解","金額計算"],"英語 / 長文読解 / 条件比較":["長文読解","内容一致"],"英語 / 長文読解 / 状況推論":["長文読解","推論"],"英語 / 長文読解 / 現在完了":["長文読解","内容一致"],"英語 / 長文読解 / 現在完了進行形":["長文読解","内容一致"],"英語 / 長文読解 / 理由推論":["長文読解","理由"],"英語 / 長文読解 / 目的推論":["長文読解","目的"],"英語 / 長文読解 / 要旨":["長文読解","主旨"],"英語 / 長文読解 / 要旨把握":["長文読解","主旨"]});
// オウルが設問を照合して個別に決めたもの（同じ分類名でも問題ごとに表示先が違う）。
const ENG_MAT_DISPLAY_IDS = Object.freeze({"SC-MAT-DAT-000208":["データの活用","平均値"],"SC-MAT-DAT-000210":["データの活用","平均値"],"SC-MAT-DAT-000209":["データの活用","中央値"]});
function englishMathDisplay(q){const a=q.subject==="英語"||q.subject==="数学"?unitAssign(q):null;return a?{display_major:a.shown[0],display_minor:a.shown[1]}:englishMathDisplayBase(q)}
function englishMathDisplayBase(q){
  if(q.subject!=="英語"&&q.subject!=="数学")return {};
  const key=q.subject+" / "+q.field_name+" / "+q.topic_name;
  const pair=Object.hasOwn(ENG_MAT_DISPLAY_IDS,q.id)?ENG_MAT_DISPLAY_IDS[q.id]:Object.hasOwn(ENG_MAT_DISPLAY_ALIASES,key)?ENG_MAT_DISPLAY_ALIASES[key]:null;
  if(!pair)return {};
  return {display_major:pair[0],display_minor:pair[1]};
}
// Display-only legacy reserve: do not change raw grade, approved ID, answer or learning keys.
function mathRegDisplay(q){
  if(q.subject==="数学"&&q.grade==="中3"&&q.field_name==="数と式"&&q.topic_name==="規則性"&&q.id==="SC-MAT-NUM-000161")return {math_display_grade:"旧問題（復習用）",math_legacy_duplicate:true};
  return {};
}
function socialDisplay(q){
  const a=q.subject==="社会"?unitAssign(q):null;
  // 「年代と史料の活用」は5問ごとに★★★を入れる単元なので、重要度つきの問題はその決まりも引き継ぐ。
  return a?{display_chapter:a.shown[1],display_section:a.shown[2],...(a.shown[2]==="年代と史料の活用"&&[1,2,3].includes(questionPriority(q))?{social_bas_scope:true}:{})}:socialDisplayBase(q);
}
function socialDisplayBase(q){
  if(q.subject!=="社会")return {};
  if(socialFrmPriority(q)!==null)return {display_chapter:"現代社会と私たち",display_section:"現代社会を捉える枠組み",social_frm_scope:true};
  if(socialCulPriority(q)!==null)return {display_chapter:"現代社会と私たち",display_section:"現代社会と文化",social_cul_scope:true};
  if(socialSurPriority(q)!==null)return {display_chapter:"地域調査",display_section:"地域調査の手法",social_sur_scope:true};
  if(socialBasPriority(q)!==null)return {display_chapter:"歴史の学び方",display_section:"年代と史料の活用",social_bas_scope:true};
  if(socialLocPriority(q)!==null)return {display_chapter:"歴史の学び方",display_section:"身近な地域の歴史",social_loc_scope:true};
  if(socialRegPriority(q)!==null)return {display_chapter:"地域調査",display_section:"地域の在り方",social_reg_scope:true};
  if(q.social_formal_major){
    const formal=q.social_formal_major+" / "+q.topic_name;
    if(Object.hasOwn(SOCIAL_FORMAL_UNIT,formal)){
      const [display_chapter,display_section]=SOCIAL_FORMAL_UNIT[formal];
      // 重要度つきの既存単元にまとめる2単元は、5問ごとに★★★を入れる決まりも引き継ぐ。
      const scope=![1,2,3].includes(q.priority)?{}:display_section==="年代と史料の活用"?{social_bas_scope:true}:display_section==="身近な地域の歴史"?{social_loc_scope:true}:{};
      return {display_chapter,display_section,...scope};
    }
  }
  const key=q.field_name+" / "+q.topic_name;
  const item=Object.hasOwn(SOCIAL_DISPLAY_CORRECTIONS,q.id)?SOCIAL_DISPLAY_CORRECTIONS[q.id]:(Object.hasOwn(SOCIAL_DISPLAY,q.id)?SOCIAL_DISPLAY[q.id]:(Object.hasOwn(REVIEWED_GEO_GAP14_METADATA,q.id)?REVIEWED_GEO_GAP14_METADATA[q.id].display:(Object.hasOwn(SOCIAL_EXACT_UNIT,key)?SOCIAL_EXACT_UNIT[key]:null)));
  return {display_chapter:item?.[0]||"その他（分類確認中）",display_section:item?.[1]||""};
}
function publishedExplanation(q){
  if(q.subject!=="社会"||!Object.hasOwn(PUBLISHED_EXPLANATIONS,q.id))return {};
  try{const u=new URL(PUBLISHED_EXPLANATIONS[q.id]);if(u.protocol==="https:"&&["www.youtube.com","youtube.com","youtu.be"].includes(u.hostname))return {video_url:u.href}}catch(_){}
  return {};
}
// Opt-in preview only. Never interpret display labels as raw source-unit keys.
// Fixed practice sets contain approved public question IDs only; the current feed is revalidated on each request.
const JPN_READING_SETS = Object.freeze({"JPN-READ-SET-1":["SC-JPN-GAP22-000002","SC-JPN-GAP22-000014","SC-JPN-KAN-000011","SC-JPN-KAN-GAP20-000001","SC-JPN-KAN-GAP20-000020","SC-JPN-KAN-GAP20-000025","SC-JPN-KAN-GAP20-000029","SC-JPN-KAN-GAP20-000038","SHR-KAN-20261123-005","SC-JPN-GAP22-000001","SC-JPN-GAP22-000004","SC-JPN-GAP22-000006","SC-JPN-GAP22-000009","SC-JPN-GAP22-000012","SC-JPN-GAP22-000017","SC-JPN-GAP22-000019","SC-JPN-KAN-GAP20-000008","SC-JPN-KAN-GAP20-000012","SC-JPN-KAN-GAP20-000014","SC-JPN-KAN-GAP20-000021","SC-JPN-KAN-GAP20-000028","SC-JPN-KAN-GAP20-000031","SC-JPN-KAN-GAP20-000034","SC-JPN-KAN-GAP20-000037","SC-JPN-R2-20261206-001","SC-JPN-GAP22-000011","SC-JPN-GAP22-000020","SC-JPN-KAN-GAP20-000010","SC-JPN-KAN-GAP20-000017","SC-JPN-KAN-GAP20-000032"],"JPN-READ-SET-2":["SC-JPN-GAP22-000007","SC-JPN-KAN-000001","SC-JPN-KAN-000012","SC-JPN-KAN-GAP20-000015","SC-JPN-KAN-GAP20-000024","SC-JPN-KAN-GAP20-000026","SC-JPN-KAN-GAP20-000035","SHR-KAN-20261123-003","SHR-KAN-20261123-006","SC-JPN-GAP22-000003","SC-JPN-GAP22-000005","SC-JPN-GAP22-000008","SC-JPN-GAP22-000010","SC-JPN-GAP22-000015","SC-JPN-GAP22-000018","SC-JPN-KAN-GAP20-000006","SC-JPN-KAN-GAP20-000009","SC-JPN-KAN-GAP20-000013","SC-JPN-KAN-GAP20-000019","SC-JPN-KAN-GAP20-000027","SC-JPN-KAN-GAP20-000030","SC-JPN-KAN-GAP20-000033","SC-JPN-KAN-GAP20-000036","SC-JPN-KAN-GAP20-000039","SC-JPN-R2-20261206-002","SC-JPN-GAP22-000013","SC-JPN-KAN-GAP20-000002","SC-JPN-KAN-GAP20-000016","SC-JPN-KAN-GAP20-000022","SC-JPN-KAN-GAP20-000040"]});
function japaneseReadingSet(params,approved){
  if(!params.has("practice_set"))return null;
  const one=k=>params.getAll(k).length===1?params.get(k):null;
  const id=one("practice_set");
  if(!Object.hasOwn(JPN_READING_SETS,id)||one("subject")!=="国語"||one("classification")!=="jp-v2"||one("from")!=="configure"||one("mode")!=="normal"||one("count")!=="all"||one("range")!==JSON.stringify(["漢字","熟語の読み"])||params.has("scope_preview"))throw Error("Invalid practice set");
  const ids=JPN_READING_SETS[id],byId=new Map(approved.map(q=>[q.id,q]));
  const rows=ids.map(id=>byId.get(id));
  if(rows.some(q=>!q||q.subject!=="国語"||japaneseDisplay(q).display_major!=="漢字"||japaneseDisplay(q).display_minor!=="熟語の読み"))return [];
  return rows;
}
function previewStudyScope(params){
  if(!params.has("scope_preview"))return null;
  const one=k=>params.getAll(k).length===1?params.get(k):null;
  const valid=v=>typeof v==="string"&&v.length>0&&v.length<=128&&v===v.trim()&&v!=="all";
  const kind=one("scope_preview"),subject=one("subject");
  if(!["subject","unit"].includes(kind)||!["国語","数学","英語","理科","社会"].includes(subject))throw Error("Invalid preview scope");
  if(kind==="subject")return {kind,subject};
  const grade=one("grade"),major=one("major"),minor=one("unit");
  if(![grade,major,minor].every(valid)||["range","chapter","section","classification"].some(k=>params.has(k)))throw Error("Invalid raw unit preview scope");
  return {kind,subject,grade,major,minor};
}
function filterPreviewStudy(approved,scope){
  if(!scope)return approved;
  return approved.filter(q=>q.subject===scope.subject&&(scope.kind==="subject"||
    (q.grade===scope.grade&&q.field_name===scope.major&&q.topic_name===scope.minor)));
}
// Approved-only learning interface: no embedded legacy question bank is served publicly.
// 〇✖の一問一答ページ（2026-12-20 試作）。四択の学習記録（learning.v1）には書かない。
function tfHtml(items,subject,choices=null){
  // 結果画面の「四択5問」は、その〇✖と同じ単元の四択の範囲（ホームの範囲と同じ道すじ）へつなぐ。
  const range=q=>{if(q.subject==="社会"){const d=socialDisplay(q);return d.display_chapter&&d.display_section&&d.display_chapter!=="その他（分類確認中）"?[q.field_name,d.display_chapter,d.display_section]:[q.field_name]}return [q.field_name,q.topic_name]};
  // 四択が5問に足りない範囲は渡さない（結果画面の「四択5問」ボタンを出さない）。2026-12-21、2026-12-24
  const choicePaths=choices?choices.map(c=>{const ps=[];if(c.subject==="社会"){const d=socialDisplay(c);ps.push([c.field_name,d.display_chapter||"その他（分類確認中）",d.display_section||"分類確認中"])}else{ps.push([c.field_name,c.topic_name]);const m=englishMathDisplay(c);if(m.display_major)ps.push([m.display_major,m.display_minor]);const sc=scienceSmrDisplay(c);if(sc.science_display_major)ps.push([sc.science_display_major,sc.science_display_minor]);const ua=unitAssign(c);if(ua)ps.push(ua.path)}return {subject:c.subject,ps}}):null;
  const under=(q,r)=>choicePaths.filter(c=>c.subject===q.subject&&c.ps.some(p=>r.length<=p.length&&r.every((v,i)=>v===p[i])));
  // 同じ名前の四択が5問に足りないときは、その四択が入っている単元の範囲（5問以上あるところ）へつなぐ。
  const memo=new Map(),reachable=q=>{const r=range(q);if(!choicePaths)return r;const k=JSON.stringify([q.subject,r]);if(!memo.has(k)){const hit=under(q,r);memo.set(k,hit.length>=5?r:hit.flatMap(c=>c.ps).find(p=>under(q,p).length>=5)||null)}return memo.get(k)};
  // 範囲でつなげない単元（四択をIDで決めている単元）は、〇✖のIDに入っている正式単元の四択へつなぐ。2026-12-24
  const choiceIds=new Set((choices||[]).map(c=>c.id)),unitSet=q=>{const m=/^SHR-JHS-TF-((?:JPN|MAT|ENG|SCI|SOC)-[0-9]{3})-/.exec(q.id),id=m&&"SHR-JHS-U-"+m[1],set=id&&Object.prototype.hasOwnProperty.call(UNIT_PRACTICE_SETS,id)?UNIT_PRACTICE_SETS[id]:null;return set&&set.subject===q.subject&&set.ids.filter(i=>choiceIds.has(i)).length>=5?[id,set.name]:null};
  // 〇✖と四択で分類名が違う単元（例：理科「地学・大地の変化」と「地学」の地震）は、正式単元の範囲へつなぐ。2026-12-25
  const unitPath=q=>{const m=/^SHR-JHS-TF-((?:JPN|MAT|ENG|SCI|SOC)-[0-9]{3})-/.exec(q.id),id=m&&"SHR-JHS-U-"+m[1],u=id&&(Object.hasOwn(UNIT_ASSIGN,id)?UNIT_ASSIGN[id]:Object.hasOwn(UNIT_RANGE_PATHS,id)?UNIT_RANGE_PATHS[id]:null);return choicePaths&&u&&u[0]===q.subject&&under(q,u[1]).length>=5?u[1]:null};
  const data=JSON.stringify(items.map(q=>{let r=reachable(q);const s=r?null:unitSet(q);if(!r&&!s)r=unitPath(q);return {id:q.id,unit:q.topic_name,q:q.q,a:q.answer,ex:q.ex,r,...(s?{s}:{})}})).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");
  const title=(subject?subject+"の":"")+"〇✖一問一答";
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}｜SHIRUNOERA</title>
<meta name="theme-color" content="#F5F2EB"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<style>:root{--sumi:#141414;--kami:#F5F2EB;--white:#FFFDF8;--kei:#D9D4CB;--edge:#9C978E;--muted:#57534C;--ok:#1f6b45;--ng:#a3262f}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:var(--kami);color:var(--sumi);font:16px/1.7 "Noto Sans JP","Hiragino Kaku Gothic ProN",-apple-system,BlinkMacSystemFont,system-ui,sans-serif}
a{color:var(--sumi)}button{font:inherit;cursor:pointer}a:focus-visible,button:focus-visible{outline:3px solid #1F3F73;outline-offset:2px}
.site-header{border-bottom:1px solid var(--kei)}.header-inner{max-width:960px;margin:auto;padding:8px 20px;min-height:64px;display:flex;justify-content:space-between;align-items:center;gap:16px}.brand img{display:block;width:clamp(140px,38vw,200px);height:auto}.home-link{display:inline-flex;align-items:center;min-height:44px;font-size:13px;font-weight:650;text-decoration:none;white-space:nowrap}
main{width:100%;max-width:680px;margin:0 auto;padding:22px 16px 56px;flex:1}h1{font-size:22px;line-height:1.5;margin:0 0 14px;letter-spacing:.03em}
.card{background:var(--white);border:1px solid var(--kei);border-top:2px solid var(--sumi);padding:18px}.card-head{display:flex;justify-content:space-between;gap:12px;color:var(--muted);font-size:13px;margin-bottom:12px}.card-head p{margin:0}#progress{white-space:nowrap;font-variant-numeric:tabular-nums}
#stem{font-size:clamp(19px,2.6vw,23px);font-weight:650;line-height:1.75;margin:0;padding-left:14px;border-left:3px solid var(--sumi);overflow-wrap:anywhere;white-space:pre-line}.answers{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:20px}
.answers button{font-size:2.4rem;line-height:1;padding:18px 0;border:1px solid var(--edge);border-radius:4px;background:var(--white);min-height:88px}
.answers button[data-v="〇"]{color:var(--ok)}.answers button[data-v="✖"]{color:var(--ng)}.answers button:hover:not(:disabled){background:var(--kami);border-color:var(--sumi)}
.answers button.correct{background:#E3EFE6;border:2px solid var(--ok)}.answers button.wrong{background:#F7E3DF;border:2px solid var(--ng)}.answers button:disabled{cursor:default;opacity:1}
#feedback{margin-top:16px;padding:16px;background:var(--kami);border-left:2px solid var(--sumi)}#verdict{font-weight:700;margin:0}#verdict.ok{color:var(--ok)}#verdict.ng{color:var(--ng)}#ex{margin:6px 0 0;overflow-wrap:anywhere}
.primary{display:block;width:100%;min-height:54px;margin-top:16px;padding:13px;font-size:16px;font-weight:700;border:1px solid var(--sumi);border-radius:4px;background:var(--sumi);color:var(--kami);text-align:center;text-decoration:none}
.sub{display:flex;justify-content:center;align-items:center;min-height:48px;margin-top:8px;font-weight:650}#result>p:first-child{margin:0;font-size:13px;color:var(--muted)}#score{font-size:26px;font-weight:700;line-height:1.5;margin:4px 0}#result-note{margin:0}
.missed-title{font-weight:700;margin:20px 0 4px}#missed-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--kei)}#missed-list li{padding:12px 0;border-bottom:1px solid var(--kei);overflow-wrap:anywhere;white-space:pre-line}#missed-list b{color:var(--ng)}#again{background:var(--white);color:var(--sumi)}
footer{background:var(--sumi);color:var(--kami);padding:22px;text-align:center;font:12px/1.7 "Inter","Helvetica Neue",Arial,sans-serif;letter-spacing:.12em}.foot-about{display:flex;width:fit-content;align-items:center;min-height:44px;margin:0 auto;color:inherit;font-size:13px;letter-spacing:.02em;text-decoration:none}.foot-about:hover{text-decoration:underline}.home-link{display:inline-flex;align-items:center;min-height:44px}</style></head><body><header class="site-header"><div class="header-inner"><a class="brand" href="/" aria-label="SHIRUNOERA 総合ホーム"><img src="/assets/brand/wordmark.svg" alt="SHIRUNOERA" width="200" height="21"></a><a class="home-link" href="/high-school">高校受験へ戻る</a></div></header><main><h1>${title}</h1>
<section class="card" id="quiz"><div class="card-head"><p id="unit"></p><span id="progress"></span></div><p id="stem"></p>
<div class="answers" role="group" aria-label="〇か✖を選ぶ"><button type="button" data-v="〇" aria-label="〇（正しい）">〇</button><button type="button" data-v="✖" aria-label="✖（まちがい）">✖</button></div>
<div id="feedback" hidden aria-live="polite"><p id="verdict"></p><p id="ex"></p><button type="button" class="primary" id="next">次の問題へ</button></div></section>
<section class="card" id="result" hidden><p>〇✖の結果</p><p id="score"></p><p id="result-note"></p><div id="missed" hidden><p class="missed-title">間違えた問題</p><ul id="missed-list"></ul></div><a class="primary" id="choice-link" hidden></a><button type="button" class="primary" id="again">もう5問 →</button><a class="sub" href="/high-school">ホームへ戻る</a></section>
<script>"use strict";(function(){
const all=${data},count=Math.max(1,Math.min(all.length,Number(new URLSearchParams(location.search).get("count"))||5));
const $=id=>document.getElementById(id),buttons=[...document.querySelectorAll(".answers button")];let set=[],i=0,score=0,missed=[];
// 同じ論点を〇と✖で問う組（IDの末尾が -P01A／-P01B など）は、1回の出題で1本だけにする。
// IDに組の印がない組は、ここで組を決める（2026-12-20 ベアー点検：土偶の〇と✖が同じ回に出た）。
const EXTRA_GROUPS={"SHR-JHS-TF-SOC-JOMON-S07":"SHR-JHS-TF-SOC-JOMON-DOGU","SHR-JHS-TF-SOC-JOMON-S08":"SHR-JHS-TF-SOC-JOMON-DOGU"};
const group=id=>{if(Object.prototype.hasOwnProperty.call(EXTRA_GROUPS,id))return EXTRA_GROUPS[id];const m=/^(.*-P[0-9]+)[A-Z]$/.exec(id);return m?m[1]:id};
// 直前の回に出た問題は、ほかに出せる問題があるうちは出さない。
const LAST_KEY="shirunoera.tf.last.v1:"+${JSON.stringify(subject||"all")};
const readLast=()=>{try{const v=JSON.parse(localStorage.getItem(LAST_KEY)||"[]");return new Set(Array.isArray(v)?v:[])}catch(e){return new Set()}};
const saveLast=ids=>{try{localStorage.setItem(LAST_KEY,JSON.stringify(ids))}catch(e){}};
function shuffle(a){for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a}
// 1回の中で〇と✖の数をおよそ半々にする（5問なら〇は2〜3本）。出せる問題が足りないときだけ条件をゆるめる。
function pick(){const last=readLast(),a=shuffle(all.slice()),order=a.filter(q=>!last.has(q.id)).concat(a.filter(q=>last.has(q.id)));
  const cap=Math.ceil(count*0.6),out=[],used=new Set(),n={"〇":0,"✖":0};
  const take=(ok)=>{for(const q of order){if(out.length>=count)return;if(out.includes(q)||!ok(q))continue;out.push(q);used.add(group(q.id));n[q.a]=(n[q.a]||0)+1}};
  take(q=>!used.has(group(q.id))&&(n[q.a]||0)<cap);
  take(q=>!used.has(group(q.id)));
  take(()=>true);
  return shuffle(out)}
function show(){const q=set[i];$("progress").textContent=(i+1)+"／"+set.length+"問　正解 "+score;$("unit").textContent="単元："+q.unit;$("stem").textContent=q.q;
  buttons.forEach(b=>{b.disabled=false;b.className=""});$("feedback").hidden=true}
function answer(v){const q=set[i],ok=v===q.a;if(ok)score++;else missed.push(q);buttons.forEach(b=>{b.disabled=true;if(b.dataset.v===q.a)b.className="correct";else if(b.dataset.v===v)b.className="wrong"});
  $("verdict").textContent=ok?"正解！　答えは「"+q.a+"」":"ざんねん。答えは「"+q.a+"」";$("verdict").className=ok?"ok":"ng";$("ex").textContent=q.ex;
  $("next").textContent=i+1<set.length?"次の問題へ":"結果を見る";$("feedback").hidden=false;$("progress").textContent=(i+1)+"／"+set.length+"問　正解 "+score;
  const n=$("next");n.focus({preventScroll:true});n.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}
function start(){set=pick();saveLast(set.map(q=>q.id));i=0;score=0;missed=[];$("quiz").hidden=false;$("result").hidden=true;show()}
buttons.forEach(b=>b.addEventListener("click",()=>answer(b.dataset.v)));
$("next").addEventListener("click",()=>{if(++i<set.length)show();else{$("quiz").hidden=true;$("result").hidden=false;$("progress").textContent="";
  $("score").textContent="全"+set.length+"問中"+score+"問正解";$("result-note").textContent=score===set.length?"全問正解！ 四択でも確かめてみよう。":"解説を読んだら、四択でも確かめてみよう。";
  const list=$("missed-list");list.replaceChildren();for(const q of missed){const li=document.createElement("li"),b=document.createElement("b");b.textContent="答え「"+q.a+"」　";li.append(b,document.createTextNode(q.q));list.append(li)}$("missed").hidden=!missed.length;
  // 間違えた問題があればその単元、なければ一番多く出た単元の四択5問へ。
  const pool=missed.length?missed:set,tally=new Map();for(const q of pool){const k=JSON.stringify([q.r,q.s||null]);tally.set(k,(tally.get(k)||0)+1)}
  const best=[...tally.entries()].sort((x,y)=>y[1]-x[1])[0],[r,s]=best?JSON.parse(best[0]):[null,null],link=$("choice-link");
  if((s||r&&r.length)&&${JSON.stringify(subject||"")}){const qs=new URLSearchParams({subject:${JSON.stringify(subject||"")},major:"all",unit:"all",count:"5",mode:"normal",from:"configure"});if(s)qs.set("unit_set",s[0]);else qs.append("range",JSON.stringify(r));link.href="/study.html?"+qs.toString();link.textContent=(s?s[1]+"の":r.length>1?r[r.length-1]+"の":"")+"四択5問 →";link.hidden=false}else link.hidden=true;
  (link.hidden?$("again"):link).focus()}});
$("again").addEventListener("click",start);start();})();</script></main><footer><a class="foot-about" href="/about.html">運営者情報・お問い合わせ</a>© SHIRUNOERA</footer></body></html>`;
}
function approvedOnlyHtml(questions,unitSetId="") {
  // 解説（ex）は回答後にしか使わないので、ページの最後に分けて送る。最初の問題は解説の到着を待たずに表示される（2026-12-20 軽量化）。
  const esc=s=>s.replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
  const explanations=esc(JSON.stringify(questions.map(q=>typeof q.ex==="string"?q.ex:"")));
  const json = JSON.stringify(questions.map(({ex,...q})=>({...q,...socialDisplay(q),...japaneseDisplay(q),...englishMathDisplay(q),...scienceSmrDisplay(q),...mathRegDisplay(q),...unitAssignMeta(q),...englishPpgMeta(q),...mathAngleMeta(q),...englishDataMeta(q),...publishedExplanation(q),...answerImage(q),priority:questionPriority(q)}))).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SHIRUNOERA｜一問一答</title><meta name="robots" content="noindex,follow"><meta name="theme-color" content="#F5F2EB"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png"><style>
:root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans JP",sans-serif;color:#29232a;background:#faf8f4;--wine:#632b40;--ink:#29232a;--muted:#69636a;--line:#e0d6d0;--paper:#fffdfb;--blue:#294454;--accent:#bd9d88}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#faf8f4;color:var(--ink);line-height:1.65}a{color:var(--wine);text-decoration:none}
button{font:inherit;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid #b78563;outline-offset:3px}
.site-header{background:#fffdfb;border-bottom:1px solid var(--line)}.header-inner{max-width:960px;margin:auto;padding:13px 20px;display:flex;justify-content:space-between;align-items:center;gap:20px}.brand{font-family:Georgia,"Times New Roman",serif;letter-spacing:.18em;font-size:23px;font-weight:600;color:var(--wine)}.home-link{font-size:13px;white-space:nowrap}
.hero-strip{background:linear-gradient(116deg,#331923,#662b40 62%,#314959);color:#fff6ef;min-height:120px;padding:22px 20px;position:relative;overflow:hidden;text-align:center}.hero-strip:before{content:"";position:absolute;right:-50px;top:-120px;width:350px;height:350px;border:1px solid #d9b9a653;border-radius:50%;box-shadow:0 0 0 38px #d9b9a612,0 0 0 90px #d9b9a60d}.hero-strip small{display:block;font:10px Georgia,serif;letter-spacing:.22em;color:#e9d1c8}.hero-strip h1{position:relative;font:italic 38px/1 Georgia,serif;margin:14px 0 0;letter-spacing:.025em;font-weight:400}
main{max-width:960px;margin:auto;padding:20px 20px 64px}.tag{font-size:11px;color:var(--wine);letter-spacing:.08em}.breadcrumb{color:var(--muted);font-size:13px;margin-bottom:13px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:25px;margin:20px 0;box-shadow:0 8px 30px rgba(58,33,39,.035)}h2{font-size:clamp(21px,3vw,29px);line-height:1.65}h3{margin:12px 0;font-size:18px}.muted{color:var(--muted)}
#selector button{background:#fff;border:1px solid var(--line);color:var(--wine);border-radius:7px;display:inline-block;margin:6px 7px 6px 0;padding:12px 19px;font-weight:600}
#selector button:hover{border-color:var(--wine);background:#fcf3f1}
#quiz{padding:0;overflow:hidden}.quiz-head{background:var(--wine);color:#fff7f3;display:flex;gap:15px;align-items:center;justify-content:space-between;padding:14px 22px}.quiz-head strong{font-size:20px;letter-spacing:.10em}.quiz-head small{font:11px Georgia,serif;letter-spacing:.14em;color:#eecdc6}
.quiz-inner{padding:22px 27px 27px}.quiz-nav{display:flex;justify-content:space-between;align-items:center;gap:14px}.quiz-nav button{font-size:12px;color:var(--wine);background:transparent;border:1px solid var(--line);padding:9px 13px;border-radius:7px}
#progress{font-size:13px;letter-spacing:.04em;text-align:right}.quiz-question-label{font:12px Georgia,serif;letter-spacing:.14em;color:var(--wine);margin-top:23px}
#question{font-weight:650;font-size:clamp(20px,2.8vw,26px);line-height:1.8;border-left:3px solid var(--wine);padding-left:18px;margin:12px 0 25px}
#choices{display:grid;grid-template-columns:1fr 1fr;gap:12px}#choices button{display:flex;align-items:center;gap:12px;text-align:left;background:#fffdfa;color:var(--ink);border:1px solid #cfbeb5;border-radius:8px;min-height:75px;padding:15px 18px;font-size:17px;margin:0;transition:background .15s,border-color .15s}#choices button:hover:not(:disabled){border-color:var(--wine);background:#fcf3f1}
#choices button:disabled{cursor:default;opacity:1}#choices button.ok{border:2px solid #53775d;background:#f0f6ee;color:#203c2b}#choices button.bad{border:2px solid #a95566;background:#fff0f1;color:#7a293b}
#answer{font-size:16px;line-height:1.8;white-space:pre-wrap;margin-top:22px;border:1px solid #d6c0b9;background:#fbf4f0;border-radius:9px;padding:20px}
#answer:empty{display:none}#answer strong{color:var(--wine)}
#next{display:block;width:100%;max-width:360px;margin:25px auto 4px;text-align:center;background:var(--wine);border:0;color:#fff;border-radius:7px;padding:16px 22px;font-weight:700;font-size:17px}
.results-card{border:1px solid var(--line);background:var(--paper);border-radius:10px;padding:28px;margin:20px 0;text-align:center}
.results-card h2{font-size:27px;margin:5px 0}.results-eyebrow{font:12px Georgia,serif;color:var(--wine);letter-spacing:.15em}.result-score{font:italic 48px Georgia,serif;color:var(--wine);margin:18px 0 8px}.results-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:24px}
.results-actions button,.results-actions a{min-height:45px;border-radius:7px;padding:11px 17px;font-size:15px;font-weight:700;text-decoration:none;background:#fff;border:1px solid var(--wine);color:var(--wine)}.results-actions .primary{background:var(--wine);color:#fff}
.results-card .summary-note{color:var(--muted);font-size:13px}
.video-card{margin-top:18px;border:1px solid var(--line);border-radius:9px;padding:19px 23px;background:#fffdfb}.video-card h3{font-size:17px;margin:0 0 5px;color:var(--wine)}.video-card p{font-size:12px;margin:0;color:var(--muted)}.video-placeholder{display:flex;gap:12px;align-items:center;margin-top:12px;border-radius:6px;background:#f1efed;padding:12px;color:#646b75;font-size:13px}.video-placeholder span:first-child{font-size:24px}
footer{padding:22px;text-align:center;color:#81737a;font-size:12px}[hidden]{display:none!important}
@media(max-width:620px){.header-inner{padding:11px 14px}.brand{font-size:18px;letter-spacing:.10em}.hero-strip{min-height:100px;padding:20px 12px}.hero-strip h1{font-size:29px}main{padding:12px 12px 48px}.card{padding:17px;margin:13px 0}.quiz-head{padding:11px 14px}.quiz-head strong{font-size:17px}.quiz-inner{padding:17px 15px 20px}#choices{grid-template-columns:1fr;gap:9px}#choices button{min-height:57px;padding:12px 13px;font-size:16px}#question{font-size:20px;margin-bottom:17px;padding-left:13px}.video-card{padding:16px}}

/* Editorial quiz palette — keep questions and answer feedback legible. */
:root{--wine:#622b45;--ink:#352b2f;--muted:#66525a;--line:#cfb9ae;--paper:#fbf3e8;--accent:#b59162;--serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",Georgia,serif}
body{background:radial-gradient(ellipse at 94% 6%,#dce5d6 0,transparent 35%),linear-gradient(125deg,#ead3d4,#f2e5d5 50%,#e3d4c3)}
.site-header{background:linear-gradient(105deg,#e3bcc6,#edd3ca 52%,#e9d4b4);border-top:4px solid var(--wine);border-bottom-color:var(--line)}
.header-inner{min-height:64px}.brand{color:#472335;font-weight:500}.home-link{color:#622b45;font-weight:600}
.hero-strip{background:linear-gradient(120deg,#e9cbd0,#eddcbf 75%,#d9e2d2);color:#472335;min-height:0;padding:23px 20px 25px;border-bottom:1px solid var(--line)}
.hero-strip::before{display:none}.hero-strip small{color:#66525a}.hero-strip h1{font:600 clamp(24px,3.5vw,35px)/1.4 var(--serif);letter-spacing:.06em;margin:5px 0 0}
.tag{font-size:11px;color:#66525a}
.card,.results-card,.video-card{background:linear-gradient(145deg,#fbf3e8,#f2e4d5);border-color:var(--line);border-radius:4px;box-shadow:0 7px 24px #68423313}
#selector h2,.results-card h2{font-family:var(--serif);color:#472335}
#selector button{background:linear-gradient(145deg,#f9ebdd,#e9d4da);border-color:#c6aea8;border-radius:4px;color:var(--wine);min-height:46px}
#selector button:hover{background:#e8cbd4}#selector button[aria-pressed="true"]{background:var(--wine);color:#fff}#selector button:disabled{opacity:.5;cursor:default}.social-range{margin-top:12px}.social-range label{display:flex;align-items:center;gap:10px;padding:11px 8px;border-bottom:1px solid var(--line);cursor:pointer}.social-range input{width:19px;height:19px;accent-color:var(--wine)}.social-chapter details{margin:0 0 12px 26px}.social-chapter summary{cursor:pointer;padding:9px 0;color:var(--wine)}.social-chapter details label{font-size:14px;font-weight:normal}
.quiz-head{background:linear-gradient(105deg,#622b45,#88465f);color:#fff6eb}.quiz-head small{color:#f4e2d4}
.quiz-nav button{border-color:#c6aea8;background:#f8e9de;color:var(--wine);min-height:44px}
#progress{color:var(--muted);font-variant-numeric:tabular-nums}
.quiz-question-label{font:600 12px/1.5 system-ui,sans-serif;letter-spacing:.08em}
#question{border-left-color:#a77a88;color:var(--ink);overflow-wrap:anywhere}
#choices button{background:#fff7ed;border-color:#c6aea8;border-radius:5px;color:var(--ink);overflow-wrap:anywhere}
#choices button:hover:not(:disabled){background:#f3e0e3;border-color:var(--wine)}
#choices button.ok{background:#e1eddf;border-color:#52775f;color:#203c2b}
#choices button.bad{background:#f6dce1;border-color:#a95566;color:#7a293b}
#answer{background:linear-gradient(145deg,#f4e4dc,#f6ead9);border-color:#c6aea8;border-radius:5px;overflow-wrap:anywhere}
#next,.results-actions .primary{background:linear-gradient(110deg,#622b45,#88465f);color:#fff6eb;border-radius:4px}
.results-actions button{background:#faebdf;border-color:var(--wine);border-radius:4px}#return-guide[hidden]{display:none}
.result-score{font:500 clamp(36px,5vw,48px)/1.25 Georgia,serif;color:var(--wine);font-variant-numeric:tabular-nums}
.result-score.jpn-total{font-family:inherit;font-size:clamp(23px,4vw,32px);font-weight:600;font-style:normal;line-height:1.4;overflow-wrap:anywhere}
#result-accuracy{font-size:14px}
.results-eyebrow{font:600 12px/1.5 system-ui,sans-serif}
.video-card h3{color:var(--wine)}.video-placeholder{background:#e3e6d9;color:#42584b}
footer{color:#573849}
@media(max-width:620px){.header-inner{min-height:55px;gap:10px}.home-link{font-size:12px}.hero-strip{padding:13px 12px 15px}.hero-strip h1{font-size:23px}.hero-strip small{font-size:10px}.quiz-nav{align-items:flex-start;gap:8px}.quiz-nav button{font-size:11px;padding:8px 9px}.quiz-inner{padding:15px 14px 20px}#question{font-size:20px}#choices button{min-height:57px}#progress{font-size:12px}}
@media(prefers-reduced-motion:reduce){#choices button{transition:none}}
.answer-figure{margin:14px 0 0}.answer-figure img{display:block;width:100%;max-width:640px;height:auto;margin:auto;border:1px solid var(--line);border-radius:6px}.answer-figure figcaption{font-size:12px;margin-top:5px;color:var(--wine)}#question-priority{display:inline-block;margin-left:6px;color:var(--wine);font-size:12px;letter-spacing:0}.priority-label{font-weight:650}#skip-question{display:block;width:100%;min-height:44px;margin:12px 0 0;padding:9px 12px;color:var(--wine);background:#fffdf9;border:1px solid #806973;border-radius:5px;font-size:14px}#skip-question[hidden],#review-skipped[hidden]{display:none}.question-tools{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:18px}.question-tools .quiz-question-label{margin-top:0}#mark-question{min-height:44px;padding:7px 10px;border:1px solid var(--line);border-radius:6px;background:#fff8ed;color:var(--wine);font-size:13px}#mark-question[aria-pressed=true]{background:#ecd4dc;border-color:var(--wine);font-weight:700}#mark-status{font-size:12px;color:var(--wine);margin:0}#mode-empty{border:1px solid var(--line);padding:12px;border-radius:6px}

/* Reading and answer controls remain legible in every state. */
body{--muted:#52434c;--ink:#30232b;--wine:#622b45;color-scheme:light}
#quiz,.results-card,.video-card,#selector{background:#fffdf9}
#question{color:#30232b;border-left-color:#622b45}
#choices button{background:#fffdf9;color:#30232b;border-color:#806973}
#choices button:hover:not(:disabled){background:#f4e7ec;border-color:#622b45}
#choices button.ok{background:#e2f0e5;color:#173e27;border-color:#356344}
#choices button.bad{background:#f9e4e8;color:#78233b;border-color:#96374e}
#mark-question,.quiz-nav button,#selector button{background:#fffdf9;color:#4b2639;border-color:#806973}
#mark-question[aria-pressed=true]{background:#622b45;color:#fff;border-color:#622b45}
#mark-question:disabled{background:#eee8e4;color:#61545a;opacity:1}
#answer{background:#f8eee6;color:#30232b;border-color:#806973}
#next,.results-actions .primary,.quiz-head{background:#622b45;color:#fff}
.quiz-head small{color:#fff}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #164b70;outline-offset:2px}

/* ===== SHIRUNOERA brand 2026-12 (round 2: study page) — 墨・紙・灰・罫。この層が最終値。 ===== */
:root{--sumi:#141414;--kami:#F5F2EB;--hai:#6B6760;--kei:#D9D4CB;--white:#FFFDF8;--edge:#9C978E;--mincho:"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","Noto Serif JP","BIZ UDPMincho",serif;--latin:"Inter","Helvetica Neue",Arial,sans-serif;--wine:var(--sumi);--ink:var(--sumi);--muted:var(--hai);--line:var(--kei);--paper:var(--white);--accent:var(--hai);--serif:var(--mincho)}
body{--wine:var(--sumi);--ink:var(--sumi);--muted:#57534C;background:var(--kami);color:var(--sumi)}
a{color:var(--sumi)}
.site-header{background:var(--kami);border-top:0;border-bottom:1px solid var(--kei)}
.brand{line-height:0}.brand img{display:block;width:clamp(150px,22vw,200px);height:auto}
.home-link{color:var(--sumi)}
.hero-strip{background:var(--kami);color:var(--sumi);border-bottom:1px solid var(--kei)}
.hero-strip small{color:var(--hai)}.hero-strip h1{font-family:var(--mincho)}
.tag{color:var(--hai)}
.card,.results-card,.video-card,#quiz,#selector{background:var(--white);border-color:var(--kei);box-shadow:none}
#selector h2,.results-card h2{font-family:var(--mincho);color:var(--sumi)}
#selector button,#mark-question,.quiz-nav button{background:var(--white);color:var(--sumi);border-color:var(--edge)}
#selector button:hover{background:var(--kami)}
#selector button[aria-pressed="true"],#mark-question[aria-pressed=true]{background:var(--sumi);color:var(--kami);border-color:var(--sumi)}
#mark-question:disabled{background:#E7E3DB;color:#57534C}
.quiz-head{background:var(--sumi);color:var(--kami)}.quiz-head small{color:#C9C4BA;font-family:var(--latin)}
.quiz-question-label,#question-priority{color:var(--sumi)}
#progress{color:#57534C}
#question{color:var(--sumi);border-left-color:var(--sumi)}#question.has-passage{font-weight:400;font-size:inherit;border-left:0;padding-left:0}#question .q-passage{background:var(--white,#FFFDF8);border:1px solid var(--kei,#D9D4CB);padding:14px 16px 16px;margin:0}#question .q-body{margin:6px 0 0;font-weight:400;font-size:clamp(16px,1.9vw,18px);line-height:1.95;white-space:pre-line;color:var(--sumi,#141414)}#question .q-ask{margin:18px 0 0;padding-left:14px;border-left:3px solid var(--sumi,#141414);font-weight:650;font-size:clamp(18px,2.3vw,22px);line-height:1.7}#question .q-label{display:block;font:600 11px/1.4 "Inter",system-ui,sans-serif;letter-spacing:.12em;color:var(--hai,#6B6760)}#question .q-ask .q-label{margin-bottom:4px}

#choices button{background:var(--white);color:var(--sumi);border-color:var(--edge)}
#choices button:hover:not(:disabled){background:var(--kami);border-color:var(--sumi)}
#choices button.ok{background:#E3EFE6;color:#173E27;border-color:#2A6A4F}
#choices button.bad{background:#F7E3DF;color:#7E2A1C;border-color:#B5412F}
#answer{background:var(--kami);color:var(--sumi);border-color:var(--edge)}
#answer strong{color:var(--sumi)}
#next,.results-actions .primary,.results-actions .primary:hover{background:var(--sumi);color:var(--kami);border-color:var(--sumi)}
.results-actions button,.results-actions a{background:var(--white);color:var(--sumi);border-color:var(--sumi)}
@media(max-width:620px){.results-actions button,.results-actions a{width:100%;text-align:center}}
.results-eyebrow{color:var(--hai)}
#result-review{margin:20px 0 0;text-align:left;border-top:1px solid var(--kei)}#result-review h3{font-size:15px;margin:16px 0 4px}#result-review details{border-bottom:1px solid var(--kei)}#result-review summary{cursor:pointer;padding:12px 2px;min-height:44px;font-size:15px;font-weight:600;line-height:1.6;overflow-wrap:anywhere}#result-review details p{margin:0 0 12px;padding:0 2px;font-size:15px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}#result-review .kind{font-size:12px;color:#57534C;margin-right:8px}
.result-score{color:var(--sumi);font-family:"Bodoni Moda","Didot","Bodoni 72",Georgia,serif;font-style:normal}
.result-score.jpn-total{font-family:inherit}
.video-card h3{color:var(--sumi)}.video-placeholder{background:var(--kami);color:var(--hai)}
.answer-figure figcaption{color:var(--hai)}.answer-figure img{border-color:var(--kei)}
.social-range label{border-color:var(--kei)}
footer{background:var(--sumi);color:var(--kami);font-family:var(--latin);letter-spacing:.12em;margin-top:24px}
#skip-question{background:var(--white);color:var(--sumi);border-color:var(--edge)}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #1F3F73;outline-offset:2px}
/* 2026-12-31 解いている間と結果では、上の見出しを画面から外して問題を上に出す（読み上げには残す） */
body:has(#quiz:not([hidden])) .hero-strip,body:has(#results:not([hidden])) .hero-strip{position:absolute;width:1px;height:1px;min-height:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%)}
#progress-bar{height:4px;background:var(--kei)}#progress-bar i{display:block;height:100%;width:0;background:var(--sumi);transition:width .2s}
/* 正誤を色だけで伝えない */
#choices button.ok::after,#choices button.bad::after{margin-left:auto;padding-left:10px;flex:none;font-size:13px;font-weight:700}
#choices button.ok::after{content:"✓ 正解"}#choices button.bad::after{content:"✕ 選んだ答え"}
@media(prefers-reduced-motion:reduce){#progress-bar i{transition:none}}
.foot-about{display:flex;width:fit-content;align-items:center;min-height:44px;margin:0 auto;color:inherit;font-size:13px;letter-spacing:.02em;text-decoration:none}.foot-about:hover{text-decoration:underline}.home-link{display:inline-flex;align-items:center;min-height:44px}
/* 最小12px、教科の選択は列をそろえる（2027-01-01） */
.hero-strip small,.tag,.quiz-nav button,#question .q-label,#quiz-subject{font-size:12px}#subjects{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:10px}#selector #subjects button{margin:0;padding-inline:8px}@media(max-width:620px){.header-inner{padding-block:5px}}</style></head><body><header class="site-header"><div class="header-inner"><a class="brand" href="/" aria-label="SHIRUNOERA 総合ホーム"><img src="/assets/brand/wordmark.svg" alt="SHIRUNOERA" width="200" height="21"></a><a href="/high-school" class="home-link">高校受験へ戻る</a></div></header><div class="hero-strip"><small>高校受験</small><h1>一問一答で、知識を確かに。</h1></div>
  <main>  <section id="selector" class="card"><h2>教科を選ぶ</h2><p id="mode-empty" class="muted" role="status" hidden></p><div id="subjects"></div><div id="units" hidden><h3 id="unit-title">単元を選ぶ</h3><div id="unit-buttons"></div></div><p id="empty" class="muted" hidden>現在、公開できる問題はありません。監査完了後に追加されます。</p></section>
  <section id="quiz" class="card" hidden><div class="quiz-head"><strong>一問一答</strong><small id="quiz-subject"></small></div><div id="progress-bar" aria-hidden="true"><i></i></div><div class="quiz-inner"><div class="quiz-nav"><button id="back" type="button">← 教科・単元を選び直す</button><p id="progress" class="muted"></p></div><p id="basic-block-note" class="muted" role="status" hidden></p><div class="question-tools"><div class="quiz-question-label">問題 <span id="question-priority" class="priority-label"></span></div><button id="mark-question" type="button" aria-pressed="false">☆ チェック</button></div><p id="mark-status" role="status"></p><h2 id="question"></h2><div id="choices"></div><button id="skip-question" type="button">わからない・スキップ</button><div id="answer" role="status" aria-live="polite"></div><button id="next" hidden>次の問題へ</button></div></section><section id="results" class="results-card" hidden aria-live="polite"><div class="results-eyebrow">学習の振り返り</div><h2>今回の学習結果</h2><div id="result-score" class="result-score"></div><p id="result-detail"></p><p id="result-accuracy" class="muted" hidden></p><p id="result-unit" class="muted" hidden></p><p id="result-mistakes" class="summary-note"></p><div class="results-actions"><button type="button" id="review-wrong">間違えた問題を復習</button><button type="button" id="review-skipped" hidden>飛ばした問題を復習</button><button type="button" id="retry-all">同じ問題をもう一度</button><a id="return-guide" hidden>この単元の解説に戻る</a><a id="return-home" class="primary" href="/high-school#history">学習記録へ戻る</a></div><div id="result-review" hidden></div></section><section id="unit-video" class="video-card" hidden><h3>単元別 解説動画</h3><p id="video-unit"></p><a id="video-link" rel="noopener noreferrer" target="_blank">解説動画を見る ↗</a></section>
  </main><footer><a class="foot-about" href="/about.html">運営者情報・お問い合わせ</a>© SHIRUNOERA</footer>
  <script>const questions=${json};const socialOrder=${JSON.stringify(SOCIAL_CHAPTER_ORDER)};const unitSets=${JSON.stringify(Object.hasOwn(UNIT_PRACTICE_SETS,unitSetId)?{[unitSetId]:UNIT_PRACTICE_SETS[unitSetId]}:{})};const explanationById=Object.create(null);let explanationsReady=false,pendingAnswer=null;window.__shirunoeraExplanations=list=>{if(explanationsReady||!Array.isArray(list))return;list.forEach((t,i)=>{if(typeof t==="string"&&t&&questions[i])explanationById[questions[i].id]=t});explanationsReady=true;const wait=pendingAnswer;pendingAnswer=null;if(wait&&el("answer").dataset.qid===wait[0].id)renderAnswer(wait[0],wait[1])};let selected=[],current=0,score=0,sessionAnswers=[],sessionBase=[],sessionSkipped=[],sessionPreserveOrder=false,sessionBasicBlocks=false;
  const el=id=>document.getElementById(id);

function readModeData(key,field){
  try{const raw=localStorage.getItem(key);if(raw===null)return Object.create(null);
    const data=JSON.parse(raw);return data?.schema===1&&data[field]&&typeof data[field]==="object"&&!Array.isArray(data[field])?data[field]:null;
  }catch(e){return null}
}
function modeData(mode){
  if(mode==="marked")return readModeData("shirunoera.bookmarks.v1","items");
  if(mode==="wrong"||mode==="unseen")return readModeData("shirunoera.learning.v1","answers");
  return Object.create(null)
}
function modeMatch(q,mode,data){
  if(mode==="normal")return true;
  if(data===null)return false;
  const past=Object.hasOwn(data,q.id)?data[q.id]:null;
  if(mode==="wrong")return past?.correct===false;
  if(mode==="unseen")return typeof past?.correct!=="boolean";
  if(mode==="marked")return past===true;
  return false
}

  function renderBookmark(q){
    const btn=el("mark-question"),items=modeData("marked");
    const marked=items!==null&&Object.hasOwn(items,q.id)&&items[q.id]===true;
    btn.disabled=items===null;btn.setAttribute("aria-pressed",String(marked));
    btn.textContent=marked?"✓ チェック済み":"☆ チェック";
    btn.title=items===null?"この端末のチェック記録を読み取れません":"復習したい問題を保存・解除";
  }
  el("mark-question").onclick=()=>{
    const q=selected[current],items=modeData("marked");if(!q||items===null)return;
    const next=Object.assign(Object.create(null),items);
    if(next[q.id]===true)delete next[q.id];else next[q.id]=true;
    try{localStorage.setItem("shirunoera.bookmarks.v1",JSON.stringify({schema:1,items:next}));renderBookmark(q);el("mark-status").textContent=""}
    catch(e){el("mark-status").textContent="チェックを保存できませんでした。"}
  };
  function saveLearningAnswer(q,correct){
    try{
      const key="shirunoera.learning.v1";
      const raw=localStorage.getItem(key);
      const data=raw===null?{schema:1,answers:{}}:JSON.parse(raw);
      // If storage belongs to an unfamiliar schema, do not overwrite it.
      if(!data||data.schema!==1||!data.answers||typeof data.answers!=="object"||Array.isArray(data.answers))return;
      const answers=data.answers;
      const old=answers[q.id];
      const now=new Date().toISOString();
      const previousAttempts=Number.isSafeInteger(old?.attempts)&&old.attempts>0?old.attempts:0;
      // Historical rows lack the original result. Never guess their first attempt.
      const firstCorrect=typeof old?.firstCorrect==="boolean"?old.firstCorrect:(old?null:correct);
      const firstAnswered=typeof old?.firstAnswered==="string"?old.firstAnswered:(old?null:now);
      answers[q.id]={subject:q.subject,major:q.field_name,minor:q.topic_name,correct,
        attempts:previousAttempts+1,firstCorrect,firstAnswered,lastAnswered:now};
      localStorage.setItem(key,JSON.stringify(data));
    }catch(e){/* storage unavailable: keep quiz usable without changing prior records */}
  }
  const subjectOrder=["社会","理科","英語","国語","数学"];
  const groups=[...new Set(questions.map(q=>q.subject))].sort((a,b)=>{const x=subjectOrder.indexOf(a),y=subjectOrder.indexOf(b);return (x<0?99:x)-(y<0?99:y)});
  function clear(node){node.replaceChildren()}
  function makeButton(label,callback){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=callback;return b}
  function publicUnitLabel(subject,unit){return subject==="国語"&&unit==="過去問実出題漢字"?"入試漢字・過去問参考演習":unit}
  function chooseSubject(subject){el("units").hidden=false;el("unit-title").textContent=subject+"｜単元を選ぶ";
    const container=el("unit-buttons");clear(container);
    const subset=questions.filter(q=>q.subject===subject);
    if(subject==="社会"){
      const fields=["地理","歴史","公民"].filter(f=>subset.some(q=>q.field_name===f));
      container.appendChild(makeButton("社会すべて（"+subset.length+"問）",()=>begin(subset)));
      for(const field of fields){const pool=subset.filter(q=>q.field_name===field);container.appendChild(makeButton(field+"（"+pool.length+"問）",()=>chooseSocialField(field,pool)))}
      return;
    }
    if(subject==="国語"){
      const groups=new Map();
      for(const q of subset){const key=JSON.stringify([q.display_major||q.field_name,q.display_minor||q.topic_name]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q)}
      container.appendChild(makeButton("すべての単元（"+subset.length+"問）",()=>begin(subset)));
      for(const [key,list] of groups)container.appendChild(makeButton(JSON.parse(key).map((part,i)=>i===1?publicUnitLabel(subject,part):part).join(" / ")+"（"+list.length+"問）",()=>(list.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="小説・物語")||list.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="説明文・論説文")||list.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="資料読解")||list.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="詩・短歌・俳句")||list.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="語彙"&&(q.display_minor||q.topic_name)==="慣用句"))?begin(balanceFiveQuestionBlocks(list,3),true,3):begin(list)));
      return;
    }
    if(subject==="理科"){
      const smr=subset.filter(q=>q.science_display_major==="生命"&&q.science_display_minor==="刺激と反応");
      const others=subset.filter(q=>!smr.includes(q));
      container.appendChild(makeButton("すべての単元（"+subset.length+"問）",()=>begin(subset)));
      if(smr.length)container.appendChild(makeButton("刺激と反応（"+smr.length+"問）",()=>begin(balanceFiveQuestionBlocks(smr,3),true,3)));
      const units=[...new Set(others.map(q=>q.topic_name||q.unit||"総合"))];
      for(const unit of units){const list=others.filter(q=>(q.topic_name||q.unit||"総合")===unit);container.appendChild(makeButton(unit+"（"+list.length+"問）",()=>begin(list)))}
      return;
    }
    const units=[...new Set(subset.map(q=>q.topic_name||q.unit||"総合"))];
    container.appendChild(makeButton("すべての単元（"+subset.length+"問）",()=>begin(subset)));
    for(const unit of units){const list=subset.filter(q=>(q.topic_name||q.unit||"総合")===unit);container.appendChild(makeButton(unit+"（"+list.length+"問）",()=>begin(list)))}
  }

// BEGIN SOCIAL SECTION MODEL
function socialSectionKey(q){return JSON.stringify([q.display_chapter||"その他（分類確認中）",q.display_section||"分類確認中"])}
// Legacy links for the reviewed regional IDs only.
const SOCIAL_REGIONAL_LEGACY={"SC-SOC-GEO-GAP13-000014":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000012":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000014":["日本の諸地域","四国地方"],"SC-SOC-GEO-GAP18-000044":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000015":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000006":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000009":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000010":["日本の諸地域","中国地方"],"SC-SOC-GEO-GAP18-000034":["日本の地域的特色","自然環境"],"SC-SOC-GAP49-000011":["日本の諸地域","四国地方"],"SC-SOC-GEO-000310":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000059":["日本の諸地域","中国地方"],"SC-SOC-GEO-GAP16-000007":["日本の諸地域","四国地方"],"SC-SOC-GEO-GAP16-000006":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000008":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000013":["日本の諸地域","四国地方"]};
const SOCIAL_CONSOLIDATED_LEGACY={"SC-SOC-GAP49-000007":[["日本の諸地域","中国地方"],["日本の諸地域","中国・四国地方"]],"SC-SOC-GEO-GAP16-000009":[["日本の諸地域","沖縄地方"],["日本の諸地域","九州地方"]],"SC-SOC-GAP49-000017":[["日本の諸地域","沖縄地方"],["日本の諸地域","九州地方"]],"SC-SOC-GEO-000244":[["世界と日本の姿","地理の基礎"],["世界の諸地域","人口と社会"]],"SC-SOC-GEO-000064":[["世界と日本の姿","地理の基礎"],["世界と日本の姿","世界の姿"]]};
function socialLegacySection(q){
  if(q.field_name==="歴史"&&q.display_chapter==="二つの世界大戦"){
    if(q.display_section==="世界恐慌と戦争への道")return ["SHR-HS-HIS-20261129-SHO-001","SHR-HS-HIS-20261129-SHO-002","SHR-HS-HIS-20261129-SHO-003","SHR-HS-HIS-20261129-SHO-004","SHR-HS-HIS-20261129-SHO-005","SHR-HS-HIS-20261129-SHO-008","SHR-HS-HIS-20261129-SHO-009","SHR-HS-HIS-20261129-SHO-010","SHR-HS-HIS-20261129-SHO-015","SHR-HS-HIS-20261129-SHO-020"].includes(q.id)?["二つの世界大戦","昭和戦前・戦中"]:["二つの世界大戦","昭和戦前"];
    if(q.display_section==="日中戦争と第二次世界大戦")return ["二つの世界大戦","昭和戦前・戦中"];
  }
  if(q.field_name==="歴史"&&q.display_chapter==="原始・古代"&&q.display_section==="律令国家の成立と大陸交流")return ["原始・古代","飛鳥〜奈良時代"];
  const moved=Object.hasOwn(SOCIAL_CONSOLIDATED_LEGACY,q.id)?SOCIAL_CONSOLIDATED_LEGACY[q.id]:null;
  if(moved&&q.display_chapter===moved[1][0]&&q.display_section===moved[1][1])return moved[0];
  return q.display_section==="中国・四国地方"&&q.display_chapter==="日本の諸地域"&&Object.hasOwn(SOCIAL_REGIONAL_LEGACY,q.id)?SOCIAL_REGIONAL_LEGACY[q.id]:null;
}
function socialRangeMatch(q,sections,chapters,legacyMinor){
  const legacy=socialLegacySection(q);
  if(sections.length)return sections.includes(socialSectionKey(q))||(legacy!==null&&sections.includes(JSON.stringify(legacy)));
  if(chapters.length)return chapters.includes("all")||chapters.includes(q.display_chapter||"その他（分類確認中）")||(legacy!==null&&chapters.includes(legacy[0]));
  return legacyMinor==="all"||(q.topic_name||q.minor)===legacyMinor;
}
function sectionGroups(pool,order){
  const map=new Map();
  for(const q of pool){const [chapter,section]=JSON.parse(socialSectionKey(q));if(!map.has(chapter))map.set(chapter,new Map());const m=map.get(chapter);m.set(section,(m.get(section)||0)+1)}
  const rank=(a,list)=>list.includes(a)?list.indexOf(a):999;
  const secOrder=["旧石器時代","古代文明と交流","宗教の成立と交流","縄文時代","弥生時代","古墳時代","飛鳥時代","律令国家の成立と大陸交流","奈良時代","平安時代","原始・古代のまとめ","鎌倉時代","室町時代","戦国時代","安土桃山時代","江戸幕府の成立と対外関係","江戸の産業・社会・文化","江戸幕府の改革と社会の変化","江戸時代","欧米の近代化","欧米の進出とアジア","幕末・開国","明治維新","立憲国家の成立と近代化","日清・日露戦争と帝国主義","明治時代","第一次世界大戦と国際秩序","大正時代","世界恐慌と戦争への道","日中戦争と第二次世界大戦","戦後の日本","高度経済成長","分類確認中"];
  return [...map].sort((a,b)=>rank(a[0],order)-rank(b[0],order)||a[0].localeCompare(b[0],"ja")).map(([chapter,m])=>[chapter,[...m].sort((a,b)=>rank(a[0],secOrder)-rank(b[0],secOrder)||a[0].localeCompare(b[0],"ja"))]);
}
// END SOCIAL SECTION MODEL
function renderSocialRange(container,pool,order,onChange,initial=true){
  const groups=sectionGroups(pool,order),leaves=[],parents=[];
  const btn=(text,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=fn;return b};
  const label=(text,input)=>{const l=document.createElement("label");l.append(input,document.createTextNode(text));return l};
  const refresh=()=>{for(const [parent,children] of parents){const n=children.filter(x=>x.checked).length;parent.checked=n===children.length;parent.indeterminate=n>0&&n<children.length}onChange()};
  const setAll=value=>{for(const x of leaves)x.checked=value;refresh()};
  container.append(btn("すべて選択",()=>setAll(true)),btn("選択を解除",()=>setAll(false)));
  for(const [chapter,sections] of groups){
    const block=document.createElement("div");block.className="social-chapter";
    const parent=document.createElement("input");parent.type="checkbox";
    block.append(label(chapter+"（"+sections.reduce((n,x)=>n+x[1],0)+"問）",parent));
    const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent="小単元を選ぶ";details.append(summary);const children=[];
    for(const [section,count] of sections){const c=document.createElement("input");c.type="checkbox";c.value=JSON.stringify([chapter,section]);c.className="social-section-choice";c.checked=initial;c.onchange=refresh;children.push(c);leaves.push(c);details.append(label(section+"（"+count+"問）",c))}
    parents.push([parent,children]);parent.onchange=()=>{children.forEach(c=>c.checked=parent.checked);refresh()};block.append(details);container.append(block);
  }
  refresh();
}
  function chooseSocialField(field,pool){
    const container=el("unit-buttons");clear(container);el("unit-title").textContent="社会 / "+field+"｜単元・テスト範囲を選ぶ";
    container.appendChild(makeButton("← 分野を選び直す",()=>chooseSubject("社会")));
    const range=document.createElement("div");range.className="social-range";
    const status=document.createElement("p");status.setAttribute("aria-live","polite");
    const selectedSections=()=>[...range.querySelectorAll(".social-section-choice:checked")].map(c=>c.value);
    const selectedPool=()=>{const keys=new Set(selectedSections());return pool.filter(q=>keys.has(socialSectionKey(q)))};
    const start=makeButton("選択した範囲で開始",()=>{const items=selectedPool();const migrated=items.length>0&&(items.every(q=>q.subject==="社会"&&q.social_reg_scope===true)||items.every(q=>q.subject==="社会"&&q.social_loc_scope===true)||items.every(q=>q.subject==="社会"&&q.social_bas_scope===true)||items.every(q=>q.subject==="社会"&&q.social_sur_scope===true)||items.every(q=>q.subject==="社会"&&q.social_cul_scope===true)||items.every(q=>q.subject==="社会"&&q.social_frm_scope===true));begin(migrated?balanceFiveQuestionBlocks(items,3):items,migrated,migrated?3:false)});
    const refresh=()=>{const n=selectedPool().length;status.textContent="選択中："+n+"問";start.disabled=!n};
    container.append(range,status,start);renderSocialRange(range,pool,socialOrder[field]||[],refresh,false);
  }
  function begin(items,preserveOrder=false,basicBlocks=false,review=""){if(!items.length)return;hideGuideReturn();reviewKind=review;sessionPreserveOrder=preserveOrder;sessionBasicBlocks=basicBlocks;selected=preserveOrder?items.slice():items.slice().sort((a,b)=>(b.priority||0)-(a.priority||0));const note=el("basic-block-note");note.hidden=true;note.textContent="";if(basicBlocks){const requiredPriority=basicBlocks===3?3:1;const total=Math.floor(selected.length/5);let covered=0;for(let i=0;i<total*5;i+=5)if(selected.slice(i,i+5).some(q=>q.priority===requiredPriority))covered++;if(covered<total){note.textContent=(requiredPriority===3?"最重要問題（★★★）":"基本問題（★1）")+"の候補が限られるため、5問ずつの"+total+"組中"+covered+"組に配置しています。";note.hidden=false}}sessionBase=selected.slice();sessionAnswers=[];sessionSkipped=[];current=0;score=0;el("results").hidden=true;el("selector").hidden=true;el("quiz").hidden=false;show()}
  let verifiedGuideOrigin=null;
  function hideGuideReturn(){const link=el("return-guide");link.hidden=true;link.removeAttribute("href")}
  async function refreshGuideReturn(){
    hideGuideReturn();
    const unitId=params.getAll("unit_set").length===1?params.get("unit_set"):"",unitPage=Object.hasOwn(unitSets,unitId)?unitSets[unitId]:null;
    if(unitPage){if(params.getAll("subject").length===1&&params.get("subject")===unitPage.subject&&selected.length&&selected.every(q=>unitPage.ids.includes(q.id))){const link=el("return-guide");link.textContent="単元ページに戻る";link.href="/study-guides.html?"+new URLSearchParams({id:unitId});link.hidden=false}return}
    const single=(key,value)=>params.getAll(key).length===1&&params.get(key)===value;
    if(!single("from","configure")||!single("mode","normal")||params.getAll("subject").length!==1||params.getAll("guide_id").length!==1||params.getAll("range").length!==1)return;
    const id=params.get("guide_id"),guideSubject=params.get("subject"),japaneseGuide=guideSubject==="国語"&&single("classification","jp-v2"),formalUnit=/^SHR-JHS-U-[A-Z]+-[0-9]{3}$/.test(id)&&(japaneseGuide||(guideSubject!=="国語"&&!params.has("classification")));
    if(!formalUnit&&!(japaneseGuide&&/^JPN-[0-9]{3}$/.test(id)))return;
    let range;try{range=JSON.parse(params.get("range"))}catch{return}
    if(!Array.isArray(range)||range.length!==(guideSubject==="社会"?3:2)||range.some(v=>typeof v!=="string"||!v))return;
    const snapshot=selected;
    if(!snapshot.length||!(match=>snapshot.every(q=>q.subject===guideSubject&&match(q)))(rangeMatcher(guideSubject,[range],japaneseGuide?"jp-v2":"")))return;
    const key=JSON.stringify([id,range]);
    try{
      if(verifiedGuideOrigin!==key){
        const response=await fetch("/assets/editorial/guides-v2.json",{cache:"no-store",signal:AbortSignal.timeout(5000)});
        if(!response.ok)return;
        const data=await response.json();
        if(!Array.isArray(data?.guides))return;
        const matches=data.guides.filter(g=>g?.id===id);
        if(matches.length!==1||matches[0].subject!==guideSubject||JSON.stringify(matches[0].path)!==JSON.stringify(range))return;
        verifiedGuideOrigin=key;
      }
      if(selected!==snapshot||el("results").hidden)return;
      const link=el("return-guide");if(formalUnit)link.textContent="単元ページに戻る";link.href="/study-guides.html?"+new URLSearchParams({id});link.hidden=false;
    }catch{/* Optional navigation must not interrupt results or review. */}
  }
  // 間違えた問題と飛ばした問題を、結果画面でそのまま見直せるようにする（2026-12-25）。
  function renderReview(){
    const box=el("result-review"),wrong=new Set(sessionAnswers.filter(x=>!x.correct).map(x=>x.id)),skip=new Set(sessionSkipped),items=selected.filter(q=>wrong.has(q.id)||skip.has(q.id));
    box.replaceChildren();box.hidden=!items.length;if(!items.length)return;
    const title=document.createElement("h3");title.textContent="見直し（押すと正解と解説が出ます）";box.append(title);
    for(const q of items){
      const d=document.createElement("details"),s=document.createElement("summary"),kind=document.createElement("span"),text=String(q.q||""),i=text.lastIndexOf("【設問】");
      kind.className="kind";kind.textContent=wrong.has(q.id)?"間違い":"スキップ";s.append(kind,document.createTextNode(q.subject==="国語"&&i>0&&text.slice(i+4).trim()?text.slice(i+4).trim():text));
      const a=document.createElement("p"),strong=document.createElement("strong");strong.textContent="正解："+q.answer;a.append(strong);d.append(s,a);
      const ex=q.ex||explanationById[q.id];if(ex){const p=document.createElement("p");p.textContent=ex;d.append(p)}
      box.append(d);
    }
  }
  function showResults(){renderReview();el("quiz").hidden=true;el("unit-video").hidden=true;el("results").hidden=false;const total=sessionAnswers.length;const wrong=sessionAnswers.filter(x=>!x.correct);const skipped=sessionSkipped.length;const pct=total?Math.round(score/total*100):null;const japanese=selected.length>0&&selected.every(q=>q.subject==="国語");el("result-score").classList.toggle("jpn-total",japanese);const accuracy=el("result-accuracy");accuracy.hidden=false;accuracy.textContent="";
    if(japanese){el("result-score").textContent=total?"全"+selected.length+"問中 "+score+"問正解":"全"+selected.length+"問・未回答";el("result-detail").replaceChildren(...["正解 "+score+"問","間違い "+wrong.length+"問","スキップ "+skipped+"問"].flatMap((t,i)=>{const part=document.createElement("span");part.style.whiteSpace="nowrap";part.textContent=t;return i?["　・　",part]:[part]}));accuracy.textContent=total?"回答した"+total+"問の正答率："+pct+"%":"回答した問題がないため正答率なし"}
    else{el("result-score").textContent=total?"全"+selected.length+"問中 "+score+"問正解":"全"+selected.length+"問・未回答";el("result-detail").replaceChildren(...["正解 "+score+"問","間違い "+wrong.length+"問","スキップ "+skipped+"問"].flatMap((t,i)=>{const part=document.createElement("span");part.style.whiteSpace="nowrap";part.textContent=t;return i?["　・　",part]:[part]}));accuracy.textContent=total?"回答した"+total+"問の正答率："+pct+"%":"回答した問題がないため正答率なし"}
    // 単元名（2026-12-20）：1単元なら名前を、複数なら数を出す。
    const unitSetId=params.getAll("unit_set").length===1?params.get("unit_set"):"",unitSet=Object.hasOwn(unitSets,unitSetId)&&params.getAll("subject").length===1&&params.get("subject")===unitSets[unitSetId].subject&&selected.length&&selected.every(q=>unitSets[unitSetId].ids.includes(q.id))?unitSets[unitSetId]:null;
    const units=unitSet?[unitSet.name]:[...new Set(selected.map(q=>q.display_section||q.topic_name).filter(Boolean))];const unitLine=el("result-unit");unitLine.textContent=units.length===1?"単元："+units[0]:units.length>1?"単元："+units.length+"単元から出題":"";unitLine.hidden=!units.length;
    // いちばん目立つボタンは、次にやるべきこと（間違い→飛ばし→学習記録）にする（2026-12-20）。
    el("review-wrong").classList.toggle("primary",wrong.length>0);el("review-skipped").classList.toggle("primary",!wrong.length&&skipped>0);el("return-home").classList.toggle("primary",!wrong.length&&!skipped);el("result-mistakes").textContent=skipped?"飛ばした問題は未回答のままです。復習できます。":wrong.length?"間違えた問題から復習できます。":"全問正解！次は別の単元にも挑戦しましょう。";el("review-wrong").hidden=wrong.length===0;el("review-skipped").hidden=skipped===0;window.scrollTo(0,0);void refreshGuideReturn()}
  el("review-wrong").onclick=()=>{const wrongIds=new Set(sessionAnswers.filter(x=>!x.correct).map(x=>x.id));begin(selected.filter(q=>wrongIds.has(q.id)),false,false,"間違えた問題")};
  el("review-skipped").onclick=()=>{const ids=new Set(sessionSkipped);begin(selected.filter(q=>ids.has(q.id)),false,false,"飛ばした問題")};
  el("retry-all").onclick=()=>begin(sessionBase,sessionPreserveOrder,sessionBasicBlocks);
  let reviewKind="";
  // 復習中は「復習」と分かるようにし、選択肢の並びを変えて位置で覚えないようにする（2026-12-20）。
  function renderProgress(){el("progress").textContent=(reviewKind?"復習（"+reviewKind+"）　":"")+(current+1)+" / "+selected.length+" 問　・　正解 "+score+" 問";document.querySelector("#progress-bar i").style.width=(current+1)/selected.length*100+"%"}
  function shuffled(list){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  // 回答後、解説と「次へ」が画面に入るように少しだけスクロールする（2026-12-20）。
  function revealNext(){const next=el("next");if(next.hidden)return;const r=next.getBoundingClientRect(),room=window.innerHeight-12;if(r.bottom<=room)return;const smooth=!window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.scrollBy({top:r.bottom-room,behavior:smooth?"smooth":"auto"})}
  // 国語の長文（【設問】で本文と設問が分かれている問題）は、本文を通常の太さ、設問だけを強調して表示する（2026-12-19）。
  function renderQuestionText(box,q){
    const text=String(q.q||""),i=text.lastIndexOf("【設問】");
    box.classList.remove("has-passage");box.style.whiteSpace=q.english_data_scope===true?"pre-wrap":"";
    if(q.subject!=="国語"||i<=0||!text.slice(i+4).trim()){box.textContent=text;return}
    let body=text.slice(0,i).trim(),label="本文";const m=body.match(/^【([^】]{1,12})】/);if(m){label=m[1];body=body.slice(m[0].length).trim()}
    const passage=document.createElement("div");passage.className="q-passage";
    const tag=document.createElement("span");tag.className="q-label";tag.textContent=label;
    const p=document.createElement("p");p.className="q-body";p.textContent=body;passage.append(tag,p);
    const ask=document.createElement("p");ask.className="q-ask";
    const tag2=document.createElement("span");tag2.className="q-label";tag2.textContent="設問";
    ask.append(tag2,document.createTextNode(text.slice(i+4).trim()));
    box.classList.add("has-passage");box.replaceChildren(passage,ask);
  }
  function show(){const q=selected[current];el("quiz-subject").textContent=q.subject;renderBookmark(q);el("mark-status").textContent="";el("unit-video").hidden=!q.video_url;el("video-unit").textContent=q.subject+" / "+(q.science_display_major||q.display_major||q.field_name)+" / "+publicUnitLabel(q.subject,q.science_display_minor||q.display_minor||q.display_section||q.topic_name);if(q.video_url)el("video-link").href=q.video_url;else el("video-link").removeAttribute("href");renderProgress();renderQuestionText(el("question"),q);const priorityLabel=q.subject==="国語"?"学習優先度（暫定）":"重要度";el("question-priority").textContent=q.priority?priorityLabel+" "+"★".repeat(q.priority):priorityLabel+" 未評価";
    clear(el("choices"));el("answer").textContent="";el("next").hidden=true;el("skip-question").hidden=false;
    (reviewKind?shuffled(q.options):q.options).forEach((option,i)=>{const b=makeButton(String.fromCharCode(65+i)+". "+option,()=>{const correct=option===q.answer;if(correct){score++;renderProgress()}sessionAnswers.push({id:q.id,correct});saveLearningAnswer(q,correct);el("skip-question").hidden=true;
      for(const c of el("choices").children){c.disabled=true;if(c.dataset.value===q.answer)c.classList.add("ok")}
      if(!correct)b.classList.add("bad");renderAnswer(q,correct?"✓ 正解":"✕ 不正解");
      el("next").hidden=false;el("next").textContent=current===selected.length-1?"結果を見る":"次の問題へ";revealNext()});
      b.dataset.value=option;el("choices").appendChild(b)})}
  function advance(){if(current===selected.length-1){showResults()}else{current++;show()}}
  function renderAnswer(q,label){const panel=el("answer");panel.replaceChildren();panel.dataset.qid=q.id;const headline=document.createElement("strong");headline.textContent=label+"　正解："+q.answer;panel.append(headline);const ex=q.ex||explanationById[q.id];if(ex){const detail=document.createElement("div");detail.textContent=ex;detail.style.marginTop="10px";panel.append(detail)}else if(!explanationsReady){const wait=document.createElement("div");wait.className="muted";wait.textContent="解説を読み込み中…";wait.style.marginTop="10px";panel.append(wait);pendingAnswer=[q,label]}if(q.answer_image_url){const fig=document.createElement("figure");fig.className="answer-figure";const image=document.createElement("img");image.src=q.answer_image_url;image.alt=q.answer_image_alt;image.width=q.answer_image_width||640;image.height=q.answer_image_height||460;const caption=document.createElement("figcaption");caption.textContent=q.answer_image_caption||"SHIRUNOERA 作成・解説用模式図";image.addEventListener("error",()=>fig.remove(),{once:true});fig.append(image,caption);panel.append(fig)}}
  el("skip-question").onclick=()=>{if(el("quiz").hidden||el("skip-question").hidden)return;const q=selected[current];if(!q)return;sessionSkipped.push(q.id);el("skip-question").hidden=true;for(const c of el("choices").children){c.disabled=true;if(c.dataset.value===q.answer)c.classList.add("ok")}renderAnswer(q,"未回答・スキップ");el("next").hidden=false;el("next").textContent=current===selected.length-1?"結果を見る":"次の問題へ";revealNext()};
  el("next").onclick=advance;
  el("back").onclick=()=>{if((params.get("from")==="configure"||params.has("scope_preview"))&&groups.includes(requested)){location.assign("/high-school?"+new URLSearchParams({subject:requested}));return}el("quiz").hidden=true;el("unit-video").hidden=true;el("results").hidden=true;el("selector").hidden=false};
  if(!groups.length){el("empty").hidden=false}
  for(const subject of groups){const count=questions.filter(q=>q.subject===subject).length;el("subjects").appendChild(makeButton(subject+"（"+count+"問）",()=>chooseSubject(subject)))}
  // Keep fixed-set membership and use each basic item at most once.
  // Spread basic items across consecutive five-question blocks before filling them.
  function balanceFiveQuestionBlocks(items,requiredPriority=1){
    const rank=q=>Number.isInteger(q.priority)?q.priority:0;
    const sorted=items.slice().sort((a,b)=>rank(b)-rank(a));
    const basics=sorted.filter(q=>q.priority===requiredPriority),others=sorted.filter(q=>q.priority!==requiredPriority);
    if(requiredPriority===3){
      // Keep complete five-question blocks contiguous; a remainder must not consume a reserved item.
      const blocks=Array.from({length:Math.ceil(items.length/5)},()=>[]);
      const full=Math.floor(items.length/5);
      for(let i=0;i<full&&basics.length;i++)blocks[i].push(basics.shift());
      const rest=[...others,...basics];
      let at=0;
      for(let i=0;i<blocks.length;i++){
        const size=Math.min(5,items.length-i*5);
        while(blocks[i].length<size)blocks[i].push(rest[at++]);
      }
      return blocks.flatMap(block=>block.sort((a,b)=>rank(b)-rank(a)));
    }
    const blocks=Array.from({length:Math.ceil(items.length/5)},()=>[]);
    for(const block of blocks){if(basics.length)block.push(basics.shift())}
    for(const q of [...others,...basics]){
      const block=blocks.filter(b=>b.length<5).sort((a,b)=>a.length-b.length)[0];
      block.push(q);
    }
    return blocks.flatMap(block=>block.sort((a,b)=>rank(b)-rank(a)));
  }

  // Mix new questions with recent mistakes; avoid always serving the first ten rows.
  function selectQuizQuestions(pool,limit,ensureBasic=false){
    const requiredPriority=ensureBasic===3?3:1;
    let history={};
    try{
      const raw=localStorage.getItem("shirunoera.learning.v1");
      const state=raw?JSON.parse(raw):null;
      if(state?.schema===1&&state.answers&&typeof state.answers==="object"&&!Array.isArray(state.answers))history=state.answers;
    }catch(e){/* quizzes remain usable without browser storage */}
    const incorrect=[],unseen=[],previouslyCorrect=[];
    for(const q of pool){
      const past=history[q.id];
      if(past&&past.correct===false)incorrect.push(q);
      else if(past&&past.correct===true)previouslyCorrect.push(q);
      else unseen.push(q);
    }
    const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a};
    const rank=q=>Number.isInteger(q.priority)?q.priority:0;
    for(const group of [incorrect,unseen,previouslyCorrect])shuffle(group).sort((a,b)=>rank(a)-rank(b));
    const chosen=[];
    // One earlier mistake for roughly every two unattempted items.
    while(chosen.length<limit&&(incorrect.length||unseen.length)){
      const preferred=chosen.length%3===0?incorrect:unseen;
      const alternative=preferred===incorrect?unseen:incorrect;
      chosen.push((preferred.length?preferred:alternative).pop());
    }
    while(chosen.length<limit&&previouslyCorrect.length)chosen.push(previouslyCorrect.pop());
    // Reserve as many distinct basic items as possible for complete five-question blocks.
    // Preserve the history-aware choice, replacing only the minimum number of non-basic items.
    if(ensureBasic&&[5,10,20].includes(limit)&&chosen.length===limit&&(requiredPriority===3||pool.every(q=>q.subject==="国語"))){
      const target=Math.min(limit/5,pool.filter(q=>q.priority===requiredPriority).length);
      let missing=Math.max(0,target-chosen.filter(q=>q.priority===requiredPriority).length);
      const groupOf=q=>history[q.id]?.correct===false?0:history[q.id]?.correct===true?2:1;
      const groups=[incorrect,unseen,previouslyCorrect];
      while(missing>0){
        const candidates=groups.map(group=>group.find(q=>q.priority===requiredPriority)).filter(Boolean);
        const basic=candidates.find(q=>chosen.some(x=>x.priority!==requiredPriority&&groupOf(x)===groupOf(q)))||candidates[0];
        if(!basic)break;
        const counts=[0,0,0];
        for(const q of chosen)counts[groupOf(q)]++;
        const replaceOrder=chosen.map((q,i)=>({q,i,group:groupOf(q)})).filter(x=>x.q.priority!==requiredPriority).sort((a,b)=>
          Number(b.group===groupOf(basic))-Number(a.group===groupOf(basic))||
          Number(b.group===2)-Number(a.group===2)||
          counts[b.group]-counts[a.group]||rank(a.q)-rank(b.q)||b.i-a.i);
        if(!replaceOrder.length)break;
        chosen[replaceOrder[0].i]=basic;
        const group=groups[groupOf(basic)];
        group.splice(group.indexOf(basic),1);
        missing--;
      }
    }
    return shuffle(chosen).sort((a,b)=>rank(b)-rank(a));
  }

  // Explicit range filters are additive, and never fall back to all on malformed input.
  function selectedRangeMatch(q,ranges,japaneseDisplayMode=false){
    if(assignedMode(q,japaneseDisplayMode)){const shown=q.subject==="社会"?[q.unit_path[0],q.display_chapter,q.display_section]:[q.science_display_major||q.display_major,q.science_display_minor||q.display_minor];return ranges.some(prefix=>prefixHit(prefix,q.unit_path)||prefixHit(prefix,shown))}
    if(q.subject==="理科"&&japaneseDisplayMode==="sci-smr-v1"){const path=[q.science_display_major||q.field_name,q.science_display_minor||q.topic_name];return ranges.some(prefix=>Array.isArray(prefix)&&prefix.length>0&&prefix.length<=path.length&&prefix.every((v,i)=>typeof v==="string"&&v===path[i]))}
    const path=q.subject==="社会"?[q.field_name,q.display_chapter||"その他（分類確認中）",q.display_section||"分類確認中"]:[q.field_name,q.topic_name];
    if(q.subject==="数学"&&q.field_name==="数と式"&&q.topic_name==="規則性")path.push((japaneseDisplayMode==="mat-reg-v1"?q.math_display_grade:null)||q.grade||"学年確認中");
    const legacy=q.subject==="社会"?socialLegacySection(q):null;
    if((q.subject==="英語"||q.subject==="数学")&&q.display_major){const shown=[q.display_major,q.display_minor];return ranges.some(prefix=>Array.isArray(prefix)&&prefix.length>0&&[shown,path].some(p=>prefix.length<=p.length&&prefix.every((v,i)=>typeof v==="string"&&v===p[i])))}
    const paths=q.subject==="国語"&&japaneseDisplayMode?[japaneseDisplayMode==="jp-v1"?[q.legacy_display_major||q.display_major||q.field_name,q.legacy_display_minor||q.display_minor||q.topic_name]:[q.display_major||q.field_name,q.display_minor||q.topic_name]]:legacy?[path,[q.field_name,...legacy]]:[path];
    return ranges.some(prefix=>Array.isArray(prefix)&&prefix.length>0&&paths.some(p=>prefix.length<=p.length&&prefix.every((v,i)=>typeof v==="string"&&v===p[i])));
  }
  // 正式単元へ振り分けた問題：いまの行き先だけに出す。古いリンクの範囲に1問も残っていないときだけ、元の分類でも出す。
  function prefixHit(prefix,path){return Array.isArray(prefix)&&prefix.length>0&&prefix.length<=path.length&&prefix.every((v,i)=>typeof v==="string"&&v===path[i])}
  function assignedMode(q,mode){return !!q.unit_path&&(q.subject!=="国語"||mode==="jp-v2")}
  function rangeMatcher(subject,ranges,mode){
    const own=questions.filter(q=>q.subject===subject),emptied=ranges.filter(r=>!own.some(q=>selectedRangeMatch(q,[r],mode)));
    return q=>selectedRangeMatch(q,ranges,mode)||(emptied.length>0&&assignedMode(q,mode)&&emptied.some(r=>prefixHit(r,q.old_path)||(q.subject!=="社会"&&q.subject!=="国語"&&prefixHit(r,[q.field_name,q.topic_name,q.grade]))));
  }
  const params=new URLSearchParams(location.search);
  const requested=params.get("subject");
  if(requested&&groups.includes(requested)){
    chooseSubject(requested);
    const major=params.get("major")||"all",minor=params.get("unit")||"all",count=params.get("count")||"10";
    const chapters=params.getAll("chapter"),sections=params.getAll("section");
    const ranges=params.getAll("range").map(value=>{try{return JSON.parse(value)}catch(e){return null}});
    const mode=params.get("mode")||"normal",data=modeData(mode);
    const ppgRequested=params.getAll("classification").includes("eng-ppg-v1");
    const ppgScope=ppgRequested&&requested==="英語"&&params.getAll("subject").length===1&&params.getAll("classification").length===1&&ranges.length===1&&JSON.stringify(ranges[0])===JSON.stringify(["文法","現在完了進行形","中3"])&&!params.has("practice_set")&&!params.has("scope_preview");
    const angleRequested=params.getAll("classification").includes("mat-angle-v1");
    const angleScope=angleRequested&&requested==="数学"&&params.getAll("subject").length===1&&params.getAll("classification").length===1&&ranges.length===1&&JSON.stringify(ranges[0])===JSON.stringify(["図形","平行線・角","中2"])&&!params.has("practice_set")&&!params.has("scope_preview");
    const engDataRequested=params.getAll("classification").includes("eng-data-v1");
    const engDataScope=engDataRequested&&requested==="英語"&&params.getAll("subject").length===1&&params.getAll("classification").length===1&&ranges.length===1&&JSON.stringify(ranges[0])===JSON.stringify(["長文読解","資料読み取り","中3対策"])&&!params.has("practice_set")&&!params.has("scope_preview");
    const inRange=params.has("range")?rangeMatcher(requested,ranges,["jp-v1","jp-v2","sci-smr-v1","mat-reg-v1"].includes(params.get("classification"))?params.get("classification"):false):null;
    const pool=engDataRequested?(engDataScope?questions.filter(q=>q.subject==="英語"&&[1,2,3].includes(q.english_data_priority)&&modeMatch(q,mode,data)).map(q=>({...q,priority:q.english_data_priority,english_data_scope:true})):[]):angleRequested?(angleScope?questions.filter(q=>q.subject==="数学"&&[1,2,3].includes(q.math_angle_priority)&&modeMatch(q,mode,data)).map(q=>({...q,priority:q.math_angle_priority,math_angle_scope:true})):[]):ppgRequested?(ppgScope?questions.filter(q=>q.subject==="英語"&&[1,2,3].includes(q.english_ppg_priority)&&modeMatch(q,mode,data)).map(q=>({...q,priority:q.english_ppg_priority,english_ppg_scope:true})):[]):questions.filter(q=>modeMatch(q,mode,data)&&q.subject===requested&&!(requested==="数学"&&params.get("classification")==="mat-reg-v1"&&["normal","unseen"].includes(mode)&&q.math_legacy_duplicate)&&(params.has("range")?inRange(q):((major==="all"||q.field_name===major)&&(requested==="社会"?socialRangeMatch(q,sections,chapters,minor):(minor==="all"||q.topic_name===minor)))));
    const limit=count==="all"?pool.length:Math.min(pool.length,["5","10","20"].includes(count)?Number(count):10);
    const fixedReading=requested==="国語"&&mode==="normal"&&count==="all"&&pool.length===30&&["JPN-READ-SET-1","JPN-READ-SET-2"].includes(params.get("practice_set"));
    const basicPolicy=requested==="国語"&&mode==="normal"&&["5","10","20"].includes(count)&&limit===Number(count)&&!params.has("practice_set");
    const longBasic=basicPolicy&&limit>5;
    // Opt-in migrated science scope only; keep legacy subjects and fixed sets unchanged.
    const smrPolicy=requested==="理科"&&mode==="normal"&&pool.length>0&&pool.every(q=>(q.science_display_major==="生命"&&q.science_display_minor==="刺激と反応")||(q.field_name==="生命"&&q.topic_name==="刺激と反応"))&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const mathRegPolicy=requested==="数学"&&mode==="normal"&&pool.length>0&&pool.every(q=>q.subject==="数学"&&q.field_name==="数と式"&&q.topic_name==="規則性")&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const ppgPolicy=ppgScope&&mode==="normal"&&pool.length>0&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const jpnNovelPolicy=requested==="国語"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="小説・物語")&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const jpnArgumentPolicy=requested==="国語"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="説明文・論説文")&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const jpnDataPolicy=requested==="国語"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="資料読解")&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const jpnPoetryPolicy=requested==="国語"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="読解"&&(q.display_minor||q.topic_name)==="詩・短歌・俳句")&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const jpnIdiomPolicy=requested==="国語"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="国語"&&(q.display_major||q.field_name)==="語彙"&&(q.display_minor||q.topic_name)==="慣用句")&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const socialRegPolicy=requested==="社会"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="社会"&&q.social_reg_scope===true)&&(count==="all"||["5","10","20"].includes(count));
    const socialLocPolicy=requested==="社会"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="社会"&&q.social_loc_scope===true)&&(count==="all"||["5","10","20"].includes(count));
    const socialBasPolicy=requested==="社会"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="社会"&&q.social_bas_scope===true)&&(count==="all"||["5","10","20"].includes(count));
    const socialSurPolicy=requested==="社会"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="社会"&&q.social_sur_scope===true)&&(count==="all"||["5","10","20"].includes(count));
    const socialCulPolicy=requested==="社会"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="社会"&&q.social_cul_scope===true)&&(count==="all"||["5","10","20"].includes(count));
    const socialFrmPolicy=requested==="社会"&&mode==="normal"&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.length>0&&pool.every(q=>q.subject==="社会"&&q.social_frm_scope===true)&&(count==="all"||["5","10","20"].includes(count));
    const anglePolicy=angleScope&&mode==="normal"&&pool.length>0&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const engDataPolicy=engDataScope&&mode==="normal"&&pool.length>0&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    // 1つの単元を選んだときは、どの単元でも5問ごとに★★★を1問以上入れる（足りない単元は、ある分だけ入れる）。
    const unitStarPolicy=mode==="normal"&&(ranges.length===1||params.has("unit_set"))&&!params.has("practice_set")&&!params.has("scope_preview")&&pool.some(q=>q.priority===3)&&(count==="all"||(["5","10","20"].includes(count)&&limit===Number(count)));
    const starPolicy=smrPolicy||mathRegPolicy||ppgPolicy||jpnNovelPolicy||jpnArgumentPolicy||jpnDataPolicy||jpnPoetryPolicy||jpnIdiomPolicy||socialRegPolicy||socialLocPolicy||socialBasPolicy||socialSurPolicy||socialCulPolicy||socialFrmPolicy||anglePolicy||engDataPolicy||unitStarPolicy;
    if(limit>0){
      const items=count==="all"?pool:selectQuizQuestions(pool,limit,starPolicy?3:basicPolicy);
      begin(starPolicy?balanceFiveQuestionBlocks(items,3):fixedReading||longBasic?balanceFiveQuestionBlocks(items):items,starPolicy||fixedReading||longBasic,starPolicy?3:longBasic);
    }
    else if(params.has("mode")||params.has("range")||ppgRequested||angleRequested||engDataRequested){el("units").hidden=true;el("subjects").hidden=true;const msg=el("mode-empty");msg.hidden=false;msg.textContent="条件に合う問題がありません。";const a=document.createElement("a");a.href="/high-school?"+new URLSearchParams({subject:requested});a.textContent=" 出題条件を選び直す";msg.append(a)}
  }
  </script><script>window.__shirunoeraExplanations(${explanations})</script></body></html>`;
}

// 公開時に作った完成品（data/delivery/、scripts/build-delivery.mjs）をそのまま渡す（2026-12-24）。
// 1回の表示ごとに約1万問を読み直すと計算時間の上限を超え、エラー1102になることがあるため。
// 完成品がない・条件が少しでも違うときは null を返し、これまでどおりその場で組み立てる。
const DELIVERY_DIR="/data/delivery/";
const DELIVERY_SUBJECTS=Object.freeze({"国語":"jpn","数学":"mat","英語":"eng","理科":"sci","社会":"soc"});
const DELIVERY_TYPES=Object.freeze({html:"text/html",json:"application/json",csv:"text/csv"});
function deliveryFile(url){
  const params=url.searchParams,path=url.pathname;
  if(path==="/api/question-catalog.json")return url.search==="?display=2"?"catalog-2.json":url.search===""?"catalog.json":null;
  if(path==="/api/lesson-counts.json")return "lesson-counts.json";
  if(path==="/api/questions.csv")return "questions.csv";
  if(path==="/api/unit-count.json"){const ids=params.getAll("id");return ids.length===1&&Object.hasOwn(UNIT_PRACTICE_SETS,ids[0])?"count-"+ids[0]+".json":null}
  if(path==="/tf.html"){const subject=params.get("subject")||"";return !subject?"tf-all.html":Object.hasOwn(DELIVERY_SUBJECTS,subject)?"tf-"+DELIVERY_SUBJECTS[subject]+".html":null}
  if(path!=="/study.html"||["scope_preview","practice_set"].some(k=>params.has(k))||params.getAll("classification").some(v=>["eng-data-v1","mat-angle-v1","eng-ppg-v1"].includes(v)))return null;
  if(params.has("unit_set")){try{unitPracticeSet(params,[])}catch(_){return null}return "study-"+params.get("unit_set")+".html"}
  const from=params.getAll("from"),subject=params.getAll("subject");
  return from.length===1&&from[0]==="configure"&&subject.length===1&&Object.hasOwn(DELIVERY_SUBJECTS,subject[0])?"study-"+DELIVERY_SUBJECTS[subject[0]]+".html":"study-all.html";
}
// 1つの単元だけを選んだときの問題ページ（2026-12-25 軽量化）。教科の全問ではなく、その単元に出る可能性のある問題だけを入れる。
// ページ側の範囲の判定は「範囲の最後の名前が、問題の分類のどれかと一致すること」が必ず条件になるので、
// 名前が一致する問題を全部入れておけば、出る問題は全問のページと同じになる（tests/delivery.test.mjs で全単元を確認）。
function rangeFile(url){
  const p=url.searchParams,one=k=>p.getAll(k).length===1?p.get(k):null,subject=one("subject");
  if(url.pathname!=="/study.html"||one("from")!=="configure"||!Object.hasOwn(DELIVERY_SUBJECTS,subject||"")||["unit_set","scope_preview","practice_set","chapter","section"].some(k=>p.has(k))||p.getAll("classification").some(v=>["eng-data-v1","mat-angle-v1","eng-ppg-v1"].includes(v)))return null;
  let range;try{range=JSON.parse(one("range"))}catch(_){return null}
  if(!Array.isArray(range)||range.length<2||range.length>3||range.some(v=>typeof v!=="string"||!v))return null;
  let a=0x811c9dc5,b=0x1000193;for(const c of new TextEncoder().encode(JSON.stringify([subject,...range]))){a=Math.imul(a^c,0x01000193);b=Math.imul(b^c,0x85ebca6b)+c|0}
  return "study-r-"+DELIVERY_SUBJECTS[subject]+"-"+[a,b].map(n=>(n>>>0).toString(16).padStart(8,"0")).join("")+".html";
}
function rangeQuestions(questions,subject,range){
  const name=range.at(-1),names=v=>Array.isArray(v)?v.some(names):v===name;
  return questions.filter(q=>{
    if(q.subject!==subject)return false;
    const {q:_text,ex,answer,options,...rest}=q;
    // 以前の「中国地方」「四国地方」の範囲は、いまの「中国・四国地方」の問題に読みかえられる。
    if(subject==="社会"&&["中国地方","四国地方"].includes(name)&&socialDisplay(q).display_section==="中国・四国地方")return true;
    return [rest,socialDisplay(q),japaneseDisplay(q),englishMathDisplay(q),scienceSmrDisplay(q),mathRegDisplay(q),unitAssignMeta(q)].some(o=>Object.values(o||{}).some(names));
  });
}
async function prebuiltDelivery(url,env){
  const range=rangeFile(url);
  return range&&await prebuiltFile(range,env)||prebuiltFile(deliveryFile(url),env);
}
async function prebuiltFile(file,env){
  if(!file)return null;
  try{
    const type=DELIVERY_TYPES[file.split(".").pop()],asset=await env?.ASSETS?.fetch(new Request("https://assets.local"+DELIVERY_DIR+file));
    if(!asset||asset.status!==200||!(asset.headers.get("Content-Type")||"").startsWith(type))return null;
    return new Response(asset.body,{headers:{"Content-Type":type+"; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Delivery":"prebuilt"}});
  }catch(_){return null}
}

// 単元ページ：その単元のデータをページに入れて渡し、題名・説明・共有用の画像も単元ごとにする（2026-12-25）。
// 完成品が無いときは、これまでどおりページ側が全単元のデータを読む。
function guideFile(url){
  const ids=url.searchParams.getAll("id");
  return url.pathname==="/study-guides.html"&&ids.length===1&&/^(?:SHR-JHS-U-)?[A-Z]{3}(?:-[A-Z0-9]{1,8}){1,4}$/.test(ids[0])?"guide-"+ids[0]+".json":null;
}
async function guidePage(url,request,env){
  const file=guideFile(url);
  if(!file)return null;
  try{
    const [page,asset]=await Promise.all([env.ASSETS.fetch(new Request(url.origin+"/study-guides.html",{headers:{Accept:"text/html"}})),env.ASSETS.fetch(new Request("https://assets.local"+DELIVERY_DIR+file))]);
    if(page.status!==200||asset.status!==200||!(asset.headers.get("Content-Type")||"").startsWith("application/json"))return null;
    const [html,raw]=await Promise.all([page.text(),asset.text()]),id=url.searchParams.get("id"),g=JSON.parse(raw).guides.find(x=>x.id===id);
    if(!g)return null;
    const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),name=g.id==="JPN-032"?"入試漢字・過去問参考演習":g.name||g.path.at(-1);
    const title=esc(name+"｜"+g.subject+"の単元別解説｜SHIRUNOERA"),text=(g.title+" "+g.overview).replace(/\s+/g," "),note=esc(text.length>110?text.slice(0,109)+"…":text),here=esc(url.origin+"/study-guides.html?"+new URLSearchParams({id})),image=((g.video||{}).image||(g.article||{}).image||{src:"/assets/portal/high-school.webp"}).src;
    // 検索に出すのは正式単元だけ。「これまでの解説」は内容が重なるので出さない。
    const head=(g.id.startsWith("SHR-JHS-U-")?"":'<meta name="robots" content="noindex,follow">')+`<title>${title}</title><meta name="description" content="${note}"><link rel="canonical" href="${here}"><meta property="og:type" content="article"><meta property="og:locale" content="ja_JP"><meta property="og:site_name" content="SHIRUNOERA"><meta property="og:title" content="${title}"><meta property="og:description" content="${note}"><meta property="og:url" content="${here}">`+`<meta property="og:image" content="${esc(url.origin+image)}"><meta name="twitter:card" content="summary_large_image">`;
    const cleaned=html.replace(/<title>[^<]*<\/title>/,"").replace(/<meta (?:name="description"|name="twitter:[a-z]+"|property="og:[a-z_:]+")[^>]*>/g,"").replace(/<link rel="canonical"[^>]*>/,"");
    if(!cleaned.includes("</head>")||!cleaned.includes("<script>"))return null;
    // 置きかえの文字列に $ が入っても崩れないよう、関数で差し込む。
    const body=cleaned.replace("</head>",()=>head+"</head>").replace("<script>",()=>'<script type="application/json" id="guide-data">'+raw.replace(/</g,"\\u003c")+"</script>\n<script>");
    return new Response(body,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=0, must-revalidate","X-Content-Type-Options":"nosniff","X-Delivery":"prebuilt"}});
  }catch(_){return null}
}
// ページを開いた人に、真っ白な画面や一行だけの文字を見せない（2026-12-25）。状態コードはそのまま、行き先のある案内ページにする。
// 対象はブラウザでページを開いたときだけ。画像・データの取得には元の応答を返す。
function friendlyErrorPage(request,response){
  if(request.method!=="GET"||response.status<400||!(request.headers.get("Accept")||"").includes("text/html")||/^\/(?:api|assets|data)\//.test(new URL(request.url).pathname))return response;
  const [title,note]=response.status===404?["ページが見つかりません","アドレスが変わったか、まだ公開されていないページです。"]:response.status<500?["この条件では開けませんでした","出題条件がいまの公開内容と合っていません。もう一度選び直してください。"]:["ただいま表示できません","少し時間をおいて、もう一度開いてください。学習記録はこの端末に残っています。"];
  return new Response(`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}｜SHIRUNOERA</title><meta name="robots" content="noindex"><meta name="theme-color" content="#F5F2EB"><link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml"><style>*{box-sizing:border-box}body{margin:0;background:#F5F2EB;color:#141414;font:16px/1.8 "Noto Sans JP","Hiragino Kaku Gothic ProN",system-ui,sans-serif}header{border-bottom:1px solid #D9D4CB;padding:22px 20px}header img{display:block}main{max-width:560px;margin:auto;padding:48px 20px 72px}h1{font-size:25px;line-height:1.5;margin:0 0 10px}p{margin:0 0 26px;color:#57534C}a{color:#141414}main a{display:flex;justify-content:space-between;align-items:center;min-height:54px;padding:12px 16px;margin-top:10px;border:1px solid #141414;background:#FFFDF8;font-weight:700;text-decoration:none}main a.primary{background:#141414;color:#F5F2EB}a:focus-visible{outline:3px solid #1F3F73;outline-offset:3px}</style></head><body><header><a href="/" aria-label="SHIRUNOERA 総合ホーム"><img src="/assets/brand/wordmark.svg" alt="SHIRUNOERA" width="200" height="21"></a></header><main><h1>${title}</h1><p>${note}</p><a class="primary" href="/high-school">問題を解く <span aria-hidden="true">→</span></a><a href="/study-guides.html">単元別解説を読む <span aria-hidden="true">→</span></a><a href="/">総合ホームへ <span aria-hidden="true">→</span></a></main></body></html>`,{status:response.status,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
// アクセス解析（Cloudflare Web Analytics、2027-01-02 編集長決定）。本番で正常に開けたページの最後に、計測コードを1回だけ入れる。
// 全ページがここを通るので、各HTMLには書かない（二重に数えないため）。プレビューや手元の確認では入れない。
const ANALYTICS_HOST="shirunoera.occompass-info.workers.dev";
const ANALYTICS_SNIPPET=`<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "4f24c4bc70844a34b97beca646af9311"}'></script><!-- End Cloudflare Web Analytics -->`;
function withAnalytics(request,response){
  if(request.method!=="GET"||response.status!==200||new URL(request.url).hostname!==ANALYTICS_HOST||!(response.headers.get("Content-Type")||"").startsWith("text/html")||typeof HTMLRewriter==="undefined")return response;
  return new HTMLRewriter().onDocument({end(end){end.append(ANALYTICS_SNIPPET,{html:true})}}).transform(response);
}
export default {
  async fetch(request, env) {
    return withAnalytics(request,friendlyErrorPage(request,await siteResponse(request,env)));
  }
};
async function siteResponse(request, env) {
    const url = new URL(request.url);
    if(request.method==="GET"&&url.pathname===ANSWER_IMAGE_PATH)return new Response(ICE_AGE_DIAGRAM,{headers:{"Content-Type":"image/svg+xml; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=86400","Content-Security-Policy":"default-src 'none'; style-src 'none'; sandbox"}});
    if(request.method==="GET"&&url.pathname===CHIPPED_STONE_IMAGE_PATH)return new Response(CHIPPED_STONE_DIAGRAM,{headers:{"Content-Type":"image/svg+xml; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=86400","Content-Security-Policy":"default-src 'none'; style-src 'none'; sandbox"}});

    if(url.pathname.startsWith(DELIVERY_DIR))return new Response("Not found",{status:404,headers:{"Cache-Control":"no-store"}});
    if(request.method==="GET"){const prebuilt=await prebuiltDelivery(url,env);if(prebuilt)return prebuilt;const guide=await guidePage(url,request,env);if(guide)return guide}

    // Review candidates are private to the release process, never public assets.
    // Block direct access to the old unreviewed embedded question bank.
    // β学習ページと単元別の確認状況ページは2026-12-18に終了（編集長判断）。古いリンクは高校受験ホームへ案内する。
    if (["/beta.html","/practice-beta.html","/written-practice.html","/generated-practice.html","/unit-review.html"].includes(url.pathname)) return Response.redirect(new URL("/high-school", url.origin).toString(), 301);
    if (url.pathname === "/legacy-study.html") return new Response("Not found", {status:404,headers:{"Cache-Control":"no-store"}});
    if (request.method === "GET" && url.pathname === "/study.html") {
      let previewScope;
      try{previewScope=previewStudyScope(url.searchParams)}catch(_){
        return new Response("学習範囲の指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
      }
      try {
        const upstream=await fetchPublicFeed(env,5000);
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        const approved=currentStudyQuestions(csv);
        // The normal home configuration always chooses one subject and returns to the
        // full catalog on Back. Keep all of that subject's questions for range aliases,
        // multi-unit selections, unseen/wrong/marked modes and the existing quiz picker.
        // Old direct links, ambiguous parameters and empty subjects keep the old behavior.
        const params=url.searchParams;
        const configuredSubject=params.getAll("from").length===1&&params.get("from")==="configure"&&params.getAll("subject").length===1?params.get("subject"):null;
        const deliveryScope=previewScope||(["国語","数学","英語","理科","社会"].includes(configuredSubject)&&approved.some(q=>q.subject===configuredSubject)?{kind:"subject",subject:configuredSubject}:null);
        let unitSet;
        try{unitSet=unitPracticeSet(params,approved)}catch(_){return new Response("単元の問題セットの指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}})}
        if(unitSet!==null){
          if(unitSet.length<Number(params.get("count")))return new Response("現在、この単元の問題を確認できません。単元ページから選び直してください。",{status:409,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
          return new Response(approvedOnlyHtml(unitSet,params.get("unit_set")),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
        }
        let engDataSet;
        try{engDataSet=englishDataSet(params,approved)}catch(_){return new Response("演習セットの指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}})}
        if(engDataSet!==null){
          if(engDataSet.length!==30)return new Response("現在、この演習セットの全30問を確認できません。",{status:409,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
          return new Response(approvedOnlyHtml(engDataSet),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
        }
        let angleSet;
        try{angleSet=mathAngleSet(params,approved)}catch(_){return new Response("演習セットの指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}})}
        if(angleSet!==null){
          if(angleSet.length!==35)return new Response("現在、この演習セットの全35問を確認できません。",{status:409,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
          return new Response(approvedOnlyHtml(angleSet),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
        }
        let ppgSet;
        try{ppgSet=englishPpgSet(params,approved)}catch(_){return new Response("演習セットの指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}})}
        if(ppgSet!==null){
          if(ppgSet.length!==30)return new Response("現在、この演習セットの全30問を確認できません。",{status:409,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
          return new Response(approvedOnlyHtml(ppgSet),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
        }
        let readingSet;
        try{readingSet=japaneseReadingSet(params,approved)}catch(_){return new Response("演習セットの指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}})}
        if(readingSet!==null){
          if(readingSet.length!==30)return new Response("現在、この演習セットの全30問を確認できません。解説ページから再確認してください。",{status:409,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
          return new Response(approvedOnlyHtml(readingSet),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
        }
        const scoped=filterPreviewStudy(approved,deliveryScope);
        if(previewScope&&!scoped.length)return new Response("指定された範囲に公開問題がありません。",{status:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
        return new Response(deliveryScope?approvedOnlyHtml(scoped):approvedOnlyHtml(approved),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
      } catch (_) {
        studyValidatedSnapshot=null;
        return new Response("監査済み教材を読み込めません。公開を一時停止しています。",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
      }
    }
    // 単元ページの問題数：固定リストのうち、いま公開中の数だけを返す。
    if (request.method === "GET" && url.pathname === "/api/unit-count.json") {
      const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
      const ids=url.searchParams.getAll("id"),id=ids.length===1?ids[0]:"";
      if(!Object.hasOwn(UNIT_PRACTICE_SETS,id))return json({error:"Unknown unit"},404);
      try{
        const upstream=await fetchPublicFeed(env,5000);
        if(!upstream.ok)throw Error("Public data unavailable");
        return json({schema:1,id,count:unitPracticeRows(UNIT_PRACTICE_SETS[id],currentStudyQuestions(await upstream.text())).length});
      }catch(_){return json({error:"Published unit count unavailable"},503)}
    }
    if (request.method === "GET" && url.pathname === "/tf.html") {
      const text=(body,status)=>new Response(body,{status,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
      const subject=url.searchParams.get("subject")||"";
      if(subject&&!["国語","数学","英語","理科","社会"].includes(subject))return text("教科の指定が正しくありません。",400);
      try{
        const upstream=await fetchPublicFeed(env,5000);
        if(!upstream.ok)throw Error("Public data unavailable");
        const studied=currentStudyQuestions(await upstream.text()),items=studied.tf.filter(q=>!subject||q.subject===subject);
        if(!items.length)return text("この教科の〇✖問題はまだ公開されていません。",404);
        return new Response(tfHtml(items,subject,studied),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
      }catch(_){return text("監査済み教材を読み込めません。公開を一時停止しています。",503)}
    }
    if (url.pathname === "/data/staging" || url.pathname.startsWith("/data/staging/")) {
      return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
    }

    // Compact live lesson counts; keep the exact global approved-only validation.
    if (request.method === "GET" && url.pathname === "/api/lesson-counts.json") {
      const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
      try {
        const upstream=await fetchPublicFeed(env,5000);
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        // Same validated isolate-local snapshot as the study page: parse once per exact body.
        const approved=currentStudyQuestions(csv),counts=new Map();
        for(const q of approved){
          if(q.subject!=="社会"||q.field_name!=="歴史")continue;
          const d=socialDisplay(q);
          if(typeof d.display_chapter!=="string"||!d.display_chapter.trim()||d.display_chapter.length>80||typeof d.display_section!=="string"||!d.display_section.trim()||d.display_section.length>80)continue;
          const key=JSON.stringify([q.field_name,d.display_chapter,d.display_section]);
          counts.set(key,(counts.get(key)||0)+1);
        }
        return new Response(JSON.stringify({schema:1,counts:[...counts].map(([key,count])=>({path:JSON.parse(key),count}))}),{headers});
      }catch(_){
        return new Response(JSON.stringify({error:"Published lesson counts unavailable"}),{status:503,headers});
      }
    }

    // Public catalog for live subject/unit counts and exact learning-coverage denominators.
    // Use the same strict parser as the approved-only quiz. Do not expose private sheets.
    if (request.method === "GET" && ["/api/question-catalog.json","/api/question-catalog.csv"].includes(url.pathname)) {
      const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
      try {
        const upstream=await fetchPublicFeed(env,5000);
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        const approved=currentStudyQuestions(csv);
        if(url.pathname==="/api/question-catalog.csv"){
          const columns=["id","subject","major","minor","display_chapter","display_section","priority"];
          const escapeCsv=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
          const lines=approved.map(q=>{const d=socialDisplay(q);return [q.id,q.subject,q.field_name,q.topic_name,d.display_chapter,d.display_section,questionPriority(q)].map(escapeCsv).join(",")});
          return new Response(columns.join(",")+"\n"+lines.join("\n")+"\n",{headers:{...headers,"Content-Type":"text/csv; charset=utf-8"}});
        }
        const display=url.searchParams.get("display");
        const questions=approved.map(q=>({id:q.id,subject:q.subject,major:q.field_name,minor:q.topic_name,...(display==="2"&&q.subject==="数学"&&q.field_name==="数と式"&&q.topic_name==="規則性"?{grade:q.grade}:{}),...(["1","2"].includes(display)?{...socialDisplay(q),...japaneseDisplay(q,display==="1"?1:2),...(display==="2"?{...englishMathDisplay(q),...scienceSmrDisplay(q),...mathRegDisplay(q),...unitAssignMeta(q),...englishPpgMeta(q),...mathAngleMeta(q),...englishDataMeta(q)}:{})}:{})}));
        // 〇✖は四択の目録に混ぜず、教科ごとの本数だけ添える（ホームの「〇✖5問」用）。
        const tf={};for(const q of approved.tf||[])tf[q.subject]=(tf[q.subject]||0)+1;
        return new Response(JSON.stringify({schema:1,questions,...(Object.keys(tf).length?{tf}:{})}),{headers});
      } catch (_) {
        return new Response(JSON.stringify({error:"Published catalog unavailable"}),{status:503,headers});
      }
    }

    // Phase 1: exact source-unit JSON. Existing study routes are unchanged.
    // Upstream remains a single approved CSV; this endpoint reduces client payload only.
    if (request.method === "GET" && url.pathname === "/api/unit-questions.json") {
      const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
      const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
      const keys=["subject","grade","major","minor"];
      const scope=Object.fromEntries(keys.map(k=>[k,url.searchParams.get(k)]));
      if(keys.some(k=>url.searchParams.getAll(k).length!==1||!scope[k]||scope[k].length>128||scope[k]!==scope[k].trim()) ||
         !["国語","数学","英語","理科","社会"].includes(scope.subject)){
        return reply({error:"Specify one exact subject, grade, major and minor"},400);
      }
      try {
        const upstream=await fetchPublicFeed(env,5000);
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        // Validate every row before filtering; an invalid unrelated row must also fail closed.
        const approved=currentStudyQuestions(csv);
        const questions=approved.filter(q=>q.subject===scope.subject&&q.grade===scope.grade&&q.field_name===scope.major&&q.topic_name===scope.minor)
          .map(q=>({...q,...socialDisplay(q),...japaneseDisplay(q),...englishMathDisplay(q),...publishedExplanation(q),...answerImage(q),priority:questionPriority(q)}));
        return reply({schema:1,scope,questions});
      } catch (_) {
        return reply({error:"Published unit unavailable"},503);
      }
    }

    // Only the separately reviewed WEB QUESTIONS publication sheet is readable here.
    if (request.method === "GET" && url.pathname === "/api/questions.csv") {
      try {
        const upstream = await fetchPublicFeed(env, 5000);
        if (!upstream.ok) throw new Error("csv unavailable");
        const csv = await upstream.text();
        const legacyCsv=legacyPublicCsv(csv);
        return new Response(legacyCsv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store" } });
      } catch (_) {
        return new Response("Question feed unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
      }
    }

    if (request.method === "GET" && ["/", "/index.html", "/high-school", "/high-school/"].includes(url.pathname)) {
      const homeUrl = new URL(url.pathname.startsWith("/high-school") ? "/home-v2.html" : "/portal.html", url.origin);
      const response = await env.ASSETS.fetch(new Request(homeUrl.toString(), request));
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      headers.set("Pragma", "no-cache");
      headers.set("Expires", "0");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    if (request.method === "GET" && url.pathname === "/study.html") {
      const legacyUrl = new URL("/legacy-study.html", url.origin);
      const response = await env.ASSETS.fetch(new Request(legacyUrl.toString(), request));
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      headers.set("Pragma", "no-cache");
      headers.set("Expires", "0");
      // Extend the existing question bank without altering its UI; on failure retain the legacy questions.
      let html = await response.text();
      // Roll out one verified public question on the ordinary learning route.
      // The opt-in preview can test all published questions before wider rollout.
      try {
        html = await addPublishedQuestions(html, env);
      } catch (_) { /* preserve the working legacy questions on malformed public data */ }
      // HTML length changes when approved questions are appended; stale asset headers must not be reused.
      headers.delete("Content-Length");
      headers.delete("Content-Encoding");
      headers.delete("ETag");
      const clean = new Response(html, { status: response.status, statusText: response.statusText, headers });

      const mode = url.searchParams.get("mode") || "";
      const subject = url.searchParams.get("subject") || "";
      const safeMode = JSON.stringify(mode);
      const safeSubject = JSON.stringify(subject);

      return new HTMLRewriter()
        .on("html", {
          element(element) {
            element.setAttribute("data-study-v2-worker", "20261011-10");
            element.prepend('<link rel="stylesheet" href="/study-v2.css?v=20261011-13"><meta name="study-v2-worker" content="20261011-10">', { html:true });
            element.append(`
<a id="study-home-fab" href="/" aria-label="SHIRUNOERAホームへ戻る" style="position:fixed;right:12px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:2147483647;display:flex;align-items:center;gap:6px;padding:10px 13px;border-radius:999px;text-decoration:none;background:linear-gradient(135deg,#1769ff,#31d7ff);color:#00101b;font:800 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;border:1px solid rgba(204,219,224,.62);box-shadow:0 0 22px rgba(0,168,255,.38),0 8px 24px rgba(0,0,0,.32)">⌂ ホーム</a>
<script>
(function(){
  const mode = ${safeMode};
  const subject = ${safeSubject};

  function enhance(){
    if(document.body){
      document.body.classList.add("study-v2-runtime");
      const quiz=!!document.querySelector(".quiz");
      const result=!!document.querySelector(".result");
      const selection=!!document.querySelector(".selection");
      document.body.classList.toggle("study-quiz-active",quiz);
      document.body.classList.toggle("study-result-active",result);
      document.body.classList.toggle("study-selection-active",selection);
      document.body.classList.toggle("study-flash-active",!!document.querySelector(".flash-study"));
      document.body.classList.toggle("study-question-only-active",!!document.querySelector(".question-only"));
      const navEl=document.getElementById("nav");
      const navHidden=!!(navEl && navEl.classList.contains("hidden"));
      document.body.classList.toggle("study-nav-hidden",navHidden);
      // Keep one visible Home control: bottom navigation when available,
      // floating return button only while the learning navigation is hidden.
      const homeFab=document.getElementById("study-home-fab");
      if(homeFab){
        homeFab.hidden=!navHidden;
        homeFab.style.display=navHidden?"flex":"none";
      }
    }
    document.documentElement.classList.add("study-v2-runtime-root");
    const navHome=document.querySelector("#nav>div button:first-child");
    if(navHome){
      navHome.setAttribute("onclick","location.href='/'");
      navHome.setAttribute("aria-label","SHIRUNOERAホームへ戻る");
    }

    document.querySelectorAll("button.text-button").forEach(btn=>{
      const txt=(btn.textContent||"").trim();
      if(txt==="ホームへ戻る"||txt==="← ホームへ戻る"){
        btn.textContent=txt.startsWith("←")?"← 学習トップへ戻る":"学習トップへ戻る";
      }
    });

    document.querySelectorAll(".subject-tile").forEach(el=>{
      const t=(el.textContent||"");
      const icon=el.querySelector(".subject-icon");
      if(!icon) return;
      let code="";
      if(t.includes("国語")) code="JPN";
      else if(t.includes("数学")) code="MAT";
      else if(t.includes("英語")) code="ENG";
      else if(t.includes("理科")) code="SCI";
      else if(t.includes("社会")) code="SOC";
      if(code && icon.textContent!==code) icon.textContent=code;

      const label=el.querySelector("b");
      const meta=el.querySelector("small");
      if(!label||!meta||meta.dataset.v2Split==="1") return;

      const subjectName=(label.textContent||"").trim();
      const subjectMap={
        "国語":["漢字・語句・文法"],
        "数学":["数式・関数・図形"],
        "英語":["英単語・文法"],
        "理科":["生物・化学・物理・地学"],
        "社会":["歴史・地理・公民"]
      };

      if(subjectMap[subjectName]){
        const raw=(meta.textContent||"").trim();
        const m=raw.match(/(\d[\d,]*)\s*問/);
        const count=m?m[1]+"問":"";
        meta.innerHTML='<span class="subject-desc">'+subjectMap[subjectName][0]+'</span>'+(count?'<span class="subject-count">'+count+'</span>':'');
        meta.dataset.v2Split="1";
      }else if(subjectName==="問題だけ10問"||subjectName==="今日の10問"||subjectName==="フラッシュカード20枚"){
        const raw=(meta.textContent||"").trim();
        if(raw.includes("。")){
          const parts=raw.split("。").map(x=>x.trim()).filter(Boolean);
          meta.innerHTML=parts.map(x=>'<span class="subject-desc">'+x+'</span>').join("");
        }else if(raw.includes("・")){
          const parts=raw.split("・").map(x=>x.trim()).filter(Boolean);
          meta.innerHTML=parts.map(x=>'<span class="subject-desc">'+x+'</span>').join("");
        }
        meta.dataset.v2Split="1";
      }
    });
  }

  function scheduleEnhance(){
    requestAnimationFrame(enhance);
  }

  if(typeof window.mount==="function" && !window.mount.__studyV2Wrapped){
    const originalMount=window.mount;
    const wrappedMount=function(html){
      const out=originalMount(html);
      scheduleEnhance();
      return out;
    };
    wrappedMount.__studyV2Wrapped=true;
    window.mount=wrappedMount;
  }
  enhance();

  function clickByLabel(labels){
    const els=Array.from(document.querySelectorAll("button,a,[role=button],[onclick],.subject-tile")).filter(el=>{
      const s=getComputedStyle(el),r=el.getBoundingClientRect();
      return s.display!=="none"&&s.visibility!=="hidden"&&r.width>0&&r.height>0;
    });
    for(const label of labels){
      const exact=els.find(el=>(el.textContent||"").trim()===label);
      if(exact){ exact.click(); return true; }
      const partial=els.filter(el=>(el.textContent||"").includes(label)).sort((a,b)=>(a.textContent||"").length-(b.textContent||"").length);
      if(partial[0]){ partial[0].click(); return true; }
    }
    return false;
  }

  function courseReady(expectedIndex){
    const buttons=Array.from(document.querySelectorAll(".selection .mode-switch button"));
    return buttons.length===3 && !!buttons[expectedIndex]?.classList.contains("active");
  }
  function activateMode(target,index){
    if(typeof window.setStudyMode!=="function")return false;
    if(!courseReady(index))window.setStudyMode(target);
    enhance();
    return courseReady(index);
  }
  function applyRoute(){
    try{
      let ready=false;
      if(mode==="qa")ready=activateMode("mcq",0);
      else if(mode==="flashcards")ready=activateMode("flashcard",2);
      else if(mode==="questions")ready=activateMode("question",1);
      else if(mode==="history" && typeof window.dashboard==="function"){
        if(!document.querySelector("#view .eyebrow") || !document.querySelector("#view .eyebrow")?.textContent?.includes("YOUR LEARNING MAP"))window.dashboard();
        enhance();
        ready=!!document.querySelector("#view .eyebrow")?.textContent?.includes("YOUR LEARNING MAP");
      }else if(subject)ready=clickByLabel([subject]);
      else ready=!mode;
      if(ready && document.body)document.body.setAttribute("data-study-route-ready",mode||"default");
      return ready;
    }catch(e){return false;}
  }

  let n=0;
  let routeApplied=false;
  const timer=setInterval(()=>{
    n++;
    scheduleEnhance();
    if(!routeApplied) routeApplied=applyRoute();
    if(routeApplied){ clearInterval(timer); return; }
    if(n>60){
      clearInterval(timer);
      const view=document.getElementById("view");
      if(view && !document.getElementById("study-route-recovery")){
        const notice=document.createElement("div");
        notice.id="study-route-recovery";
        notice.setAttribute("role","status");
        notice.style.cssText="margin:12px;padding:16px;border:1px solid #31d7ff;border-radius:14px;background:#08203a;color:#f4f7fb;font-size:14px;line-height:1.7";
        notice.innerHTML='<b>学習ページの準備に時間がかかっています。</b><div>下のリンクから再読み込みしてください。</div><a href="/study.html?mode=qa" style="color:#72dfff;text-decoration:underline">一問一答を開き直す</a>　<a href="/" style="color:#72dfff;text-decoration:underline">ホームへ戻る</a>';
        view.prepend(notice);
      }
    }
  },200);
})();
</script>`, { html:true });
          }
        })
        .transform(clean);
    }

    return env.ASSETS.fetch(request);
}
