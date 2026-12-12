'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {MATH_IDS,selectCohort}=require('./reviewed-priority-pilot-fixtures.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const home=fs.readFileSync('home-v2.html','utf8');
const lessons=fs.readFileSync('lessons.html','utf8');
const worker=fs.readFileSync('worker.js','utf8');
const q=(id,subject,major,minor)=>({id,subject,field_name:major,topic_name:minor,q:id,options:['正解','不正解','選択肢3','選択肢4'],answer:'正解',ex:'解説'});
const data=[q('h1','社会','歴史','縄文時代'),q('h2','社会','歴史','弥生時代'),q('h3','社会','歴史','江戸時代'),q('g1','社会','地理','九州地方'),q('c1','社会','公民','国会'),q('e1','英語','文法','過去形'),q('e2','英語','文法','未来形'),q('e3','英語','語彙','動詞'),q('j1','国語','漢字','読み'),q('m1','数学','関数','一次関数'),q('s1','理科','物理','力')];
(async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(worker+'\nexport {approvedOnlyHtml,socialDisplay,japaneseDisplay};').toString('base64'));
 const catalog={schema:1,questions:data.map(x=>({id:x.id,subject:x.subject,major:x.field_name,minor:x.topic_name,...api.socialDisplay(x)}))};
 const quiz=api.approvedOnlyHtml(data);
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
 for(const width of [320,360,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:800}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let holdCatalog=null,catalogStatus=200;
  const catalogReady=()=>page.waitForFunction(()=>document.querySelector('#catalog-status')?.dataset.state==='ready');
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
   if(u.pathname==='/lessons.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:lessons});
   if(u.pathname==='/assets/editorial/lessons.json')return route.fulfill({contentType:'application/json',body:fs.readFileSync('assets/editorial/lessons.json','utf8')});
   if(u.pathname==='/api/question-catalog.json'){if(holdCatalog)await holdCatalog;return route.fulfill({status:catalogStatus,json:catalog})}
   if(u.pathname==='/study.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:quiz});
   return route.fulfill({status:404,body:''});
  });
  // Artificially delayed response: subject navigation must work before any counts arrive.
  let releaseCatalog;holdCatalog=new Promise(resolve=>{releaseCatalog=resolve});
  await page.goto('https://test.invalid/high-school',{waitUntil:'domcontentloaded'});
  await page.locator('[data-subject="英語"]').click();
  assert.equal(await page.locator('#subject-title').innerText(),'英語の一問一答');
  assert.match(await page.locator('#available').innerText(),/読み込んでいます/);
  assert(await page.locator('#start').isDisabled());
  assert(await page.locator('#range-all').isDisabled());
  assert.equal(await page.locator('#range-tree input').count(),0);
  await page.locator('#back').click();
  await page.locator('[data-subject="社会"]').click();
  assert.equal(await page.locator('#subject-title').innerText(),'社会の一問一答');
  releaseCatalog();holdCatalog=null;await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：5問/);
  assert(!(await page.locator('#start').isDisabled()));
  // Failure while configuring keeps history/ranges untouched and permits retry.
  const oldRange=await page.evaluate(()=>{localStorage.setItem('shirunoera.range.v1.英語',JSON.stringify({ranges:[['文法','過去形']],amount:'all',mode:'normal',all:false}));return localStorage.getItem('shirunoera.range.v1.英語')});
  catalogStatus=503;
  await page.goto('https://test.invalid/high-school?subject=英語');
  await page.waitForFunction(()=>document.querySelector('#catalog-status').dataset.state==='error');
  assert(await page.locator('#configure-retry').isVisible());
  assert(await page.locator('#start').isDisabled());
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.英語')),oldRange);
  catalogStatus=200;await page.locator('#configure-retry').click();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：1問/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.英語')),oldRange);
  await page.evaluate(()=>localStorage.removeItem('shirunoera.range.v1.英語'));
  console.log('PASS early subject navigation, delayed counts, switch/back and safe retry at '+width+'px');
  await page.goto('https://test.invalid/high-school');await catalogReady();
  const guide=page.locator('.study-guide-link');
  assert.equal(await guide.getAttribute('href'),'/lessons.html');
  assert.equal(await guide.getAttribute('aria-labelledby'),'study-guide-title study-guide-action');
  assert.match(await guide.innerText(),/掲載中：社会・歴史/);
  assert.equal(await guide.locator('img').count(),0);
  const box=await guide.boundingBox();
  assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1,'guide touch area '+width);
  const styles=await guide.evaluate(e=>({shadow:getComputedStyle(e).boxShadow,bg:getComputedStyle(e.parentElement).backgroundColor,color:getComputedStyle(e.querySelector('h2')).color,overflow:e.scrollWidth>e.clientWidth+1}));
  assert.equal(styles.shadow,'none');
  assert.equal(styles.color,'rgb(98, 43, 69)');
  assert(!styles.overflow,'guide overflows '+width);
  await guide.focus();
  assert(await guide.evaluate(e=>document.activeElement===e));
  await page.keyboard.press('Enter');
  await page.waitForURL('**/lessons.html');
  await page.goto('https://test.invalid/high-school');await catalogReady();
  await page.locator('[data-subject="社会"]').click();
  assert.match(await page.locator('#available').innerText(),/選択中：5問/);
  assert.match(await page.locator('#range-tree .range-node').first().locator('.unit-progress').first().innerText(),/学習 0\/3問.*未学習/s);
  const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
  // WCAG-style luminance comparison of actual computed foreground and nearest opaque surface.
  const contrast=async(selector,min=4.5)=>{
    const ratio=await page.locator(selector).first().evaluate(el=>{
      const parse=s=>s.match(/[\d.]+/g).map(Number);
      const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[0.2126,0.7152,0.0722][i],0);
      const fg=lum(parse(getComputedStyle(el).color));let node=el,bg;
      while(node){const rgb=parse(getComputedStyle(node).backgroundColor);if(rgb.length===3||rgb[3]===1){bg=lum(rgb);break}node=node.parentElement}
      if(bg===undefined)throw Error('No opaque surface for contrast');
      return (Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
    });
    assert(ratio>=min,selector+' contrast '+ratio+' at '+width);
  };
  await page.locator('#back').click();
  for(const selector of ['.study-guide-kicker','#study-guide-title','#study-guide-copy','#study-guide-scope','.study-guide-action'])await contrast(selector);
  assert(await fit(),'guide horizontal overflow '+width);
  await page.locator('[data-subject="社会"]').click();
  for(const selector of ['[data-mode="normal"]','[data-mode="wrong"]','#mode-note','#available','.range-row label','.range-count','#start','[data-n="20"]'])await contrast(selector);

  assert(await fit(),'initial horizontal overflow at '+width);
  await page.locator('#range-none').click();
  assert(await page.locator('#start').isDisabled());
  await contrast('#start');
  await page.getByRole('button',{name:'歴史の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'原始・古代の単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'縄文時代',exact:true}).check();
  assert(await page.getByRole('checkbox',{name:'歴史',exact:true}).evaluate(x=>x.indeterminate));
  await page.getByRole('checkbox',{name:'地理',exact:true}).check();
  assert.match(await page.locator('#sticky-count').innerText(),/2問/);
  assert(await page.locator('[data-n="5"]').isDisabled());
  assert(await fit(),'expanded horizontal overflow at '+width);
  if(width<=760){
   const b=await page.locator('.startbar').boundingBox();
   assert(b.y>=0&&Math.abs(b.y+b.height-800)<=1,'fixed bar not within viewport at '+width);
  }
  await page.locator('#start').click();
  await page.waitForURL('**/study.html?*');
  const params=new URL(page.url()).searchParams;
  assert.deepEqual(params.getAll('range').map(JSON.parse),[['歴史','原始・古代','縄文時代'],['地理']]);
  assert.match(await page.locator('#progress').innerText(),/1 \/ 2/);
  assert.equal(await page.locator('#question').innerText(),'h1');
  await page.locator('#choices button').first().click();
  await page.locator('#next').click();
  assert.equal(await page.locator('#question').innerText(),'g1');
  await page.locator('#back').click();
  await page.waitForURL('**/high-school?*');
  await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：2問/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers.h1.correct),true);
  const historyProgress=page.locator('#range-tree > .range-node').filter({has:page.getByRole('checkbox',{name:'歴史',exact:true})}).locator('.unit-progress').first();
  assert.match(await historyProgress.innerText(),/学習 1\/3問.*正答率 100%/s);
  await contrast('.unit-progress');
  await contrast('.unit-accuracy');
  assert(await fit());
  await page.locator('#back').click();
  await page.locator('[data-subject="英語"]').click();
  await page.locator('#range-none').click();
  await page.getByRole('button',{name:'文法の単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'過去形',exact:true}).check();
  await page.getByRole('checkbox',{name:'語彙',exact:true}).check();
  assert.match(await page.locator('#available').innerText(),/選択中：2問/);
  await page.locator('#start').click();
  await page.waitForURL('**/study.html?*');
  assert.match(await page.locator('#progress').innerText(),/1 \/ 2/);
  assert.equal(await page.locator('#question').innerText(),'e1');
  await page.locator('#choices button').first().click();
  await page.locator('#next').click();
  assert.equal(await page.locator('#question').innerText(),'e3');
  await page.goto('https://test.invalid/high-school');await catalogReady();
  await page.locator('[data-subject="社会"]').click();
  await page.locator('#range-all').click();
  await page.locator('[data-mode="wrong"]').click();
  assert.match(await page.locator('#available').innerText(),/選択中：0問/);
  assert(await page.locator('#start').isDisabled());
  await page.locator('[data-mode="unseen"]').click();
  assert.match(await page.locator('#available').innerText(),/選択中：4問/);
  await page.locator('[data-n="all"]').click();
  await page.locator('#start').click();
  await page.waitForURL('**/study.html?*');
  assert.equal(new URL(page.url()).searchParams.get('mode'),'unseen');
  assert.equal(await page.locator('#question').innerText(),'h2');
  for(const selector of ['#question','#choices button','#mark-question','.quiz-head strong','#progress'])await contrast(selector);
  await page.locator('#mark-question').click();
  await contrast('#mark-question');
  assert.equal(await page.locator('#mark-question').getAttribute('aria-pressed'),'true');
  await page.locator('#choices button').nth(1).click();
  for(const selector of ['#choices button.ok','#choices button.bad','#answer','#next'])await contrast(selector);
  await page.locator('#back').click();
  await page.waitForURL('**/high-school?*');
  await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：3問/);
  await page.locator('[data-mode="wrong"]').click();
  assert.match(await page.locator('#available').innerText(),/選択中：1問/);
  await page.locator('#start').click();
  await page.waitForURL('**/study.html?*');
  assert.equal(await page.locator('#question').innerText(),'h2');
  await page.locator('#choices button').first().click();
  await page.locator('#back').click();
  await page.waitForURL('**/high-school?*');
  await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：0問/);
  await page.locator('[data-mode="marked"]').click();
  assert.match(await page.locator('#available').innerText(),/選択中：1問/);
  assert(await fit(),'mode controls overflow at '+width);
  await page.locator('#start').click();
  await page.waitForURL('**/study.html?*');
  assert.equal(await page.locator('#question').innerText(),'h2');
  assert.equal(await page.locator('#mark-question').getAttribute('aria-pressed'),'true');
  await page.locator('#mark-question').click();
  assert.equal(await page.locator('#mark-question').getAttribute('aria-pressed'),'false');
  await page.locator('#back').click();
  await page.waitForURL('**/high-school?*');
  await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：0問/);
  assert(await page.locator('#start').isDisabled());
  await page.goto('https://test.invalid/study.html?subject=社会&mode=marked&count=all');
  assert(await page.locator('#mode-empty').isVisible());
  assert(await page.locator('#quiz').isHidden());
  await page.goto('https://test.invalid/high-school');await catalogReady();
  for(const subject of ['国語','数学','理科']){
    await page.locator('[data-subject="'+subject+'"]').click();
    assert.match(await page.locator('#available').innerText(),/選択中：1問/);
    assert(await fit());
    await page.locator('#back').click();
  }
  await page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('shirunoera.learning.v1'));
    data.answers.h2={subject:'社会',major:'歴史',minor:'弥生時代',correct:false};
    data.answers.stale={subject:'社会',major:'歴史',minor:'弥生時代',correct:true};
    localStorage.setItem('shirunoera.learning.v1',JSON.stringify(data));
  });
  await page.goto('https://test.invalid/high-school');await catalogReady();
  await page.locator('[data-subject="社会"]').click();
  assert.match(await page.locator('#range-tree .range-node').first().locator('.unit-progress').first().innerText(),/学習 2\/3問.*正答率 50%/s);
  assert(await fit());
  // Actual published IDs exercise three-star ordering and skipped-answer isolation.
  const priorityQuiz=api.approvedOnlyHtml([q('SHR-HS-HIS-20261126-002','社会','歴史','古代'),q('SC-SOC-HIS-000325','社会','歴史','古代')]);
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:priorityQuiz}));
  const beforeSkip=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
  await page.goto('https://test.invalid/study.html?subject=社会&count=all');
  assert.equal(await page.locator('#question').innerText(),'SC-SOC-HIS-000325');
  assert.equal(await page.locator('#question-priority').innerText(),'重要度 ★★★');
  assert(await page.locator('#skip-question').isVisible());
  await page.locator('#skip-question').click();
  assert.match(await page.locator('#answer').innerText(),/未回答・スキップ/);
  assert.equal(await page.locator('#question').innerText(),'SC-SOC-HIS-000325');
  await page.locator('#next').click();
  assert.equal(await page.locator('#question').innerText(),'SHR-HS-HIS-20261126-002');
  assert.equal(await page.locator('#question-priority').innerText(),'重要度 ★★');
  await page.locator('#skip-question').click();
  await page.locator('#next').click();
  assert.match(await page.locator('#result-score').innerText(),/未回答/);
  assert.match(await page.locator('#result-detail').innerText(),/スキップ 2問/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),beforeSkip);
  assert(await page.locator('#review-wrong').isHidden());
  await page.locator('#review-skipped').click();
  assert.equal(await page.locator('#question').innerText(),'SC-SOC-HIS-000325');
  await page.locator('#choices button').first().click();
  assert(await page.locator('#skip-question').isHidden());
  await page.locator('#next').click();
  await page.locator('#skip-question').click();
  await page.locator('#next').click();
  assert.match(await page.locator('#result-detail').innerText(),/正答率 100%.*スキップ 1問/s);
  assert(await fit(),'priority/skip horizontal overflow at '+width);
  // One real published ID gets a same-origin answer-only diagram; it must never leak before answering.
  const imageId='SC-SOC-OLDSTONE53-00005',imagePath='/media/learning/ice-age-sea-level.svg';
  const imageQuiz=api.approvedOnlyHtml([q(imageId,'社会','歴史','旧石器時代'),q('no-image','社会','歴史','旧石器時代')]);
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:imageQuiz}));
  await page.route('**'+imagePath,async route=>{const res=await api.default.fetch(new Request(route.request().url()),{});return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()})});
  await page.goto('https://test.invalid/study.html?subject=社会&count=all');
  assert.equal(await page.locator('#question').innerText(),imageId);
  assert.equal(await page.locator('.answer-figure img').count(),0);
  await page.locator('#choices button').first().click();
  await page.locator('.answer-figure img').waitFor({state:'visible'});
  await page.waitForFunction(()=>{const img=document.querySelector('.answer-figure img');return img&&img.complete&&img.naturalWidth>0});
  assert.equal(await page.locator('.answer-figure img').getAttribute('src'),imagePath);
  assert(await fit(),'answer image horizontal overflow at '+width);
  await page.locator('#next').click();
  assert.equal(await page.locator('.answer-figure img').count(),0);
  await page.locator('#skip-question').click();
  // Single AI image pilot: serve the actual committed WebP bytes through the existing static asset binding.
  const aiId='SC-SOC-HIS-000170',aiPath='/assets/learning/chipped-stone-tool.webp';
  const aiBytes=fs.readFileSync('.'+aiPath);
  assert.equal(aiBytes.toString('ascii',0,4),'RIFF');
  assert.equal(aiBytes.toString('ascii',8,12),'WEBP');
  assert(aiBytes.length<=100*1024);
  const aiQuiz=api.approvedOnlyHtml([q(aiId,'社会','歴史','旧石器時代'),q('no-ai-image','社会','歴史','旧石器時代')]);
  let aiRequests=0;
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:aiQuiz}));
  await page.route('**'+aiPath,async route=>{
    aiRequests++;
    const res=await api.default.fetch(new Request(route.request().url()),{ASSETS:{fetch:async request=>{
      assert.equal(new URL(request.url).pathname,aiPath);
      return new Response(aiBytes,{headers:{'Content-Type':'image/webp'}});
    }}});
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
  });
  await page.goto('https://test.invalid/study.html?subject=社会&count=all');
  assert.equal(await page.locator('#question').innerText(),aiId);
  assert.equal(await page.locator('.answer-figure img').count(),0);
  assert.equal(aiRequests,0);
  const beforeAiSkip=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
  await page.locator('#skip-question').click();
  await page.waitForFunction(()=>{const img=document.querySelector('.answer-figure img');return img&&img.complete&&img.naturalWidth===800&&img.naturalHeight===600});
  assert.equal(await page.locator('.answer-figure img').getAttribute('src'),aiPath);
  assert.match(await page.locator('.answer-figure figcaption').innerText(),/AI生成参考イメージ/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),beforeAiSkip);
  assert(await fit(),'AI image horizontal overflow at '+width);
  await page.locator('#next').click();
  assert.equal(await page.locator('.answer-figure img').count(),0);
  await page.goto('https://test.invalid/study.html?subject=社会&count=all');
  assert.equal(await page.locator('.answer-figure img').count(),0);
  await page.locator('#choices button').first().click();
  await page.waitForFunction(()=>{const img=document.querySelector('.answer-figure img');return img&&img.complete&&img.naturalWidth===800&&img.naturalHeight===600});
  assert.match(await page.locator('.answer-figure figcaption').innerText(),/実物写真ではありません/);
  assert(await fit(),'AI image answer overflow at '+width);
  // Reset cancellation and confirmation: only the current learning-record key is deleted.
  await page.goto('https://test.invalid/high-school');await catalogReady();
  const stored=await page.evaluate(()=>{localStorage.setItem('shirunoera.bookmarks.v1',JSON.stringify({schema:1,items:{h1:true}}));localStorage.setItem('unrelated-test-key','keep');return {history:localStorage.getItem('shirunoera.learning.v1'),bookmarks:localStorage.getItem('shirunoera.bookmarks.v1')}});
  assert(stored.history);
  page.once('dialog',d=>d.dismiss());
  await page.locator('#reset-learning').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),stored.history);
  page.once('dialog',d=>d.accept());
  await page.locator('#reset-learning').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),null);
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.bookmarks.v1')),stored.bookmarks);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated-test-key')),'keep');
  assert.equal(await page.locator('#answered').innerText(),'—');
  assert.equal(await page.locator('#accuracy').innerText(),'—');
  assert.match(await page.locator('#reset-learning-status').innerText(),/リセットしました/);
  assert(await page.locator('#history-empty').isVisible());
  assert(await fit(),'reset controls overflow at '+width);
  // Japanese v2: exact migration and ambiguous migration, actual answer and raw-history identity.
  const jpRows=[q('SC-JPN-KAN-000001','国語','漢字','漢字の読み'),q('SC-JPN-READ-20261205-001','国語','漢字','読み'),q('SC-JPN-YOJ-000001','国語','語彙','四字熟語'),q('SC-JPN-YOJ-000021','国語','語彙','四字熟語'),q('SC-JPN-GAP27-000002','国語','語彙','四字熟語'),q('SC-JPN-KOT-000001','国語','語彙','故事成語')];
  const jpCatalog={schema:1,questions:jpRows.map(x=>({id:x.id,subject:x.subject,major:x.field_name,minor:x.topic_name,...api.japaneseDisplay(x)}))};
  await page.route(/\/api\/question-catalog\.json(?:\?|$)/,route=>route.fulfill({json:jpCatalog}));
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(jpRows)}));
  const oldKey='shirunoera.range.jp-v1.国語',newKey='shirunoera.range.jp-v2.国語';
  await page.evaluate(({oldKey,newKey})=>{localStorage.removeItem(newKey);localStorage.setItem(oldKey,JSON.stringify({ranges:[['漢字','漢字の読み']],amount:'all',mode:'normal',all:false}));}, {oldKey,newKey});
  await page.goto('https://test.invalid/high-school?subject=国語');
  await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：2問/);
  await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(new URL(page.url()).searchParams.get('classification'),'jp-v2');
  assert.match(await page.locator('#progress').innerText(),/1 \/ 2/);
  // Priority metadata can change presentation order; the exact two approved IDs must remain.
  const jpSelected=await page.evaluate(()=>selected.map(q=>({id:q.id,priority:q.priority})));
  assert.deepEqual(jpSelected.map(q=>q.id).sort(),['SC-JPN-KAN-000001','SC-JPN-READ-20261205-001']);
  assert(jpSelected[0].priority>=jpSelected[1].priority);
  if(jpSelected[0].id!=='SC-JPN-KAN-000001'){
    await page.locator('#skip-question').click();await page.locator('#next').click();
  }
  assert.equal(await page.locator('#question').innerText(),'SC-JPN-KAN-000001');
  assert.equal(await page.locator('#question-priority').innerText(),'学習優先度（暫定） ★');
  await page.locator('#choices button').first().click();
  const jpHistory=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers['SC-JPN-KAN-000001']);
  assert.equal(jpHistory.major,'漢字');assert.equal(jpHistory.minor,'漢字の読み');assert.equal(jpHistory.correct,true);
  await page.locator('#back').click();await page.waitForURL('**/high-school?*');await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：2問/);
  assert.match(await page.locator('#range-tree').innerText(),/学習 1\/2問/);
  await page.evaluate(({oldKey,newKey})=>{localStorage.removeItem(newKey);localStorage.setItem(oldKey,JSON.stringify({ranges:[['語彙','四字熟語']],amount:'all',mode:'normal',all:false}));}, {oldKey,newKey});
  await page.goto('https://test.invalid/high-school?subject=国語');await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#mode-note').innerText(),/選び直してください/);
  assert.match(await page.locator('#available').innerText(),/選択中：0問/);
  assert(await page.locator('#start').isDisabled());
  const legacy=new URLSearchParams({subject:'国語',classification:'jp-v1',range:JSON.stringify(['語彙','四字熟語']),count:'all'});
  await page.goto('https://test.invalid/study.html?'+legacy.toString());
  assert.match(await page.locator('#progress').innerText(),/1 \/ 3/);
  assert(await fit(),'Japanese v2 horizontal overflow at '+width);

  // Japanese result summary: full session first, accuracy only for answered questions.
  const summaryRows=Array.from({length:5},(_,i)=>({...q('summary-jpn-'+i,'国語','文法','品詞'),priority:i===0?1:2}));
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(summaryRows)}));
  for(const [correct,wrong,skipped] of [[1,0,4],[1,1,3],[0,0,5],[5,0,0],[0,5,0],[3,1,1]]){
    await page.goto('https://test.invalid/study.html?subject=国語&count=all');
    const ordered=await page.evaluate(()=>selected.map(q=>q.id));
    const before=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
    for(let i=0;i<5;i++){
      const progress=page.locator('#progress');
      assert.equal(await progress.innerText(),(i+1)+' / 5 問　・　正解 '+Math.min(i,correct)+' 問');
      if(i<correct)await page.locator('#choices button').first().click();
      else if(i<correct+wrong)await page.locator('#choices button').nth(1).click();
      else await page.locator('#skip-question').click();
      assert.equal(await progress.innerText(),(i+1)+' / 5 問　・　正解 '+Math.min(i+1,correct)+' 問');
      assert(await fit(),'instant score overflow '+width);
      await page.locator('#next').click();
    }
    assert.equal(await page.locator('#result-score').innerText(),correct+wrong?'全5問中 '+correct+'問正解':'全5問・未回答');
    assert.equal(await page.locator('#result-detail').innerText(),'正解 '+correct+'問　・　間違い '+wrong+'問　・　スキップ '+skipped+'問');
    assert.equal(await page.locator('#result-accuracy').innerText(),correct+wrong?'回答した'+(correct+wrong)+'問の正答率：'+Math.round(correct/(correct+wrong)*100)+'%':'回答した問題がないため正答率なし');
    assert(await page.locator('#result-accuracy').isVisible());
    assert.equal(await page.locator('#review-wrong').isVisible(),wrong>0);
    assert.equal(await page.locator('#review-skipped').isVisible(),skipped>0);
    assert(await fit(),'Japanese result overflow '+width);
    for(const selector of ['#result-score','#result-detail','#result-accuracy'])await contrast(selector);
    if(correct+wrong===0)assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1')),before);
    if(wrong&&skipped&&width===390){
      await page.locator('#review-wrong').click();
      assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),ordered.slice(correct,correct+wrong));
    }else if(skipped&&width===390){
      await page.locator('#review-skipped').click();
      assert.deepEqual((await page.evaluate(()=>selected.map(q=>q.id))).sort(),ordered.slice(correct+wrong).sort());
    }else{
      await page.locator('#retry-all').click();
      assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),ordered);
    }
    assert.match(await page.locator('#progress').innerText(),/^1 \/ \d+ 問　・　正解 0 問$/);
  }
  // Alternating outcomes catch stale or accidentally reset counters after skips/errors.
  await page.goto('https://test.invalid/study.html?subject=国語&count=all');
  const mixedIds=await page.evaluate(()=>selected.map(q=>q.id));
  let runningCorrect=0;
  for(const [i,outcome] of ['correct','wrong','correct','skip','correct'].entries()){
    const progress=page.locator('#progress');
    assert.equal(await progress.innerText(),(i+1)+' / 5 問　・　正解 '+runningCorrect+' 問');
    if(outcome==='skip')await page.locator('#skip-question').click();
    else await page.locator('#choices button').nth(outcome==='correct'?0:1).click();
    if(outcome==='correct')runningCorrect++;
    assert.equal(await progress.innerText(),(i+1)+' / 5 問　・　正解 '+runningCorrect+' 問');
    for(const button of await page.locator('#choices button').all())assert(await button.isDisabled());
    assert(await fit(),'mixed score overflow '+width);
    await page.locator('#next').click();
  }
  assert.equal(await page.locator('#result-score').innerText(),'全5問中 3問正解');
  assert.equal(await page.locator('#result-detail').innerText(),'正解 3問　・　間違い 1問　・　スキップ 1問');
  assert.equal(await page.locator('#result-accuracy').innerText(),'回答した4問の正答率：75%');
  await page.locator('#review-skipped').click();
  assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),[mixedIds[3]]);
  assert.equal(await page.locator('#progress').innerText(),'1 / 1 問　・　正解 0 問');
  await page.locator('#choices button').first().click();
  assert.equal(await page.locator('#progress').innerText(),'1 / 1 問　・　正解 1 問');
  await page.locator('#next').click();
  assert.equal(await page.locator('#result-score').innerText(),'全1問中 1問正解');
  console.log('PASS Japanese instant score before next, mixed final correct, skip review and result totals at '+width+'px');

  // A return link is permitted only for an exact validated Japanese guide origin.
  const returnData=fs.readFileSync('assets/editorial/guides-v2.json','utf8');
  let returnFetches=0,returnStatus=200;
  await page.route('**/assets/editorial/guides-v2.json',route=>{returnFetches++;return route.fulfill({status:returnStatus,contentType:'application/json',body:returnData})});
  const guideParams=()=>new URLSearchParams({subject:'国語',major:'all',unit:'all',mode:'normal',count:'5',from:'configure',classification:'jp-v2',range:JSON.stringify(['文法','品詞']),guide_id:'JPN-001'});
  const playReturn=async(p,valid,expectedRequests,expectedId='JPN-001')=>{
    const before=returnFetches;
    await page.goto('https://test.invalid/study.html?'+p);
    assert.equal(returnFetches,before,'no guide fetch on quiz entry');
    const count=await page.evaluate(()=>selected.length);
    assert(count>0);
    for(let i=0;i<count;i++){await page.locator('#skip-question').click();await page.locator('#next').click()}
    const link=page.locator('#return-guide');
    if(valid){await link.waitFor({state:'visible'});assert.equal(await link.getAttribute('href'),'/study-guides.html?id='+expectedId);assert(await fit());}
    else{await page.waitForFunction(()=>document.querySelector('#return-guide').hidden);if(expectedRequests)await page.waitForTimeout(150);assert(await link.isHidden());assert.equal(await link.getAttribute('href'),null);}
    assert.equal(returnFetches-before,expectedRequests);
  };
  await playReturn(guideParams(),true,1);
  await page.locator('#review-skipped').click();
  assert(await page.locator('#return-guide').isHidden());
  for(let i=0;i<5;i++){await page.locator('#choices button').first().click();await page.locator('#next').click()}
  await page.locator('#return-guide').waitFor({state:'visible'});
  assert.equal(await page.locator('#return-guide').getAttribute('href'),'/study-guides.html?id=JPN-001');
  await page.locator('#retry-all').click();assert(await page.locator('#return-guide').isHidden());
  for(const [mutate,requests] of [
    [p=>p.delete('guide_id'),0],
    [p=>p.set('guide_id','JPN-999'),1],
    [p=>p.set('guide_id','JPN-002'),1],
    [p=>p.append('guide_id','JPN-001'),0],
    [p=>p.append('range',JSON.stringify(['文法','品詞'])),0],
    [p=>p.set('classification','jp-v1'),0],
    [p=>p.delete('from'),0]
  ]){const p=guideParams();mutate(p);await playReturn(p,false,requests)}
  returnStatus=503;await playReturn(guideParams(),false,1);
  returnStatus=200;
  // Test a real click to the same guide (served through the mock HTTP route).
  await page.route('**/study-guides.html?*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('study-guides.html','utf8')}));
  await playReturn(guideParams(),true,1);
  await Promise.all([page.waitForURL(u=>u.pathname==='/study-guides.html'&&u.searchParams.get('id')==='JPN-001'),page.locator('#return-guide').click()]);
  await page.locator('#basics').waitFor();
  assert.equal(await page.locator('#heading').innerText(),'品詞');
  await page.unroute('**/study-guides.html?*');
  // Preserve the legacy range key even though the public guide label has changed.
  const legacyRows=Array.from({length:5},(_,i)=>q('return-legacy-'+i,'国語','漢字','過去問実出題漢字'));
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(legacyRows)}));
  const legacyGuide=guideParams();legacyGuide.set('range',JSON.stringify(['漢字','過去問実出題漢字']));legacyGuide.set('guide_id','JPN-032');
  await playReturn(legacyGuide,true,1,'JPN-032');
  const otherRows=[q('return-math','数学','関数','一次関数')];
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(otherRows)}));
  const other=guideParams();other.set('subject','数学');other.set('range',JSON.stringify(['関数','一次関数']));
  await playReturn(other,false,0);
  console.log('PASS validated guide return, retry, skipped review and rejected origins at '+width+'px');

  // Normal Japanese five-question minimum, without broadening selected ranges or review modes.
  const basicFiveRows=[
    {...q('basic-five','国語','文法','品詞'),priority:1},
    ...Array.from({length:8},(_,i)=>({...q('high-five-'+i,'国語','文法','品詞'),priority:3})),
    {...q('outside-five','国語','文法','敬語・語法'),priority:1}
  ];
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(basicFiveRows)}));
  const fiveUrl=new URLSearchParams({subject:'国語',classification:'jp-v2',from:'configure',range:JSON.stringify(['文法','品詞']),count:'5',mode:'normal'});
  await page.evaluate(()=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify({schema:1,answers:{'high-five-0':{correct:false},'high-five-1':{correct:false},'high-five-2':{correct:false},'high-five-3':{correct:false}}})));
  await page.goto('https://test.invalid/study.html?'+fiveUrl);
  const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,priority:q.priority})));
  assert.equal(picked.length,5);assert.equal(new Set(picked.map(q=>q.id)).size,5);
  assert.equal(picked.filter(q=>q.priority===1).length,1);
  assert(picked.some(q=>q.id==='basic-five'));assert(!picked.some(q=>q.id==='outside-five'));
  assert.equal(picked.filter(q=>/^high-five-[0-3]$/.test(q.id)).length,2);
  assert(await fit(),'basic five overflow '+width);
  const retryIds=picked.map(q=>q.id);
  for(let i=0;i<5;i++){
    await page.locator('#skip-question').click();await page.locator('#next').click();
  }
  assert.match(await page.locator('#result-detail').innerText(),/スキップ 5問/);
  await page.locator('#retry-all').click();
  assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),retryIds);
  fiveUrl.set('mode','wrong');
  await page.goto('https://test.invalid/study.html?'+fiveUrl);
  assert.deepEqual((await page.evaluate(()=>selected.map(q=>q.id))).sort(),['high-five-0','high-five-1','high-five-2','high-five-3']);
  fiveUrl.set('mode','normal');fiveUrl.set('count','all');
  await page.goto('https://test.invalid/study.html?'+fiveUrl);
  assert.equal(await page.evaluate(()=>selected.length),9);
  assert(!await page.evaluate(()=>selected.some(q=>q.id==='outside-five')));
  console.log('PASS Japanese basic minimum, review and full-range isolation at '+width+'px');

  // Japanese 10/20: fill all possible distinct basic blocks and disclose shortages.
  const longRows=[
    ...Array.from({length:30},(_,i)=>({...q('long-rich-'+i,'国語','文法','品詞'),priority:i<4?1:3})),
    ...Array.from({length:30},(_,i)=>({...q('long-short-'+i,'国語','文法','敬語・語法'),priority:i===0?1:3}))
  ];
  await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(longRows)}));
  for(const count of [10,20]){
    for(const [unit,prefix,basicCount] of [['品詞','long-rich-',4],['敬語・語法','long-short-',1]]){
      const url=new URLSearchParams({subject:'国語',classification:'jp-v2',from:'configure',range:JSON.stringify(['文法',unit]),count:String(count),mode:'normal'});
      await page.goto('https://test.invalid/study.html?'+url);
      const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
      assert.equal(picked.length,count);assert.equal(new Set(picked.map(q=>q.id)).size,count);assert(picked.every(q=>q.id.startsWith(prefix)));
      let covered=0;
      for(let i=0;i<count;i+=5)if(picked.slice(i,i+5).some(q=>q.p===1))covered++;
      assert.equal(covered,Math.min(count/5,basicCount));
      const note=page.locator('#basic-block-note');
      if(covered<count/5){assert(await note.isVisible());assert.match(await note.innerText(),new RegExp(count/5+'組中'+covered+'組'))}
      else assert(!(await note.isVisible()));
      assert(await fit(),'long Japanese session overflow '+width);
      if(width===390&&basicCount===4){
        const progress=page.locator('#progress');
        await page.locator('#choices button').first().click();
        assert.equal(await progress.innerText(),'1 / '+count+' 問　・　正解 1 問');
        await page.locator('#next').click();
        assert.equal(await progress.innerText(),'2 / '+count+' 問　・　正解 1 問');
        await page.locator('#skip-question').click();
        assert.equal(await progress.innerText(),'2 / '+count+' 問　・　正解 1 問');
      }
      if(width===390&&count===20&&basicCount===1){
        await page.locator('#choices button').nth(1).click();
        for(let i=0;i<count;i++){if(i>0)await page.locator('#skip-question').click();await page.locator('#next').click();}
        await page.locator('#retry-all').click();
        assert.deepEqual(await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority}))),picked);
        assert(await note.isVisible());
        await page.locator('#choices button').nth(1).click();
        for(let i=0;i<count;i++){if(i>0)await page.locator('#skip-question').click();await page.locator('#next').click();}
        await page.locator('#review-wrong').click();
        assert.equal(await page.evaluate(()=>selected.length),1);
        assert(!(await note.isVisible()));
      }
      url.set('mode','wrong');
      await page.goto('https://test.invalid/study.html?'+url);
      assert(!(await page.locator('#basic-block-note').isVisible()));
    }
  }
  console.log('PASS Japanese ten/twenty full and limited blocks, retry and review at '+width+'px');


  // Science pilot: browser-level coverage of the scoped normal mode, shortages and retry.
  if([390,1280].includes(width)){
    const oldHistory=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
    const ionFixture=stars=>[
      ...Array.from({length:30},(_,i)=>({...q('ion-browser-'+i,'理科','化学','イオン・中和'),priority:i<stars?3:(i%2?2:null)})),
      {...q('ion-outside','理科','化学','酸化・還元'),priority:3}
    ];
    let ionRows=ionFixture(4);
    await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(ionRows)}));
    try{
      await page.evaluate(()=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify({schema:1,answers:{'ion-browser-5':{correct:false},'ion-browser-6':{correct:false}}})));
      const url=new URLSearchParams({subject:'理科',from:'configure',range:JSON.stringify(['化学','イオン・中和']),count:'5',mode:'normal'});
      const note=page.locator('#basic-block-note');
      for(const stars of [4,1,0]){
        ionRows=ionFixture(stars);
        for(const count of [5,10,20]){
          url.set('count',String(count));
          await page.goto('https://test.invalid/study.html?'+url);
          await page.locator('#quiz').waitFor({state:'visible'});
          const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
          assert.equal(picked.length,count);
          assert.equal(new Set(picked.map(q=>q.id)).size,count);
          assert(picked.every(q=>q.id.startsWith('ion-browser-')));
          let covered=0;
          for(let i=0;i<count;i+=5)if(picked.slice(i,i+5).some(q=>q.p===3))covered++;
          assert.equal(covered,Math.min(count/5,stars));
          if(covered<count/5){
            assert(await note.isVisible());
            assert.match(await note.innerText(),/重要問題（★★★）/);
            assert.match(await note.innerText(),new RegExp(count/5+'組中'+covered+'組'));
          }else assert(!(await note.isVisible()));
          assert(await fit(),'science priority overflow '+width);
          if(stars===4&&count===5&&width===390){
            assert.equal(await page.locator('#question-priority').innerText(),'重要度 ★★★');
            for(let i=0;i<count;i++){await page.locator('#skip-question').click();await page.locator('#next').click();}
            await page.locator('#retry-all').click();
            assert.deepEqual(await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority}))),picked);
          }
        }
      }
      url.set('mode','wrong');url.set('count','5');
      await page.goto('https://test.invalid/study.html?'+url);
      assert.deepEqual((await page.evaluate(()=>selected.map(q=>q.id))).sort(),['ion-browser-5','ion-browser-6']);
      assert(!(await note.isVisible()));
      url.set('mode','normal');url.set('count','all');
      await page.goto('https://test.invalid/study.html?'+url);
      assert.equal(await page.evaluate(()=>selected.length),30);
      assert(!await page.evaluate(()=>selected.some(q=>q.id==='ion-outside')));
      assert(!(await note.isVisible()));
      console.log('PASS science ion priority: 5/10/20, shortages, range, retry, wrong and all at '+width+'px');
    }finally{
      await page.evaluate(value=>{if(value===null)localStorage.removeItem('shirunoera.learning.v1');else localStorage.setItem('shirunoera.learning.v1',value)},oldHistory);
    }
  }

  // Exact, previously approved 15-cell pilot payloads through the Worker request path.
  // This is an offline fixture, not the current Google feed or a formal scope filter.
  if(width===390){
    const oldHistory=await page.evaluate(()=>localStorage.getItem('shirunoera.learning.v1'));
    const approved=JSON.parse(worker.match(/const ION_PILOT_PRIORITY = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
    const rows=Object.values(approved);
    assert.equal(rows.length,30);
    const header='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
    const csv=header+'\n'+rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n')+'\n';
    const studyRoute=/\/study\.html(?:\?|$)/;
    const routeApproved=async route=>{
      const originalFetch=globalThis.fetch;
      let res;
      try{globalThis.fetch=async()=>new Response(csv);res=await api.default.fetch(new Request(route.request().url()),{});}
      finally{globalThis.fetch=originalFetch}
      return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
    };
    await page.route(studyRoute,routeApproved);
    try{
      for(const count of [5,10,20]){
        await page.evaluate(()=>localStorage.removeItem('shirunoera.learning.v1'));
        const url=new URLSearchParams({subject:'理科',from:'configure',range:JSON.stringify(['化学','イオン・中和']),count:String(count),mode:'normal'});
        const res=await page.goto('https://test.invalid/study.html?'+url);
        assert.equal(res.status(),200);
        await page.locator('#quiz').waitFor({state:'visible'});
        const ids=await page.evaluate(()=>selected.map(q=>q.id));
        assert.equal(ids.length,count);
        assert.equal(new Set(ids).size,count);
        assert(ids.every(id=>Object.hasOwn(approved,id)));
        assert(await page.evaluate(()=>selected.every(q=>q.priority===3)));
        assert(!(await page.locator('#basic-block-note').isVisible()));
        for(let i=0;i<count;i++){
          const row=approved[ids[i]];
          assert.equal(await page.locator('#question').innerText(),row[7]);
          if(i===1)await page.locator('#skip-question').click();
          else{
            const answer=i===0?row.slice(8,12).find(v=>v!==row[12]):row[12];
            const buttons=page.locator('#choices button');
            const values=await buttons.evaluateAll(nodes=>nodes.map(b=>b.dataset.value));
            const index=values.findIndex(v=>v===answer);
            assert(index>=0,'approved answer not rendered: '+ids[i]);
            await buttons.nth(index).click();
          }
          await page.locator('#next').click();
        }
        assert.equal(await page.locator('#result-score').innerText(),(count-2)+' / '+(count-1)+'問');
        assert.match(await page.locator('#result-detail').innerText(),/間違い 1問.*スキップ 1問/s);
        const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers);
        assert.equal(history[ids[0]].correct,false);
        assert(!Object.hasOwn(history,ids[1]));
        assert(ids.slice(2).every(id=>history[id]?.correct===true));
        await page.locator('#retry-all').click();
        assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),ids);
      }
      console.log('PASS science approved payload Worker route and grading: 5/10/20 at 390px');
    }finally{
      await page.unroute(studyRoute,routeApproved);
      await page.evaluate(value=>{if(value===null)localStorage.removeItem('shirunoera.learning.v1');else localStorage.setItem('shirunoera.learning.v1',value)},oldHistory);
    }
  }

  // Actual approved-only fixed reading-set delivery, block order and retry.
  const fixedSets=JSON.parse(worker.match(/const JPN_READING_SETS = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
  const fixedIds=Object.values(fixedSets).flat();
  const fixedHeader='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
  const fixedCsv=fixedHeader+'\n'+fixedIds.map(id=>[id,'1','国語','中1','漢字','熟語の読み','4択',id,'正解','不正解','選択肢3','選択肢4','A','解説','https://example.org'].join(',')).join('\n')+'\n';
  await page.route(/\/study\.html(?:\?|$)/,async route=>{
    const originalFetch=globalThis.fetch;
    let res;
    try{globalThis.fetch=async()=>new Response(fixedCsv);res=await api.default.fetch(new Request(route.request().url()),{});}
    finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  for(const [setId,ids] of Object.entries(fixedSets)){
    const url=new URLSearchParams({subject:'国語',classification:'jp-v2',from:'configure',mode:'normal',count:'all',range:JSON.stringify(['漢字','熟語の読み']),practice_set:setId,guide_id:'JPN-033'});
    const res=await page.goto('https://test.invalid/study.html?'+url);
    assert.equal(res.status(),200,setId);
    const ordered=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
    assert.deepEqual(ordered.map(q=>q.id).sort(),ids.slice().sort());
    for(let i=0;i<30;i+=5)assert(ordered.slice(i,i+5).some(q=>q.p===1),setId+' '+i);
    assert(await fit(),'fixed reading overflow '+width);
    if(width===390){
      await page.locator('#choices button').nth(1).click();
      assert.equal(await page.locator('#progress').innerText(),'1 / 30 問　・　正解 0 問');
      for(let i=0;i<30;i++){
        if(i>0)await page.locator('#skip-question').click();
        await page.locator('#next').click();
      }
      assert.match(await page.locator('#result-detail').innerText(),/間違い 1問.*スキップ 29問/s);
      await page.locator('#return-guide').waitFor({state:'visible'});assert.equal(await page.locator('#return-guide').getAttribute('href'),'/study-guides.html?id=JPN-033');
      await page.locator('#retry-all').click();
      assert.deepEqual(await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority}))),ordered);
      await page.locator('#choices button').nth(1).click();
      await page.locator('#next').click();
      for(let i=1;i<30;i++){await page.locator('#skip-question').click();await page.locator('#next').click();}
      await page.locator('#review-wrong').click();
      assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),[ordered[0].id]);
      assert.equal(await page.locator('#progress').innerText(),'1 / 1 問　・　正解 0 問');
      await page.locator('#choices button').first().click();
      assert.equal(await page.locator('#progress').innerText(),'1 / 1 問　・　正解 1 問');
    }
  }
  await page.unroute('**/assets/editorial/guides-v2.json');
  console.log('PASS both fixed Japanese reading sets, exact five-question blocks at '+width+'px');

  // Exercise the actual scoped Worker route, not pre-rendered HTML.
  const scopeHeader='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
  const scopedRow=(id,subject,grade,major,minor)=>[id,'1',subject,grade,major,minor,'4択',id,'正解','不正解','選択肢3','選択肢4','A','解説','https://example.org'].join(',');
  const scopedCsv=scopeHeader+'\n'+[
    scopedRow('preview-1','社会','中1','歴史','旧石器時代'),
    scopedRow('preview-2','社会','中1','歴史','旧石器時代'),
    scopedRow('preview-3','社会','中1','歴史','縄文時代'),
    scopedRow('preview-4','社会','中2','歴史','旧石器時代'),
    scopedRow('preview-5','理科','中1','生物','植物')
  ].join('\n')+'\n';
  await page.route(/\/study\.html(?:\?|$)/,async route=>{
    const originalFetch=globalThis.fetch;
    let res;
    try {
      globalThis.fetch=async()=>new Response(scopedCsv);
      res=await api.default.fetch(new Request(route.request().url()),{});
    } finally {globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const previewUrl=(scope,mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',scope_preview:scope,grade:'中1',major:'歴史',unit:'旧石器時代',count:'all',mode});
  await page.goto(previewUrl('unit'));
  assert.match(await page.locator('#progress').innerText(),/1 \/ 2/);
  assert.equal(await page.locator('#question').innerText(),'preview-1');
  assert.deepEqual(await page.evaluate(()=>questions.map(q=>q.id)),['preview-1','preview-2']);
  await page.locator('#mark-question').click();
  await page.locator('#choices button').nth(1).click();
  assert.match(await page.locator('#answer').innerText(),/不正解/);
  await page.locator('#next').click();
  assert.equal(await page.locator('#question').innerText(),'preview-2');
  await page.locator('#skip-question').click();
  await page.locator('#next').click();
  assert.match(await page.locator('#result-detail').innerText(),/間違い 1問.*スキップ 1問/s);
  assert(await fit(),'scoped results overflow '+width);
  await page.locator('#review-wrong').click();
  assert.equal(await page.locator('#question').innerText(),'preview-1');
  assert.equal(await page.locator('#mark-question').getAttribute('aria-pressed'),'true');
  const scopedHistory=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers);
  assert.equal(scopedHistory['preview-1'].correct,false);
  assert.equal(scopedHistory['preview-2'],undefined);
  await page.locator('#back').click();
  await page.waitForURL('**/high-school?*');
  await page.goto(previewUrl('subject','wrong'));
  assert.equal(await page.locator('#question').innerText(),'preview-1');
  assert.deepEqual(await page.evaluate(()=>questions.map(q=>q.id)),['preview-1','preview-2','preview-3','preview-4']);
  assert.match(await page.locator('#progress').innerText(),/1 \/ 1/);
  await page.locator('#choices button').first().click();
  await page.goto(previewUrl('unit','marked'));
  assert.equal(await page.locator('#question').innerText(),'preview-1');
  await page.locator('#mark-question').click();
  assert.equal(await page.locator('#mark-question').getAttribute('aria-pressed'),'false');
  assert(await fit(),'scoped quiz overflow '+width);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers['preview-1'].correct),true);

  // Normal configured entry now scopes delivery automatically; the client still
  // owns the display-range matching and history-based question selection.
  const configured=new URLSearchParams({subject:'社会',from:'configure',major:'all',unit:'all',count:'all',mode:'normal'});
  configured.append('range',JSON.stringify(['歴史','原始・古代','旧石器時代']));
  configured.append('range',JSON.stringify(['歴史','原始・古代','縄文時代']));
  await page.goto('https://test.invalid/study.html?'+configured);
  assert.deepEqual(await page.evaluate(()=>questions.map(q=>q.id)),['preview-1','preview-2','preview-3','preview-4']);
  assert.match(await page.locator('#progress').innerText(),/1 \/ 4/);
  assert.equal(await page.locator('#question').innerText(),'preview-1');
  await page.locator('#back').click();
  await page.waitForURL('**/high-school?*');
  assert.equal(new URL(page.url()).searchParams.get('subject'),'社会');
  configured.set('mode','unseen');
  await page.goto('https://test.invalid/study.html?'+configured);
  assert.match(await page.locator('#progress').innerText(),/1 \/ 3/);
  assert.equal(await page.locator('#question').innerText(),'preview-2');
  assert(await fit(),'configured subject quiz overflow '+width);
  console.log('PASS configured subject delivery, multi-range and unseen history at '+width+'px');
  console.log('PASS actual scoped Worker quiz route, history, skip, review, bookmark and payload isolation at '+width+'px');
  assert.deepEqual(errors,[],'uncaught browser errors at '+width);
  await context.close();
  console.log('PASS browser selection, real quiz, history, return, review modes, bookmark, text contrast >= 4.5, all five subjects at '+width+'px');
 }
 // Verify the actual home -> catalog -> Worker quiz path for the current raw ion scope.
 // The two existing unselected IDs remain in the raw scope; ratings are not a formal allowlist.
 // A second fixture proves that an explicit 30-row feed would use matching counts.
 {
  const approved=JSON.parse(worker.match(/const ION_PILOT_PRIORITY = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
  const approvedRows=Object.values(approved);
  assert.equal(approvedRows.length,30);
  const legacy=[
    ["SC-SCI-CHE-000063","web-import-v0.1","理科","中3","化学","イオン・中和","4択","原子が電子を失ってできるイオンは？","陽イオン","陰イオン","分子","中性子","陽イオン","原子が電子を失うと、正の電気を帯びた陽イオンになります。","https://www.mext.go.jp/content/20240919-mxt_kyoiku01-100002608.pdf"],
    ["SC-SCI-ADD-000025","web-import-v0.2","理科","中3","化学","イオン・中和","4択","塩化銅水溶液に電流を流したとき、陰極に付着する物質は？","銅","塩素","水素","酸素","銅","塩化銅水溶液の電気分解では、陰極に銅が析出します。","https://www.mext.go.jp/content/20240919-mxt_kyoiku01-100002608.pdf"]
  ];
  const outside=["ion-home-outside","1","理科","中3","化学","電池","4択","fixture outside scope","正解","不正解","選択肢3","選択肢4","正解","解説","https://example.org"];
  const header='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
  for(const includeLegacy of [true,false]){
    const scope=includeLegacy?[...approvedRows,...legacy]:approvedRows;
    const csv=header+'\n'+[...scope,outside].map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n')+'\n';
    const context=await browser.newContext({viewport:{width:390,height:800}});
    try{
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
        if(!['/api/question-catalog.json','/study.html'].includes(url.pathname))return route.fulfill({status:404,body:''});
        const saved=globalThis.fetch;let res;
        try{globalThis.fetch=async()=>new Response(csv);res=await api.default.fetch(new Request(route.request().url()),{});}
        finally{globalThis.fetch=saved}
        return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
      });
      for(const amount of ['5','10','20','all']){
        await page.goto('https://test.invalid/high-school');
        await page.waitForFunction(()=>document.querySelector('#catalog-status')?.dataset.state==='ready');
        await page.locator('[data-subject="理科"]').click();
        await page.locator('#range-none').click();
        await page.getByRole('button',{name:'化学の単元を展開',exact:true}).click();
        await page.getByRole('checkbox',{name:'イオン・中和',exact:true}).check();
        assert.match(await page.locator('#available').innerText(),new RegExp('選択中：'+scope.length+'問'));
        await page.locator('[data-n="'+amount+'"]').click();
        await page.locator('#start').click();
        await page.waitForURL('**/study.html?*');
        const params=new URL(page.url()).searchParams;
        assert.deepEqual(params.getAll('range').map(JSON.parse),[['化学','イオン・中和']]);
        await page.locator('#quiz').waitFor({state:'visible'});
        const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
        const allowed=new Set(scope.map(r=>r[0]));
        assert.equal(picked.length,amount==='all'?scope.length:Number(amount));
        assert.equal(new Set(picked.map(q=>q.id)).size,picked.length);
        assert(picked.every(q=>allowed.has(q.id)));
        if(amount==='all'){
          assert.deepEqual(picked.map(q=>q.id).sort(),[...allowed].sort());
          assert.equal(picked.filter(q=>q.p===3).length,30);
          if(includeLegacy)assert(picked.filter(q=>!Object.hasOwn(approved,q.id)).every(q=>q.p!==3));
        }else for(let i=0;i<picked.length;i+=5)assert(picked.slice(i,i+5).some(q=>q.p===3));
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      assert.deepEqual(errors,[]);
      console.log('PASS science home/catalog/Worker path: '+scope.length+' raw rows; 30 reviewed ratings; 5/10/20/ALL at 390px');
    }finally{await context.close()}
  }
 }

 // Existing mathematics regulation questions, not the 30 unpublished candidates.
 // The grade path is a display/range pilot; it does not declare formal unit completion.
 {
  const registry=JSON.parse(worker.match(/const GENERATED_REVIEWED_PRIORITY = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
  const rows=Object.values(selectCohort(registry,MATH_IDS)).map(e=>e[1]);
  assert.equal(rows.length,30);
  const outside=['math-grade-outside','1','数学','中1','数と式','文字式','4択','fixture outside scope','正解','不正解','選択肢3','選択肢4','正解','解説','https://example.org'];
  const csv='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url\n'+[...rows,outside].map(r=>r.map(v=>'"'+v.replace(/"/g,'""')+'"').join(',')).join('\n')+'\n';
  const context=await browser.newContext({viewport:{width:390,height:800}});
  try{
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
    if(!['/api/question-catalog.json','/study.html'].includes(url.pathname))return route.fulfill({status:404,body:''});
    const saved=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(csv);res=await api.default.fetch(new Request(route.request().url()),{});}
    finally{globalThis.fetch=saved}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
   });
   for(const grade of ['中1','中3']){
    const ids=new Set(rows.filter(r=>r[3]===grade).map(r=>r[0]));
    assert.equal(ids.size,grade==='中1'?22:8);
    for(const amount of grade==='中1'?['5','10','20','all']:['5','all']){
     await page.goto('https://test.invalid/high-school');
     await page.waitForFunction(()=>document.querySelector('#catalog-status')?.dataset.state==='ready');
     await page.locator('[data-subject="数学"]').click();
     await page.locator('#range-none').click();
     await page.getByRole('button',{name:'数と式の単元を展開',exact:true}).click();
     await page.getByRole('button',{name:'規則性の単元を展開',exact:true}).click();
     await page.getByRole('checkbox',{name:grade,exact:true}).check();
     assert.match(await page.locator('#available').innerText(),new RegExp('選択中：'+ids.size+'問'));
     if(grade==='中3'){assert(await page.locator('[data-n="10"]').isDisabled());assert(await page.locator('[data-n="20"]').isDisabled());}
     await page.locator('[data-n="'+amount+'"]').click();
     await page.locator('#start').click();
     await page.waitForURL('**/study.html?*');
     const params=new URL(page.url()).searchParams;
     assert.deepEqual(params.getAll('range').map(JSON.parse),[['数と式','規則性',grade]]);
     await page.locator('#quiz').waitFor({state:'visible'});
     const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,grade:q.grade,p:q.priority})));
     assert.equal(picked.length,amount==='all'?ids.size:Number(amount));
     assert.equal(new Set(picked.map(q=>q.id)).size,picked.length);
     assert(picked.every(q=>ids.has(q.id)&&q.grade===grade));
     if(amount==='all')assert.deepEqual(picked.map(q=>q.id).sort(),[...ids].sort());
     for(let i=0;i+5<=picked.length;i+=5)assert(picked.slice(i,i+5).some(q=>q.p===3));
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
   }
   // Legacy two-part range still selects both grades.
   const params=new URLSearchParams({subject:'数学',from:'configure',major:'all',unit:'all',count:'all',mode:'normal'});
   params.append('range',JSON.stringify(['数と式','規則性']));
   await page.goto('https://test.invalid/study.html?'+params);
   await page.locator('#quiz').waitFor({state:'visible'});
   assert.deepEqual((await page.evaluate(()=>selected.map(q=>q.id))).sort(),rows.map(r=>r[0]).sort());
   params.set('range',JSON.stringify(['数と式','規則性','中2']));
   await page.goto('https://test.invalid/study.html?'+params);
   await page.locator('#mode-empty').waitFor({state:'visible'});
   assert.match(await page.locator('#mode-empty').innerText(),/条件に合う問題がありません/);
   assert.deepEqual(errors,[]);
   console.log('PASS mathematics grade-specific home/catalog/Worker path: 中1 22 / 中3 8; legacy 30; no cross-grade selection at 390px');
  }finally{await context.close()}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
