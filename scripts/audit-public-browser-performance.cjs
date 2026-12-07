'use strict';
// Public, read-only synthetic browser audit. No real user history, no writes to production.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const base='https://shirunoera.occompass-info.workers.dev';
const fs=require('node:fs');
const lessons=JSON.parse(fs.readFileSync('assets/editorial/lessons.json','utf8')).lessons.filter(r=>r.web_enabled);
const lesson=lessons.find(r=>r.article_published&&r.article_id==='EDIT-0002')||lessons[0];
const configs=[{name:'desktop',width:1280,height:850,throttle:false},{name:'mobile-slow',width:390,height:844,throttle:true}];
const urls=[
 {name:'home',path:'/high-school?smoke=1'},
 {name:'lesson-list',path:'/lessons.html?smoke=1'},
 {name:'lesson-detail',path:'/lessons.html?'+new URLSearchParams({chapter:lesson.display_chapter,section:lesson.display_section,smoke:'1'})}
];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  for(const config of configs)for(const target of urls){
   const context=await browser.newContext({viewport:{width:config.width,height:config.height},deviceScaleFactor:1,isMobile:config.throttle,hasTouch:config.throttle,serviceWorkers:'block'});
   const page=await context.newPage();
   const client=await context.newCDPSession(page);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.name));
   await client.send('Network.enable');await client.send('Network.setCacheDisabled',{cacheDisabled:true});
   if(config.throttle)await client.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});
   const allowed=new Set([new URL(base).origin,'https://fonts.googleapis.com','https://fonts.gstatic.com','https://assets.st-note.com']);
   await page.route('**/*',route=>{
    try{const u=new URL(route.request().url());if(allowed.has(u.origin)&&route.request().method()==='GET')return route.continue()}catch{}
    return route.abort();
   });
   await page.addInitScript(()=>{
    window.auditPaints={};window.auditTimes={};
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.auditPaints[e.name]=e.startTime}).observe({type:'paint',buffered:true})}catch{}
    const sample=()=>{
     const t=performance.now(),set=(key)=>{if(window.auditTimes[key]===undefined)window.auditTimes[key]=t};
     const subject=document.querySelector('[data-subject="社会"]');
     if(subject&&!subject.disabled&&subject.getClientRects().length)set('subjectSelectable');
     if(document.querySelector('#catalog-status')?.dataset.state==='ready')set('catalogReady');
     if(document.querySelector('.card .button'))set('lessonListReady');
     if(document.querySelector('#basics'))set('lessonDetailReady');
     if(document.querySelector('#drill')&&!document.querySelector('#drill').innerText.includes('確認中'))set('lessonCountsSettled');
     if(document.querySelector('.card-meta')?.textContent.includes('公開問題 ')&&!document.querySelector('.card-meta')?.textContent.includes('確認中'))set('lessonCountsSettled');
     if(document.querySelector('#configure.active'))set('settingsVisible');
    };
    new MutationObserver(sample).observe(document,{subtree:true,childList:true,attributes:true,characterData:true});document.addEventListener('DOMContentLoaded',sample);
   });
   let failure=null;
   try{
    const res=await page.goto(base+target.path,{waitUntil:'domcontentloaded',timeout:25000});
    if(!res||res.status()!==200)throw Error('navigation failed');
    if(target.name==='home'){
     await page.locator('[data-subject="社会"]').click({timeout:15000});
     await page.locator('#configure.active').waitFor({timeout:15000});
     await page.waitForFunction(()=>document.querySelector('#catalog-status')?.dataset.state!=='loading',{},{timeout:15000});
    }else if(target.name==='lesson-list'){
     await page.locator('.card .button').first().waitFor({timeout:15000});
     await page.waitForFunction(()=>{const n=document.querySelector('.card-meta');return n&&!n.textContent.includes('確認中')},{},{timeout:15000});
    }else{
     await page.locator('#basics').waitFor({timeout:15000});
     await page.waitForFunction(()=>{const p=document.querySelector('#drill');return p&&!p.innerText.includes('確認中')},{},{timeout:15000});
    }
   }catch(e){failure=e.name}
   const metrics=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const round=x=>Math.round(x);
    const times=Object.fromEntries(Object.entries({...window.auditTimes,...window.auditPaints}).map(([k,v])=>[k,round(v)]));
    if(nav)times.domContentLoaded=round(nav.domContentLoadedEventEnd);
    return {timesMs:times,lessonCountLinks:document.querySelectorAll('.practice-choices a').length,catalogState:document.querySelector('#catalog-status')?.dataset.state??null,fontState:document.fonts.status,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1};
   }).catch(()=>({timesMs:{}}));
   console.log('BROWSER_PERF '+JSON.stringify({profile:config.name,page:target.name,...metrics,errorCount:errors.length,failure}));
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error('Browser audit setup failed',e.name);process.exitCode=1});
