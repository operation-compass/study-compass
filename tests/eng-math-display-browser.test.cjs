'use strict';
// 英語・数学の表示用の分類（2026-12-20）。本番と同じ公開CSVで、まとめた単元の件数と、
// 新しい範囲・古い範囲（元の分類名）の両方で演習が始まることを確かめる。
// Run: PLAYWRIGHT_CORE=/opt/node-tools/node_modules/playwright node tests/eng-math-display-browser.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const home=fs.readFileSync('home-v2.html','utf8');
const csv=fs.readFileSync('data/published/questions.csv','utf8');
const src=fs.readFileSync('worker.js','utf8');
(async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 const env={ASSETS:{fetch:()=>new Response('asset')}};
 const prior=globalThis.fetch;
 const call=async path=>{globalThis.fetch=async()=>new Response(csv,{status:200});try{const r=await api.default.fetch(new Request('https://study.example'+path),env);return {status:r.status,type:r.headers.get('content-type'),body:await r.text()}}finally{globalThis.fetch=prior}};
 const cat=JSON.parse((await call('/api/question-catalog.json?display=2')).body);
 const shown=q=>[q.display_major||q.major,q.display_minor||q.minor].join(' / ');
 const count=(s,label)=>cat.questions.filter(q=>q.subject===s&&shown(q)===label).length;
 // 問題が増えても落ちないよう、件数は目録から数える。34問（2026-12-23）より減ったら気づけるようにする。
 const indirect=count('英語','文法 / 間接疑問');assert.ok(indirect>=34,'文法・会話／間接疑問文 と、振り分けた問題が 文法／間接疑問 に入る');
 assert.equal(count('英語','文法・会話 / 間接疑問文'),0);
 const units=new Map();for(const q of cat.questions.filter(q=>q.subject==='英語'))units.set(shown(q),(units.get(shown(q))||0)+1);
 // 英作文系（英作文・条件英作文・書くこと）は技能別の絞り込みを残すため保留（オウル確認 2026-12-20）。
 const writing=/^(英作文|条件英作文|書くこと) \//;
 assert.deepEqual([...units].filter(([k,n])=>n<5&&!writing.test(k)),[],'no non-writing English unit under 5 questions');
 // オウルの設問照合による個別の表示先
 const byId=id=>{const q=cat.questions.find(q=>q.id===id);return [q.display_major||q.major,q.display_minor||q.minor].join(' / ')};
 assert.equal(byId('SC-MAT-DAT-000208'),'データの活用 / 平均値');
 assert.equal(byId('SC-MAT-DAT-000209'),'データの活用 / 中央値');
 assert.equal(byId('SC-MAT-GAP24-000034'),'データの活用 / 箱ひげ図');// 2026-12-24 オウル確認で MAT-017 へ振り分け
 assert.equal(byId('SC-ENG-PRI77-000003'),'長文読解 / 時刻・資料読み取り');
 assert.equal(byId('SC-ENG-PRI68-000004'),'会話表現 / 提案・応答');
 assert.deepEqual([...new Set(cat.questions.filter(q=>q.subject==='英語').map(q=>q.display_major||q.major))].sort(),['会話表現','文法','英作文','条件英作文','英単語','英熟語','語彙・音声','長文読解'].sort());
 assert.deepEqual([...new Set(cat.questions.filter(q=>q.subject==='数学'&&/データ|資料/.test(q.display_major||q.major)).map(q=>q.display_major||q.major))],['データの活用']);
 // raw identity is unchanged
 const one=cat.questions.find(q=>q.id==='SC-ENG-PRI57-000001');
 assert.deepEqual([one.major,one.minor,one.display_major,one.display_minor],['文法・会話','間接疑問文','文法','間接疑問']);
 const qs=range=>{const p=new URLSearchParams({subject:'英語',major:'all',unit:'all',count:'all',mode:'normal',from:'configure'});p.append('range',JSON.stringify(range));return '/study.html?'+p};
 const study=async range=>({url:'https://study.example'+qs(range),body:(await call(qs(range))).body});
 const pages={new:await study(['文法','間接疑問']),old:await study(['文法・会話','間接疑問文']),major:await study(['長文読解'])};
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1280]){
   const context=await browser.newContext({viewport:{width,height:800}});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   let body={};
   await page.route('**/*',route=>{const u=new URL(route.request().url());
    if(u.pathname==='/study.html')return route.fulfill({contentType:'text/html; charset=utf-8',body:body.body});
    if(u.pathname==='/high-school')return route.fulfill({contentType:'text/html; charset=utf-8',body:home});
    if(u.pathname==='/api/question-catalog.json')return route.fulfill({contentType:'application/json',body:JSON.stringify(cat)});
    return route.fulfill({status:404,body:''})});
   const total=async()=>{await page.waitForFunction(()=>/\/ [0-9]+ 問/.test(document.querySelector('#progress')?.textContent||''));return Number(/\/ ([0-9]+) 問/.exec(await page.textContent('#progress'))[1])};
   body=pages.new;await page.goto(body.url);assert.equal(await total(),indirect,'new range');
   body=pages.old;await page.goto(body.url);assert.equal(await total(),1,'old raw range still works');
   const reading=cat.questions.filter(q=>q.subject==='英語'&&(q.display_major||q.major)==='長文読解').length;
   body=pages.major;await page.goto(body.url);assert.equal(await total(),reading,'whole 長文読解 includes 読むこと and 読解');
   await page.goto('https://study.example/high-school?subject=英語');
   await page.waitForFunction(()=>document.querySelector('#catalog-status')?.dataset.state==='ready');
   const text=await page.evaluate(()=>document.querySelector('#range-tree').textContent);
   assert.ok(text.includes('間接疑問')&&text.includes('長文読解'),'English range tree is rendered');
   for(const gone of ['文法・会話','読むこと','要旨把握'])assert.equal(text.includes(gone),false,gone+' should not be listed at '+width);
   // 1〜2問の単元は英作文系の下に畳まれ、開けば今までどおり選べる
   const few=await page.evaluate(()=>[...document.querySelectorAll('#range-tree details.range-few')].map(d=>({label:d.querySelector('summary').textContent,n:d.querySelectorAll('.range-node').length})));
   assert.ok(few.length>=1&&few.every(f=>/^1〜2問の単元（[0-9]+）$/.test(f.label)&&f.n>=3),JSON.stringify(few));
   await page.goto('https://study.example/high-school?subject=数学');
   await page.waitForFunction(()=>document.querySelector('#catalog-status')?.dataset.state==='ready');
   const mathText=await page.evaluate(()=>document.querySelector('#range-tree').textContent);
   assert.ok(mathText.includes('データの活用（総合）'),'math unit with the same name as its field is renamed');
   assert.deepEqual(errors,[]);
   await context.close();
   console.log('PASS English/math display units at '+width+'px ('+indirect+' 間接疑問, old range 1, 長文読解 '+reading+')');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
