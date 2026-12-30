// 화면. 서버에서 완성된 HTML 문자열을 만든다. 모양의 출처는 국립공원 매표소 안내판과 요금표다.
// 초록 = 우리가 확인한 안내, 노랑 = 창구에 물어보거나 보여 줄 것, 먹색 = 글자.
const GR = 'https://www.genrank.com/ko-kr';
const NAME = '학생증 없는데요';
const MAKER = 'xdayoungx';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const enc = encodeURIComponent;
const num = n => Number(n || 0).toLocaleString('ko-KR');
const won = n => n === 0 ? '무료' : num(n) + '원';
const has = v => v !== null && v !== undefined && v !== '';
const day = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${m[1]}년 ${+m[2]}월 ${+m[3]}일` : ''; };
const thisYear = () => new Date(Date.now() + 324e5).getUTCFullYear(); // 한국 시각
const http = u => /^https?:\/\//i.test(u || '') ? u : null;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const out = (href, text, cls = '') => `<a${cls && ` class="${cls}"`} href="${esc(href)}" target="_blank" rel="noopener">${text}<span class="sr"> (새 창)</span></a>`;

// status마다 판정, 목록용 짧은 말, 모양, 설명, 창구에 보여 줄 문장이 모두 다르다.
const S = {
  accept: { mark: 'o', big: '청소년증이면 됩니다', short: '청소년증 돼요', why: '공식 안내에 청소년증이 적혀 있어요.', say: '학생증 대신 청소년증을 보여 드릴게요. 청소년 요금으로 부탁드립니다.' },
  age: { mark: 'o', big: '만 나이만 맞으면 됩니다', short: '나이만 봐요', why: '공식 안내에 나이만 적혀 있어요. 나이가 보이는 신분증을 챙기세요.', say: '청소년 요금으로 부탁드립니다. 나이는 신분증으로 보여 드릴게요.' },
  student_only: { mark: 't', big: '학생증만 적혀 있어요. 물어보세요', short: '학생증만 적혀 있어요', why: '청소년증이 되는지는 공식 안내에 없어요. 표를 사기 전에 먼저 물어보세요.', say: '학생증은 없고 청소년증이 있어요. 청소년증으로도 청소년 요금이 될까요?' },
  no_youth: { mark: 'e', big: '학생증이 있어도 같은 값이에요', short: '학생증 있어도 같은 값', why: '안 보여 줘도 됩니다. 공식 안내에 중고등학생 요금이 따로 없어요.', say: '안내를 보니 청소년도 어른과 같은 값이라고 해요. 이 표로 사면 될까요?' },
  free: { mark: 'o', big: '무료예요', short: '무료예요', why: '무엇이 무료인지는 공식 문장에서 확인하세요.', say: '무료라고 보고 왔어요. 바로 들어가면 될까요, 표를 받아야 할까요?' },
  unclear: { mark: 't', big: '안내가 분명하지 않아요. 물어보세요', short: '물어봐야 해요', why: '공식 안내만으로는 청소년증이 되는지 알 수 없어요.', say: '안내를 읽어도 잘 모르겠어서 여쭤봐요. 청소년증으로 청소년 요금을 받을 수 있을까요?' },
  unread: { mark: 'q', big: '확인 못 했어요', short: '확인 못 했어요', why: '공식 안내를 읽지 못했어요. 된다고도, 안 된다고도 말할 수 없어요.', say: '청소년 요금이 있나요? 있다면 청소년증을 보여 드려도 될까요?' },
};
S.with_child = { mark: 't', big: '어린이와 함께여야 들어가요', short: '어린이와 함께여야 해요', why: '청소년끼리 왔다면 들어갈 수 있는지 먼저 물어보세요.', say: '어린이와 함께여야 들어갈 수 있다고 봤어요. 저희끼리도 들어갈 수 있을까요?' };
S.unchecked = { mark: 'q', big: '규정은 아직 안 봤어요', short: '규정 확인 전', why: 'AI가 추천했지만 요금 규정은 아직 안 봤어요. 된다고도, 안 된다고도 말할 수 없어요.', say: '청소년 요금이 있나요? 학생증은 없고 청소년증이 있어요.' };
const BORN = { ...S.age, big: '태어난 해만 맞으면 됩니다', why: '공식 안내에 태어난 해가 적혀 있어요. 생년월일이 보이는 신분증을 챙기세요.' };
const YEARS = { ...S.age, big: '나이만 맞으면 됩니다', why: '만 나이가 아니에요. 올해에서 태어난 해를 뺀 나이로 정해요. 신분증을 챙기세요.' };
const NOPROOF = { big: '나이로 정하는 곳이에요', short: '나이로 정해요', why: '나이로 정한다고 적혀 있어요. 청소년증에는 생년월일이 있어요.', say: '청소년 요금으로 부탁드립니다. 나이는 청소년증에 적힌 생년월일로 보여 드려도 될까요?' };
const FREE_HI = n => ({ mark: 'o', big: `${n}세 이하는 무료예요`, short: `${n}세까지 무료`, why: '나이를 확인할 신분증을 챙기세요.', say: '무료 관람 대상이에요. 나이 확인할 신분증 보여 드릴게요.' });
const OLD = y => ({ mark: 't', big: `${y}년 표예요. 새해 표는 아직 확인 전이에요`, short: '새해 표 확인 전', why: '태어난 해로 정하는 표는 해마다 바뀌어요. 표를 사기 전에 물어보세요.', say: `${y}년 안내만 보고 왔어요. 올해는 몇 년생까지 청소년 요금인가요?` });
/** 출생연도 표가 올해 것이 아니면 그 표로는 아무것도 판정하지 않는다. */
const old = r => Boolean(r.born && r.bornYear && r.bornYear !== thisYear());
const st = r => {
  if (old(r) && r.status !== 'with_child') return OLD(r.bornYear);
  if (r?.status === 'free' && !r.quote) return { ...S.free, why: r.note ? '' : '근거 문장을 옮겨 적지 못했어요. 창구에서 확인하세요.' };
  if (r?.status !== 'age') return S[r?.status] || S.unread;
  if (has(r.freeHi)) return FREE_HI(man(r) + r.freeHi);
  return { ...(r.born ? BORN : r.years ? YEARS : man(r) ? S.age : { ...S.age, big: '나이만 맞으면 됩니다' }), ...(r.noProof ? NOPROOF : {}) };
};
/** 공유 그림도 이 문구를 쓴다. */
export const verdict = rule => { const { big, short, mark } = st(rule); return { big, short, mark }; };
const range = r => old(r) ? '' : has(r.freeHi) ? `${man(r)}${r.freeHi}세 이하` : r.born ? `${r.born[0]}~${r.born[1]}년생` : r.years ? `${r.years[0]}~${r.years[1]}세, 만 나이 아님` : has(r.lo) && has(r.hi) ? `${man(r)}${r.lo}~${r.hi}세` : has(r.lo) ? `${man(r)}${r.lo}세부터` : has(r.hi) ? `${man(r)}${r.hi}세까지` : '';
/** 원문에 '만'이 있을 때만 '만'을 붙인다. */
const man = r => r.manAge === true ? '만 ' : '';
// 태어난 해가 판정을 바꾸는 곳에만 붙인다. app.js가 읽는다.
const ageData = r => {
  if (r.status === 'no_youth') return has(r.kidHi) || r.kidSchool ? ` data-kid="${esc(r.kidHi ?? '')}"${r.kidSchool ? ' data-school' : ''}` : '';
  if (!['accept', 'age', 'student_only', 'unclear'].includes(r.status) || !range(r)) return '';
  const [k, a, b] = r.born ? ['b', ...r.born] : r.years ? ['y', ...r.years] : ['a', has(r.freeHi) ? 0 : r.lo ?? 0, r.freeHi ?? r.hi ?? 200];
  return ` data-by="${k}" data-lo="${esc(a)}" data-hi="${esc(b)}" data-range="${range(r)}"${r.edge || (k === 'a' && !man(r)) ? ' data-edge' : ''}${r.ask ? ' data-ask' : ''}`;
};

export const SHAPE = { o: '<circle cx="12" cy="12" r="8.5"/>', t: '<path d="M12 3.5 21.5 20h-19Z"/>', q: '<path d="M7 8.2C7 5.2 9.2 3.5 12 3.5s5 1.8 5 4.5c0 3.5-5 3.7-5 7M12 20.4v.1"/>', e: '<path d="M4 8.5h16M4 15.5h16"/>' };
/** 공유 그림 이름. 파일 이름으로 못 쓰는 slug는 기본 그림을 쓴다. scripts/og.mjs도 이 규칙을 쓴다. */
export const ogName = slug => /[\\/:*?"<>|\x00-\x1f]|[. ]$/.test(slug) || /^(con|prn|aux|nul|com\d|lpt\d|home|why|q-.*)$/i.test(slug) ? 'home' : slug;
const mark = k => `<svg class="mk mk-${k}" viewBox="0 0 24 24" aria-hidden="true">${SHAPE[k]}</svg>`;

const weekLine = W => W?.week ? `${day(W.week)}에 시작한 주` : '측정 주 확인 못 함';
const source = (W, path = '', label = 'GenRank.com') => `<p class="src">출처: ${out(GR + path, esc(label))} · ${weekLine(W)} 측정</p>`;
const ageSelect = () => `<label class="fld js-only"><span>태어난 해</span><select data-age autocomplete="off"><option value="">안 골랐어요</option>${Array.from({ length: 13 }, (_, i) => thisYear() - 20 + i).map(y => `<option value="${y}">${y}년</option>`).join('')}</select></label>`;

function layout(ctx, { path, lost = false, title, desc, og = 'home', ld, cls = '', body, top = '' }) {
  const o = ctx.origin || '', url = o + path, full = title === NAME ? NAME + ': 청소년증으로 청소년 요금 되는지 확인' : `${title} | ${NAME}`, img = `${o}/og/${enc(og)}.png`;
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}">${lost ? '' : `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">`}
<meta name="theme-color" content="#00583f"><meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&amp;family=IBM+Plex+Sans+KR:wght@400;600;700&amp;display=swap"><link rel="stylesheet" href="/style.css">
<script type="module" src="/app.js"></script>${ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...ld }).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body class="${cls}"><a class="skip" href="#main">본문으로</a>
<header class="bar"><a class="logo" href="/">${NAME}</a><nav aria-label="메뉴"><a href="/card"${path === '/card' ? ' aria-current="page"' : ''}>청소년증 없을 때</a><a href="/why"${path === '/why' ? ' aria-current="page"' : ''}>왜 만들었나</a></nav></header>
${top}<main id="main">${ctx.stale ? `<p class="stale">GenRank에서 새 자료를 못 읽었어요. ${weekLine(ctx.W)}의 자료를 보여 드려요.</p>` : ''}${body}</main>
<footer class="foot"><p>요금과 규정은 바뀔 수 있어요. 창구 안내가 다르면 창구가 맞아요.</p>${source(ctx.W)}<p>만든 사람 ${MAKER} · 고른 태어난 해는 이 기기에만 저장돼요. · <a href="/demo">시연 영상</a></p></footer></body></html>`;
}

/** 직원에게 돌려 보여 주는 화면. JS가 없어도 #show 주소로 열린다. */
function showScreen({ say, place = '', rule = null }) {
  const q = ['unread', 'unchecked'].includes(rule?.status) ? null : rule?.showQuote || rule?.quote;
  return `<dialog class="show" id="show" aria-labelledby="say"><div class="show-body">
${place ? `<p class="show-place">${esc(place)}</p>` : ''}<p class="show-age" data-show-age hidden></p><h2 id="say" data-say>${esc(say)}</h2>
${q ? `<div class="show-q"><p>공식 안내에 이렇게 적혀 있어요</p><blockquote${q.length > 110 ? ' class="long"' : ''}>${esc(q)}</blockquote><p>${[host(rule.url), rule.bornYear && `${rule.bornYear}년 표`, rule.checked && day(rule.checked) + ' 확인'].filter(Boolean).map(esc).join(' · ')}</p></div>` : ''}</div>
<div class="show-bar"><a class="btn" href="#" data-close>닫기</a><button class="btn line js-only" type="button" data-flip aria-pressed="false">글자 뒤집기</button></div></dialog>`;
}

const answersOf = (W, r) => W?.places?.[r.slug]?.answers || 0;
// 돈을 아끼는 곳(무료이거나 청소년 요금이 싼 곳), 되지만 얼마인지 모르는 곳, 물어볼 곳, 같은 값인 곳, 못 읽은 곳 순. 같은 묶음 안에서는 AI 추천 수.
const ORDER = { o: 1, t: 2, e: 3 }, order = r => st(r).mark === 'o' && (r.status === 'free' || has(r.freeHi) || saving(r) > 0) ? 0 : ORDER[st(r).mark] ?? 4;
const ranked = ctx => [...(ctx.R || [])].sort((a, b) => order(a) - order(b) || answersOf(ctx.W, b) - answersOf(ctx.W, a) || a.name.localeCompare(b.name, 'ko'));
const youthOf = r => has(r.freeHi) ? { text: '', won: 0 } : r.youth;
/** 어른 요금과의 차이. 금액을 모르거나 무료인 곳, 같은 값인 곳은 null. */
const saving = r => { const y = youthOf(r), a = r.adult; return !['free', 'no_youth'].includes(r.status) && y && a && has(y.won) && has(a.won) ? a.won - y.won : null; };
const linkSlug = s => String(s).replace(/[^\w가-힣-]/g, c => enc(c));
const checked = r => !['unread', 'unchecked'].includes(r.status);
function money(r) {
  if (r.status === 'free') return '<b>무료</b><em></em>';
  if (!checked(r)) return '<b></b><em></em>';
  const p = r.status === 'no_youth' ? r.adult : youthOf(r), d = saving(r);
  return `<b><i>${r.status === 'no_youth' ? '모두 ' : '청소년 '}</i>${p && has(p.won) ? won(p.won) : p?.text ? '눌러서 보기' : '<small>요금은 창구에서</small>'}</b><em>${d > 0 ? `${st(r).mark === 'o' ? '' : '되면 '}${num(d)}원<i> 적어요</i>` : ''}</em>`;
}
const row = (r, meta) => `<li data-name="${esc([r.name, ...(r.alias || [])].join('|'))}" data-tag="${esc(r.tag)}"${ageData(r)}><a href="/p/${linkSlug(r.slug)}"><span class="nm"><b>${esc(r.name)}</b><small>${esc([r.tag, meta].filter(Boolean).join(' · '))}</small></span><span class="vd"><span class="m" data-mark>${mark(st(r).mark)}</span><span data-short>${st(r).short}</span></span><span class="pr">${money(r)}</span></a></li>`;
const board = (rows, id = '') => `<div class="board"><div class="hd" aria-hidden="true"><span>장소</span><span>무엇을 보나요</span><span>청소년 요금</span><span>아끼는 돈</span></div><ol${id && ` id="${id}"`}>${rows.join('')}</ol></div>`;
// '58,000원 (1일권 청소년)'처럼 금액이 앞에 있으면 큰 숫자와 겹치지 않게 설명만 남긴다.
const fareText = p => { const t = (p.text || '').trim(), w = has(p.won) ? won(p.won) : null; if (!w || !t.startsWith(w)) return t; const rest = t.slice(w.length).trim(); return !rest ? '' : /^\((?:[^()]|\([^()]*\))*\)$/.test(rest) ? rest.slice(1, -1) : t; };
const ASK = '학생증은 없고 청소년증이 있어요. 청소년증으로 청소년 요금을 받을 수 있을까요?';

/** 첫 화면의 숫자 세 개. AI가 가장 많이 추천한 곳 중 아낄 돈이 확실한 곳으로 매주 다시 만든다. */
function hook(W, R) {
  const r = R.filter(r => st(r).mark === 'o' && saving(r) > 0 && !has(r.freeHi) && answersOf(W, r)).sort((a, b) => answersOf(W, b) - answersOf(W, a))[0];
  if (!r) return '';
  const g = W.places[r.slug];
  return `<div class="hook"><p>AI가 추천한 <a href="/p/${linkSlug(r.slug)}">${esc(r.name)}</a></p><dl><div><dt>추천한 답변</dt><dd>${num(g.answers)}편</dd></div><div><dt>청소년증을 말한 답</dt><dd>${num(g.card)}편</dd></div><div><dt>어른보다 적은 돈</dt><dd>${num(saving(r))}원</dd></div></dl></div>`;
}
/** 지난주 자료가 있을 때만 나온다. */
function fresh(W, by) {
  // 이름을 합치는 규칙(tidy)이 바뀐 주에는 이름만 바뀐 곳이 새로 나온 것처럼 보이므로 숨긴다.
  const p = W?.prev; if (!p?.places) return '';
  const news = (W.tidy ?? null) !== (p.tidy ?? null) ? [] : Object.entries(W.places || {}).filter(([s]) => !Object.hasOwn(p.places, s)).sort((a, b) => b[1].answers - a[1].answers).slice(0, 8);
  const v = W.venue && p.venue ? [p.venue, W.venue, '갈 곳을 물은 답변'] : p.words && W.words ? [{ card: p.words.card, answers: p.answers }, { card: W.words.card, answers: W.answers }, '답변'] : null;
  if (!news.length && !v) return '';
  return `<section class="fresh"><h2>지난주와 달라진 것</h2>${v ? `<p>${v[2]} 중 청소년증을 말한 답: 지난주 ${num(v[0].answers)}편 중 <b>${num(v[0].card)}편</b>, 이번 주 ${num(v[1].answers)}편 중 <b>${num(v[1].card)}편</b></p>` : ''}${news.length ? `<h3>이번 주에 새로 추천된 곳</h3><ul>${news.map(([s, x]) => `<li><a href="/p/${linkSlug(s)}">${esc(by.get(s)?.name || x.name)}</a><span>${by.has(s) ? st(by.get(s)).short : S.unchecked.short}</span></li>`).join('')}</ul>` : ''}</section>`;
}

export function home(ctx) {
  const { W } = ctx, R = ranked(ctx), by = new Map(R.map(r => [r.slug, r])), tags = [...new Set(R.map(r => r.tag).filter(Boolean))], seen = R.filter(checked).length;
  const rest = Object.entries(W?.places || {}).filter(([s]) => !by.has(s)).sort((a, b) => b[1].answers - a[1].answers);
  const next = { born: R.filter(r => r.born && r.bornYear).map(r => [r.name, r.bornYear]), years: R.filter(r => r.years).map(r => [r.name, ...r.years]) };
  const desc = `학생증이 없어도 청소년증으로 청소년 요금을 받을 수 있는지, 장소 ${num(seen)}곳의 공식 안내를 확인하고 창구에 보여 주세요.`;
  return layout(ctx, { path: '/', title: NAME, desc, cls: 'home',
    ld: { '@type': 'WebSite', name: NAME, url: ctx.origin + '/', description: desc, inLanguage: 'ko' },
    top: `<section class="booth"><div><h1>학생증 <br>없는데요</h1><p class="lead">청소년증으로 되는지 매표소 앞에서 확인해요.</p>${hook(W, R)}
<form class="find js-only" role="search" data-find><label class="fld wide"><span>어디에 왔나요?</span><input type="search" data-q placeholder="장소 이름" autocomplete="off" enterkeyhint="search"></label>${ageSelect()}
<label class="fld"><span>종류</span><select data-tagsel autocomplete="off"><option value="">전체</option>${tags.map(t => `<option>${esc(t)}</option>`).join('')}</select></label></form>
<details class="next" data-next="${esc(JSON.stringify(next))}" hidden><summary></summary><ul></ul></details></div></section>`,
    body: `<div class="lst"><h2 data-title>아낄 수 있는 곳부터</h2><p><span data-order>AI 추천 많은 순 · </span><span data-count role="status">${num(R.length)}곳</span></p></div>${board(R.map(r => row(r, answersOf(W, r) ? `AI 답변 ${num(answersOf(W, r))}편` : '')), 'list')}
${rest.length ? `<details class="others" data-others><summary>AI가 추천한 다른 곳 <b data-ocount>${num(rest.length)}곳</b> <span>규정 확인 전</span></summary><ul>${rest.map(([s, p]) => `<li><a href="/p/${linkSlug(s)}">${esc(p.name)}</a></li>`).join('')}</ul></details>` : ''}
<div class="none"><p><b data-none hidden>찾는 이름이 목록에 없어요.</b> <span>목록에 없는 곳이라면 이 화면을 보여 주고 물어보세요.</span></p><a class="btn" href="#show">창구에 물어보기</a></div>${source(W)}${fresh(W, by)}
<section class="qs"><h2>AI 답 고쳐 읽기</h2><p>AI에게 이렇게 물었을 때 나온 곳을 요금 규정과 맞춰 봤어요.</p><ul>${Object.entries(W?.q || {}).map(([s, q]) => `<li><a href="/q/${enc(s)}">${esc(q.text)}</a></li>`).join('')}</ul></section>${showScreen({ say: ASK })}` });
}

const AI = { 'anthropic/claude': 'Claude', 'google/gemini': 'Gemini', 'openai/gpt': 'GPT', 'serpapi/google-ai-overview': '구글 AI 개요', 'serpapi/naver-ai-mode': '네이버 AI 모드', 'serpapi/naver-ai-overview': '네이버 AI 개요' };
const aiName = id => AI[Object.keys(AI).find(k => id.startsWith(k))] || id.split('/').pop();

/** 규정을 모르는 화면에서 이어 갈 곳: 같은 종류, 없으면 같은 질문에 나온 곳. */
function near(ctx, r) {
  if (checked(r)) return '';
  const all = ranked(ctx).filter(x => checked(x) && x.slug !== r.slug), qs = Object.keys(ctx.W?.places?.[r.slug]?.q || {}), same = all.filter(x => x.tag === r.tag), also = all.filter(x => x.tag !== r.tag && qs.some(k => ctx.W.places[x.slug]?.q?.[k])), pick = [...same, ...also].slice(0, 3);
  return pick.length ? `<section><h2>${same.length >= pick.length ? '같은 종류에서' : '비슷한 곳 중'} 규정을 확인한 곳</h2>${board(pick.map(x => row(x, '')))}</section>` : '';
}

export function place(ctx, r) {
  const { W } = ctx, s = st(r), g = W?.places?.[r.slug], y = r.status === 'free' ? null : youthOf(r), a = r.status === 'free' ? null : r.adult, un = r.status === 'unchecked', kid = r.status === 'no_youth' && ageData(r), url = http(r.url);
  const diff = saving(r), tel = String(r.phone || '').replace(/[^\d+]/g, ''), total = new Set(Object.values(W?.places || {}).flatMap(p => p.ai || [])).size;
  const fare = (p, label) => p ? `<div><dt>${label}</dt><dd>${has(p.won) ? `<b>${won(p.won)}</b>` : ''}${fareText(p) ? `<span>${esc(fareText(p))}</span>` : ''}</dd></div>` : '';
  const desc = `${r.name}: ${s.big}. ${s.why}${r.checked ? ` ${day(r.checked)} 확인.` : ''}`;
  return layout(ctx, { path: '/p/' + enc(r.slug), title: un ? `${r.name} 청소년 요금, 규정 확인 전` : `${r.name} 청소년 요금, 청소년증 되나요?`, desc, og: un ? 'home' : ogName(r.slug), cls: 'pl',
    ld: { '@type': 'WebPage', name: `${r.name} 청소년 요금`, url: `${ctx.origin}/p/${enc(r.slug)}`, inLanguage: 'ko', description: desc, about: { '@type': 'Place', name: r.name, ...(r.phone ? { telephone: r.phone } : {}) }, ...(url ? { citation: url } : {}), ...(r.checked ? { lastReviewed: r.checked } : {}) },
    body: `<div class="two"><div class="col"><article class="tk tk-${s.mark}" data-place${ageData(r)}><header><span class="m" data-mark>${mark(s.mark)}</span><h1>${esc(r.name)}</h1>${r.tag ? `<span>${esc(r.tag)}</span>` : ''}</header>
<div class="big"><p data-big>${s.big.replace('. ', '.<br>')}</p></div><p class="sub" data-sub>${s.why}</p>
${range(r) ? `<p class="rng" data-rng>${has(r.freeHi) ? '무료' : '청소년 요금'} ${r.born ? '대상' : '나이'} <b>${range(r)}</b></p>` : kid ? `<p class="rng" data-rng>${has(r.kidHi) ? `${esc(r.kidHi)}세 이하는` : '초등학생은'} 어린이 요금이 따로 있어요.</p>` : old(r) && r.status === 'with_child' ? `<p class="rng">요금은 ${r.bornYear}년 표예요. 새해 표는 아직 확인 전이에요.</p>` : ''}
${y || a ? `<dl class="fares">${fare(y, '청소년')}${fare(a, '어른')}</dl>${diff > 0 ? `<p class="diff">${s.mark === 'o' ? '' : '청소년 요금이 되면 '}어른 요금보다 <b>${num(diff)}원</b> 적어요</p>` : diff === 0 ? '<p class="diff">어른 요금과 같아요</p>' : ''}` : ''}</article>
${r.status === 'no_youth' ? '' : `<div class="act"><a class="btn go" href="#show">${un ? '창구에 물어보기' : '창구에 보여 주기'}</a></div>`}
${tel ? `<a class="btn line tel" href="tel:${esc(tel)}">전화 걸기 <small>${esc(r.phone)}</small></a>` : ''}<div class="mini">${ageData(r) ? ageSelect() : ''}<a href="/card">청소년증이 없어요</a></div></div>
<div class="col"><section><h2>공식 안내 원문</h2>${r.quote ? `<blockquote class="of">${esc(r.quote)}</blockquote>` : `<p>${un ? '아직 공식 안내를 찾아보지 않았어요.' : r.note ? esc(r.note) : '옮겨 적을 공식 문장을 찾지 못했어요.'}</p>`}${r.other ? `<blockquote class="of more">${esc(r.other)}</blockquote>${r.otherUrl ? `<p class="of-src">${out(r.otherUrl, '이 문장이 있는 곳 보기')}</p>` : ''}` : ''}
<p class="of-src">${[url && out(url, `${esc(host(url))} 원문 보기`), r.checked && `<span>${day(r.checked)}에 ${r.quote ? '확인' : '찾아봤어요'}</span>`].filter(Boolean).join('')}</p>${r.note && r.quote ? `<p class="note">${esc(r.note)}</p>` : ''}</section>
${near(ctx, r)}<section><h2>AI는 뭐라고 했나</h2>${g ? `<p class="say">AI ${num(total)}곳 중 <b>${num(g.ai.length)}곳</b>이 답변 <b>${num(g.answers)}편</b>에서 여기를 추천했어요. 그중 청소년증을 말한 답변은 <b>${num(g.card)}편</b>이에요.</p><p class="ais">${g.ai.map(i => esc(aiName(i))).join(', ')}</p>
<h3>이런 질문이었어요</h3><ul class="ql">${Object.entries(g.q || {}).sort((m, n) => n[1] - m[1]).map(([k, n]) => `<li><a href="/q/${enc(k)}">${esc(W.q?.[k]?.text || k)}</a><span>${num(n)}편</span></li>`).join('')}</ul>${source(W, '/e/' + enc(r.slug), `GenRank.com ${r.name}`)}` : `<p>이번 측정에서는 추천한 답변이 없어요.</p>${source(W)}`}</section></div></div>${r.status === 'no_youth' ? '' : showScreen({ say: r.ask || s.say, place: r.name, rule: r })}` });
}

const GROUPS = [
  ['free', 'o', '청소년에게 무료예요', r => r.status === 'free' || (r.status === 'age' && has(r.freeHi))],
  ['ok', 'o', '청소년 요금을 나이나 청소년증으로 정해요', r => st(r).mark === 'o'],
  ['ask', 't', '창구에 물어봐야 해요', r => st(r).mark === 't'],
  ['same', 'e', '학생증이 있어도 같은 값이에요', r => r.status === 'no_youth'],
];
/** 규정을 확인한 곳만 센다. 못 읽은 곳은 넣지 않는다. */
function tally(rules) {
  const seen = rules.filter(checked), left = new Set(seen), rows = GROUPS.map(([k, m, text, is]) => { const hit = [...left].filter(is); hit.forEach(r => left.delete(r)); return { k, m, text, n: hit.length }; }).filter(x => x.n), top = [...rows].sort((a, b) => b.n - a.n)[0];
  return { n: seen.length, rows, line: !top ? '아직 규정을 확인한 곳이 없어요' : top.n === seen.length ? (top.n === 1 ? `규정을 확인한 1곳은 ${top.text}` : `규정을 확인한 ${num(top.n)}곳 모두 ${top.text}`) : `규정을 확인한 ${num(seen.length)}곳 중 ${num(top.n)}곳은 ${top.text}` };
}

/** 질문 화면과 공유 그림이 같이 쓰는 결론 */
export const conclusion = (ctx, slug) => { const s = new Set(ctx.W.q[slug].places), t = tally((ctx.R || []).filter(r => s.has(r.slug))); return { line: t.line, mark: [...t.rows].sort((a, b) => b.n - a.n)[0]?.m || 'q' }; };

export function question(ctx, slug) {
  const { W } = ctx, q = W?.q && Object.hasOwn(W.q, slug) ? W.q[slug] : null;
  if (!q) return notFound(ctx);
  const by = new Map((ctx.R || []).map(r => [r.slug, r])), n = s => W.places?.[s]?.q?.[slug] || 0, all = [...q.places].sort((a, b) => n(b) - n(a)), known = ranked({ W, R: all.filter(s => by.has(s)).map(s => by.get(s)) }), rest = all.filter(s => !by.has(s)), t = tally(known), lost = known.length - t.n;
  return layout(ctx, { path: '/q/' + enc(slug), title: `${q.text} - ${t.line}`, desc: `"${q.text}"라고 물었을 때 AI가 추천한 ${num(all.length)}곳을 요금 규정과 맞춰 봤어요. ${t.line}.`, og: 'q-' + slug, cls: 'qp',
    ld: { '@type': 'ItemList', name: q.text, numberOfItems: known.length, itemListElement: known.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: `${ctx.origin}/p/${enc(r.slug)}` })) },
    body: `<div class="ttl"><p class="ask">AI에게 물었어요 <q>${esc(q.text)}</q></p><h1>${t.line}</h1><p>AI는 답변 ${num(q.answers)}편에서 ${num(all.length)}곳을 추천했어요.${lost ? ` 공식 안내를 못 읽은 ${num(lost)}곳은 세지 않았어요.` : ''}</p>${t.rows.length > 1 ? `<ul class="tally">${t.rows.map(x => `<li>${mark(x.m)}<b>${num(x.n)}곳</b><span>${x.text}</span></li>`).join('')}</ul>` : ''}</div>
${known.length ? `<div class="lst"><h2>요금 규정과 맞춰 본 곳</h2><p>${num(known.length)}곳</p></div>${board(known.map(r => row(r, `답변 ${num(n(r.slug))}편`)))}` : ''}
${rest.length ? `<section class="rest"><h2>규정 확인 전 <small>${num(rest.length)}곳</small></h2><p>AI가 추천했지만 요금 규정은 아직 안 봤어요.</p><ul>${rest.map(s => `<li><a href="/p/${linkSlug(s)}">${esc(W.places?.[s]?.name || s)}</a></li>`).join('')}</ul></section>` : ''}${source(W, '/q/' + enc(slug), 'GenRank.com 질문 원문')}` });
}

// law 항목 중 신청할 사람에게 필요한 것만, 필요한 순서로 보여 준다.
const LAW = { '청소년증_정의': '누가 받나요', '청소년증_신청장소': '어디서 신청하나요', '청소년증_서류': '무엇을 가져가나요', '청소년증_비용': '돈이 드나요', '청소년증_임시확인서': '나오기 전에 쓸 것이 필요하면', '청소년증_유효기간': '언제까지 쓰나요', '우대_증표': '할인받을 때 보여 주는 것' };
export function card(ctx) {
  const all = Array.isArray(ctx.law) ? ctx.law : ctx.law?.items || [], law = Object.keys(LAW).map(k => all.find(l => l?.key === k && l.quote)).filter(Boolean), go = ranked(ctx).filter(r => r.status === 'age' || r.status === 'free');
  return layout(ctx, { path: '/card', title: '청소년증이 없을 때', desc: '학생증도 청소년증도 없을 때 매표소 앞에서 할 일과 청소년증 공식 안내.', cls: 'cd',
    body: `<div class="ttl"><h1>청소년증도<br>아직 없다면</h1><p>지금 할 일과 다음을 위해 할 일이에요.</p></div>
<section class="now"><h2>지금 매표소 앞이라면</h2><p>표를 사기 전에 물어보세요. 여권처럼 나이가 보이는 신분증이 있으면 함께 보여 주세요. 되는지는 창구가 정해요.</p><a class="btn go" href="#show">창구에 보여 주기</a></section>
${law.length ? `<section class="law"><h2>청소년증 공식 안내</h2><dl>${law.map(l => { const u = http(l.url); return `<div><dt>${LAW[l.key]}</dt><dd><blockquote class="of">${esc(l.quote)}</blockquote><p class="of-src">${[u && out(u, esc((l.source || host(u)).replace(/\s*\[[^\]]*\]/g, '')) + ' 원문 보기'), l.checked && `<span>${day(l.checked)}에 확인</span>`].filter(Boolean).join('')}</p></dd></div>`; }).join('')}</dl></section>` : ''}
${go.length ? `<section><div class="lst"><h2>증 이름을 따로 적지 않은 곳</h2><p>${num(go.length)}곳</p></div><p class="hint">무료이거나, 공식 안내에 나이만 적힌 곳이에요. 나이를 확인할 수는 있어요.</p>${board(go.map(r => row(r, '')))}</section>` : ''}
${showScreen({ say: '학생증과 청소년증이 지금 없어요. 청소년 요금을 받으려면 무엇을 보여 드리면 될까요?' })}` });
}

/** 답변 하나를 칸 하나로 그린 표. 앞에서부터 teen, 그다음 card 칸을 칠한다. */
function grid(total, teen, cardN) {
  const C = 37, U = 10, cells = (from, n, cls) => { let d = ''; for (let i = from, e = from + n; i < e;) { const x = i % C, w = Math.min(C - x, e - i); d += Array.from({ length: w }, (_, k) => `M${(x + k) * U + 1} ${Math.floor(i / C) * U + 1}h8v8h-8z`).join(''); i += w; } return d ? `<path class="${cls}" d="${d}"/>` : ''; };
  return `<svg class="grid" viewBox="0 0 ${C * U} ${Math.ceil(total / C) * U}" role="img" aria-label="답변 ${num(total)}편을 한 칸씩 그린 표. 중고등학생을 말한 답변 ${num(teen)}편, 청소년증을 말한 답변 ${num(cardN)}편.">${cells(0, teen, 'g1')}${cells(teen, Math.max(0, total - teen), 'g0')}</svg>`;
}

export function demo(ctx) {
  const o = ctx.origin || '', desc = '실제 화면을 눌러 보는 42초 시연 영상이에요. 롯데월드를 찾아 창구에 보여 주는 화면까지 가고, GenRank.com 답변 1,295편에서 청소년증을 센 결과를 봐요.';
  return layout(ctx, { path: '/demo', title: '시연 영상', desc, cls: 'dm',
    ld: { '@type': 'VideoObject', name: NAME + ' 시연 영상', description: desc, contentUrl: o + '/demo.mp4', thumbnailUrl: o + '/demo.jpg', uploadDate: '2026-12-30', duration: 'PT42S', inLanguage: 'ko' },
    body: `<div class="two"><div class="col"><div class="ttl"><h1>시연 영상</h1><p>배포된 화면을 처음부터 눌러 본 42초예요. 소리는 없고 자막이 있어요.</p></div>
<ol class="steps"><li>매표소 앞에서 장소를 찾아요</li><li>태어난 해를 골라 대상인지 봐요</li><li>창구에 보여 줄 화면을 띄워요</li><li>공식 안내 원문과 확인한 날짜를 봐요</li><li>GenRank.com API로 읽은 AI 답변에서 청소년증이 몇 번 나왔는지 봐요</li></ol><div class="act"><a class="btn go" href="/">직접 써 보기</a></div><p class="of-src"><a href="/demo.mp4">영상 파일 열기</a></p></div>
<div class="col"><video controls playsinline preload="metadata" poster="/demo.jpg" width="1080" height="1920" aria-label="${NAME} 시연 영상, 소리 없음"><source src="/demo.mp4" type="video/mp4"></video></div></div>` });
}
export function why(ctx) {
  const { W } = ctx, w = W?.words || {}, n = W?.answers || 0, c = w.card || 0, v = W?.venue;
  return layout(ctx, { path: '/why', title: `AI 답변 ${num(n)}편 중 청소년증은 ${num(c)}편`, desc: `AI 답변 ${num(n)}편에서 청소년증을 말한 답변은 ${num(c)}편이었어요. 어떻게 셌는지 적었어요.`, og: 'why', cls: 'wy',
    body: `<div class="two"><div class="col"><div class="ttl"><h1>답변 ${num(n)}편 중<br>청소년증 <em>${num(c)}편</em></h1><p>놀 곳부터 학원, 여행 서비스, OTT까지 물은 질문의 답을 모두 합친 수예요. ${c === 0 ? '청소년증을 말한 답은 하나도 없었어요.' : `청소년증을 말한 답은 ${num(c)}편이었어요.`}</p>${v ? `<p class="venue">갈 곳을 물은 질문 ${num(v.questions)}개만 보면 답변 <b>${num(v.answers)}편 중 ${num(v.card)}편</b>이에요. 이 사이트의 장소는 모두 여기서 나왔어요.</p>` : ''}<p>그래서 장소마다 공식 안내를 따로 찾아 적었어요.</p></div>
<table class="cnt"><caption>전체 답변 ${num(n)}편에 나온 말</caption><tbody><tr><th scope="row">청소년증</th><td>${num(c)}편</td></tr><tr><th scope="row">학교 밖</th><td>${num(w.outside)}편</td></tr><tr><th scope="row">중학생, 고등학생</th><td>${num(w.teen)}편</td></tr></tbody></table></div>
<div class="col"><figure>${grid(n, w.teen || 0, c)}<figcaption>한 칸이 답변 한 편이에요. <span class="k k1"></span>칠한 칸 ${num(w.teen)}편은 중학생이나 고등학생을 말했어요.</figcaption></figure></div></div>
<section class="how"><h2>이렇게 셌어요</h2><ol><li>GenRank.com이 ${weekLine(W)}에 모은 한국어 질문 ${num(W?.questions)}개를 골랐어요. 청소년이 돈을 내고 가거나 쓰는 분야로, 놀 곳, 문화 시설, 여행 명소, 운동, 스터디 카페, 행사, 학원 같은 교육 서비스, 여행 서비스, 공부 앱과 OTT 같은 프로그램이 들어가요.</li>${v ? `<li>그중 테마파크, 박물관, 스키장처럼 갈 곳을 추천해 달라는 질문은 ${num(v.questions)}개예요. 이 답변 ${num(v.answers)}편은 따로 한 번 더 셌어요.</li>` : ''}<li>그 질문에 AI가 한 답변 ${num(n)}편의 원문 전체에서 위의 낱말을 찾았어요.</li><li>말이 한 번이라도 나오면 그 답변을 1편으로 셌어요. ‘청소년 증’처럼 띄어 쓴 것도, ‘중고생’처럼 줄인 말도 넣었어요.</li><li>낱말만 셌기 때문에, 다른 말로 돌려 설명한 답은 빠졌을 수 있어요.</li></ol>${W?.readAt ? `<p>${day(new Date(Date.parse(W.readAt) + 324e5).toISOString())}에 읽은 자료예요.</p>` : ''}${source(W)}<a class="btn" href="/">장소 찾기</a></section>` });
}

const plain = (ctx, title, text) => layout(ctx, { path: '/', lost: true, title, desc: text, body: `<div class="ttl"><h1>${esc(title)}</h1><p>${esc(text)}</p><p class="act"><a class="btn go" href="/">장소 찾기</a><a class="btn line" href="#show">창구에 물어보기</a></p></div>${showScreen({ say: ASK })}` });
export const notFound = ctx => plain(ctx, '없는 주소예요', '주소가 바뀌었거나 아직 살펴보지 않은 곳이에요.');
export const oops = (ctx, text) => plain(ctx, '잠시 문제가 생겼어요', text || '조금 뒤에 다시 열어 주세요.');
