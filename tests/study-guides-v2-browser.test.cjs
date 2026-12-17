'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const html=fs.readFileSync('study-guides.html','utf8');
const home=fs.readFileSync('home-v2.html','utf8');
const source=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8'));
const origin='https://test.invalid';
const rows=source.guides;
const quickEligible=g=>g.subject==='国語'||g.id==='MAT-001';
const quickGuide=rows.find(g=>g.id==='JPN-001');
assert(quickGuide);
const url=g=>origin+'/study-guides.html?'+new URLSearchParams({id:g.id});
const catalog={schema:1,questions:rows.flatMap((g,i)=>Array.from({length:g.id==='JPN-033'?60:g.id==='JPN-032'?30:31},(_,j)=>({id:'fixture-'+i+'-'+j,subject:g.subject,major:g.path[0],minor:g.path.at(-1),...(g.subject==='社会'?{display_chapter:g.path[1],display_section:g.path[2]}:g.subject==='国語'?{major:'原分類',minor:'原単元',display_major:g.path[0],display_minor:g.path[1]}:{})})))};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  for(const width of [320,360,390,768,1280]){
   const context=await browser.newContext({viewport:{width,height:850}});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   let feedStatus=200,dataStatus=200,guideData=source,feed=catalog,hold=null,catalogRequests=0;
   const clearCache=()=>page.evaluate(()=>sessionStorage.removeItem('shirunoera.guide-counts.v2'));
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',body:'/* fallback font */'});
    if(u.origin!==origin)return route.abort();
    if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
    if(u.pathname==='/study.html')return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><title>Mock study route</title>'});
    if(u.pathname==='/study-guides.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    if(u.pathname==='/assets/editorial/guides-v2.json')return route.fulfill({status:dataStatus,json:guideData});
    if(u.pathname==='/api/question-catalog.json'){catalogRequests++;if(hold)await hold;return route.fulfill({status:feedStatus,json:feed})}
    return route.fulfill({status:404,body:''});
   });
   const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   const quiz=()=>page.locator('a[href^="/study.html?"]');
   const ready=()=>page.waitForFunction(()=>document.querySelector('#status').textContent!=='解説を取得しています。');
   const drillReady=()=>page.waitForFunction(()=>{const p=document.querySelector('#practice');return p&&!p.innerText.includes('公開問題数を確認中')});
   await page.goto(origin+'/high-school');
   const entry=page.locator('#shared-guide-entry');
   assert(await entry.isVisible());assert(await page.locator('a.study-guide-link[href="/lessons.html"]').isVisible());
   assert(await fit(),'home overflow '+width);
   // JPN-032: public label only; the old range key must still reach the same 30 questions.
   await page.locator('[data-subject="国語"]').click();
   await page.getByRole('button',{name:'漢字の単元を展開',exact:true}).click();
   const kanji=page.getByRole('checkbox',{name:'入試漢字・過去問参考演習',exact:true});
   assert(await kanji.isVisible());
   assert.equal(await page.getByText('過去問実出題漢字',{exact:true}).count(),0);
   await page.locator('#range-none').click();
   await kanji.check();
   assert.match(await page.locator('#available').innerText(),/選択中：30問/);
   await page.locator('[data-n="5"]').click();
   assert(await fit(),'JPN-032 selection overflow '+width);
   await Promise.all([page.waitForURL(u=>u.pathname==='/study.html'),page.locator('#start').click()]);
   const params=new URL(page.url()).searchParams;
   assert.equal(params.get('range'),JSON.stringify(['漢字','過去問実出題漢字']));
   assert.equal(params.get('classification'),'jp-v2');
   assert.equal(params.get('count'),'5');
   await page.goto(origin+'/high-school');
   await entry.click();await ready();
   assert.equal(await page.locator('.guide-unit-list article').count(),rows.length);
   assert(await fit(),'index overflow '+width);
   const subjectNav=page.getByRole('navigation',{name:'教科から探す'});
   assert.equal(await subjectNav.locator('a').count(),5);
   const jpn=rows.filter(g=>g.subject==='国語'),groups=[...new Set(jpn.map(g=>g.path[0]))];
   await subjectNav.locator('a[href="#guide-subject-0"]').click();
   assert.equal(new URL(page.url()).hash,'#guide-subject-0');
   const groupNav=page.getByRole('navigation',{name:'国語の分類から探す'});
   assert.equal(await groupNav.locator('a').count(),groups.length);
   for(const [i,group] of groups.entries()){
    const section=page.locator('#guide-jpn-'+i);
    const expected=jpn.filter(g=>g.path[0]===group).map(g=>'/study-guides.html?'+new URLSearchParams({id:g.id}));
    assert.deepEqual(await section.locator('article a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),expected);
    await groupNav.locator('a[href="#guide-jpn-'+i+'"]').click();
    assert.equal(new URL(page.url()).hash,'#guide-jpn-'+i);
   }
   assert(await fit(),'group navigation overflow '+width);
   await page.goto(origin+'/study-guides.html#guide-subject-0');await ready();
   assert(await page.locator('#guide-subject-0 h2').isVisible());
   assert.equal(await page.locator('.guide-unit-list article').count(),rows.length);
   const before=catalogRequests;
   for(const g of rows){
    await page.goto(url(g));await ready();await drillReady();
    assert.equal(await page.locator('#heading').innerText(),g.id==='JPN-032'?'入試漢字・過去問参考演習':g.path.at(-1));
    if(g.id==='JPN-032'){assert.match(await page.locator('#basics').innerText(),/公式過去問そのものではありません/);assert.match(await page.locator('#basics').innerText(),/全件照合は完了していません/)}
    assert.equal(await page.locator('#drill details').count(),5);
    const toc=page.getByRole('navigation',{name:'ページ内の目次'});
    assert.equal(await toc.locator('a').count(),g.subject==='国語'?4:3);
    if(g.subject==='国語'){
     assert.equal(await page.locator('.worked-example').count(),g.examples.length);
     assert.equal(await page.locator('.example-answer').count(),g.examples.length);
     assert.match(await page.locator('.example-answer').first().innerText(),/^解答・解説：/);
     const jump=toc.getByRole('link',{name:'問題演習',exact:true});
     const box=await jump.boundingBox();assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1);
     await jump.click();assert.equal(new URL(page.url()).hash,'#practice');
     assert.equal(await page.locator('.back-link').getAttribute('href'),'/study-guides.html#guide-subject-0');
     await page.evaluate(()=>window.scrollTo(0,0));
    }
    assert.equal(await quiz().count(),(g.id==='JPN-033'?5:4)+(quickEligible(g)?1:0));
    const top=page.locator('#quick-practice a');
    assert.equal(await top.count(),quickEligible(g)?1:0);
    if(quickEligible(g)){
     const bottom=page.locator('#practice').getByRole('link',{name:'5問',exact:true});
     assert.equal(await top.getAttribute('href'),await bottom.getAttribute('href'));
     assert.equal(await top.innerText(),(g.id==='JPN-032'?'入試漢字・過去問参考演習':g.path.at(-1))+'を5問解く');
     const b=await top.boundingBox();assert(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1&&b.y+b.height<=850,'quick entry fit '+g.id+' '+width);
    }
    if(g.id==='JPN-033'){const links=await quiz().evaluateAll(a=>a.map(x=>new URL(x.href).searchParams.get('practice_set')).filter(Boolean));assert.deepEqual(links,['JPN-READ-SET-1','JPN-READ-SET-2']);}
    for(const href of await quiz().evaluateAll(a=>a.map(x=>x.href))){
     const p=new URL(href).searchParams;
     assert.equal(p.get('subject'),g.subject);assert.equal(p.get('range'),JSON.stringify(g.path));assert.equal(p.get('from'),'configure');assert.equal(p.get('classification'),g.subject==='国語'?'jp-v2':null);assert.deepEqual(p.getAll('guide_id'),g.subject==='国語'?[g.id]:[]);
    }
    const first=page.locator('#drill details').first();
    assert.equal(await first.getAttribute('open'),null);
    await first.locator('summary').click();
    assert(await first.locator('p').first().isVisible());
    assert(await fit(),'detail overflow '+width+' '+g.id);
    const box=await first.locator('summary').boundingBox();assert(box&&box.height>=44);
   }
   assert.equal(catalogRequests-before,1,'one validated catalog per tab within TTL');
   await page.goto(url(quickGuide));await ready();await drillReady();
   const cached=page.getByRole('button',{name:'最新の問題数を取得'});
   assert(await cached.isVisible());
   let releaseRefresh;hold=new Promise(resolve=>{releaseRefresh=resolve});
   feedStatus=503;await cached.click();assert.equal(await quiz().count(),0,'no stale quick or bottom link while refreshing');
   releaseRefresh();hold=null;await drillReady();
   assert.equal(await quiz().count(),0,'forced refresh cannot use stale count');
   feedStatus=200;await page.getByRole('button',{name:'問題数を再取得'}).click();await drillReady();assert.equal(await quiz().count(),5);
   await page.evaluate(()=>{const k='shirunoera.guide-counts.v2',d=JSON.parse(sessionStorage.getItem(k));d.at=Date.now()-60001;sessionStorage.setItem(k,JSON.stringify(d))});
   const expiredBefore=catalogRequests;await page.goto(url(rows[0]));await ready();await drillReady();assert.equal(catalogRequests,expiredBefore+1);
   await clearCache();
   let release;hold=new Promise(resolve=>{release=resolve});
   await page.goto(url(quickGuide),{waitUntil:'domcontentloaded'});await ready();
   assert(await page.locator('#basics').isVisible());assert.equal(await quiz().count(),0);
   release();hold=null;await drillReady();assert.equal(await page.locator('#quick-practice a').count(),1);
   for(const count of [4,5]){
    await clearCache();feedStatus=200;feed={schema:1,questions:catalog.questions.filter(q=>q.subject===quickGuide.subject&&q.display_major===quickGuide.path[0]&&q.display_minor===quickGuide.path[1]).slice(0,count)};
    const requests=catalogRequests;await page.goto(url(quickGuide));await ready();await drillReady();
    assert.equal(catalogRequests,requests+1,'one request for both entries');
    assert.equal(await page.locator('#quick-practice a').count(),count===5?1:0);
    assert.equal(await page.locator('#practice').getByRole('link',{name:'5問',exact:true}).count(),count===5?1:0);
    if(count===5){await Promise.all([page.waitForURL(u=>u.pathname==='/study.html'),page.locator('#quick-practice a').click()]);const p=new URL(page.url()).searchParams;assert.equal(p.get('range'),JSON.stringify(quickGuide.path));assert.equal(p.get('count'),'5');}
   }
   for(const status of [503,200]){
    await clearCache();feedStatus=status;feed={schema:1,questions:[]};
    await page.goto(url(quickGuide));await ready();await drillReady();assert.equal(await quiz().count(),0);
   }
   await clearCache();feedStatus=503;feed=catalog;
   await page.goto(url(quickGuide));await ready();await drillReady();
   assert.equal(await quiz().count(),0);
   const retry=page.getByRole('button',{name:'問題数を再取得'});assert(await retry.isVisible());
   feedStatus=200;await retry.click();await drillReady();assert.equal(await quiz().count(),5);
   assert.equal(await retry.count(),0);
   await page.goto(origin+'/study-guides.html?id=unknown');await ready();assert.equal(await quiz().count(),0);
   // Isolated consolidation fixture: retired records removed, canonical content unchanged.
   // Catalog remains synthetic and uses legacy paths; this is not new-DB acceptance.
   const pairs=[['JPN-010','JPN-009'],['JPN-025','JPN-019'],['JPN-022','JPN-021'],['JPN-027','JPN-005'],['JPN-028','JPN-005'],['JPN-033','JPN-026'],['JPN-035','JPN-034']];
   const retired=new Set(pairs.map(x=>x[0]));
   guideData={...source,guides:rows.filter(g=>!retired.has(g.id)),guide_aliases:pairs};
   await clearCache();feed=catalog;feedStatus=200;
   await page.goto(origin+'/study-guides.html');await ready();
   assert.equal(await page.locator('.guide-unit-list article').count(),rows.length-pairs.length);
   for(const [oldId,targetId] of pairs){
    assert.equal(await page.locator('a[href="/study-guides.html?id='+oldId+'"]').count(),0);
    const target=rows.find(g=>g.id===targetId);assert(target);
    await page.goto(origin+'/study-guides.html?id='+oldId);await ready();await drillReady();
    assert.equal(await page.locator('#heading').innerText(),target.path.at(-1));
    assert.equal(await page.locator('#drill details').count(),5);
    assert(await fit(),'retired URL overflow '+oldId+' '+width);
    for(const href of await quiz().evaluateAll(a=>a.map(x=>x.href))){
     const p=new URL(href).searchParams;
     assert.equal(p.get('guide_id'),targetId);assert.equal(p.get('range'),JSON.stringify(target.path));
    }
    await page.goto(url(target));await ready();await drillReady();
    assert.equal(await page.locator('#heading').innerText(),target.path.at(-1));
    assert.equal(await page.locator('#drill details').count(),5);
    await page.goto(origin+'/study-guides.html');await ready();
   }
   for(const query of ['id=JPN-999','id=__proto__','id=constructor','id=JPN-010&id=JPN-009','id=JPN-010&id=JPN-010']){
    await page.goto(origin+'/study-guides.html?'+query);await ready();
    assert.equal(await page.locator('#heading').innerText(),'解説準備中');
    assert.equal(await quiz().count(),0);
   }
   for(const invalid of [[...pairs,pairs[0]],[['JPN-010','JPN-999']],[['JPN-009','JPN-005']],[['JPN-010','MAT-001']]]){
    guideData={...guideData,guide_aliases:invalid};
    await page.goto(origin+'/study-guides.html?id=JPN-010');await ready();
    assert.match(await page.locator('#status').innerText(),/取得できません/);
    assert.equal(await quiz().count(),0);
   }
   guideData=source;
   dataStatus=503;await page.goto(origin+'/study-guides.html');await ready();assert.match(await page.locator('#status').innerText(),/取得できません/);
   assert.deepEqual(errors,[],'page errors '+width);
   await context.close();console.log('PASS guide browser '+width+'px');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
