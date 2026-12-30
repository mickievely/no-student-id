import test from 'node:test'; import assert from 'node:assert/strict'; import { fresh } from '../src/index.js';
test('기한이 지난 요금은 한국 날짜로 다음 날부터 지운다', () => {
  const R = [{ until: '2027-02-28', youth: 1, adult: 2, note: null }, { until: null, youth: 1, adult: 2, note: 'x' }];
  assert.equal(fresh(R, Date.parse('2027-02-28T14:59:00Z'))[0].youth, 1);
  const after = fresh(R, Date.parse('2027-02-28T15:00:00Z'));
  assert.equal(after[0].youth, null); assert.equal(after[0].adult, null); assert.match(after[0].note, /기한/); assert.equal(after[1].adult, 2); assert.equal(R[0].youth, 1);
});
