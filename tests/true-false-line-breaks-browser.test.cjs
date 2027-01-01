'use strict';
// 改行の入った〇✖の問題文が、問題の画面と「間違えた問題」で行を分けて見える（2027-01-02）
// Run: PLAYWRIGHT_CORE=/opt/node-tools/node_modules/playwright node tests/true-false-line-breaks-browser.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const csv=fs.readFileSync('data/published/questions.csv','utf8'),src=fs.readFileSync('worker.js','utf8');
const TEXT='【資料A】開館は9時。\n【資料B】閉館は17時。\n開館時間は8時間である。';
(async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 const prior=globalThis.fetch;let html;
 globalThis.fetch=async()=>new Response(csv,{status:200});
 try{html=await (await api.default.fetch(new Request('https://study.example/tf.html?subject='+encodeURIComponent('国語')+'&count=5'),{ASSETS:{fetch:()=>new Response('asset')}})).text()}finally{globalThis.fetch=prior}
 // 公開データの全問の問題文を、改行入りの見本に差し替える
 const m=/const all=(\[.*?\]),count=/.exec(html);assert(m,'feed in page');
 const body=html.replace(m[1],()=>JSON.stringify(JSON.parse(m[1]).map(q=>({...q,q:TEXT}))));
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});
  await page.route('**/*',r=>new URL(r.request().url()).pathname==='/tf.html'?r.fulfill({contentType:'text/html; charset=utf-8',body}):r.fulfill({status:404,body:''}));
  await page.goto('https://study.example/tf.html?count=5');
  assert.equal(await page.locator('#stem').innerText(),TEXT,'問題の画面');
  if(process.env.SHOT&&width===390)await page.screenshot({path:process.env.SHOT});
  for(let i=0;i<5;i++){await page.locator('.answers button[data-v="〇"]').click();await page.locator('#next').click()}
  const missed=await page.locator('#missed-list li').allInnerTexts();
  assert(missed.length>0,'間違えた問題がある');for(const t of missed)assert(t.endsWith(TEXT),'間違えた問題: '+t);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'横はみ出し');
  await page.close();
 }}finally{await browser.close()}
 console.log('PASS 〇✖ line breaks: question and missed list at 390px and 1280px');
})().catch(e=>{console.error(e);process.exitCode=1});
