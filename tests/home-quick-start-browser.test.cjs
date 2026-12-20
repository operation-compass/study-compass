'use strict';
// Run: PLAYWRIGHT_CORE=... node tests/home-quick-start-browser.test.cjs
// ホーム上部の「続きから／まずは5問」（2026-12-20）：1回押すだけで5問の出題に進むこと、保存済みの設定を書き換えないこと。
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const home=fs.readFileSync('home-v2.html','utf8');
const q=(id,subject,major,minor)=>({id,subject,major,minor});
const catalog={schema:1,questions:[q('s1','社会','歴史','縄文時代'),q('s2','社会','歴史','弥生時代'),q('s3','社会','地理','九州地方'),q('e1','英語','文法','be動詞'),q('e2','英語','文法','過去形')]};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,390,1280]){
  const open=async(seed)=>{
   const context=await browser.newContext({viewport:{width,height:800}});const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const visits=[];
   await page.route('**/*',route=>{const u=new URL(route.request().url());
    if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
    if(u.pathname==='/api/question-catalog.json')return route.fulfill({json:catalog});
    if(u.pathname==='/study.html'){visits.push(u.searchParams);return route.fulfill({contentType:'text/html; charset=utf-8',body:'<p>study</p>'})}
    return route.fulfill({status:404,body:''})});
   if(seed)await page.addInitScript(seed=>{for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v)},seed);
   await page.goto('https://test.invalid/high-school');
   await page.waitForSelector('#quick-start:not([hidden])');
   return {context,page,errors,visits};
  };
  // はじめての生徒：教科を押すと全範囲から5問。
  {const {context,page,errors,visits}=await open(null);
   assert.equal(await page.locator('#quick-start-title').innerText(),'まずは5問から');
   assert.deepEqual(await page.locator('#quick-start-actions button').allInnerTexts(),['英語の5問 →','社会の5問 →']);
   const box=await page.locator('#quick-start-actions button').first().boundingBox();assert(box.height>=44,'tap target');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
   await page.locator('#quick-start-actions button',{hasText:'社会'}).click();await page.waitForURL(/study\.html/);
   const v=visits.at(-1);assert.equal(v.get('subject'),'社会');assert.equal(v.get('count'),'5');assert.equal(v.get('mode'),'normal');assert.equal(v.getAll('range').length,0);
   assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.社会')),null,'quick start does not save a range');
   assert.deepEqual(errors,[]);await context.close();}
  // 前回の続き：前回選んだ範囲から5問。間違えた問題は教科の全範囲から解き直す。保存した設定は変えない。
  {const answers={s1:{subject:'社会',major:'歴史',minor:'縄文時代',correct:false,attempts:1,lastAnswered:'2026-12-19T01:00:00Z'},
    s2:{subject:'社会',major:'歴史',minor:'弥生時代',correct:true,attempts:1,lastAnswered:'2026-12-19T02:00:00Z'},
    e1:{subject:'英語',major:'文法',minor:'be動詞',correct:false,attempts:1,lastAnswered:'2026-12-18T02:00:00Z'},
    gone:{subject:'社会',major:'歴史',minor:'古墳時代',correct:false,attempts:1,lastAnswered:'2026-12-20T02:00:00Z'}};
   const range=JSON.stringify({ranges:[['歴史']],amount:'20',mode:'marked',all:false});
   const seed={'shirunoera.learning.v1':JSON.stringify({schema:1,answers}),'shirunoera.range.v1.社会':range};
   let {context,page,errors,visits}=await open(seed);
   assert.equal(await page.locator('#quick-start-title').innerText(),'続きから');
   assert.match(await page.locator('#quick-start-note').innerText(),/前回：社会・弥生時代/,'unpublished question is ignored');
   assert.deepEqual(await page.locator('#quick-start-actions button').allInnerTexts(),['社会の続きを5問 →','間違えた問題を解き直す（1問）']);
   assert.equal(await page.locator('#quick-start-actions a').getAttribute('href'),'#subjects');
   await page.locator('#quick-start-actions button').first().click();await page.waitForURL(/study\.html/);
   let v=visits.at(-1);assert.equal(v.get('count'),'5');assert.equal(v.get('mode'),'normal');assert.equal(v.getAll('range').length,1,'previous range is used');
   assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.社会')),range,'saved settings unchanged');
   assert.deepEqual(errors,[]);await context.close();
   ({context,page,errors,visits}=await open(seed));
   await page.locator('#quick-start-actions button',{hasText:'解き直す'}).click();await page.waitForURL(/study\.html/);
   v=visits.at(-1);assert.equal(v.get('mode'),'wrong');assert.equal(v.get('count'),'5');assert.equal(v.getAll('range').length,0,'retry uses the whole subject');
   assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.社会')),range);
   assert.deepEqual(errors,[]);await context.close();}
  console.log('PASS home quick start: first visit, continue, retry wrong, settings unchanged at '+width+'px');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
