// Issue #166: pilot priorities must remain bound to the exact approved 15-cell payload.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const worker = fs.readFileSync(path.join(__dirname,"../worker.js"),"utf8");
const parse = worker.slice(0,worker.indexOf("// Single isolate-local memo"));
const io = vm.runInNewContext(parse+"\n({ionPilotPriority,scienceReviewedPriority,SCIENCE_REVIEWED_PRIORITY,parsePublicCsv,ION_PILOT_PRIORITY,PUBLIC_HEADER,legacyPublicCsv,ENGLISH_READING_V1_PRIORITY})");
const start = worker.indexOf("  function balanceFiveQuestionBlocks(");
const end = worker.indexOf("  // Explicit range filters are additive",start);
assert.ok(start>=0 && end>start);
function selection(history={}){
  return vm.runInNewContext(worker.slice(start,end)+"\n({balanceFiveQuestionBlocks,selectQuizQuestions})",{localStorage:{getItem:()=>JSON.stringify({schema:1,answers:history})}});
}
const rows=Object.values(io.ION_PILOT_PRIORITY);
const csv=rs=>io.PUBLIC_HEADER+"\n"+rs.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n")+"\n";
test("30 approved payloads; changed content/version does not inherit a rating",()=>{
  assert.equal(rows.length,30);
  for(const row of rows){
    assert.equal(row.length,15);
    assert.equal(io.ionPilotPriority(row),3);
    for(let i=0;i<15;i++){
      const changed=row.slice();changed[i]+="-changed";
      assert.equal(io.ionPilotPriority(changed),null);
    }
  }
  assert.ok(io.parsePublicCsv(csv(rows)).every(q=>q.priority===3));
  assert.equal(io.legacyPublicCsv(csv(rows)),csv(rows));
  const changed=rows[0].slice();changed[1]+="-changed";
  assert.equal(io.parsePublicCsv(csv([changed]))[0].priority,null);
});
test("5/10/20, missing priority, history, unique selection and maximal coverage",()=>{
  for(const limit of [5,10,20])for(const stars of [0,1,2,4,8,26]){
    const pool=Array.from({length:32},(_,i)=>({id:"q"+i,subject:"理科",priority:i<stars?3:(i%2===0?2:null)}));
    const histories=[{},Object.fromEntries(pool.map((q,i)=>[q.id,{correct:i%3===0}]))];
    for(const history of histories){
      const api=selection(history);
      for(let k=0;k<20;k++){
        const picked=api.balanceFiveQuestionBlocks(api.selectQuizQuestions(pool,limit,true,3),3);
        assert.equal(picked.length,limit);
        assert.equal(new Set(picked.map(q=>q.id)).size,limit);
        assert.ok(picked.every(q=>pool.includes(q)));
        let covered=0;for(let i=0;i<limit;i+=5)if(picked.slice(i,i+5).some(q=>q.priority===3))covered++;
        assert.equal(covered,Math.min(limit/5,stars));
      }
    }
  }
});
test("legacy Japanese basic blocks still require priority 1",()=>{
  const pool=Array.from({length:30},(_,i)=>({id:"j"+i,subject:"国語",priority:i<6?1:3}));
  const api=selection();
  for(const limit of [5,10,20])for(let k=0;k<20;k++){
    const picked=api.balanceFiveQuestionBlocks(api.selectQuizQuestions(pool,limit,true));
    assert.equal(new Set(picked.map(q=>q.id)).size,limit);
    for(let i=0;i<limit;i+=5)assert.ok(picked.slice(i,i+5).some(q=>q.priority===1));
  }
});

test("English version-gated rating, explicit priority, and unknown IDs remain independent",()=>{
  const row=rows[0].slice();
  const [id,expected]=Object.entries(io.ENGLISH_READING_V1_PRIORITY)[0];
  row[0]=id;row[1]="v1.0";row[2]="英語";row[3]="中3";row[4]="長文読解";row[5]="指示理解";
  assert.equal(io.parsePublicCsv(csv([row]))[0].priority,expected);
  row[1]="v1.1";assert.equal(io.parsePublicCsv(csv([row]))[0].priority,null);
  const unknown=rows[0].slice();unknown[0]="UNREVIEWED-ION";
  assert.equal(io.parsePublicCsv(csv([unknown]))[0].priority,null);
  const explicit=csv([rows[0]]).replace(io.PUBLIC_HEADER,io.PUBLIC_HEADER+",priority").trimEnd()+',"2"\n';
  assert.equal(io.parsePublicCsv(explicit)[0].priority,2);
});
test("latest main guide return and normal isolated scope are preserved",()=>{
  assert.match(worker,/function begin\(items,preserveOrder=false,basicBlocks=false\)\{if\(!items.length\)return;hideGuideReturn\(\);/);
  assert.ok(worker.includes('const ionPolicy=mode==="normal"'));
  assert.ok(worker.includes('!params.has("practice_set")&&pool.length>0&&pool.every(q=>q.subject==="理科"&&q.field_name==="化学"&&q.topic_name==="イオン・中和")'));
  assert.ok(worker.includes('el("retry-all").onclick=()=>begin(sessionBase,sessionPreserveOrder,sessionBasicBlocks)'));
});

test("Shared science rating registry: 30 additional approved payloads with per-row ratings",()=>{
  const entries=Object.entries(io.SCIENCE_REVIEWED_PRIORITY);
  assert.equal(entries.length,30);
  assert.equal(entries.filter(([,e])=>e[0]===3).length,23);
  assert.equal(entries.filter(([,e])=>e[0]===2).length,7);
  for(const [id,[rating,row]] of entries){
    assert.equal(row[0],id);
    assert.equal(row.length,15);
    assert.equal(row[2],"理科");
    assert.equal(io.scienceReviewedPriority(row),rating);
    for(let i=0;i<15;i++){
      const changed=row.slice();changed[i]+="-changed";
      assert.equal(io.scienceReviewedPriority(changed),null);
    }
    assert.equal(io.scienceReviewedPriority(row.slice(0,14)),null);
    assert.equal(io.parsePublicCsv(csv([row]))[0].priority,rating);
    const changed=row.slice();changed[1]+="-changed";
    assert.equal(io.parsePublicCsv(csv([changed]))[0].priority,null);
    assert.equal(io.legacyPublicCsv(csv([row])),csv([row]));
  }
  const payloads=entries.map(([,e])=>e[1]);
  const combined=[...rows,...payloads];
  assert.equal(new Set(combined.map(r=>r[0])).size,60);
  const parsed=io.parsePublicCsv(csv(combined));
  assert.equal(parsed.length,60);
  assert.equal(parsed.filter(q=>q.priority===3).length,53);
  assert.equal(parsed.filter(q=>q.priority===2).length,7);
  // No registry entry can synthesize a question missing from the public feed.
  assert.equal(io.parsePublicCsv(csv([rows[0]])).length,1);
  assert.equal(io.legacyPublicCsv(csv(combined)),csv(combined));
});

test("ALL: complete consecutive blocks before tail, maximal star coverage, no duplication or dropped IDs",()=>{
  const api=selection();
  for(const required of [1,3])for(let n=0;n<=55;n++)for(let stars=0;stars<=n;stars++){
    const pool=Array.from({length:n},(_,i)=>({id:"all-"+i,priority:i<stars?required:2}));
    const picked=api.balanceFiveQuestionBlocks(pool,required);
    assert.equal(picked.length,n);assert.equal(new Set(picked.map(q=>q.id)).size,n);
    assert.ok(picked.every(q=>pool.includes(q)));
    let covered=0;for(let i=0;i+5<=n;i+=5)if(picked.slice(i,i+5).some(q=>q.priority===required))covered++;
    assert.equal(covered,Math.min(Math.floor(n/5),stars),"length="+n+" stars="+stars);
  }
});
