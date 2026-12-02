'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const html=fs.readFileSync('lessons.html','utf8');
const actualSource=JSON.parse(fs.readFileSync('assets/editorial/lessons.json','utf8'));
const source={...actualSource,lessons:actualSource.lessons.filter(r=>r.article_id!==null)};
const newRows=actualSource.lessons.filter(r=>r.article_id===null);
assert.deepEqual(newRows.map(r=>r.lesson_id),['LESSON-HIS-0001','LESSON-HIS-0002','LESSON-HIS-0003','LESSON-HIS-0004','LESSON-HIS-0005','LESSON-HIS-0006','LESSON-HIS-0007','LESSON-HIS-0008']);
assert.deepEqual(newRows.map(r=>r.display_section),['弥生時代','古墳時代','飛鳥時代','飛鳥〜奈良時代','奈良時代','平安時代','室町時代','戦国時代']);
const home=fs.readFileSync('home-v2.html','utf8');
const rows=source.lessons;
const catalog={schema:1,questions:rows.flatMap((r,i)=>Array.from({length:[8,31,0][i]},(_,j)=>({id:'fixture-'+i+'-'+j,subject:r.subject,major:r.major,minor:r.display_section,display_chapter:r.display_chapter,display_section:r.display_section})))};
catalog.questions.push({id:'fixture-other',subject:'社会',major:'歴史',minor:'弥生時代',display_chapter:'原始・古代',display_section:'弥生時代'});
const url=r=>'https://test.invalid/lessons.html?'+new URLSearchParams({chapter:r.display_chapter,section:r.display_section});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,360,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:800}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let lessons=source,feed=catalog,lessonStatus=200,feedStatus=200,coverFails=false;
  const cover=rows.find(r=>r.article_id==='EDIT-0001').cover_url;
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.href===cover)return coverFails?route.abort():route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+WefkAAAAASUVORK5CYII=','base64')});
   if(u.origin!=='https://test.invalid')return route.abort();
   if(u.pathname==='/lessons.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
   if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
   if(u.pathname==='/assets/editorial/lessons.json')return route.fulfill({status:lessonStatus,json:lessons});
   if(u.pathname==='/api/question-catalog.json')return route.fulfill({status:feedStatus,json:feed});
   return route.fulfill({status:404,body:''});
  });
  const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  const ready=()=>page.waitForFunction(()=>document.querySelector('#status').textContent!=='解説と公開問題を確認しています。');
  await page.goto('https://test.invalid/lessons.html');await ready();
  assert.equal(await page.locator('.card').count(),3);assert(await fit(),'list overflow '+width);
  assert.equal(await page.locator('.list-heading h2').innerText(),'歴史の解説');
  assert.deepEqual(await page.locator('.card-index').allTextContents(),rows.map((r,i)=>String(i+1).padStart(2,'0')+r.display_chapter));
  assert.equal(await page.locator('.card-body .button').count(),3);
  const gridCols=await page.locator('.grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
  assert.equal(gridCols,width<=540?1:2);
  await page.evaluate(()=>localStorage.setItem('shirunoera.learning.v1','{"answers":{"existing":{"correct":true}}}'));
  const history=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
  for(let i=0;i<rows.length;i++){
   const r=rows[i];await page.goto(url(r));await ready();
   assert.equal(await page.locator('#page-title').innerText(),r.display_section);
   assert.equal(await page.locator('#subtitle').innerText(),r.title);
   assert.equal(await page.locator('.hero-index span').first().innerText(),r.display_chapter);
   assert.match(await page.locator('.hero-index span').last().innerText(),/公開問題 \d+問/);
   assert.equal(await page.locator('.panel').first().evaluate(e=>getComputedStyle(e).boxShadow),'none');
   assert.equal(await page.locator('.exam ul').evaluate(e=>getComputedStyle(e).listStyleType),'none');
   assert.equal(await page.locator('.points li').count(),r.points.length);
   assert.deepEqual(await page.locator('.panel .section-label').allTextContents(),['01 / BASIC KNOWLEDGE','02 / EDITORIAL','03 / WEB LESSON','04 / STUDY DRILL']);
   assert.equal(await page.locator('.terms dt').count(),r.terms.length);
   assert.deepEqual(await page.locator('.section-nav a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),['#basics','#editorial','#video','#drill']);
   assert.deepEqual(await page.locator('.detail-layout>.panel').evaluateAll(nodes=>nodes.map(a=>a.id)),['basics','editorial','video','drill']);
   const display=await page.locator('.detail-layout').evaluate(e=>getComputedStyle(e).display);assert.equal(display,width<=800?'block':'grid');
   for(const box of await page.locator('.section-nav a, .practice-choices a').evaluateAll(nodes=>nodes.map(a=>({height:a.getBoundingClientRect().height,width:a.getBoundingClientRect().width}))))assert(box.height>=44&&box.width>=44,'small tap target '+width);
   await page.locator('.section-nav a[href="#drill"]').click();assert.equal(new URL(page.url()).hash,'#drill');
   if(width>800){const a=await page.locator('#basics').boundingBox(),b=await page.locator('#editorial').boundingBox(),c=await page.locator('#video').boundingBox(),d=await page.locator('#drill').boundingBox();assert(a.x+a.width<=b.x+1&&Math.abs(a.y-b.y)<2&&c.y>=b.y+b.height-1&&d.y>=Math.max(a.y+a.height,c.y+c.height)-1,'desktop editorial grid');}
   assert.equal(await page.locator('.exam li').count(),r.exam_points.length);
   assert.equal(await page.locator('.video-frame').count(),0);
   assert.equal(await page.locator('.unit-nav a').count(),i===1?2:1);
   const article=page.locator('a[href^="https://note.com/"]');
   if(r.article_published&&r.web_enabled){assert.equal(await article.count(),1);assert.equal(await article.getAttribute('href'),r.note_url);assert.equal(await article.getAttribute('target'),'_blank');assert.equal(await article.getAttribute('rel'),'noopener noreferrer')}
   else{assert.equal(await article.count(),0);assert.match(await page.locator('.unavailable').innerText(),/掲載確認中/)}
   if(r.video_url&&r.web_enabled){
    const player=page.getByRole('button',{name:'▶ 解説動画を表示',exact:true});
    assert.equal(await player.count(),1);
    assert.equal(await page.locator('#video a[href^="https://www.youtube.com/watch"]').getAttribute('href'),r.video_url);
    await player.click();
    assert.equal(await page.locator('iframe').getAttribute('src'),'https://www.youtube-nocookie.com/embed/'+new URL(r.video_url).searchParams.get('v'));
   }else assert.match(await page.locator('#lessons').innerText(),/動画解説：準備中/);
   if(r.cover_url&&r.web_enabled&&r.article_published){
    assert.equal(await page.locator('.article-cover img').getAttribute('src'),r.cover_url);
    assert.equal(await page.locator('.article-cover img').getAttribute('referrerpolicy'),'no-referrer');
    assert.equal(await page.locator('.article-cover img').getAttribute('alt'),r.cover_alt);
    assert.equal(await page.locator('.article-cover figcaption').count(),1);
   }else assert.equal(await page.locator('.editorial-mark').count(),1);
   const quiz=page.locator('a[href^="/study.html?"]');
   if(i===2){assert.equal(await quiz.count(),0);assert.match(await page.locator('#lessons').innerText(),/公開問題は準備中/)}
   else {const urls=(await quiz.evaluateAll(nodes=>nodes.map(n=>n.href))).map(href=>new URL(href));assert.deepEqual(urls.map(u=>u.searchParams.get('count')),i===0?['5','all']:['5','10','20','all']);for(const u of urls){assert.deepEqual(JSON.parse(u.searchParams.get('range')),['歴史',r.display_chapter,r.display_section]);assert.equal(u.searchParams.get('subject'),'社会')}assert.match(await page.locator('.practice-choices').innerText(),i===0?/ALL（8問）/:/ALL（31問）/)}
   assert(await fit(),'detail overflow '+width);assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);
  }
  const genko=rows.find(r=>r.article_id==='EDIT-0001');
  // Keep the current production Genko note embed when applying V4.
  await page.goto(url(genko));await ready();
  assert.equal(await page.locator('#editorial iframe.note-embed').getAttribute('src'),'https://note.com/embed/notes/necc0de0ebd48');
  assert.equal(await page.locator('#editorial iframe.note-embed').getAttribute('loading'),'lazy');
  assert.equal(await page.locator('#video iframe').count(),0);
  assert(await fit(),'note embed overflow '+width);
  // Approved published cover is optional; keep the editorial card usable if CDN fails.
  coverFails=true;await page.goto(url(genko));await ready();
  await page.locator('#editorial').scrollIntoViewIfNeeded();
  await page.locator('.editorial-mark').waitFor();
  assert.equal(await page.locator('.article-cover').count(),0);
  assert.equal(await page.locator('a[href^="https://note.com/"]').count(),1);
  coverFails=false;
  for(const invalid of ['https://example.com/cover.png',cover.replace('https://','http://'),cover+'&token=unapproved']){
   lessons={...source,lessons:rows.map(r=>r.article_id==='EDIT-0001'?{...r,cover_url:invalid}:r)};
   await page.goto(url(genko));await ready();assert.equal(await page.locator('.article-cover').count(),0);assert.equal(await page.locator('.editorial-mark').count(),1);
  }
  lessons=source;
  // A 12-question unit must not offer 20; it must offer 5, 10 and ALL.
  feed={...catalog,questions:catalog.questions.filter(q=>!q.id.startsWith('fixture-1-')||Number(q.id.split('-').at(-1))<12)};await page.goto(url(rows[1]));await ready();assert.deepEqual(await page.locator('.practice-choices a').evaluateAll(nodes=>nodes.map(a=>new URL(a.href).searchParams.get('count'))),['5','10','all']);feed=catalog;
  await page.goto(url({display_chapter:'原始・古代',display_section:'弥生時代'}));await ready();assert.match(await page.locator('#page-title').innerText(),/準備中/);assert.equal(await page.locator('a[href^="/study.html?"]').count(),1);
  await page.goto(url({display_chapter:'原始・古代',display_section:'存在しない単元'}));await ready();assert.equal(await page.locator('a[href^="/study.html?"]').count(),0);
  // A basic lesson may exist before its associated editorial is written.
  const independent={...rows[0],lesson_id:'LESSON-HIS-9999',article_id:null,note_url:null,article_published:false,display_section:'弥生時代',title:'基礎解説テスト',summary:'基礎解説のみの検証用データ',cover_url:'',cover_alt:'',video_url:''};
  lessons={...source,lessons:[...rows,independent]};
  await page.goto('https://test.invalid/lessons.html');await ready();assert.equal(await page.locator('.card').count(),rows.length+1);
  await page.goto(url(independent));await ready();assert.equal(await page.locator('#page-title').innerText(),'弥生時代');
  assert.equal(await page.locator('#basics > p').innerText(),independent.overview);
  assert.match(await page.locator('#editorial').innerText(),/特集記事は準備中/);
  assert.equal(await page.locator('#editorial h3').count(),0);
  assert.equal(await page.locator('a[href^="https://note.com/"]').count(),0);
  assert.equal(await page.locator('#video .video-pending').count(),1);
  const independentLinks=await page.locator('#drill a[href^="/study.html?"]').evaluateAll(nodes=>nodes.map(a=>new URL(a.href).searchParams.get('range')));
  assert.deepEqual(independentLinks,[JSON.stringify(['歴史','原始・古代','弥生時代'])]);assert(await fit(),'independent overflow '+width);
  // Video can be published independently of an article, without auto-loading an iframe.
  lessons={...source,lessons:[...rows,{...independent,video_url:'https://www.youtube.com/watch?v=abcdefghijk'}]};
  await page.goto(url(independent));await ready();assert.equal(await page.locator('iframe').count(),0);
  assert.equal(await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).count(),1);
  assert.equal(await page.locator('a[href^="https://note.com/"]').count(),0);
  // Invalid associations or duplicate IDs must fail closed, not leak unpublished URLs.
  for(const invalidRows of [
   [...rows,{...independent,lesson_id:undefined}],
   [...rows,{...independent,article_published:true}],
   [...rows,{...independent,note_url:rows[0].note_url}],
   [...rows,{...independent,cover_url:cover}],
   [...rows,independent,{...independent,display_section:'古墳時代'}],
   [...rows,{...independent,article_id:rows[0].article_id,note_url:rows[0].note_url}],
   [...rows,{...independent,display_section:rows[0].display_section}]
  ]){
   lessons={...source,lessons:invalidRows};await page.goto(url(independent));await ready();assert.match(await page.locator('#status').innerText(),/取得できません/);
   assert.equal(await page.locator('a[href^="https://note.com/"]').count(),0);
  }
  lessons=source;
  // Verify the actual eleven-row data set and all eight independent basic units.
  lessons=actualSource;
  feed={...catalog,questions:[...catalog.questions,...newRows.flatMap((r,i)=>Array.from({length:30},(_,j)=>({id:'new-fixture-'+i+'-'+j,subject:r.subject,major:r.major,minor:r.display_section,display_chapter:r.display_chapter,display_section:r.display_section})))]};
  await page.goto('https://test.invalid/lessons.html');await ready();
  assert.equal(await page.locator('.card').count(),actualSource.lessons.length);
  assert.deepEqual(await page.locator('.card h2').allTextContents(),actualSource.lessons.map(r=>r.display_section));assert(await fit());
  for(const r of newRows){
   await page.goto(url(r));await ready();assert.equal(await page.locator('#page-title').innerText(),r.display_section);
   assert.equal(await page.locator('.terms dt').count(),r.terms.length);
   assert.equal(await page.locator('.exam li').count(),r.exam_points.length);
   assert.equal(await page.locator('#basics > p').innerText(),r.overview);
   assert.deepEqual(await page.locator('.terms dt').allTextContents(),r.terms.map(t=>t.term));
   assert.equal(await page.locator('#subtitle').innerText(),r.title);
   assert.equal(await page.locator('.hero-index span').first().innerText(),r.display_chapter);
   assert.match(await page.locator('.hero-index span').last().innerText(),/公開問題 \d+問/);
   assert.equal(await page.locator('#video .video-pending').count(),1);
   assert.match(await page.locator('#editorial').innerText(),/特集記事は準備中/);
   assert.equal(await page.locator('a[href^="https://note.com/"]').count(),0);
   assert.equal(await page.locator('.article-cover').count(),0);
   const links=await page.locator('#drill a[href^="/study.html?"]').evaluateAll(nodes=>nodes.map(a=>[new URL(a.href).searchParams.get('count'),new URL(a.href).searchParams.get('range')]));
   assert.deepEqual(links,['5','10','20','all'].map(count=>[count,JSON.stringify(['歴史',r.display_chapter,r.display_section])]));
   const index=actualSource.lessons.indexOf(r);
   assert.equal(await page.locator('.unit-nav a').count(),Number(index>0)+Number(index<actualSource.lessons.length-1));
   assert(await fit(),'new basic lesson overflow '+width);
  }
  lessons=source;feed=catalog;
  // Explicitly test the disabled and unpublished gates even when the source rows are enabled.
  for(const flags of [{web_enabled:false},{article_published:false,web_enabled:true}]){
   lessons={...source,lessons:rows.map((r,i)=>i===0?{...r,...flags}:r)};
   await page.goto(url(rows[0]));await ready();
   assert.equal(await page.locator('a[href^="https://note.com/"]').count(),0);assert.match(await page.locator('.unavailable').innerText(),/掲載確認中/);
  }
  // Verify the optional video slot: no iframe or network request before click, allowlisted embed after click.
  const videoId='abcdefghijk';
  lessons={...source,lessons:rows.map((r,i)=>i===0?{...r,web_enabled:true,video_url:'https://www.youtube.com/watch?v='+videoId}:r)};
  await page.goto(url(rows[0]));await ready();assert.equal(await page.locator('iframe').count(),0);
  await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).click();
  assert.equal(await page.locator('iframe').getAttribute('src'),'https://www.youtube-nocookie.com/embed/'+videoId);
  assert(await fit(),'video overflow '+width);
  for(const invalid of ['javascript:alert(1)','https://example.com/watch?v='+videoId,'https://www.youtube.com/watch?v=bad']){
   lessons={...source,lessons:rows.map((r,i)=>i===0?{...r,video_url:invalid}:r)};
   await page.goto(url(rows[0]));await ready();assert.equal(await page.locator('iframe').count(),0);assert.equal(await page.getByRole('button',{name:'▶ 解説動画を表示',exact:true}).count(),0);
  }
  // Test the approved-link branch using mock data only: no external navigation.
  lessons={...source,lessons:rows.map((r,i)=>i===0?{...r,web_enabled:true}:r)};
  await page.goto(url(rows[0]));await ready();
  const note=page.locator('a[href^="https://note.com/"]');assert.equal(await note.getAttribute('href'),rows[0].note_url);assert.equal(await note.getAttribute('target'),'_blank');assert.equal(await note.getAttribute('rel'),'noopener noreferrer');
  lessons={...source,lessons:rows.map((r,i)=>i===0?{...r,note_url:'javascript:alert(1)',web_enabled:true}:r)};
  await page.goto(url(rows[0]));await ready();assert.match(await page.locator('#status').innerText(),/取得できません/);assert.equal(await page.locator('a[href^="javascript:"]').count(),0);
  lessons={...source,lessons:[]};await page.goto('https://test.invalid/lessons.html');await ready();assert.match(await page.locator('#status').innerText(),/準備中/);
  lessons=source;feedStatus=503;await page.goto(url(rows[0]));await ready();assert.match(await page.locator('#lessons').innerText(),/公開問題数を確認できません/);assert.equal(await page.locator('a[href^="/study.html?"]').count(),0);
  lessonStatus=503;await page.goto(url(rows[0]));await ready();assert.match(await page.locator('#status').innerText(),/解説データを取得できません/);
  lessonStatus=feedStatus=200;
  await page.goto('https://test.invalid/high-school');await page.locator('[data-subject="社会"]').click();
  await page.getByRole('button',{name:'歴史の単元を展開',exact:true}).click();await page.getByRole('button',{name:'原始・古代の単元を展開',exact:true}).click();
  await page.getByRole('link',{name:'縄文時代の解説へ',exact:true}).click();await ready();assert.equal(await page.locator('#page-title').innerText(),'縄文時代');
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),history);assert.deepEqual(errors,[]);await context.close();
 }
 console.log('Lesson browser fixture tests passed at 320/360/390/768/1280px');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
