'use strict';
// Read-only experiment. All question rows and partitions stay in process memory.
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const escapeCsv=x=>'"'+String(x).replaceAll('"','""')+'"';
const csvOf=(header,rows)=>header.join(',')+'\n'+rows.map(row=>row.map(escapeCsv).join(',')).join('\n')+'\n';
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
})().catch(e=>{console.error('Partition probe failed:',e.name,e.code||'');process.exitCode=1});
