// 公開時に作る完成品（scripts/build-delivery.mjs）は、その場で組み立てたものと1文字も違わない。条件が違えば元の処理に戻る。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'delivery-'));
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
execFileSync('node',['scripts/build-delivery.mjs',dir]);
const csv=fs.readFileSync('data/published/questions.csv','utf8');
const api=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync('worker.js','utf8')+'\nexport {UNIT_PRACTICE_SETS,deliveryFile};').toString('base64'));
const TYPES={html:'text/html; charset=utf-8',json:'application/json',csv:'text/csv; charset=utf-8'};
let reads=0;
const env=(ready,type)=>({ASSETS:{fetch:async r=>{
  const p=new URL(r.url).pathname;
  if(p==='/data/published/questions.csv'){reads++;return new Response(csv,{headers:{'Content-Type':TYPES.csv}})}
  const f=path.join(dir,path.basename(p));
  return ready&&p.startsWith('/data/delivery/')&&fs.existsSync(f)?new Response(fs.readFileSync(f),{headers:{'Content-Type':type||TYPES[p.split('.').pop()]}}):new Response('not found',{status:404,headers:{'Content-Type':'text/html'}});
}}});
const get=async(p,e)=>{const r=await api.default.fetch(new Request('https://study.example'+p),e);return {status:r.status,type:r.headers.get('Content-Type'),cache:r.headers.get('Cache-Control'),from:r.headers.get('X-Delivery'),body:await r.text()}};
const same=async(p,from)=>{const [a,b]=[await get(p,env(false)),await get(p,env(true))];assert.equal(a.from,null);assert.equal(b.from,from,p);for(const k of ['status','type','cache'])assert.equal(b[k],a[k],p+' '+k);assert(a.body===b.body,p+' の中身が違います')};
const q=o=>'?'+new URLSearchParams(o),S=['国語','数学','英語','理科','社会'];
const setUrl=(id,o={})=>'/study.html'+q({subject:api.UNIT_PRACTICE_SETS[id].subject,major:'all',unit:'all',count:'5',mode:'normal',from:'configure',unit_set:id,...o});
test('完成品は、その場で組み立てたものと同じ',async()=>{
  const list=['/study.html','/study.html?mode=qa','/study.html'+q({subject:'理科',mode:'wrong',from:'result'}),'/api/question-catalog.json?display=2','/api/question-catalog.json','/api/lesson-counts.json','/api/questions.csv',
    ...S.map(subject=>'/study.html'+q({subject,major:'all',unit:'all',count:'5',mode:'normal',from:'configure'})),
    '/study.html'+q({subject:'理科',from:'configure',classification:'sci-smr-v1',range:JSON.stringify(['化学','化学変化'])}),
    ...S.map(subject=>'/tf.html'+q({subject})),'/tf.html'];
  for(const p of list){const live=(await get(p,env(false))).status;await same(p,live===200?'prebuilt':null)}
});
test('単元セットのページと件数も同じ',async()=>{
  for(const id of Object.keys(api.UNIT_PRACTICE_SETS)){await same(setUrl(id),'prebuilt');await same('/api/unit-count.json'+q({id}),'prebuilt')}
  await same(setUrl(Object.keys(api.UNIT_PRACTICE_SETS)[0],{count:'10',mode:'wrong'}),'prebuilt');
});
test('特別な条件や正しくない指定は、これまでの処理のまま',async()=>{
  const id=Object.keys(api.UNIT_PRACTICE_SETS)[0];
  for(const p of [setUrl(id,{count:'7'}),setUrl(id,{subject:'体育'}),setUrl(id).replace('unit_set='+id,'unit_set=no-such'),'/study.html?scope_preview=subject&subject='+encodeURIComponent('理科'),'/study.html?scope_preview=bad','/study.html?practice_set=bad',
    '/study.html'+q({subject:'英語',classification:'eng-data-v1',from:'configure'}),'/study.html'+q({subject:'数学',classification:'mat-angle-v1'}),'/study.html'+q({subject:'英語',classification:'eng-ppg-v1'}),
    '/api/unit-count.json?id=bad','/api/unit-count.json','/api/question-catalog.json?display=1','/api/question-catalog.csv','/tf.html?subject=x'])await same(p,null);
});
test('完成品を渡すときは問題ファイルを読まない。形式が違う応答は使わない。直接は開けない',async()=>{
  reads=0;const r=await get('/study.html',env(true));assert.equal(r.from,'prebuilt');assert.equal(reads,0);
  assert.equal((await get('/study.html',env(true,'text/plain'))).from,null);
  assert.equal((await get('/data/delivery/study-all.html',env(true))).status,404);
});
