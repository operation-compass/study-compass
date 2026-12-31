// 検索エンジンに知らせるページの一覧（sitemap.xml）を、公開中の単元ページから作る。単元を足したら実行する。
// 使い方： node scripts/build-sitemap.mjs
import fs from 'node:fs';
const origin = 'https://shirunoera.occompass-info.workers.dev';
const units = JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json', 'utf8')).guides.filter(g => g.id.startsWith('SHR-JHS-U-'));
const paths = ['/', '/high-school', '/study-guides.html', '/select.html', '/about.html', ...units.map(g => '/study-guides.html?id=' + g.id)];
fs.writeFileSync(process.argv[2] || 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${origin}${p}</loc></url>\n`).join('')}</urlset>\n`);
console.log(`sitemap ${paths.length} ページ（単元 ${units.length}）`);
