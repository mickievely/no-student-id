import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tellsFare, reduce, empty } from '../src/genrank.js';
import { finding } from '../src/view.js';

test('청소년 요금을 적은 줄만 센다', () => {
  for (const t of ['성인 4,000원, 청소년·어린이 2,000원', '고등학생은 무료예요', '학생 할인이 있어요', '만 24세 이하 무료', '13~18세 3,000원', '만 13세 ~ 만 18세 3,000원']) assert.equal(tellsFare(t), true, t);
  for (const t of ['초등학생 동반 가족 | 무료', '대학생 할인', '청소년과 가기 좋아요\n성인 5,000원', '유아 ~ 중학생 | 천체, 공룡', '6세 이하 무료', '65세 이상 무료', '조선 17~18세기 백자를 무료로 봐요', '유학생 할인', '']) assert.equal(tellsFare(t), false, t);
});

test('갈 곳을 물은 답변마다 추천한 장소와 요금 표시를 남기고, 다른 질문은 남기지 않는다', () => {
  const e = (name) => ({ slug: name, name }), week_start = '2026-12-27';
  const answer = (response_text, ...names) => ({ model_id: 'x/y', response_text, entities: names.map(e) });
  const sum = reduce(empty(week_start), [
    { week_start, question: { slug: 'cultural-best-general-8', text: '박물관' }, responses: [answer('청소년 1,000원', '가관', '가관', '나관'), answer('좋아요', '나관'), answer('', '다관')] },
    { week_start, question: { slug: 'other', text: '학원' }, responses: [answer('청소년 할인', '라학원')] },
  ]);
  assert.deepEqual(sum.a, [{ q: 'cultural-best-general-8', ai: 'x/y', s: ['가관', '나관'], fare: 1 }, { q: 'cultural-best-general-8', ai: 'x/y', s: ['나관'], fare: 0 }]);
});

test('seed의 답변 목록은 집계와 맞는다', () => {
  const W = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8')), n = {};
  assert.equal(W.a.length, W.venue.answers);
  for (const x of W.a) for (const s of x.s) n[s] = (n[s] || 0) + 1;
  for (const [s, p] of Object.entries(W.places)) assert.equal(n[s], p.answers, s);
});

test('화면의 발견은 규정과 답변에서 계산한 값과 같다', () => {
  const json = (f) => JSON.parse(readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')), W = json('seed.json'), R = json('rules.json'), year = new Date(Date.now() + 324e5).getUTCFullYear();
  const list = R.filter((r) => ['age', 'accept'].includes(r.status) && !(r.bornYear && r.bornYear !== year) && r.adult?.won != null && (r.freeHi != null || r.youth?.won < r.adult.won) && W.places[r.slug]), on = new Set(list.map((r) => r.slug)), hit = W.a.filter((a) => a.s.some((s) => on.has(s))), f = finding({ W, R });
  assert.equal(f.list.length, on.size);
  assert.equal(f.total, list.reduce((t, r) => t + r.adult.won - (r.freeHi != null ? 0 : r.youth.won), 0));
  assert.deepEqual([f.ai.n, f.ai.told], [hit.length, hit.filter((a) => a.fare).length]);
});
