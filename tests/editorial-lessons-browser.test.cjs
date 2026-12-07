'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const html=fs.readFileSync('lessons.html','utf8');
const source=JSON.parse(fs.readFileSync('assets/editorial/lessons.json','utf8'));
const home=fs.readFileSync('home-v2.html','utf8');
const rows=source.lessons.filter(r=>r.web_enabled);
const genko=rows.find(r=>r.article_id==='EDIT-0001');
const kofun=rows.find(r=>r.lesson_id==='LESSON-HIS-0002');
assert(kofun.article_published&&kofun.article_id==='EDIT-0010'&&kofun.cover_url&&kofun.article_title);
const paleolithic=rows.find(r=>r.article_id==='EDIT-0002');
assert(paleolithic?.article_published&&paleolithic.cover_url&&paleolithic.display_section==='旧石器時代');
assert.equal(paleolithic.note_url,'https://note.com/shirunoera/n/nd18549cbf263');
assert.deepEqual(rows.filter(r=>r.article_published).map(r=>r.article_id).sort(),['EDIT-0002','EDIT-0010']);
const independent=rows.find(r=>r.article_id===null);
const videoRow=rows.find(r=>r.video_url);
assert(rows.length>=27,'protect existing and newly added published units');
for(const id of ['LESSON-HIS-0021','LESSON-HIS-0022','LESSON-HIS-0023','LESSON-HIS-0024'])assert(rows.some(r=>r.lesson_id===id),'new lesson missing '+id);
assert(genko&&genko.cover_url&&genko.cover_web_url&&independent&&videoRow);
const origin='https://test.invalid';
const url=r=>origin+'/lessons.html?'+new URLSearchParams({chapter:r.display_chapter,section:r.display_section});
const pathOf=r=>JSON.stringify([r.major,r.display_chapter,r.display_section]);
const key=r=>r.lesson_id||r.article_id;
assert.equal(new Set(rows.map(key)).size,rows.length);
assert.equal(new Set(rows.map(pathOf)).size,rows.length);
const counts=rows.map((_,i)=>[8,31,0,12,30][Math.min(i,4)]);
const questions=rows.flatMap((r,i)=>Array.from({length:counts[i]},(_,j)=>({id:'fixture-'+i+'-'+j,subject:r.subject,major:r.major,minor:r.display_section,display_chapter:r.display_chapter,display_section:r.display_section})));
const missing={display_chapter:'検証用章',display_section:'未掲載の検証単元'};
questions.push({id:'fixture-missing',subject:'社会',major:'歴史',minor:missing.display_section,...missing});
assert(questions.every(q=>['id','subject','major','minor'].every(k=>typeof q[k]==='string'&&q[k].trim())),'fixture must satisfy home catalog contract');
const catalog={schema:1,questions};
const countFixture={schema:1,counts:[...rows.map((r,i)=>({path:JSON.parse(pathOf(r)),count:counts[i]})).filter(r=>r.count>0),{path:["歴史",missing.display_chapter,missing.display_section],count:1}]};

const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+WefkAAAAASUVORK5CYII=','base64');
const original=new URL(genko.cover_url,origin).href,light=new URL(genko.cover_web_url,origin).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,360,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:850}});
  const page=await context.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  let lessons=source,feed=countFixture,lessonStatus=200,feedStatus=200,failLight=false,failOriginal=false,holdCounts=null;
  let holdFonts=null,fontFails=false;
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.href===kofun.cover_url||u.href===paleolithic.cover_url)return route.fulfill({contentType:'image/png',body:pixel});
   if(u.href===light||u.href===original){
    if(u.href===light?failLight:failOriginal)return route.abort();
    return route.fulfill({contentType:'image/png',body:pixel});
   }
   if(u.hostname==='fonts.googleapis.com'){
    if(holdFonts)await holdFonts;
    if(fontFails)return route.abort();
    return route.fulfill({contentType:'text/css',body:'/* simulated nonblocking font CSS */'});
   }
   if(u.origin!==origin)return route.abort();
   if(u.pathname==='/lessons.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
   if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
   if(u.pathname==='/assets/editorial/lessons.json')return route.fulfill({status:lessonStatus,json:lessons});
   if(u.pathname==='/api/question-catalog.json')return route.fulfill({status:200,json:catalog});
   if(u.pathname==='/api/lesson-counts.json'){if(holdCounts)await holdCounts;return route.fulfill({status:feedStatus,json:feed})}
   return route.fulfill({status:404,body:''});
  });
  const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  const ready=()=>page.waitForFunction(()=>document.querySelector('#status').textContent!=='解説と公開問題を確認しています。');
  const drillReady=()=>page.waitForFunction(()=>{const p=document.querySelector('#drill');return p&&!p.innerText.includes('公開問題数を確認中')});
  const open=async r=>{await page.goto(url(r));await ready()};
  const loadCover=async()=>{await page.locator('#editorial').scrollIntoViewIfNeeded();await page.locator('.article-cover img').scrollIntoViewIfNeeded()};
  const quiz=()=>page.locator('a[href^="/study.html?"]');
  const note=()=>page.locator('a[href^="https://note.com/"]');
  // Deliberately hold the remote stylesheet: fallback text and lesson links
  // must render before the font CSS arrives. Verify eventual media activation.
  let releaseFonts;holdFonts=new Promise(resolve=>{releaseFonts=resolve});
  await page.goto(origin+'/lessons.html',{waitUntil:'domcontentloaded'});await ready();
  assert.equal(await page.locator('.card').count(),rows.length);
  assert(await page.locator('.card-body .button').first().isVisible());
  assert.equal(await page.locator('#editorial-fonts').getAttribute('media'),'print');
  releaseFonts();holdFonts=null;
  await page.waitForFunction(()=>document.querySelector('#editorial-fonts').media==='all');
  fontFails=true;
  await page.goto(url(rows[0]),{waitUntil:'domcontentloaded'});await ready();await drillReady();
  assert(await page.locator('#basics').isVisible());
  assert(await fit(),'fallback font overflow '+width);
  fontFails=false;
  console.log('PASS nonblocking remote stylesheet and font failure fallback at '+width+'px');
  // The lesson itself must remain usable even while counts are held back.
  let releaseCounts;holdCounts=new Promise(resolve=>{releaseCounts=resolve});
  await page.goto(url(rows[0]),{waitUntil:'domcontentloaded'});await ready();
  assert.equal(await page.locator('#page-title').innerText(),rows[0].display_section);
  assert(await page.locator('#basics').isVisible());
  assert.match(await page.locator('#drill').innerText(),/公開問題数を確認中/);
  assert.equal(await quiz().count(),0);
  assert(!requests.some(u=>new URL(u).pathname==='/api/question-catalog.json'));
  releaseCounts();holdCounts=null;await drillReady();
  assert.match(await page.locator('#drill').innerText(),/公開問題 8問/);
  await page.goto(origin+'/lessons.html');await ready();
  assert.equal(await page.locator('.card').count(),rows.length);
  assert.deepEqual(await page.locator('.card .unit-title').allTextContents(),rows.map(r=>r.display_section));
  assert.deepEqual(await page.locator('.card-index').allTextContents(),rows.map((_,i)=>String(i+1).padStart(2,'0')));
  assert.equal(await page.locator('.card-body .button').count(),rows.length);
  assert.equal(await page.locator('.chapter-nav a').count(),new Set(rows.map(r=>r.display_chapter)).size);
  for(const grid of await page.locator('.grid').all())assert.equal(await grid.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),width<=540?1:2);
  assert(await fit(),'list overflow '+width);
  await page.evaluate(()=>localStorage.setItem('shirunoera.learning.v1','{"answers":{"existing":{"correct":true}}}'));
  const history=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
  for(let i=0;i<rows.length;i++){
   const r=rows[i],n=counts[i];await open(r);await drillReady();
   assert.equal(await page.locator('#page-title').innerText(),r.display_section);
   assert.equal(await page.locator('#subtitle').innerText(),r.title);
   assert.equal(await page.locator('.points li').count(),r.points.length);
   assert.equal(await page.locator('.terms dt').count(),r.terms.length);
   assert.equal(await page.locator('.exam li').count(),r.exam_points.length);
   const hasArticle=!!r.article_published,hasVideo=!!r.video_url;
   const mediaIds=[...(hasVideo?['video']:[]),...(hasArticle?['editorial']:[])];
   assert.deepEqual(await page.locator('.panel .section-label').allTextContents(),[...(hasVideo?['WATCH / WEB LESSON']:[]),...(hasArticle?['READ / EDITORIAL']:[]),'01 / BASIC KNOWLEDGE','02 / STUDY DRILL']);
   assert.deepEqual(await page.locator('.section-nav a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),[...mediaIds.map(id=>'#'+id),'#basics','#drill']);
   assert.deepEqual(await page.locator('.detail-layout>.panel').evaluateAll(nodes=>nodes.map(a=>a.id)),['basics','drill']);
   assert.equal(await page.locator('.detail-layout>.media-lead').count(),mediaIds.length?1:0);
   assert.deepEqual(await page.locator('.media-lead>.panel').evaluateAll(nodes=>nodes.map(a=>a.id)),mediaIds);
   if(mediaIds.length)assert(await page.evaluate(()=>document.querySelector('.media-lead').compareDocumentPosition(document.querySelector('#basics'))&Node.DOCUMENT_POSITION_FOLLOWING),'media must precede basics');
   assert.equal(await page.locator('.supplement-pending').count(),0);
   if(mediaIds.length)assert(await page.evaluate(()=>document.querySelector('.media-lead').getBoundingClientRect().bottom<=document.querySelector('#basics').getBoundingClientRect().top+1),'media must visually precede basics '+width);
   assert.equal(await page.locator('.detail-layout').evaluate(e=>getComputedStyle(e).display),width<=700?'flex':'grid');
   for(const b of await page.locator('.section-nav a, .practice-choices a').evaluateAll(nodes=>nodes.map(a=>({height:a.getBoundingClientRect().height,width:a.getBoundingClientRect().width}))))assert(b.height>=44&&b.width>=44,'small tap target '+width);
   await page.locator('.section-nav a[href="#drill"]').click();assert.equal(new URL(page.url()).hash,'#drill');
   assert.equal(await page.locator('.unit-nav a').count(),(i>0?1:0)+(i<rows.length-1?1:0));
   if(hasArticle){assert.equal(await note().count(),1);assert.equal(await note().getAttribute('href'),r.note_url);assert.equal(await note().getAttribute('target'),'_blank');assert.equal(await note().getAttribute('rel'),'noopener noreferrer')}
   else {assert.equal(await note().count(),0);assert.equal(await page.locator('#editorial').count(),0);assert.equal(await page.locator('.article-cover img').count(),0);assert.equal(await page.locator('.section-nav a[href="#editorial"]').count(),0)}
   if(r===kofun||r===paleolithic){assert.equal(await page.locator('#editorial h3').innerText(),r.article_title||r.title);await loadCover();await page.waitForFunction(()=>{const p=document.querySelector('.article-cover img');return p&&p.complete&&p.naturalWidth>0});}
   assert.equal(await page.locator('iframe').count(),0);
   if(r.video_url){
    const before=requests.length;
    await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).click();
    const embed='https://www.youtube-nocookie.com/embed/'+new URL(r.video_url).searchParams.get('v');
    assert.equal(await page.locator('.video-frame').getAttribute('src'),embed);
    assert(!requests.slice(0,before).some(v=>v===embed),'embed requested before click');
   }else {assert.equal(await page.locator('#video').count(),0);assert.equal(await page.locator('.section-nav a[href="#video"]').count(),0)}
   if(r.cover_url&&r.article_published){
    assert.equal(await page.locator('.article-cover img').getAttribute('src'),new URL(r.cover_web_url||r.cover_url,origin).href);
    assert.equal(await page.locator('.article-cover img').getAttribute('alt'),r.cover_alt);
    assert.equal(await page.locator('.article-cover img').getAttribute('referrerpolicy'),'no-referrer');
    assert.equal(await page.locator('.article-cover figcaption').count(),1);
   }else assert.equal(await page.locator('.editorial-mark').count(),hasArticle?1:0);
   const links=await quiz().evaluateAll(nodes=>nodes.map(a=>{const u=new URL(a.href);return [u.searchParams.get('count'),u.searchParams.get('range'),u.searchParams.get('subject')]}));
   const expected=n?[...[5,10,20].filter(k=>n>=k).map(String),'all']:[];
   assert.deepEqual(links,expected.map(k=>[k,pathOf(r),'社会']));
   if(n)assert.match(await page.locator('#drill').innerText(),new RegExp('ALL（'+n+'問）'));
   else assert.match(await page.locator('#drill').innerText(),/公開問題は準備中/);
   assert(await fit(),'detail overflow '+width+' '+r.display_section);
   assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);
  }
  // Use a hypothetical published Genko fixture only for fallback regression, never production data.
  lessons={...source,lessons:source.lessons.map(r=>r===genko?{...r,article_published:true}:r)};
  // Primary image, original fallback, then text fallback. Test real error events with mocked requests.
  await open(genko);await loadCover();
  await page.waitForFunction(()=>{const p=document.querySelector('.article-cover img');return p&&p.complete&&p.naturalWidth>0});
  assert.equal(await page.locator('.article-cover img').getAttribute('src'),light);
  failLight=true;await open(genko);await page.locator('#editorial').scrollIntoViewIfNeeded();
  await page.waitForFunction(u=>{const p=document.querySelector('.article-cover img');return p&&p.src===u&&p.complete&&p.naturalWidth>0},original);
  assert.equal(await note().count(),1);
  failOriginal=true;await open(genko);await page.locator('#editorial').scrollIntoViewIfNeeded();
  await page.locator('.editorial-mark').waitFor();
  assert.equal(await page.locator('.article-cover').count(),0);assert.equal(await note().count(),1);
  failLight=failOriginal=false;
  for(const invalid of ['https://example.com/cover.png',original.replace('https://','http://'),original+'&token=unapproved']){
   lessons={...source,lessons:source.lessons.map(r=>r===genko?{...r,article_published:true,cover_url:invalid}:r)};
   await open(genko);assert.equal(await page.locator('.article-cover').count(),0);assert.equal(await page.locator('.editorial-mark').count(),1);
  }
  lessons={...source,lessons:source.lessons.map(r=>r===genko?{...r,article_published:true,cover_web_url:'https://example.com/unapproved.webp'}:r)};
  await open(genko);assert.equal(await page.locator('.article-cover img').getAttribute('src'),original);
  lessons=source;
  // Missing but catalogued unit, unknown unit, and explicitly disabled unit.
  await open(missing);await quiz().first().waitFor();assert.match(await page.locator('#page-title').innerText(),/準備中/);assert.equal(await quiz().count(),1);
  await open({...missing,display_section:'存在しない単元'});assert.equal(await quiz().count(),0);
  lessons={...source,lessons:source.lessons.map(r=>r===rows[0]?{...r,web_enabled:false}:r)};
  await open(rows[0]);assert.match(await page.locator('#page-title').innerText(),/準備中/);assert.equal(await note().count(),0);assert.equal(await quiz().count(),0);
  lessons={...source,lessons:source.lessons.map(r=>r===genko?{...r,article_published:false}:r)};
  await open(genko);assert.equal(await note().count(),0);assert.equal(await page.locator('#editorial').count(),0);assert.equal(await page.locator('.section-nav a[href="#editorial"]').count(),0);
  // Both media types must be ordered video first, then article, then basics.
  lessons={...source,lessons:source.lessons.map(r=>r===paleolithic?{...r,video_url:videoRow.video_url}:r)};
  await open(paleolithic);assert.deepEqual(await page.locator('.media-lead>.panel').evaluateAll(nodes=>nodes.map(a=>a.id)),['video','editorial']);
  assert.deepEqual(await page.locator('.section-nav a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),['#video','#editorial','#basics','#drill']);
  assert.equal(await page.locator('iframe').count(),0);assert(await fit(),'dual media overflow '+width);
  // An independent video can be added without an article.
  const videoId='abcdefghijk';
  lessons={...source,lessons:source.lessons.map(r=>r===independent?{...r,video_url:'https://www.youtube.com/watch?v='+videoId}:r)};
  await open(independent);assert.equal(await note().count(),0);assert.equal(await page.locator('iframe').count(),0);
  await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).click();
  assert.equal(await page.locator('.video-frame').getAttribute('src'),'https://www.youtube-nocookie.com/embed/'+videoId);
  for(const invalid of ['javascript:alert(1)','https://example.com/watch?v='+videoId,'https://www.youtube.com/watch?v=bad']){
   lessons={...source,lessons:source.lessons.map(r=>r===independent?{...r,video_url:invalid}:r)};
   await open(independent);assert.equal(await page.locator('iframe').count(),0);assert.equal(await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).count(),0);
  }
  // Preserve fail-closed association, ID and path checks.
  const changed=fields=>source.lessons.map(r=>r===independent?{...r,...fields}:r);
  for(const invalidRows of [changed({lesson_id:undefined}),changed({article_published:true}),changed({note_url:genko.note_url}),changed({cover_url:original}),changed({cover_web_url:genko.cover_web_url}),changed({article_id:genko.article_id,note_url:genko.note_url}),changed({display_chapter:genko.display_chapter,display_section:genko.display_section}),[...source.lessons,{...independent,...missing}],source.lessons.map(r=>r===genko?{...r,note_url:'javascript:alert(1)'}:r)]){
   lessons={...source,lessons:invalidRows};await open(independent);assert.match(await page.locator('#status').innerText(),/取得できません/);assert.equal(await note().count(),0);assert.equal(await page.locator('a[href^="javascript:"]').count(),0);
  }
  lessons={...source,lessons:[]};await page.goto(origin+'/lessons.html');await ready();assert.match(await page.locator('#status').innerText(),/準備中/);
  lessons=source;feedStatus=503;await open(rows[0]);await drillReady();assert.match(await page.locator('#drill').innerText(),/公開問題数を確認できません/);assert.equal(await quiz().count(),0);
  feedStatus=200;feed={...countFixture,counts:[...countFixture.counts,countFixture.counts[0]]};await open(rows[0]);await drillReady();assert.match(await page.locator('#drill').innerText(),/公開問題数を確認できません/);assert.equal(await quiz().count(),0);
  feed=countFixture;lessonStatus=503;await open(rows[0]);assert.match(await page.locator('#status').innerText(),/解説データを取得できません/);
  lessonStatus=200;
  await page.goto(origin+'/high-school');await page.locator('[data-subject="社会"]').click();await page.waitForFunction(()=>document.querySelector('#catalog-status').dataset.state==='ready');
  await page.getByRole('button',{name:'歴史の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'原始・古代の単元を展開',exact:true}).click();
  await page.getByRole('link',{name:'縄文時代の解説へ',exact:true}).click();await ready();
  assert.equal(await page.locator('#page-title').innerText(),'縄文時代');
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);
  assert.deepEqual(errors,[]);await context.close();
  console.log('PASS '+width+'px: '+rows.length+' lessons and failure fixtures');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
