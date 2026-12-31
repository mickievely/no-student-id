import { test } from 'node:test';
import assert from 'node:assert/strict';
import { side, watcher, ends, ics } from '../public/counter.js';

const at = Date.parse('2026-12-31T03:00:00Z'); // 한국 12월 31일 낮

test('폰을 눕히면 직원 쪽, 세우면 내 쪽, 사이에서는 그대로', () => {
  assert.equal(side('me', 55), 'me'); assert.equal(side('me', 25), 'me'); assert.equal(side('me', 5), 'staff'); assert.equal(side('me', -40), 'staff');
  assert.equal(side('staff', 25), 'staff'); assert.equal(side('staff', 40), 'me');
  assert.equal(side('me', 5, 70), 'me'); assert.equal(side('me', NaN), 'me'); assert.equal(side('me', null), 'me'); assert.equal(side('me', 170), 'me');
});

test('잠깐 흔들린 것과 처음부터 눕혀 둔 것은 바꾸지 않는다', () => {
  const run = (list) => { const out = [], w = watcher((s) => out.push(s)); for (const [t, b] of list) w(b, 0, t); return out; };
  assert.deepEqual(run([[0, 55], [100, 5], [200, 55], [900, 55]]), []);
  assert.deepEqual(run([[0, 55], [100, 5], [300, 4], [500, 3], [600, 2], [900, 50], [1300, 50]]), ['staff', 'me']);
  assert.deepEqual(run([[0, 0], [1000, 0], [2000, 1]]), []);
  assert.deepEqual(run([[0, 0], [500, 60], [900, 60], [1000, 5], [1400, 5]]), ['me', 'staff']);
});

test('청소년 요금이 끝나는 날까지', () => {
  assert.deepEqual(ends(2010, 6, 15, at), { over: false, days: 897, years: 2, months: 5, end: '2029-06-15', about: false });
  assert.deepEqual(ends(2008, 1, 1, at), { over: false, days: 1, years: 0, months: 0, end: '2027-01-01', about: false });
  assert.equal(ends(2007, 12, 31, at).over, true);
  assert.equal(ends(2010, 6, undefined, at).about, true);
  assert.equal(ends(2008, 2, 29, at).end, '2027-02-28');
  assert.equal(ends(NaN, 5, 1, at), null); assert.equal(ends(2010, 0, 1, at), null);
  // 한국 자정 바로 뒤에는 날짜가 넘어간다
  assert.equal(ends(2008, 1, 1, Date.parse('2026-12-31T15:00:01Z')).over, true);
});

test('가로로 든 폰은 gamma로 본다', () => {
  for (const angle of [90, 270, -90]) { assert.equal(side('me', 2, -75, angle), 'me'); assert.equal(side('me', 2, -25, angle), 'me'); assert.equal(side('me', 2, 8, angle), 'staff'); assert.equal(side('staff', 3, 60, angle), 'me'); assert.equal(side('staff', 178, 70, angle), 'me'); assert.equal(side('me', 70, 5, angle), 'me'); }
  assert.equal(side('staff', 50, 0, 180), 'me');
  const out = [], w = watcher((s) => out.push(s)); // 세로로 읽다가 가로로 돌려도 뒤집히지 않고, 가로에서 눕혔다 거두면 바뀐다
  for (const [t, b, g, a] of [[0, 55, 0, 0], [100, 3, -70, 90], [200, 3, -70, 90], [900, 3, -70, 90]]) w(b, g, t, a);
  assert.deepEqual(out, []);
  for (const [t, g] of [[1000, -5], [1400, -5], [1500, -70], [1900, -70]]) w(3, g, t, 90);
  assert.deepEqual(out, ['staff', 'me']);
});

test('달력 파일', () => {
  const t = ics({ end: '2029-06-15', url: 'https://no-student-id.example.workers.dev/', now: at });
  assert.match(t, /DTSTART;VALUE=DATE:20290516\r\n/); assert.match(t, /DTSTART;VALUE=DATE:20290615\r\nDTEND;VALUE=DATE:20290616/); assert.equal(t.match(/BEGIN:VEVENT/g).length, 2);
  assert.doesNotMatch(t, /생일|2010|만 1/); assert.ok(t.endsWith('END:VCALENDAR\r\n'));
  for (const line of t.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.equal(ics({ end: '2027-01-10', url: 'https://x.test/', now: at }).match(/BEGIN:VEVENT/g).length, 1);
});
