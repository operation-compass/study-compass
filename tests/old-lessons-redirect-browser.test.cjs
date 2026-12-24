'use strict';
// 以前の歴史の解説ページ（lessons.html）の全URLと、ホームの「単元解説へ」が、実在する新しいページへ着くか確かめる。
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const origin='https://test.invalid',read=f=>fs.readFileSync(f,'utf8');
const pages={'/lessons.html':read('lessons.html'),'/study-guides.html':read('study-guides.html'),'/high-school':read('home-v2.html')};
const guides=JSON.parse(read('assets/editorial/guides-v2.json'));
const history=guides.guides.filter(g=>g.id.startsWith('SHR-JHS-U-SOC-')&&g.path[0]==='歴史');
const old=JSON.parse(read('assets/editorial/lessons.json')).lessons.map(r=>[r.display_chapter,r.display_section]);
const LIST=new Set(['近世/江戸時代','近代/明治時代','原始・古代/原始・古代のまとめ']);
const url=([chapter,section])=>origin+'/lessons.html?'+new URLSearchParams({chapter,section});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  const page=await (await browser.newContext({viewport:{width:390,height:844}})).newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const catalog={schema:1,questions:[['近世','江戸時代'],['中世','戦国時代']].map(([a,b],i)=>({id:'q'+i,subject:'社会',major:'歴史',minor:b,display_chapter:a,display_section:b,unit_path:['歴史',a,b]}))};
  await page.route('**/*',route=>{const u=new URL(route.request().url());
   if(u.origin!==origin)return route.abort();
   if(pages[u.pathname])return route.fulfill({contentType:'text/html; charset=utf-8',body:pages[u.pathname]});
   if(u.pathname==='/assets/editorial/guides-v2.json')return route.fulfill({json:guides});
   if(u.pathname==='/api/question-catalog.json')return route.fulfill({json:catalog});
   return route.fulfill({status:404,body:''})});
  const landed=async()=>{await page.waitForURL('**/study-guides.html*');await page.waitForFunction(()=>document.querySelector('#status')?.textContent==='');const u=new URL(page.url());return {id:u.searchParams.get('id'),hash:u.hash,heading:await page.locator('#heading').innerText()}};
  for(const pair of old){
   await page.goto(url(pair),{waitUntil:'commit'});const at=await landed(),key=pair.join('/');
   if(LIST.has(key)){assert.deepEqual([at.id,at.hash],[null,'#guide-subject-3'],key);assert.match(await page.locator('#guide-subject-3 h2').first().innerText(),/社会/)}
   else{const g=history.find(x=>x.id===at.id);assert(g,key+' → '+at.id);assert.notEqual(at.heading,'解説準備中',key);console.log(key,'→',g.path.at(-1))}
  }
  // 新しい単元と同じ名前の範囲（ホームから来る）は、その単元へ着く。
  for(const g of history){const chapter=g.path[1]==='現代'?null:g.path[1];if(!chapter||['世界の古代文明と宗教のおこり','戦国・安土桃山時代','大正デモクラシーと社会'].includes(g.path[2]))continue;
   await page.goto(url([chapter,g.path[2]]),{waitUntil:'commit'});assert.equal((await landed()).id,g.id,g.path.join('/'))}
  for(const pair of [['知らない章','知らない単元'],['__proto__','toString']]){await page.goto(url(pair),{waitUntil:'commit'});assert.equal((await landed()).hash,'#guide-subject-3')}
  await page.goto(origin+'/lessons.html',{waitUntil:'commit'});assert.deepEqual([(await landed()).id,new URL(page.url()).hash],[null,'']);
  assert.equal(await page.locator('a[href^="/lessons.html"]').count(),0);
  // ホームの範囲選択から開き、「戻る」でホームに戻れる（案内ページで足止めしない）。
  await page.goto(origin+'/high-school?subject=社会');const link=page.locator('a[href^="/lessons.html?"][aria-label="戦国時代の解説へ"]');
  await link.waitFor({state:'attached'});await link.evaluate(a=>a.click());assert.equal((await landed()).id,'SHR-JHS-U-SOC-039');
  await page.goBack();await page.waitForURL('**/high-school*');
  assert.deepEqual(errors,[]);console.log('PASS old lesson URLs',old.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
