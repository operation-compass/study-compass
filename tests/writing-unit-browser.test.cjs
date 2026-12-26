'use strict';
// 書いて練習する単元：字数の表示・再読み込みでの保持・解答例とチェック・四択への導線が無いことを確かめる。
// Run: PLAYWRIGHT_CORE=/opt/node-tools/node_modules/playwright node tests/writing-unit-browser.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const html=fs.readFileSync('study-guides.html','utf8'),json=fs.readFileSync('assets/editorial/guides-v2.json','utf8');
const units=JSON.parse(json).guides.filter(g=>g.writing),origin='https://study.example';
(async()=>{
 assert(units.length>0);
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{for(const size of [{viewport:{width:320,height:640},isMobile:true,hasTouch:true},{viewport:{width:390,height:844},isMobile:true,hasTouch:true},{viewport:{width:1280,height:900}}]){
  const context=await browser.newContext(size),page=await context.newPage(),errors=[],asked=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());asked.push(r.request().method()+' '+u.pathname);
   if(u.origin===origin&&u.pathname==='/study-guides.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
   if(u.origin===origin&&u.pathname==='/assets/editorial/guides-v2.json')return r.fulfill({contentType:'application/json',body:json});
   return r.fulfill({status:404,body:''})});
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  for(const g of units){
   await page.goto(origin+'/study-guides.html?id='+g.id);
   await page.locator('#quick-practice').getByRole('link',{name:'書いて練習する'}).click();
   assert.equal(await page.locator('.writing').count(),g.writing.length);assert(await fits(),'fits');
   assert.equal(await page.locator('a[href^="/study.html"]').count(),0,'四択への導線は出さない');
   for(const [i,t] of g.writing.entries()){
    const box=page.locator('.writing').nth(i),text=box.getByLabel('あなたの文章'),count=box.locator('.writing-count');
    assert.equal(await box.locator('.writing-check').first().isVisible(),false,'解答例は最初は閉じている');
    await text.fill('あ'.repeat(t.min-1));assert.match(await count.innerText(),/あと1字/);
    await text.fill('あ'.repeat(t.max+2));assert.match(await count.innerText(),/2字多い/);
    await text.fill('　'+t.model+'\n');assert.match(await count.innerText(),/字数OK/);
    await box.locator('summary').click();assert.match(await box.locator('details').innerText(),/解答例/);
    const check=box.getByRole('checkbox').first();await check.check();assert(await check.isChecked());
    assert((await box.locator('.writing-check').first().boundingBox()).height>=44,'tap target');
   }
   assert(await fits(),'fits open');
   await page.reload();await page.locator('.writing').first().waitFor();
   assert.equal(await page.locator('.writing textarea').first().inputValue(),'　'+g.writing[0].model+'\n','再読み込みしても文章が残る');
   assert.equal(await page.evaluate(()=>localStorage.length),0,'学習履歴には書き込まない');
  }
  assert(asked.every(a=>a.startsWith('GET ')),'書いた文章を送信しない');assert.deepEqual(errors,[]);
  await context.close();console.log('PASS writing unit at '+size.viewport.width+'px ('+units.length+')');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
