'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const home=fs.readFileSync('home-v2.html','utf8');
const guides=fs.readFileSync('study-guides.html','utf8');
const worker=fs.readFileSync('worker.js','utf8');
// ここでは分類・優先度・範囲選択の仕組みを作り物の問題で確かめる。正式単元への振り分け（実データ）は unit-assign.test.mjs で確かめる。
const plain=worker.replace(/const UNIT_ASSIGN_BY_ID=.*\n/,'const UNIT_ASSIGN_BY_ID=new Map();\n');
if(plain===worker)throw Error('UNIT_ASSIGN_BY_ID not found');
const q=(id,subject,major,minor)=>({id,subject,field_name:major,topic_name:minor,q:id,options:['正解','不正解','選択肢3','選択肢4'],answer:'正解',ex:'解説'});
const data=[q('h1','社会','歴史','縄文時代'),q('h2','社会','歴史','弥生時代'),q('h3','社会','歴史','江戸時代'),q('g1','社会','地理','九州地方'),q('c1','社会','公民','国会'),q('e1','英語','文法','過去形'),q('e2','英語','文法','未来形'),q('e3','英語','語彙','動詞'),q('j1','国語','漢字','読み'),q('m1','数学','関数','一次関数'),q('s1','理科','物理','力')];
(async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(plain+'\nexport {approvedOnlyHtml,socialDisplay,japaneseDisplay};').toString('base64'));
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
   if(u.pathname==='/study-guides.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:guides});
   if(u.pathname==='/assets/editorial/guides-v2.json')return route.fulfill({contentType:'application/json',body:fs.readFileSync('assets/editorial/guides-v2.json','utf8')});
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
  assert.equal(await guide.getAttribute('href'),'/study-guides.html');
  assert.equal(await guide.getAttribute('aria-labelledby'),'study-guide-title study-guide-action');
  assert.match(await guide.innerText(),/国語・数学・理科・社会・英語/);
  assert.equal(await guide.locator('img').count(),0);
  const box=await guide.boundingBox();
  assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1,'guide touch area '+width);
  const styles=await guide.evaluate(e=>({shadow:getComputedStyle(e).boxShadow,bg:getComputedStyle(e.parentElement).backgroundColor,color:getComputedStyle(e.querySelector('h2')).color,overflow:e.scrollWidth>e.clientWidth+1}));
  assert.equal(styles.shadow,'none');
  assert.equal(styles.color,'rgb(20, 20, 20)');
  assert(!styles.overflow,'guide overflows '+width);
  await guide.focus();
  assert(await guide.evaluate(e=>document.activeElement===e));
  await page.keyboard.press('Enter');
  await page.waitForURL('**/study-guides.html');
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
  assert.match(await page.locator('#progress').innerText(),/^復習（飛ばした問題）　1 \/ 2 問/);
  await page.evaluate(()=>[...document.querySelectorAll('#choices button')].find(b=>b.dataset.value===selected[current].answer).click());
  assert.match(await page.locator('#progress').innerText(),/正解 1 問$/,'social counter updates right after a correct answer');
  assert(await page.locator('#skip-question').isHidden());
  await page.locator('#next').click();
  await page.locator('#skip-question').click();
  await page.locator('#next').click();
  assert.match(await page.locator('#result-detail').innerText(),/正解 1問.*間違い 0問.*スキップ 1問/s);
  assert.equal(await page.locator('#result-accuracy').innerText(),'回答した1問の正答率：100%');
  assert(await page.locator('#review-skipped').evaluate(b=>b.classList.contains('primary')),'skip review is the primary next step');
  assert(!(await page.locator('#return-home').evaluate(b=>b.classList.contains('primary'))));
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
    assert.match(await page.locator('#progress').innerText(),/^(復習（(間違えた|飛ばした)問題）　)?1 \/ \d+ 問　・　正解 0 問$/);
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
  assert.equal(await page.locator('#progress').innerText(),'復習（飛ばした問題）　1 / 1 問　・　正解 0 問');
  await page.evaluate(()=>[...document.querySelectorAll('#choices button')].find(b=>b.dataset.value===selected[current].answer).click());
  assert.equal(await page.locator('#progress').innerText(),'復習（飛ばした問題）　1 / 1 問　・　正解 1 問');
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
  // 国語の「5問に★1を1問以上」は、範囲を複数選んだときの決まり。1つの単元では★★★の決まりを使う。
  fiveUrl.append('range',JSON.stringify(['文法','該当なし']));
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
      url.append('range',JSON.stringify(['文法','該当なし']));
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

  // 全教科共通：1つの単元を選んだら、5問ごとに★★★を1問以上。足りない単元はある分だけ入れて知らせ、復習では使わない。
  const starUnits=[['国語','文法','品詞'],['数学','関数','一次関数'],['英語','文法','不定詞'],['理科','物質','化学変化と原子・分子'],['社会','地理','世界の諸地域']];
  for(const [subject,major,minor] of starUnits)for(const stars of [6,2]){
    const starRows=Array.from({length:30},(_,i)=>({...q('star-'+i,subject,major,minor),priority:i<stars?3:i%2?2:1}));
    await page.route(/\/study\.html(?:\?|$)/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:api.approvedOnlyHtml(starRows)}));
    await page.evaluate(()=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify({schema:1,answers:Object.fromEntries(Array.from({length:6},(_,i)=>['star-'+i,{correct:true}]))})));
    // 社会は「分野／章／単元」の3段。画面が持つ単元名から範囲を作る。
    let starPath=[major,minor];
    if(subject==='社会'){await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject,from:'configure',count:'all',mode:'normal'}));starPath=await page.evaluate(()=>{const x=questions[0];return x.unit_path||[x.field_name,x.display_chapter||'その他（分類確認中）',x.display_section||'分類確認中']});assert.equal(starPath.length,3)}
    for(const count of ['5','10','20','all']){
      const url=new URLSearchParams({subject,from:'configure',range:JSON.stringify(starPath),count,mode:'normal'});
      if(subject==='国語')url.set('classification','jp-v2');
      await page.goto('https://test.invalid/study.html?'+url);
      const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority}))),size=count==='all'?30:Number(count),blocks=size/5;
      assert.equal(picked.length,size,subject+' '+count);assert.equal(new Set(picked.map(q=>q.id)).size,size);
      let covered=0;for(let i=0;i<size;i+=5)if(picked.slice(i,i+5).some(q=>q.p===3))covered++;
      assert.equal(covered,Math.min(blocks,stars),subject+' '+count+' ★★★ '+stars);
      assert.equal(await page.locator('#basic-block-note').isVisible(),covered<blocks);
    }
  }
  await page.evaluate(()=>localStorage.removeItem('shirunoera.learning.v1'));
  console.log('PASS every subject keeps one three-star question per five in a single unit at '+width+'px');

  // Science display migration: actual Worker routes with an isolated synthetic CSV.
  const smrLegacy=[
    ['SC-SCI-BIO-000146','生命','神経'],
    ['SC-SCI-BIO-000185','生命','反射'],
    ['SC-SCI-BIO-000226','生命','神経経路'],
    ['SC-SCI-BIO-000076','生命','反射'],
    ['SC-SCI-GAP35-000016','生命','感覚'],
    ['SC-SCI-GAP36-000091','生物','現象・しくみの理解']
  ];
  const smrCandidates=Array.from({length:25},(_,i)=>String(i+1).padStart(3,'0')).map(n=>['SHR-HS-SCI-20261213-SMR-'+n,'生命','刺激と反応']);
  const smrRows=[...smrLegacy,...smrCandidates,['science-other','生命','人体・消化循環']];
  const smrHeader='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
  const smrCsv=smrHeader+'\n'+smrRows.map(([id,major,minor])=>[id,'1','理科',id==='SC-SCI-GAP36-000091'?'中1〜中3':'中2',major,minor,'4択',id,'正解','不正解','選択肢3','選択肢4','A','解説','https://example.org'].join(',')).join('\n')+'\n';
  const smrHandler=async route=>{
    const previous=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(smrCsv);res=await api.default.fetch(new Request(route.request().url()),{});}
    finally{globalThis.fetch=previous}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  };
  const smrCatPattern=/\/api\/question-catalog\.json(?:\?|$)/,smrStudyPattern=/\/study\.html(?:\?|$)/;
  await page.route(smrCatPattern,smrHandler);await page.route(smrStudyPattern,smrHandler);
  const sciOld='shirunoera.range.v1.理科',sciNew='shirunoera.range.sci-smr-v1.理科';
  await page.evaluate(({sciOld,sciNew})=>{localStorage.removeItem(sciNew);localStorage.setItem(sciOld,JSON.stringify({ranges:[['生命','神経']],amount:'all',mode:'normal',all:false}));},{sciOld,sciNew});
  await page.goto('https://test.invalid/high-school?subject=理科');await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#mode-note').innerText(),/選び直してください/);
  assert.match(await page.locator('#available').innerText(),/選択中：0問/);assert(await page.locator('#start').isDisabled());
  await page.evaluate(({sciOld,sciNew})=>{localStorage.removeItem(sciNew);localStorage.setItem(sciOld,JSON.stringify({ranges:[['生命','人体・消化循環']],amount:'all',mode:'normal',all:false}));},{sciOld,sciNew});
  await page.goto('https://test.invalid/high-school?subject=理科');await page.locator('#configure.active').waitFor();await catalogReady();
  assert.match(await page.locator('#available').innerText(),/選択中：1問/);
  await page.getByRole('button',{name:'生命の単元を展開',exact:true}).click();
  await page.locator('#range-tree label').filter({hasText:'人体・消化循環'}).locator('input').uncheck();
  await page.locator('#range-tree label').filter({hasText:'刺激と反応'}).locator('input').check();
  assert.match(await page.locator('#available').innerText(),/選択中：30問/);
  await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(new URL(page.url()).searchParams.get('classification'),'sci-smr-v1');
  const allowedSmr=[...smrLegacy,...smrCandidates].map(row=>row[0]).filter(id=>id!=='SC-SCI-GAP36-000091').sort();
  const assertSmr=async count=>{
    const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
    assert.equal(picked.length,count);assert.equal(new Set(picked.map(q=>q.id)).size,count);
    assert(picked.every(q=>allowedSmr.includes(q.id)));
    for(let i=0;i+5<=count;i+=5)assert(picked.slice(i,i+5).some(q=>q.p===3),'science priority block '+i);
    if(count===30)assert.deepEqual(picked.map(q=>q.id).sort(),allowedSmr);
    assert(await fit(),'science quiz overflow '+width);
  };
  await assertSmr(30);
  for(const count of [5,10,20]){
    const url=new URLSearchParams({subject:'理科',classification:'sci-smr-v1',from:'configure',range:JSON.stringify(['生命','刺激と反応']),count:String(count),mode:'normal'});
    await page.goto('https://test.invalid/study.html?'+url);await assertSmr(count);
  }
  const oldSci=new URLSearchParams({subject:'理科',major:'生命',unit:'神経',count:'all',mode:'normal'});
  await page.goto('https://test.invalid/study.html?'+oldSci);
  assert.equal(await page.locator('#question').innerText(),'SC-SCI-BIO-000146');
  await page.locator('#choices button').first().click();
  const sciHistory=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers['SC-SCI-BIO-000146']);
  assert.equal(sciHistory.major,'生命');assert.equal(sciHistory.minor,'神経');assert.equal(sciHistory.correct,true);
  // The cross-grade item remains available through the original raw route and history key.
  const crossSci=new URLSearchParams({subject:'理科',major:'生物',unit:'現象・しくみの理解',count:'all',mode:'normal'});
  await page.goto('https://test.invalid/study.html?'+crossSci);
  assert.equal(await page.locator('#question').innerText(),'SC-SCI-GAP36-000091');
  await page.locator('#choices button').first().click();
  const crossHistory=await page.evaluate(()=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers['SC-SCI-GAP36-000091']);
  assert.equal(crossHistory.major,'生物');assert.equal(crossHistory.minor,'現象・しくみの理解');assert.equal(crossHistory.correct,true);
  await page.goto('https://test.invalid/study.html');
  await page.locator('#subjects button').filter({hasText:'理科'}).click();
  await page.locator('#unit-buttons button').filter({hasText:'刺激と反応（30問）'}).click();await assertSmr(30);
  await page.unroute(smrCatPattern,smrHandler);await page.unroute(smrStudyPattern,smrHandler);
  console.log('PASS science migrated catalog, raw-history compatibility, direct button and five-question priority blocks at '+width+'px');

  // Approved IDs and synthetic text exercise grade scope, priority, and legacy compatibility.
  {
   const mathRows=[["SC-MAT-NUM-000120","中1","規則性"],["SC-MAT-NUM-000161","中3","規則性"],["SC-MAT-NUM-000183","中3","規則性"],["SC-MAT-NUM-000184","中3","規則性"],["SC-MAT-NUM-000185","中3","規則性"],["SC-MAT-NUM-000119","中1","規則性"],["SC-MAT-NUM-000160","中1","規則性"],["SHR-HS-MAT-20261206-PAT-001","中1","規則性"],["SHR-HS-MAT-20261206-PAT-002","中1","規則性"],["SHR-HS-MAT-20261206-PAT-003","中1","規則性"],["SHR-HS-MAT-20261206-PAT-004","中1","規則性"],["SHR-HS-MAT-20261206-PAT-005","中1","規則性"],["SHR-HS-MAT-20261206-PAT-006","中1","規則性"],["SHR-HS-MAT-20261206-PAT-007","中3","規則性"],["SHR-HS-MAT-20261206-PAT-008","中3","規則性"],["SHR-HS-MAT-20261206-PAT-009","中1","規則性"],["SHR-HS-MAT-20261206-PAT-010","中1","規則性"],["SHR-HS-MAT-20261206-PAT-011","中1","規則性"],["SHR-HS-MAT-20261206-PAT-012","中1","規則性"],["SHR-HS-MAT-20261206-PAT-013","中3","規則性"],["SHR-HS-MAT-20261206-PAT-014","中1","規則性"],["SHR-HS-MAT-20261206-PAT-015","中1","規則性"],["SHR-HS-MAT-20261206-PAT-016","中1","規則性"],["SHR-HS-MAT-20261206-PAT-017","中1","規則性"],["SHR-HS-MAT-20261206-PAT-018","中3","規則性"],["SHR-HS-MAT-20261206-PAT-019","中1","規則性"],["SHR-HS-MAT-20261206-PAT-020","中1","規則性"],["SHR-HS-MAT-20261206-PAT-021","中1","規則性"],["SHR-HS-MAT-20261206-PAT-022","中1","規則性"],["SHR-HS-MAT-20261206-PAT-023","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-001","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-002","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-003","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-004","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-005","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-006","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-007","中1","規則性"],["SHR-HS-MAT-20261212-REG-G1-008","中1","規則性"],["SHR-HS-MAT-20261212-REG-G3-001","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-002","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-003","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-004","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-005","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-006","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-007","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-008","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-009","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-010","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-011","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-012","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-013","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-014","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-015","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-016","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-017","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-018","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-019","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-020","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-021","中3","規則性"],["SHR-HS-MAT-20261212-REG-G3-022","中3","規則性"],["SHR-HS-MAT-20261213-REG-G3-023","中3","規則性"],["reg-outside","中1","文字式"]];
   const expectedMathStars={"SC-MAT-NUM-000120":3,"SC-MAT-NUM-000161":2,"SC-MAT-NUM-000183":2,"SC-MAT-NUM-000184":3,"SC-MAT-NUM-000185":2,"SC-MAT-NUM-000119":2,"SC-MAT-NUM-000160":3,"SHR-HS-MAT-20261206-PAT-001":1,"SHR-HS-MAT-20261206-PAT-002":2,"SHR-HS-MAT-20261206-PAT-003":1,"SHR-HS-MAT-20261206-PAT-004":1,"SHR-HS-MAT-20261206-PAT-005":3,"SHR-HS-MAT-20261206-PAT-006":1,"SHR-HS-MAT-20261206-PAT-007":3,"SHR-HS-MAT-20261206-PAT-008":2,"SHR-HS-MAT-20261206-PAT-009":2,"SHR-HS-MAT-20261206-PAT-010":2,"SHR-HS-MAT-20261206-PAT-011":1,"SHR-HS-MAT-20261206-PAT-012":2,"SHR-HS-MAT-20261206-PAT-013":3,"SHR-HS-MAT-20261206-PAT-014":1,"SHR-HS-MAT-20261206-PAT-015":1,"SHR-HS-MAT-20261206-PAT-016":2,"SHR-HS-MAT-20261206-PAT-017":2,"SHR-HS-MAT-20261206-PAT-018":2,"SHR-HS-MAT-20261206-PAT-019":1,"SHR-HS-MAT-20261206-PAT-020":3,"SHR-HS-MAT-20261206-PAT-021":2,"SHR-HS-MAT-20261206-PAT-022":2,"SHR-HS-MAT-20261206-PAT-023":3,"SHR-HS-MAT-20261212-REG-G1-001":3,"SHR-HS-MAT-20261212-REG-G1-002":2,"SHR-HS-MAT-20261212-REG-G1-003":2,"SHR-HS-MAT-20261212-REG-G1-004":2,"SHR-HS-MAT-20261212-REG-G1-005":2,"SHR-HS-MAT-20261212-REG-G1-006":2,"SHR-HS-MAT-20261212-REG-G1-007":3,"SHR-HS-MAT-20261212-REG-G1-008":2,"SHR-HS-MAT-20261212-REG-G3-001":3,"SHR-HS-MAT-20261212-REG-G3-002":3,"SHR-HS-MAT-20261212-REG-G3-003":2,"SHR-HS-MAT-20261212-REG-G3-004":3,"SHR-HS-MAT-20261212-REG-G3-005":2,"SHR-HS-MAT-20261212-REG-G3-006":3,"SHR-HS-MAT-20261212-REG-G3-007":2,"SHR-HS-MAT-20261212-REG-G3-008":2,"SHR-HS-MAT-20261212-REG-G3-009":3,"SHR-HS-MAT-20261212-REG-G3-010":2,"SHR-HS-MAT-20261212-REG-G3-011":3,"SHR-HS-MAT-20261212-REG-G3-012":2,"SHR-HS-MAT-20261212-REG-G3-013":3,"SHR-HS-MAT-20261212-REG-G3-014":2,"SHR-HS-MAT-20261212-REG-G3-015":2,"SHR-HS-MAT-20261212-REG-G3-016":3,"SHR-HS-MAT-20261212-REG-G3-017":3,"SHR-HS-MAT-20261212-REG-G3-018":2,"SHR-HS-MAT-20261212-REG-G3-019":3,"SHR-HS-MAT-20261212-REG-G3-020":2,"SHR-HS-MAT-20261212-REG-G3-021":2,"SHR-HS-MAT-20261212-REG-G3-022":2,"SHR-HS-MAT-20261213-REG-G3-023":2};
   const assertMathPriority=async()=>{const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));assert(picked.every(q=>q.p===expectedMathStars[q.id]));for(let i=0;i+5<=picked.length;i+=5)assert(picked.slice(i,i+5).some(q=>q.p===3),'math priority block '+i);};
   const mathCsv=smrHeader+'\n'+mathRows.map(([id,grade,minor])=>[id,'1','数学',grade,'数と式',minor,'4択',id,'正解','不正解','選択肢3','選択肢4','A','解説','https://example.org'].join(',')).join('\n')+'\n';
   const mathHandler=async route=>{
    const previous=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(mathCsv);res=await api.default.fetch(new Request(route.request().url()),{});}
    finally{globalThis.fetch=previous}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
   };
   await page.route(smrCatPattern,mathHandler);await page.route(smrStudyPattern,mathHandler);
   for(const grade of ['中1','中3']){
    const ids=new Set(mathRows.filter(r=>r[1]===grade&&r[2]==='規則性'&&r[0]!=='SC-MAT-NUM-000161').map(r=>r[0]));
    assert.equal(ids.size,30);
    await page.evaluate(()=>localStorage.removeItem('shirunoera.range.v1.数学'));
    await page.goto('https://test.invalid/high-school?subject=数学');await page.locator('#configure.active').waitFor();await catalogReady();
    await page.locator('#range-none').click();
    await page.getByRole('button',{name:'数と式の単元を展開',exact:true}).click();
    await page.getByRole('button',{name:'規則性の単元を展開',exact:true}).click();
    await page.getByRole('checkbox',{name:grade,exact:true}).check();
    assert.match(await page.locator('#available').innerText(),new RegExp('選択中：'+ids.size+'問'));
    assert(!(await page.locator('[data-n="10"]').isDisabled()));assert(!(await page.locator('[data-n="20"]').isDisabled()));
    await page.locator('[data-n="all"]').click();
    await page.locator('#start').click();await page.waitForURL('**/study.html?*');
    assert.deepEqual(new URL(page.url()).searchParams.getAll('range').map(JSON.parse),[['数と式','規則性',grade]]);
    assert.equal(new URL(page.url()).searchParams.get('classification'),'mat-reg-v1');
    assert.deepEqual((await page.evaluate(()=>selected.map(q=>q.id))).sort(),[...ids].sort());await assertMathPriority();
    for(const count of ['5','10','20']){
     const params=new URLSearchParams({subject:'数学',from:'configure',classification:'mat-reg-v1',range:JSON.stringify(['数と式','規則性',grade]),count,mode:'normal'});
     await page.goto('https://test.invalid/study.html?'+params);
     const picked=await page.evaluate(()=>selected.map(q=>({id:q.id,grade:q.grade})));
     assert.equal(picked.length,Number(count));assert.equal(new Set(picked.map(q=>q.id)).size,picked.length);assert(picked.every(q=>ids.has(q.id)&&q.grade===grade));await assertMathPriority();assert(await fit());
    }
   }
   const params=new URLSearchParams({subject:'数学',from:'configure',range:JSON.stringify(['数と式','規則性']),count:'all',mode:'normal'});
   await page.goto('https://test.invalid/study.html?'+params);
   assert.deepEqual((await page.evaluate(()=>selected.map(q=>q.id))).sort(),mathRows.filter(r=>r[2]==='規則性').map(r=>r[0]).sort());await assertMathPriority();
   params.set('range',JSON.stringify(['数と式','規則性','中3']));await page.goto('https://test.invalid/study.html?'+params);
   assert.equal((await page.evaluate(()=>selected.map(q=>q.id))).length,31);assert((await page.evaluate(()=>selected.map(q=>q.id))).includes('SC-MAT-NUM-000161'));
   params.set('classification','mat-reg-v1');params.set('range',JSON.stringify(['数と式','規則性']));await page.goto('https://test.invalid/study.html?'+params);
   assert.deepEqual((await page.evaluate(()=>selected.map(q=>q.id))).sort(),mathRows.filter(r=>r[2]==='規則性'&&r[0]!=='SC-MAT-NUM-000161').map(r=>r[0]).sort());await assertMathPriority();
   // The previous ID stays in raw catalog/history and is still selectable in review mode.
   const beforeMathBookmarks=await page.evaluate(()=>{const old=localStorage.getItem('shirunoera.bookmarks.v1');localStorage.setItem('shirunoera.bookmarks.v1',JSON.stringify({schema:1,items:{'SC-MAT-NUM-000161':true}}));return old;});
   params.set('range',JSON.stringify(['数と式','規則性','旧問題（復習用）']));params.set('mode','marked');await page.goto('https://test.invalid/study.html?'+params);
   assert.deepEqual(await page.evaluate(()=>selected.map(q=>[q.id,q.grade,q.field_name,q.topic_name])),[['SC-MAT-NUM-000161','中3','数と式','規則性']]);
   await page.evaluate(old=>{if(old===null)localStorage.removeItem('shirunoera.bookmarks.v1');else localStorage.setItem('shirunoera.bookmarks.v1',old)},beforeMathBookmarks);
   params.set('mode','normal');params.set('range',JSON.stringify(['数と式','規則性','中2']));await page.goto('https://test.invalid/study.html?'+params);await page.locator('#mode-empty').waitFor({state:'visible'});
   await page.unroute(smrCatPattern,mathHandler);await page.unroute(smrStudyPattern,mathHandler);
   console.log('PASS mathematics grade-specific range, legacy combined scope and empty grade at '+width+'px');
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
      assert.equal(await page.locator('#progress').innerText(),'復習（間違えた問題）　1 / 1 問　・　正解 0 問');
      await page.evaluate(()=>[...document.querySelectorAll('#choices button')].find(b=>b.dataset.value===selected[current].answer).click());
      assert.equal(await page.locator('#progress').innerText(),'復習（間違えた問題）　1 / 1 問　・　正解 1 問');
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
  // Opt-in English PPG set: exact membership, both selection and ordering policies,
  // history isolation and fail-closed behavior, using the actual Worker route.
  const ppgIds=['SC-ENG-GAP3-APP-000006','SC-ENG-GAP29-000001','SC-ENG-PRI56-000005','SC-ENG-PER-20261205-010','SC-ENG-PER-20261205-012',
    ...Array.from({length:24},(_,i)=>'SHR-HS-ENG-20261206-PPG-'+String(i+1).padStart(3,'0')),'SHR-HS-ENG-20261206-PPG-026'];
  const ppgReserve=['SC-ENG-PRI73-000008','SHR-HS-ENG-20261206-PPG-025','SHR-HS-ENG-20261206-PPG-027'];
  const ppgPriority3=new Set(['SC-ENG-PRI56-000005','SC-ENG-PER-20261205-012',...['003','006','007','010','015','017','018','019','020','022','024','026'].map(n=>'SHR-HS-ENG-20261206-PPG-'+n)]);
  const ppgRawPerfect=new Set(['SC-ENG-GAP3-APP-000006','SC-ENG-PER-20261205-010','SC-ENG-PER-20261205-012']);
  const ppgGrade3=new Set(['SC-ENG-GAP3-APP-000006','SC-ENG-PRI56-000005','SC-ENG-PER-20261205-010','SC-ENG-PER-20261205-012']);
  let ppgMissing=false;
  const ppgCsv=()=>scopeHeader+'\n'+[...ppgIds.filter((id,i)=>!ppgMissing||i!==0),...ppgReserve,'ppg-unrelated'].map(id=>scopedRow(id,'英語',ppgGrade3.has(id)?'中3':'中1〜中3','文法',ppgRawPerfect.has(id)||id==='ppg-unrelated'?'現在完了':'現在完了進行形')).join('\n')+'\n';
  await page.route(/\/study\.html(?:\?|$)/,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(ppgCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const ppgUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'英語',classification:'eng-ppg-v1',from:'configure',mode,count,range:JSON.stringify(['文法','現在完了進行形','中3'])});
  await page.route(/\/api\/question-catalog\.json(?:\?|$)/,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(ppgCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  // Partial feed must hide the dedicated links; complete feed exposes all counts.
  ppgMissing=true;await page.goto('https://test.invalid/high-school?subject=英語');await catalogReady();
  assert(await page.locator('#eng-ppg-set').isHidden());
  ppgMissing=false;await page.reload();await catalogReady();
  assert(await page.locator('#eng-ppg-set').isVisible());
  assert.equal(await page.locator('#eng-ppg-links a').count(),4);
  const ppgHrefs=await page.locator('#eng-ppg-links a').evaluateAll(links=>links.map(a=>a.href));
  assert.deepEqual(ppgHrefs.map(h=>new URL(h).searchParams.get('count')),['5','10','20','all']);
  assert(ppgHrefs.every(h=>new URL(h).searchParams.get('classification')==='eng-ppg-v1'));
  assert(await fit(),'PPG links overflow '+width);
  const rangeBefore=await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.英語'));
  await page.locator('#eng-ppg-links a').last().click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.英語')),rangeBefore);
  assert.deepEqual(await page.evaluate(()=>questions.map(q=>q.id).sort()),ppgIds.slice().sort());
  await page.locator('#back').click();await page.waitForURL('**/high-school?*');await catalogReady();
  assert(await page.locator('#eng-ppg-set').isVisible());
  await page.goto(ppgUrl());
  assert.deepEqual(await page.evaluate(()=>questions.map(q=>q.id).sort()),ppgIds.slice().sort());
  await page.evaluate(ids=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify({schema:1,answers:Object.fromEntries(ids.map(id=>[id,{correct:true,subject:'英語',major:'文法',minor:'現在完了進行形'}]))})),[...ppgPriority3]);
  for(const n of ['5','10','20','all']){
    await page.goto(ppgUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
    assert.equal(order.length,n==='all'?30:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>ppgIds.includes(q.id)&&((q.p===3)===ppgPriority3.has(q.id))));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'PPG star block '+width+' '+n);
    assert(await fit(),'PPG quiz overflow '+width);
  }
  await page.goto(ppgUrl('all','unseen'));
  assert.equal(await page.evaluate(()=>selected.length),16);
  await page.goto(ppgUrl('5'));
  const firstPpg=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').nth(1).click();await page.locator('#next').click();
  for(let i=1;i<5;i++){await page.locator('#skip-question').click();await page.locator('#next').click()}
  await page.locator('#review-wrong').click();assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),[firstPpg]);
  // Existing raw links retain all 30 raw PPG IDs, including the three reserve items.
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'英語',major:'文法',unit:'現在完了進行形',count:'all',mode:'normal'}));
  const legacyPpg=await page.evaluate(()=>selected.map(q=>q.id));assert.equal(legacyPpg.length,30);assert(ppgReserve.every(id=>legacyPpg.includes(id)));
  const malformed=await page.goto(ppgUrl()+'&range='+encodeURIComponent(JSON.stringify(['文法','過去形'])));assert.equal(malformed.status(),400);
  ppgMissing=true;const missing=await page.goto(ppgUrl());assert.equal(missing.status(),409);ppgMissing=false;
  console.log('PASS opt-in English PPG 30, five-question blocks, legacy and fail-closed at '+width+'px');
  // Math focus set: exact 35 IDs, six cross-category prerequisites, and legacy isolation.
  const angleExtras=['SC-MAT-GEO-000007','SC-MAT-GEO-000035','SC-MAT-GEO-000066','SC-MAT-GEO-000068','SC-MAT-GAP-STD-000025','SC-MAT-GAP23-000002'];
  const angleIds=[...angleExtras,'SC-MAT-GEO-000200','SC-MAT-GEO-000201','SC-MAT-GEO-000202',...Array.from({length:26},(_,i)=>'SHR-HS-MAT-20261210-ANGLE-'+String(i+1).padStart(2,'0'))];
  const angleStars=new Set(['SC-MAT-GAP23-000002','SC-MAT-GEO-000200','SC-MAT-GEO-000202',...['01','05','09','11','15','18','20','23','25','26'].map(n=>'SHR-HS-MAT-20261210-ANGLE-'+n)]);
  const angleRaw=id=>id===angleExtras[0]?'角':id===angleExtras[3]?'平行線':angleExtras.includes(id)?'平面図形':'平行線・角';
  let angleMissing=false;
  const angleCsv=()=>scopeHeader+'\n'+[...angleIds.filter((id,i)=>!angleMissing||i!==0),'SC-MAT-GAP-STD-000024','angle-unrelated'].map(id=>scopedRow(id,'数学','中2','図形',id==='angle-unrelated'?'平面図形':angleRaw(id))).join('\n')+'\n';
  const angleRoute=async route=>{
    const orig=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(angleCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=orig}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  };
  await page.route(/\/study\.html(?:\?|$)/,angleRoute);
  await page.route(/\/api\/question-catalog\.json(?:\?|$)/,angleRoute);
  const angleUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'数学',classification:'mat-angle-v1',from:'configure',count,mode,range:JSON.stringify(['図形','平行線・角','中2'])});
  angleMissing=true;await page.goto('https://test.invalid/high-school?subject=数学');await catalogReady();
  assert(await page.locator('#mat-angle-set').isHidden());
  angleMissing=false;await page.reload();await catalogReady();
  assert(await page.locator('#mat-angle-set').isVisible());assert(await page.locator('#eng-ppg-set').isHidden());
  assert.equal(await page.locator('#mat-angle-links a').count(),4);
  const angleRangeBefore=await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.数学'));
  await page.locator('#mat-angle-links a').last().click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.数学')),angleRangeBefore);
  assert.deepEqual(await page.evaluate(()=>questions.map(q=>q.id).sort()),angleIds.slice().sort());
  await page.evaluate(ids=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify({schema:1,answers:Object.fromEntries(ids.map(id=>[id,{correct:true,subject:'数学',major:'図形',minor:'平行線・角'}]))})),[...angleStars]);
  for(const n of ['5','10','20','all']){
    await page.goto(angleUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
    assert.equal(order.length,n==='all'?35:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>angleIds.includes(q.id)&&((q.p===3)===angleStars.has(q.id))));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'angle star block '+width+' '+n);
    assert(await fit(),'angle quiz overflow '+width);
  }
  await page.goto(angleUrl('all','unseen'));assert.equal(await page.evaluate(()=>selected.length),22);
  await page.goto(angleUrl('5'));const firstAngle=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').nth(1).click();await page.locator('#next').click();
  for(let i=1;i<5;i++){await page.locator('#skip-question').click();await page.locator('#next').click()}
  await page.locator('#review-wrong').click();assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),[firstAngle]);
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'数学',major:'図形',unit:'平行線・角',count:'all',mode:'normal'}));
  assert.equal(await page.evaluate(()=>selected.length),30);assert(await page.evaluate(()=>selected.some(q=>q.id==='SC-MAT-GAP-STD-000024')));
  const angleBad=await page.goto(angleUrl()+'&range='+encodeURIComponent(JSON.stringify(['図形','角'])));assert.equal(angleBad.status(),400);
  angleMissing=true;const angleAbsent=await page.goto(angleUrl());assert.equal(angleAbsent.status(),409);angleMissing=false;
  console.log('PASS math angles 35, complete-catalog links, star blocks, legacy and fail-closed at '+width+'px');
  // English data-reading: 29 grade-3 IDs and one explicitly reviewed cross-grade alias.
  const dataIds=["SC-ENG-LAG-000039","SC-ENG-PRI77-000008","SHR-ENG-DATA-20261211-001","SHR-ENG-DATA-20261211-002","SHR-ENG-DATA-20261211-003","SHR-ENG-DATA-20261211-004","SHR-ENG-DATA-20261211-005","SHR-ENG-DATA-20261211-006","SHR-ENG-DATA-20261211-007","SHR-ENG-DATA-20261211-008","SHR-ENG-DATA-20261211-009","SHR-ENG-DATA-20261211-010","SHR-ENG-DATA-20261211-011","SHR-ENG-DATA-20261211-012","SHR-ENG-DATA-20261211-013","SHR-ENG-DATA-20261211-014","SHR-ENG-DATA-20261211-015","SHR-ENG-DATA-20261211-016","SHR-ENG-DATA-20261211-017","SHR-ENG-DATA-20261211-018","SHR-ENG-DATA-20261211-019","SHR-ENG-DATA-20261211-020","SHR-ENG-DATA-20261211-021","SHR-ENG-DATA-20261211-022","SHR-ENG-DATA-20261211-023","SHR-ENG-DATA-20261211-024","SHR-ENG-DATA-20261211-025","SHR-ENG-DATA-20261211-026","SHR-ENG-DATA-20261211-027","SHR-ENG-DATA-20261211-028"];
  const dataStars=new Set(["SHR-ENG-DATA-20261211-001","SHR-ENG-DATA-20261211-002","SHR-ENG-DATA-20261211-006","SHR-ENG-DATA-20261211-007","SHR-ENG-DATA-20261211-008","SHR-ENG-DATA-20261211-009","SHR-ENG-DATA-20261211-010","SHR-ENG-DATA-20261211-013","SHR-ENG-DATA-20261211-014","SHR-ENG-DATA-20261211-015","SHR-ENG-DATA-20261211-018","SHR-ENG-DATA-20261211-019","SHR-ENG-DATA-20261211-020","SHR-ENG-DATA-20261211-021","SHR-ENG-DATA-20261211-022","SHR-ENG-DATA-20261211-025","SHR-ENG-DATA-20261211-026","SHR-ENG-DATA-20261211-027","SHR-ENG-DATA-20261211-028"]);
  const dataAlias='SC-ENG-PRI77-000008';
  let dataMissing=false,dataBadAlias=false;
  const dataRow=id=>{
    const alias=id===dataAlias;
    const row=scopedRow(id,'英語',alias?(dataBadAlias?'中1':'中1〜中3'):'中3',alias?'読むこと':'長文読解',alias?'資料・比較':'資料読み取り');
    return row.replace(',4択,'+id+',',',4択,"Day | Visitors\nFriday | 18\nSaturday | 25\nWhich day had more visitors?",');
  };
  const dataCsv=()=>scopeHeader+'\n'+[...dataIds.filter((id,i)=>!dataMissing||i!==0),'data-reserve'].map(dataRow).join('\n')+'\n';
  const dataRoute=async route=>{
    const orig=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(dataCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=orig}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  };
  await page.route(/\/study\.html(?:\?|$)/,dataRoute);
  await page.route(/\/api\/question-catalog\.json(?:\?|$)/,dataRoute);
  const dataUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'英語',classification:'eng-data-v1',from:'configure',count,mode,range:JSON.stringify(['長文読解','資料読み取り','中3対策'])});
  dataMissing=true;await page.goto('https://test.invalid/high-school?subject=英語');await catalogReady();
  assert(await page.locator('#eng-data-set').isHidden());
  dataMissing=false;await page.reload();await catalogReady();
  assert(await page.locator('#eng-data-set').isVisible());assert(await page.locator('#mat-angle-set').isHidden());
  assert.equal(await page.locator('#eng-data-links a').count(),4);
  const dataRangeBefore=await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.英語'));
  await page.locator('#eng-data-links a').last().click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>localStorage.getItem('shirunoera.range.v1.英語')),dataRangeBefore);
  assert.deepEqual(await page.evaluate(()=>questions.map(q=>q.id).sort()),dataIds.slice().sort());
  await page.evaluate(ids=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify({schema:1,answers:Object.fromEntries(ids.map(id=>[id,{correct:true,subject:'英語',major:'長文読解',minor:'資料読み取り'}]))})),[...dataStars]);
  for(const n of ['5','10','20','all']){
    await page.goto(dataUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
    assert.equal(order.length,n==='all'?30:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>dataIds.includes(q.id)&&((q.p===3)===dataStars.has(q.id))));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'data star block '+width+' '+n);
    assert.equal(await page.locator('#question').evaluate(e=>getComputedStyle(e).whiteSpace),'pre-wrap');
    assert((await page.locator('#question').textContent()).includes('\nFriday'));
    assert(await fit(),'data quiz overflow '+width);
  }
  await page.goto(dataUrl('all','unseen'));assert.equal(await page.evaluate(()=>selected.length),11);
  await page.goto(dataUrl('5'));const firstData=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').nth(1).click();await page.locator('#next').click();
  for(let i=1;i<5;i++){await page.locator('#skip-question').click();await page.locator('#next').click()}
  await page.locator('#review-wrong').click();assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id)),[firstData]);
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'英語',major:'長文読解',unit:'資料読み取り',count:'all',mode:'normal'}));
  assert.equal(await page.evaluate(()=>selected.length),30);assert(await page.evaluate(()=>selected.some(q=>q.id==='data-reserve')));
  const dataBad=await page.goto(dataUrl()+'&range='+encodeURIComponent(JSON.stringify(['文法','過去形'])));assert.equal(dataBad.status(),400);
  dataMissing=true;const dataAbsent=await page.goto(dataUrl());assert.equal(dataAbsent.status(),409);dataMissing=false;
  dataBadAlias=true;const dataAliasBad=await page.goto(dataUrl());assert.equal(dataAliasBad.status(),409);
  await page.goto('https://test.invalid/high-school?subject=英語');await catalogReady();assert(await page.locator('#eng-data-set').isHidden());
  dataBadAlias=false;
  console.log('PASS English data 30, multiline, star blocks, exact alias, legacy and fail-closed at '+width+'px');
  // REG: metadata never inserts questions. Exercise partial approved feeds and the complete
  // curriculum scope via the actual Worker and the existing social home selector.
  const regIds=Array.from({length:30},(_,i)=>'SHR-HS-GEO-20261214-REG-'+String(i+1).padStart(3,'0'));
  const regPriority3=new Set([1,3,5,7,10,12,15,17,19,21,24,26,27,29].map(i=>regIds[i-1]));
  let regAvailable=0;
  const regCsv=()=>scopeHeader+'\n'+[...regIds.slice(0,regAvailable).map(id=>scopedRow(id,'社会','中1〜中3','地理','地域の在り方')),scopedRow('reg-unrelated','社会','中1','地理','九州地方'),scopedRow('reg-unreviewed','社会','中1〜中3','地理','地域の在り方')].join('\n')+'\n';
  for(const pattern of [/\/study\.html(?:\?|$)/,/\/api\/question-catalog\.json(?:\?|$)/])await page.route(pattern,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(regCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const regUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',from:'configure',mode,count,range:JSON.stringify(['地理','地域調査','地域の在り方'])});
  await page.goto(regUrl());assert(await page.locator('#mode-empty').isVisible());
  for(const available of [5,10,30]){
    regAvailable=available;
    await page.goto(regUrl());
    assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id).sort()),regIds.slice(0,available).sort());
    assert(await fit(),'REG quiz overflow '+width);
  }
  await page.evaluate(ids=>localStorage.setItem('shirunoera.learning.v1',JSON.stringify({schema:1,answers:Object.fromEntries(ids.map(id=>[id,{correct:true,subject:'社会',major:'地理',minor:'地域の在り方'}]))})),[...regPriority3]);
  for(const n of ['5','10','20','all']){
    await page.goto(regUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority})));
    assert.equal(order.length,n==='all'?30:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>regIds.includes(q.id)&&((q.p===3)===regPriority3.has(q.id))));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'REG star block '+width+' '+n);
  }
  await page.goto(regUrl('all','unseen'));
  assert.equal(await page.evaluate(()=>selected.length),16);
  await page.goto('https://test.invalid/high-school?subject=社会');await catalogReady();
  await page.locator('#configure.active').waitFor();
  // An earlier social test persists marked mode; the normal-session fixture
  // must explicitly select normal without clearing the learner's saved history.
  assert.equal(await page.locator('[data-mode="marked"]').getAttribute('aria-pressed'),'true');
  await page.locator('#range-none').click();
  await page.getByRole('button',{name:'地理の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'地域調査の単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'地域の在り方',exact:true}).check();
  assert.match(await page.locator('#available').innerText(),/選択中：0問/);
  assert(await page.locator('#start').isDisabled());
  await page.locator('[data-mode="normal"]').click();
  assert.equal(await page.locator('[data-mode="normal"]').getAttribute('aria-pressed'),'true');
  assert.match(await page.locator('#available').innerText(),/選択中：30問/);
  assert(!(await page.locator('#start').isDisabled()));
  await page.locator('[data-n="5"]').click();
  await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>selected.length),5);
  assert(await page.evaluate(()=>selected.every(q=>q.social_reg_scope===true)&&selected.some(q=>q.priority===3)));
  const firstReg=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').first().click();
  assert.match(await page.locator('#answer').innerText(),/正解/);
  const regHistory=await page.evaluate(id=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers[id],firstReg);
  assert.equal(regHistory.correct,true);
  console.log('PASS REG approved-only partial feeds, 30-question priority blocks, social selector and grading at '+width+'px');

  // LOC: exact reviewed history IDs only, no injected questions, raw history keys retained.
  const locIds=Array.from({length:30},(_,i)=>'SHR-HS-HIS-20261214-LOC-'+String(i+1).padStart(3,'0'));
  const locPriority3=new Set([1,3,5,7,9,11,13,16,17,19,21,24,26,29].map(i=>locIds[i-1]));
  let locAvailable=0;
  const locCsv=()=>scopeHeader+'\n'+[...locIds.slice(0,locAvailable).map(id=>scopedRow(id,'社会','中1〜中3','歴史','身近な地域の歴史')),scopedRow('loc-unreviewed','社会','中1〜中3','歴史','身近な地域の歴史'),scopedRow('loc-unrelated','社会','中1','歴史','旧石器時代'),scopedRow(regIds[0],'社会','中1〜中3','地理','地域の在り方')].join('\n')+'\n';
  for(const pattern of [/\/study\.html(?:\?|$)/,/\/api\/question-catalog\.json(?:\?|$)/])await page.route(pattern,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(locCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const locUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',from:'configure',mode,count,range:JSON.stringify(['歴史','歴史の学び方','身近な地域の歴史'])});
  await page.goto(locUrl());assert(await page.locator('#mode-empty').isVisible());
  for(const available of [5,10,15,20,25,30]){
    locAvailable=available;await page.goto(locUrl());
    assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id).sort()),locIds.slice(0,available).sort());
    assert(await fit(),'LOC quiz overflow '+width);
  }
  await page.evaluate(ids=>{const key='shirunoera.learning.v1';const data=JSON.parse(localStorage.getItem(key));for(const id of ids)data.answers[id]={correct:true,subject:'社会',major:'歴史',minor:'身近な地域の歴史'};localStorage.setItem(key,JSON.stringify(data));},[...locPriority3]);
  for(const n of ['5','10','20','all']){
    await page.goto(locUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority,scope:q.social_loc_scope})));
    assert.equal(order.length,n==='all'?30:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>q.scope===true&&locIds.includes(q.id)&&q.p===(locPriority3.has(q.id)?3:2)));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'LOC star block '+width+' '+n);
  }
  await page.goto(locUrl('all','unseen'));assert.equal(await page.evaluate(()=>selected.length),16);
  await page.goto('https://test.invalid/high-school?subject=社会');await catalogReady();await page.locator('#configure.active').waitFor();
  await page.locator('[data-mode="normal"]').click();await page.locator('#range-none').click();
  await page.getByRole('button',{name:'歴史の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'歴史の学び方の単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'身近な地域の歴史',exact:true}).check();
  assert.match(await page.locator('#available').innerText(),/選択中：30問/);
  assert(await fit(),'LOC selector overflow '+width);
  await page.locator('[data-n="5"]').click();await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>selected.length),5);
  assert(await page.evaluate(()=>selected.every(q=>q.social_loc_scope===true)&&selected.some(q=>q.priority===3)));
  const firstLoc=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').first().click();assert.match(await page.locator('#answer').innerText(),/正解/);
  const locHistory=await page.evaluate(id=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers[id],firstLoc);
  assert.equal(locHistory.correct,true);assert.equal(locHistory.major,'歴史');assert.equal(locHistory.minor,'身近な地域の歴史');
  // Other approved rows retain their legacy path; no mixed-range priority migration.
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',major:'歴史',unit:'身近な地域の歴史',mode:'normal',count:'all'}));
  assert.equal(await page.evaluate(()=>selected.length),31);
  assert(await page.evaluate(()=>selected.some(q=>q.id==='loc-unreviewed'&&!q.social_loc_scope)));
  console.log('PASS LOC approved-only partial feeds, 30-question priority blocks, social selector, raw history and grading at '+width+'px');

  // BAS: 25 new and five retained legacy IDs; no unapproved questions.
  const basIds=["SHR-HS-HIS-20261214-BAS-001","SHR-HS-HIS-20261214-BAS-002","SHR-HS-HIS-20261214-BAS-003","SHR-HS-HIS-20261214-BAS-004","SHR-HS-HIS-20261214-BAS-005","SHR-HS-HIS-20261214-BAS-006","SHR-HS-HIS-20261214-BAS-007","SHR-HS-HIS-20261214-BAS-008","SHR-HS-HIS-20261214-BAS-009","SHR-HS-HIS-20261214-BAS-010","SHR-HS-HIS-20261214-BAS-011","SHR-HS-HIS-20261214-BAS-012","SHR-HS-HIS-20261214-BAS-013","SHR-HS-HIS-20261214-BAS-014","SHR-HS-HIS-20261214-BAS-015","SHR-HS-HIS-20261214-BAS-016","SHR-HS-HIS-20261214-BAS-017","SHR-HS-HIS-20261214-BAS-018","SHR-HS-HIS-20261214-BAS-019","SHR-HS-HIS-20261214-BAS-020","SHR-HS-HIS-20261214-BAS-021","SHR-HS-HIS-20261214-BAS-022","SHR-HS-HIS-20261214-BAS-023","SHR-HS-HIS-20261214-BAS-024","SHR-HS-HIS-20261214-BAS-025","SC-SOC-HIS-EXT-000081","SC-SOC-HIS-EXT-000082","SC-SOC-HIS-EXT-000083","SC-SOC-HIS-EXT-000085","SC-SOC-HIS-EXT-000084"];
  const basPriority3=new Set(["SHR-HS-HIS-20261214-BAS-001","SHR-HS-HIS-20261214-BAS-003","SHR-HS-HIS-20261214-BAS-005","SHR-HS-HIS-20261214-BAS-007","SHR-HS-HIS-20261214-BAS-009","SHR-HS-HIS-20261214-BAS-011","SHR-HS-HIS-20261214-BAS-013","SHR-HS-HIS-20261214-BAS-016","SHR-HS-HIS-20261214-BAS-019","SHR-HS-HIS-20261214-BAS-021","SHR-HS-HIS-20261214-BAS-023","SHR-HS-HIS-20261214-BAS-025","SC-SOC-HIS-EXT-000082","SC-SOC-HIS-EXT-000083","SC-SOC-HIS-EXT-000085"]);
  let basAvailable=0;
  const basCsv=()=>scopeHeader+'\n'+[...basIds.slice(0,basAvailable).map(id=>scopedRow(id,'社会','中1','歴史','年代と史料の活用')),scopedRow('bas-unreviewed','社会','中1','歴史','年代と史料の活用'),scopedRow(locIds[0],'社会','中1〜中3','歴史','身近な地域の歴史'),scopedRow('bas-ancient','社会','中1','歴史','旧石器時代')].join('\n')+'\n';
  for(const pattern of [/\/study\.html(?:\?|$)/,/\/api\/question-catalog\.json(?:\?|$)/])await page.route(pattern,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(basCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const basUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',from:'configure',mode,count,range:JSON.stringify(['歴史','歴史の学び方','年代と史料の活用'])});
  await page.goto(basUrl());assert(await page.locator('#mode-empty').isVisible());
  for(const available of [5,10,15,20,25,30]){
    basAvailable=available;await page.goto(basUrl());
    assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id).sort()),basIds.slice(0,available).sort());
    assert(await page.evaluate(()=>selected.every(q=>q.unit_id==='SC-SOC-G1-HIS-BAS'&&q.unit==='歴史')));
    assert(await fit(),'BAS quiz overflow '+width);
  }
  await page.evaluate(ids=>{const key='shirunoera.learning.v1';const data=JSON.parse(localStorage.getItem(key));for(const id of ids)data.answers[id]={correct:true,subject:'社会',major:'歴史',minor:'近現代'};localStorage.setItem(key,JSON.stringify(data));},[...basPriority3]);
  for(const n of ['5','10','20','all']){
    await page.goto(basUrl(n));const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority,scope:q.social_bas_scope})));
    assert.equal(order.length,n==='all'?30:Number(n));assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>q.scope===true&&basIds.includes(q.id)&&q.p===(basPriority3.has(q.id)?3:2)));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'BAS star block '+width+' '+n);
  }
  await page.goto(basUrl('all','unseen'));assert.equal(await page.evaluate(()=>selected.length),15);
  await page.goto('https://test.invalid/high-school?subject=社会');await catalogReady();await page.locator('#configure.active').waitFor();
  await page.locator('[data-mode="normal"]').click();await page.locator('#range-none').click();
  await page.getByRole('button',{name:'歴史の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'歴史の学び方の単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'年代と史料の活用',exact:true}).check();
  assert.match(await page.locator('#available').innerText(),/選択中：30問/);assert(await fit(),'BAS selector overflow '+width);
  await page.locator('[data-n="5"]').click();await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>selected.length),5);
  assert(await page.evaluate(()=>selected.every(q=>q.social_bas_scope===true)&&selected.some(q=>q.priority===3)));
  const firstBas=await page.evaluate(()=>selected[0].id);await page.locator('#choices button').first().click();
  assert.match(await page.locator('#answer').innerText(),/正解/);
  const basHistory=await page.evaluate(id=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers[id],firstBas);
  assert.equal(basHistory.correct,true);assert.equal(basHistory.major,'歴史');assert.equal(basHistory.minor,'年代と史料の活用');
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',major:'歴史',unit:'年代と史料の活用',mode:'normal',count:'all'}));
  assert.equal(await page.evaluate(()=>selected.length),31);
  assert(await page.evaluate(()=>selected.some(q=>q.id==='bas-unreviewed'&&!q.social_bas_scope&&q.unit_id==='SC-SOC-G1-ANC')));
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',major:'歴史',unit:'旧石器時代',mode:'normal',count:'all'}));
  assert(await page.evaluate(()=>selected.length===1&&selected[0].id==='bas-ancient'&&selected[0].unit_id==='SC-SOC-G1-ANC'&&!selected[0].social_bas_scope));
  console.log('PASS BAS approved-only partial feeds, 30-question priority blocks, retained IDs, unit mapping, selector and grading at '+width+'px');
  // SUR: exact reviewed fieldwork IDs only, no injected questions, raw learning keys retained.
  const surIds=Array.from({length:30},(_,i)=>'SHR-HS-GEO-20261214-SUR-'+String(i+1).padStart(3,'0'));
  const surPriority3=new Set([1,2,5,7,9,11,13,15,17,20,21,25,27,30].map(i=>surIds[i-1]));
  let surAvailable=0;
  const surCsv=()=>scopeHeader+'\n'+[...surIds.slice(0,surAvailable).map(id=>scopedRow(id,'社会','中1〜中3','地理','地域調査の手法')),scopedRow('sur-unreviewed','社会','中1〜中3','地理','地域調査の手法'),scopedRow('sur-unrelated','社会','中1','地理','九州地方'),scopedRow(regIds[0],'社会','中1〜中3','地理','地域の在り方')].join('\n')+'\n';
  for(const pattern of [/\/study\.html(?:\?|$)/,/\/api\/question-catalog\.json(?:\?|$)/])await page.route(pattern,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(surCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const surUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',from:'configure',mode,count,range:JSON.stringify(['地理','地域調査','地域調査の手法'])});
  await page.goto(surUrl());assert(await page.locator('#mode-empty').isVisible());
  for(const available of [5,10,15,20,25,30]){
    surAvailable=available;await page.goto(surUrl());
    assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id).sort()),surIds.slice(0,available).sort());
    assert(await fit(),'SUR quiz overflow '+width);
  }
  await page.evaluate(ids=>{const key='shirunoera.learning.v1';const data=JSON.parse(localStorage.getItem(key));for(const id of ids)data.answers[id]={correct:true,subject:'社会',major:'地理',minor:'地域調査の手法'};localStorage.setItem(key,JSON.stringify(data));},[...surPriority3]);
  for(const n of ['5','10','20','all']){
    await page.goto(surUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority,scope:q.social_sur_scope})));
    assert.equal(order.length,n==='all'?30:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>q.scope===true&&surIds.includes(q.id)&&q.p===(surPriority3.has(q.id)?3:2)));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'SUR star block '+width+' '+n);
  }
  await page.goto(surUrl('all','unseen'));assert.equal(await page.evaluate(()=>selected.length),16);
  await page.goto('https://test.invalid/high-school?subject=社会');await catalogReady();await page.locator('#configure.active').waitFor();
  await page.locator('[data-mode="normal"]').click();await page.locator('#range-none').click();
  await page.getByRole('button',{name:'地理の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'地域調査の単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'地域調査の手法',exact:true}).check();
  assert.match(await page.locator('#available').innerText(),/選択中：30問/);
  assert(await fit(),'SUR selector overflow '+width);
  await page.locator('[data-n="5"]').click();await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>selected.length),5);
  assert(await page.evaluate(()=>selected.every(q=>q.social_sur_scope===true)&&selected.some(q=>q.priority===3)));
  const firstSur=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').first().click();assert.match(await page.locator('#answer').innerText(),/正解/);
  const surHistory=await page.evaluate(id=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers[id],firstSur);
  assert.equal(surHistory.correct,true);assert.equal(surHistory.major,'地理');assert.equal(surHistory.minor,'地域調査の手法');
  // Other approved rows retain their legacy path; no mixed-range priority migration.
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',major:'地理',unit:'地域調査の手法',mode:'normal',count:'all'}));
  assert.equal(await page.evaluate(()=>selected.length),31);
  assert(await page.evaluate(()=>selected.some(q=>q.id==='sur-unreviewed'&&!q.social_sur_scope)));
  console.log('PASS SUR approved-only partial feeds, 30-question priority blocks, social selector, raw learning history and grading at '+width+'px');
  const culIds=Array.from({length:30},(_,i)=>'SHR-HS-CIV-20261214-CUL-'+String(i+1).padStart(3,'0'));
  const culPriority3=new Set([1,3,6,7,8,10,13,14,18,21,23,26,28,30].map(i=>culIds[i-1]));
  let culAvailable=0;
  const culCsv=()=>scopeHeader+'\n'+[...culIds.slice(0,culAvailable).map(id=>scopedRow(id,'社会','中3','公民','現代社会と文化')),scopedRow('cul-unreviewed','社会','中3','公民','現代社会と文化'),scopedRow('cul-unrelated','社会','中3','公民','日本国憲法'),scopedRow(surIds[0],'社会','中1〜中3','地理','地域調査の手法')].join('\n')+'\n';
  for(const pattern of [/\/study\.html(?:\?|$)/,/\/api\/question-catalog\.json(?:\?|$)/])await page.route(pattern,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(culCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const culUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',from:'configure',mode,count,range:JSON.stringify(['公民','現代社会と私たち','現代社会と文化'])});
  await page.goto(culUrl());assert(await page.locator('#mode-empty').isVisible());
  for(const available of [5,10,15,20,25,30]){
    culAvailable=available;await page.goto(culUrl());
    assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id).sort()),culIds.slice(0,available).sort());
    assert(await fit(),'CUL quiz overflow '+width);
  }
  await page.evaluate(ids=>{const key='shirunoera.learning.v1';const data=JSON.parse(localStorage.getItem(key));for(const id of ids)data.answers[id]={correct:true,subject:'社会',major:'公民',minor:'現代社会と文化'};localStorage.setItem(key,JSON.stringify(data));},[...culPriority3]);
  for(const n of ['5','10','20','all']){
    await page.goto(culUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority,scope:q.social_cul_scope})));
    assert.equal(order.length,n==='all'?30:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>q.scope===true&&culIds.includes(q.id)&&q.p===(culPriority3.has(q.id)?3:2)));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'CUL star block '+width+' '+n);
  }
  await page.goto(culUrl('all','unseen'));assert.equal(await page.evaluate(()=>selected.length),16);
  await page.goto('https://test.invalid/high-school?subject=社会');await catalogReady();await page.locator('#configure.active').waitFor();
  await page.locator('[data-mode="normal"]').click();await page.locator('#range-none').click();
  await page.getByRole('button',{name:'公民の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'現代社会と私たちの単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'現代社会と文化',exact:true}).check();
  assert.match(await page.locator('#available').innerText(),/選択中：30問/);
  assert(await fit(),'CUL selector overflow '+width);
  await page.locator('[data-n="5"]').click();await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>selected.length),5);
  assert(await page.evaluate(()=>selected.every(q=>q.social_cul_scope===true)&&selected.some(q=>q.priority===3)));
  const firstCul=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').first().click();assert.match(await page.locator('#answer').innerText(),/正解/);
  const culHistory=await page.evaluate(id=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers[id],firstCul);
  assert.equal(culHistory.correct,true);assert.equal(culHistory.major,'公民');assert.equal(culHistory.minor,'現代社会と文化');
  // Other approved rows retain their legacy path; no mixed-range priority migration.
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',major:'公民',unit:'現代社会と文化',mode:'normal',count:'all'}));
  assert.equal(await page.evaluate(()=>selected.length),31);
  assert(await page.evaluate(()=>selected.some(q=>q.id==='cul-unreviewed'&&!q.social_cul_scope)));
  console.log('PASS CUL approved-only partial feeds, 30-question priority blocks, social selector, raw learning history and grading at '+width+'px');
  const frmIds=Array.from({length:30},(_,i)=>'SHR-HS-CIV-20261214-FRM-'+String(i+1).padStart(3,'0'));
  const frmPriority3=new Set([1,2,3,6,8,10,13,16,17,21,23,26,29].map(i=>frmIds[i-1]));
  let frmAvailable=0;
  const frmCsv=()=>scopeHeader+'\n'+[...frmIds.slice(0,frmAvailable).map(id=>scopedRow(id,'社会','中3','公民','現代社会を捉える枠組み')),scopedRow('frm-unreviewed','社会','中3','公民','現代社会を捉える枠組み'),scopedRow('frm-unrelated','社会','中3','公民','日本国憲法'),scopedRow(culIds[0],'社会','中3','公民','現代社会と文化')].join('\n')+'\n';
  for(const pattern of [/\/study\.html(?:\?|$)/,/\/api\/question-catalog\.json(?:\?|$)/])await page.route(pattern,async route=>{
    const originalFetch=globalThis.fetch;let res;
    try{globalThis.fetch=async()=>new Response(frmCsv());res=await api.default.fetch(new Request(route.request().url()),{})}finally{globalThis.fetch=originalFetch}
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const frmUrl=(count='all',mode='normal')=>'https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',from:'configure',mode,count,range:JSON.stringify(['公民','現代社会と私たち','現代社会を捉える枠組み'])});
  await page.goto(frmUrl());assert(await page.locator('#mode-empty').isVisible());
  for(const available of [5,10,15,20,25,30]){
    frmAvailable=available;await page.goto(frmUrl());
    assert.deepEqual(await page.evaluate(()=>selected.map(q=>q.id).sort()),frmIds.slice(0,available).sort());
    assert(await fit(),'FRM quiz overflow '+width);
  }
  await page.evaluate(ids=>{const key='shirunoera.learning.v1';const data=JSON.parse(localStorage.getItem(key));for(const id of ids)data.answers[id]={correct:true,subject:'社会',major:'公民',minor:'現代社会を捉える枠組み'};localStorage.setItem(key,JSON.stringify(data));},[...frmPriority3]);
  for(const n of ['5','10','20','all']){
    await page.goto(frmUrl(n));
    const order=await page.evaluate(()=>selected.map(q=>({id:q.id,p:q.priority,scope:q.social_frm_scope})));
    assert.equal(order.length,n==='all'?30:Number(n));
    assert.equal(new Set(order.map(q=>q.id)).size,order.length);
    assert(order.every(q=>q.scope===true&&frmIds.includes(q.id)&&q.p===(frmPriority3.has(q.id)?3:2)));
    for(let i=0;i<order.length;i+=5)assert(order.slice(i,i+5).some(q=>q.p===3),'FRM star block '+width+' '+n);
  }
  await page.goto(frmUrl('all','unseen'));assert.equal(await page.evaluate(()=>selected.length),17);
  await page.goto('https://test.invalid/high-school?subject=社会');await catalogReady();await page.locator('#configure.active').waitFor();
  await page.locator('[data-mode="normal"]').click();await page.locator('#range-none').click();
  await page.getByRole('button',{name:'公民の単元を展開',exact:true}).click();
  await page.getByRole('button',{name:'現代社会と私たちの単元を展開',exact:true}).click();
  await page.getByRole('checkbox',{name:'現代社会を捉える枠組み',exact:true}).check();
  assert.match(await page.locator('#available').innerText(),/選択中：30問/);
  assert(await fit(),'FRM selector overflow '+width);
  await page.locator('[data-n="5"]').click();await page.locator('#start').click();await page.waitForURL('**/study.html?*');
  assert.equal(await page.evaluate(()=>selected.length),5);
  assert(await page.evaluate(()=>selected.every(q=>q.social_frm_scope===true)&&selected.some(q=>q.priority===3)));
  const firstFrm=await page.evaluate(()=>selected[0].id);
  await page.locator('#choices button').first().click();assert.match(await page.locator('#answer').innerText(),/正解/);
  const frmHistory=await page.evaluate(id=>JSON.parse(localStorage.getItem('shirunoera.learning.v1')).answers[id],firstFrm);
  assert.equal(frmHistory.correct,true);assert.equal(frmHistory.major,'公民');assert.equal(frmHistory.minor,'現代社会を捉える枠組み');
  // Other approved rows retain their legacy path; no mixed-range priority migration.
  await page.goto('https://test.invalid/study.html?'+new URLSearchParams({subject:'社会',major:'公民',unit:'現代社会を捉える枠組み',mode:'normal',count:'all'}));
  assert.equal(await page.evaluate(()=>selected.length),31);
  assert(await page.evaluate(()=>selected.some(q=>q.id==='frm-unreviewed'&&!q.social_frm_scope)));
  console.log('PASS FRM approved-only partial feeds, 30-question priority blocks, social selector, raw learning history and grading at '+width+'px');
  assert.deepEqual(errors,[],'uncaught browser errors at '+width);
  await context.close();
  console.log('PASS browser selection, real quiz, history, return, review modes, bookmark, text contrast >= 4.5, all five subjects at '+width+'px');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
