// 첫 배포 때 쓸 GenRank 데이터를 API에서 읽어 src/seed.json으로 만든다: node scripts/seed.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import { call, reduce, empty, questionSlugs } from '../src/genrank.js';
const key = readFileSync(new URL('../.dev.vars', import.meta.url), 'ascii').match(/GENRANK_API_KEY=(\S+)/)[1];
const list = await questionSlugs(key), sum = empty(); for (let i = 0; i < list.length; i += 25) reduce(sum, (await call(key, '/questions/results', { slugs: list.slice(i, i + 25).join(',') })).results);
sum.prev = null; sum.readAt = new Date().toISOString(); writeFileSync(new URL('../src/seed.json', import.meta.url), JSON.stringify(sum)); console.log(sum.week, sum.questions, 'questions', sum.answers, 'answers', sum.words, Object.keys(sum.places).length, 'places');
