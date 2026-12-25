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
    '/study.html'+q({subject:'理科',from:'configure',classification:'sci-smr-v1',range:JSON.stringify(['化学'])}),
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
test('単元ページ：その単元と前後だけのデータ・題名・説明を入れて渡す。完成品が無ければこれまでのページ',async()=>{
  const page=fs.readFileSync('study-guides.html','utf8'),guides=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8')).guides,isUnit=g=>g.id.startsWith('SHR-JHS-U-');
  const site=ready=>{const base=env(ready);return {ASSETS:{fetch:async r=>new URL(r.url).pathname==='/study-guides.html'?new Response(page,{headers:{'Content-Type':TYPES.html}}):base.ASSETS.fetch(r)}}};
  const titles=new Set();
  for(const g of guides){
    const r=await get('/study-guides.html'+q({id:g.id}),site(true));assert.equal(r.from,'prebuilt',g.id);
    const same=guides.filter(x=>x.subject===g.subject&&isUnit(x)===isUnit(g)),at=same.indexOf(g);
    assert.deepEqual(JSON.parse(r.body.match(/id="guide-data">([^<]*)<\/script>/)[1]).guides,same.slice(Math.max(0,at-1),at+2),g.id);
    assert.equal(r.body.match(/<title>/g).length,1);assert.equal(r.body.match(/name="description"/g).length,1);assert.equal(r.body.match(/property="og:title"/g).length,1);
    assert(r.body.includes('<link rel="canonical" href="https://study.example/study-guides.html?id='+g.id+'">'));
    assert(r.body.endsWith(page.slice(page.indexOf('"use strict";'))),'ページの動きは同じ');
    assert.equal(r.body.includes('name="robots" content="noindex'),!isUnit(g),'検索に出すのは正式単元だけ '+g.id);
    if(isUnit(g))titles.add(r.body.match(/<title>([^<]*)/)[1]);
  }
  assert.equal(titles.size,guides.filter(isUnit).length,'題名は単元ごとに違う');
  for(const [p,ready] of [['/study-guides.html?id=JPN-001',false],['/study-guides.html',true],['/study-guides.html?id=../x',true],['/study-guides.html?id=ZZZ-999',true],['/study-guides.html?id=JPN-001&id=JPN-002',true]]){const r=await get(p,site(ready));assert.equal(r.status,200);assert.equal(r.from,null,p);assert(r.body===page,p)}
});
test('ページを開いて見つからないときは案内ページ。画像・データ・プログラムからの取得には元の応答',async()=>{
  const open=async(p,accept)=>{const r=await api.default.fetch(new Request('https://study.example'+p,{headers:accept?{Accept:accept}:{}}),env(false));return {status:r.status,body:await r.text()}};
  const nav='text/html,application/xhtml+xml,*/*;q=0.8';
  for(const [p,status] of [['/no-such-page',404],['/legacy-study.html',404],['/study.html?scope_preview=bad',400],['/tf.html?subject=x',400]]){const r=await open(p,nav);assert.equal(r.status,status,p);assert.match(r.body,/<h1>[^<]+<\/h1>[\s\S]*href="\/high-school"/,p);assert(!(await open(p)).body.includes('<h1>'),p)}
  for(const p of ['/assets/no.webp','/api/unit-count.json?id=bad','/data/staging/x'])assert(!(await open(p,nav)).body.includes('<h1>'),p);
});
test('sitemap.xml は公開中の正式単元と一致する（違うときは node scripts/build-sitemap.mjs）',()=>{
  const out=path.join(dir,'sitemap.xml');execFileSync('node',['scripts/build-sitemap.mjs',out]);
  assert.equal(fs.readFileSync('sitemap.xml','utf8'),fs.readFileSync(out,'utf8'));
});
test('1単元だけの問題ページ：出る問題と中身は、教科の全問のページと同じ。知らない範囲・複数の範囲は教科の全問のページ',async()=>{
  const {default:vm}=await import('node:vm');
  const guides=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8')).guides,e=env(true);
  const load=html=>{const c=vm.createContext({questions:JSON.parse(/<script>const questions=(\[.*?\]);const socialOrder=/s.exec(html)[1])});
    vm.runInContext(html.slice(html.indexOf('// Legacy links for the reviewed regional IDs only.'),html.indexOf('function socialRangeMatch(')),c);
    vm.runInContext(html.slice(html.indexOf('  function selectedRangeMatch('),html.indexOf('  const params=new URLSearchParams(location.search);\n  const requested')),c);
    return (s,range,mode)=>{c.a=[s,[range],mode];return vm.runInContext('(m=>questions.filter(q=>q.subject===a[0]&&m(q)))(rangeMatcher(...a))',c)}};
  const url=(s,o)=>'/study.html'+q({subject:s,major:'all',unit:'all',count:'5',mode:'normal',from:'configure',...o}),full={};
  for(const s of S)full[s]=await get(url(s,{}),e);
  const pool={};for(const s of S)pool[s]=load(full[s].body);
  let small=0;
  for(const [key,g] of new Map(guides.map(g=>[JSON.stringify([g.subject,...g.path]),g]))){
    const r=await get(url(g.subject,{range:JSON.stringify(g.path)}),e);assert.equal(r.from,'prebuilt',key);
    if(r.body===full[g.subject].body){assert.equal(pool[g.subject](g.subject,g.path,g.subject==='国語'?'jp-v2':false).length,0,key+' は小さいページになるはず');continue}
    small++;assert(r.body.length<full[g.subject].body.length/2,key);const one=load(r.body);
    for(const mode of [false,'jp-v1','jp-v2','sci-smr-v1','mat-reg-v1'])assert.equal(JSON.stringify(one(g.subject,g.path,mode)),JSON.stringify(pool[g.subject](g.subject,g.path,mode)),key+' '+mode);
  }
  assert(small>=209,'単元の問題ページ '+small);
  const eng=guides.find(g=>g.id==='SHR-JHS-U-ENG-021').path,two=url('英語',{range:JSON.stringify(eng)})+'&range='+encodeURIComponent(JSON.stringify(['文法','be動詞']));
  for(const p of [two,url('英語',{range:JSON.stringify(['文法'])}),url('英語',{range:'こわれた'}),url('英語',{range:JSON.stringify(['ない','範囲'])}),url('英語',{range:JSON.stringify(eng),chapter:'x'})])assert(((await get(p,e)).body===full['英語'].body),p);
});
