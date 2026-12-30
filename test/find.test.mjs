import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findPlaces } from '../public/fare.js';

const P = JSON.parse(readFileSync(new URL('../src/rules.json', import.meta.url), 'utf8')).map((r) => ({ s: r.slug, n: [r.name, ...(r.alias || [])] }));
const found = (text) => findPlaces(text, P).map((h) => h.s);

test('AI 답에서 장소를 찾는다', () => {
  assert.deepEqual(found('1. **롯데월드 어드벤처 부산**\n2. 휘닉스 평창, 이월드(대구)'), ['롯데월드-어드벤처-부산', '휘닉스-리조트-평창', '대구-이월드']);
  assert.deepEqual(found('롯데 월드  어드벤처'), ['롯데월드-어드벤처']);
  assert.deepEqual(found('롯데월드타워와 롯데월드몰, 국립생태원 에코플랫폼 서울'), []);
  assert.deepEqual(found('롯데\n월드'), []);
  assert.deepEqual(found(''), []);
});

test('비슷한 말을 장소로 읽지 않는다', () => {
  for (const text of ['서울 관광 명소를 추천해 드릴게요', '서울관광재단', '서울 관악산', '경기 전역에서', '경기 전에 먹어요', '서울시립 미술 관련 책', '강남 이섬', '용 평가', '하 이원 생중계', '서울 랜드마크', '비 발디 연주회', '잠실 롯데월드타워', '잠실롯데월드몰', '부산 롯데월드타워', '서울 스카이라인', '뮤지엄 산책', '한가람역 3번 출구', '비발디의 사계', '경주월드컵경기장', '부산 어린이대공원']) assert.deepEqual(found(text), [], text);
  assert.deepEqual(found('2. N서울타워 3. 오월드: 대전 동물원, 과천과학관'), ['n서울타워', '대전-오월드', '대전-오월드', '국립과천과학관']);
  assert.deepEqual(found('국립현대미술관 서울관'), ['국립현대미술관-서울']);
});

test('찾은 자리는 원래 글의 자리다', () => {
  const text = '먼저 **서울 식물원**에 가요', [h] = findPlaces(text, P);
  assert.equal(text.slice(h.from, h.to), '서울 식물원');
});

test('긴 글도 빨리 읽는다', () => {
  const t = performance.now(); findPlaces('에버랜드와 롯데월드 어드벤처에 가 보세요. '.repeat(1000), P);
  assert.ok(performance.now() - t < 1500);
});
