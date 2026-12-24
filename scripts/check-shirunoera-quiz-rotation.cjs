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

// Argument-reading: exact 35 current feed IDs plus 5 reviewed candidates; absent metadata does not publish rows.
const argumentFixture=[["SC-JPN-REA-000060",1],["SC-JPN-REA-000061",2],["SC-JPN-REA-000063",1],["SC-JPN-REA-000071",3],["SC-JPN-REA-000073",1],["SC-JPN-GAP4-STD-000003",1],["SC-JPN-REA-000067",3],["SC-JPN-GAP29-000004",3],["SC-JPN-REA-000062",1],["SC-JPN-REA-000068",3],["SC-JPN-GAP47-000028",2],["SC-JPN-GAP47-000029",2],["SC-JPN-GAP47-000030",2],["SC-JPN-GAP47-000031",3],["SC-JPN-GAP47-000032",2],["SC-JPN-GAP47-000033",3],["SC-JPN-GAP47-000034",3],["SC-JPN-GAP47-000035",3],["SC-JPN-GAP47-000036",2],["SC-JPN-GAP47-000037",3],["SC-JPN-GAP47-000038",3],["SC-JPN-REA-000072",1],["SC-JPN-REA-000077",3],["SC-JPN-REA-000008",3],["SC-JPN-REA-000009",3],["SC-JPN-REA-000010",3],["SC-JPN-REA-000075",3],["SC-JPN-GAP-STD-000017",2],["SC-JPN-GAP-STD-000018",2],["SC-JPN-GAP-STD-000019",3],["SC-JPN-GAP-STD-000020",2],["SC-JPN-GAP25-000005",3],["SC-JPN-END-20261206-005",2],["SC-JPN-END-20261206-006",3],["SC-JPN-END-20261206-007",3],["SHR-HS-JPN-20261214-ARG-001",3],["SHR-HS-JPN-20261214-ARG-002",3],["SHR-HS-JPN-20261214-ARG-003",3],["SHR-HS-JPN-20261214-ARG-004",2],["SHR-HS-JPN-20261214-ARG-005",2]];
const argumentPool=argumentFixture.map(([id,priority])=>{assert.equal(fixedPriority[id],priority,id);return {id,priority,subject:"国語",field_name:"読解",topic_name:"説明文・論説文"};});
assert.equal(argumentPool.length,40);assert.equal(new Set(argumentPool.map(q=>q.id)).size,40);assert.equal(argumentPool.filter(q=>q.priority===3).length,22);
const assertArgumentBlocks=(rows,n)=>{assert.equal(rows.length,n);assert.equal(new Set(rows.map(q=>q.id)).size,n);assert(rows.every(q=>argumentPool.includes(q)));for(let i=0;i<n;i+=5)assert(rows.slice(i,i+5).some(q=>q.priority===3),"argument missing three-star block "+i);};
const argumentHistories=[null,saved(argumentPool.map(q=>[q.id,true])),saved(argumentPool.map(q=>[q.id,false])),saved(argumentPool.filter(q=>q.priority===3).map(q=>[q.id,true])),saved(argumentPool.filter(q=>q.priority!==3).map(q=>[q.id,false]))];
const argumentBefore=JSON.stringify(argumentPool);
for(const n of [5,10,20])for(const h of argumentHistories)for(let i=0;i<12;i++)assertArgumentBlocks(balance3(run(argumentPool,n,h,3)),n);
assertArgumentBlocks(balance3(argumentPool),40);assert.equal(JSON.stringify(argumentPool),argumentBefore);
const argumentPolicy=worker.match(/const jpnArgumentPolicy=([^;]+);/)[1];
const checkArgumentPolicy=(pool,opts={})=>vm.runInNewContext(argumentPolicy,{pool,requested:"国語",mode:"normal",params:new URLSearchParams(),count:"10",limit:10,...opts},{timeout:1000});
assert(checkArgumentPolicy(argumentPool));assert(checkArgumentPolicy(argumentPool,{count:"all",limit:40}));
assert(checkArgumentPolicy(argumentPool.map(q=>({...q,topic_name:"論理構成",display_major:"読解",display_minor:"説明文・論説文"}))));
assert(!checkArgumentPolicy(argumentPool,{mode:"review"}));assert(!checkArgumentPolicy(argumentPool,{params:new URLSearchParams("practice_set=JPN-READ-SET-1")}));assert(!checkArgumentPolicy(argumentPool,{params:new URLSearchParams("scope_preview=1")}));assert(!checkArgumentPolicy([...argumentPool,fictionPool[0]]));assert(!checkArgumentPolicy(argumentPool.map(q=>({...q,subject:"数学"}))));assert(!checkArgumentPolicy([]));
console.log("PASS Japanese argument-reading three-star policy: exact 40-ID fixture, 180 sampled sessions, 8 full blocks and legacy exclusions");

// Data reading: existing 30 approved IDs plus five reviewed candidates; exact priorities.
const dataFixture=[["SC-JPN-LAG-000009",3],["SC-JPN-LAG-000010",2],["SC-JPN-LAG-000028",2],["SC-JPN-GAP4-STD-000001",3],["SC-JPN-GAP4-STD-000002",3],["SC-JPN-DAT-20261205-001",1],["SC-JPN-DAT-20261205-002",2],["SC-JPN-DAT-20261205-003",2],["SC-JPN-DAT-20261205-004",2],["SC-JPN-DAT-20261205-005",2],["SC-JPN-DAT-20261205-006",2],["SC-JPN-DAT-20261205-007",2],["SC-JPN-DAT-20261205-008",2],["SC-JPN-DAT-20261205-009",2],["SC-JPN-DAT-20261205-010",2],["SC-JPN-DAT-20261205-011",2],["SC-JPN-DAT-20261205-012",2],["SC-JPN-DAT-20261205-013",2],["SC-JPN-DAT-20261205-014",2],["SC-JPN-DAT-20261205-015",2],["SC-JPN-DAT-20261205-016",3],["SC-JPN-DAT-20261205-017",3],["SC-JPN-DAT-20261205-018",3],["SC-JPN-DAT-20261205-019",3],["SC-JPN-DAT-20261205-020",3],["SC-JPN-DAT-20261205-021",3],["SC-JPN-DAT-20261205-022",3],["SC-JPN-DAT-20261205-023",3],["SC-JPN-DAT-20261205-024",3],["SC-JPN-DAT-20261205-025",3],["SHR-HS-JPN-20261214-DAT-001",3],["SHR-HS-JPN-20261214-DAT-002",3],["SHR-HS-JPN-20261214-DAT-003",3],["SHR-HS-JPN-20261214-DAT-004",2],["SHR-HS-JPN-20261214-DAT-005",2]];
const dataPool=dataFixture.map(([id,priority])=>{assert.equal(fixedPriority[id],priority,id);return {id,priority,subject:"国語",field_name:"読解",topic_name:"資料読解"};});
assert.equal(dataPool.length,35);assert.equal(new Set(dataPool.map(q=>q.id)).size,35);assert.equal(dataPool.filter(q=>q.priority===3).length,16);
const assertDataBlocks=(rows,n)=>{assert.equal(rows.length,n);assert.equal(new Set(rows.map(q=>q.id)).size,n);assert(rows.every(q=>dataPool.includes(q)));for(let i=0;i<n;i+=5)assert(rows.slice(i,i+5).some(q=>q.priority===3),"data missing three-star block "+i);};
const dataHistories=[null,saved(dataPool.map(q=>[q.id,true])),saved(dataPool.map(q=>[q.id,false])),saved(dataPool.filter(q=>q.priority===3).map(q=>[q.id,true])),saved(dataPool.filter(q=>q.priority!==3).map(q=>[q.id,false]))];
const dataBefore=JSON.stringify(dataPool);
for(const n of [5,10,20])for(const h of dataHistories)for(let i=0;i<12;i++)assertDataBlocks(balance3(run(dataPool,n,h,3)),n);
assertDataBlocks(balance3(dataPool),35);assert.equal(JSON.stringify(dataPool),dataBefore);
const dataPolicy=worker.match(/const jpnDataPolicy=([^;]+);/)[1];
const checkDataPolicy=(pool,opts={})=>vm.runInNewContext(dataPolicy,{pool,requested:"国語",mode:"normal",params:new URLSearchParams(),count:"10",limit:10,...opts},{timeout:1000});
assert(checkDataPolicy(dataPool));assert(checkDataPolicy(dataPool,{count:"all",limit:35}));assert(checkDataPolicy(dataPool.map(q=>({...q,topic_name:"説明文・論説文",display_major:"読解",display_minor:"資料読解"}))));
assert(!checkDataPolicy(dataPool,{mode:"review"}));assert(!checkDataPolicy(dataPool,{params:new URLSearchParams("practice_set=JPN-READ-SET-1")}));assert(!checkDataPolicy(dataPool,{params:new URLSearchParams("scope_preview=1")}));assert(!checkDataPolicy([...dataPool,argumentPool[0]]));assert(!checkDataPolicy(dataPool.map(q=>({...q,subject:"数学"}))));assert(!checkDataPolicy([]));assert(!checkDataPolicy(dataPool,{limit:3}));
console.log("PASS Japanese data-reading three-star policy: exact 35-ID fixture, 180 sampled sessions, 7 full blocks and legacy exclusions");

// Poetry: exact existing 30 approved IDs plus five reviewed candidates.
const poetryFixture=[["SC-JPN-REA-000070",3],["SC-JPN-REA-000076",1],["SC-JPN-REA-000069",2],["SC-JPN-GAP25-000003",1],["SC-JPN-POEB-20261205-001",1],["SC-JPN-POEB-20261205-002",1],["SC-JPN-POEB-20261205-003",1],["SC-JPN-POEB-20261205-004",1],["SC-JPN-POEB-20261205-005",1],["SC-JPN-POEB-20261205-006",2],["SC-JPN-POEB-20261205-007",1],["SC-JPN-POEB-20261205-008",1],["SC-JPN-POEB-20261205-009",1],["SC-JPN-POEB-20261205-010",2],["SC-JPN-POEB-20261205-011",2],["SC-JPN-POEB-20261205-012",3],["SC-JPN-POEB-20261205-013",2],["SC-JPN-POEB-20261205-014",1],["SC-JPN-POEB-20261205-015",2],["SC-JPN-POEB-20261205-016",1],["SC-JPN-POEB-20261205-017",2],["SC-JPN-POEB-20261205-018",1],["SC-JPN-POEB-20261205-019",2],["SC-JPN-POEB-20261205-020",2],["SC-JPN-POEB-20261205-021",3],["SC-JPN-POEB-20261205-022",2],["SC-JPN-POEB-20261205-023",3],["SC-JPN-POEB-20261205-024",2],["SC-JPN-POEB-20261205-025",3],["SC-JPN-POEB-20261205-026",3],["SHR-HS-JPN-20261214-POE-001",3],["SHR-HS-JPN-20261214-POE-002",3],["SHR-HS-JPN-20261214-POE-003",3],["SHR-HS-JPN-20261214-POE-004",2],["SHR-HS-JPN-20261214-POE-005",3]];
const poetryPool=poetryFixture.map(([id,priority])=>{assert.equal(fixedPriority[id],priority,id);return {id,priority,subject:"国語",field_name:"読解",topic_name:"詩・短歌・俳句"};});
assert.equal(poetryPool.length,35);assert.equal(new Set(poetryPool.map(q=>q.id)).size,35);assert.equal(poetryPool.filter(q=>q.priority===3).length,10);
const assertPoetryBlocks=(rows,n)=>{assert.equal(rows.length,n);assert.equal(new Set(rows.map(q=>q.id)).size,n);assert(rows.every(q=>poetryPool.includes(q)));for(let i=0;i<n;i+=5)assert(rows.slice(i,i+5).some(q=>q.priority===3),"poetry missing three-star block "+i);};
const poetryHistories=[null,saved(poetryPool.map(q=>[q.id,true])),saved(poetryPool.map(q=>[q.id,false])),saved(poetryPool.filter(q=>q.priority===3).map(q=>[q.id,true])),saved(poetryPool.filter(q=>q.priority!==3).map(q=>[q.id,false]))];
const poetryBefore=JSON.stringify(poetryPool);
for(const n of [5,10,20])for(const h of poetryHistories)for(let i=0;i<12;i++)assertPoetryBlocks(balance3(run(poetryPool,n,h,3)),n);
assertPoetryBlocks(balance3(poetryPool),35);assert.equal(JSON.stringify(poetryPool),poetryBefore);
const poetryPolicy=worker.match(/const jpnPoetryPolicy=([^;]+);/)[1];
const checkPoetryPolicy=(pool,opts={})=>vm.runInNewContext(poetryPolicy,{pool,requested:"国語",mode:"normal",params:new URLSearchParams(),count:"10",limit:10,...opts},{timeout:1000});
assert(checkPoetryPolicy(poetryPool));assert(checkPoetryPolicy(poetryPool,{count:"all",limit:35}));assert(checkPoetryPolicy(poetryPool.map(q=>({...q,topic_name:"詩歌",display_major:"読解",display_minor:"詩・短歌・俳句"}))));
assert(!checkPoetryPolicy(poetryPool,{mode:"review"}));assert(!checkPoetryPolicy(poetryPool,{params:new URLSearchParams("practice_set=JPN-READ-SET-1")}));assert(!checkPoetryPolicy(poetryPool,{params:new URLSearchParams("scope_preview=1")}));assert(!checkPoetryPolicy([...poetryPool,argumentPool[0]]));assert(!checkPoetryPolicy(poetryPool.map(q=>({...q,subject:"数学"}))));assert(!checkPoetryPolicy([]));assert(!checkPoetryPolicy(poetryPool,{limit:3}));
console.log("PASS Japanese poetry three-star policy: exact 35-ID fixture, 180 sampled sessions, 7 full blocks and legacy exclusions");
