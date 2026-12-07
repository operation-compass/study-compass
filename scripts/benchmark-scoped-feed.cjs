'use strict';
// Read-only benchmark. Supply the already-downloaded approved CSV, never a private sheet.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
(async()=>{
 const path=process.argv[2];
 if(!path)throw Error('Usage: node scripts/benchmark-scoped-feed.cjs <approved-csv-file>');
 const csv=fs.readFileSync(path,'utf8');
 const src=fs.readFileSync('worker.js','utf8');
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {parsePublicCsv};').toString('base64'));
 const rows=api.parsePublicCsv(csv);
 assert(rows.length>0,'Approved data is empty');
 const subjects=new Map(),units=new Map();
 for(const q of rows){
  subjects.set(q.subject,(subjects.get(q.subject)||0)+1);
  const key=JSON.stringify([q.subject,q.grade,q.field_name,q.topic_name]);
  units.set(key,(units.get(key)||0)+1);
 }
 const chosen=[...units].filter(([,n])=>n>=30).sort((a,b)=>Math.abs(a[1]-30)-Math.abs(b[1]-30)||a[0].localeCompare(b[0],'ja'))[0];
 assert(chosen,'No source unit with 30 or more questions');
 const [subject,grade,major,minor]=JSON.parse(chosen[0]);
 const originalFetch=globalThis.fetch;
 const probe=async params=>{
  const start=performance.now();
  const res=await api.default.fetch(new Request('https://benchmark.invalid/study.html?'+new URLSearchParams(params)),{});
  assert.equal(res.status,200);
  const text=await res.text(),elapsed=performance.now()-start;
  const match=text.match(/const questions=(\[.*?\]);const socialOrder=/s);
  assert(match,'Embedded question data missing');
  return {questions:JSON.parse(match[1]),bytes:Buffer.byteLength(text),localMilliseconds:Math.round(elapsed*10)/10};
 };
 try{
  globalThis.fetch=async()=>new Response(csv);
  const base={subject,major,unit:minor,count:'all',mode:'normal'};
  const full=await probe(base);
  const bySubject=await probe({...base,scope_preview:'subject'});
  const configured=await probe({...base,from:'configure'});
  assert.deepEqual(configured.questions,bySubject.questions);
  assert.equal(configured.bytes,bySubject.bytes);
  const byUnit=await probe({...base,scope_preview:'unit',grade});
  assert.equal(full.questions.length,rows.length);
  assert.deepEqual(bySubject.questions,full.questions.filter(q=>q.subject===subject));
  assert.deepEqual(byUnit.questions,full.questions.filter(q=>q.subject===subject&&q.grade===grade&&q.field_name===major&&q.topic_name===minor));
  assert(byUnit.bytes<bySubject.bytes&&bySubject.bytes<full.bytes);
  const summary=x=>({questions:x.questions.length,htmlBytes:x.bytes,localMilliseconds:x.localMilliseconds});
  const configuredBySubject=[];
  for(const [name,n] of subjects){
    const page=await probe({subject:name,from:'configure',major:'all',unit:'all',count:'10',mode:'normal'});
    assert.deepEqual(page.questions,full.questions.filter(q=>q.subject===name));
    assert.equal(page.questions.length,n);
    configuredBySubject.push({subject:name,...summary(page),reductionPercent:Math.round((1-page.bytes/full.bytes)*1000)/10});
  }
  const catalogResponse=await api.default.fetch(new Request('https://benchmark.invalid/api/question-catalog.json?display=1'),{});
  const countsResponse=await api.default.fetch(new Request('https://benchmark.invalid/api/lesson-counts.json'),{});
  assert.equal(catalogResponse.status,200);assert.equal(countsResponse.status,200);
  const catalogText=await catalogResponse.text(),countsText=await countsResponse.text(),expected=new Map();
  for(const q of JSON.parse(catalogText).questions){
    if(q.subject!=='社会'||q.major!=='歴史'||typeof q.display_chapter!=='string'||!q.display_chapter.trim()||q.display_chapter.length>80||typeof q.display_section!=='string'||!q.display_section.trim()||q.display_section.length>80)continue;
    const key=JSON.stringify([q.major,q.display_chapter,q.display_section]);expected.set(key,(expected.get(key)||0)+1);
  }
  const compact=JSON.parse(countsText);
  assert.deepEqual(compact,{schema:1,counts:[...expected].map(([key,count])=>({path:JSON.parse(key),count}))});
  console.log('LESSON_COUNTS_BENCHMARK '+JSON.stringify({fullBytes:Buffer.byteLength(catalogText),compactBytes:Buffer.byteLength(countsText),units:expected.size,historyQuestions:[...expected.values()].reduce((a,b)=>a+b,0),reductionPercent:Math.round((1-Buffer.byteLength(countsText)/Buffer.byteLength(catalogText))*1000)/10}));
  console.log('CONFIGURED_SUBJECT_BENCHMARK '+JSON.stringify({full:summary(full),subjects:configuredBySubject}));
  console.log('SCOPED_FEED_BENCHMARK '+JSON.stringify({csvBytes:Buffer.byteLength(csv),csvUtf16Units:csv.length,subject,unit:{grade,major,minor},full:summary(full),subjectOnly:summary(bySubject),unitOnly:summary(byUnit),note:'Local Worker rendering, not production network latency; no question content logged.'}));
 }finally{globalThis.fetch=originalFetch}
})().catch(e=>{console.error('Scoped benchmark failed:',e.name, e.code||'');process.exitCode=1});
