'use strict';
// Read-only experiment. All question rows and partitions stay in process memory.
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const escapeCsv=x=>'"'+String(x).replaceAll('"','""')+'"';
const csvOf=(header,rows)=>header.join(',')+'\n'+rows.map(row=>row.map(escapeCsv).join(',')).join('\n')+'\n';
// In-memory reference model, NOT a production storage or publication adapter.
// The authority must be coupled to the real approved-data writer before rollout.
function makePublicationModel(parse,parseRows){
 let authority={revision:0,state:"pending",sourceHash:null},active=null;
 const subjects=["国語","数学","英語","理科","社会"];
 function invalidate(csv){
  authority={revision:authority.revision+1,state:"pending",sourceHash:hash(csv)};
  return {...authority};
 }
 function build(csv,ticket){
  assert.equal(ticket.sourceHash,hash(csv));
  const original=parse(csv),raw=parseRows(csv),parts=new Map(),entries=[];
  assert.equal(original.length,raw.rows.length);
  for(const subject of subjects){
   const indexes=original.map((q,i)=>q.subject===subject?i:-1).filter(i=>i>=0);
   const body=csvOf(raw.header,indexes.map(i=>raw.rows[i]));
   assert(body.length<=4*1024*1024);
   parts.set(subject,body);
   entries.push({subject,count:indexes.length,bytes:Buffer.byteLength(body),utf16Units:body.length,sha256:hash(body),positions:indexes});
  }
  assert.equal(entries.reduce((n,e)=>n+e.count,0),original.length,"Unknown subject");
  return {manifest:{revision:ticket.revision,sourceHash:ticket.sourceHash,count:original.length,entries},parts};
 }
 function verify(snapshot,source){
  const m=snapshot.manifest;
  assert.equal(m.sourceHash,hash(source));
  assert.equal(m.entries.length,subjects.length);
  assert.equal(snapshot.parts.size,subjects.length);
  const seen=new Set(),positions=new Set(),restored=[],used=new Set();
  for(const e of m.entries){
   assert(subjects.includes(e.subject)&&!used.has(e.subject));used.add(e.subject);
   const body=snapshot.parts.get(e.subject);assert(typeof body==="string");
   assert.equal(hash(body),e.sha256);assert.equal(Buffer.byteLength(body),e.bytes);
   assert.equal(body.length,e.utf16Units);assert(body.length<=4*1024*1024);
   const parsed=parse(body);assert.equal(parsed.length,e.count);assert.equal(e.positions.length,e.count);
   parsed.forEach((q,i)=>{
    assert.equal(q.subject,e.subject);assert(!seen.has(q.id));seen.add(q.id);
    const p=e.positions[i];assert(Number.isSafeInteger(p)&&p>=0&&p<m.count&&!positions.has(p));positions.add(p);
    restored[p]=q;
   });
  }
  assert.equal(seen.size,m.count);assert.deepEqual(restored,parse(source));
 }
 function activate(snapshot,source){
  const m=snapshot.manifest;
  assert.equal(authority.state,"pending");assert.equal(m.revision,authority.revision);
  assert.equal(m.sourceHash,authority.sourceHash);
  verify(snapshot,source);
  // Simulated atomic visibility of one fully verified immutable generation.
  active=structuredClone(snapshot);
  authority={...authority,state:"ready"};
 }
 function read(subject){
  assert(subjects.includes(subject));
  assert.equal(authority.state,"ready");assert(active);
  assert.equal(active.manifest.revision,authority.revision);
  assert.equal(active.manifest.sourceHash,authority.sourceHash);
  const e=active.manifest.entries.find(x=>x.subject===subject);
  assert(e);
  const body=active.parts.get(subject);assert(typeof body==="string");
  assert.equal(hash(body),e.sha256);assert.equal(Buffer.byteLength(body),e.bytes);
  const rows=parse(body);assert.equal(rows.length,e.count);assert(rows.every(q=>q.subject===subject));
  return rows;
 }
 return {invalidate,build,activate,read};
}
function faultProbe(parse,parseRows,header){
 const row=(id,subject)=>[id,"1",subject,"中1",subject==="社会"?"歴史":"分野","単元","4択","問題","正解","誤答1","誤答2","誤答3","A","説明","https://example.org",...(header.length===16?["3"]:[])];
 const a=csvOf(header,[row("fixture-a","英語"),row("fixture-b","社会")]);
 const b=csvOf(header,[row("fixture-b","社会")]); // unpublish fixture-a
 const model=makePublicationModel(parse,parseRows);
 assert.throws(()=>model.read("英語"));
 const t1=model.invalidate(a),first=model.build(a,t1);
 model.activate(first,a);assert.equal(model.read("英語").length,1);
 const t2=model.invalidate(b),next=model.build(b,t2);
 assert.throws(()=>model.read("英語")); // stale generation must not be served
 assert.throws(()=>model.activate(first,a)); // delayed older writer
 const missing=structuredClone(next);missing.parts.delete("社会");
 assert.throws(()=>model.activate(missing,b));
 const corrupt=structuredClone(next);corrupt.parts.set("社会",corrupt.parts.get("社会")+"x");
 assert.throws(()=>model.activate(corrupt,b));
 const wrongCount=structuredClone(next);wrongCount.manifest.count++;
 assert.throws(()=>model.activate(wrongCount,b));
 const wrongSubject=structuredClone(next);wrongSubject.manifest.entries[1].subject="国語";
 assert.throws(()=>model.activate(wrongSubject,b));
 const duplicate=csvOf(header,[row("duplicate","英語"),row("duplicate","社会")]);
 assert.throws(()=>model.build(duplicate,{revision:t2.revision,sourceHash:hash(duplicate)}));
 assert.throws(()=>model.read("社会")); // never expose partial or stale data
 model.activate(next,b);
 assert.deepEqual(model.read("英語"),[]);assert.equal(model.read("社会").length,1);
 const t3=model.invalidate(a),stale=model.build(a,t3);
 const t4=model.invalidate(b);
 assert.throws(()=>model.activate(stale,a));
 model.activate(model.build(b,t4),b);
 assert.deepEqual(model.read("英語"),[]);
 console.log("PASS reference publication model: pending blocks reads, stale writers rejected, missing/corrupt partitions rejected, count/subject/ID checks, unpublish and concurrent revisions");
}
(async()=>{
 const path=process.argv[2];assert(path,'Approved CSV file required');
 const csv=fs.readFileSync(path,'utf8');
 const src=fs.readFileSync('worker.js','utf8');
 const {parsePublicRows,parsePublicCsv}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {parsePublicRows,parsePublicCsv};').toString('base64'));
 const original=parsePublicCsv(csv),raw=parsePublicRows(csv);
 assert(original.length>0&&original.length===raw.rows.length);
 const subjects=['国語','数学','英語','理科','社会'];
 const groups=new Map(subjects.map(s=>[s,[]]));
 const position=new Map();
 for(let i=0;i<original.length;i++){
  const q=original[i];assert(groups.has(q.subject),'Unknown subject');
  assert(!position.has(q.id),'Duplicate global ID');position.set(q.id,i);
  groups.get(q.subject).push(raw.rows[i]);
 }
 const reconstructed=[],seen=new Set(),partitions=[];
 for(const [subject,rows] of groups){
  if(!rows.length)continue;
  const serialized=csvOf(raw.header,rows);
  const check=parsePublicCsv(serialized);
  assert.deepEqual(parsePublicRows(serialized).rows,rows);
  assert.deepEqual(check,original.filter(q=>q.subject===subject));
  for(const q of check){assert(!seen.has(q.id));seen.add(q.id);reconstructed.push(q)}
  assert(serialized.length<=4*1024*1024,'Partition exceeds current guard');
  partitions.push({subject,count:check.length,bytes:Buffer.byteLength(serialized),utf16Units:serialized.length,sha256:hash(serialized)});
 }
 reconstructed.sort((a,b)=>position.get(a.id)-position.get(b.id));
 assert.deepEqual(reconstructed,original);
 assert.equal(seen.size,original.length);
 assert.equal(partitions.reduce((n,p)=>n+p.count,0),original.length);
 const manifest={schema:1,sourceHash:hash(csv),count:original.length,sourceBytes:Buffer.byteLength(csv),sourceUtf16Units:csv.length,partitions};
 // A prototype manifest only; no files, credentials, uploads or public endpoints created.
 console.log('PARTITION_PROBE '+JSON.stringify(manifest));
 console.log('PASS exact raw rows, canonical metadata, global IDs, counts and original order');
 const model=makePublicationModel(parsePublicCsv,parsePublicRows);
 const ticket=model.invalidate(csv),snapshot=model.build(csv,ticket);
 model.activate(snapshot,csv);
 for(const subject of subjects)assert.deepEqual(model.read(subject),original.filter(q=>q.subject===subject));
 console.log("PASS reference publication model: real approved rows and all five subjects");
 faultProbe(parsePublicCsv,parsePublicRows,raw.header);

})().catch(e=>{console.error('Partition probe failed:',e.name,e.code||'');process.exitCode=1});
