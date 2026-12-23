// 正式単元への振り分け：どの問題も行き先の1単元だけに出て、単元ページの件数と問題ページの出題数が一致する。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const csv=fs.readFileSync('data/published/questions.csv','utf8'),src=fs.readFileSync('worker.js','utf8');
const api=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {UNIT_ASSIGN,UNIT_ASSIGN_BY_ID,UNIT_PRACTICE_SETS};').toString('base64'));
const guides=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8')).guides,units=guides.filter(g=>g.id.startsWith('SHR-JHS-U-'));
const call=async path=>{const prior=globalThis.fetch;globalThis.fetch=async()=>new Response(csv,{status:200});try{return await (await api.default.fetch(new Request('https://study.example'+path),{ASSETS:{fetch:()=>new Response('asset')}})).text()}finally{globalThis.fetch=prior}};
const catalog=JSON.parse(await call('/api/question-catalog.json?display=2'));
const page=await call('/study.html?subject='+encodeURIComponent('英語')),ctx=vm.createContext({questions:JSON.parse(/<script>const questions=(\[.*?\]);const socialOrder=/s.exec(page)[1])});
vm.runInContext(page.slice(page.indexOf('// Legacy links for the reviewed regional IDs only.'),page.indexOf('function socialRangeMatch(')),ctx);
vm.runInContext(page.slice(page.indexOf('  function selectedRangeMatch('),page.indexOf('  const params=new URLSearchParams(location.search);\n  const requested')),ctx);
const pool=(s,range,mode)=>{ctx.a=[s,[range],mode];return vm.runInContext('(m=>questions.filter(q=>q.subject===a[0]&&m(q)))(rangeMatcher(...a)).map(q=>q.id)',ctx)};
const mode=g=>g.subject==='国語'?'jp-v2':false;
const html=fs.readFileSync('study-guides.html','utf8'),cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
const gctx=vm.createContext({subjects:['国語','数学','英語','理科','社会'],URL,Set,Map});
const rows=new Map(units.map(g=>[g.id,g.unit_set?[...api.UNIT_PRACTICE_SETS[g.unit_set].ids]:pool(g.subject,g.path,mode(g))]));
test('振り分けた問題は公開中で、行き先の単元だけに出る',()=>{
  const live=new Set(catalog.questions.map(q=>q.id)),ids=Object.values(api.UNIT_ASSIGN).flatMap(v=>v[3]);assert(ids.length>=1000);assert.equal(new Set(ids).size,ids.length);
  const where=new Map();for(const [u,l] of rows)for(const id of l)where.set(id,[...(where.get(id)||[]),u]);
  for(const [u,[subject,path,,list]] of Object.entries(api.UNIT_ASSIGN)){
    const g=units.find(g=>g.id===u);assert(g,u);assert.deepEqual([g.subject,...g.path],[subject,...path]);
    // 新規作問（SHR-JHS-Q-）は公開の前に行き先を決めておける。公開された時点から、ほかの問題と同じく確かめる。
    for(const id of list)if(live.has(id)||!id.startsWith('SHR-JHS-Q-'))assert.deepEqual(where.get(id),[u],id);
  }
});
test('単元ページの件数は、問題ページの出題数と同じ',()=>{
  vm.runInContext(cut('const valid=','function validate(').split('\n')[0]+'\n'+(html.match(/^const tuple=.*$/m)||[''])[0]+'\n'+(html.match(/^const key=.*$/m)||[''])[0]+'\n'+cut('function countMap(','function countFor('),gctx);
  gctx.catalog=catalog;const counts=vm.runInContext('countMap(catalog)',gctx);
  const bad=guides.filter(g=>!g.unit_set&&(counts.get(JSON.stringify([g.subject,...g.path]))||0)!==pool(g.subject,g.path,mode(g)).length);
  assert.deepEqual(bad.map(g=>g.id),[]);
});
test('振り分け前の範囲リンクは、問題が残っていても空になっても出題できる',()=>{
  for(const q of catalog.questions.filter(q=>q.unit_path))assert(pool(q.subject,q.old_path,q.subject==='国語'?'jp-v2':q.subject==='理科'?'sci-smr-v1':false).length>0,q.id);
});
test('ホームの範囲選択に出る件数は、振り分け先の単元で実際の出題数と同じ',()=>{
  const home=fs.readFileSync('home-v2.html','utf8'),h=vm.createContext({}),line=n=>home.slice(home.indexOf('function '+n+'('),home.indexOf('\n',home.indexOf('function '+n+'(')));
  vm.runInContext(['displayMajor','displayMinor','mathGradePath','questionPath'].map(line).join('\n'),h);
  const leaf=new Map();for(const q of catalog.questions){h.q=q;const k=JSON.stringify([q.subject,...vm.runInContext('questionPath(q)',h)]);const v=leaf.get(k)||{n:0,hit:false};v.n++;v.hit||=!!q.unit_path;leaf.set(k,v)}
  const bad=[];for(const [k,v] of leaf){if(!v.hit)continue;const [s,...path]=JSON.parse(k),n=pool(s,path,{'国語':'jp-v2','理科':'sci-smr-v1','数学':'mat-reg-v1'}[s]||false).length;if(n!==v.n)bad.push([k,v.n,n])}
  assert.deepEqual(bad,[]);
});
if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify([...rows]));
