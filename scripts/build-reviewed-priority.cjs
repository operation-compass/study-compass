'use strict';
// Offline review helper only. Never reads a network, modifies Sheets, pushes or deploys.
// Input is an authenticated export prepared by the operator, not a trust attestation.
// Output contains only already public 15-column payloads and the approved importance.
// No private notes, unpublished questions, audit records or proposed classification are emitted.
const fs=require('node:fs');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const HEADER='question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url'.split(',');
const sha=values=>crypto.createHash('sha256').update(JSON.stringify(values),'utf8').digest('hex');
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const flag=v=>v===true||v==='TRUE';
const off=v=>v===false||v==='FALSE';
const subjects=new Set(['国語','数学','英語','理科','社会']);
const stars={'★':1,'★★':2,'★★★':3};
const validId=v=>typeof v==='string'&&v.length>0&&!/\s/u.test(v);
// The Sheets connector returns UTC ISO timestamps. Reject ambiguous Date.parse inputs.
function revision(v,k){
  assert(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v),'Invalid snapshot revision: '+k);
  const t=Date.parse(v);
  assert(Number.isFinite(t)&&new Date(t).toISOString()===(v.includes('.')?v:v.replace('Z','.000Z')),'Invalid snapshot revision: '+k);
  return t;
}
function index(rows,label,key){
  assert(Array.isArray(rows),label+' missing');
  const result=new Map();
  for(const row of rows){
    const id=key(row);
    assert(validId(id),label+' invalid ID');
    assert(!result.has(id),label+' duplicate ID: '+id);
    result.set(id,row);
  }
  return result;
}
function buildRegistry(input){
  assert(input?.schema===1,'Unknown snapshot schema');
  assert(equal(input.public_header,HEADER),'Public contract must be exact 15-column order');
  const versions=Object.fromEntries(['master_revision','public_revision','mapping_revision','approval_revision','hold_revision'].map(k=>[k,revision(input[k],k)]));
  // These four inputs come from the same MASTER workbook; public is a separate workbook.
  for(const k of ['mapping_revision','approval_revision','hold_revision'])assert.equal(versions[k],versions.master_revision,'MASTER snapshot revision mismatch: '+k);
  // The adapter must export all relevant HOLD / prohibited IDs, not infer from a blank cell.
  // A declared complete list is a necessary input contract, NOT proof of authenticity.
  assert(input.hold_export_complete===true,'HOLD inventory incomplete');
  const master=index(input.master,'master',r=>r[0]);
  // The authenticated adapter must preserve absolute sheet row coordinates for sparse exports.
  assert(Array.isArray(input.master_row_numbers)&&input.master_row_numbers.length===input.master.length,'Missing MASTER source row coordinates');
  assert(input.master_row_numbers.every(n=>Number.isSafeInteger(n)&&n>=2),'Invalid MASTER source row coordinates');
  assert.equal(new Set(input.master_row_numbers).size,input.master_row_numbers.length,'Duplicate MASTER source row coordinates');
  const sourceRows=new Map(input.master.map((r,i)=>[r[0],input.master_row_numbers[i]]));
  const publicRows=index(input.public_rows,'public',r=>r[0]);
  const mapping=index(input.mapping,'mapping',r=>r.id);
  const evidence=index(input.approvals,'approvals',r=>r.id);
  assert(Array.isArray(input.hold_ids)&&input.hold_ids.every(validId),'Invalid HOLD inventory');
  const denied=new Set(input.hold_ids);
  for(let n=1;n<=5;n++)denied.add('SC-SOC-HIS-'+String(n).padStart(6,'0'));
  assert(Array.isArray(input.requested_ids)&&input.requested_ids.length>0,'Explicit reviewed scope required');
  assert(input.requested_ids.every(validId),'Invalid requested ID');
  assert.equal(new Set(input.requested_ids).size,input.requested_ids.length,'Duplicate requested ID');
  const entries=Object.create(null);
  for(const id of [...input.requested_ids].sort()){
    assert(!denied.has(id),'HOLD or prohibited ID: '+id);
    const m=master.get(id),p=publicRows.get(id),d=mapping.get(id),a=evidence.get(id);
    assert(m&&p&&d&&a,'Missing evidence or public membership: '+id);
    assert(Array.isArray(m)&&m.length===63,'MASTER must be exactly A:BK: '+id);
    assert(Array.isArray(p)&&p.length===15&&p.every(v=>typeof v==='string'&&v.trim()),'Invalid public payload: '+id);
    assert(m[1]==='PUBLIC'&&flag(m[22])&&flag(m[42])&&off(m[43])&&flag(m[44]),'Status/course/classification mismatch: '+id);
    assert(m.slice(59,63).every(flag),'Four-check gate incomplete: '+id);
    assert(subjects.has(m[2])&&m[6]==='4択','Unsupported subject/type: '+id);
    assert(new Set(p.slice(8,12).map(v=>v.trim())).size===4&&p.slice(8,12).filter(v=>v===p[12]).length===1,'Four-choice validity: '+id);
    const projected=[m[0],m[21],...m.slice(2,14),m[18]];
    assert(equal(projected,p),'MASTER/public payload mismatch: '+id);
    assert(Object.hasOwn(stars,m[29])&&d.rating===m[29]&&d.subject===m[2]&&d.grade===m[3]&&d.master_row===sourceRows.get(id)&&a.master_row===sourceRows.get(id),'Mapping/rating mismatch: '+id);
    assert(typeof m[30]==='string'&&m[30].trim(),'Importance rationale missing: '+id);
    assert(a.version===p[1]&&a.decision==='APPROVED'&&a.hash_basis==='PUBLIC_15_JSON_UTF8_SHA256','Approval version/basis mismatch: '+id);
    assert(Array.isArray(a.checks)&&equal(a.checks,['PASS','PASS','PASS']),'Three-domain evidence incomplete: '+id);
    assert(equal(a.payload,p)&&a.sha256===sha(p),'Approval payload/hash mismatch: '+id);
    entries[id]=[stars[m[29]],p.slice()];
  }
  return {schema:1,entries};
}
if(require.main===module){
  try{
    assert(process.argv.length===4,'Usage: node scripts/build-reviewed-priority.cjs <private-export.json> <output.json>');
    const result=buildRegistry(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
    // Exclusive creation: never overwrite an existing reviewed artifact or input.
    fs.writeFileSync(process.argv[3],JSON.stringify(result)+'\n',{flag:'wx'});
    console.log('Offline reviewed registry: '+Object.keys(result.entries).length+' existing public IDs. No deployment.');
  }catch(e){console.error('REGISTRY BLOCKED:',e.message);process.exitCode=1;}
}
module.exports={buildRegistry,HEADER,sha};
