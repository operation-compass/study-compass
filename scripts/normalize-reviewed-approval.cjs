'use strict';
// Strict conversion of recognized approval evidence, not an authenticated Sheets reader.
// The caller must supply complete relevant log history and actual source row coordinates.
const assert=require('node:assert/strict');
const {sha}=require('./build-reviewed-priority.cjs');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const DIGEST15='SHA256 of UTF8 JSON.stringify(payload), 15 strings in published column order';
const BASIS15='SHA256 UTF8 compact JSON array of all 15 WEB QUESTIONS columns in order';
const BASIS13='SHA256 UTF8 compact JSON array of 13 fields [id,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation]';
const DECISION_A='PUBLISHED_DB_VERIFIED',DECISION_B='AI_3_DOMAIN_PASS_SHEET_TRANSFERRED_WEB_UNVERIFIED',DECISION_C='AI_3_DOMAIN_PASS_EXISTING_REVISION_TRANSFERRED_WEB_UNVERIFIED';
function normalizeApproval(logRows,payload,masterRow,publicRow){
 assert(Array.isArray(payload)&&payload.length===15&&payload.every(v=>typeof v==='string'&&v.trim()),'Invalid public payload');
 assert(Number.isSafeInteger(masterRow)&&masterRow>=2&&Number.isSafeInteger(publicRow)&&publicRow>=2,'Invalid row positions');
 assert(Array.isArray(logRows)&&logRows.every(r=>Array.isArray(r)&&r.length===4),'Invalid approval log rows');
 const [id,version]=payload;
 const same=logRows.filter(r=>r[0]===id&&r[1]===version);
 assert(same.length===1,'Missing or ambiguous current-version approval: '+id);
 const r=same[0],j=JSON.parse(r[3]),digest=sha(payload);
 assert(j&&j.version===version&&j.master_row===masterRow&&j.publish_sheet_row===publicRow,'Approval row/version mismatch: '+id);
 assert([j.A,j.B,j.C].every(x=>x?.result==='PASS'),'Three-domain approval incomplete: '+id);
 assert(j.publish_sheet_transferred===true,'Transfer evidence missing: '+id);
 assert(j.publish_sheet_verified_15cols===true||j.publish_sheet_payload_verified===true,'Readback evidence missing: '+id);
 for(const key of ['publish_sheet_verified_15cols','publish_sheet_payload_verified','published_payload_readback_verified','published','exception_clear'])assert(j[key]===undefined||j[key]===true,'Explicit failed or invalid evidence: '+key);
 assert(j.publication_requires_user_instruction===undefined||j.publication_requires_user_instruction===false,'Publication permission pending');
 assert(j.master_status===undefined||j.master_status==='PUBLIC','Recorded status mismatch');
 assert(j.master_publish_flag===undefined||j.master_publish_flag==='TRUE'||j.master_publish_flag===true,'Recorded flag mismatch');
 assert(j.approved_route===undefined||eq(j.approved_route,[true,false]),'Recorded course mismatch');
 assert(j.approved_payload===undefined||eq(j.approved_payload,payload),'Approved payload mismatch');
 assert(j.approved_payload_15cols===undefined||eq(j.approved_payload_15cols,payload),'Approved 15-column payload mismatch');
 assert(j.approved_payload_sha256===undefined||j.approved_payload_sha256===digest,'Approved 15-column digest mismatch');
 if(j.decision===DECISION_A){
  // Historical published records sometimes predate the explicit rule label.
  // Admit only the exact strong readback + user-instruction evidence shape,
  // never an unknown rule value or a bare legacy digest.
  const unlabeledPublished=!Object.hasOwn(j,'publication_rule')&&
    j.exception_clear===true&&j.publication_requires_user_instruction===false&&
    j.user_instruction_received===true&&j.published_payload_readback_verified===true&&
    j.publish_sheet_verified_15cols===true&&j.master_status==='PUBLIC'&&
    (j.master_publish_flag===true||j.master_publish_flag==='TRUE')&&
    eq(j.approved_route,[true,false])&&j.approved_payload_sha256===digest;
  assert(j.type==='AI_3_DOMAIN'&&(j.publication_rule==='V8.1'||unlabeledPublished)&&j.digest_contract===DIGEST15,'Unsupported published approval format');
  assert(eq(j.approved_payload,payload)&&r[2]===digest,'Published payload/hash mismatch');
 }else if(j.decision===DECISION_B){
  assert(j.type==='V8_1_AI_3_DOMAIN_APPROVED_READY'&&j.sha_basis===BASIS15&&j.published===true,'Unsupported transferred approval format');
  assert(eq(j.approved_payload_15cols,payload)&&r[2]===digest,'Transferred payload/hash mismatch');
 }else if(j.decision===DECISION_C){
  assert(j.type==='AI_3_DOMAIN'&&j.publication_rule==='V8.1'&&j.hash_algorithm===BASIS13&&j.existing_revision===true&&j.new_publication===false,'Unsupported existing revision format');
  assert(eq(j.approved_payload,payload)&&r[2]===sha([payload[0],...payload.slice(2,14)])&&j.approved_payload_sha256===digest,'Existing revision requires both 13- and 15-column digests');
 }else throw Error('Unsupported or non-approved decision: '+id);
 return {id,master_row:masterRow,version,decision:'APPROVED',checks:['PASS','PASS','PASS'],hash_basis:'PUBLIC_15_JSON_UTF8_SHA256',payload:payload.slice(),sha256:digest};
}
module.exports={normalizeApproval,DIGEST15,BASIS15,BASIS13,DECISION_A,DECISION_B,DECISION_C};
