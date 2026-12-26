'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const raw=fs.readFileSync('study-guides.html','utf8');
const script=raw.split('<script>').at(-1).split('</script>')[0].replace(/\binit\(\);\s*$/,'');
const ctx=vm.createContext({URLSearchParams,AbortSignal});
vm.runInContext(script+';globalThis.isUnitPage=isUnit;',ctx);
const data=JSON.parse(fs.readFileSync('assets/editorial/guides-v2.json','utf8'));
const rows=ctx.validate(data);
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
// 書いて練習する単元：解答例が字数の条件を満たし、形の崩れたお題は読み込まない。
for(const guide of rows.filter(g=>g.writing)){
 for(const t of guide.writing){const n=[...t.model.replace(/\s/g,'')].length;assert(n>=t.min&&n<=t.max,guide.id+' '+t.title+' '+n)}
 assert.equal(guide.unit_set,undefined);
 const w=guide.writing[0];for(const bad of [[],[{...w,min:0}],[{...w,min:80,max:60}],[{...w,model:''}],[{...w,checks:[]}]])assert.throws(()=>ctx.validate({...data,guides:[{...guide,writing:bad}]}),JSON.stringify(bad).slice(0,60));
}
async function check(){
 for(const guide of rows.filter(g=>g.unit_set)){
  // 単元ページ：問題数は固定セットのAPIだけから取り、5問・10問の入口を上と下に出す。
  for(const [count,expected] of [[0,[]],[4,[]],[5,['5']],[9,['5']],[10,['5','10']],[30,['5','10']]]){
   let asked=[];ctx.fetch=async u=>{asked.push(u);return {ok:true,json:async()=>({schema:1,id:guide.unit_set,count})}};
   const root=new Element('div'),quick=new Element('div');await ctx.drill(guide,root,quick);
   assert.deepEqual(asked,['/api/unit-count.json?'+new URLSearchParams({id:guide.unit_set})]);
   for(const box of [root,quick])assert.deepEqual(links(box).map(a=>new URL(a.href,'https://test.invalid').searchParams.get('count')),expected,guide.id+' '+count);
   for(const a of links(root)){const p=new URL(a.href,'https://test.invalid').searchParams;assert.equal(p.get('unit_set'),guide.unit_set);assert.equal(p.has('range'),false)}
  }
  for(const fetcher of [async()=>{throw Error('offline')},async()=>({ok:false}),async()=>({ok:true,json:async()=>({schema:1,id:'other',count:30})})]){
   ctx.fetch=fetcher;const root=new Element('div'),quick=new Element('div');await ctx.drill(guide,root,quick);
   assert.equal(links(root).length+links(quick).length,0);assert(descendants(root).some(n=>n.textContent.includes('公開問題数を取得できません')));
  }
  const one=extra=>ctx.validate({...data,guides:[{...guide,...extra}]});
  const note={title:'記事',url:'https://note.com/shirunoera/n/n0123abc'},video={title:'動画',url:'https://www.youtube.com/watch?v=abcdefghijk'};
  const image={src:'/assets/editorial/unit-media/SHR-JHS-U-ENG-001-article.webp',width:960,height:502};
  one({article:{...note,image}});
  for(const bad of [{...image,src:'https://example.com/a.webp'},{...image,src:'/assets/editorial/unit-media/../x.webp'},{...image,width:0},{src:image.src}])assert.throws(()=>one({article:{...note,image:bad}}),undefined,'image '+JSON.stringify(bad));
  for(const g of data.guides)for(const k of ['article','video'])if(g[k]?.image)assert(g[k].image.src.endsWith(g.id+'-'+k+'.webp')&&fs.existsSync('.'+g[k].image.src),g.id+' '+k);
  one({article:note,video});
  for(const bad of [{article:{...note,url:'https://example.com/n/n1'}},{article:{...note,title:''}},{video:{...video,url:'https://youtu.be/abcdefghijk'}},{hint:{...guide.hint,sources:[['x','javascript:alert(1)']]}},{unit_set:''}])assert.throws(()=>one(bad),JSON.stringify(bad));
 }
 for(const guide of rows.filter(g=>ctx.isUnitPage(g)&&!g.unit_set&&!g.writing)){
  // 問題ページの同じ単元へ飛ばす単元ページ：公開数に合う5問・10問だけを上と下に出す。
  const [major,minor]=guide.path,unitQ=id=>guide.subject==='社会'?{...q(id,'社会',major,guide.path[2]),display_chapter:guide.path[1],display_section:guide.path[2]}:q(id,guide.subject,major,minor);
  for(const [count,expected] of [[0,[]],[4,[]],[5,['5']],[9,['5']],[10,['5','10']],[40,['5','10']]]){
   ctx.fetch=async()=>({ok:true,json:async()=>({schema:1,questions:[...Array.from({length:count},(_,i)=>unitQ('q'+i)),q('other','英語','無関係','無関係')]})});
   const root=new Element('div'),quick=new Element('div');await ctx.drill(guide,root,quick);
   for(const box of [root,quick]){assert.deepEqual(links(box).map(a=>new URL(a.href,'https://test.invalid').searchParams.get('count')),expected,guide.id+' '+count);
    for(const a of links(box)){const p=new URL(a.href,'https://test.invalid').searchParams;assert.equal(p.get('range'),JSON.stringify(guide.path));assert.equal(p.get('guide_id'),guide.id);assert.equal(p.has('unit_set'),false)}}
  }
  ctx.fetch=async()=>{throw Error('offline')};const root=new Element('div'),quick=new Element('div');await ctx.drill(guide,root,quick);
  assert.equal(links(root).length+links(quick).length,0);assert(descendants(root).some(n=>n.textContent==='問題数を再取得'));
 }
 for(const guide of rows.filter(g=>!ctx.isUnitPage(g))){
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
 const root=new Element('div');await ctx.drill({id:'X',subject:'国語',path:['古典','古文']},root);assert.equal(links(root).length,0);
 console.log('PASS study guides: schema, isolation, exact range, counts, fallback');
}
check().catch(e=>{console.error(e);process.exitCode=1});
