// 창구에서 쓰는 계산: 폰을 내밀었는지, 청소년 요금이 언제 끝나는지. 센서 값과 태어난 달은 이 기기 밖으로 나가지 않는다.

/** 폰을 어느 쪽이 보고 있나. beta: 화면을 세우면 90, 눕히면 0, 직원 쪽으로 넘기면 음수. 읽을 때는 보통 35~75도다.
 *  폰을 가로로 들면(angle 90, 270) 앞뒤 기울기가 gamma로 온다. 세우면 90에 가깝고 눕히면 0이다. 가로에서는 gamma가 90을 넘으면 부호가 바뀌어 넘어간 쪽을 알 수 없어서 크기만 본다.
 *  손떨림으로 오락가락하지 않게 내밀 때(18도 아래)와 거둘 때(32도 위)의 기준을 다르게 둔다. 옆으로 많이 기울면 그대로 둔다. */
export function side(prev, beta, gamma = 0, angle = 0) {
  if (!Number.isFinite(beta)) return prev;
  if (Math.abs(angle) % 180 === 90) { const g = Math.abs(gamma ?? NaN), b = Math.abs(beta) > 90 ? 180 - Math.abs(beta) : Math.abs(beta); return b > 50 ? prev : g < 18 ? 'staff' : g > 32 ? 'me' : prev; }
  if (Math.abs(gamma) > 50) return prev;
  if (beta < 18 && beta > -75) return 'staff';
  if (beta > 32 && beta < 130) return 'me';
  return prev;
}
/** 같은 쪽이 hold 밀리초 넘게 이어질 때만 바꾼다. 처음 받은 값은 기준으로만 삼아서, 책상에 눕혀 둔 채 열면 저절로 뒤집히지 않는다. */
export function watcher(change, hold = 350) {
  let now = null, next = null, since = 0, was = 0;
  return (beta, gamma, t, angle = 0) => {
    // 화면이 가로세로로 돌아가면 각도의 뜻이 바뀌므로, 지금 쪽을 지키며 기준만 다시 잡는다
    if (angle !== was) { was = angle; since = t; if (now !== null) next = now; return; }
    const s = side(next ?? now ?? 'me', beta, gamma, angle);
    if (now === null) { now = next = s; return; }
    if (s !== next) { next = s; since = t; }
    if (next !== now && t - since >= hold) { now = next; change(now); }
  };
}

const korea = at => new Date(at + 324e5);
/** 만 18세까지인 청소년 요금이 끝나는 날: 만 19세 생일. y 태어난 해, m 달(1~12), d 날. 날을 모르면 그달 1일로 세고 about을 붙인다. */
export function ends(y, m, d, at = Date.now()) {
  if (!(y > 1900 && m >= 1 && m <= 12)) return null;
  const last = new Date(Date.UTC(y + 19, m, 0)).getUTCDate(), day = d >= 1 && d <= 31 ? Math.min(d, new Date(Date.UTC(y + 19, m - 1, d)).getUTCMonth() === m - 1 ? d : last) : 1;
  const end = Date.UTC(y + 19, m - 1, day), k = korea(at), today = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()), days = Math.round((end - today) / 864e5);
  if (days <= 0) return { over: true, days: 0, years: 0, months: 0, end: new Date(end).toISOString().slice(0, 10), about: !d };
  let months = (y + 19 - k.getUTCFullYear()) * 12 + (m - 1 - k.getUTCMonth()); if (day < k.getUTCDate()) months--;
  return { over: false, days, years: Math.floor(months / 12), months: months % 12, end: new Date(end).toISOString().slice(0, 10), about: !d };
}
/** 달력 파일: 어른 요금이 되는 날과, 그 30일 전. 알림을 무시하는 달력 앱이 있어 30일 전도 일정으로 넣는다. 태어난 날이라는 말은 넣지 않는다. */
export function ics({ end, url, now = Date.now() }) {
  const day = ms => new Date(ms).toISOString().slice(0, 10).replace(/-/g, ''), stamp = new Date(now).toISOString().replace(/[-:]|\.\d+/g, ''), last = Date.parse(end), soon = last - 30 * 864e5;
  const event = (at, id, title, text) => ['BEGIN:VEVENT', `UID:${id}-${day(at)}@no-student-id`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(at)}`, `DTEND;VALUE=DATE:${day(at + 864e5)}`, `SUMMARY:${title}`, `DESCRIPTION:${text}`, `URL:${url}`, 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//no-student-id//KO', ...(soon > now ? event(soon, 'soon', '청소년 요금 30일 남음', '덜 낼 수 있는 곳을 확인하세요.') : []), ...event(last, 'last', '오늘부터 어른 요금', '청소년 요금은 어제까지예요.'), 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
/** 달력 형식은 한 줄을 75바이트 안으로 접으라고 한다. 글자 가운데를 자르지 않는다. */
function fold(line) {
  const size = new TextEncoder(); let out = '', n = 0;
  for (const c of line) { const w = size.encode(c).length; if (n + w > 74) { out += '\r\n '; n = 1; } out += c; n += w; }
  return out;
}
