import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const src=await fs.readFile(new URL('../worker.js',import.meta.url),'utf8');
const {default: worker}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const origin='https://shirunoera.occompass-info.workers.dev';
test('traffic collection stays off even with a previously configured binding',async()=>{
  const writes=[];
  const env={
    ASSETS:{fetch:async request=>new Response(new URL(request.url).pathname)},
    TRAFFIC_ANALYTICS:{writeDataPoint:point=>writes.push(point)}
  };
  for(const [path,body] of [['/?utm_source=instagram','/portal.html'],['/high-school','/home-v2.html']]){
    const response=await worker.fetch(new Request(origin+path,{headers:{'sec-fetch-mode':'navigate','sec-fetch-dest':'document'}}),env);
    assert.equal(response.status,200);
    assert.equal(await response.text(),body);
  }
  assert.deepEqual(writes,[]);
});
