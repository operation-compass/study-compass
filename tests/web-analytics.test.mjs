// アクセス解析の計測コードが、本番の正常なページにだけ1回入ることを確かめる。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const src=await fs.readFile(new URL('worker.js',root),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const LIVE='https://shirunoera.occompass-info.workers.dev',MARK='static.cloudflareinsights.com/beacon.min.js';
// Workers の HTMLRewriter のうち、文書の終わりに足す機能だけをまねる。
globalThis.HTMLRewriter=class{
  onDocument(h){this.h=h;return this}
  transform(r){const h=this.h;return new Response(r.body.pipeThrough(new TransformStream({flush(c){h.end({append:s=>c.enqueue(new TextEncoder().encode(s))})}})),r)}
};
const html=(body='<html><body>x</body></html>',init={headers:{'Content-Type':'text/html'}})=>({ASSETS:{fetch:async()=>new Response(body,init)}});
const count=async(url,env,init={})=>(await(await worker.fetch(new Request(url,init),env)).text()).split(MARK).length-1;

test('本番のページに計測コードを1回だけ入れる',async()=>{
  for(const p of ['/','/high-school','/select.html','/about.html','/lessons.html','/study-guides.html'])assert.equal(await count(LIVE+p,html()),1,p);
});
test('プレビュー・手元・データ・エラー・GET以外には入れない',async()=>{
  assert.equal(await count('https://abc-shirunoera.occompass-info.workers.dev/about.html',html()),0);
  assert.equal(await count('http://localhost:8787/about.html',html()),0);
  assert.equal(await count(LIVE+'/data/x.json',html('{}',{headers:{'Content-Type':'application/json'}})),0);
  assert.equal(await count(LIVE+'/no-such-page',html('なし',{status:404,headers:{'Content-Type':'text/html'}}),{headers:{Accept:'text/html'}}),0);
  assert.equal(await count(LIVE+'/about.html',html(),{method:'POST'}),0);
});
test('各HTMLには計測コードを書かない（二重に数えないため）',async()=>{
  for(const f of (await fs.readdir(root)).filter(f=>f.endsWith('.html')))assert.ok(!(await fs.readFile(new URL(f,root),'utf8')).includes('cloudflareinsights'),f);
});
