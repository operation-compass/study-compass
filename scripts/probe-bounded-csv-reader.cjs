'use strict';
// Prototype only: not imported by production Worker.
const assert = require('node:assert/strict');
const test = require('node:test');
const MAX = 4 * 1024 * 1024;
async function readBoundedCsv(response, maxChars = MAX) {
  if (!response.ok || !response.body) throw Error('Public CSV unavailable');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let chars = 0;
  const chunks = [];
  let completed = false;
  function append(text) {
    chars += text.length;
    if (chars > maxChars) throw Error('Public CSV exceeds character limit');
    if (text) chunks.push(text);
  }
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      append(decoder.decode(value, {stream:true}));
    }
    append(decoder.decode());
    completed = true;
    return chunks.join('');
  } finally {
    if (!completed) void reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}
function chunked(text, step = 8192, onCancel = ()=>{}) {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return new Response(new ReadableStream({
    pull(controller) {
      if (offset >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(offset, offset += Math.min(step, bytes.length-offset)));
    },
    cancel() { onCancel(); }
  }));
}
test('UTF-8 split boundaries and BOM match Response.text()', async()=>{
  const source='\uFEFFquestion_id,説明\r\n"日本語,引用""符号😀"\r\n';
  assert.equal(await readBoundedCsv(chunked(source,1)),await new Response(source).text());
});
test('exact 4 Mi UTF-16 limit accepted, next character rejected', async()=>{
  assert.equal((await readBoundedCsv(chunked('あ'.repeat(MAX)))).length,MAX);
  await assert.rejects(readBoundedCsv(chunked('あ'.repeat(MAX+1))),/exceeds/);
});
test('surrogate pairs count as two UTF-16 units', async()=>{
  assert.equal(await readBoundedCsv(chunked('😀😀',1),4),'😀😀');
  await assert.rejects(readBoundedCsv(chunked('😀😀',1),3),/exceeds/);
});
test('oversized stream is cancelled before the entire response is read', async()=>{
  let cancelled=false,pulls=0;
  const response=new Response(new ReadableStream({
    pull(controller){pulls++;controller.enqueue(new Uint8Array(128).fill(65));if(pulls===100)controller.close()},
    cancel(){cancelled=true}
  }));
  await assert.rejects(readBoundedCsv(response,256),/exceeds/);
  assert.equal(cancelled,true);assert(pulls<100);
});
test('upstream failure does not return partial CSV', async()=>{
  let pulls=0;
  const response=new Response(new ReadableStream({pull(controller){if(pulls++===0)controller.enqueue(new Uint8Array([65]));else controller.error(Error('network interrupted'))}}));
  await assert.rejects(readBoundedCsv(response),/network interrupted/);
  await assert.rejects(readBoundedCsv(new Response('error',{status:503})),/unavailable/);
});
