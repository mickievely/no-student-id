import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { code, pack, unpack } from '../public/share.js';

const slugs = JSON.parse(readFileSync(new URL('../src/rules.json', import.meta.url), 'utf8')).map((r) => r.slug);

test('장소 이름표는 서로 겹치지 않는다', () => {
  assert.equal(new Set(slugs.map(code)).size, slugs.length);
  for (const s of slugs) assert.match(code(s), /^[0-9a-z]{4}$/);
});

test('링크에 담은 장소를 그대로 꺼낸다', () => {
  const some = [slugs[3], slugs[0], slugs[3], slugs[10]];
  assert.deepEqual(unpack(pack(some, true), slugs), { slugs: [slugs[3], slugs[0], slugs[10]], told: true });
  assert.equal(unpack(pack(slugs), slugs).slugs.length, 40);
});

test('망가진 링크는 버린다', () => {
  for (const h of ['', '#show', '#r=', '#r=0', '#r=0abc', '#r=2' + code(slugs[0]), '#r=0zzzz', '#r=0<img>', '#r=0' + code(slugs[0]) + '!', null]) assert.equal(unpack(h, slugs), null, String(h));
  assert.deepEqual(unpack('#r=0zzzz' + code(slugs[1]), slugs), { slugs: [slugs[1]], told: false });
});
