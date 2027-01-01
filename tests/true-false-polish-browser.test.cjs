'use strict';
// 〇✖の本番点検（ベアー 2026-12-20）を受けた直し。本番と同じ公開CSVで確かめる。
// 1) 土偶の〇（S07）と✖（S08）は同じ回に出ない  2) 5問の中の〇は2〜3本
// 3) 「もう5問」では直前の回の問題を出さない  4) 結果画面に間違えた問題と、同じ単元の四択5問へのボタン
// Run: PLAYWRIGHT_CORE=/opt/node-tools/node_modules/playwright node tests/true-false-polish-browser.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const csv=fs.readFileSync('data/published/questions.csv','utf8');
const src=fs.readFileSync('worker.js','utf8');
(async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 const env={ASSETS:{fetch:()=>new Response('asset')}};
 const prior=globalThis.fetch;
 const call=async path=>{globalThis.fetch=async()=>new Response(csv,{status:200});try{const r=await api.default.fetch(new Request('https://study.example'+path),env);return {status:r.status,body:await r.text()}}finally{globalThis.fetch=prior}};
 const tf=await call('/tf.html?subject='+encodeURIComponent('社会')+'&count=5');
 assert.equal(tf.status,200);
 const all=JSON.parse(/const all=(\[.*?\]),count=/.exec(tf.body)[1]);
 const byStem=new Map(all.map(q=>[q.q,q]));
 const dogu=['SHR-JHS-TF-SOC-JOMON-S07','SHR-JHS-TF-SOC-JOMON-S08'];
 assert.deepEqual(dogu.map(id=>all.some(q=>q.id===id)),[true,true],'土偶の2本が公開データにある');
 const group=id=>dogu.includes(id)?'DOGU':id.replace(/(-P[0-9]+)[A-Z]$/,'$1');
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  let studyBody='';
  await page.route('**/*',route=>{const u=new URL(route.request().url());
   if(u.pathname==='/tf.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:tf.body});
   if(u.pathname==='/study.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:studyBody});
   return route.fulfill({status:404,body:''})});
  await page.goto('https://study.example/tf.html?subject=%E7%A4%BE%E4%BC%9A&count=5');
  let prev=null,doguBoth=0,target=null;
  for(let run=0;run<40;run++){
   const seen=[];
   for(let i=0;i<5;i++){
    const q=byStem.get(await page.locator('#stem').innerText());assert(q,'stem from feed');seen.push(q);
    // 1問目だけわざと間違える
    const v=i===0?(q.a==='〇'?'✖':'〇'):q.a;
    await page.locator('.answers button[data-v="'+v+'"]').click();await page.locator('#next').click();
   }
   const ids=seen.map(q=>q.id);
   if(dogu.every(id=>ids.includes(id)))doguBoth++;
   assert.equal(new Set(ids.map(group)).size,5,'same topic twice: '+ids.join(' '));
   const maru=seen.filter(q=>q.a==='〇').length;assert(maru>=2&&maru<=3,'〇 count '+maru+' in '+ids.join(' '));
   if(prev)assert.deepEqual(ids.filter(id=>prev.includes(id)),[],'repeated from the previous set');
   prev=ids;
   // 結果画面
   assert.equal(await page.locator('#score').innerText(),'全5問中4問正解');
   assert.equal(await page.locator('#missed').isVisible(),true);
   assert.deepEqual(await page.locator('#missed-list li').allInnerTexts(),['答え「'+seen[0].a+'」　'+seen[0].q]);
   const link=page.locator('#choice-link');
   assert.equal(await link.isVisible(),true);// 分類名（r）で5問に届かない単元は、正式単元の四択5問（s＝[単元ID,単元名]）へつなぐ（2027-01-02 公開分から）
   assert.equal(await link.innerText(),(seen[0].s?seen[0].s[1]:seen[0].r.at(-1))+'の四択5問 →','間違えた問題の単元へつなぐ');target=seen[0];
   if(run<39)await page.locator('#again').click();
  }
  assert.equal(doguBoth,0);
  // 四択5問へのボタンから、間違えた問題の単元の四択が5問で始まる
  const href=await page.locator('#choice-link').getAttribute('href');
  const u=new URL(href,'https://study.example');
  if(target.s)assert.equal(u.searchParams.get('unit_set'),target.s[0]);else assert.deepEqual(JSON.parse(u.searchParams.get('range')),target.r);
  studyBody=(await call(u.pathname+u.search)).body;
  await page.locator('#choice-link').click();await page.waitForURL(/study\.html/);
  await page.waitForFunction(()=>/\/ [0-9]+ 問/.test(document.querySelector('#progress')?.textContent||''));
  assert.match(await page.textContent('#progress'),/1 \/ 5 問/);
  const jomon=JSON.parse(/const questions=(\[.*?\]);/s.exec(studyBody)[1]);
  assert(jomon.length>=5&&jomon.every(q=>q.subject==='社会'),'study page carries social questions');
  assert.deepEqual(errors,[]);await context.close();
  console.log('PASS 〇✖ polish: 40 sets with no 土偶 pair, 〇 2–3 per set, no repeats from the last set, missed list, 間違えた単元の四択5問 link');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
