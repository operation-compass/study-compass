'use strict';
// Offline only. Run on an operator-verified authenticated export.
// No access to Sheets, GitHub, network, credentials or production.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {buildRegistry}=require('./build-reviewed-priority.cjs');
const NAME='GENERATED_REVIEWED_PRIORITY';
const legacyNames=['PUBLIC_PRIORITY','ADDED_PUBLIC_PRIORITY','JPN_PUBLIC_PRIORITY','REVIEWED_GEO_GAP14_METADATA','ENGLISH_READING_V1_PRIORITY','ION_PILOT_PRIORITY','SCIENCE_REVIEWED_PRIORITY'];
function block(source,name){
 const pattern=new RegExp('const '+name+'\\s*=\\s*Object\\.freeze\\((\\{[\\s\\S]*?\\})\\);','g');
 const matches=[...source.matchAll(pattern)];
 assert(matches.length===1,'Missing or duplicate registry block: '+name);
 const match=matches[0],data=JSON.parse(match[1]);
 assert(data&&typeof data==='object'&&!Array.isArray(data),'Invalid registry block: '+name);
 return {match,data};
}
function validate(entries){
 assert(entries&&typeof entries==='object'&&!Array.isArray(entries),'Invalid entries');
 for(const [id,e] of Object.entries(entries)){
  assert(/^(SC|SHR)-[A-Za-z0-9-]+$/.test(id),'Invalid public ID: '+id);
  assert(!/^SC-SOC-HIS-00000[1-5]$/.test(id),'Prohibited ID: '+id);
  assert(Array.isArray(e)&&e.length===2&&[1,2,3].includes(e[0]),'Invalid rating: '+id);
  const p=e[1];
  assert(Array.isArray(p)&&p.length===15&&p.every(v=>typeof v==='string'&&v.trim())&&p[0]===id,'Invalid payload: '+id);
  assert(['国語','数学','英語','理科','社会'].includes(p[2])&&p[6]==='4択','Invalid subject/type: '+id);
  assert(new Set(p.slice(8,12).map(v=>v.trim())).size===4&&p.slice(8,12).filter(v=>v===p[12]).length===1,'Invalid choices: '+id);
 }
}
function applyRegistry(source,registry){
 assert(typeof source==='string'&&registry?.schema===1,'Invalid source/registry');
 const existing=block(source,NAME);
 validate(existing.data);validate(registry.entries);
 assert(Object.keys(registry.entries).length>0,'Empty input registry');
 const protectedIds=new Set(legacyNames.flatMap(n=>Object.keys(block(source,n).data)));
 const merged=Object.assign(Object.create(null),existing.data);
 for(const id of Object.keys(merged))assert(!protectedIds.has(id),'Existing legacy collision: '+id);
 for(const [id,e] of Object.entries(registry.entries)){
  assert(!protectedIds.has(id),'Legacy rating collision requires separate review: '+id);
  if(Object.hasOwn(merged,id))assert(JSON.stringify(merged[id])===JSON.stringify(e),'Existing reviewed entry differs; separate replacement review required: '+id);
  else merged[id]=e;
 }
 const sorted=Object.fromEntries(Object.keys(merged).sort().map(id=>[id,merged[id]]));
 const json=JSON.stringify(sorted).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 const replacement='const '+NAME+' = Object.freeze('+json+');';
 return source.slice(0,existing.match.index)+replacement+source.slice(existing.match.index+existing.match[0].length);
}
function applySnapshot(source,input){return applyRegistry(source,buildRegistry(input));}
if(require.main===module){
 try{
  assert(process.argv.length===5,'Usage: node scripts/apply-reviewed-priority.cjs <private-export.json> <source-worker.js> <new-worker.js>');
  const input=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const source=fs.readFileSync(process.argv[3],'utf8');
  const result=applySnapshot(source,input);
  fs.writeFileSync(process.argv[4],result,{flag:'wx'});
  console.log('Offline candidate Worker generated. Review the diff before deployment.');
 }catch(e){console.error('IMPORT BLOCKED:',e.message);process.exitCode=1;}
}
module.exports={applyRegistry,applySnapshot};
