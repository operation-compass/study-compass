'use strict';
// Run: PLAYWRIGHT_CORE=... node tests/true-false-browser.test.cjs
// 〇✖の一問一答（2026-12-20 試作）：ホームの「〇✖5問」から1回で始まり、2つの大きなボタンで答え、
// 解説・結果が出ること。四択の学習記録（learning.v1）には書かないこと。
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const home=fs.readFileSync('home-v2.html','utf8');
const HEADER='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
const rows=[['SC-TEST-001','1','社会','中1','歴史','縄文時代','4択','縄文時代に使われた土器は？','縄文土器','弥生土器','須恵器','土師器','A','縄目の文様。','https://example.org']];
for(let i=1;i<=8;i++)rows.push(['SC-TF-00'+i,'1','社会','中1','歴史','縄文時代','〇✖','文'+i+'：縄文時代の文です。','〇','✖','','',i%2?'A':'B','解説'+i+'です。','https://example.org']);
const csv=HEADER+'\n'+rows.map(r=>r.join(',')).join('\n')+'\n';
(async()=>{
 const src=fs.readFileSync('worker.js','utf8');
 const worker=(await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).default;
 const prior=globalThis.fetch;globalThis.fetch=async()=>new Response(csv);
 const call=async p=>{const r=await worker.fetch(new Request('https://study.example'+p),{ASSETS:{fetch:()=>new Response('')}});return {status:r.status,body:await r.text()}};
 const tfPage=await call('/tf.html?subject='+encodeURIComponent('社会')+'&count=5');
 const catalog=JSON.parse((await call('/api/question-catalog.json?display=2')).body);
 globalThis.fetch=prior;
 assert.equal(tfPage.status,200);assert.deepEqual(catalog.tf,{社会:8});
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:800}});const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());
   if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
   if(u.pathname==='/api/question-catalog.json')return route.fulfill({json:catalog});
   if(u.pathname==='/tf.html'){assert.equal(u.searchParams.get('subject'),'社会');assert.equal(u.searchParams.get('count'),'5');return route.fulfill({contentType:'text/html; charset=utf-8',body:tfPage.body})}
   return route.fulfill({status:404,body:''})});
  await page.goto('https://test.invalid/high-school');
  await page.waitForSelector('#quick-start:not([hidden])');
  const link=page.locator('#quick-start-actions a.tf-start');
  assert.equal(await link.innerText(),'社会の〇✖5問 →');
  await link.click();await page.waitForURL(/tf\.html/);
  assert.match(await page.locator('#progress').innerText(),/^1／5問/);
  const buttons=page.locator('.answers button');
  for(const b of await buttons.all()){const box=await b.boundingBox();assert(box.height>=64&&box.width>=100,'big tap target '+JSON.stringify(box))}
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
  const answers=Object.fromEntries(rows.slice(1).map(r=>[r[7],r[12]==='A'?'〇':'✖']));
  for(let i=0;i<5;i++){
   const stem=await page.locator('#stem').innerText();assert(stem in answers,stem);
   const right=answers[stem],pick=i===0?(right==='〇'?'✖':'〇'):right;
   await page.locator('.answers button[data-v="'+pick+'"]').click();
   assert.equal(await page.locator('#feedback').isVisible(),true);
   assert.match(await page.locator('#verdict').innerText(),i===0?/ざんねん/:/正解/);
   assert.match(await page.locator('#ex').innerText(),/^解説\d+です。$/);
   assert.equal(await page.locator('.answers button.correct').getAttribute('data-v'),right);
   assert.equal(await page.locator('.answers button:disabled').count(),2);
   await page.locator('#next').click();
  }
  assert.equal(await page.locator('#result').isVisible(),true);
  assert.equal(await page.locator('#score').innerText(),'全5問中4問正解');
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),null,'〇✖ does not write 4択 history');
  await page.locator('#again').click();
  assert.match(await page.locator('#progress').innerText(),/^1／5問　正解 0$/);
  assert.deepEqual(errors,[]);await context.close();
  console.log('PASS 〇✖ trial: home link, 5 questions, feedback, result, no learning.v1 at '+width+'px');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
