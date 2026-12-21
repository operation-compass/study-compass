'use strict';
// 単元トップ（2026-12-21・ドラフト）：スマホ幅で「解説→単元トップ→問題数選択→採点」を通す。
// 出題は固定30問だけ、既存の学習履歴（shirunoera.learning.v1）は形も中身も変わらないことを確かめる。
// Run: PLAYWRIGHT_CORE=/opt/node-tools/node_modules/playwright node tests/unit-top-browser.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const guidesHtml=fs.readFileSync('study-guides.html','utf8');
const guides=fs.readFileSync('assets/editorial/guides-v2.json','utf8');
const csv=fs.readFileSync('data/published/questions.csv','utf8');
const src=fs.readFileSync('worker.js','utf8');
const IDS=new Set(["SC-ENG-GAP23-000001", "SC-ENG-GAP23-000007", "SC-ENG-GAP27-000001", "SC-ENG-GAP30-000170", "SC-ENG-GAP30-000217", "SC-ENG-GAP23-000002", "SC-ENG-GAP23-000010", "SC-ENG-GAP27-000002", "SC-ENG-GAP30-000181", "SHR-ENG-EXVOC-20261208-001", "SC-ENG-GAP23-000003", "SC-ENG-GAP23-000011", "SC-ENG-GAP27-000005", "SC-ENG-GAP30-000187", "SHR-ENG-EXVOC-20261208-015", "SC-ENG-GAP23-000005", "SC-ENG-GAP23-000016", "SC-ENG-GAP27-000007", "SC-ENG-GAP30-000199", "SHR-ENG-EXVOC-20261208-005", "SC-ENG-GAP23-000013", "SC-ENG-GAP23-000017", "SC-ENG-GAP27-000012", "SC-ENG-GAP30-000201", "SC-ENG-GAP30-000225", "SC-ENG-VOCPLUS-20261205-003", "SC-ENG-VOCPLUS-20261205-006", "SC-ENG-GAP27-000015", "SC-ENG-GAP30-000215", "SC-ENG-GAP30-000070"]);
const origin='https://study.example';
(async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 const env={ASSETS:{fetch:()=>new Response('asset')}};
 const prior=globalThis.fetch;
 const call=async path=>{globalThis.fetch=async()=>new Response(csv,{status:200});try{const r=await api.default.fetch(new Request(origin+path),env);return {status:r.status,type:r.headers.get('content-type')||'text/plain',body:await r.text()}}finally{globalThis.fetch=prior}};
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  const unitBody=(await call('/study.html?subject=英語&major=all&unit=all&count=5&mode=normal&from=configure&unit_set=SHR-JHS-U-ENG-001')).body;
  const bank=JSON.parse(/const questions=(\[.*?\]);const socialOrder=/s.exec(unitBody)[1]);
  for(const size of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true},{viewport:{width:1280,height:900}}]){
  const context=await browser.newContext(size);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=new URL(route.request().url());
   if(u.origin!==origin)return route.fulfill({status:404,body:''});
   if(u.pathname==='/study-guides.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:guidesHtml});
   if(u.pathname==='/assets/editorial/guides-v2.json')return route.fulfill({contentType:'application/json',body:guides});
   if(['/unit.html','/study.html','/api/question-catalog.json'].includes(u.pathname)){const r=await call(u.pathname+u.search);return route.fulfill({status:r.status,contentType:r.type,body:r.body})}
   return route.fulfill({status:404,body:''})});
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
  // 既存の学習履歴（別単元の記録）を先に入れておく
  const seed={schema:1,answers:{'SC-ENG-PRI57-000001':{correct:true,subject:'英語',major:'文法・会話',minor:'間接疑問文'}}};
  await page.goto(origin+'/study-guides.html');await page.evaluate(s=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify(s)),seed);
  // 1. 解説ページ
  await page.goto(origin+'/study-guides.html?id=SHR-JHS-U-ENG-001');
  const toTop=page.getByRole('link',{name:'単元トップへ（問題数を選ぶ）'});await toTop.waitFor();
  assert.equal(await page.locator('#heading').innerText(),'英単語の意味と用法');assert(await fits(),'guide fits 390px');
  assert.equal(await page.locator('#practice a[href^="/study.html"]').count(),0,'guide has no path-count quiz links');
  // 2. 単元トップ
  await Promise.all([page.waitForURL(u=>u.pathname==='/unit.html'),toTop.click()]);
  assert.match(await page.locator('#count').innerText(),/公開問題 30問/);assert(await fits(),'unit top fits 390px');
  const box=await page.locator('#counts a').first().boundingBox();assert(box.height>=44,'tap target');assert(box.y+box.height<=size.viewport.height,'count buttons visible without scrolling');
  // 3. 5問を選ぶ→採点
  // 1問目だけわざと間違え、残りは正解する（採点の数字まで確かめる）
  async function answer(right){
   const text=(await page.locator('#question').innerText()).replace(/\s+/g,'');
   const q=bank.find(q=>text.includes(q.q.replace(/\s+/g,'')));assert(q,'question from the fixed set: '+text);
   const pick=right?q.answer:q.options.find(o=>o!==q.answer);
   const labels=await page.locator('#choices button').allInnerTexts();
   const at=labels.findIndex(t=>t.replace(/\s+/g,'').endsWith(pick.replace(/\s+/g,'')));assert(at>=0,labels.join('|'));
   await page.locator('#choices button').nth(at).click();await page.locator('#next').click();
  }
  async function run(n){
   await page.waitForFunction(n=>(document.querySelector('#progress')?.textContent||'').includes('1 / '+n+' 問'),n);
   assert(await fits(),'study fits 390px');
   for(let i=0;i<n;i++)await answer(i>0);
   await page.locator('#results').waitFor({state:'visible'});
   assert.match(await page.locator('#result-score').innerText(),new RegExp('全'+n+'問中 '+(n-1)+'問正解'));
  }
  await Promise.all([page.waitForURL(u=>u.pathname==='/study.html'&&u.searchParams.get('count')==='5'),page.getByRole('link',{name:'5問'}).click()]);
  await run(5);
  const back=page.locator('#return-guide');await back.waitFor({state:'visible'});
  assert.equal(await back.innerText(),'単元トップに戻る');assert.equal(await back.getAttribute('href'),'/unit.html?id=SHR-JHS-U-ENG-001');
  let store=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')));
  const answered=Object.keys(store.answers).filter(id=>id!=='SC-ENG-PRI57-000001');
  assert.equal(answered.length,5);assert(answered.every(id=>IDS.has(id)),'only fixed IDs: '+answered);
  assert.equal(store.schema,1);assert.deepEqual(store.answers['SC-ENG-PRI57-000001'],seed.answers['SC-ENG-PRI57-000001'],'existing record untouched');
  const unitRecord=store.answers[answered[0]];
  assert.equal(await page.locator('#result-unit').innerText(),'単元：英単語の意味と用法','formal unit name on this route');
  // 間違えた1問だけを復習しても、正式単元名と単元トップへの戻りが出る
  await page.locator('#review-wrong').click();
  await page.waitForFunction(()=>/1 \/ 1 問/.test(document.querySelector('#progress')?.textContent||''));
  await answer(true);await page.locator('#results').waitFor({state:'visible'});await back.waitFor({state:'visible'});
  assert.match(await page.locator('#result-score').innerText(),/全1問中 1問正解/);
  assert.equal(await page.locator('#result-unit').innerText(),'単元：英単語の意味と用法');
  // 4. 単元トップに戻って10問
  await Promise.all([page.waitForURL(u=>u.pathname==='/unit.html'),back.click()]);
  await Promise.all([page.waitForURL(u=>u.pathname==='/study.html'&&u.searchParams.get('count')==='10'),page.getByRole('link',{name:'10問'}).click()]);
  await run(10);
  store=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')));
  assert(Object.keys(store.answers).filter(id=>id!=='SC-ENG-PRI57-000001').every(id=>IDS.has(id)));
  // 5. 同じ問題を既存の範囲URLで解いたときと、記録の形が同じ
  const ctx2=await browser.newContext({viewport:{width:390,height:844}});const p2=await ctx2.newPage();
  await p2.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===origin&&u.pathname==='/study.html'){const r=await call(u.pathname+u.search);return route.fulfill({status:r.status,contentType:r.type,body:r.body})}return route.fulfill({status:404,body:''})});
  const legacy=new URLSearchParams({subject:'英語',major:'all',unit:'all',count:'all',mode:'normal',from:'configure'});legacy.append('range',JSON.stringify(['英単語','副詞・接続詞・前置詞']));
  await p2.goto(origin+'/study.html?'+legacy);await p2.waitForFunction(()=>/1 \/ 30 問/.test(document.querySelector('#progress')?.textContent||''));
  await p2.locator('#choices button').first().click();
  const legacyStore=await p2.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')));
  const legacyRecord=Object.values(legacyStore.answers)[0];
  assert.deepEqual(Object.keys(unitRecord).sort(),Object.keys(legacyRecord).sort(),'same record keys');
  // 記録の分類は問題そのものの元の分類のまま（正式名で上書きしない）
  const raw=JSON.parse(/const questions=(\[.*?\]);const socialOrder=/s.exec((await call('/study.html?subject=英語&major=all&unit=all&count=5&mode=normal&from=configure')).body)[1]).find(q=>q.id===answered[0]);
  assert.deepEqual([unitRecord.subject,unitRecord.major,unitRecord.minor],[raw.subject,raw.field_name,raw.topic_name]);
  assert.equal(legacyRecord.major,'英単語');assert.equal(legacyRecord.minor,'副詞・接続詞・前置詞');
  await ctx2.close();
  assert.deepEqual(errors,[]);
  console.log('unit-top browser: guide → unit top → 5問/10問 → score → review OK at '+size.viewport.width+'px; record',JSON.stringify(unitRecord));
  await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
