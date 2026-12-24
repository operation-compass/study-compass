'use strict';
// Run: node --test tests/public-question-feed.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const src = await fs.readFile(new URL('../worker.js', import.meta.url),'utf8');
const {default:worker} = await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const HEADER = 'question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url';
const priorFetch = globalThis.fetch;
let lastUpstreamUrl = '';
const env = {ASSETS:{fetch:()=>new Response('asset')}};
async function probe(upstream, path='/api/questions.csv') {
  globalThis.fetch=async (url)=>{ lastUpstreamUrl=String(url);return upstream; };
  try {return await worker.fetch(new Request('https://study.example'+path),env);}
  finally {globalThis.fetch=priorFetch;}
}
test('header-only approved public sheet returns no questions',async()=>{
  const res=await probe(new Response(HEADER+'\n',{status:200,headers:{'Content-Type':'text/csv'}}));
  assert.equal(res.status,200);assert.equal(await res.text(),HEADER+'\n');
  assert.equal(new URL(lastUpstreamUrl).searchParams.get('gid'),'343531822');
  assert.equal(new URL(lastUpstreamUrl).searchParams.get('format'),'csv');
  assert.match(lastUpstreamUrl,/1WFYJ-a5V1GBZzr99yglB4MUaW29z-qBze6cZ5m4cM8g/);
  assert.equal(res.headers.get('cache-control'),'no-store');
});
test('invalid public schema fails closed',async()=>{
  const res=await probe(new Response('private_audit,question\n',{status:200}));
  assert.equal(res.status,503);
});
test('Google export unavailable fails closed',async()=>{
  const res=await probe(new Response('No access',{status:403}));
  assert.equal(res.status,503);
});
test('staging path remains inaccessible',async()=>{
  const res=await probe(new Response(HEADER),'/data/staging/example');
  assert.equal(res.status,404);
});

test('approved public question row is returned unchanged',async()=>{
  const row=['SC-TEST-001','1','社会','中3','歴史','江戸','4択','江戸幕府を開いた人物は？','徳川家康','豊臣秀吉','織田信長','源頼朝','A','1603年。','https://example.org'].join(',');
  const csv=HEADER+'\n'+row+'\n';
  const res=await probe(new Response(csv,{status:200}));
  assert.equal(res.status,200);
  assert.equal(await res.text(),csv);
});


test('approved public CSV merges into legacy question schema without changing existing questions',async()=>{
  const source=src+'\nexport { parsePublicCsv, addPublishedQuestions };';
  const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const original='<!doctype html><script>const SOCIAL = '+JSON.stringify([{id:'old-1',subject:'社会',grade:'中3',unit:'歴史',field_name:'歴史',topic_name:'江戸',q:'旧問',answer:'旧答',options:['旧答','B','C','D'],ex:'説明'}])+';</script>';
  const row=['new-1','1','社会','中3','歴史','江戸','4択','新問','正解','誤答1','誤答2','誤答3','A','新解説','https://example.org'].join(',');
  const oldFetch=globalThis.fetch;
  globalThis.fetch=async()=>new Response(HEADER+'\n'+row+'\n',{status:200});
  try{
    const changed=await api.addPublishedQuestions(original);
    const match=changed.match(/const SOCIAL = (\[[^;]+\]);/);
    assert.ok(match);
    const combined=JSON.parse(match[1]);
    assert.equal(combined.length,2);
    assert.equal(combined[0].id,'old-1');
    assert.equal(combined[1].q,'新問');
    assert.equal(combined[1].answer,'正解');
    assert.deepEqual(combined[1].options,['正解','誤答1','誤答2','誤答3']);
    assert.equal(combined[1].ex,'新解説');
  }finally{globalThis.fetch=oldFetch;}
});
test('header-only public sheet keeps existing study page byte-for-byte',async()=>{
  const source=src+'\nexport { addPublishedQuestions };';
  const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const original='<script>const SOCIAL = [{"id":"old"}];</script>';
  const oldFetch=globalThis.fetch;
  globalThis.fetch=async()=>new Response(HEADER+'\n',{status:200});
  try{assert.equal(await api.addPublishedQuestions(original),original);}finally{globalThis.fetch=oldFetch;}
});

test('question text cannot break out of embedded HTML script',async()=>{
  const source=src+'\nexport { addPublishedQuestions };';
  const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const original='<script>const SOCIAL = [];</script>';
  const payload='</script><script>alert(1)</script>';
  const fields=['escape-test','1','社会','中1','歴史','近世','4択',payload,'a','b','c','d','A','説明','https://example.org'];
  const escapeCsv=v=>'"'+String(v).replaceAll('"','""')+'"';
  const csv=HEADER+'\n'+fields.map(escapeCsv).join(',')+'\n';
  const oldFetch=globalThis.fetch;
  globalThis.fetch=async()=>new Response(csv,{status:200});
  try{
    const out=await api.addPublishedQuestions(original);
    assert.equal(out.includes(payload),false,'Unsafe closing script tag leaked into HTML');
    assert.equal(out.includes('\\u003c/script\\u003e'),true);
  }finally{globalThis.fetch=oldFetch;}
});

test('real legacy Study HTML retains all existing questions when public CSV adds one',async()=>{
  const html=await fs.readFile(new URL('../legacy-study.html',import.meta.url),'utf8');
  const marker='const SOCIAL = ',start=html.indexOf(marker);
  assert.ok(start>=0,'existing question bank must exist');
  const offset=start+marker.length;
  const stop=html.indexOf(';',offset);
  const before=JSON.parse(html.slice(offset,stop));
  assert.ok(before.length>100,'unexpected loss of legacy bank');
  const source=src+'\nexport { addPublishedQuestions };';
  const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const row=['SC-INTEGRATION-NEW-00001','1','社会','中1','歴史','古代','4択','新規テスト問題','正答','誤答1','誤答2','誤答3','A','説明','https://example.org'].join(',');
  const oldFetch=globalThis.fetch;
  globalThis.fetch=async()=>new Response(HEADER+'\n'+row+'\n',{status:200});
  try {
    const changed=await api.addPublishedQuestions(html);
    const from=changed.indexOf(marker)+marker.length,end=changed.indexOf(';',from);
    const after=JSON.parse(changed.slice(from,end));
    assert.equal(after.length,before.length+1);
    assert.deepEqual(after.slice(0,before.length),before);
    assert.equal(after.at(-1).answer,'正答');
    assert.equal(after.at(-1).options.length,4);
    assert.equal(changed.slice(0,html.indexOf(marker)),html.slice(0,html.indexOf(marker)));
  } finally {globalThis.fetch=oldFetch;}
});


test('public catalog contains only approved question IDs and classification fields',async()=>{
  const row=['catalog-1','1','社会','中1','歴史','古代','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const res=await probe(new Response(HEADER+'\n'+row+'\n'),'/api/question-catalog.json');
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.deepEqual(await res.json(),{schema:1,questions:[{id:'catalog-1',subject:'社会',major:'歴史',minor:'古代'}]});
  assert.equal(new URL(lastUpstreamUrl).searchParams.get('gid'),'343531822');
});
test('empty approved catalog is a valid empty result',async()=>{
  const res=await probe(new Response(HEADER+'\n'),'/api/question-catalog.json');
  assert.equal(res.status,200);
  assert.deepEqual(await res.json(),{schema:1,questions:[]});
});
test('catalog fails closed on invalid questions, duplicate IDs and unavailable data',async()=>{
  const row=['dup','1','社会','中1','歴史','古代','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  for(const upstream of [new Response('private,question\n'),new Response(HEADER+'\n'+row+'\n'+row+'\n'),new Response(HEADER+'\n'+row.replace(',A,',',Z,')+'\n'),new Response('unavailable',{status:403})]){
    const res=await probe(upstream,'/api/question-catalog.json');
    assert.equal(res.status,503);
    assert.deepEqual(await res.json(),{error:'Published catalog unavailable'});
  }
});

test('display classification is separate from raw classification and preserves known public IDs',async()=>{
  const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay, publishedExplanation, approvedOnlyHtml, parsePublicCsv };').toString('base64'));
  const row=['SC-SOC-HIS-GAP10-000001','1','社会','中1','歴史','律令・税制','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const q=api.parsePublicCsv(HEADER+'\n'+row+'\n')[0];
  assert.equal(q.topic_name,'律令・税制');
  assert.equal(q.answer,'正解');
  assert.deepEqual(api.socialDisplay(q),{display_chapter:'原始・古代',display_section:'奈良時代'});
  assert.deepEqual(api.publishedExplanation(q),{});
  assert.deepEqual(api.socialDisplay({id:'unknown',subject:'社会'}),{display_chapter:'その他（分類確認中）',display_section:''});
  assert.deepEqual(api.socialDisplay({id:'unknown',subject:'国語'}),{});
  const html=api.approvedOnlyHtml([q]);
  assert(!html.includes('解説動画は準備中'));
  assert(html.includes('el("unit-video").hidden=!q.video_url'));
  assert(html.includes('params.getAll("chapter")'));
  const vm=await import('node:vm');
  for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
});

test('opt-in catalog adds display chapter without changing original API',async()=>{
  const row=['SC-SOC-HIS-GAP10-000001','1','社会','中1','歴史','律令・税制','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const csv=HEADER+'\n'+row+'\n';
  const basic=await probe(new Response(csv),'/api/question-catalog.json');
  const expanded=await probe(new Response(csv),'/api/question-catalog.json?display=1');
  assert.deepEqual((await basic.json()).questions,[{id:'SC-SOC-HIS-GAP10-000001',subject:'社会',major:'歴史',minor:'律令・税制'}]);
  assert.deepEqual((await expanded.json()).questions,[{id:'SC-SOC-HIS-GAP10-000001',subject:'社会',major:'歴史',minor:'律令・税制',display_chapter:'原始・古代',display_section:'奈良時代'}]);
});

test('quiz section filtering matches home selection while retaining legacy links',async()=>{
 const vm=await import('node:vm');
 const model=src.split('// BEGIN SOCIAL SECTION MODEL')[1].split('// END SOCIAL SECTION MODEL')[0];
 const c=vm.createContext({});
 vm.runInContext(model,c);
 c.pool=[{display_chapter:'原始・古代',display_section:'縄文時代',topic_name:'古代'},{display_chapter:'原始・古代',display_section:'弥生時代',topic_name:'古代'},{display_chapter:'中世',display_section:'鎌倉時代',topic_name:'中世'}];
 assert.equal(vm.runInContext('pool.filter(q=>socialRangeMatch(q,[socialSectionKey(pool[0]),socialSectionKey(pool[2])],[],"all")).length',c),2);
 assert.equal(vm.runInContext('pool.filter(q=>socialRangeMatch(q,[],["原始・古代"],"all")).length',c),2);
 assert.equal(vm.runInContext('pool.filter(q=>socialRangeMatch(q,[],[],"古代")).length',c),2);
 assert.equal(vm.runInContext('pool.filter(q=>socialRangeMatch(q,["invalid"],["all"],"all")).length',c),0);
});

test('new social IDs with explicit unit labels are classified without touching approved question content',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay, parsePublicCsv };').toString('base64'));
 const q=(field_name,topic_name,id='new-social')=>({subject:'社会',id,field_name,topic_name});
 assert.deepEqual(api.socialDisplay(q('歴史','縄文時代')),{display_chapter:'原始・古代',display_section:'縄文時代'});
 assert.deepEqual(api.socialDisplay(q('歴史','江戸時代')),{display_chapter:'近世',display_section:'江戸時代'});
 assert.deepEqual(api.socialDisplay(q('地理','九州地方')),{display_chapter:'日本の諸地域',display_section:'九州地方'});
 assert.deepEqual(api.socialDisplay(q('公民','国会')),{display_chapter:'民主政治',display_section:'国会'});
 for(const [f,m] of [['歴史','古代'],['歴史','近現代'],['歴史','縄文・弥生'],['地理','世界'],['公民','政治'],['日本史探究','江戸時代'],['地理','縄文時代']])assert.deepEqual(api.socialDisplay(q(f,m)),{display_chapter:'その他（分類確認中）',display_section:''});
 assert.deepEqual(api.socialDisplay(q('歴史','江戸時代','SC-SOC-HIS-GAP10-000001')),{display_chapter:'原始・古代',display_section:'奈良時代'});
 assert.deepEqual(api.socialDisplay({...q('歴史','縄文時代'),subject:'国語'}),{});
});


test('approved middle school grade ranges do not disable all subjects',async()=>{
  const make=(id,subject,grade,major,minor)=>[id,'1',subject,grade,major,minor,'4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const rows=[make('range-ancient','社会','中1〜中3','歴史','古代'),make('range-unknown','社会','中1〜中3','歴史','分類確認中'),make('math','数学','中1','方程式','一次方程式')];
  const csv=HEADER+'\n'+rows.join('\n')+'\n';
  const catalog=await probe(new Response(csv),'/api/question-catalog.json?display=1');
  assert.equal(catalog.status,200);assert.equal((await catalog.json()).questions.length,3);
  const quiz=await probe(new Response(csv),'/study.html?subject=社会');assert.equal(quiz.status,200);assert.match(await quiz.text(),/range-ancient/);
  const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { parsePublicCsv };').toString('base64'));
  const parsed=api.parsePublicCsv(csv);assert.equal(parsed[0].grade,'中1〜中3');assert.equal(parsed[0].unit_id,'SC-SOC-G1-ANC');assert.equal(parsed[1].unit_id,undefined);assert.equal(parsed[1].unit,'歴史');
  assert.equal((await probe(new Response(csv.replace('中1〜中3','INVALID')),'/api/question-catalog.json')).status,503);
});

test('catalog CSV exposes only approved rows and the same reviewed display classification',async()=>{
  const make=(id,minor)=>[id,'1','社会','中1','歴史',minor,'4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const csv=HEADER+'\n'+['SC-SOC-HIS-000325','SC-SOC-HIS-000326','SHR-HS-HIS-20261126-001','SHR-HS-HIS-20261126-002','SHR-HS-HIS-20261126-004'].map(id=>make(id,'古代')).join('\n')+'\n';
  const res=await probe(new Response(csv),'/api/question-catalog.csv');
  assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/text\/csv/);
  const lines=(await res.text()).trim().split('\n');
  assert.equal(lines.length,6);
  assert.equal(lines[0],'id,subject,major,minor,display_chapter,display_section,priority');
  assert.equal(lines.slice(1).filter(line=>line.includes('"旧石器時代"')).length,4);
  assert.match(lines[5],/"縄文時代","3"$/);
  assert.match(lines[4],/"旧石器時代","2"$/);
  const bad=await probe(new Response('private_header,question\n'),'/api/question-catalog.csv');
  assert.equal(bad.status,503);
});

test('pilot image is a fixed same-origin SVG and added Jomon priority is available',async()=>{
  const res=await worker.fetch(new Request('https://study.example/media/learning/ice-age-sea-level.svg'),env);
  assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/image\/svg\+xml/);
  const svg=await res.text();assert.match(svg,/海面低下/);assert.match(svg,/模式図/);assert.doesNotMatch(svg,/<script|<foreignObject/i);
  const make=id=>[id,'1','社会','中1','歴史','縄文時代','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const r=await probe(new Response(HEADER+'\n'+make('SHR-HS-HIS-20261128-JOM-001')+'\n'),'/api/question-catalog.csv');
  assert.equal(r.status,200);assert.match((await r.text()).trim(),/"縄文時代","3"$/);
});

 test('six reviewed Yayoi candidates have exact unit and 3-level learning priorities',async()=>{
 const ids=["SC-SOC-ORIGIN51-00009","SC-SOC-ORIGIN51-00010","SC-SOC-ORIGIN51-00011","SC-SOC-YAYOI55-00001","SC-SOC-YAYOI55-00004","SC-SOC-YAYOI55-00005"];
 const rows=ids.map((id,i)=>[id,'2','社会','中1','歴史',i<3?'弥生':'弥生時代','4択','問題'+i,'正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(','));
 const csv=HEADER+'\n'+rows.join('\n')+'\n';
 const res=await probe(new Response(csv),'/api/question-catalog.csv');
 assert.equal(res.status,200);
 const lines=(await res.text()).trim().split('\n').slice(1);
 assert.equal(lines.length,6);
 for(let i=0;i<ids.length;i++){assert.ok(lines[i].includes(ids[i]));assert.ok(lines[i].endsWith('"原始・古代","弥生時代","'+(i<3?3:2)+'"'));}
 });

 test('six stock Yayoi candidates retain original IDs and reviewed priorities',async()=>{
 const ids=["SC-SOC-YAYOI-DRAFT-20261011-004","SC-SOC-YAYOI-DRAFT-20261011-011","SC-SOC-YAYOI-DRAFT-20261011-013","SC-SOC-YAYOI-BASE-20261011-002","SC-SOC-YAYOI-BASE-20261011-003","SC-SOC-YAYOI-BASE-20261011-007"];
 const rows=ids.map((id,i)=>[id,'1','社会','中1','歴史','弥生時代','4択','問題'+i,'正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(','));
 const res=await probe(new Response(HEADER+'\n'+rows.join('\n')+'\n'),'/api/question-catalog.csv');
 assert.equal(res.status,200);
 const lines=(await res.text()).trim().split('\n').slice(1);
 assert.equal(lines.length,6);
 for(let i=0;i<ids.length;i++){assert.ok(lines[i].includes(ids[i]));assert.ok(lines[i].endsWith('"原始・古代","弥生時代","'+(i<5?3:2)+'"'));}
 });

 test('ten reviewed Yayoi stock candidates have consistent catalog priorities',async()=>{
 const ids=["SC-SOC-YAYOI-DRAFT-20261011-001","SC-SOC-YAYOI-DRAFT-20261011-022","SC-SOC-YAYOI-DRAFT-20261011-025","SC-SOC-YAYOI-DRAFT-20261011-026","SC-SOC-YAYOI-BASE-20261011-001","SC-SOC-YAYOI-BASE-20261011-006","SC-SOC-YAYOI-DRAFT-20261011-017","SC-SOC-YAYOI-DRAFT-20261011-018","SC-SOC-YAYOI-DRAFT-20261011-012","SC-SOC-YAYOI-APP-20261011-007"], priorities=[3,3,2,2,3,2,1,2,3,1];
 const rows=ids.map((id,i)=>[id,'1','社会','中1','歴史','弥生時代','4択','問題'+i,'正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(','));
 const res=await probe(new Response(HEADER+'\n'+rows.join('\n')+'\n'),'/api/question-catalog.csv');
 assert.equal(res.status,200);
 const lines=(await res.text()).trim().split('\n').slice(1);
 assert.equal(lines.length,10);
 for(let i=0;i<ids.length;i++){assert.ok(lines[i].includes(ids[i]));assert.ok(lines[i].endsWith('"原始・古代","弥生時代","'+priorities[i]+'"'));}
 });

 test('reviewed final Yayoi stock candidate has priority two',async()=>{
 const row=['SC-SOC-YAYOI-DRAFT-20261011-014','1','社会','中1','歴史','弥生時代','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
 const res=await probe(new Response(HEADER+'\n'+row+'\n'),'/api/question-catalog.csv');
 assert.equal(res.status,200);
 const lines=(await res.text()).trim().split('\n');
 assert.equal(lines.length,2);assert.ok(lines[1].includes('SC-SOC-YAYOI-DRAFT-20261011-014'));assert.ok(lines[1].endsWith('"原始・古代","弥生時代","2"'));
 });

test('larger approved publication feed remains bounded and preserves fail-closed checks',async()=>{
  const oldLimit=4*1024*1024,newLimit=2*oldLimit;
  const make=(id)=>[id,'1','社会','中1','歴史','古墳時代','4択','検証用問題','正解','誤答1','誤答2','誤答3','A','検証用説明'.repeat(40),'https://example.org'].join(',');
  const rows=Array.from({length:20000},(_,i)=>make('capacity-test-'+i));
  const csv=HEADER+'\n'+rows.join('\n')+'\n';
  assert(csv.length>oldLimit&&csv.length<newLimit,'fixture must exceed old guard but fit new guard');
  const catalog=await probe(new Response(csv),'/api/question-catalog.json?display=1');
  assert.equal(catalog.status,200);
  const data=await catalog.json();
  assert.equal(data.questions.length,rows.length);
  assert.equal(new Set(data.questions.map(q=>q.id)).size,rows.length);
  assert.equal(data.questions.at(-1).id,'capacity-test-19999');
  const study=await probe(new Response(csv),'/study.html?subject=社会');
  assert.equal(study.status,200);
  assert.match(await study.text(),/capacity-test-19999/);
  const invalid=csv+rows[0]+'\n';
  assert.equal((await probe(new Response(invalid),'/api/question-catalog.json')).status,503);
  assert.equal((await probe(new Response(invalid),'/study.html')).status,503);
  const oversized=HEADER+'\n'+Array.from({length:38000},(_,i)=>make('over-limit-'+i)).join('\n')+'\n';
  assert(oversized.length>newLimit);
  assert.equal((await probe(new Response(oversized),'/api/question-catalog.json')).status,503);
  assert.equal((await probe(new Response(oversized),'/study.html')).status,503);
});

test('explicit new social unit aliases preserve existing links and unknown broad units',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay };').toString('base64'));
 const q=(field_name,topic_name,id='new-social-alias')=>({subject:'社会',id,field_name,topic_name});
 const cases=[
  ['歴史','ヨーロッパの変化と大航海時代','近世','ヨーロッパの変化と大航海時代'],
  ['地理','地図・縮尺','世界と日本の姿','地球儀と地図'],
  ['地理','日本の位置と領域','世界と日本の姿','日本の位置と領域'],
  ['地理','世界の姿','世界と日本の姿','世界の姿'],
  ['地理','世界の気候','世界の気候と生活','世界の気候'],
  ['地理','アジア州','世界の諸地域','アジア'],
  ['地理','ヨーロッパ州','世界の諸地域','ヨーロッパ'],
  ['地理','北海道地方','日本の諸地域','北海道'],
  ['地理','アフリカ州','世界の諸地域','アフリカ']
 ];
 for(const [f,u,c,s] of cases)assert.deepEqual(api.socialDisplay(q(f,u)),{display_chapter:c,display_section:s});
 for(let i=19;i<=24;i++)assert.deepEqual(api.socialDisplay(q('歴史','近世','SC-SOC-HIS-EXT-'+String(i).padStart(6,'0'))),{display_chapter:'近世',display_section:'ヨーロッパの変化と大航海時代'});
 assert.deepEqual(api.socialDisplay(q('地理','世界','SC-SOC-GEO-000038')),{display_chapter:'世界と日本の姿',display_section:'緯度・経度と時差'});// 2026-12-23 オウル確認で振り分け
 assert.deepEqual(api.socialDisplay(q('歴史','近世')),{display_chapter:'その他（分類確認中）',display_section:''});
 assert.deepEqual(api.socialDisplay(q('地理','中国・四国地方')),{display_chapter:'日本の諸地域',display_section:'中国・四国地方'});
 assert.deepEqual(api.socialDisplay(q('公民','国際・社会')),{display_chapter:'その他（分類確認中）',display_section:''});
 assert.deepEqual(api.socialDisplay(q('歴史','江戸時代','SC-SOC-HIS-GAP10-000001')),{display_chapter:'原始・古代',display_section:'奈良時代'});
});

test('combined Chugoku Shikoku section counts each ID once and preserves old links',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay };').toString('base64'));
 const vm=await import('node:vm'),ctx=vm.createContext({});
 vm.runInContext(src.split('// BEGIN SOCIAL SECTION MODEL')[1].split('// END SOCIAL SECTION MODEL')[0],ctx);
 vm.runInContext(src.slice(src.indexOf('  function selectedRangeMatch('),src.indexOf('  const params=new URLSearchParams(location.search);')),ctx);
 // SC-SOC-GEO-GAP18-000034（瀬戸内海）は、2026-12-23 のオウル確認で「日本の位置と領域」へ振り分けた。
 const legacy={"SC-SOC-GEO-GAP13-000014":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000012":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000014":["日本の諸地域","四国地方"],"SC-SOC-GEO-GAP18-000044":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000015":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000006":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000009":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000010":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000011":["日本の諸地域","四国地方"],"SC-SOC-GEO-000310":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000059":["日本の諸地域","中国地方"],"SC-SOC-GEO-GAP16-000007":["日本の諸地域","四国地方"],"SC-SOC-GEO-GAP16-000006":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000008":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000013":["日本の諸地域","四国地方"]};
 const ids=[...Object.keys(legacy),...Array.from({length:14},(_,i)=>'SHR-HS-GEO-20261205-CSK-'+String(i+1).padStart(3,'0'))];
 ctx.pool=ids.map(id=>({id,subject:'社会',field_name:'地理',topic_name:'中国・四国地方',...api.socialDisplay({id,subject:'社会',field_name:'地理',topic_name:'中国・四国地方'})}));
 assert.equal(new Set(ids).size,29);
 assert.equal(vm.runInContext('sectionGroups(pool,["日本の諸地域"])[0][1][0][1]',ctx),29);
 for(const [id,section] of Object.entries(legacy)){
   ctx.item=ctx.pool.find(q=>q.id===id);ctx.oldSection=section;
   assert.equal(vm.runInContext('socialRangeMatch(item,[JSON.stringify(oldSection)],[],"all")',ctx),true);
   assert.equal(vm.runInContext('selectedRangeMatch(item,[["地理",...oldSection]])',ctx),true);
 }
 assert.equal(vm.runInContext('pool.filter(q=>selectedRangeMatch(q,[["地理","日本の諸地域","中国・四国地方"]])).length',ctx),29);
 assert.equal(vm.runInContext('pool.filter(q=>selectedRangeMatch(q,[["地理","日本の諸地域","中国地方"]])).length',ctx),7);
 assert.equal(vm.runInContext('pool.filter(q=>selectedRangeMatch(q,[["地理","日本の諸地域","四国地方"]])).length',ctx),7);
 assert.equal(vm.runInContext('pool.filter(q=>selectedRangeMatch(q,[["地理","日本の地域的特色","自然環境"]])).length',ctx),1);
 assert.equal(vm.runInContext('pool.filter(q=>selectedRangeMatch(q,[["地理","日本の諸地域","中国地方"],["地理","日本の諸地域","中国・四国地方"]])).length',ctx),29);
});

test('reviewed civic disaster preparedness IDs belong to natural disaster preparedness',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay };').toString('base64'));
 for(const id of ["SC-SOC-CIV-GAP15-000054","SC-SOC-CIV-GAP15-000055","SC-SOC-CIV-GAP15-000056"])assert.deepEqual(api.socialDisplay({id,subject:'社会',field_name:'公民',topic_name:'国際・社会'}),{display_chapter:'日本の地域的特色',display_section:'自然災害・防災'});// 2026-12-23 オウル確認で SOC-011 へ振り分け
 assert.deepEqual(api.socialDisplay({id:'other-civic-id',subject:'社会',field_name:'公民',topic_name:'国際・社会'}),{display_chapter:'その他（分類確認中）',display_section:''});
});


test('Japanese display aliases preserve raw catalog and approved payload',async()=>{
  const rows=[
    ['SC-JPN-GAP46-000055','1','国語','中1','ことわざ','意味・用法','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'],
    ['SC-JPN-CLS-000025','1','国語','中1','古典','古文・漢文','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'],
    ['test-english','1','英語','中1','文法','過去形','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org']
  ];
  const csv=HEADER+'\n'+rows.map(r=>r.join(',')).join('\n')+'\n';
  const raw=await (await probe(new Response(csv),'/api/question-catalog.json')).json();
  const display=await (await probe(new Response(csv),'/api/question-catalog.json?display=1')).json();
  assert.deepEqual(raw.questions[0],{id:rows[0][0],subject:'国語',major:'ことわざ',minor:'意味・用法'});
  assert.deepEqual(display.questions[0],{...raw.questions[0],display_major:'語彙',display_minor:'ことわざ'});
  assert.deepEqual(display.questions[1],{...raw.questions[1],display_major:'古典',display_minor:'古語・歴史的仮名遣い'});
  assert.deepEqual(display.questions[2],raw.questions[2]);
  const vm=await import('node:vm');
  const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { approvedOnlyHtml, parsePublicCsv };').toString('base64'));
  const html=api.approvedOnlyHtml(api.parsePublicCsv(csv));
  for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
});

test('Japanese v2 has 187 unique reviewed IDs and keeps v1 catalog and approved raw identity',async()=>{
  const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { japaneseDisplay,JPN_V2_IDS };').toString('base64'));
  const counts={};for(const pair of Object.values(api.JPN_V2_IDS)){const key=pair.join('/');counts[key]=(counts[key]||0)+1;}
  assert.equal(Object.keys(api.JPN_V2_IDS).length,187);
  for(const [id,minor] of [['SC-JPN-YOJ-20261206-F01','四字熟語・実践'],['SC-JPN-YOJ-20261206-F02','四字熟語・意味'],['SC-JPN-YOJ-20261206-F03','四字熟語・実践'],['SC-JPN-YOJ-20261206-F04','四字熟語・意味']]){
    const q={id,subject:'国語',field_name:'語彙',topic_name:'四字熟語'};
    assert.deepEqual(api.japaneseDisplay(q,1),{display_major:'語彙',display_minor:'四字熟語'});
    assert.deepEqual(api.japaneseDisplay(q,2),{display_major:'語彙',display_minor:minor,legacy_display_major:'語彙',legacy_display_minor:'四字熟語'});
    assert.equal(q.topic_name,'四字熟語');
  }
  assert.deepEqual(counts,{'漢字/熟語の読み':58,'漢字/文脈で読む漢字':39,'語彙/故事成語':1,'語彙/四字熟語・意味':47,'語彙/四字熟語・実践':42});
  const row=['SC-JPN-YOJ-000001','1','国語','中1','語彙','四字熟語','4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const csv=HEADER+'\n'+row+'\n';
  const raw=await probe(new Response(csv),'/api/question-catalog.json');
  const v1=await probe(new Response(csv),'/api/question-catalog.json?display=1');
  const v2=await probe(new Response(csv),'/api/question-catalog.json?display=2');
  const original={id:'SC-JPN-YOJ-000001',subject:'国語',major:'語彙',minor:'四字熟語'};
  assert.deepEqual((await raw.json()).questions,[original]);
  assert.deepEqual((await v1.json()).questions,[{...original,display_major:'語彙',display_minor:'四字熟語'}]);
  assert.deepEqual((await v2.json()).questions,[{...original,display_major:'語彙',display_minor:'四字熟語・意味',legacy_display_major:'語彙',legacy_display_minor:'四字熟語'}]);
  assert.deepEqual(api.japaneseDisplay({subject:'数学',id:original.id}),{});
});


test('reviewed seven social aliases classify new IDs and preserve ID overrides',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay };').toString('base64'));
 const cases=[
 ['公民','国民生活と財政','経済と生活','財政と租税'],
 ['公民','社会保障と労働','経済と生活','社会保障と労働'],
 ['公民','国際協力','国際社会','国際協力'],
 ['公民','国際社会の仕組み','国際社会','国際社会の仕組み'],
 ['公民','地球規模の課題','持続可能な社会','地球規模の課題'],
 ['地理','自然環境','日本の地域的特色','自然環境'],
 ['地理','産業','日本の地域的特色','産業']
 ];
 for(const [field_name,topic_name,display_chapter,display_section] of cases){
   assert.deepEqual(api.socialDisplay({id:'new-reviewed-unit',subject:'社会',field_name,topic_name}),{display_chapter,display_section});
 }
 assert.deepEqual(api.socialDisplay({id:'SC-SOC-GEO-GAP18-000049',subject:'社会',field_name:'地理',topic_name:'産業'}),{display_chapter:'日本の諸地域',display_section:'九州地方'});
 assert.deepEqual(api.socialDisplay({id:'unknown-unit',subject:'社会',field_name:'地理',topic_name:'世界'}),{display_chapter:'その他（分類確認中）',display_section:''});
});


test('fully empty export records never become phantom approved IDs',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { parsePublicCsv, parsePublicRows };').toString('base64'));
 const make=id=>[id,'1','社会','中1','歴史','縄文時代','4択','検証問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
 const csv=HEADER+'\n'+make('empty-row-before')+'\n'+','.repeat(14)+'\n'+make('empty-row-after')+'\n'+Array(15).fill('""').join(',')+'\n';
 const response=await probe(new Response(csv,{status:200}));
 assert.equal(response.status,200);
 const clean=await response.text();
 assert.equal(api.parsePublicRows(clean).hasEmptyRecord,false);
 const ids=api.parsePublicCsv(clean).map(q=>q.id);
 assert.deepEqual(ids,['empty-row-before','empty-row-after']);
 assert.equal(clean.split('\n').filter(Boolean).length,3);
 const catalog=await probe(new Response(csv),'/api/question-catalog.json?display=1');
 assert.deepEqual((await catalog.json()).questions.map(q=>q.id),ids);
 const quiz=await probe(new Response(csv),'/study.html');
 const html=await quiz.text();
 for(const id of ids)assert(html.includes('"id":"'+id+'"'));
 assert.throws(()=>api.parsePublicCsv(HEADER+'\n'+make('')+'\n'),/Bad public question/);
});


test('reviewed geography consolidation removes sparse display sections while retaining old ranges',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay };').toString('base64'));
 const vm=await import('node:vm'),ctx=vm.createContext({});
 vm.runInContext(src.split('// BEGIN SOCIAL SECTION MODEL')[1].split('// END SOCIAL SECTION MODEL')[0],ctx);
 vm.runInContext(src.slice(src.indexOf('  function selectedRangeMatch('),src.indexOf('  const params=new URLSearchParams(location.search);')),ctx);
 const cases=[
 ['SC-SOC-GAP49-000007','中国',['日本の諸地域','中国地方'],['日本の諸地域','中国・四国地方']],
 ['SC-SOC-GEO-GAP16-000009','沖縄地方',['日本の諸地域','沖縄地方'],['日本の諸地域','九州地方']],
 ['SC-SOC-GAP49-000017','九州・沖縄',['日本の諸地域','沖縄地方'],['日本の諸地域','九州地方']]
 ];
 // 2026-12-23 オウル確認：SOC-004（世界の生活・気候・宗教）へ振り分けた。
 assert.deepEqual(api.socialDisplay({id:'SC-SOC-GEO-000064',subject:'社会',field_name:'地理',topic_name:'世界'}),{display_chapter:'世界の気候と生活',display_section:'世界の気候'});
 for(const [id,topic_name,oldSection,newSection] of cases){
   const q={id,subject:'社会',field_name:'地理',topic_name};
   const display=api.socialDisplay(q);
   assert.deepEqual(display,{display_chapter:newSection[0],display_section:newSection[1]});
   ctx.item={...q,...display};ctx.oldSection=oldSection;ctx.newSection=newSection;
   assert.equal(vm.runInContext('selectedRangeMatch(item,[["地理",...oldSection]])',ctx),true);
   assert.equal(vm.runInContext('selectedRangeMatch(item,[["地理",...newSection]])',ctx),true);
   assert.equal(vm.runInContext('socialRangeMatch(item,[JSON.stringify(oldSection)],[],"all")',ctx),true);
   assert.equal(vm.runInContext('socialRangeMatch(item,[JSON.stringify(newSection)],[],"all")',ctx),true);
 }
 // 2026-12-23 オウル確認：日本の人口の問題なので、正式単元「人口」へ振り分けた。
 assert.deepEqual(api.socialDisplay({id:'SC-SOC-GEO-000244',subject:'社会',field_name:'地理',topic_name:'世界'}),{display_chapter:'日本の地域的特色',display_section:'人口・都市'});
 for(const [topic_name,section] of [['中国地方','中国・四国地方'],['四国地方','中国・四国地方'],['沖縄地方','九州地方']]){
   assert.deepEqual(api.socialDisplay({id:'new-regional-question',subject:'社会',field_name:'地理',topic_name}),{display_chapter:'日本の諸地域',display_section:section});
 }
});


test('ritsuryo theme rename preserves former Asuka-Nara learning links',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay };').toString('base64'));
 const vm=await import('node:vm'),ctx=vm.createContext({});
 vm.runInContext(src.split('// BEGIN SOCIAL SECTION MODEL')[1].split('// END SOCIAL SECTION MODEL')[0],ctx);
 vm.runInContext(src.slice(src.indexOf('  function selectedRangeMatch('),src.indexOf('  const params=new URLSearchParams(location.search);')),ctx);
 for(const [id,topic_name] of [['SC-SOC-HIS-000024','古代'],['SC-SOC-HIS-GAP10-000003','律令・軍事'],['new-old-label','飛鳥〜奈良時代'],['new-new-label','律令国家の成立と大陸交流']]){
   const q={id,subject:'社会',field_name:'歴史',topic_name};
   const display=api.socialDisplay(q);
   assert.deepEqual(display,{display_chapter:'原始・古代',display_section:'律令国家の成立と大陸交流'});
   ctx.item={...q,...display};
   for(const section of ['飛鳥〜奈良時代','律令国家の成立と大陸交流']){
     ctx.path=['歴史','原始・古代',section];ctx.section=['原始・古代',section];
     assert.equal(vm.runInContext('selectedRangeMatch(item,[path])',ctx),true);
     assert.equal(vm.runInContext('socialRangeMatch(item,[JSON.stringify(section)],[],"all")',ctx),true);
   }
 }
 for(const section of ['飛鳥時代','奈良時代'])assert.deepEqual(api.socialDisplay({id:'new-era',subject:'社会',field_name:'歴史',topic_name:section}),{display_chapter:'原始・古代',display_section:section});
});


test('Showa sections separate reviewed prewar questions and preserve old study links',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay };').toString('base64'));
 const vm=await import('node:vm'),ctx=vm.createContext({});
 vm.runInContext(src.split('// BEGIN SOCIAL SECTION MODEL')[1].split('// END SOCIAL SECTION MODEL')[0],ctx);
 vm.runInContext(src.slice(src.indexOf('  function selectedRangeMatch('),src.indexOf('  const params=new URLSearchParams(location.search);')),ctx);
 const chapter='二つの世界大戦',pre='世界恐慌と戦争への道',war='日中戦争と第二次世界大戦';
 const cases=[
 ...[1,2,3,4,5,8,9,10,15,20].map(n=>['SHR-HS-HIS-20261129-SHO-'+String(n).padStart(3,'0'),'昭和戦前・戦中',pre,'昭和戦前・戦中']),
 ['SHR-HS-HIS-20261129-SHO-006','昭和戦前・戦中',war,'昭和戦前・戦中'],
 ['SC-SOC-HIS-000126','古代',pre,'昭和戦前'],
 ['new-pre','昭和戦前',pre,'昭和戦前'],
 ['new-war','昭和戦前・戦中',war,'昭和戦前・戦中'],
 ['new-pre-label',pre,pre,'昭和戦前'],
 ['new-war-label',war,war,'昭和戦前・戦中']
 ];
 for(const [id,topic_name,section,legacy] of cases){
   const q={id,subject:'社会',field_name:'歴史',topic_name};
   const display=api.socialDisplay(q);
   assert.deepEqual(display,{display_chapter:chapter,display_section:section});
   ctx.item={...q,...display};
   for(const label of [section,legacy]){
     ctx.path=['歴史',chapter,label];ctx.section=[chapter,label];
     assert.equal(vm.runInContext('selectedRangeMatch(item,[path])',ctx),true);
     assert.equal(vm.runInContext('socialRangeMatch(item,[JSON.stringify(section)],[],"all")',ctx),true);
   }
 }
});


test('exact unit feed returns only the requested approved raw unit and keeps existing routes unchanged',async()=>{
  const make=(id,subject,grade,major,minor)=>[id,'1',subject,grade,major,minor,'4択','問題','正解','誤答1','誤答2','誤答3','A','説明','https://example.org'].join(',');
  const csv=HEADER+'\n'+[
    make('unit-1','社会','中1','歴史','旧石器時代'),
    make('unit-2','社会','中1','歴史','旧石器時代'),
    make('unit-3','社会','中1','歴史','縄文時代'),
    make('unit-4','社会','中2','歴史','旧石器時代'),
    make('unit-5','理科','中1','生物','植物')
  ].join('\n')+'\n';
  const query=new URLSearchParams({subject:'社会',grade:'中1',major:'歴史',minor:'旧石器時代'});
  const res=await probe(new Response(csv),'/api/unit-questions.json?'+query);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.equal(new URL(lastUpstreamUrl).searchParams.get('gid'),'343531822');
  const data=await res.json();
  assert.equal(data.schema,1);
  assert.deepEqual(data.questions.map(q=>q.id),['unit-1','unit-2']);
  assert.equal(data.questions[0].answer,'正解');
  assert.equal(data.questions[0].ex,'説明');
  const catalog=await probe(new Response(csv),'/api/question-catalog.json');
  assert.equal((await catalog.json()).questions.length,5);
  const study=await probe(new Response(csv),'/study.html');
  assert.equal(study.status,200);
  assert.match(await study.text(),/unit-5/);
  query.set('minor','存在しない単元');
  const empty=await probe(new Response(csv),'/api/unit-questions.json?'+query);
  assert.equal(empty.status,200);
  assert.deepEqual((await empty.json()).questions,[]);
});
test('exact unit feed rejects missing or ambiguous scopes without upstream access',async()=>{
  const query=new URLSearchParams({subject:'社会',grade:'中1',major:'歴史',minor:'旧石器時代'});
  const original=globalThis.fetch;
  let calls=0;
  globalThis.fetch=async()=>{calls++;throw Error('unexpected fetch')};
  try{
    for(const path of ['/api/unit-questions.json','/api/unit-questions.json?'+query+'&minor=other']){
      const res=await worker.fetch(new Request('https://study.example'+path),env);
      assert.equal(res.status,400);
    }
    assert.equal(calls,0);
  }finally{globalThis.fetch=original}
});
test('exact unit feed fails closed even when the invalid row is outside the requested scope',async()=>{
  const query=new URLSearchParams({subject:'社会',grade:'中1',major:'歴史',minor:'旧石器時代'});
  const row=['unit-1','1','社会','中1','歴史','旧石器時代','4択','問題','正解','誤答1','誤答2','誤答3','A','説明','https://example.org'].join(',');
  const invalid=['unit-2','1','理科','中1','生物','植物','4択','問題','正解','誤答1','誤答2','誤答3','A','','https://example.org'].join(',');
  const path='/api/unit-questions.json?'+query;
  for(const response of [new Response(HEADER+'\n'+row+'\n'+invalid+'\n'),new Response(HEADER+'\n'+row+'\n'+row+'\n'),new Response('denied',{status:403}),new Response('x'.repeat(4*1024*1024+1))]){
    const res=await probe(response,path);
    assert.equal(res.status,503);
    assert.deepEqual(await res.json(),{error:'Published unit unavailable'});
  }
});


test('opt-in scoped study preserves exact question data and reduces HTML payload without altering default routes',async()=>{
  const make=(id,subject,grade,major,minor)=>[id,'1',subject,grade,major,minor,'4択','問題','正解','誤答1','誤答2','誤答3','A','説明'.repeat(60),'https://example.org'].join(',');
  const rows=[...Array.from({length:30},(_,i)=>make('scope-unit-'+i,'社会','中1','歴史','旧石器時代')),
    ...Array.from({length:170},(_,i)=>make('scope-other-social-'+i,'社会','中2','歴史','旧石器時代')),
    ...Array.from({length:800},(_,i)=>make('scope-other-'+i,'理科','中1','生物','植物'))];
  const csv=HEADER+'\n'+rows.join('\n')+'\n';
  const base=new URLSearchParams({subject:'社会',major:'歴史',unit:'旧石器時代',count:'all',mode:'normal'});
  const get=async params=>{const res=await probe(new Response(csv),'/study.html?'+params);assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');const html=await res.text();const match=html.match(/const questions=(\[.*?\]);const socialOrder=/s);assert.ok(match);return {html,questions:JSON.parse(match[1])}};
  const full=await get(base);
  const subject=await get(new URLSearchParams({...Object.fromEntries(base),scope_preview:'subject'}));
  const unit=await get(new URLSearchParams({...Object.fromEntries(base),scope_preview:'unit',grade:'中1'}));
  assert.equal(full.questions.length,1000);
  assert.deepEqual(subject.questions,full.questions.filter(q=>q.subject==='社会'));
  assert.deepEqual(unit.questions,full.questions.filter(q=>q.subject==='社会'&&q.grade==='中1'&&q.field_name==='歴史'&&q.topic_name==='旧石器時代'));
  assert.equal(unit.questions.length,30);
  assert(Buffer.byteLength(unit.html)<Buffer.byteLength(full.html)*0.25);
  assert(Buffer.byteLength(subject.html)<Buffer.byteLength(full.html)*0.5);
  for(const result of [full,subject,unit]){
    assert.match(result.html,/shirunoera\.learning\.v1/);
    assert.match(result.html,/shirunoera\.bookmarks\.v1/);
    assert.match(result.html,/id="skip-question"/);
    assert.match(result.html,/id="review-wrong"/);
  }
  assert.match(unit.html,/params\.has\("scope_preview"\)/);
  const api=await probe(new Response(csv),'/api/unit-questions.json?'+new URLSearchParams({subject:'社会',grade:'中1',major:'歴史',minor:'旧石器時代'}));
  // 解説はページ末尾に分けて送る（2026-12-20 軽量化）。本文データは解説を除いて一致し、解説は同じ順番で届く。
  const apiQuestions=(await api.json()).questions;
  assert.deepEqual(apiQuestions.map(({ex,...q})=>q),unit.questions);
  const tail=unit.html.match(/<script>window\.__shirunoeraExplanations\((\[[\s\S]*?\])\)<\/script><\/body>/);
  assert.ok(tail);
  assert.deepEqual(JSON.parse(tail[1]),apiQuestions.map(q=>q.ex));
  assert.equal(unit.questions.some(q=>'ex' in q),false);
});
test('scoped study fails closed for invalid scopes and invalid unrelated rows',async()=>{
  const base=new URLSearchParams({subject:'社会',major:'歴史',unit:'旧石器時代',scope_preview:'unit',grade:'中1'});
  const row=['scope-good','1','社会','中1','歴史','旧石器時代','4択','問題','正解','誤答1','誤答2','誤答3','A','説明','https://example.org'].join(',');
  const invalid=['scope-bad','1','理科','中1','生物','植物','4択','問題','正解','誤答1','誤答2','誤答3','A','','https://example.org'].join(',');
  for(const query of ['scope_preview=unit','scope_preview=unknown&subject=社会',base+'&range=%5B%5D',base+'&grade=中2']){
    const result=await probe(new Response(HEADER+'\n'+row+'\n'),'/study.html?'+query);
    assert.equal(result.status,400);
  }
  const missing=new URLSearchParams(base);missing.set('unit','存在しない単元');
  assert.equal((await probe(new Response(HEADER+'\n'+row+'\n'),'/study.html?'+missing)).status,404);
  assert.equal((await probe(new Response(HEADER+'\n'+row+'\n'+invalid+'\n'),'/study.html?'+base)).status,503);
});


test('configured normal navigation scopes all five subjects without changing question metadata or collecting traffic',async()=>{
  const subjects=['国語','数学','英語','理科','社会'];
  const csv=HEADER+'\n'+subjects.flatMap((subject,i)=>[1,2].map(n=>[
    'configured-'+i+'-'+n,'1',subject,'中1',subject==='社会'?'歴史':'分野',subject==='社会'?'旧石器時代':'単元'+n,'4択','問題','正解','誤答1','誤答2','誤答3','A','説明','https://example.org'
  ].join(','))).join('\n')+'\n';
  const data=async qs=>{
    const res=await probe(new Response(csv),'/study.html?'+qs);
    assert.equal(res.status,200);
    const html=await res.text(),match=html.match(/const questions=(\[.*?\]);const socialOrder=/s);
    assert(match);return JSON.parse(match[1]);
  };
  const full=await data('');
  assert.equal(full.length,10);
  for(const subject of subjects){
    const qs=new URLSearchParams({subject,from:'configure',major:'all',unit:'all',count:'all',mode:'normal'});
    qs.append('range',JSON.stringify(['分野','単元1']));
    assert.deepEqual(await data(qs),full.filter(q=>q.subject===subject));
  }
  for(const qs of ['subject=社会','subject=社会&from=configure&from=other','subject=社会&subject=理科&from=configure','subject=unknown&from=configure']){
    assert.deepEqual(await data(qs),full);
  }
  const original=globalThis.fetch,points=[];
  try{
    globalThis.fetch=async()=>new Response(csv);
    const query=new URLSearchParams({subject:'英語',from:'configure',count:'all'});
    const request=()=>new Request('https://study.example/study.html?'+query);
    const binding={...env,TRAFFIC_ANALYTICS:{writeDataPoint:p=>points.push(p)}};
    assert.equal((await worker.fetch(request(),binding)).status,200);
    assert.equal(points.length,0);
    query.set('scope_preview','subject');
    assert.equal((await worker.fetch(request(),binding)).status,200);
    assert.equal(points.length,0);
    globalThis.fetch=async()=>new Response(csv+csv.split('\n')[1]+'\n');
    query.delete('scope_preview');
    assert.equal((await worker.fetch(request(),binding)).status,503);
    assert.equal(points.length,0);
  }finally{globalThis.fetch=original}
});


test('lesson counts match existing display catalog exactly with no question IDs',async()=>{
 const make=(id,subject,major,minor)=>[id,'1',subject,'中1',major,minor,'4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
 const csv=HEADER+'\n'+[make('counts-1','社会','歴史','旧石器時代'),make('counts-2','社会','歴史','旧石器時代'),make('counts-3','社会','歴史','縄文時代'),make('counts-4','社会','地理','九州地方'),make('counts-5','英語','文法','過去形')].join('\n')+'\n';
 const catalog=await (await probe(new Response(csv),'/api/question-catalog.json?display=1')).json();
 const expected=new Map();
 for(const q of catalog.questions){if(q.subject==='社会'&&q.major==='歴史'&&q.display_chapter?.trim()&&q.display_section?.trim()){const key=JSON.stringify([q.major,q.display_chapter,q.display_section]);expected.set(key,(expected.get(key)||0)+1)}}
 const res=await probe(new Response(csv),'/api/lesson-counts.json');
 assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
 const actual=await res.json();
 assert.deepEqual(actual,{schema:1,counts:[...expected].map(([key,count])=>({path:JSON.parse(key),count}))});
 assert.equal(actual.counts.reduce((n,x)=>n+x.count,0),3);
 assert(!JSON.stringify(actual).includes('counts-1'));
 const empty=await probe(new Response(HEADER+'\n'),'/api/lesson-counts.json');assert.deepEqual(await empty.json(),{schema:1,counts:[]});
 const broken=csv+make('counts-5','英語','文法','過去形')+'\n';
 assert.equal((await probe(new Response(broken),'/api/lesson-counts.json')).status,503);
 assert.equal((await probe(new Response('unavailable',{status:503}),'/api/lesson-counts.json')).status,503);
 assert.equal((await probe(new Response('x'.repeat(4*1024*1024+1)),'/api/lesson-counts.json')).status,503);
});


test('fixed Japanese reading sets preserve exactly 30 approved IDs each and fail closed',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { JPN_READING_SETS, japaneseReadingSet };').toString('base64'));
 const sets=api.JPN_READING_SETS,ids=Object.values(sets).flat();assert.equal(ids.length,60);assert.equal(new Set(ids).size,60);
 const approved=ids.map(id=>({id,subject:'国語',field_name:'漢字',topic_name:'熟語の読み'}));
 const params=new URLSearchParams({subject:'国語',classification:'jp-v2',from:'configure',mode:'normal',count:'all',range:JSON.stringify(['漢字','熟語の読み'])});
 for(const [id,members] of Object.entries(sets)){params.set('practice_set',id);assert.deepEqual(api.japaneseReadingSet(params,approved).map(q=>q.id),members);assert.deepEqual(api.japaneseReadingSet(params,approved.filter(q=>q.id!==members[0])),[]);assert.deepEqual(api.japaneseReadingSet(params,approved.map(q=>q.id===members[0]?{...q,subject:'数学'}:q)),[]);}
 params.set('practice_set','unknown');assert.throws(()=>api.japaneseReadingSet(params,approved));params.set('practice_set','JPN-READ-SET-1');params.append('practice_set','JPN-READ-SET-2');assert.throws(()=>api.japaneseReadingSet(params,approved));
});


// Frozen pre-optimization parser: compare the full approved-only contract, including malformed input.
test('optimized parser exactly matches pre-optimization parsing and validation',async()=>{
  const {parsePublicRows:nextRows,parsePublicCsv:nextCsv}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { parsePublicRows, parsePublicCsv };').toString('base64'));
  const PUBLIC_HEADER=HEADER;
function parsePublicRows(csv) {
  const rows = [], row = []; let cell = "", quoted = false, hasEmptyRecord = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c === '"' && csv[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') {
      if (cell) throw Error("Invalid CSV quote");
      quoted = true;
    } else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && csv[i + 1] === "\n") i++;
      row.push(cell); if (row.some(x => x !== "")) rows.push(row.slice()); else if (row.length > 1) hasEmptyRecord = true;
      row.length = 0; cell = "";
    } else cell += c;
  }
  if (quoted) throw Error("Unclosed CSV quote");
  row.push(cell); if (row.some(x => x !== "")) rows.push(row); else if (row.length > 1) hasEmptyRecord = true;
  const legacy = PUBLIC_HEADER.split(",");
  if (!rows.length) throw Error("Unexpected public schema");
  const actual = rows[0].map((v,i)=>i===0?v.replace(/^\uFEFF/,""):v);
  const hasPriority = actual.length===legacy.length+1 && actual[legacy.length]==="priority";
  const header = hasPriority ? [...legacy,"priority"] : legacy;
  if (actual.length!==header.length || actual.some((v,i)=>v!==header[i])) throw Error("Unexpected public schema");
  if(rows.slice(1).some(cells=>cells.length!==header.length)) throw Error("Bad public question row");
  return {header, rows:rows.slice(1), hasPriority, hasEmptyRecord};
}
function parsePublicCsv(csv) {
  const parsed=parsePublicRows(csv);
  const {header, rows}=parsed;
  const ids = new Set();
  return rows.map(cells => {
    if (cells.length !== header.length) throw Error("Bad public question row");
    const q = Object.fromEntries(header.map((key,i) => [key,cells[i]]));
    if (!q.question_id || ids.has(q.question_id) || !q.question_text || !q.subject || !q.grade || !q.unit_major || !q.unit_minor) throw Error("Bad public question");
    ids.add(q.question_id);
    const options = [q.choice_a,q.choice_b,q.choice_c,q.choice_d];
    const key = q.correct_answer.trim().toUpperCase();
    const at = ["A","B","C","D"].indexOf(key);
    const answer = at >= 0 ? options[at] : q.correct_answer;
    if (options.some(x=>!x || !x.trim()) || new Set(options.map(x=>x.trim())).size !== 4 || options.filter(x=>x.trim()===answer.trim()).length !== 1 || !q.source_url.trim() || !q.explanation.trim() || q.question_type !== "4択") throw Error("Bad public answer or missing audit fields");
    // Grade ranges are valid in the publication schema. Do not infer a period from a range.
    const history = q.subject === "社会" && q.unit_major === "歴史";
    const rangeGrade = q.grade === "中1〜中3";
    const period = rangeGrade ? (["古代","中世","近現代"].includes(q.unit_minor) ? q.unit_minor : null) : (q.grade === "中1" ? "古代" : q.grade === "中2" ? "中世" : q.grade === "中3" ? "近現代" : null);
    const socialUnit = history ? (period === "古代" ? "SC-SOC-G1-ANC" : period === "中世" ? "SC-SOC-G2-MED" : period === "近現代" ? "SC-SOC-G3-MOD" : null) : null;
    if (history && !socialUnit && !rangeGrade) throw Error("Unmapped published history grade");
    return { id:q.question_id, subject:q.subject, grade:q.grade,
      unit:q.unit_major === "歴史" ? (period ? "歴史・" + period : "歴史") : q.unit_major,
      unit_id: socialUnit || undefined,
      field_name:q.unit_major, topic_name:q.unit_minor, q:q.question_text,
      answer, options, ex:q.explanation, priority:/^[123]$/.test(q.priority??"")?Number(q.priority):null };
  });
}

  const escape=v=>'"'+String(v).replaceAll('"','""')+'"';
  const row=(id,subject='国語',priority=false)=>[id,'1',subject,'中1','基本','単元','4択','問,「引用」\r\n"文"😀','正答','誤答1','誤答2','誤答3','A','根拠\r\n説明','https://example.org',...(priority?['2']:[])];
  const line=(cells)=>cells.map(escape).join(',');
  const outcome=(fn,input)=>{try{return {value:fn(input)}}catch(e){return {error:e.message}}};
  const check=input=>{
    assert.deepEqual(outcome(nextRows,input),outcome(parsePublicRows,input));
    assert.deepEqual(outcome(nextCsv,input),outcome(parsePublicCsv,input));
  };
  for(const eol of ['\n','\r\n','\r']){
    const full=HEADER+eol+line(row('one'))+eol+line(row('two','数学'))+eol;
    for(const s of [full,'\uFEFF'+full,full+','.repeat(14)+eol,full+line(row('one'))+eol,full+'"',full+'extra'+eol,HEADER+eol,HEADER+',priority'+eol+line(row('p','英語',true))+eol,HEADER+eol+line(row('bad').map((v,i)=>i===12?'Z':v))+eol])check(s);
  }
  // Exhaustive small quote/comma/newline inputs embedded into an otherwise valid header.
  const chars=['a','"',',','\r','\n','😀'];let variants=[''];
  for(let k=0;k<4;k++){variants=variants.flatMap(s=>chars.map(c=>s+c));for(const s of variants)check(HEADER+'\n'+s);}
  const subjects=['国語','数学','英語','理科','社会'];
  const large=HEADER+',priority\n'+Array.from({length:8000},(_,i)=>line(row('large-'+i,subjects[i%5],true))).join('\n')+'\n';
  check(large);
  assert.equal(nextCsv(large).length,8000);
});


test('Japanese learning priority uses reviewed IDs without publishing missing rows and retains the 15-column feed',async()=>{
  const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { JPN_PUBLIC_PRIORITY, questionPriority, parsePublicCsv, approvedOnlyHtml };').toString('base64'));
  const map=api.JPN_PUBLIC_PRIORITY;
  const ids=Object.keys(map);
  assert.equal(ids.length,1325);
  assert.equal(Object.isFrozen(map),true);
  assert.deepEqual([1,2,3].map(n=>Object.values(map).filter(x=>x===n).length),[304,649,372]);
  const fictionIds=Array.from({length:5},(_,i)=>'SHR-HS-JPN-20261214-NOV-00'+(i+1));
  assert.deepEqual(fictionIds.map(id=>map[id]),[3,2,2,3,2]);
  const argumentIds=Array.from({length:5},(_,i)=>'SHR-HS-JPN-20261214-ARG-00'+(i+1));
  assert.deepEqual(argumentIds.map(id=>map[id]),[3,3,3,2,2]);
  const dataIds=Array.from({length:5},(_,i)=>'SHR-HS-JPN-20261214-DAT-00'+(i+1));
  assert.deepEqual(dataIds.map(id=>map[id]),[3,3,3,2,2]);
  const poetryIds=Array.from({length:5},(_,i)=>'SHR-HS-JPN-20261214-POE-00'+(i+1));
  assert.deepEqual(poetryIds.map(id=>map[id]),[3,3,3,2,3]);
  const idiomIds=['078','081','083','088','090'].map(x=>'SC-JPN-GAP48-000'+x);
  const revisedIds=['SC-JPN-GAP27-000015','SC-JPN-GAP27-000017','SC-JPN-GAP48-000082'];
  assert.deepEqual(idiomIds.map(id=>map[id]),[3,2,2,2,3]);
  assert.deepEqual(revisedIds.map(id=>map[id]),[3,3,3]);
  for(const id of ids){
    const priority=map[id];
    assert([1,2,3].includes(priority));
    assert.equal(api.questionPriority({id,subject:'国語'}),priority);
    assert.equal(api.questionPriority({id,subject:'国語',priority:priority===3?1:3}),priority);
    assert.equal(api.questionPriority({id,subject:'数学'}),null);
  }
  assert.equal(api.questionPriority({id:'JPN-not-in-approved-snapshot',subject:'国語'}),null);
  assert.equal(api.questionPriority({id:'JPN-not-in-approved-snapshot',subject:'国語',priority:3}),3);
  assert.equal(api.questionPriority({id:'SC-SOC-GEO-000015',subject:'社会'}),2);
  const fields=(id,subject)=>[id,'1',subject,'中1','漢字','熟語の読み','4択','問題','正答','誤答1','誤答2','誤答3','A','解説','https://example.org'].join(',');
  const csv=HEADER+'\n'+fields('SC-JPN-KAN-000001','国語')+'\n'+fields('SC-JPN-GRA-000004','国語')+'\n'+fields('JPN-not-in-approved-snapshot','国語')+'\n';
  const raw=await probe(new Response(csv));assert.equal(await raw.text(),csv);
  const catalog=await probe(new Response(csv),'/api/question-catalog.csv');
  assert.equal(catalog.status,200);
  const lines=(await catalog.text()).trim().split('\n');
  assert.equal(lines.length,4,'priority map does not publish absent questions');
  assert([...fictionIds,...idiomIds,...argumentIds,...dataIds,...poetryIds].every(id=>!lines.join('\n').includes(id)),'candidate priority metadata alone cannot publish rows');
  assert.match(lines[1],/,"1"$/);
  assert.match(lines[2],/,"3"$/);
  assert.match(lines[3],/,""$/);
  const questions=api.parsePublicCsv(csv);
  assert.equal(questions.length,3);
  const html=api.approvedOnlyHtml(questions);
  assert(html.includes('学習優先度（暫定）'));
  const embedded=JSON.parse(html.match(/const questions=(\[[\s\S]*?\]);const socialOrder=/)[1]);
  assert.deepEqual(embedded.map(q=>q.priority),[1,3,null]);
  assert.deepEqual(embedded.map(q=>q.answer),['正答','正答','正答']);
  assert.deepEqual(embedded.map(q=>q.id),questions.map(q=>q.id));
  const fictionCsv=HEADER+'\n'+fictionIds.map(id=>fields(id,'国語')).join('\n')+'\n';
  const fictionRaw=await probe(new Response(fictionCsv));assert.equal(await fictionRaw.text(),fictionCsv);
  const fictionEmbedded=JSON.parse(api.approvedOnlyHtml(api.parsePublicCsv(fictionCsv)).match(/const questions=(\[[\s\S]*?\]);const socialOrder=/)[1]);
  assert.deepEqual(fictionEmbedded.map(q=>q.id),fictionIds);
  assert.deepEqual(fictionEmbedded.map(q=>q.priority),[3,2,2,3,2]);
  const idiomCsv=HEADER+'\n'+[...idiomIds,...revisedIds].map(id=>fields(id,'国語')).join('\n')+'\n';
  const idiomRaw=await probe(new Response(idiomCsv));assert.equal(await idiomRaw.text(),idiomCsv);
  const idiomEmbedded=JSON.parse(api.approvedOnlyHtml(api.parsePublicCsv(idiomCsv)).match(/const questions=(\[[\s\S]*?\]);const socialOrder=/)[1]);
  assert.deepEqual(idiomEmbedded.map(q=>q.id),[...idiomIds,...revisedIds]);
  assert.deepEqual(idiomEmbedded.map(q=>q.priority),[3,2,2,2,3,3,3,3]);
  const argumentCsv=HEADER+'\n'+argumentIds.map(id=>fields(id,'国語')).join('\n')+'\n';
  const argumentRaw=await probe(new Response(argumentCsv));assert.equal(await argumentRaw.text(),argumentCsv);
  const argumentEmbedded=JSON.parse(api.approvedOnlyHtml(api.parsePublicCsv(argumentCsv)).match(/const questions=(\[[\s\S]*?\]);const socialOrder=/)[1]);
  assert.deepEqual(argumentEmbedded.map(q=>q.id),argumentIds);
  assert.deepEqual(argumentEmbedded.map(q=>q.priority),[3,3,3,2,2]);
  const dataCsv=HEADER+'\n'+dataIds.map(id=>fields(id,'国語')).join('\n')+'\n';
  const dataRaw=await probe(new Response(dataCsv));assert.equal(await dataRaw.text(),dataCsv);
  const dataEmbedded=JSON.parse(api.approvedOnlyHtml(api.parsePublicCsv(dataCsv)).match(/const questions=(\[[\s\S]*?\]);const socialOrder=/)[1]);
  assert.deepEqual(dataEmbedded.map(q=>q.id),dataIds);
  assert.deepEqual(dataEmbedded.map(q=>q.priority),[3,3,3,2,2]);
  const poetryCsv=HEADER+'\n'+poetryIds.map(id=>fields(id,'国語')).join('\n')+'\n';
  const poetryRaw=await probe(new Response(poetryCsv));assert.equal(await poetryRaw.text(),poetryCsv);
  const poetryEmbedded=JSON.parse(api.approvedOnlyHtml(api.parsePublicCsv(poetryCsv)).match(/const questions=(\[[\s\S]*?\]);const socialOrder=/)[1]);
  assert.deepEqual(poetryEmbedded.map(q=>q.id),poetryIds);
  assert.deepEqual(poetryEmbedded.map(q=>q.priority),[3,3,3,2,3]);
});


// Frozen immediately preceding parser for equivalent output and comparable CPU measurements.
test('structural scan retains approved feed semantics and measures previous parser on a large fixture',async()=>{
  const {parsePublicRows:nextRows,parsePublicCsv:nextCsv}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { parsePublicRows, parsePublicCsv };').toString('base64'));
  const PUBLIC_HEADER=HEADER;
function priorRows(csv) {
  const rows = [], row = []; let cell = "", quoted = false, hasEmptyRecord = false;
  // Scan runs of ordinary characters instead of concatenating one UTF-16 unit at a time.
  const tokens = /[^",\r\n]+|["\r\n,]/g;
  let match;
  while ((match = tokens.exec(csv)) !== null) {
    const c = match[0], i = match.index;
    if (quoted) {
      if (c === '"' && csv[i + 1] === '"') { cell += '"'; tokens.lastIndex++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') {
      if (cell) throw Error("Invalid CSV quote");
      quoted = true;
    } else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && csv[i + 1] === "\n") tokens.lastIndex++;
      row.push(cell); if (row.some(x => x !== "")) rows.push(row.slice()); else if (row.length > 1) hasEmptyRecord = true;
      row.length = 0; cell = "";
    } else cell += c;
  }
  if (quoted) throw Error("Unclosed CSV quote");
  row.push(cell); if (row.some(x => x !== "")) rows.push(row); else if (row.length > 1) hasEmptyRecord = true;
  const legacy = PUBLIC_HEADER.split(",");
  if (!rows.length) throw Error("Unexpected public schema");
  const actual = rows[0].map((v,i)=>i===0?v.replace(/^\uFEFF/,""):v);
  const hasPriority = actual.length===legacy.length+1 && actual[legacy.length]==="priority";
  const header = hasPriority ? [...legacy,"priority"] : legacy;
  if (actual.length!==header.length || actual.some((v,i)=>v!==header[i])) throw Error("Unexpected public schema");
  if(rows.slice(1).some(cells=>cells.length!==header.length)) throw Error("Bad public question row");
  return {header, rows:rows.slice(1), hasPriority, hasEmptyRecord};
}

function priorCsv(csv) {
  const parsed=priorRows(csv);
  const {header, rows}=parsed;
  const ids = new Set();
  return rows.map(cells => {
    if (cells.length !== header.length) throw Error("Bad public question row");
    // Header order has already been strictly validated by parsePublicRows.
    const q = {question_id:cells[0],subject:cells[2],grade:cells[3],unit_major:cells[4],unit_minor:cells[5],question_type:cells[6],question_text:cells[7],choice_a:cells[8],choice_b:cells[9],choice_c:cells[10],choice_d:cells[11],correct_answer:cells[12],explanation:cells[13],source_url:cells[14],priority:cells[15]};
    if (!q.question_id || ids.has(q.question_id) || !q.question_text || !q.subject || !q.grade || !q.unit_major || !q.unit_minor) throw Error("Bad public question");
    ids.add(q.question_id);
    const options = [q.choice_a,q.choice_b,q.choice_c,q.choice_d];
    const key = q.correct_answer.trim().toUpperCase();
    const at = ["A","B","C","D"].indexOf(key);
    const answer = at >= 0 ? options[at] : q.correct_answer;
    if (options.some(x=>!x || !x.trim()) || new Set(options.map(x=>x.trim())).size !== 4 || options.filter(x=>x.trim()===answer.trim()).length !== 1 || !q.source_url.trim() || !q.explanation.trim() || q.question_type !== "4択") throw Error("Bad public answer or missing audit fields");
    // Grade ranges are valid in the publication schema. Do not infer a period from a range.
    const history = q.subject === "社会" && q.unit_major === "歴史";
    const rangeGrade = q.grade === "中1〜中3";
    const period = rangeGrade ? (["古代","中世","近現代"].includes(q.unit_minor) ? q.unit_minor : null) : (q.grade === "中1" ? "古代" : q.grade === "中2" ? "中世" : q.grade === "中3" ? "近現代" : null);
    const socialUnit = history ? (period === "古代" ? "SC-SOC-G1-ANC" : period === "中世" ? "SC-SOC-G2-MED" : period === "近現代" ? "SC-SOC-G3-MOD" : null) : null;
    if (history && !socialUnit && !rangeGrade) throw Error("Unmapped published history grade");
    return { id:q.question_id, subject:q.subject, grade:q.grade,
      unit:q.unit_major === "歴史" ? (period ? "歴史・" + period : "歴史") : q.unit_major,
      unit_id: socialUnit || undefined,
      field_name:q.unit_major, topic_name:q.unit_minor, q:q.question_text,
      answer, options, ex:q.explanation, priority:/^[123]$/.test(q.priority??"")?Number(q.priority):null };
  });
}

  const quote=v=>'"'+String(v).replaceAll('"','""')+'"';
  const base=i=>[String(i),'1',['国語','数学','英語','理科','社会'][i%5],'中1','基礎','単元','4択','【本文】読解の問題, 文章内の「引用」と "引用"\r\n次の行。😀'.repeat(2),' 正答 ','誤答1','誤答2','誤答3','A','解説、根拠を確認する。'.repeat(3),'https://example.org'];
  const csv=HEADER+'\r\n'+Array.from({length:7879},(_,i)=>base(i).map((v,j)=>(i+j)%3===0||/[",\r\n]/.test(v)?quote(v):v).join(',')).join('\r\n')+'\r\n';
  const legacy=priorCsv(csv);
  assert.equal(legacy.length,7879);
  assert.deepEqual(nextRows(csv),priorRows(csv));
  assert.deepEqual(nextCsv(csv),legacy);
  for(const correct of ['A','b',' 正答 ','誤答1','Z','']){
    const cells=base(1);cells[12]=correct;
    const input=HEADER+'\n'+cells.map(quote).join(',');
    const result=fn=>{try{return {value:fn(input)}}catch(e){return {error:e.message}}};
    assert.deepEqual(result(nextCsv),result(priorCsv));
  }
  for(const bad of [[' x ','x'],['','x'],['x','x ']]){
    const cells=base(2);cells[8]=bad[0];cells[9]=bad[1];
    const input=HEADER+'\n'+cells.map(quote).join(',');
    assert.throws(()=>nextCsv(input),/Bad public answer/);
    assert.throws(()=>priorCsv(input),/Bad public answer/);
  }
  const durations=[[],[]],functions=[priorCsv,nextCsv];
  // Both warmed and alternated to reduce run-order bias. Do not make a noisy timing ratio a CI gate.
  for(const fn of functions)fn(csv);
  for(let run=0;run<9;run++)for(const index of (run%2===0?[0,1]:[1,0])){
    const start=performance.now(),rows=functions[index](csv);
    durations[index].push(performance.now()-start);assert.equal(rows.length,7879);
  }
  const median=arr=>arr.slice().sort((a,b)=>a-b)[4];
  const before=median(durations[0]),after=median(durations[1]);
  console.log('Parser benchmark fixture rows',legacy.length,'chars',csv.length,'prior median ms',before.toFixed(2),'new median ms',after.toFixed(2),'ratio',(after/before).toFixed(3));
});


test('study snapshot reuse requires a successful fresh export with exactly the same body',async()=>{
  const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {currentStudyQuestions};').toString('base64'));
  const row=(id,subject='国語',ex='解説',question='問題')=>[id,'1',subject,'中1','基本','単元','4択',question,'正答','誤答1','誤答2','誤答3','A',ex,'https://example.org'].join(',');
  const old=HEADER+'\n'+row('j1')+'\n'+row('j2')+'\n'+row('m1','数学')+'\n';
  const changed=HEADER+'\n'+row('j1','国語','解説','改訂')+'\n'+row('m1','数学')+'\n';
  const broken=changed+row('bad','数学','')+'\n';
  const first=api.currentStudyQuestions(old);
  assert.strictEqual(api.currentStudyQuestions(old),first);
  const second=api.currentStudyQuestions(changed);
  assert.notStrictEqual(second,first);assert.deepEqual(second.map(q=>q.id),['j1','m1']);assert.equal(second[0].q,'改訂');
  assert.throws(()=>api.currentStudyQuestions(broken),/Bad public answer/);
  assert.notStrictEqual(api.currentStudyQuestions(changed),second,'invalid fresh input clears cached snapshot');
  assert.throws(()=>api.currentStudyQuestions('x'.repeat(8*1024*1024+1)),/Public data too large/);
  const path='/study.html?subject='+encodeURIComponent('国語')+'&from=configure&count=5';
  let calls=0;
  const request=async(body,status=200)=>{
    const prior=globalThis.fetch;
    globalThis.fetch=async()=>{calls++;return new Response(body,{status})};
    try{return await api.default.fetch(new Request('https://study.example'+path),env)}
    finally{globalThis.fetch=prior}
  };
  const ids=async res=>{assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');return JSON.parse((await res.text()).match(/const questions=(\[[\s\S]*?\]);const socialOrder=/)[1]).map(q=>[q.id,q.q])};
  assert.deepEqual(await ids(await request(old)),[['j1','問題'],['j2','問題']]);
  assert.deepEqual(await ids(await request(old)),[['j1','問題'],['j2','問題']]);
  assert.deepEqual(await ids(await request(changed)),[['j1','改訂']]);
  assert.equal((await request(broken)).status,503,'invalid unrelated row must fail closed even on warm isolate');
  assert.equal((await request('unavailable',503)).status,503,'no stale fallback when upstream fails');
  assert.equal((await request('x'.repeat(4*1024*1024+1))).status,503);
  assert.deepEqual(await ids(await request(changed)),[['j1','改訂']]);
  assert.equal(calls,7,'every request performs a fresh upstream fetch');
});

test('English reading priority follows the reviewed question and version',async()=>{
  const source=src+'\nexport { parsePublicCsv, questionPriority, ENGLISH_READING_V1_PRIORITY };';
  const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  const id='SHR-ENG-CHANGE-20261211-014';
  const row=[id,'v1.0','英語','中3','長文読解','変化把握','4択','Question?','Monday','Tuesday','Wednesday','Friday','B','説明','https://example.org'];
  const priority=(fields,header=HEADER)=>api.questionPriority(api.parsePublicCsv(header+'\n'+fields.join(','))[0]);
  const values=Object.values(api.ENGLISH_READING_V1_PRIORITY);
  assert.equal(values.length,107);
  assert.deepEqual([2,3].map(n=>values.filter(v=>v===n).length),[48,59]);
  assert.equal(priority(row),3);
  assert.equal(priority([id,'v2.0',...row.slice(2)]),null);
  assert.equal(priority([id,'v1.0','数学',...row.slice(3)]),null);
  assert.equal(priority(['unreviewed',...row.slice(1)]),null);
  // 監査済みの★を優先し、無い問題だけ公開データの★を使う。
  assert.equal(priority([...row,'1'],HEADER+',priority'),3);
  assert.equal(priority(['unreviewed',...row.slice(1),'1'],HEADER+',priority'),1);
  assert.equal(priority(['unreviewed',...row.slice(1),''],HEADER+',priority'),null);
});

test('formal social units are shown under their field, chapter and unit name',async()=>{
 const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport { socialDisplay, parsePublicCsv, SOCIAL_FORMAL_UNIT };').toString('base64'));
 const header=HEADER+",priority";
 const make=(id,major,minor,priority='')=>[id,'1','社会','中1〜中3',major,minor,'4択','問題','正解','誤答1','誤答2','誤答3','A','解説','https://example.org',priority].join(',');
 const entries=Object.entries(api.SOCIAL_FORMAL_UNIT);
 assert.equal(entries.length,75);
 assert.equal(new Set(entries.map(([,v])=>v.join('/'))).size,75);
 const rows=entries.map(([key],i)=>{const [field,major,...minor]=key.split(' / ');return make('formal-'+i,field+' / '+major,minor.join(' / '))});
 const out=api.parsePublicCsv([header,...rows,make('bas','歴史 / 歴史との対話','年代と史料の活用','3'),make('unknown','公民 / 政治','未登録の単元')].join('\n'));
 entries.forEach(([key,[chapter,section]],i)=>{
  assert.equal(out[i].field_name,key.split(' / ')[0]);
  assert.deepEqual(api.socialDisplay(out[i]),{display_chapter:chapter,display_section:section});
 });
 assert.equal(api.socialDisplay(out[75]).social_bas_scope,true);
 assert.equal(out[76].field_name,'公民');
 assert.deepEqual(api.socialDisplay(out[76]),{display_chapter:'その他（分類確認中）',display_section:''});
 // 公開済みの社会の単元ページは、同じ正式単元の問題へつながる。
 const guides=JSON.parse(await fs.readFile(new URL('../assets/editorial/guides-v2.json',import.meta.url),"utf8"));
 const shown=new Set(entries.map(([key,v])=>[key.split(' / ')[0],...v].join('/')));
 for(const g of (Array.isArray(guides)?guides:guides.guides).filter(g=>/^SHR-JHS-U-SOC-/.test(g.id)&&!g.unit_set))assert(shown.has(g.path.join('/')),g.id);
});

test('home keeps progress recorded before the social field name changed',async()=>{
 const home=await fs.readFile(new URL('../home-v2.html',import.meta.url),'utf8');
 const fn=home.match(/function sameMajor[^\n]+/)[0];const ctx=vm.createContext({});vm.runInContext(fn,ctx);
 const same=(r,q)=>{ctx.r=r;ctx.q=q;return vm.runInContext('sameMajor(r,q)',ctx)};
 assert.equal(same({major:'公民 / 政治'},{subject:'社会',major:'公民'}),true);
 assert.equal(same({major:'公民'},{subject:'社会',major:'公民'}),true);
 assert.equal(same({major:'歴史 / 近代'},{subject:'社会',major:'公民'}),false);
 assert.equal(same({major:'文法 / 助動詞'},{subject:'英語',major:'文法'}),false);
});
