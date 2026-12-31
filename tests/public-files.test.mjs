// 本番サイトに配るファイルの一覧を確かめる。開発用・内部向けのファイルが混ざったら止める。
// Run: node --test tests/public-files.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const git = (...args) => execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '-z', ...args], {encoding: 'utf8'}).split('\0').filter(Boolean);
const ignored = new Set(git('-c', '-i', '-X', '.assetsignore'));
const served = git('-c').filter(f => !ignored.has(f));

// サイトの表示に必要なファイル。新しいページを足すときは、ここにも足す。
const PAGES = ['about.html', 'beta-storage.js', 'favicon.ico', 'home-v2.html', 'index.html', 'legacy-study.html', 'lessons.html', 'portal.html', 'robots.txt', 'select.html', 'sitemap.xml', 'study-guides.html', 'study-v2.css'];

test('サイトに必要なファイルは配る', () => {
  for (const f of [...PAGES, 'data/published/questions.csv', 'assets/editorial/guides-v2.json', 'assets/editorial/lessons.json']) assert(served.includes(f), f);
  // 公開のときに作る完成品（コミットしない）も外さない。
  assert.throws(() => execFileSync('git', ['-c', 'core.excludesFile=.assetsignore', 'check-ignore', '--no-index', '-q', 'data/delivery/catalog.json']));
});

test('開発用・内部向けのファイルは配らない', () => {
  const allowed = f => PAGES.includes(f) || f === 'data/published/questions.csv' || f.startsWith('assets/');
  assert.deepEqual(served.filter(f => !allowed(f)), [], '配る必要がなければ .assetsignore に、必要なページなら PAGES に足す');
});
