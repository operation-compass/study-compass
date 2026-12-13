'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const worker=fs.readFileSync('worker.js','utf8');
const start=worker.indexOf('  function selectQuizQuestions(');
const end=worker.indexOf('  const params=',start);
assert(start>=0&&end>start,'quiz selection function must be present');
const picker=worker.slice(start,end);
function run(pool,limit,stored,ensureBasic=false){
  const store=stored===undefined?null:stored;
  const context={pool,limit,ensureBasic,localStorage:{getItem:()=>store}};
  return vm.runInNewContext(picker+';selectQuizQuestions(pool,limit,ensureBasic)',context,{timeout:1000});
}
const pool=Array.from({length:30},(_,i)=>({id:'Q'+(i+1)}));
function saved(entries){return JSON.stringify({schema:1,answers:Object.fromEntries(entries.map(([id,correct])=>[id,{correct}]))})}
const first=run(pool,10,null);
assert.equal(first.length,10);assert.equal(new Set(first.map(q=>q.id)).size,10);
const mastered=saved(pool.slice(0,10).map(q=>[q.id,true]));
for(let i=0;i<8;i++){
  const result=run(pool,10,mastered);
  assert.equal(result.length,10);
  assert(result.every(q=>Number(q.id.slice(1))>10),'new questions should outrank previously mastered first ten');
}
const mixed=saved([...pool.slice(0,3).map(q=>[q.id,false]),...pool.slice(3,13).map(q=>[q.id,true])]);
const selected=run(pool,10,mixed);
assert.equal(selected.length,10);
assert(selected.some(q=>['Q1','Q2','Q3'].includes(q.id)),'earlier mistakes should receive review slots');
assert(selected.some(q=>Number(q.id.slice(1))>13),'unseen questions must not be starved');
assert.equal(new Set(selected.map(q=>q.id)).size,10);
assert.equal(run(pool,100,mixed).length,30);
assert.equal(run(pool,10,'not json').length,10);
assert.equal(run(pool,10,'{"schema":999,"answers":{}}').length,10);
assert(worker.includes('count==="all"?pool:selectQuizQuestions(pool,limit,'), 'full-range session must remain complete');
assert(worker.includes('approvedOnlyHtml(approved)'), 'approved-only source must be preserved');
assert(worker.includes('saveLearningAnswer(q,correct)'), 'learning-history saving must remain present');
console.log('PASS SHIRUNOERA unseen/missed question rotation, approved-only contract and fallback');

const rated=[{id:'low',priority:1},{id:'unknown',priority:null},{id:'high',priority:3},{id:'mid',priority:2}];
assert.equal(run(rated,1,null)[0].id,'high');
assert.equal(Array.from(run(rated,4,null),q=>q.id).join(','),'high,mid,low,unknown');


// Basic minimum is a normal Japanese five-question policy, not a global priority change.
const jp=(id,priority)=>({id,subject:'国語',priority});
const basic=jp('basic',1),highs=Array.from({length:12},(_,i)=>jp('high'+i,3));
const jpPool=[basic,...highs];
const snapshot=JSON.stringify(jpPool);
const check=(rows,n)=>{assert.equal(rows.length,n);assert.equal(new Set(rows.map(q=>q.id)).size,n);assert(rows.every(q=>jpPool.includes(q)));};
for(let i=0;i<20;i++){
  const rows=run(jpPool,5,null,true);check(rows,5);assert(rows.includes(basic));
  assert(!run(jpPool,5,null,false).includes(basic),'review-only policy unchanged');
}
const wrong=highs.slice(0,4),wrongIds=new Set(wrong.map(q=>q.id));
const history=saved(wrong.map(q=>[q.id,false]));
for(let i=0;i<20;i++){
  const rows=run(jpPool,5,history,true);check(rows,5);
  assert(rows.includes(basic));assert.equal(rows.filter(q=>wrongIds.has(q.id)).length,2,'retain two error slots');
}
const basicWrong=saved([['basic',false],...wrong.map(q=>[q.id,false])]);
const wrongWithBasic=new Set([...wrongIds,'basic']);
for(let i=0;i<20;i++){
  const rows=run(jpPool,5,basicWrong,true);check(rows,5);
  assert(rows.includes(basic));assert.equal(rows.filter(q=>wrongWithBasic.has(q.id)).length,2);
}
const masteredBasic=saved([['basic',true],...wrong.map(q=>[q.id,false])]);
for(let i=0;i<20;i++){
  const rows=run(jpPool,5,masteredBasic,true);check(rows,5);
  assert(rows.includes(basic));assert.equal(rows.filter(q=>wrongIds.has(q.id)).length,2);
  assert(rows.some(q=>!wrongIds.has(q.id)&&q!==basic));
}
const allMastered=saved(jpPool.map(q=>[q.id,true]));
assert(run(jpPool,5,allMastered,true).includes(basic));
assert(run(jpPool,5,'broken json',true).includes(basic));
assert(!run(jpPool,10,null,false).includes(basic),'ten-question review selection unchanged');
assert(!run(jpPool,4,null,true).includes(basic),'non-five selection unchanged');
assert(!run(highs,5,null,true).some(q=>q.priority===1),'no invented candidates');
assert.equal(run(highs.slice(0,3),5,null,true).length,3);
const math=jpPool.map(q=>({...q,subject:'数学'}));
assert(!run(math,5,null,true).some(q=>q.priority===1),'other subjects unchanged');
assert.equal(JSON.stringify(jpPool),snapshot,'selection never mutates question records');
console.log('PASS Japanese normal five-question basic minimum, history balance and exclusions');


// The fixed reading-set order is deterministic and preserves both 30-ID sets.
const fixedMap=JSON.parse(worker.match(/const JPN_READING_SETS = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
const fixedPriority=JSON.parse(worker.match(/const JPN_PUBLIC_PRIORITY = Object\.freeze\((\{[\s\S]*?\})\);/)[1]);
const balanceStart=worker.indexOf('  function balanceFiveQuestionBlocks(');
assert(balanceStart>=0&&balanceStart<start);
const balanceSource=worker.slice(balanceStart,start);
const balance=items=>vm.runInNewContext(balanceSource+';balanceFiveQuestionBlocks(items)',{items},{timeout:1000});
for(const [name,ids] of Object.entries(fixedMap)){
  const items=ids.map(id=>({id,priority:fixedPriority[id]}));
  const snapshot=JSON.stringify(items),ordered=balance(items);
  assert.equal(ordered.length,30,name);
  assert.deepEqual(Array.from(ordered,q=>q.id).sort(),ids.slice().sort(),name);
  assert.equal(new Set(ordered.map(q=>q.id)).size,30,name);
  for(let i=0;i<30;i+=5)assert(ordered.slice(i,i+5).some(q=>q.priority===1),name+' basic block '+i);
  assert.equal(JSON.stringify(balance(items)),JSON.stringify(ordered),'stable order');
  assert.equal(JSON.stringify(items),snapshot,'input untouched');
}
const insufficient=Array.from({length:30},(_,i)=>({id:'fixed-'+i,priority:i<2?1:3}));
const low=balance(insufficient);
assert.equal(new Set(low.map(q=>q.id)).size,30);
assert.equal(Array.from({length:6},(_,i)=>low.slice(i*5,i*5+5).some(q=>q.priority===1)).filter(Boolean).length,2);
assert.equal(balance([]).length,0);
console.log('PASS both fixed Japanese reading sets: 12 basic blocks, exact membership and stable order');


// Test every audited Japanese unit's actual question/basic counts without re-reading Sheets.
// These fixtures deliberately exercise both sufficient and insufficient candidate pools.
const unitProfiles=[[60,18],[35,12],[30,11],[40,12],[35,3],[35,2],[35,11],[40,16],[40,7],[40,10],[30,2],[35,1],[50,14],[45,8],[40,18],[35,17],[40,9],[35,16],[30,9],[30,1],[35,9],[50,17],[30,13],[30,10],[35,6],[30,1],[35,6],[30,1],[30,14],[30,1],[40,3],[35,13],[30,5],[40,6],[30,1],[30,1]];
assert.equal(unitProfiles.length,36);
assert.equal(unitProfiles.reduce((n,p)=>n+p[0],0),1300);
assert.equal(unitProfiles.reduce((n,p)=>n+p[1],0),304);
let sessions=0,full=0,partial=0;
for(const [n,b] of unitProfiles){
  const rows=Array.from({length:n},(_,i)=>jp('unit-'+i,i<b?1:i%3===0?2:3));
  for(const limit of [10,20]){
    const wanted=Math.min(limit/5,b);
    const histories=[null,saved(rows.map(q=>[q.id,true])),saved(rows.map(q=>[q.id,false])),saved(rows.filter(q=>q.priority===1).map(q=>[q.id,true])),saved(rows.filter((q,i)=>i%3!==1).map((q,i)=>[q.id,i%2===0]))];
    for(const history of histories)for(let i=0;i<5;i++){
      const picked=run(rows,limit,history,true);
      assert.equal(picked.length,limit);
      assert.equal(new Set(picked.map(q=>q.id)).size,limit);
      assert(picked.every(q=>rows.includes(q)));
      const ordered=balance(picked);
      let covered=0;
      for(let at=0;at<limit;at+=5){const block=ordered.slice(at,at+5);assert.equal(block.length,5);if(block.some(q=>q.priority===1))covered++}
      assert.equal(covered,wanted);
      sessions++;if(covered===limit/5)full++;else partial++;
    }
  }
}
assert.equal(sessions,1800);
assert.equal(full,1350);
assert.equal(partial,450);
for(const limit of [10,20]){
  const rows=Array.from({length:30},(_,i)=>jp('history-'+i,i<4?1:3));
  const history=saved(rows.filter((q,i)=>i<12).map(q=>[q.id,false]));
  for(let i=0;i<20;i++){
    const picked=run(rows,limit,history,true);
    assert.equal(picked.filter(q=>Number(q.id.slice(8))<12).length,Math.ceil(limit/3),'preserve error slots when same-group basics exist');
    assert.equal(balance(picked).filter(q=>q.priority===1).length,limit/5);
  }
}
assert(!run(jpPool,10,null,false).some(q=>q.priority===1));
assert(!run(jpPool.map(q=>({...q,subject:'英語'})),10,null,true).some(q=>q.priority===1));
assert.equal(run(highs,10,null,true).length,10);
console.log('PASS Japanese ten/twenty basic-block policy',sessions,'sessions',full,'full',partial,'candidate-limited');

 
// Fiction-only three-star migration: real pre-existing 30-question priority distribution plus the five reviewed IDs.
const fictionOld=[["SC-JPN-REA-000066",3],["SC-JPN-REA-000064",1],["SC-JPN-REA-000065",2],["SC-JPN-REA-000074",3],...Array.from({length:26},(_,i)=>["SC-JPN-NOVB-20261205-"+String(i+1).padStart(3,"0"),[7,13,15,21,24,25,26].includes(i+1)?3:2])];
const fictionNew=Array.from({length:5},(_,i)=>["SHR-HS-JPN-20261214-NOV-00"+(i+1),[3,2,2,3,2][i]]);
const fictionPool=[...fictionOld,...fictionNew].map(([id,priority])=>{assert.equal(fixedPriority[id],priority,id);return {id,priority,subject:"国語",field_name:"読解",topic_name:"小説・物語"};});
assert.equal(fictionPool.length,35);assert.equal(fictionPool.filter(q=>q.priority===3).length,11);
const balance3=items=>vm.runInNewContext(balanceSource+";balanceFiveQuestionBlocks(items,3)",{items},{timeout:1000});
const assertFictionBlocks=(rows,n)=>{assert.equal(rows.length,n);assert.equal(new Set(rows.map(q=>q.id)).size,n);assert(rows.every(q=>fictionPool.includes(q)));for(let i=0;i<n;i+=5)assert(rows.slice(i,i+5).some(q=>q.priority===3),"missing three-star block "+i);};
const fictionHistory=[null,saved(fictionPool.map(q=>[q.id,true])),saved(fictionPool.map(q=>[q.id,false])),saved(fictionPool.filter(q=>q.priority===3).map(q=>[q.id,true])),saved(fictionPool.filter(q=>q.priority!==3).map(q=>[q.id,false]))];
const fictionBefore=JSON.stringify(fictionPool);
for(const n of [5,10,20])for(const history of fictionHistory)for(let i=0;i<12;i++)assertFictionBlocks(balance3(run(fictionPool,n,history,3)),n);
assertFictionBlocks(balance3(fictionPool),35);
assert.equal(JSON.stringify(fictionPool),fictionBefore);
const policy=worker.match(/const jpnNovelPolicy=([^;]+);/)[1];
const checkPolicy=(pool,opts={})=>vm.runInNewContext(policy,{pool,requested:"国語",mode:"normal",params:new URLSearchParams(),count:"10",limit:10,...opts},{timeout:1000});
assert(checkPolicy(fictionPool));assert(checkPolicy(fictionPool,{count:"all",limit:35}));
assert(!checkPolicy(fictionPool,{mode:"review"}));
assert(!checkPolicy(fictionPool,{params:new URLSearchParams("practice_set=JPN-READ-SET-1")}));
assert(!checkPolicy(fictionPool,{params:new URLSearchParams("scope_preview=1")}));
assert(!checkPolicy([...fictionPool,{...fictionPool[0],topic_name:"説明文・論説文"}]));
assert(!checkPolicy(fictionPool.map(q=>({...q,subject:"数学"}))));
assert(!checkPolicy([]));assert(!checkPolicy(fictionPool,{limit:3}));
console.log("PASS Japanese fiction three-star policy: 35-ID fixture, 180 sampled sessions, full blocks and legacy scope exclusions");

 
// Migrated idiom scope: 35 existing records and five reviewed additions, with exact per-ID metadata.
const idiomIds=[...Array.from({length:20},(_,i)=>"SC-JPN-IDI-"+String(i+1).padStart(6,"0")),...["076","077","085","089"].map(x=>"SC-JPN-GAP46-000"+x),"SC-JPN-LAG-000011","SC-JPN-LAG-000013",...["003","011","012","015","017","019","020"].map(x=>"SC-JPN-GAP27-000"+x),"SC-JPN-GAP48-000071","SC-JPN-GAP48-000082",...["078","081","083","088","090"].map(x=>"SC-JPN-GAP48-000"+x)];
const idiomExpected=[2,1,1,1,1,1,2,1,3,2,2,1,1,2,1,2,3,1,2,2,1,1,1,1,2,1,2,1,3,3,3,2,1,2,3,3,2,2,2,3];
const idiomPool=idiomIds.map((id,i)=>{assert.equal(fixedPriority[id],idiomExpected[i],id);return {id,priority:fixedPriority[id],subject:"国語",field_name:"語彙",topic_name:"慣用句"};});
assert.equal(idiomPool.length,40);assert.equal(new Set(idiomIds).size,40);assert.equal(idiomPool.filter(q=>q.priority===3).length,8);
const assertIdiomBlocks=(rows,n)=>{assert.equal(rows.length,n);assert.equal(new Set(rows.map(q=>q.id)).size,n);assert(rows.every(q=>idiomPool.includes(q)));for(let i=0;i<n;i+=5)assert(rows.slice(i,i+5).some(q=>q.priority===3),"idiom missing three-star block "+i);};
const idiomHistories=[null,saved(idiomPool.map(q=>[q.id,true])),saved(idiomPool.map(q=>[q.id,false])),saved(idiomPool.filter(q=>q.priority===3).map(q=>[q.id,true])),saved(idiomPool.filter(q=>q.priority!==3).map(q=>[q.id,false]))];
const idiomBefore=JSON.stringify(idiomPool);
for(const n of [5,10,20])for(const h of idiomHistories)for(let i=0;i<12;i++)assertIdiomBlocks(balance3(run(idiomPool,n,h,3)),n);
assertIdiomBlocks(balance3(idiomPool),40);
assert.equal(JSON.stringify(idiomPool),idiomBefore);
const idiomPolicy=worker.match(/const jpnIdiomPolicy=([^;]+);/)[1];
const checkIdiomPolicy=(pool,opts={})=>vm.runInNewContext(idiomPolicy,{pool,requested:"国語",mode:"normal",params:new URLSearchParams(),count:"10",limit:10,...opts},{timeout:1000});
assert(checkIdiomPolicy(idiomPool));assert(checkIdiomPolicy(idiomPool,{count:"all",limit:40}));
assert(checkIdiomPolicy(idiomPool.map(q=>({...q,field_name:"慣用句",topic_name:"意味・用法",display_major:"語彙",display_minor:"慣用句"}))));
assert(!checkIdiomPolicy(idiomPool,{mode:"review"}));assert(!checkIdiomPolicy(idiomPool,{params:new URLSearchParams("practice_set=JPN-READ-SET-1")}));
assert(!checkIdiomPolicy(idiomPool,{params:new URLSearchParams("scope_preview=1")}));
assert(!checkIdiomPolicy([...idiomPool,fictionPool[0]]));assert(!checkIdiomPolicy(idiomPool.map(q=>({...q,subject:"数学"}))));assert(!checkIdiomPolicy([]));
console.log("PASS Japanese idiom three-star policy: exact 40-ID fixture, 180 sampled sessions, 8 full blocks and legacy exclusions");

 
// Expository reading: existing 35 approved IDs, no priority or membership edits.
const expIds=["SC-JPN-REA-000060","SC-JPN-REA-000061","SC-JPN-REA-000063","SC-JPN-REA-000071","SC-JPN-REA-000073","SC-JPN-GAP4-STD-000003","SC-JPN-REA-000067","SC-JPN-GAP29-000004","SC-JPN-REA-000062","SC-JPN-REA-000068",...Array.from({length:11},(_,i)=>"SC-JPN-GAP47-"+String(28+i).padStart(6,"0")),"SC-JPN-REA-000072","SC-JPN-REA-000077","SC-JPN-REA-000008","SC-JPN-REA-000009","SC-JPN-REA-000010","SC-JPN-REA-000075",...Array.from({length:4},(_,i)=>"SC-JPN-GAP-STD-"+String(17+i).padStart(6,"0")),"SC-JPN-GAP25-000005","SC-JPN-END-20261206-005","SC-JPN-END-20261206-006","SC-JPN-END-20261206-007"];
const expExpected=[1,2,1,3,1,1,3,3,1,3,2,2,2,3,2,3,3,3,2,3,3,1,3,3,3,3,3,2,2,3,2,3,2,3,3];
const expPool=expIds.map((id,i)=>{assert.equal(fixedPriority[id],expExpected[i],id);return {id,priority:fixedPriority[id],subject:"国語",field_name:"読解",topic_name:"説明文・論説文"};});
assert.equal(expPool.length,35);assert.equal(new Set(expIds).size,35);assert.deepEqual([1,2,3].map(n=>expPool.filter(q=>q.priority===n).length),[6,10,19]);
const assertExpBlocks=(rows,n)=>{assert.equal(rows.length,n);assert.equal(new Set(rows.map(q=>q.id)).size,n);assert(rows.every(q=>expPool.includes(q)));for(let i=0;i<n;i+=5)assert(rows.slice(i,i+5).some(q=>q.priority===3),"expository missing three-star block "+i);};
const expHistories=[null,saved(expPool.map(q=>[q.id,true])),saved(expPool.map(q=>[q.id,false])),saved(expPool.filter(q=>q.priority===3).map(q=>[q.id,true])),saved(expPool.filter(q=>q.priority!==3).map(q=>[q.id,false]))];
const expBefore=JSON.stringify(expPool);
for(const n of [5,10,20])for(const h of expHistories)for(let i=0;i<12;i++)assertExpBlocks(balance3(run(expPool,n,h,3)),n);
assertExpBlocks(balance3(expPool),35);assert.equal(JSON.stringify(expPool),expBefore);
const expPolicy=worker.match(/const jpnExpositoryPolicy=([^;]+);/)[1];
const checkExpPolicy=(pool,opts={})=>vm.runInNewContext(expPolicy,{pool,requested:"国語",mode:"normal",params:new URLSearchParams(),count:"10",limit:10,...opts},{timeout:1000});
assert(checkExpPolicy(expPool));assert(checkExpPolicy(expPool,{count:"all",limit:35}));
assert(checkExpPolicy(expPool.map(q=>({...q,topic_name:"主張と根拠",display_major:"読解",display_minor:"説明文・論説文"}))));
assert(!checkExpPolicy(expPool,{mode:"review"}));assert(!checkExpPolicy(expPool,{params:new URLSearchParams("practice_set=JPN-READ-SET-1")}));
assert(!checkExpPolicy(expPool,{params:new URLSearchParams("scope_preview=1")}));
assert(!checkExpPolicy([...expPool,fictionPool[0]]));assert(!checkExpPolicy(expPool.map(q=>({...q,subject:"数学"}))));assert(!checkExpPolicy([]));
console.log("PASS Japanese expository three-star policy: exact 35-ID fixture, 180 sampled sessions, 7 full blocks and legacy exclusions");
