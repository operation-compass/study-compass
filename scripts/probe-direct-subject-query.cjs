'use strict';
// Read-only feasibility probe; no publication or Worker changes.
const fs=require('node:fs'),{createHash}=require('node:crypto'),{performance}=require('node:perf_hooks');
const hash=s=>createHash('sha256').update(s).digest('hex');
(async()=>{
 const path=process.argv[2],csv=fs.readFileSync(path,'utf8');
 const src=fs.readFileSync('worker.js','utf8');
 const {parsePublicRows,parsePublicCsv}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {parsePublicRows,parsePublicCsv};').toString('base64'));
 const raw=parsePublicRows(csv);parsePublicCsv(csv);
 const original=new URL(src.match(/const PUBLIC_URL = "([^"]+)"/)[1]);
 const get=async url=>{
  const start=performance.now();
  const res=await fetch(url,{signal:AbortSignal.timeout(20000),cache:'no-store'});
  const body=await res.text();
  return {status:res.status,type:res.headers.get('content-type')||'',body,ms:Math.round(performance.now()-start),bytes:Buffer.byteLength(body)};
 };
 const subjects=['国語','数学','英語','理科','社会'];
 const results=[];
 for(const subject of subjects){
  const u=new URL(original);u.pathname=u.pathname.replace(/\/export$/,'/gviz/tq');u.search='';
  u.searchParams.set('gid',original.searchParams.get('gid'));u.searchParams.set('headers','1');
  u.searchParams.set('tqx','out:csv');
  u.searchParams.set('tq','select '+Array.from({length:raw.header.length},(_,i)=>String.fromCharCode(65+i)).join(',')+" where C = '"+subject+"'");
  const expected=raw.rows.filter(row=>row[2]===subject);
  try{
   const r=await get(u);
   const summary={subject,http:r.status,bytes:r.bytes,ms:r.ms,expected:expected.length};
   if(r.status!==200||!r.type.includes('csv')){results.push({...summary,verdict:'unavailable'});continue}
   try{
    const candidate=parsePublicRows(r.body);
    const count=candidate.rows.length;
    const exact=count===expected.length&&candidate.rows.every((row,i)=>JSON.stringify(row)===JSON.stringify(expected[i]));
    results.push({...summary,count,verdict:exact?'exact':'row_mismatch'});
   }catch(e){results.push({...summary,verdict:'schema_or_parse_mismatch'})}
  }catch(e){results.push({subject,verdict:'network_error',error:e.name})}
 }
 let stable=false;
 try{const after=await get(original);stable=after.status===200&&hash(after.body)===hash(csv)}catch{}
 console.log('DIRECT_SUBJECT_PROBE '+JSON.stringify({stableSourceDuringProbe:stable,results,productionEligible:false,note:'Even exact results do not establish global validation or atomic publication. No question text logged.'}));
})().catch(e=>{console.error('Direct probe setup failed',e.name);process.exitCode=1});
