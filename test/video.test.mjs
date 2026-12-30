import test from 'node:test'; import assert from 'node:assert/strict'; import * as view from '../src/view.js'; import { createApp } from '../src/index.js';
const file = Uint8Array.from({ length: 1000 }, (_, i) => i % 251), app = createApp(view);
const env = { ASSETS: { fetch: async () => new Response(file, { headers: { 'Content-Type': 'video/mp4' } }) } };
const get = (range, method = 'GET') => app.fetch(new Request('https://x.test/demo.mp4', { method, headers: range ? { Range: range } : {} }), env, {});
test('영상은 구간 요청에 206으로 답한다', async () => {
  let r = await get(); assert.equal(r.status, 200); assert.equal(r.headers.get('accept-ranges'), 'bytes'); assert.equal((await r.arrayBuffer()).byteLength, 1000);
  r = await get('bytes=0-1'); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), 'bytes 0-1/1000'); assert.equal((await r.arrayBuffer()).byteLength, 2);
  r = await get('bytes=990-'); assert.equal(r.headers.get('content-range'), 'bytes 990-999/1000'); assert.deepEqual(new Uint8Array(await r.arrayBuffer()), file.slice(990));
  r = await get('bytes=-10'); assert.equal(r.headers.get('content-range'), 'bytes 990-999/1000');
  r = await get('bytes=5-99999'); assert.equal(r.headers.get('content-range'), 'bytes 5-999/1000');
  assert.equal((await get('bytes=1000-')).status, 416);
});
