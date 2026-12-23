// 単元ページの問題ID固定（合う単元がないときだけ）：全セットが公開中の同じ教科の問題だけで10問以上そろい、ほかのセットの情報を載せない。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const csv=fs.readFileSync('data/published/questions.csv','utf8');
const api=await import('data:text/javascript;base64,'+fs.readFileSync('worker.js').toString('base64'));
const guides=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8')).guides;
const call=async path=>{const prior=globalThis.fetch;globalThis.fetch=async()=>new Response(csv,{status:200});try{const r=await api.default.fetch(new Request('https://study.example'+path),{ASSETS:{fetch:()=>new Response('asset')}});return {status:r.status,body:await r.text()}}finally{globalThis.fetch=prior}};
const fixed=guides.filter(g=>g.unit_set);
test('ID固定の単元は、公開中の問題が10問以上あり、同じ教科だけを出す',async()=>{
  assert(fixed.length>=39);
  for(const g of fixed){
    const c=JSON.parse((await call('/api/unit-count.json?id='+g.unit_set)).body);
    assert(c.count>=10,g.id+' '+c.count);
    const r=await call('/study.html?'+new URLSearchParams({subject:g.subject,major:'all',unit:'all',count:'10',mode:'normal',from:'configure',unit_set:g.unit_set}));
    assert.equal(r.status,200,g.id);
    const list=JSON.parse(/<script>const questions=(\[.*?\]);const socialOrder=/s.exec(r.body)[1]);
    assert.equal(list.length,c.count);assert.equal(new Set(list.map(q=>q.id)).size,c.count);assert(list.every(q=>q.subject===g.subject));
    const sets=JSON.parse(/const unitSets=(\{.*?\});const explanationById/s.exec(r.body)[1]);
    assert.deepEqual(Object.keys(sets),[g.unit_set]);assert.equal(sets[g.unit_set].name,g.name||g.path.at(-1));
  }
});
test('正式単元のページは大単元を持ち、IDと行き先が重ならない',()=>{
  const units=guides.filter(g=>g.id.startsWith('SHR-JHS-U-'));
  assert(units.every(g=>g.chapter));
  assert.equal(new Set(units.map(g=>JSON.stringify([g.subject,...g.path]))).size,units.length);
});
