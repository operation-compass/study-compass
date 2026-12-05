'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const rows=JSON.parse(fs.readFileSync('assets/editorial/lessons.json','utf8')).lessons;
const catalogUrl='https://shirunoera.occompass-info.workers.dev/api/question-catalog.json?display=1';
const normalize=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').normalize('NFKC').replace(/\s+/g,'');
async function get(url,type){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:type}});
 if(!r.ok)throw Error('HTTP '+r.status);
 const ct=r.headers.get('content-type')||'';
 if(!ct.includes(type))throw Error('unexpected content type '+ct.split(';')[0]);
 return r.text();
}
async function checkCatalog(){
 const raw=await get(catalogUrl,'application/json'),data=JSON.parse(raw);
 assert.equal(data.schema,1);assert(Array.isArray(data.questions));
 const ids=new Set();
 for(const q of data.questions){assert(q&&typeof q.id==='string'&&q.id&&!ids.has(q.id));ids.add(q.id)}
 for(const r of rows){
  const count=data.questions.filter(q=>q.subject===r.subject&&q.major===r.major&&q.display_chapter===r.display_chapter&&q.display_section===r.display_section).length;
  const id=r.lesson_id||r.article_id;
  console.log('CATALOG',id,'published questions:',count);
  assert(count>0,'No published questions: '+id);
 }
 for(const section of ['弥生時代','古墳時代']){
  const matches=data.questions.filter(q=>q.subject==='社会'&&q.major==='歴史'&&q.display_section===section);
  const counts={};for(const q of matches){counts[q.display_chapter]=(counts[q.display_chapter]||0)+1}
  console.log('NEXT LESSON EXACT CATALOG:',JSON.stringify({section,counts}));
 }
}
async function checkNote(r){
 if(r.article_id===null){
  assert(/^LESSON-HIS-\d{4,}$/.test(r.lesson_id||'')&&r.note_url===null&&r.article_published===false&&!r.cover_url&&!r.cover_alt,'Invalid independent lesson association');
  console.log('NOTE',r.lesson_id,'not yet published; no URL registered');return;
 }
 assert(/^https:\/\/note\.com\/shirunoera\/n\/n[a-z0-9]+$/.test(r.note_url));
 if(!r.article_published){console.log('NOTE',r.article_id,'unpublished; preserve candidate URL, no live link required');return;}
 const html=await get(r.note_url,'text/html');
 const metas=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
 function attr(tag,name){return tag.match(new RegExp('\\b'+name+'=["\x27]([^"\x27]*)["\x27]','i'))?.[1]||''}
 const tag=metas.find(m=>attr(m,'property')==='og:title');
 const title=tag?attr(tag,'content'):'';
 assert(title&&normalize(title).includes(normalize(r.article_title||r.title)),'Article title not confirmed: '+r.article_id);
 const og=metas.find(m=>attr(m,'property')==='og:url');
 if(og)assert.equal(attr(og,'content'),r.note_url,'unexpected canonical article');
 // Retrieve the exact published cover candidate for the existing Genko article.
 if(r.article_id==='EDIT-0001'){
  const image=metas.find(m=>attr(m,'property')==='og:image');
  const candidate=attr(image||'','content').replace(/&amp;/g,'&');
  assert(candidate,'Public cover metadata missing');
  assert.equal(candidate,r.cover_url,'Registered cover must match public article');
  if(candidate){
   const u=new URL(candidate);
   assert.equal(u.origin,'https://assets.st-note.com');
   assert.equal(u.protocol,'https:');assert(!u.username&&!u.password&&!u.hash);
   console.log('GENKO PUBLIC COVER CANDIDATE:',JSON.stringify({url:u.href,host:u.hostname}));
   if(u.hostname==='assets.st-note.com'){
    const response=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:'image/*'}});
    assert(response.ok,'Published image HTTP '+response.status);
    const ct=response.headers.get('content-type')||'';
    assert(/^image\/(jpeg|png|webp)(;|$)/i.test(ct),'Unexpected image type');
    const bytes=new Uint8Array(await response.arrayBuffer());
    assert(bytes.length>1024&&bytes.length<8*1024*1024,'Unexpected image size');
    assert.equal(bytes[0],137,'Expected PNG signature');
    assert.equal(Buffer.from(bytes.slice(1,4)).toString('ascii'),'PNG');
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),width=view.getUint32(16),height=view.getUint32(20);
    assert(width>=640&&height>=300&&width>height,'Cover dimensions unsuitable');
    console.log('GENKO COVER FETCH:',ct,bytes.length,'bytes',width+'x'+height);
   }
  }else console.log('GENKO PUBLIC COVER CANDIDATE: none');
 }
 if(r.article_id==='EDIT-0010'){
  const candidate=attr(metas.find(m=>attr(m,'property')==='og:image')||'','content').replace(/&amp;/g,'&');
  assert.equal(candidate,r.cover_url,'Kofun cover must be actual note cover');
  // The actual Cloudflare Preview must decode this exact image in a real browser.
  // CDN fetch behavior varies with request headers; report HTTP evidence separately.
  const image=await fetch(candidate,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:'image/*'}});
  const ct=image.headers.get('content-type')||'';
  console.log('KOFUN cover HTTP',image.status,'type',ct);
  assert(image.ok&&/^image\/(jpeg|jpg|png|webp|avif)(;|$)/i.test(ct),'Kofun CDN image response invalid');
  const bytes=await image.arrayBuffer();assert(bytes.byteLength>1024&&bytes.byteLength<8*1024*1024);
  const response=await fetch('https://note.com/api/v3/notes/n478c71ef20db',{signal:AbortSignal.timeout(15000)});
  assert(response.ok);const d=(await response.json()).data;assert((d.price===0||d.price==='0')&&d.isPaid!==true&&d.isLimited!==true);
  console.log('KOFUN actual note cover and zero price verified',bytes.byteLength,'bytes');
 }
 // A title and successful HTTP response do not prove the full article is free.
 // Free status must be confirmed separately by editorial management.
 console.log('NOTE',r.article_id,'HTTP 200, expected og:title matched; free status not independently determined');
}
(async()=>{
 const selected=process.argv.includes('--kofun-only')?rows.filter(r=>r.article_id==='EDIT-0010'):rows;
 if(process.argv.includes('--kofun-only'))assert.equal(selected.length,1);
 const results=await Promise.allSettled([checkCatalog(),...selected.map(checkNote)]);
 let errors=0;for(let i=0;i<results.length;i++)if(results[i].status==='rejected'){errors++;console.log('UNVERIFIED',i===0?'catalog':(selected[i-1].lesson_id||selected[i-1].article_id),String(results[i].reason?.message||results[i].reason).slice(0,250))}
 if(errors)throw Error(errors+' live checks unverified; keep publication gate closed');
 console.log('All live catalog and note URL/title checks passed.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
