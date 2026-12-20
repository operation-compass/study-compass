'use strict';
// 〇✖問題（2026-12-20 試作）の取り込み・配信の確認。
// Run: node --test tests/true-false-feed.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const src = await fs.readFile(new URL('../worker.js', import.meta.url),'utf8');
const api = await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { parsePublicCsv, legacyPublicCsv, tfHtml };').toString('base64'));
const worker = api.default;
const HEADER = 'question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
const four = ['SC-TEST-001','1','社会','中1','歴史','縄文時代','4択','縄文時代に使われた土器は？','縄文土器','弥生土器','須恵器','土師器','A','表面に縄目の文様がある。','https://example.org'].join(',');
const tf = (id,ans,extra={}) => {
  const r={id,v:'1',s:'社会',g:'中1',ma:'歴史',mi:'縄文時代',t:'〇✖',q:'縄文時代の人々は貝塚を残した。',a:'〇',b:'✖',c:'',d:'',k:ans,ex:'貝がらなどを捨てた跡。',u:'https://example.org',...extra};
  return [r.id,r.v,r.s,r.g,r.ma,r.mi,r.t,r.q,r.a,r.b,r.c,r.d,r.k,r.ex,r.u].join(',');
};
const csvOf = rows => HEADER+'\n'+rows.join('\n')+'\n';
const env = {ASSETS:{fetch:()=>new Response('asset')}};
const priorFetch = globalThis.fetch;
async function probe(csv, path) {
  globalThis.fetch=async()=>new Response(csv,{status:200});
  try { return await worker.fetch(new Request('https://study.example'+path),env); }
  finally { globalThis.fetch=priorFetch; }
}

test('〇✖ rows are validated and kept apart from the 4択 list',()=>{
  const parsed=api.parsePublicCsv(csvOf([four,tf('SC-TF-001','A'),tf('SC-TF-002','b')]));
  assert.deepEqual(parsed.map(q=>q.id),['SC-TEST-001']);
  assert.deepEqual(parsed.tf.map(q=>[q.id,q.answer,q.format]),[['SC-TF-001','〇','tf'],['SC-TF-002','✖','tf']]);
  assert.equal(Object.keys(parsed).includes('tf'),false,'tf must not be enumerable');
  assert.deepEqual(api.parsePublicCsv(csvOf([four])).tf,[]);
});

test('malformed 〇✖ rows fail closed',()=>{
  for (const extra of [{k:'C'},{a:'○'},{b:'×'},{c:'ほか'},{ex:''},{u:''},{k:''}])
    assert.throws(()=>api.parsePublicCsv(csvOf([tf('SC-TF-001',extra.k??'A',extra)])),/Bad public true\/false question/,JSON.stringify(extra));
  // duplicate IDs across formats are still rejected
  assert.throws(()=>api.parsePublicCsv(csvOf([four,tf('SC-TEST-001','A')])),/Bad public question/);
});

test('legacy questions.csv drops 〇✖ rows only',async()=>{
  const res=await probe(csvOf([four,tf('SC-TF-001','A')]),'/api/questions.csv');
  assert.equal(res.status,200);
  const body=await res.text();
  assert.match(body,/SC-TEST-001/);assert.doesNotMatch(body,/SC-TF-001|〇✖/);
});

test('catalog lists 4択 only and adds a per-subject 〇✖ count',async()=>{
  const json=await (await probe(csvOf([four,tf('SC-TF-001','A'),tf('SC-TF-002','B')]),'/api/question-catalog.json?display=2')).json();
  assert.deepEqual(json.questions.map(q=>q.id),['SC-TEST-001']);
  assert.deepEqual(json.tf,{社会:2});
  const plain=await (await probe(csvOf([four]),'/api/question-catalog.json')).json();
  assert.equal('tf' in plain,false);
});

test('study page never embeds 〇✖ rows',async()=>{
  const html=await (await probe(csvOf([four,tf('SC-TF-001','A')]),'/study.html?subject=社会&from=configure')).text();
  assert.doesNotMatch(html,/SC-TF-001/);
});

test('/tf.html serves the subject 〇✖ set and fails closed',async()=>{
  const csv=csvOf([four,tf('SC-TF-001','A'),tf('SC-TF-002','B',{s:'理科',ma:'生物',mi:'植物'})]);
  const res=await probe(csv,'/tf.html?subject='+encodeURIComponent('社会'));
  assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
  const html=await res.text();
  assert.match(html,/SC-TF-001/);assert.doesNotMatch(html,/SC-TF-002|SC-TEST-001/);
  assert.doesNotMatch(html,/shirunoera\.learning\.v1/);
  assert.equal((await probe(csv,'/tf.html?subject='+encodeURIComponent('数学'))).status,404);
  assert.equal((await probe(csv,'/tf.html?subject=x')).status,400);
  assert.equal((await probe('broken','/tf.html')).status,503);
});

test('tfHtml escapes script-breaking text',()=>{
  const [q]=api.parsePublicCsv(csvOf([tf('SC-TF-001','A',{q:'</script><b>x</b>'})])).tf;
  const html=api.tfHtml([q],'社会');
  assert.equal(html.includes('</script><b>'),false);
});
