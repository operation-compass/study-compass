'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const raw=fs.readFileSync('study-guides.html','utf8');
const script=raw.split('<script>').at(-1).split('</script>')[0].replace(/\binit\(\);\s*$/,'');
const ctx=vm.createContext({URLSearchParams,AbortSignal});
vm.runInContext(script,ctx);
const data=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8'));
const rows=ctx.validate(data);
 // Verify actual worker return resolver against all 13 historical origins.
const workerSource=fs.readFileSync('worker.js','utf8');
const resolverStart=workerSource.indexOf('  function guideReturnTarget(');
const resolverEnd=workerSource.indexOf('  let verifiedGuideOrigin',resolverStart);
assert(resolverStart>=0&&resolverEnd>resolverStart);
const resolveReturn=vm.runInNewContext(workerSource.slice(resolverStart,resolverEnd)+';guideReturnTarget');
const canonicalPaths={
 'JPN-009':['語彙','四字熟語'],'JPN-019':['表現・書くこと','文章構成と表現技法'],
 'JPN-021':['表現・書くこと','要約・根拠の記述'],'JPN-005':['古典・言語文化','古文の読解'],
 'JPN-026':['漢字','漢字の読み'],'JPN-034':['語彙','語句の意味と用法']
};
const returnAliases=[['JPN-010','JPN-009'],['JPN-025','JPN-019'],['JPN-022','JPN-021'],['JPN-027','JPN-005'],['JPN-028','JPN-005'],['JPN-033','JPN-026'],['JPN-035','JPN-034']];
const returnAliasMap=new Map(returnAliases);
const legacyRoutes=rows.filter(g=>returnAliasMap.has(g.id)||Object.hasOwn(canonicalPaths,g.id)).map(g=>({id:g.id,target_id:returnAliasMap.get(g.id)||g.id,subject:g.subject,path:g.path}));
assert.equal(legacyRoutes.length,13);
const returnFixture={...data,guides:rows.filter(g=>!returnAliasMap.has(g.id)).map(g=>Object.hasOwn(canonicalPaths,g.id)?{...g,path:canonicalPaths[g.id]}:g),guide_aliases:returnAliases,guide_legacy_routes:legacyRoutes};
for(const l of legacyRoutes){
 assert.equal(resolveReturn(data,l.id,l.path),l.id);
 assert.equal(resolveReturn(returnFixture,l.id,l.path),l.target_id);
 assert.equal(resolveReturn(returnFixture,l.id,['無関係','無関係']),null);
 assert.equal(resolveReturn({...returnFixture,guide_legacy_routes:undefined},l.id,l.path),null);
}
for(const [id,path] of Object.entries(canonicalPaths))assert.equal(resolveReturn(returnFixture,id,path),id);
const firstLegacy=legacyRoutes[0];
for(const invalid of [
 {...returnFixture,guide_legacy_routes:[...legacyRoutes,firstLegacy]},
 {...returnFixture,guide_aliases:[...returnAliases,['JPN-999','MAT-001']]},
 {...returnFixture,guide_legacy_routes:legacyRoutes.map((l,i)=>i===0?{...l,target_id:'JPN-001'}:l)}
])assert.equal(resolveReturn(invalid,firstLegacy.id,firstLegacy.path),null);

 // Optional retired-ID mapping: current data remains unchanged and a synthetic
 // consolidation verifies redirects without touching live question ranges.
const pairs=[['JPN-010','JPN-009'],['JPN-025','JPN-019'],['JPN-022','JPN-021'],['JPN-027','JPN-005'],['JPN-028','JPN-005'],['JPN-033','JPN-026'],['JPN-035','JPN-034']];
const retired=new Set(pairs.map(x=>x[0]));
const isolated={...data,guides:rows.filter(g=>!retired.has(g.id)),guide_aliases:pairs};
const isolatedRows=ctx.validate(isolated),aliases=ctx.validateGuideAliases(isolated,isolatedRows);
assert.equal(ctx.validateGuideAliases(data,rows).size,0);
for(const [oldId,targetId] of pairs){
 assert(!isolatedRows.some(g=>g.id===oldId));
 assert.equal(ctx.resolveGuide(isolatedRows,aliases,[oldId]).id,targetId);
 assert.equal(ctx.resolveGuide(isolatedRows,aliases,[targetId]).id,targetId);
}
for(const ids of [[],['JPN-999'],['__proto__'],['constructor'],['JPN-010','JPN-009'],['JPN-010','JPN-010']])assert.equal(ctx.resolveGuide(isolatedRows,aliases,ids),null);
assert.throws(()=>ctx.validateGuideAliases({...isolated,guide_aliases:[...pairs,pairs[0]]},isolatedRows));
assert.throws(()=>ctx.validateGuideAliases({...isolated,guide_aliases:[['JPN-009','JPN-005']]},isolatedRows));
assert.throws(()=>ctx.validateGuideAliases({...isolated,guide_aliases:[['JPN-010','JPN-999']]},isolatedRows));
assert.throws(()=>ctx.validateGuideAliases({...isolated,guide_aliases:[['JPN-010','JPN-027'],['JPN-027','JPN-005']]},isolatedRows));
assert.throws(()=>ctx.validateGuideAliases({...isolated,guide_aliases:[['JPN-010','MAT-001']]},isolatedRows));
assert.throws(()=>ctx.validateGuideAliases({...isolated,guide_aliases:[['__proto__','JPN-009']]},isolatedRows));
assert.throws(()=>ctx.validateGuideAliases({...isolated,guide_aliases:{}},isolatedRows));

assert(rows.length>=22);
for(const id of ['MAT-001','MAT-002','MAT-003','MAT-004','MAT-005','MAT-006','MAT-007','MAT-008','MAT-009','SCI-001','SCI-002','SCI-003','SCI-004','SCI-005','SCI-006','SCI-007','SCI-008','SCI-009','GEO-001','CIV-001','ENG-001','JPN-001'])assert(rows.some(g=>g.id===id),'missing guide '+id);
const q=(id,subject,major,minor)=>({id,subject,major,minor});
const g=rows.find(x=>x.id==='MAT-001');
const source={schema:1,questions:[q('a','数学','方程式','一次方程式'),q('b','数学','方程式','一次方程式'),q('c','数学','方程式','連立方程式'),q('d','理科','方程式','一次方程式')]};
assert.equal(ctx.countFor(source,g),2);
assert.equal(ctx.countFor({schema:1,questions:[]},g),0);
assert.throws(()=>ctx.countFor({schema:1,questions:[...source.questions,source.questions[0]]},g));
assert.throws(()=>ctx.countFor({schema:1,questions:[...source.questions,q('e','数学','','一次方程式')]},g));
assert.throws(()=>ctx.countFor({schema:2,questions:[]},g));
const u=new URL(ctx.quizUrl(g,5),'https://test.invalid');
assert.equal(u.pathname,'/study.html');
assert.equal(u.searchParams.get('subject'),'数学');
assert.equal(u.searchParams.get('range'),JSON.stringify(g.path));
assert.equal(u.searchParams.get('count'),'5');
assert.equal(u.searchParams.get('from'),'configure');
assert.equal(u.searchParams.get('major'),'all');
assert.equal(u.searchParams.get('unit'),'all');
assert.equal(new URL(ctx.quizUrl(g,'all'),'https://test.invalid').searchParams.get('count'),'all');
assert.throws(()=>ctx.validate({...data,guides:[...rows,rows[0]]}));
assert.throws(()=>ctx.validate({...data,guides:[{...rows[0],checks:[]}]}));
assert.throws(()=>ctx.validate({...data,release:'draft'}));
assert.throws(()=>ctx.validate({...data,release:'public'}));
const social={subject:'社会',path:['歴史','原始・古代','旧石器時代']};
assert.equal(ctx.countFor({schema:1,questions:[{...q('s','社会','歴史','旧石器時代'),display_chapter:'原始・古代',display_section:'旧石器時代'}]},social),1);
const jp=rows.find(x=>x.id==='JPN-001');
assert.equal(ctx.countFor({schema:1,questions:[{...q('j1','国語','別分類','別単元'),display_major:'文法',display_minor:'品詞'},{...q('j2','国語','文法','品詞'),display_major:'文法',display_minor:'敬語・語法'}]},jp),1);
assert.equal(new URL(ctx.quizUrl(jp,5),'https://test.invalid').searchParams.get('classification'),'jp-v2');
// Minimal DOM harness: exercise the real drill renderer, including failure and zero-count paths.
class Element {constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.className='';this.style={};}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}setAttribute(){}}
ctx.document={createElement:tag=>new Element(tag)};
const descendants=n=>[n,...n.children.flatMap(descendants)];
const links=n=>descendants(n).filter(x=>x.tag==='a'&&x.href.startsWith('/study.html?'));
async function check(){
 for(const guide of rows){
  const [major,minor]=guide.path;
  const fixture=(id)=>guide.subject==="社会"?{...q(id,guide.subject,major,guide.path[2]),display_chapter:guide.path[1],display_section:guide.path[2]}:guide.subject==="国語"?{...q(id,guide.subject,"原分類","原単元"),display_major:major,display_minor:minor}:q(id,guide.subject,major,minor);
  for(const count of [0,1,4,5,10,20,35,60]){
   const unrelated=q('other','英語','無関係','無関係');
   ctx.fetch=async()=>({ok:true,json:async()=>({schema:1,questions:[...Array.from({length:count},(_,i)=>fixture('q'+i)),unrelated]})});
   const root=new Element('div');await ctx.drill(guide,root);
   assert.equal(links(root).length,count?(guide.id==='JPN-033'?(count===60?2:0):1)+[5,10,20].filter(n=>n<=count).length:0,guide.id);
   if(guide.id==='JPN-033'){const fixed=links(root).map(a=>new URL(a.href,'https://test.invalid').searchParams.get('practice_set')).filter(Boolean);assert.deepEqual(fixed,count===60?['JPN-READ-SET-1','JPN-READ-SET-2']:[])}
   for(const a of links(root)){const p=new URL(a.href,'https://test.invalid').searchParams;assert.equal(p.get('range'),JSON.stringify(guide.path));assert.equal(p.get('subject'),guide.subject);assert.equal(p.get('from'),'configure');assert.equal(p.get('classification'),guide.subject==='国語'?'jp-v2':null)}
  }
  for(const fetcher of [async()=>{throw Error('offline')},async()=>({ok:false}),async()=>({ok:true,json:async()=>({schema:1,questions:[fixture('dup'),fixture('dup')]})})]){
   ctx.fetch=fetcher;const root=new Element('div');await ctx.drill(guide,root);
   assert.equal(links(root).length,0,guide.id);assert(descendants(root).some(n=>n.textContent.includes('公開問題数を取得できません')));
  }
 }
 let requests=0;
 ctx.fetch=async()=>{requests++;if(requests===1)return {ok:false};return {ok:true,json:async()=>source}};
 const retryRoot=new Element('div');await ctx.drill(g,retryRoot);
 assert.equal(links(retryRoot).length,0);
 const retry=descendants(retryRoot).find(n=>n.tag==='button'&&n.textContent==='問題数を再取得');assert(retry);
 retry.onclick();await new Promise(r=>setImmediate(r));
 assert.equal(links(retryRoot).length,1);assert.equal(requests,2);
 assert(!descendants(retryRoot).some(n=>n.tag==='button'&&n.textContent==='問題数を再取得'));
 const root=new Element('div');await ctx.drill({subject:'国語',path:['古典','古文']},root);assert.equal(links(root).length,0);
 console.log('PASS study guides: schema, isolation, exact range, counts, fallback');
}
check().catch(e=>{console.error(e);process.exitCode=1});
