#!/usr/bin/env node
// 公開ボタンが新DB（隔離・非公開の Google スプレッドシート）を読むための処理。
// サービスアカウント（読み取り専用）で Sheets API から 02〜06 の教科タブと 10 の下書きタブを読み、
// build-published-questions.mjs が読める1つのCSVにまとめる。
//
// 使い方（GitHub Actions）:
//   GOOGLE_SERVICE_ACCOUNT_JSON='{...}' node scripts/fetch-new-db.mjs --out sheet.csv
//
// 行ごとの扱い（row_mode 列）:
//   教科タブ：status が PUBLIC で publish_flag が TRUE の行は legacy（公開中と同じ内容なら継続）。
//             それ以外は hold（新DBで取り下げ＝非公開）。
//   下書きタブ：check（status「①②OK」・①②OK・checked_at があるときだけ公開）。
// 問題IDが空の行（空き行）は読み飛ばす。
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {BASE_COLUMNS, toCsv} from './build-published-questions.mjs';

export const NEW_DB_ID = '1OzTuUKIjIjFX8GBhCyyLyt1d_mYW2y7tkLtf6ddfsMs';
export const SUBJECT_TABS = ['02｜国語', '03｜数学', '04｜英語', '05｜理科', '06｜社会'];
export const DRAFT_TAB = '10｜新規作問下書き';
// 〇✖問題の保存先（2026-12-20 編集長決定）。列は下書きタブと同じで、扱いも下書きと同じ（①②OK・checked_at で公開）。
// タブがまだ無いときは読み飛ばす（公開は止めない）。
export const TF_TAB = '11｜〇✖下書き';
const CHECK_COLUMNS = ['check1_answer', 'check2_content', 'checked_by', 'checked_at', 'status'];
export const OUT_HEADER = [...BASE_COLUMNS, ...CHECK_COLUMNS, 'row_mode', 'source_tab', 'priority'];
// 重要度の列。教科タブは「★★★」などの文字、下書きタブと〇✖タブは 1〜3 の数字で入っている。
const PRIORITY_COLUMN = '入試優先度★（暫定）';
// サイトの★は3段階。以前の5段階で付けた★5は★★★、★4は★★として読む。それ以外の文字は空にする。
export function normalizePriority(value) {
  const v = String(value ?? '').trim();
  if (/^★{1,5}$/.test(v)) return String({4: 2, 5: 3}[v.length] ?? v.length);
  return /^[123](\.0+)?$/.test(v) ? v[0] : '';
}

// Sheets API の values:batchGet の結果（タブ名と行の配列）を、1つのCSVにまとめる。
export function combineTabs(tabs) {
  const out = [];
  for (const {name, values} of tabs) {
    const [head = [], ...rows] = values || [];
    const col = Object.fromEntries(head.map((h, i) => [String(h).trim(), i]));
    const isDraft = name === DRAFT_TAB || name === TF_TAB;
    const need = isDraft ? [...BASE_COLUMNS, ...CHECK_COLUMNS] : [...BASE_COLUMNS, 'status', 'publish_flag'];
    const missing = need.filter(c => !(c in col));
    if (missing.length) throw Error(`「${name}」に必要な列がありません: ${missing.join(', ')}`);
    const get = (r, c) => String(r[col[c]] ?? '');
    const star = r => normalizePriority(get(r, isDraft ? 'priority' : PRIORITY_COLUMN));
    for (const r of rows) {
      if (!get(r, 'question_id').trim()) continue;
      const base = BASE_COLUMNS.map(c => get(r, c));
      if (isDraft) {
        out.push([...base, ...CHECK_COLUMNS.map(c => get(r, c)), 'check', name, star(r)]);
      } else {
        const live = get(r, 'status').trim() === 'PUBLIC' && get(r, 'publish_flag').trim().toUpperCase() === 'TRUE';
        out.push([...base, '', '', '', '', '', live ? 'legacy' : 'hold', name, star(r)]);
      }
    }
  }
  return toCsv(OUT_HEADER, out);
}

const b64url = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({alg: 'RS256', typ: 'JWT'}));
  const claim = b64url(JSON.stringify({iss: sa.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly', aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600}));
  const sig = b64url(crypto.createSign('RSA-SHA256').update(`${head}.${claim}`).sign(sa.private_key));
  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}`}),
  });
  if (!res.ok) throw Error(`Googleの認証に失敗しました（${res.status}）。サービスアカウントの鍵を確認してください`);
  return (await res.json()).access_token;
}

export async function fetchTabs(sa, {retries = 3} = {}) {
  const token = await accessToken(sa);
  const meta = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${NEW_DB_ID}?fields=sheets.properties.title`, {headers: {authorization: `Bearer ${token}`}});
  if (meta.status === 403 || meta.status === 404) throw Error(`新DBを読めません（${meta.status}）。新DBをサービスアカウントのメールアドレスに「閲覧者」で共有してください`);
  if (!meta.ok) throw Error(`新DBの読み込みに失敗しました（${meta.status}）`);
  const titles = new Set(((await meta.json()).sheets || []).map(x => x.properties && x.properties.title));
  const names = [...SUBJECT_TABS, DRAFT_TAB, ...(titles.has(TF_TAB) ? [TF_TAB] : [])];
  const qs = names.map(n => 'ranges=' + encodeURIComponent(`'${n}'`)).join('&');
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${NEW_DB_ID}/values:batchGet?${qs}&valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS`;
  for (let i = 1; ; i++) {
    const res = await fetch(url, {headers: {authorization: `Bearer ${token}`}});
    if (res.ok) {
      const body = await res.json();
      return body.valueRanges.map((v, k) => ({name: names[k], values: v.values || []}));
    }
    if (res.status === 403 || res.status === 404) throw Error(`新DBを読めません（${res.status}）。新DBをサービスアカウントのメールアドレスに「閲覧者」で共有してください`);
    if (i >= retries) throw Error(`新DBの読み込みに失敗しました（${res.status}）`);
    await new Promise(r => setTimeout(r, 3000 * i));
  }
}

async function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--out');
  if (i < 0) { console.error('--out が必要です'); process.exit(2); }
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) { console.error('エラー：GOOGLE_SERVICE_ACCOUNT_JSON がありません（GitHub の Secret「NEW_DB_SERVICE_ACCOUNT」を設定してください）'); process.exit(1); }
  const tabs = await fetchTabs(JSON.parse(raw));
  const csv = combineTabs(tabs);
  fs.writeFileSync(args[i + 1], csv);
  for (const t of tabs) console.log(`${t.name}: ${Math.max(0, t.values.length - 1)} 行`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error('エラー：' + (e && e.message || e)); process.exit(1); });
}
