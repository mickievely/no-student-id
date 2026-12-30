// 서버(src/genrank.js)와 화면(app.js)이 같이 쓰는 글 읽기. 브라우저에서는 붙여넣은 글을 이 안에서만 읽고 어디로도 보내지 않는다.

// 청소년이 낼 값을 알려 준 줄: 한 줄에 청소년을 가리키는 말(13~18세, 24세 이하처럼 나이로 쓴 것도)과 값(원, 요금, 할인, 무료)이 같이 있다. 초등학생, 대학생, 유학생은 청소년으로 세지 않는다.
const YOUTH = /청소년|중학생|고등학생|중고생|중·고|(?<!초등|대|유)학생|1[3-8]\s?세?\s?[~∼～-]\s?(?:만\s?)?1[89]\s?세(?!기)|(?:1[89]|2[0-4])\s?세\s?(?:이하|미만|까지)/, FARE = /\d\s*(?:천|만)?\s*원|요금|입장료|할인|우대|무료/;
export const tellsFare = text => text.split('\n').some(l => YOUTH.test(l) && FARE.test(l));

const SKIP = /[\s()[\]·・,.\-_*'"‘’“”]/;
/** 띄어쓰기와 문장부호를 뺀 글과, 글자마다 원래 자리. 줄이 바뀌면 이어 읽지 않는다. */
function squeeze(text) {
  let s = ''; const at = [];
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '\n') { s += '\n'; at.push(i); } else if (!SKIP.test(c)) { s += c.toLowerCase(); at.push(i); } }
  return { s, at };
}
// 이름에 다른 장소의 이름이 들어 있는 곳. 롯데월드타워를 롯데월드로 읽지 않게 먼저 자리를 차지한다.
const OTHER = ['롯데월드타워', '롯데월드몰', '롯데월드 민속박물관', '국립생태원 에코플랫폼', '하이원 추추파크', '비발디파크 스노위랜드', '경주월드컵', '서울 스카이라인', '뮤지엄 산책', '뮤지엄 산업', '한가람역', '한가람고', '비발디의', '곤지암 화담숲', '곤지암역', '서울대공원 캠핑장', '부산 어린이대공원'];
const WORD = /[0-9a-z가-힣]/i;
/** 글에서 장소를 찾는다. places: [{ s: slug, n: [이름, 다른 이름…] }] → 나온 순서대로 [{ s, from, to }]. 긴 이름부터 보고, 한 번 찾은 자리는 다시 쓰지 않는다.
 *  다섯 글자가 안 되는 이름은 앞에 글자가 붙어 있거나 이름에 없는 띄어쓰기가 있으면 다른 말로 본다 ('서울 관광'은 '서울관'이 아니다). */
export function findPlaces(text, places) {
  text = text.normalize('NFC');
  const { s, at } = squeeze(text), used = new Uint8Array(s.length), hits = [], seen = new Set();
  const names = [...places, { s: null, n: OTHER }].flatMap(p => p.n.map(n => ({ n: squeeze(n.normalize('NFC')).s, s: p.s, gap: SKIP.test(n.trim()), last: n.trim().split(/\s+/).pop().length }))).filter(x => x.n.length >= 3 && !seen.has(x.n + x.gap) && seen.add(x.n + x.gap)).sort((a, b) => !b.s - !a.s || b.n.length - a.n.length);   // 다른 곳의 이름이 먼저
  for (const { n, s: slug, gap, last } of names) for (let i = s.indexOf(n); i >= 0; i = s.indexOf(n, i + 1)) {
    const from = at[i], to = at[i + n.length - 1] + 1;
    if (used.subarray(i, i + n.length).some(Boolean)) continue;
    if (n.length < 5 && (WORD.test(text[from - 1] || '') || (!gap && to - from > n.length))) continue;
    if (last > 1 && /\s\S$/.test(text.slice(from, to))) continue;      // '시립 미술 관련'처럼 끝 글자만 다음 말에서 가져온 것
    used.fill(1, i, i + n.length); if (slug) hits.push({ s: slug, from, to });
  }
  return hits.sort((a, b) => a.from - b.from);
}
