'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const origin='https://shirunoera.occompass-info.workers.dev';
const expected=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8'));
(async()=>{
 const get=async path=>{const r=await fetch(origin+path,{signal:AbortSignal.timeout(30000),redirect:'error',cache:'no-store'});assert(r.ok,path+' HTTP '+r.status);return r};
 const live=await (await get('/assets/editorial/guides-v2.json')).json();
 assert.deepEqual(live,expected,'deployed guide data mismatch');
 const catalog=await (await get('/api/question-catalog.json?display=2')).json();
 assert.equal(catalog.schema,1);assert(Array.isArray(catalog.questions));
 const ids=new Set();for(const q of catalog.questions){assert(q.id&&!ids.has(q.id));ids.add(q.id)}
 const counts=new Map(expected.guides.map(g=>[g.id,catalog.questions.filter(q=>q.subject===g.subject&&JSON.stringify([q.major,q.minor])===JSON.stringify(g.path)).length]));
 console.log('LIVE_COUNTS',JSON.stringify(Object.fromEntries(counts)));
 const inventory=new Map();
 for(const q of catalog.questions){
  if(!['社会','英語','国語'].includes(q.subject))continue;
  const path=q.subject==='社会'?[q.major,q.display_chapter,q.display_section]:q.subject==='国語'?[q.display_major||q.major,q.display_minor||q.minor]:[q.major,q.minor];
  if(path.some(x=>typeof x!=='string'||!x.trim()))continue;
  const k=JSON.stringify([q.subject,...path]);inventory.set(k,(inventory.get(k)||0)+1);
 }
 for(const [k,n] of inventory)if(n>=30)console.log('NEXT_UNIT',k,n);
 const html=await (await get('/study-guides.html')).text();
 assert(html.includes('from:"configure"')&&html.includes('問題数を再取得'),'fix not deployed');
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:850}});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const auditErrors=[];
   const goto=async path=>{const r=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:45000});assert(r&&r.ok(),path+' HTTP '+r?.status())};
   const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   await goto('/high-school');
   const entry=page.locator('#shared-guide-entry');assert(await entry.isVisible());
   assert(await page.locator('a.study-guide-link[href="/lessons.html"]').isVisible());
   await entry.click();await page.locator('.guide-unit-list article').first().waitFor();
   assert.equal(await page.locator('.guide-unit-list article').count(),expected.guides.length);
   assert(await fits(),'index overflow '+width);
   for(const g of expected.guides){
    await goto('/study-guides.html?'+new URLSearchParams({id:g.id}));
    await page.locator('#basics').waitFor();
    await page.waitForFunction(()=>{const p=document.querySelector('#practice');return p&&!p.innerText.includes('公開問題数を確認中')},{},{timeout:25000});
    assert.equal(await page.locator('#heading').innerText(),g.path.at(-1));
    assert.equal(await page.locator('#drill details').count(),5);
    const n=counts.get(g.id);assert(n>=30,'approved count below 30 '+g.id);
    const retry=page.getByRole('button',{name:'問題数を再取得'});
    for(let attempt=1;attempt<=2&&await retry.isVisible();attempt++){
     console.log('CATALOG_RETRY',width,g.id,attempt);
     await retry.click();
     await page.waitForFunction(()=>{const p=document.querySelector('#practice');return p&&!p.innerText.includes('公開問題数を確認中')},{},{timeout:25000});
    }
    if(await retry.isVisible()){auditErrors.push(g.id);console.log('CATALOG_FAIL',width,g.id);continue}
    assert.match(await page.locator('#practice').innerText(),/公開問題 \d+問/);
    const shown=Number((await page.locator('#practice').innerText()).match(/公開問題 (\d+)問/)[1]);
    assert(shown>=30,'visible count below 30 '+g.id);
    if(shown!==n)console.log('COUNT_CHANGED_DURING_AUDIT',g.id,n,shown);
    const links=page.locator('a[href^="/study.html?"]');assert.equal(await links.count(),4);
    for(const href of await links.evaluateAll(a=>a.map(x=>x.href))){const p=new URL(href).searchParams;assert.equal(p.get('subject'),g.subject);assert.equal(p.get('range'),JSON.stringify(g.path));assert.equal(p.get('from'),'configure')}
    await page.locator('#drill details summary').first().click();
    assert(await page.locator('#drill details p').first().isVisible());
    assert(await fits(),'overflow '+width+' '+g.id);
    // Read-only learning check: open the scoped quiz, do not answer or save history.
    if(width===390){
     const href=await links.first().getAttribute('href');
     let success=false;
     for(let attempt=1;attempt<=3;attempt++){
      const before=errors.length;
      try{
       const response=await page.goto(origin+href,{waitUntil:'domcontentloaded',timeout:45000});
       const status=response?.status();
       console.log('QUIZ_HTTP',g.id,attempt,status);
       if(status===503||status===429){console.log('QUIZ_TRANSIENT',g.id,attempt,(await page.locator('body').innerText()).slice(0,160));if(attempt<3)await new Promise(r=>setTimeout(r,1000*attempt));continue}
       assert(response?.ok(),'quiz HTTP '+status);
       await page.locator('#quiz').waitFor({state:'visible',timeout:15000});
       assert((await page.locator('#question').innerText()).trim().length>0,'empty question '+g.id);
       const p=new URL(page.url()).searchParams;assert.equal(p.get('subject'),g.subject);assert.equal(p.get('range'),JSON.stringify(g.path));
       assert.match(await page.locator('#progress').innerText(),/1\s*\/\s*5\s*問/);
       const unit=await page.locator('#video-unit').textContent();
       assert(unit.includes(g.subject)&&unit.includes(g.path.at(-1)),'scope mismatch '+unit);
       success=true;break;
      }catch(e){console.log('QUIZ_DIAGNOSTIC',g.id,attempt,JSON.stringify({error:String(e).slice(0,400),url:page.url(),body:(await page.locator('body').innerText().catch(()=>'' )).slice(0,260),pageErrors:errors.slice(before)}));break}
     }
     if(!success)auditErrors.push(g.id);
    }
    console.log('GUIDE CHECK',width,g.id,n,auditErrors.includes(g.id)?'QUIZ FAIL':'PASS');
   }
   assert.deepEqual(errors,[],'browser page errors '+width);await ctx.close();
   if(auditErrors.length){console.log('FAILED QUIZ UNITS',auditErrors.join(','));process.exitCode=1;}
  }
 }finally{await browser.close()}
 if(!process.exitCode)console.log('PASS all production guides and mobile quiz entry checks');
})().catch(e=>{console.error(e);process.exitCode=1});
