import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { reduce, empty, brief, PLACE_QUESTIONS } from '../src/genrank.js';

registerHooks({
  resolve: (spec, context, next) => spec === './view.js' && context.parentURL?.endsWith('/src/index.js')
    ? { url: 'data:text/javascript,', shortCircuit: true }
    : next(spec, context),
});
const { createApp } = await import('../src/index.js');

const realFetch = globalThis.fetch, realLog = console.log, realError = console.error;
afterEach(() => { globalThis.fetch = realFetch; console.log = realLog; console.error = realError; });

const RAW = '원문표시-청소년증-고등학생';
const result = (slug, week = '2026-12-27') => ({
  question: { slug, text: '질문 ' + slug }, week_start: week,
  responses: [{ model_id: 'm', response_text: RAW, entities: [{ slug: '에버랜드', name: '에버랜드', role: 'answer' }] }],
});
function kv(initial = {}) {
  const data = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    data,
    get: async (k) => (data.has(k) ? JSON.parse(data.get(k)) : null),
    put: async (k, v) => { data.set(k, v); },
    delete: async (k) => { data.delete(k); },
  };
}
const extra = Array.from({ length: 50 }, (_, i) => 'extra-' + i);
function api({ week = '2026-12-27', fail = [] } = {}) {
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    calls.push(url);
    const failure = fail.shift();
    if (failure === 'timeout') throw new DOMException('took too long', 'TimeoutError');
    if (failure) return new Response('응답 본문 비밀', { status: failure });
    if (url.pathname.includes('/categories/')) return Response.json({ questions: extra.map((slug) => ({ slug, status: 'active' })) });
    return Response.json({ results: url.searchParams.get('slugs').split(',').map((s) => result(s, week)) });
  };
  return calls;
}
function capture() {
  const lines = [];
  console.log = console.error = (...a) => lines.push(a.join(' '));
  return lines;
}
const app = createApp({});
const KEY = 'test-key-not-real';
const run = (store) => app.scheduled({}, { WEEKLY: store, GENRANK_API_KEY: KEY });

test('여러 번에 나눠 끝나고, 429·500·시간 초과 뒤에도 이어받는다', async () => {
  const fail = [], store = kv(), lines = capture();
  api({ fail });
  await run(store);
  const total = Object.keys(PLACE_QUESTIONS).length + extra.length;
  assert.equal((await store.get('job')).todo.length, total);
  for (const failure of [429, 500, 'timeout']) {
    const before = store.data.get('job');
    fail.push(failure);
    await run(store);
    assert.equal(store.data.get('job'), before, String(failure));
    assert.equal(store.data.has('latest'), false);
  }
  assert.deepEqual(lines.slice(-3), ['genrank step failed 429', 'genrank step failed 500', 'genrank step failed TimeoutError']);
  let steps = 0;
  while (store.data.has('job')) { await run(store); assert.ok(++steps <= total); }
  assert.equal(steps, Math.ceil(total / 6));
  const latest = await store.get('latest');
  assert.equal(latest.week, '2026-12-27');
  assert.equal(latest.questions, total);
  assert.ok(latest.readAt);
  assert.doesNotMatch(store.data.get('latest'), new RegExp(RAW));
  assert.doesNotMatch(lines.join('\n'), new RegExp(KEY + '|비밀'));
});

test('첫 호출이 실패하면 실패한 때만 적고, 다음에 성공하면 지운다', async () => {
  const store = kv();
  capture();
  for (const failure of [429, 500, 'timeout']) {
    api({ fail: [failure] });
    await run(store);
    assert.deepEqual([...store.data.keys()], ['failed']);
    assert.deepEqual(Object.keys(await store.get('failed')), ['at']);
  }
  api(); await run(store);
  assert.equal(store.data.has('failed'), false);
});

test('새 주가 없으면 한 번만 묻고 끝낸다', async () => {
  const store = kv({ latest: { week: '2026-12-27' } }), lines = capture(), calls = api();
  await run(store);
  assert.equal(calls.length, 1);
  assert.equal(store.data.has('job'), false);
  assert.deepEqual(lines, ['genrank step same week']);
});

test('reduce 는 답변 원문을 남기지 않는다', () => {
  const sum = reduce(empty(), [result('entertainment-best-general-10'), result('extra-1')]);
  assert.equal(sum.answers, 2);
  assert.equal(sum.words.card, 2);
  assert.doesNotMatch(JSON.stringify(sum), new RegExp(RAW));
});

async function finish(store) {
  let n = 0;
  do { await run(store); assert.ok(++n < 100); } while (store.data.has('job'));
}
const old = () => ({ ...reduce(empty(), [result('entertainment-best-general-10', '2026-12-20')]), readAt: '2026-12-21T00:00:00Z' });

test('새 자료를 저장할 때 지난주를 brief 로 prev 에 남긴다', async () => {
  const before = old(), store = kv({ latest: before });
  capture(); api();
  await finish(store);
  const latest = await store.get('latest');
  assert.equal(latest.week, '2026-12-27');
  assert.deepEqual(latest.prev, brief(before));
  assert.deepEqual(latest.prev.places, { '에버랜드': 1 });
  assert.equal(latest.prev.prev, undefined);
});

test('빈 결과는 멀쩡한 자료를 덮지 않는다', async () => {
  const store = kv({ latest: old() }), lines = capture();
  const kept = store.data.get('latest');
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    if (url.pathname.includes('/categories/')) return Response.json({ questions: [] });
    const slugs = url.searchParams.get('slugs');
    return Response.json({ results: slugs === 'entertainment-best-general-10' ? [result(slugs)] : [] });
  };
  await finish(store);
  assert.equal(store.data.get('latest'), kept);
  assert.equal(lines.at(-1), 'genrank step too few answers');
});

test('주가 섞이면 한 주만 센다', () => {
  for (const weeks of [['2026-12-20', '2026-12-27'], ['2026-12-27', '2026-12-20']]) {
    const sum = reduce(empty(), weeks.map((w, i) => result('extra-' + i, w)));
    assert.equal(sum.week, weeks[0]);
    assert.equal(sum.answers, 1);
    assert.equal(sum.questions, 1);
  }
});
