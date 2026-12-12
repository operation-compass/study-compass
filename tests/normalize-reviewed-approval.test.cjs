'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {sha}=require('../scripts/build-reviewed-priority.cjs');
const {normalizeApproval,DIGEST15,BASIS15,BASIS13,DECISION_A,DECISION_B,DECISION_C}=require('../scripts/normalize-reviewed-approval.cjs');
const p=['SHR-FIXTURE-APPROVAL','v2','数学','中1','数と式','規則性','4択','問題','甲','乙','丙','丁','乙','解説','https://example.org'];
function fixture(kind){
 const j={type:'AI_3_DOMAIN',version:p[1],master_row:9,publish_sheet_row:12,A:{result:'PASS'},B:{result:'PASS'},C:{result:'PASS'},decision:kind,publication_rule:'V8.1',publish_sheet_transferred:true,publish_sheet_verified_15cols:true,approved_payload:p.slice(),approved_payload_sha256:sha(p)};
 let hash=sha(p);
 if(kind===DECISION_A)j.digest_contract=DIGEST15;
 if(kind===DECISION_B){j.type='V8_1_AI_3_DOMAIN_APPROVED_READY';j.sha_basis=BASIS15;j.published=true;j.approved_payload_15cols=p.slice();delete j.approved_payload;delete j.approved_payload_sha256;}
 if(kind===DECISION_C){j.hash_algorithm=BASIS13;j.existing_revision=true;j.new_publication=false;hash=sha([p[0],...p.slice(2,14)]);}
 return {j,hash};
}
const row=(j,hash)=>[p[0],p[1],hash,JSON.stringify(j)];
test('three recognized formats yield the same normalized proof',()=>{
 for(const kind of [DECISION_A,DECISION_B,DECISION_C]){
  const {j,hash}=fixture(kind),old=[p[0],'v1','old',JSON.stringify({decision:'HOLD'})];
  assert.deepEqual(normalizeApproval([old,row(j,hash)],p,9,12),{id:p[0],master_row:9,version:p[1],decision:'APPROVED',checks:['PASS','PASS','PASS'],hash_basis:'PUBLIC_15_JSON_UTF8_SHA256',payload:p,sha256:sha(p)});
 }
 const {j,hash}=fixture(DECISION_A);delete j.publish_sheet_verified_15cols;j.publish_sheet_payload_verified=true;
 assert.equal(normalizeApproval([row(j,hash)],p,9,12).sha256,sha(p));
});
test('missing, conflicting, stale, held or incomplete evidence blocks',()=>{
 const mutations=[j=>j.version='v1',j=>j.master_row=10,j=>j.publish_sheet_row=13,j=>j.C.result='HOLD',j=>j.decision='HOLD',j=>j.publish_sheet_transferred=false,j=>delete j.publish_sheet_verified_15cols,j=>j.published_payload_readback_verified=false,j=>j.exception_clear=false,j=>j.exception_clear='FALSE',j=>j.publication_requires_user_instruction=true,j=>j.master_status='CHECK',j=>j.master_publish_flag='FALSE',j=>j.approved_route=[false,true],j=>j.approved_payload[14]='changed',j=>j.approved_payload_sha256='x',j=>j.digest_contract='unknown',j=>j.type='unknown'];
 for(const mutate of mutations){const {j,hash}=fixture(DECISION_A);mutate(j);assert.throws(()=>normalizeApproval([row(j,hash)],p,9,12));}
 const {j,hash}=fixture(DECISION_A),good=row(j,hash);
 assert.throws(()=>normalizeApproval([],p,9,12));
 assert.throws(()=>normalizeApproval([good,good],p,9,12),/ambiguous/);
 assert.throws(()=>normalizeApproval([good,row({...j,decision:'HOLD'},hash)],p,9,12),/ambiguous/);
 assert.throws(()=>normalizeApproval([row(j,'x')],p,9,12));
});
test('legacy digest without a verified 15-column digest is insufficient',()=>{
 for(const mutate of [j=>delete j.approved_payload_sha256,j=>j.approved_payload_sha256='x',j=>j.hash_algorithm='unknown',j=>j.existing_revision=false,j=>j.new_publication=true]){
  const {j,hash}=fixture(DECISION_C);mutate(j);assert.throws(()=>normalizeApproval([row(j,hash)],p,9,12));
 }
 const {j}=fixture(DECISION_C);assert.throws(()=>normalizeApproval([row(j,sha(p))],p,9,12));
});

test('unlabeled published format needs explicit exception, instruction, route and readback evidence',()=>{
 function oldFixture(){
  const {j,hash}=fixture(DECISION_A);
  delete j.publication_rule;
  Object.assign(j,{exception_clear:true,publication_requires_user_instruction:false,user_instruction_received:true,published_payload_readback_verified:true,master_status:'PUBLIC',master_publish_flag:'TRUE',approved_route:[true,false]});
  return {j,hash};
 }
 const {j,hash}=oldFixture();
 assert.equal(normalizeApproval([row(j,hash)],p,9,12).sha256,sha(p));
 for(const key of ['exception_clear','publication_requires_user_instruction','user_instruction_received','published_payload_readback_verified','publish_sheet_verified_15cols','master_status','master_publish_flag','approved_route','approved_payload_sha256']){
  const {j,hash}=oldFixture();delete j[key];assert.throws(()=>normalizeApproval([row(j,hash)],p,9,12),key);
 }
 for(const value of [null,'','V8.0','unknown']){
  const {j,hash}=oldFixture();j.publication_rule=value;assert.throws(()=>normalizeApproval([row(j,hash)],p,9,12));
 }
 const bad=oldFixture();bad.j.user_instruction_received=false;
 assert.throws(()=>normalizeApproval([row(bad.j,bad.hash)],p,9,12));
});
