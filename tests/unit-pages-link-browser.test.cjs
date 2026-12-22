'use strict';
// 問題ページの同じ単元へ飛ばす単元ページ：「単元ページ→5問→採点→単元ページ→10問→採点」を、公開CSVの問題で通す。
// Run: PLAYWRIGHT_CORE=/opt/node-tools/node_modules/playwright node tests/unit-pages-link-browser.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const guidesHtml=fs.readFileSync('study-guides.html','utf8'),guides=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8'));
const csv=fs.readFileSync('data/published/questions.csv','utf8'),origin='https://study.example';
const units=guides.guides.filter(g=>g.id.startsWith('SHR-JHS-U-')&&!g.unit_set);
(async()=>{
 assert(units.length>=5);
 const api=await import('data:text/javascript;base64,'+fs.readFileSync('worker.js').toString('base64'));
 globalThis.fetch=async()=>new Response(csv,{status:200});
 const cache=new Map();
 const call=async path=>{if(!cache.has(path)){const r=await api.default.fetch(new Request(origin+path),{ASSETS:{fetch:()=>new Response('asset')}});cache.set(path,{status:r.status,contentType:r.headers.get('content-type')||'text/plain',body:await r.text()})}return cache.get(path)};
 const catalog=JSON.parse((await call('/api/question-catalog.json?display=2')).body).questions;
 const bank=JSON.parse(/const questions=(\[.*?\]);const socialOrder=/s.exec((await call('/study.html?subject=英語&major=all&unit=all&count=5&mode=normal&from=configure')).body)[1]);
 assert(units.every(g=>g.subject==='英語'),'他教科を足すときはbankも足す');
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  await Promise.all([{viewport:{width:390,height:844},isMobile:true,hasTouch:true},{viewport:{width:1280,height:900}}].map(async size=>{
   const context=await browser.newContext(size),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   let tamper=null;
   await page.route('**/*',async route=>{const u=new URL(route.request().url());
    if(u.origin!==origin)return route.fulfill({status:404,body:''});
    if(u.pathname==='/study-guides.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:guidesHtml});
    if(u.pathname==='/assets/editorial/guides-v2.json')return route.fulfill({json:tamper||guides});
    if(['/study.html','/api/question-catalog.json'].includes(u.pathname))return route.fulfill(await call(u.pathname+u.search));
    return route.fulfill({status:404,body:''})});
   const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
   const solve=async n=>{await page.waitForFunction(n=>(document.querySelector('#progress')?.textContent||'').includes('1 / '+n+' 問'),n);assert(await fits(),'study fits');
    for(let i=0;i<n;i++){await page.locator('#choices button').first().click();await page.locator('#next').click()}await page.locator('#results').waitFor({state:'visible'});assert.match(await page.locator('#result-score').innerText(),new RegExp('全'+n+'問中'))};
   for(const g of units){
    const count=catalog.filter(q=>q.subject===g.subject&&q.major===g.path[0]&&q.minor===g.path[1]).length;
    // 問題ページは、元の分類が違っていても表示上この単元に入る問題を含める
    const ids=new Set(bank.filter(q=>[[q.field_name,q.topic_name],[q.display_major,q.display_minor]].some(p=>p[0]===g.path[0]&&p[1]===g.path[1])).map(q=>q.id));
    assert(count>=10&&count<=ids.size,g.id);
    await page.goto(origin+'/study-guides.html?id='+g.id);await page.evaluate(()=>localStorage.clear());
    const quick=page.locator('#quick-practice');await quick.locator('a').first().waitFor();
    assert.equal(await page.locator('#heading').innerText(),g.path[1]);assert(await fits(),'unit page fits '+g.id);
    const b=await quick.locator('a').last().boundingBox();assert(b.height>=44&&b.y+b.height<=size.viewport.height,'buttons visible '+g.id);
    assert.match(await page.locator('#practice').innerText(),new RegExp('公開問題 '+count+'問'));
    if(g.hint)assert((await page.locator('#practice-hint').innerText()).includes(g.hint.title));
    await quick.getByRole('link',{name:'5問解く',exact:true}).click();await solve(5);
    const back=page.locator('#return-guide');await back.waitFor({state:'visible'});assert.equal(await back.innerText(),'単元ページに戻る');
    await Promise.all([page.waitForURL(u=>u.pathname==='/study-guides.html'&&u.searchParams.get('id')===g.id),back.click()]);
    await page.locator('#practice').getByRole('link',{name:'10問解く',exact:true}).click();await solve(10);
    const store=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')));
    const answered=Object.keys(store.answers);assert(answered.length>=10&&answered.every(id=>ids.has(id)),'only this unit '+g.id);
   }
   // 単元と問題の範囲が合わないURLでは、戻るリンクを出さない
   const p=new URLSearchParams({subject:'英語',major:'all',unit:'all',mode:'normal',count:'5',from:'configure',guide_id:units[0].id});p.append('range',JSON.stringify(units[1].path));
   await page.goto(origin+'/study.html?'+p);await solve(5);await page.waitForTimeout(300);assert(await page.locator('#return-guide').isHidden());
   assert.deepEqual(errors,[]);await context.close();
   console.log('unit pages (linked): '+units.length+' units OK at '+size.viewport.width+'px');
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
