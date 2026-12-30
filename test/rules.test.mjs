// 실제 규정 자료와 실제 화면 함수를 맞춰 본다. 화면 문구에는 기대지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { place } from '../src/view.js';
import R from '../src/rules.json' with { type: 'json' };
import W from '../src/seed.json' with { type: 'json' };
import law from '../src/law.json' with { type: 'json' };

const ctx = { W, R, law, origin: 'https://x.test', stale: false };
function check(rule) {
  const html = place(ctx, rule);
  assert.match(html, /<html[\s>]/i, rule.slug);
  for (const [, url] of html.matchAll(/(?:href|src)="((?:https?:)?\/\/[^"]*)"/g)) assert.match(url, /^https:\/\//, rule.slug);
}

test('모든 규정과 unchecked 장소가 HTML 이 되고 외부 링크는 https', () => {
  for (const rule of R) check(rule);
  const [slug, p] = Object.entries(W.places).find(([s]) => !R.some((r) => r.slug === s)) ?? ['새-장소', { name: '새 장소' }];
  check({ slug, name: p.name, tag: '박물관', status: 'unchecked' });
});

test('free 와 no_youth 는 근거 글이 있다', () => {
  for (const r of R) if (['free', 'no_youth'].includes(r.status)) assert.ok(r.quote || r.other || r.note, r.slug);
});

test('accept 는 공식 문장에 청소년증이 있다', () => {
  for (const r of R) if (r.status === 'accept') assert.match(r.quote ?? '', /청소년 ?증/, r.slug);
});
