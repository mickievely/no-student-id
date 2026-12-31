import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// view.js 와 상관없이 서버만 시험하도록 기본 export 가 붙이는 화면을 빈 모듈로 바꾼다.
registerHooks({
  resolve: (spec, context, next) => spec === './view.js' && context.parentURL?.endsWith('/src/index.js')
    ? { url: 'data:text/javascript,', shortCircuit: true }
    : next(spec, context),
});
const { createApp } = await import('../src/index.js');

const ODD = '카페 <A&B> "1+1"/50%?#';
const R = [{ slug: '에버랜드', name: '에버랜드' }, { slug: ODD, name: ODD }];
const W = { week: '2026-12-27', readAt: '2026-12-30T00:00:00Z', answers: 3, places: {}, q: { 'q-1': { text: '질문', places: [] } } };
const fake = Object.fromEntries(['home', 'places', 'check', 'receipt', 'card', 'why', 'notFound'].map((n) => [n, (ctx) => `${n}:${ctx.W.week}:${ctx.stale}:${Array.isArray(ctx.law.items)}`]));
fake.place = (ctx, rule) => 'place:' + rule.slug;
fake.question = (ctx, slug) => 'question:' + slug;
fake.oops = () => 'oops';

const NOW = Date.parse('2026-12-30T00:00:00Z');
const make = (opts = {}, view = fake) => createApp(view, { R, fallback: { ...W, week: '2026-12-01' }, now: () => NOW, ...opts });
const env = (value = W) => ({ WEEKLY: { get: async () => value } });
const get = (app, path, e = env(), method = 'GET') => app.fetch(new Request('https://x.test' + path, { method }), e);

test('주소별 상태 코드, 보안·캐시 헤더', async () => {
  const app = make();
  for (const [path, status, body] of [['/', 200, 'home:'], ['/places', 200, 'places:'], ['/check', 200, 'check:'], ['/receipt', 200, 'receipt:'], ['/card', 200, 'card:'], ['/why', 200, 'why:'],
    ['/p/' + encodeURIComponent('에버랜드'), 200, 'place:에버랜드'], ['/q/q-1', 200, 'question:q-1'],
    ['/p/none', 404, 'notFound:'], ['/q/none', 404, 'notFound:'], ['/q/constructor', 404, 'notFound:'],
    ['/p/%E0%A4%A', 404, 'notFound:'], ['/q/%', 404, 'notFound:'], ['/zzz', 404, 'notFound:'], ['/p/a/b', 404, 'notFound:']]) {
    const res = await get(app, path);
    assert.equal(res.status, status, path);
    assert.ok((await res.text()).startsWith(body), path);
    assert.equal(res.headers.get('cache-control'), 'public, max-age=300');
    assert.match(res.headers.get('content-type'), /^text\/html/);
    const csp = res.headers.get('content-security-policy');
    assert.match(csp, /script-src 'self';/);
    assert.doesNotMatch(csp, /unsafe|\*/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  }
});

test('HEAD 는 본문 없음, 다른 방식은 405', async () => {
  const head = await get(make(), '/', env(), 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS']) {
    const res = await get(make(), '/', env(), method);
    assert.equal(res.status, 405, method);
    assert.equal(res.headers.get('allow'), 'GET, HEAD');
  }
});

test('끝 슬래시 정리, 밖으로 튀지 않음', async () => {
  for (const [from, to] of [['/card/', '/card'], ['/p/a/?x=1', '/p/a?x=1'], ['//evil.example/', '/evil.example']]) {
    const res = await get(make(), from);
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), 'https://x.test' + to);
  }
});

test('이스케이프가 필요한 slug 와 sitemap, robots', async () => {
  const app = make();
  const res = await get(app, '/p/' + encodeURIComponent(ODD));
  assert.equal(await res.text(), 'place:' + ODD);
  const map = await (await get(app, '/sitemap.xml')).text();
  const locs = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 7 + R.length + 1);
  for (const r of R) assert.ok(locs.includes('https://x.test/p/' + encodeURIComponent(r.slug).replaceAll("'", '&#39;')));
  assert.ok(locs.includes('https://x.test/q/q-1'));
  assert.ok(locs.includes('https://x.test/receipt'));
  assert.doesNotMatch(locs.join(''), /[<>"]/);
  assert.equal(await (await get(app, '/robots.txt')).text(), 'User-agent: *\nAllow: /\n\nSitemap: https://x.test/sitemap.xml\n');
});

test('KV 가 없거나 실패하거나 모양이 틀리면 seed, 오래되면 stale', async () => {
  const broken = { WEEKLY: { get: async () => { throw new Error('boom'); } } };
  for (const e of [broken, env(null), env({})]) {
    const res = await get(make(), '/', e);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'home:2026-12-01:true:true');
  }
  assert.equal(await (await get(make(), '/')).text(), 'home:2026-12-27:false:true');
});

test('KV 값은 5분 보관, health 는 세 값만', async () => {
  let t = NOW, reads = 0;
  const e = { WEEKLY: { get: async (k) => (k === 'latest' && reads++, W) } };
  const app = make({ now: () => t });
  await get(app, '/', e); t += 299_000; await get(app, '/why', e);
  assert.equal(reads, 1);
  t += 2000;
  const res = await get(app, '/health', e);
  assert.equal(reads, 2);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await res.json(), { week: W.week, readAt: W.readAt, answers: 3 });
});

test('예상 못한 오류는 500 화면, oops 도 깨지면 글자', async () => {
  const boom = () => { throw new Error('secret detail'); };
  const res = await get(make({}, { ...fake, home: boom }), '/');
  assert.equal(res.status, 500);
  assert.equal(await res.text(), 'oops');
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const plain = await get(make({}, { ...fake, home: boom, oops: boom }), '/');
  assert.equal(plain.status, 500);
  assert.doesNotMatch(await plain.text(), /secret/);
});

test('규정을 안 본 GenRank 장소는 unchecked 로 열리고 sitemap 에는 없다', async () => {
  const places = {
    '새 장소': { name: '새 장소', q: { 'entertainment-best-general-13': 1, 'entertainment-best-general-14': 3 } },
    '에버랜드': { name: '다른 이름', q: {} },
  };
  let got;
  const app = make({}, { ...fake, place: (ctx, rule) => (got = rule, 'place') });
  const e = env({ ...W, places });
  assert.equal((await get(app, '/p/' + encodeURIComponent('새 장소'), e)).status, 200);
  assert.deepEqual(got, { slug: '새 장소', name: '새 장소', tag: '동물원', status: 'unchecked' });
  await get(app, '/p/' + encodeURIComponent('에버랜드'), e);
  assert.equal(got, R[0]);
  assert.equal((await get(app, '/p/constructor', e)).status, 404);
  assert.ok(!(await (await get(app, '/sitemap.xml', e)).text()).includes(encodeURIComponent('새 장소')));
});

test('저장소가 느리거나 못 읽거나, API 를 못 읽은 때를 화면에 알린다', async () => {
  let ctx;
  const view = { ...fake, home: (c) => (ctx = c, 'home') }, kv = (get) => ({ WEEKLY: { get } });
  await get(make({}, view), '/', kv(async (k) => (k === 'latest' ? W : null)));
  assert.equal(ctx.trouble, null);
  const bad = await get(make({}, view), '/', kv(async () => { throw new Error('boom'); }));
  assert.equal(bad.headers.get('cache-control'), 'no-store');
  assert.equal(ctx.trouble, 'store'); assert.equal(ctx.W.week, '2026-12-01');
  const t = performance.now();
  await get(make({}, view), '/', kv(() => new Promise(() => {})));
  assert.equal(ctx.trouble, 'store'); assert.ok(performance.now() - t < 2500);
  const at = '2027-01-03T15:05:00.000Z', failed = kv(async (k) => (k === 'latest' ? W : { at }));
  await get(make({ now: () => Date.parse(at) + 60_000 }, view), '/', failed);
  assert.deepEqual(ctx.trouble, { at }); assert.equal(ctx.W.week, W.week);
  // 가진 주(12/27)를 다시 확인하다 실패한 기록은 다음 주 일요일에도, 저장소가 비어 있어도 알리지 않는다
  const early = kv(async (k) => (k === 'latest' ? W : { at: '2026-12-30T21:55:00.000Z' }));
  await get(make({ now: () => Date.parse('2027-01-03T03:00:00Z') }, view), '/', early);
  assert.equal(ctx.trouble, null);
  await get(make({ fallback: W }, view), '/', kv(async (k) => (k === 'latest' ? null : { at: '2026-12-30T15:00:00.000Z' })));
  assert.equal(ctx.trouble, null);
});

test('못 읽은 뒤에는 15초 지나면 다시 읽는다', async () => {
  let t = NOW, ok = false, ctx;
  const app = make({ now: () => t }, { ...fake, home: (c) => (ctx = c, 'home') }), e = { WEEKLY: { get: async (k) => { if (!ok) throw new Error('boom'); return k === 'latest' ? W : null; } } };
  await get(app, '/', e); ok = true; t += 14_000; await get(app, '/', e);
  assert.equal(ctx.trouble, 'store');
  t += 2000; await get(app, '/', e);
  assert.equal(ctx.trouble, null);
});
