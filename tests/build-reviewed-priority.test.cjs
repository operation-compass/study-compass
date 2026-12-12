'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {buildRegistry,HEADER,sha}=require('../scripts/build-reviewed-priority.cjs');
function fixture(){
 const subjects=['国語','数学','英語','理科','社会'];
 const input={schema:1,public_header:HEADER.slice(),hold_export_complete:true,hold_ids:[],requested_ids:[],master:[],master_row_numbers:[],public_rows:[],mapping:[],approvals:[]};
 for(const key of ['master_revision','public_revision','mapping_revision','approval_revision','hold_revision'])input[key]='2026-12-12T12:00:00Z';
 for(const [i,subject] of subjects.entries()){
  const id='fixture-'+i, p=[id,'v1',subject,'中3','分野','単元','4択','設問'+i,'甲','乙','丙','丁','乙','解説','https://example.org'];
  const m=Array(63).fill('');m[0]=id;m[1]='PUBLIC';m[21]=p[1];p.slice(2,14).forEach((v,j)=>m[j+2]=v);m[18]=p[14];
  m[22]='TRUE';m[29]=['★','★★','★★★','★★','★★★'][i];m[30]='学習価値';m[42]='TRUE';m[43]='FALSE';m[44]='TRUE';m.fill('TRUE',59,63);
  input.requested_ids.push(id);input.master.push(m);input.master_row_numbers.push(i+2);input.public_rows.push(p);input.mapping.push({id,subject,grade:'中3',rating:m[29],master_row:i+2});input.approvals.push({id,master_row:i+2,version:'v1',decision:'APPROVED',checks:['PASS','PASS','PASS'],hash_basis:'PUBLIC_15_JSON_UTF8_SHA256',payload:p.slice(),sha256:sha(p)});
 }
 return input;
}
test('five subjects, exact same payload, deterministic and public fields only',()=>{
 const f=fixture(),o=buildRegistry(f);
 assert.deepEqual(Object.values(o.entries).map(e=>e[0]),[1,2,3,2,3]);
 for(const p of f.public_rows)assert.deepEqual(o.entries[p[0]][1],p);
 f.requested_ids.reverse();assert.equal(JSON.stringify(o),JSON.stringify(buildRegistry(f)));
 f.master[0][23]='PRIVATE NOTE';assert(!JSON.stringify(buildRegistry(f)).includes('PRIVATE NOTE'));
 f.requested_ids=['fixture-3'];assert.deepEqual(Object.keys(buildRegistry(f).entries),['fixture-3']);
});
test('every public payload mutation blocks, including version, source and explanation',()=>{
 for(let i=0;i<15;i++){const f=fixture();f.public_rows[0][i]+=' changed';assert.throws(()=>buildRegistry(f));}
});
test('all gates fail closed; never emit unpublished or denied records',()=>{
 const changes=[
  f=>f.hold_ids.push('fixture-0'),f=>f.hold_export_complete=false,f=>f.public_rows.shift(),f=>f.approvals.shift(),f=>f.mapping.shift(),
  f=>f.master[0][1]='CHECK',f=>f.master[0][22]='FALSE',f=>f.master[0][42]='FALSE',f=>f.master[0][43]='TRUE',f=>f.master[0][44]='FALSE',
  ...[59,60,61,62].map(i=>f=>f.master[0][i]='FALSE'),
  f=>f.master[0][29]='',f=>f.master[0][30]='',f=>f.mapping[0].rating='★★★',f=>f.mapping[0].grade='中1',f=>f.mapping[0].master_row=100,
  f=>f.approvals[0].version='v2',f=>f.approvals[0].decision='HOLD',f=>f.approvals[0].checks[2]='HOLD',f=>f.approvals[0].hash_basis='legacy',f=>f.approvals[0].sha256='0'.repeat(64),
  f=>f.approvals[0].payload[13]='changed',f=>f.public_header.push('priority'),f=>f.public_rows.push(f.public_rows[0]),f=>f.master.push(f.master[0]),
  f=>f.mapping.push(f.mapping[0]),f=>f.approvals.push(f.approvals[0]),f=>f.requested_ids.push('fixture-0'),f=>f.requested_ids=[],f=>f.master_revision='',
  f=>f.requested_ids=['SC-SOC-HIS-000001']
 ];
 for(const mutate of changes){const f=fixture();mutate(f);assert.throws(()=>buildRegistry(f));}
});
test('a structurally approved but invalid four-choice row is rejected',()=>{
 const f=fixture(),p=f.public_rows[0];p[9]=p[8];p[12]=p[8];f.master[0][9]=p[9];f.master[0][12]=p[12];f.approvals[0].payload=p.slice();f.approvals[0].sha256=sha(p);assert.throws(()=>buildRegistry(f),/Four-choice validity/);
});

test('HOLD IDs, strict UTC revisions and source row coordinates fail closed',()=>{
 const changes=[
  f=>f.hold_ids.push('fixture-0 '),f=>f.hold_ids.push('　fixture-0　'),f=>f.hold_ids.push('fixture- 0'),
  f=>f.master_revision='1',f=>f.public_revision='2026-02-30T00:00:00Z',
  f=>f.mapping_revision='2026-12-11T12:00:00Z',f=>f.approval_revision='2026-12-11T12:00:00Z',f=>f.hold_revision='2026-12-11T12:00:00Z',
  f=>delete f.master_row_numbers,f=>f.master_row_numbers.pop(),f=>f.master_row_numbers[0]=1,
  f=>f.master_row_numbers[0]=f.master_row_numbers[1],
  f=>{f.mapping[0].master_row=999;f.approvals[0].master_row=999}
 ];
 for(const mutate of changes){const f=fixture();mutate(f);assert.throws(()=>buildRegistry(f));}
 const f=fixture();f.public_revision='2026-12-12T07:57:52.979Z';f.mapping_revision='2026-12-12T12:00:00.000Z';
 assert.equal(Object.keys(buildRegistry(f).entries).length,5);
 f.master_row_numbers[0]=9976;f.mapping[0].master_row=9976;f.approvals[0].master_row=9976;
 assert.equal(Object.keys(buildRegistry(f).entries).length,5);
});
