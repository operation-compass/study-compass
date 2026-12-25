// 解説一覧（教科の切りかえ・単元名で探す）、単元ページ（入って届くデータで表示）、結果画面の見直しを確かめる。
// Run: PLAYWRIGHT_CORE=... node tests/web-polish-browser.test.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'polish-')),O='https://study.example';
const guides=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8')).guides,units=guides.filter(g=>g.id.startsWith('SHR-JHS-U-'));
const nameOf=g=>g.name||g.path.at(-1);
(async()=>{
 execFileSync('node',['scripts/build-delivery.mjs',dir]);
 const api=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('worker.js','utf8')).toString('base64'));
 const T={html:'text/html; charset=utf-8',json:'application/json',csv:'text/csv; charset=utf-8',svg:'image/svg+xml',webp:'image/webp'};
 const env={ASSETS:{fetch:async r=>{const p=new URL(r.url).pathname,f=p.startsWith('/data/delivery/')?path.join(dir,path.basename(p)):path.join(process.cwd(),p);
  return fs.existsSync(f)&&fs.statSync(f).isFile()?new Response(fs.readFileSync(f),{headers:{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'}}):new Response('',{status:404})}}};
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];let full=0;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(u.origin!==O)return route.abort();if(u.pathname==='/assets/editorial/guides-v2.json')full++;
   const r=await api.default.fetch(new Request(q.url(),{headers:q.headers()}),env);return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())})});
  const fit=async t=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),t+' overflow '+width);
  const shown=()=>page.locator('.guide-subject:visible h2').allInnerTexts();
  // 一覧：はじめは国語だけ。教科を押すと切りかわり、戻るボタンでも戻る。
  await page.goto(O+'/study-guides.html');await page.waitForSelector('.card:visible');await fit('index');
  assert.deepEqual(await shown(),['国語']);
  await page.locator('.subject-tabs a',{hasText:'英語'}).click();await page.waitForFunction(()=>document.querySelector('#guide-subject-4:not([hidden])'));
  assert.deepEqual(await shown(),['英語']);assert.equal(await page.locator('.subject-tabs [aria-current]').innerText(),'英語（'+units.filter(g=>g.subject==='英語').length+'）');
  for(const b of await page.locator('.card:visible a').evaluateAll(a=>a.map(x=>x.getBoundingClientRect().height)))assert(b>=44,'row height');
  assert.equal(await page.locator('#guide-subject-4 .unit-marks span',{hasText:'記事'}).count(),guides.filter(g=>g.subject==='英語'&&g.article).length);
  await page.goBack();await page.waitForFunction(()=>document.querySelector('#guide-subject-0:not([hidden])'));assert.deepEqual(await shown(),['国語']);
  // 探す：全教科から。漢字でもひらがなでも同じ単元が見つかる。
  for(const word of ['不定詞','ふていし']){await page.fill('#guide-search',word);assert((await page.locator('.card:visible .unit-title').allInnerTexts()).includes('不定詞'),word)}
  await page.fill('#guide-search','そんな単元はない');assert.equal(await page.locator('.card:visible').count(),0);assert.match(await page.locator('.guide-search [role=status]').innerText(),/見つかりませんでした/);
  await page.fill('#guide-search','');assert.deepEqual(await shown(),['国語']);
  // 単元ページ：全単元のデータを読まずに表示でき、題名と前後の単元も正しい。
  const same=units.filter(g=>g.subject==='英語'),at=same.findIndex(g=>g.id==='SHR-JHS-U-ENG-021');full=0;
  await page.goto(O+'/study-guides.html?id='+same[at].id);await page.waitForSelector('#quick-practice a');await fit('unit');
  assert.equal(full,0,'one unit only');assert.equal(await page.locator('#heading').innerText(),nameOf(same[at]));assert.match(await page.title(),/^不定詞｜/);
  assert.deepEqual(await page.locator('.unit-nav a').allInnerTexts(),['← '+nameOf(same[at-1]),nameOf(same[at+1])+' →']);
  // 結果画面：間違い・スキップだけが並び、押すと正解と解説が出る。
  await page.goto(O+'/study.html?'+new URLSearchParams({subject:'理科',major:'all',unit:'all',count:'5',mode:'normal',from:'configure'}));
  const right=()=>page.evaluate(()=>selected[current].answer),answers=[];
  for(let i=0;i<5;i++){const a=await right();answers.push(a);
   if(i===4)await page.locator('#skip-question').click();
   else await page.locator('#choices button').evaluateAll((b,[a,ok])=>b.find(x=>(x.dataset.value===a)===ok).click(),[a,i<2]);
   await page.locator('#next').click()}
  const rows=page.locator('#result-review details');assert.equal(await rows.count(),3);
  assert.deepEqual(await page.locator('#result-review .kind').allInnerTexts(),['間違い','間違い','スキップ']);
  for(let i=0;i<3;i++){await rows.nth(i).locator('summary').click();const p=await rows.nth(i).locator('p').allInnerTexts();assert.equal(p[0],'正解：'+answers[i+2]);assert(p[1],'explanation')}
  await fit('result');
  // 復習で全問正解なら、見直しは出ない。
  await page.locator('#review-skipped').click();const a=await right();await page.locator('#choices button').evaluateAll((b,a)=>b.find(x=>x.dataset.value===a).click(),a);await page.locator('#next').click();
  assert(await page.locator('#result-review').isHidden());
  // ホーム：解いた記録があれば成績が出る。まだ解いていない生徒には、空の成績を並べない。
  await page.goto(O+'/high-school');await page.waitForSelector('#quick-start:not([hidden])');assert(await page.locator('#record-radar').isVisible());assert(await page.locator('#reset-learning').isVisible());assert(await page.locator('#history-empty').isHidden());
  await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForSelector('#quick-start:not([hidden])');
  assert(await page.locator('#history-empty').isVisible());for(const id of ['#record-radar','#reset-learning','#answered','#progress-compare'])assert(await page.locator(id).isHidden(),id);await fit('home');
  // 〇✖：ほかのページと同じヘッダー。押す所は大きいまま。
  await page.goto(O+'/tf.html?subject='+encodeURIComponent('英語')+'&count=5');assert(await page.locator('.brand img').isVisible());await fit('tf');
  await page.locator('.answers button').first().click();await fit('tf answered');assert((await page.locator('#next').boundingBox()).height>=44);
  // ページが見つからないとき。
  await page.goto(O+'/no-such-page');await fit('404');assert.equal(await page.locator('main a').count(),3);
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS web polish: index tabs/search, unit page data, result review, not found at '+width+'px');
 }}finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
