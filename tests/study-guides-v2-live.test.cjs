'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const origin='https://shirunoera.occompass-info.workers.dev';
const raw=fs.readFileSync('study-guides.html','utf8');
const ctx=vm.createContext({URLSearchParams,AbortSignal});
vm.runInContext(raw.split('<script>').at(-1).split('</script>')[0].replace(/\binit\(\);\s*$/,''),ctx);
const rows=ctx.validate(JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8')));
(async()=>{
 const response=await fetch(origin+'/api/question-catalog.json?display=2',{redirect:'error',signal:AbortSignal.timeout(30000),headers:{Accept:'application/json'}});
 assert(response.ok,'Production catalog HTTP '+response.status);
 assert.match(response.headers.get('content-type')||'',/application\/json/);
 const data=await response.json();
 // Unit-top guides use the fixed reviewed ID list in worker.js, not the guide path.
 const unitIds=id=>{const m=fs.readFileSync('worker.js','utf8').match(new RegExp('"'+id+'":Object\\.freeze\\(\\{[^}]*ids:Object\\.freeze\\((\\[[^\\]]*\\])\\)'));assert(m,'missing unit set '+id);return new Set(JSON.parse(m[1]))};
 const countOf=g=>{if(!g.unit_top)return ctx.countFor(data,g);const ids=unitIds(g.unit_top);return data.questions.filter(q=>ids.has(q.id)&&q.subject===g.subject).length};
 const results=rows.map(g=>({id:g.id,subject:g.subject,unit:g.path.join(' / '),count:countOf(g)}));
 const eligible=results.filter(g=>g.count>=30);
 const incomplete=results.filter(g=>g.count<30);
 const summary=['### Live approved question catalog (read only)','', '| ID | Subject | Unit | Published count | 30 minimum |','|---|---|---|---:|---|',...results.map(r=>'| '+r.id+' | '+r.subject+' | '+r.unit+' | '+r.count+' | '+(r.count>=30?'PASS':'HOLD')+' |'),'','Eligible: '+eligible.length+'/'+results.length,'','Counts are not MASTER completion or final browser/deployment verification.'].join('\n');
 console.log(summary);
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary+'\n');
 assert.equal(incomplete.length,0,'Units below 30 approved questions: '+incomplete.map(x=>x.id).join(', '));
})().catch(e=>{console.error(e.message);process.exitCode=1});
