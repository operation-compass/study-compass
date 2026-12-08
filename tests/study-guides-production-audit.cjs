'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const origin='https://shirunoera.occompass-info.workers.dev';
const rows=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8')).guides;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({viewport:{width:390,height:850}});
 const page=await context.newPage();
 const issues=[];
 for(const g of rows.filter(x=>['MAT-001','MAT-002','MAT-003','SCI-001','SCI-003','SCI-009'].includes(x.id))){
  const params=new URLSearchParams({subject:g.subject,major:'all',unit:'all',mode:'normal',count:'5',from:'configure',range:JSON.stringify(g.path)});
  let pass=false;
  for(let attempt=1;attempt<=3;attempt++){
   try{
    const res=await page.goto(origin+'/study.html?'+params,{waitUntil:'domcontentloaded',timeout:35000});
    console.log('CONFIGURED_HTTP',g.id,attempt,res?.status());
    if([429,503].includes(res?.status())){await new Promise(r=>setTimeout(r,1500*attempt));continue}
    assert(res?.ok(),'unexpected HTTP');
    await page.locator('#quiz').waitFor({state:'visible',timeout:10000});
    assert((await page.locator('#question').innerText()).trim());
    assert.match(await page.locator('#progress').innerText(),/1\s*\/\s*5\s*問/);
    const unit=await page.locator('#video-unit').textContent();
    assert(unit.includes(g.subject)&&unit.includes(g.path.at(-1)),'scope mismatch '+unit);
    console.log('PASS CONFIGURED',g.id);
    pass=true;break;
   }catch(e){console.log('CONFIGURED_DIAGNOSTIC',g.id,attempt,String(e).slice(0,300));break}
  }
  if(!pass)issues.push(g.id);
 }
 assert.deepEqual(issues,[],'configured route failed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
