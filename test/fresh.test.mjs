import test from 'node:test'; import assert from 'node:assert/strict'; import { fresh } from '../src/index.js';
test('기한이 지난 요금은 한국 날짜로 다음 날부터 지운다', () => {
  const R = [{ until: '2027-02-28', youth: 1, adult: 2, note: null }, { until: null, youth: 1, adult: 2, note: 'x' }];
  assert.equal(fresh(R, Date.parse('2027-02-28T14:59:00Z'))[0].youth, 1);
  const after = fresh(R, Date.parse('2027-02-28T15:00:00Z'));
  assert.equal(after[0].youth, null); assert.equal(after[0].adult, null); assert.match(after[0].note, /기한/); assert.equal(after[1].adult, 2); assert.equal(R[0].youth, 1);
});
test('미리 확인한 새해 표는 한국 1월 1일 0시부터 쓴다', () => {
  const R = [{ name: '가', born: [2008, 2013], bornYear: 2026, checked: '2026-12-30', note: '옛', next: { year: 2027, born: [2009, 2014], checked: '2026-12-31', note: '새' } }];
  assert.deepEqual(fresh(R, Date.parse('2026-12-31T14:59:59Z'))[0], { name: '가', born: [2008, 2013], bornYear: 2026, checked: '2026-12-30', note: '옛' });
  assert.deepEqual(fresh(R, Date.parse('2026-12-31T15:00:00Z'))[0], { name: '가', born: [2009, 2014], bornYear: 2027, checked: '2026-12-31', note: '새' });
});
