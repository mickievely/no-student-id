// 붙여넣은 글에서 장소를 얼마나 잘 찾는지 GenRank 답변 원문(cache/, 저장소에 없음)으로 잰다. API를 부르지 않는다.
import { readFileSync, readdirSync } from 'node:fs'; import { findPlaces } from '../public/fare.js'; import { tidy } from '../src/tidy.js'; import { PLACE_QUESTIONS } from '../src/genrank.js';
const R = JSON.parse(readFileSync(new URL('../src/rules.json', import.meta.url), 'utf8')), P = R.map(r => ({ s: r.slug, n: [r.name, ...(r.alias || [])] })), ours = new Set(R.map(r => r.slug));
const d = new URL('../cache/', import.meta.url), seen = new Map(); for (const f of readdirSync(d)) for (const r of JSON.parse(readFileSync(new URL(f, d), 'utf8')).results || []) if (r.week_start) seen.set(r.question.slug, r);
let n = 0, all = 0, hit = 0; for (const [q, r] of seen) if (PLACE_QUESTIONS[q]) for (const a of r.responses) if (a.response_text) { n++; const got = new Set(findPlaces(a.response_text, P).map(h => h.s)); for (const s of new Set(a.entities.filter(e => (e.role || 'answer') === 'answer').map(tidy).filter(e => e && ours.has(e.slug)).map(e => e.slug))) { all++; if (got.has(s)) hit++; } }
console.log(`답변 ${n}편, 추천된 장소 ${all}번 중 ${hit}번 찾음 (${(hit / all * 100).toFixed(1)}%)`);
