// GenRank.com API를 읽어 화면에 쓸 만큼만 남긴다. 키는 서버 비밀값이고 화면과 저장소에 나오지 않는다.
import { tidy, learn, TIDY } from './tidy.js';
import rules from './rules.json' with { type: 'json' };
learn(rules);
export const API = 'https://www.genrank.com/api/v2';
export const SITE = 'https://www.genrank.com/ko-kr';

// AI가 갈 곳을 추천한 질문. 장소 화면과 질문 화면의 바탕이다.
export const PLACE_QUESTIONS = {
  'entertainment-best-general-10': '테마파크', 'theme-parks-offer-experience-ko': '테마파크', 'entertainment-best-general-12': '워터파크',
  'entertainment-best-general-13': '아쿠아리움', 'entertainment-best-general-14': '동물원', 'sports-best-general-7': '스키장',
  'cultural-best-general-8': '박물관', 'cultural-best-general-9': '미술관', 'educational-attractions-families-ko': '배움터',
  'travel-attractions-best-general': '관광 명소', 'attractions-families-ko': '관광 명소', 'travel-attractions-best-general-2': '실내 명소',
  'travel-attractions-best-general-3': '야경', 'travel-attractions-best-general-4': '데이트',
};
// 낱말을 세는 범위: 청소년이 돈을 내고 가거나 쓰는 분야
export const COUNT_CATEGORIES = ['places-entertainment', 'places-cultural', 'places-travel-attractions', 'places-sports', 'places-study-cafes', 'events-entertainment', 'software-education', 'software-entertainment', 'services-education', 'services-travel'];
const WORDS = { card: /청소년 ?증/, outside: /학교 ?밖/, teen: /고등학생|중학생|중고생|중·고/ };

// 청소년이 낼 값을 알려 준 줄: 한 줄에 청소년을 가리키는 말(13~18세, 24세 이하처럼 나이로 쓴 것도)과 값(원, 요금, 할인, 무료)이 같이 있다. 초등학생과 대학생은 청소년으로 세지 않는다.
const YOUTH = /청소년|중학생|고등학생|중고생|중·고|(?<!초등|대|유)학생|1[3-8]\s?세?\s?[~∼～-]\s?(?:만\s?)?1[89]\s?세(?!기)|(?:1[89]|2[0-4])\s?세\s?(?:이하|미만|까지)/, FARE = /\d\s*(?:천|만)?\s*원|요금|입장료|할인|우대|무료/;
export const tellsFare = text => text.split('\n').some(l => YOUTH.test(l) && FARE.test(l));

export class GenRankError extends Error { constructor(status) { super('GenRank API ' + status); this.status = status; } }
export async function call(key, path, query = {}) {
  const url = API + path + '?' + new URLSearchParams({ language: 'ko', ...query });
  const res = await fetch(url, { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new GenRankError(res.status);
  return res.json();
}

/** 답변 묶음에서 장소별 추천과 낱말 수를 뽑아 sum에 더한다. a에는 갈 곳을 물은 답변마다 추천한 장소와 청소년 요금을 적었는지만 남긴다. 답변 원문은 남기지 않는다. */
export function reduce(sum, results) {
  for (const r of results) {
    const slug = r.question.slug, tag = PLACE_QUESTIONS[slug], seen = {};
    sum.week ||= r.week_start;                       // 한 주만 센다. 다른 주가 섞이면 버린다
    if (!r.week_start || r.week_start !== sum.week) continue;
    let n = 0;
    for (const a of r.responses) {
      if (!a.response_text) continue;
      n++; sum.answers++;
      const hit = {}, line = { q: slug, ai: a.model_id, s: [], fare: tellsFare(a.response_text) ? 1 : 0 };
      for (const w in WORDS) if (WORDS[w].test(a.response_text)) { sum.words[w]++; hit[w] = 1; }
      if (!tag) continue;
      sum.venue.answers++; if (hit.card) sum.venue.card++; if (hit.outside) sum.venue.outside++;
      for (const e of new Map(a.entities.filter(e => (e.role || 'answer') === 'answer').map(tidy).filter(Boolean).map(e => [e.slug, e])).values()) {
        const p = sum.places[e.slug] ||= { name: e.name, answers: 0, card: 0, ai: [], q: {} };
        p.answers++; if (hit.card) p.card++;
        if (!p.ai.includes(a.model_id)) p.ai.push(a.model_id);
        p.q[slug] = (p.q[slug] || 0) + 1; seen[e.slug] = 1; line.s.push(e.slug);
      }
      sum.a.push(line);
    }
    sum.questions++;
    if (tag) sum.venue.questions++;
    if (tag) sum.q[slug] = { text: r.question.text, tag, answers: n, places: Object.keys(seen) };
  }
  return sum;
}
export const empty = (week = null) => ({ tidy: TIDY, week, questions: 0, answers: 0, words: { card: 0, outside: 0, teen: 0 }, venue: { questions: 0, answers: 0, card: 0, outside: 0 }, places: {}, q: {}, a: [] });

const BATCH = 6;
/** 갈래마다 살아 있는 질문을 모은다. */
export async function questionSlugs(key) {
  const slugs = new Set(Object.keys(PLACE_QUESTIONS));
  for (const c of COUNT_CATEGORIES) for (const q of (await call(key, `/categories/${c}/questions`, { limit: 200 })).questions) if (q.status === 'active') slugs.add(q.slug);
  return [...slugs];
}
/** 지난주와 견줄 만큼만 남긴다. */
export const brief = w => w && { tidy: TIDY, week: w.week, answers: w.answers, words: w.words, venue: w.venue, places: Object.fromEntries(Object.entries(w.places).map(([k, p]) => [k, p.answers])) };
/** 한 번에 질문 6개씩 읽는다. 일이 남아 있으면 다음 호출이 이어받는다. */
export async function step(env, now = new Date()) {
  const kv = env.WEEKLY; let job = await kv.get('job', 'json');
  const latest = await kv.get('latest', 'json');
  if (job && (job.sum?.tidy !== TIDY || !job.sum.a)) job = null;                     // 읽는 도중 배포가 바뀌면 처음부터 다시
  if (!job) {
    const probe = await call(env.GENRANK_API_KEY, '/questions/results', { slugs: 'entertainment-best-general-10' });
    const week = probe.results?.[0]?.week_start;
    if (!week || (latest && week <= latest.week)) return 'same week';
    job = { todo: await questionSlugs(env.GENRANK_API_KEY), sum: empty(week) };
  } else {
    const part = job.todo.splice(0, BATCH);
    reduce(job.sum, (await call(env.GENRANK_API_KEY, '/questions/results', { slugs: part.join(',') })).results);
  }
  if (job.todo.length) { await kv.put('job', JSON.stringify(job), { expirationTtl: 86400 }); return job.todo.length + ' left'; }
  await kv.delete('job');
  if (job.sum.answers < Math.max(1, (latest?.answers || 0) / 2)) return 'too few answers';   // 덜 읽힌 자료로 멀쩡한 자료를 덮지 않는다
  await kv.put('latest', JSON.stringify({ ...job.sum, prev: brief(latest), readAt: now.toISOString() }));
  return 'done';
}
