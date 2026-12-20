'use strict';
// 解説はページの最後に分けて送る（2026-12-20 軽量化）。解説が届く前に答えても、
// 「解説を読み込み中…」を出し、届いたらその問題の解説に差しかわることを確かめる。
// Run: PLAYWRIGHT_CORE=/opt/node-tools/node_modules/playwright node tests/study-explanations-browser.test.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const src=fs.readFileSync('worker.js','utf8');
(async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {approvedOnlyHtml};').toString('base64'));
 const q=i=>({id:'ex-'+i,subject:'社会',grade:'中1',field_name:'歴史',topic_name:'縄文時代',q:'問題'+i,options:['正解'+i,'誤答A'+i,'誤答B'+i,'誤答C'+i],answer:'正解'+i,ex:'解説'+i+'です。'});
 const html=api.approvedOnlyHtml(Array.from({length:6},(_,i)=>q(i)));
 const tail=/<script>window\.__shirunoeraExplanations\((\[[\s\S]*?\])\)<\/script><\/body>/;
 const m=html.match(tail);assert.ok(m,'explanations are sent at the end of the page');
 assert.equal(html.indexOf(m[0])>html.lastIndexOf('const questions='),true);
 assert.equal(/const questions=[^;]*解説0です/.test(html),false,'explanations are not inside the first data block');
 const late=html.replace(tail,'</body>');
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
  for(const [name,body] of [['normal',html],['late',late]]){
   const page=await browser.newPage({viewport:{width:390,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body}));
   await page.goto('https://study.example/study.html?subject=社会&major=all&unit=all&count=5&mode=normal&from=configure');
   await page.waitForFunction(()=>/問題[0-9]/.test(document.getElementById('question')?.textContent||''));
   const n=Number((await page.textContent('#question')).match(/問題([0-9])/)[1]);
   await page.locator('#choices button').first().click();
   const panel=()=>page.textContent('#answer');
   if(name==='normal'){assert.match(await panel(),new RegExp('解説'+n+'です。'))}
   else{
    assert.match(await panel(),/解説を読み込み中…/);
    await page.evaluate(list=>window.__shirunoeraExplanations(list),JSON.parse(m[1]));
    assert.match(await panel(),new RegExp('解説'+n+'です。'));
    assert.doesNotMatch(await panel(),/読み込み中/);
   }
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS explanations '+name);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
