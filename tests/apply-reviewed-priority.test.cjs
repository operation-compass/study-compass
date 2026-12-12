'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {applyRegistry,applySnapshot}=require('../scripts/apply-reviewed-priority.cjs');
const {HEADER,sha}=require('../scripts/build-reviewed-priority.cjs');
const {MATH_IDS,SCIENCE_IDS,selectCohort}=require('./reviewed-priority-pilot-fixtures.cjs');
const worker=fs.readFileSync(path.join(__dirname,'../worker.js'),'utf8');
function api(source){return vm.runInNewContext(source.slice(0,source.indexOf('// Single isolate-local memo'))+'\n({parsePublicCsv,legacyPublicCsv,GENERATED_REVIEWED_PRIORITY,ION_PILOT_PRIORITY,SCIENCE_REVIEWED_PRIORITY,PUBLIC_HEADER,ENGLISH_READING_V1_PRIORITY})');}
const csv=(io,rows)=>io.PUBLIC_HEADER+'\n'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n')+'\n';
test('real generated entries coexist with 60 science pilot rows, exact payload only',()=>{
 const io=api(worker),entries=Object.values(selectCohort(io.GENERATED_REVIEWED_PRIORITY,[...MATH_IDS,...SCIENCE_IDS]));
 assert.equal(entries.length,36);
 const rows=[...Object.values(io.ION_PILOT_PRIORITY),...Object.values(io.SCIENCE_REVIEWED_PRIORITY).map(e=>e[1]),...entries.map(e=>e[1])];
 assert.equal(new Set(rows.map(r=>r[0])).size,96);
 const parsed=io.parsePublicCsv(csv(io,rows));
 assert.equal(parsed.length,96);assert.equal(parsed.filter(q=>q.priority===3).length,65);assert.equal(parsed.filter(q=>q.priority===2).length,23);assert.equal(parsed.filter(q=>q.priority===1).length,8);
 for(const [rating,row] of entries){
  assert.equal(io.parsePublicCsv(csv(io,[row]))[0].priority,rating);
  for(let i=0;i<15;i++){const changed=row.slice();changed[i]+='-changed';if(i===2||i===6||i===12||i===8&&row[8]===row[12]||i===9&&row[9]===row[12]||i===10&&row[10]===row[12]||i===11&&row[11]===row[12]){try{assert.equal(io.parsePublicCsv(csv(io,[changed]))[0].priority,null)}catch(e){if(e.code==='ERR_ASSERTION')throw e;}}else assert.equal(io.parsePublicCsv(csv(io,[changed]))[0].priority,null);}
 }
 assert.equal(io.legacyPublicCsv(csv(io,rows)),csv(io,rows));
 assert.equal(io.parsePublicCsv(csv(io,[rows[0]])).length,1);
});
test('deterministic isolated import, five subjects and conflicts fail closed',()=>{
 const io=api(worker), entries={};
 for(const [i,subject] of ['国語','数学','英語','理科','社会'].entries()){
  const id='SHR-FIXTURE-'+i;entries[id]=[i%3+1,[id,'v1',subject,'中3','分野','単元','4択','問題','甲','乙','丙','丁','乙','解説','https://example.org']];
 }
 const next=applyRegistry(worker,{schema:1,entries});
 assert.equal(applyRegistry(next,{schema:1,entries}),next);
 assert.equal(Object.keys(api(next).GENERATED_REVIEWED_PRIORITY).length,Object.keys(io.GENERATED_REVIEWED_PRIORITY).length+5);
 for(const [rating,row] of Object.values(entries))assert.equal(api(next).parsePublicCsv(csv(io,[row]))[0].priority,rating);
 const id=Object.keys(entries)[0];assert.throws(()=>applyRegistry(next,{schema:1,entries:{[id]:[3,entries[id][1]]}}),/differs/);
 const legacy=Object.values(io.ION_PILOT_PRIORITY)[0];assert.throws(()=>applyRegistry(next,{schema:1,entries:{[legacy[0]]:[3,legacy]}}),/collision/);
 const blocked=entries[id][1].slice();blocked[0]='SC-SOC-HIS-000001';assert.throws(()=>applyRegistry(next,{schema:1,entries:{[blocked[0]]:[3,blocked]}}),/Prohibited/);
 assert.throws(()=>applyRegistry(next,{schema:1,entries:{[id]:[4,entries[id][1]]}}),/Invalid rating/);
 assert.throws(()=>applyRegistry(next.replace('const GENERATED_REVIEWED_PRIORITY','const UNRECOGNIZED_PRIORITY'),{schema:1,entries}),/Missing/);
});
test('authenticated-export contract precedes import; unpublished cannot be injected',()=>{
 const id='SHR-FIXTURE-APPROVAL',p=[id,'v1','数学','中1','数と式','計算','4択','問題','甲','乙','丙','丁','乙','解説','https://example.org'];
 const m=Array(63).fill('');m[0]=id;m[1]='PUBLIC';m[21]=p[1];p.slice(2,14).forEach((v,i)=>m[i+2]=v);m[18]=p[14];m[22]='TRUE';m[29]='★★★';m[30]='根拠';m[42]='TRUE';m[43]='FALSE';m[44]='TRUE';m.fill('TRUE',59,63);
 const f={schema:1,public_header:HEADER,hold_export_complete:true,hold_ids:[],requested_ids:[id],master:[m],master_row_numbers:[2],public_rows:[p],mapping:[{id,subject:'数学',grade:'中1',rating:'★★★',master_row:2}],approvals:[{id,master_row:2,version:'v1',decision:'APPROVED',checks:['PASS','PASS','PASS'],hash_basis:'PUBLIC_15_JSON_UTF8_SHA256',payload:p.slice(),sha256:sha(p)}]};
 for(const k of ['master_revision','public_revision','mapping_revision','approval_revision','hold_revision'])f[k]='2026-12-12T12:00:00Z';
 assert.equal(api(applySnapshot(worker,f)).GENERATED_REVIEWED_PRIORITY[id][0],3);
 f.public_rows=[];assert.throws(()=>applySnapshot(worker,f),/Missing evidence or public membership/);
});

test('mathematics approved scope contains 30 existing questions; preserve original grades and ratings',()=>{
 const io=api(worker),cohort=selectCohort(io.GENERATED_REVIEWED_PRIORITY,MATH_IDS),math=Object.values(cohort);
 assert.equal(math.length,30);assert.equal(math.filter(e=>e[1][3]==='中1').length,22);assert.equal(math.filter(e=>e[1][3]==='中3').length,8);
 assert.equal(math.filter(e=>e[0]===1).length,8);assert.equal(math.filter(e=>e[0]===2).length,14);assert.equal(math.filter(e=>e[0]===3).length,8);
 assert.ok(math.every(e=>e[1][4]==='数と式'&&e[1][5]==='規則性'));
 assert.equal(sha({schema:1,entries:cohort}),"f595fdb3b0cde1553d4fcbd9e22d336c2e00332e16a5d0baa43440b7da37af68");
 assert.deepEqual(math.map(e=>e[1][0]).sort(),[...MATH_IDS].sort());
});

test('growing registry preserves accepted cohorts and still checks all added public ratings',()=>{
 const io=api(worker),registry=io.GENERATED_REVIEWED_PRIORITY;
 const original=selectCohort(registry,[...MATH_IDS,...SCIENCE_IDS]);
 const futureId='SHR-FIXTURE-ADDITIONAL-MATH';
 const future=[futureId,'v1','数学','中3','数と式','規則性','4択','追加fixture','甲','乙','丙','丁','乙','解説','https://example.org'];
 const expanded=api(applyRegistry(worker,{schema:1,entries:{[futureId]:[2,future]}}));
 const next=expanded.GENERATED_REVIEWED_PRIORITY;
 assert.equal(JSON.stringify(selectCohort(next,[...MATH_IDS,...SCIENCE_IDS])),JSON.stringify(original));
 const all=Object.values(next);
 const parsed=expanded.parsePublicCsv(csv(expanded,all.map(e=>e[1])));
 assert.equal(parsed.length,all.length);
 const byId=new Map(parsed.map(q=>[q.id,q.priority]));
 for(const [id,[rating]] of Object.entries(next))assert.equal(byId.get(id),rating);
 assert.equal(all.length,Object.keys(registry).length+1);
 const missing={...registry};delete missing[MATH_IDS[0]];
 assert.throws(()=>selectCohort(missing,MATH_IDS),/Missing accepted pilot ID/);
});
