// 받아 둔 API 원본(cache/, 저장소에 없음)으로 src/seed.json을 다시 계산한다. API를 부르지 않는다.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { reduce, empty } from '../src/genrank.js';
const d = new URL('../cache/', import.meta.url), seen = new Map(); for (const f of readdirSync(d)) { const j = JSON.parse(readFileSync(new URL(f, d), 'utf8')); for (const r of j.results || []) if (r.week_start) seen.set(r.question.slug, r); }
const week = [...seen.values()].map(r => r.week_start).sort().at(-1), sum = empty(week); reduce(sum, [...seen.values()]); sum.prev = null; sum.readAt = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8')).readAt;
writeFileSync(new URL('../src/seed.json', import.meta.url), JSON.stringify(sum)); console.log(sum.week, sum.questions, sum.answers, sum.words, sum.venue, Object.keys(sum.places).length, 'places');
