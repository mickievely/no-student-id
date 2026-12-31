// 화면. 서버에서 완성된 HTML 문자열을 만든다. 모양의 출처는 국립공원 매표소 안내판과 요금표다.
// 초록 = 우리가 확인한 안내, 노랑 = 창구에 물어보거나 보여 줄 것, 먹색 = 글자.
import { SAME } from './tidy.js';
import { COUNT_CATEGORIES } from './genrank.js';
import { ends } from '../public/counter.js';
import seed from './seed.json' with { type: 'json' };
const GR = 'https://www.genrank.com/ko-kr';
const NAME = '학생증 없는데요';
const MAKER = 'xdayoungx';
const VIDEO_SEC = 32; // 시연 영상 길이

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const enc = encodeURIComponent;
const num = n => Number(n || 0).toLocaleString('ko-KR');
const won = n => n === 0 ? '무료' : num(n) + '원';
const has = v => v !== null && v !== undefined && v !== '';
const day = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${m[1]}년\u00a0${+m[2]}월\u00a0${+m[3]}일` : ''; }; // 날짜가 줄 끝에서 끊기지 않게 붙인다
const thisYear = () => new Date(Date.now() + 324e5).getUTCFullYear(); // 한국 시각
const http = u => /^https?:\/\//i.test(u || '') ? u : null;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const out = (href, text, cls = '') => `<a${cls && ` class="${cls}"`} href="${esc(href)}" target="_blank" rel="noopener">${text}<span class="sr"> (새 창)</span></a>`;

// status마다 판정, 목록용 짧은 말, 모양, 설명, 창구에 보여 줄 문장이 모두 다르다.
const S = {
  accept: { mark: 'o', big: '청소년증이면 됩니다', short: '청소년증 돼요', why: '공식 안내에 청소년증이 적혀 있어요.', say: '학생증 대신 청소년증을 보여 드릴게요. 청소년 요금으로 부탁드립니다.' },
  age: { mark: 'o', big: '만 나이만 맞으면 됩니다', short: '나이만 맞으면 돼요', why: '공식 안내에 나이만 적혀 있어요. 나이가 보이는 신분증을 챙기세요.', say: '청소년 요금으로 부탁드립니다. 나이는 신분증으로 보여 드릴게요.' },
  student_only: { mark: 't', big: '학생증만 적혀 있어요. 물어보세요', short: '학생증만 적혔어요', why: '청소년증이 되는지는 공식 안내에 없어요. 표를 사기 전에 먼저 물어보세요.', say: '학생증은 없고 청소년증이 있어요. 청소년증으로도 청소년 요금이 될까요?' },
  no_youth: { mark: 'e', big: '학생증이 있어도 같은 값이에요', short: '어른과 같은 값', why: '안 보여 줘도 됩니다. 공식 안내에 중고등학생 요금이 따로 없어요.', say: '안내를 보니 청소년도 어른과 같은 값이라고 해요. 이 표로 사면 될까요?' },
  free: { mark: 'o', big: '무료예요', short: '무료예요', why: '무엇이 무료인지는 공식 문장에서 확인하세요.', say: '무료라고 보고 왔어요. 바로 들어가면 될까요, 표를 받아야 할까요?' },
  unclear: { mark: 't', big: '안내가 분명하지 않아요. 물어보세요', short: '물어봐야 해요', why: '공식 안내만으로는 청소년증이 되는지 알 수 없어요.', say: '안내를 읽어도 잘 모르겠어서 여쭤봐요. 청소년증으로 청소년 요금을 받을 수 있을까요?' },
  unread: { mark: 'q', big: '확인 못 했어요', short: '확인 못 했어요', why: '공식 안내를 읽지 못했어요. 된다고도, 안 된다고도 말할 수 없어요.', say: '청소년 요금이 있나요? 있다면 청소년증을 보여 드려도 될까요?' },
};
S.with_child = { mark: 't', big: '어린이와 함께여야 들어가요', short: '어린이와 함께만', why: '청소년끼리 왔다면 들어갈 수 있는지 먼저 물어보세요.', say: '어린이와 함께여야 들어갈 수 있다고 봤어요. 저희끼리도 들어갈 수 있을까요?' };
S.unchecked = { mark: 'q', big: '규정은 아직 안 봤어요', short: '규정 확인 전', why: 'AI가 추천했지만 요금 규정은 아직 안 봤어요. 된다고도, 안 된다고도 말할 수 없어요.', say: '청소년 요금이 있나요? 학생증은 없고 청소년증이 있어요.' };
const BORN = { ...S.age, big: '태어난 해만 맞으면 됩니다', why: '공식 안내에 태어난 해가 적혀 있어요. 생년월일이 보이는 신분증을 챙기세요.' };
const YEARS = { ...S.age, big: '나이만 맞으면 됩니다', why: '만 나이가 아니에요. 올해에서 태어난 해를 뺀 나이로 정해요. 신분증을 챙기세요.' };
const NOPROOF = { big: '나이가 맞으면 됩니다', short: '나이만 맞으면 돼요', why: '공식 안내에 나이만 적혀 있어요. 무엇으로 확인하는지는 없어요. 청소년증은 본인을 확인하는 신분증이에요.', say: '청소년 요금으로 부탁드립니다. 나이는 청소년증으로 보여 드려도 될까요?' };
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
/** 영수증 그림에 넣을 값. app.js가 읽는다. */
const bill = r => ` data-from="${r.adult.won}" data-to="${youthOf(r).won}"${r.checked ? ` data-seen="${day(r.checked)}"` : ''}`;
/** 공유 그림도 이 문구를 쓴다. */
export const verdict = rule => { const { big, short, mark } = st(rule); return { big, short, mark }; };
const range = r => old(r) ? '' : has(r.freeHi) ? `${man(r)}${r.freeHi}세 이하` : r.born ? `${r.born[0]}~${r.born[1]}년생` : r.years ? `${r.years[0]}~${r.years[1]}세, 만 나이 아님` : has(r.lo) && has(r.hi) ? `${man(r)}${r.lo}~${r.hi}세` : has(r.lo) ? `${man(r)}${r.lo}세부터` : has(r.hi) ? `${man(r)}${r.hi}세까지` : '';
/** 원문에 '만'이 있을 때만 '만'을 붙인다. */
const man = r => r.manAge === true ? '만 ' : '';
// 태어난 해가 판정을 바꾸는 곳에만 붙인다. app.js가 읽는다.
const ageOf = r => {
  if (r.status === 'no_youth') return has(r.kidHi) || r.kidSchool ? { kid: r.kidHi ?? '', ...(r.kidSchool ? { school: '' } : {}) } : {};
  if (!['accept', 'age', 'student_only', 'unclear'].includes(r.status) || !range(r)) return {};
  const [k, a, b] = r.born ? ['b', ...r.born] : r.years ? ['y', ...r.years] : ['a', has(r.freeHi) ? 0 : r.lo ?? 0, r.freeHi ?? r.hi ?? 200];
  return { by: k, lo: a, hi: b, range: range(r), ...(r.edge || (k === 'a' && !man(r)) ? { edge: '' } : {}), ...(r.ask ? { ask: '' } : {}) };
};
const ageData = r => Object.entries(ageOf(r)).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

export const SHAPE = { o: '<circle cx="12" cy="12" r="8.5"/>', t: '<path d="M12 3.5 21.5 20h-19Z"/>', q: '<path d="M7 8.2C7 5.2 9.2 3.5 12 3.5s5 1.8 5 4.5c0 3.5-5 3.7-5 7M12 20.4v.1"/>', e: '<path d="M4 8.5h16M4 15.5h16"/>' };
/** 공유 그림 이름. 파일 이름으로 못 쓰는 slug는 기본 그림을 쓴다. scripts/og.mjs도 이 규칙을 쓴다. */
export const ogName = slug => /[\\/:*?"<>|\x00-\x1f]|[. ]$/.test(slug) || /^(con|prn|aux|nul|com\d|lpt\d|home|why|places|receipt|check|card|demo|q-.*)$/i.test(slug) ? 'home' : slug;
/** 질문 공유 그림은 배포 자료(seed)의 질문마다 하나씩 있다. 그 뒤에 새로 들어온 질문은 기본 그림을 쓴다. */
const ogQuestion = slug => Object.hasOwn(seed.q, slug) ? 'q-' + slug : 'home';
const mark = k => `<svg class="mk mk-${k}" viewBox="0 0 24 24" aria-hidden="true">${SHAPE[k]}</svg>`;

const weekLine = W => W?.week ? `${day(W.week)}에 시작한 주` : '측정 주 확인 못 함';
const shortWeek = W => { const m = /^\d{4}-(\d\d)-(\d\d)/.exec(W?.week || ''); return m ? `${+m[1]}월\u00a0${+m[2]}일\u00a0주` : '측정 주 확인 못 함'; };
const source = (W, path = '', label = 'GenRank.com') => `<p class="src">출처: ${out(GR + path, esc(label))} · ${shortWeek(W)} 측정</p>`;
const ageSelect = () => `<label class="fld js-only"><span>태어난 해</span><select data-age autocomplete="off"><option value="">안 골랐어요</option>${Array.from({ length: 13 }, (_, i) => thisYear() - 20 + i).map(y => `<option value="${y}">${y}년</option>`).join('')}</select></label>`;

/** 지금 주소를 다시 연다. 빈 href는 어느 화면에서든 그 화면의 주소다. */
const RELOAD = '<a href="" data-reload>다시 불러오기</a>';
/** 자료를 제때 못 읽었을 때 화면 맨 위에 한 줄만 알린다. */
function notice({ trouble, stale, W }) {
  const at = Date.parse(trouble?.at), k = Number.isFinite(at) ? new Date(at + 324e5) : null, old = `${shortWeek(W)} 자료를 보여 드려요.`;
  const text = trouble === 'store' ? `저장한 자료를 바로 읽지 못해 ${old}` : k ? `GenRank.com에서 새 자료를 받아 오지 못했어요(${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${k.getUTCHours()}시). ${old}` : stale ? `GenRank.com에서 새 자료를 못 읽었어요. ${old}` : '';
  return text && `<div class="stale"><p role="status">${text}</p>${trouble === 'store' ? RELOAD : ''}</div>`;
}
/** 메뉴. np, nc, nw는 폰에서 숨기고 바닥글에만 둔다. */
const MENU = [['/places', '모든 장소', 'np'], ['/check', 'AI 답 검사', ''], ['/receipt', '할인 영수증', ''], ['/card', '청소년증 없을 때', 'nc'], ['/why', '왜 만들었나', 'nw']];
function layout(ctx, { path, lost = false, title, desc, og = 'home', ld, cls = '', body, top = '', glyphs = '' }) {
  const o = ctx.origin || '', url = o + path, full = title === NAME ? NAME + ': 청소년증으로 청소년 요금 되는지 확인' : `${title} | ${NAME}`, img = `${o}/og/${enc(og)}.png`, alt = og === 'home' ? `${NAME}. 매표소 직원이 학생증을 보여 달라고 할 때 내미는 화면` : title;
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}">${lost ? '' : `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">`}
<meta name="theme-color" content="#00583f"><meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&amp;family=IBM+Plex+Sans+KR:wght@400;600;700&amp;display=swap">${glyphs && `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&amp;text=${enc([...new Set(glyphs.replace(/\s/g, ''))].join(''))}&amp;display=swap">`}<link rel="stylesheet" href="/style.css">
<link rel="modulepreload" href="/counter.js"><script type="module" src="/app.js"></script>${ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...ld }).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body class="${cls}"><a class="skip" href="#main">본문으로</a>
<header class="bar"><a class="logo" href="/">${NAME}</a><nav aria-label="메뉴">${MENU.map(([to, text, c]) => `<a${c && ` class="${c}"`} href="${to}"${path === to ? ' aria-current="page"' : ''}>${text}</a>`).join('')}</nav></header>
${notice(ctx)}${top}<main id="main">${body}</main>
<footer class="foot"><p>요금과 규정은 바뀔 수 있어요. 창구 안내가 다르면 창구가 맞아요.</p>${source(ctx.W)}<p class="fl"><a href="/places">모든 장소</a> <a href="/check">AI 답 검사</a> <a href="/receipt">할인 영수증</a> <a href="/card">청소년증 없을 때</a> <a href="/why">왜 만들었나</a> <a href="/demo">시연 영상</a></p><p>만든 사람 ${MAKER} · 고른 장소와 태어난 날, 찍은 도장은 이 기기에만 저장돼요.</p></footer><div class="net" data-net><p role="status"></p><button type="button">닫기</button></div></body></html>`;
}

/** 옮긴 문장이 나이뿐이면 무엇의 나이인지 우리 말로 앞에 붙인다. */
const aboutAge = r => r?.status === 'age' && r.quote && !r.showQuote && !/청소년|학생|초·중|무료|소인|요금|기준|증빙/.test(r.quote) ? (has(r.freeHi) ? '무료로 들어가는 나이예요' : '청소년 요금을 받는 나이예요') : '';
const SPEAKER = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L13 19V5L7.6 9.5Z"/><path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>';
const quoteOf = r => ['unread', 'unchecked'].includes(r?.status) ? '' : (r?.showQuote || r?.quote || '').replace(/^[-·•]\s*/, '');
const seenOf = r => [host(r?.url), r?.bornYear && `${r.bornYear}년 표`, r?.checked && day(r.checked) + ' 확인'].filter(Boolean);
/** 창구에서 안 된다고 할 때 이어서 보여 줄 말. 청소년증에 관한 설명은 law.json에 근거 문장이 있을 때만 붙인다. */
const idLaw = law => (Array.isArray(law) ? law : law?.items || []).find(l => l?.key === '청소년증_정의' && /신분증/.test(l.quote || '')) || null;
function retort(law, r) {
  if (/청소년증/.test(quoteOf(r))) return quoteOf(r);
  if (r?.status === 'no_youth') return '그럼 이 표로 살게요. 청소년이 덜 내는 다른 표가 있을까요?';
  if (r?.status === 'with_child') return '그럼 저희끼리 들어갈 수 있는 다른 날이나 전시가 있을까요?';
  if (r?.status === 'free') return '그럼 요금이 얼마인가요? 제 나이에 맞는 요금으로 살게요.';
  if (!r || !checked(r)) return '그럼 제 나이에 맞는 요금은 어떤 건가요?';
  return `${idLaw(law) ? '청소년증은 본인을 확인하는 신분증이에요. ' : ''}나이를 청소년증으로 확인해 주실 수 있나요?`;
}
/** 직원에게 돌려 보여 주는 화면. JS가 없어도 #show 주소로 열린다. 폰을 눕히면 .show-body만 뒤집히고 아래 단추는 늘 내 쪽에 있다. "안 된다고 하면"을 누르면 .show-body의 말이 .show-no로 바뀐다. 첫 화면에서는 app.js가 고른 곳으로 바꿔 끼운다. */
function showScreen({ say, place = '', rule = null, law = null, no = retort(law, rule) }) {
  const q = quoteOf(rule), url = http(rule?.url), about = aboutAge(rule), L = idLaw(law), lead = Boolean(q) && no === q, spans = l => l.map(t => `<span>${esc(t)}</span>`).join(' ');
  return `<dialog class="show" id="show" aria-labelledby="say"><div class="show-body">
<p class="show-place" data-sp${place ? '' : ' hidden'}>${esc(place)}</p><div class="show-yes"><p class="show-age" data-show-age hidden></p><h2 id="say" data-say>${esc(say)}</h2>
<div class="show-q" data-sq${q ? '' : ' hidden'}><p>공식 안내에 이렇게 적혀 있어요<b data-sab>${about}</b></p><blockquote data-sqt${q.length > 110 ? ' class="long"' : ''}>${esc(q)}</blockquote><p class="show-src" data-ssrc>${spans(seenOf(rule))}</p></div></div>
<div class="show-no js-only"><p class="show-lead" data-nl${lead ? ' data-on' : ' hidden'}>공식 안내에 이렇게 적혀 있어요</p><p class="show-big${no.length > 60 ? ' long' : ''}" id="say-no" data-nos>${esc(no)}</p><details><summary>근거 보기</summary><div><div data-nq${q && !lead ? '' : ' hidden'}><p>이곳 공식 안내<b data-nab>${about}</b></p><q>${esc(q)}</q></div><p class="show-src" data-nsrc>${spans(seenOf(rule).slice(1))}</p><a data-nu href="${esc(url || '')}" target="_blank" rel="noopener"${url ? '' : ' hidden'}>공식 원문 열기<span class="sr"> (새 창)</span></a>
${L ? `<div data-nlaw${/^청소년증은/.test(no) ? ' data-on' : ' hidden'}><p>청소년증 공식 안내</p><q>${esc(L.quote)}</q><p class="show-src"><span>${esc(L.source)}</span> <span>${day(L.checked)} 확인</span></p></div>` : ''}<p><b>창구 안내가 다르면 창구가 맞아요.</b></p></div></details></div></div>
<p class="show-tip js-only" data-tip role="status"></p>
<div class="show-help js-only"><button type="button" data-speak aria-pressed="false" hidden>${SPEAKER}<span>대신 말해 주기</span></button><button type="button" data-no aria-pressed="false">안 된다고 하면</button></div>
<div class="show-bar"><a class="btn" href="#" data-close autofocus>닫기</a><button class="btn line js-only" type="button" data-flip aria-pressed="false">글자 뒤집기</button></div></dialog>`;
}

/** 규정을 안 본 장소의 GenRank 주소 뒷부분. 이름을 합친 곳은 GenRank에 없는 slug일 수 있어서 가장 많이 나온 질문으로 보낸다. */
const MERGED = new Set(Object.values(SAME));
const grPath = (W, slug) => { const p = W?.places?.[slug], top = p && MERGED.has(p.name) && Object.entries(p.q || {}).sort((a, b) => b[1] - a[1])[0]?.[0]; return top ? '/q/' + enc(top) : '/e/' + enc(slug); };
const restRow = (W, slug, n) => { const name = W.places?.[slug]?.name || slug; return `<li><a href="/p/${linkSlug(slug)}">${esc(name)}</a>${out(GR + grPath(W, slug), `${num(n)}편 · GenRank<span class="sr">, ${esc(name)}</span>`, 'gq')}</li>`; };
const answersOf = (W, r) => W?.places?.[r.slug]?.answers || 0;
// 청소년이 어른보다 적게 내는 곳, 무료인 곳, 되지만 얼마인지 모르는 곳, 물어볼 곳, 같은 값인 곳, 못 읽은 곳 순. 같은 묶음 안에서는 AI 추천 수.
const ORDER = { o: 2, t: 3, e: 4 }, order = r => isCut(r) ? 0 : st(r).mark === 'o' && (r.status === 'free' || has(r.freeHi)) ? 1 : ORDER[st(r).mark] ?? 5;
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
/** 이 줄의 답변 수가 나온 GenRank 장소 페이지. 장소 링크 옆에 따로 둔다. */
const grCell = (r, n) => `<a class="gr" href="${esc(`${GR}/e/${enc(r.slug)}`)}" target="_blank" rel="noopener">${n ? `<small>AI 답변</small><b>${num(n)}편</b>` : ''}<span>GenRank<span class="sr">에서 ${esc(r.name)} 보기 (새 창)</span></span></a>`;
const row = (r, n) => `<li data-name="${esc([r.name, ...(r.alias || [])].join('|'))}" data-tag="${esc(r.tag)}"${ageData(r)}><a class="pp" href="/p/${linkSlug(r.slug)}"><span class="nm"><b>${esc(r.name)}</b><small>${esc(r.tag)}</small></span><span class="vd"><span class="m" data-mark>${mark(st(r).mark)}</span><span data-short>${st(r).short}</span></span><span class="pr">${money(r)}</span></a>${grCell(r, n)}</li>`;
/** 표 위에 답변 수를 잰 주와 원래 페이지를 적는다. 첫 화면(id)은 무엇이 어디서 왔는지 적고, 폰에서 12곳만 먼저 보인다. */
const board = (W, rows, { id = '', path = '' } = {}) => `${id && answers(W).length ? `<p class="wk wk-all">추천 순서와 편수는 ${out(GR, 'GenRank.com API')} 답변 ${num(answers(W).length)}편(${shortWeek(W)}), 요금과 판정은 공식 안내에서 왔어요.</p>` : `<p class="wk">AI 답변 수: ${out(GR + path, `GenRank.com ${shortWeek(W)}`)}</p>`}<div class="board"><div class="hd" aria-hidden="true"><div><span>장소</span><span>무엇을 보나요</span><span>청소년 요금</span><span>아끼는 돈</span></div><span>AI 답변</span></div><ol${id && ` id="${id}" class="few"`}>${rows.join('')}</ol></div>`;
// '58,000원 (1일권 청소년)'처럼 금액이 앞에 있으면 큰 숫자와 겹치지 않게 설명만 남긴다.
const fareText = p => { const t = (p.text || '').trim(), w = has(p.won) ? won(p.won) : null; if (!w || !t.startsWith(w)) return t; const rest = t.slice(w.length).trim(); return !rest ? '' : /^\((?:[^()]|\([^()]*\))*\)$/.test(rest) ? rest.slice(1, -1) : t; };
const ASK = '학생증은 없고 청소년증이 있어요. 청소년증으로 청소년 요금을 받을 수 있을까요?';

/** 공식 안내로 청소년이 어른보다 적게 낸다고 확인한 곳 */
const isCut = r => st(r).mark === 'o' && saving(r) > 0;
/** 갈 곳을 물은 답변들. 모양이 틀린 항목은 버린다. */
const answers = W => Array.isArray(W?.a) ? W.a.filter(x => x && typeof x.q === 'string' && Array.isArray(x.s)) : [];
/** 이번 주 AI가 추천한 곳 중 할인되는 곳과, 그곳을 추천한 답변에서 청소년 요금을 센 결과. W.a가 없는 옛 자료면 ai가 null이다. held는 새해 출생연도 표를 확인하기 전이라 뺀 곳. */
export function finding({ W, R }) {
  const list = (R || []).filter(r => isCut(r) && answersOf(W, r)).sort((a, b) => answersOf(W, b) - answersOf(W, a) || saving(b) - saving(a)), slugs = new Set(list.map(r => r.slug)), ai = answers(W).filter(x => x.s.some(s => slugs.has(s))), told = ai.filter(x => x.fare).length, few = ai.length > 0 && told * 2 < ai.length;
  return { list, total: list.reduce((n, r) => n + saving(r), 0), ai: ai.length ? { all: ai, n: ai.length, told } : null, few, name: few ? 'AI가 안 알려 준 할인' : '청소년 할인', held: (R || []).filter(r => old(r) && ['age', 'accept'].includes(r.status) && saving(r) > 0 && answersOf(W, r)) };
}
// 붙여넣은 답에서 찾은 곳을 나누는 다섯 묶음. app.js도 이 이름을 쓴다.
const KIND = ['cut', 'ok', 'ok', 'ask', 'same', 'none'], kind = r => KIND[order(r)];
const KEYS = { cut: ['', '덜 내는 곳'], ok: ['o', '무료, 되는 곳'], ask: ['t', '물어볼 곳'], same: ['e', '같은 값인 곳'], none: ['q', '확인 못 한 곳'], off: ['', '대상이 아닌 곳'] };
/** 빨간펜으로 표시한 장소 이름 하나 */
const pen = r => `<span class="pn" data-is="${kind(r)}"><mark>${esc(r.name)}</mark> <b>${isCut(r) ? `-${num(saving(r))}원` : `${mark(st(r).mark)}${st(r).short}`}</b></span>`;
/** 예시로 쓸 실제 답변 하나. 답변 원문은 갖고 있지 않아서 추천한 장소 이름만 옮긴다. 요금 규정을 모두 아는 답변 중 할인이 가장 큰 것. */
function sample({ W, R }) {
  const by = new Map((R || []).map(r => [r.slug, r])), pick = answers(W).filter(x => !x.fare && x.s.length > 3 && x.s.length < 11 && x.s.every(s => by.has(s)) && W.q?.[x.q]).map(x => ({ x, l: x.s.map(s => by.get(s)) })).map(o => ({ ...o, w: o.l.filter(isCut).reduce((n, r) => n + saving(r), 0) })).sort((a, b) => b.w - a.w)[0];
  if (!pick?.w) return null;
  const ask = W.q[pick.x.q].text, ai = typeof pick.x.ai === 'string' ? aiName(pick.x.ai) : 'AI';
  return { list: pick.l, ask, ai, q: pick.x.q, w: pick.w, text: `“${ask}”에 ${ai}가 추천한 곳:\n${pick.l.map(r => r.name).join('\n')}` };
}
/** 다시 볼 날. 날짜와 이름은 규정에서 계산하고, 지난 것은 빠진다. */
function again(R) {
  const now = new Date(Date.now() + 324e5), today = now.toISOString().slice(0, 10), y = thisYear(), names = l => l.map(r => esc(r.name)).join(', '), born = R.filter(r => r.born && r.bornYear), late = born.filter(old), soon = now.getUTCMonth() >= 10 ? born.filter(r => r.bornYear === y) : [];
  const end = R.filter(r => r.until && r.until >= today && Date.parse(r.until) - Date.parse(today) < 92 * 864e5).sort((a, b) => a.until < b.until ? -1 : 1), ends = end.filter(r => r.until === end[0].until), li = [];
  if (soon.length) li.push(['1월 1일', `태어난 해로 정하는 곳은 ${y + 1}년 표로 바뀌어요. 다시 확인하세요: ${names(soon)}`]);
  if (late.length) li.push([`${y}년 표`, `아직 확인 전이라 창구에 물어봐야 해요: ${names(late)}`]);
  if (ends.length) li.push([`${+ends[0].until.slice(5, 7)}월 ${+ends[0].until.slice(8)}일`, `확인한 요금이 이날까지예요: ${names(ends)}`]);
  li.push(['매주 월요일', '새 AI 답변을 읽어요. 할인 합계와 추천 순서가 바뀔 수 있어요.']);
  return `<section class="again"><h2>다시 볼 날</h2><dl>${li.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></section>`;
}
/** 지난주 자료가 있을 때만 나온다. */
function fresh(W, by) {
  // 이름을 합치는 규칙(tidy)이 바뀐 주에는 이름만 바뀐 곳이 새로 나온 것처럼 보이므로 숨긴다.
  const p = W?.prev; if (!p?.places) return '';
  const news = (W.tidy ?? null) !== (p.tidy ?? null) ? [] : Object.entries(W.places || {}).filter(([s]) => !Object.hasOwn(p.places, s)).sort((a, b) => b[1].answers - a[1].answers).slice(0, 8);
  const v = W.venue && p.venue ? [p.venue, W.venue, '갈 곳을 물은 답변'] : p.words && W.words ? [{ card: p.words.card, answers: p.answers }, { card: W.words.card, answers: W.answers }, '답변'] : null;
  if (!news.length && !v) return '';
  return `<section class="fresh"><h2>지난주와 달라진 것</h2>${v ? `<p>${v[2]} 중 청소년증을 말한 답: 지난주 ${num(v[0].answers)}편 중 <b>${num(v[0].card)}편</b>, 이번 주 ${num(v[1].answers)}편 중 <b>${num(v[1].card)}편</b></p>${source(W)}` : ''}${news.length ? `<h3>이번 주에 새로 추천된 곳</h3><ul>${news.map(([s, x]) => `<li><a href="/p/${linkSlug(s)}">${esc(by.get(s)?.name || x.name)}</a><span>${by.has(s) ? st(by.get(s)).short : S.unchecked.short}</span></li>`).join('')}</ul>` : ''}</section>`;
}

/** 매표소 장면 하나에 들어가는 값. 장소 화면(/p/)에도 실어서, 첫 화면에서 장소를 고르면 app.js가 그 주소에서 읽어 간다. */
function scene({ W, law }, r) {
  const s = st(r), same = r.status === 'no_youth', free = r.status === 'free', y = free ? { text: '', won: 0 } : same ? r.adult : youthOf(r), a = r.adult, d = saving(r), n = answersOf(W, r), told = answers(W).filter(x => x.fare && x.s.includes(r.slug)).length, v = p => p && has(p.won) ? won(p.won) : '', kid = same && Object.keys(ageOf(r)).length > 0;
  return { s: r.slug, n: r.name, m: s.mark, big: s.big, why: s.why, say: r.ask || s.say, no: retort(law, r), y: v(y), a: v(a) || (free && /무료/.test(a?.text || '') ? '무료' : ''),
    d: d > 0 ? `${s.mark === 'o' ? '' : '되면 '}어른보다 ${num(d)}원 적어요` : (same && has(a?.won)) || d === 0 ? '어른과 같은 값이에요' : '', t: a && has(a.won) && !free ? ticket(a) : '',
    r: range(r) ? `${has(r.freeHi) ? '무료' : '청소년 요금'} ${r.born ? '대상' : '나이'} ${range(r)}` : kid ? `${has(r.kidHi) ? `${r.kidHi}세 이하는` : '초등학생은'} 어린이 요금이 따로 있어요.` : '',
    q: quoteOf(r), ab: aboutAge(r), src: seenOf(r), u: http(r.url) || '', by: ageOf(r), g: !n ? '' : !answers(W).length ? `이번 주 AI 답변 ${num(n)}편이 추천했어요.` : told ? `이번 주 AI 답변 ${num(n)}편이 추천했고, 청소년 요금이 한 줄이라도 있는 답은 ${num(told)}편이에요.` : `이번 주 AI 답변 ${num(n)}편이 추천했지만 청소년 요금을 적은 답은 0편이에요.`, gu: GR + (r.status === 'unchecked' ? grPath(W, r.slug) : '/e/' + enc(r.slug)), gt: `GenRank.com ${shortWeek(W)}` };
}
/** 넣을 것 없이 바로 눌러 볼 기본 장소: 이번 주 AI가 추천한 할인되는 곳 중 추천이 가장 많고, 무료가 아니라 청소년 요금을 내는 곳. */
export const starter = ctx => { const l = finding(ctx).list; return l.find(r => youthOf(r).won > 0) || l[0] || (ctx.R || [])[0]; };
/** 장소 찾기에 쓰는 이름만. p: 규정을 본 곳 [이름, slug, 다른 이름, 판정 번호, 덜 내는 돈], r: 규정 확인 전 [이름, slug]. slug가 이름과 같으면 0. */
function nameList({ W, R, law }) {
  const k = [], by = new Set((R || []).map(r => r.slug)), id = (s, n) => s === n ? 0 : s;
  const p = ranked({ W, R }).map(r => { const v = [st(r).mark, st(r).short]; let i = k.findIndex(x => x[1] === v[1]); if (i < 0) i = k.push(v) - 1; return [r.name, id(r.slug, r.name), (r.alias || []).join('|'), i, isCut(r) ? saving(r) : 0]; });
  return { k, no: retort(law, null), p, r: Object.entries(W?.places || {}).filter(([s]) => !by.has(s)).sort((a, b) => b[1].answers - a[1].answers).map(([s, x]) => [x.name, id(s, x.name)]) };
}
/** 매표소 그림. 위는 창 안(직원 쪽), 아래는 내 쪽. 글자가 있는 말풍선과 폰은 HTML로 얹는다. */
const BOOTH = `<svg class="art" viewBox="0 0 400 300" aria-hidden="true"><path class="a-in" d="M22 34h356v150H22z"/>
<path class="a-shelf" d="M22 142h356v6H22z"/><path class="a-paper" d="M306 122h38v20h-38z"/><path class="a-ink" d="M300 128h50v18h-50z"/><path class="a-tkt" d="M312 104h26v24l-4.3-4-4.4 4-4.3-4-4.3 4-4.4-4-4.3 4z"/><path class="a-line" d="M317 110h16M317 115h11"/>
<path class="a-glass" d="M150 34h34L92 184H58zM200 34h12l-92 150h-12z"/>
<path class="a-frame" fill-rule="evenodd" d="M8 24h384v160H8zM22 34v150h356V34z"/><path class="a-sign" d="M120 4h160v30H120z"/><text class="a-t" x="205" y="26" text-anchor="middle">매표소</text>
<g class="a-hole"><circle cx="336" cy="72" r="23"/><path d="M336 60v.1M326 65v.1M346 65v.1M336 72v.1M326 77v.1M346 77v.1M336 84v.1"/></g>
<path class="a-slot" d="M176 184v-14a26 26 0 0 1 26-26h118a26 26 0 0 1 26 26v14z"/>
<path class="a-top" d="M0 184h400v16H0z"/><path class="a-lip" d="M0 200h400v9H0z"/></svg>`;
const picker = (label, attr, unit, n, none) => `<label class="fld"><span>${label}</span><select ${attr} autocomplete="off"><option value="">${none}</option>${Array.from({ length: n }, (_, i) => `<option value="${i + 1}">${i + 1}${unit}</option>`).join('')}</select></label>`;

/** 첫 화면: 매표소 창구 앞. 목록은 /places에 있다. */
export function home(ctx) {
  const { W } = ctx, R = ctx.R || [], r = starter(ctx); if (!r) return plain(ctx, '지금은 보여 드릴 장소가 없어요', '조금 뒤에 다시 열어 주세요.', true);
  const x = scene(ctx, r), f = finding(ctx), e = sample(ctx), born = thisYear() - 16, eg = ends(born, 6);
  const next = { born: R.filter(r => r.born && r.bornYear).map(r => [r.name, r.bornYear]), years: R.filter(r => r.years).map(r => [r.name, ...r.years]) };
  const cuts = f.list.map(r => ({ s: r.slug, w: saving(r), ...ageOf(r) }));
  const desc = `매표소에서 “학생증 보여 주세요.”라고 할 때, 청소년 요금이 되는지 보고 폰을 창구에 내밀어요. 눕히면 글자가 직원 쪽으로 돌아가요. 장소 ${num(R.length)}곳.`;
  const cell = (k, label, v) => `<div><dt>${label}</dt><dd data-f="${k}"${v ? '' : ' class="no"'}>${v || '창구에서 확인'}</dd></div>`;
  return layout(ctx, { path: '/', title: NAME, desc, cls: 'home', glyphs: `학생증 보여 주세요.없는데요매표소창구에 내밀기0123456789,원${x.big}${x.say}`,
    ld: { '@type': 'WebSite', name: NAME, url: ctx.origin + '/', description: desc, inLanguage: 'ko' },
    top: `<a class="rest-top" href="#left" data-left-top hidden></a><section class="stand" aria-label="매표소 창구">
<form class="sign js-only" role="search" data-spot="${esc(JSON.stringify(nameList(ctx)))}"><p class="sign-l"><label for="spot">어디에 왔나요?</label> <span>이번 주 AI가 많이 추천한 할인부터 보여 줘요</span></p><div class="sign-in"><input id="spot" type="search" value="${esc(r.name)}" placeholder="장소 이름" role="combobox" aria-expanded="false" aria-controls="spots" aria-autocomplete="list" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/></svg><div class="spots" data-spots hidden><ul id="spots" role="listbox" aria-label="장소"></ul><a href="/places">종류로 찾기, 모든 장소 보기</a></div></div><p class="msg" role="status" data-spotmsg></p><template data-marks>${Object.keys(SHAPE).map(mark).join('')}</template></form>
<div class="win">${BOOTH}<p class="ask">학생증 <br>보여 주세요.</p><h1 class="reply">학생증 <br>없는데요</h1><a class="phone" href="#show" data-phone><span class="phone-in"><span class="phone-s${x.say.length > 46 ? ' long' : ''}" data-say>${esc(x.say)}</span></span><span class="sr"> 크게 보기</span></a></div>
<article class="fb" data-place data-now="${esc(JSON.stringify(x))}"${ageData(r)} data-m="${x.m}"><h2><span data-nm>${esc(x.n)}</span><span class="sr"> 청소년 요금</span></h2>
<p class="fb-v" aria-live="polite"><span class="m" data-mark>${mark(x.m)}</span><b data-big>${esc(x.big)}</b></p>
<dl class="fb-f">${cell('y', '청소년', x.y)}${cell('a', '어른', x.a)}</dl>
<p class="fb-d"><b data-f="d">${x.d}</b> <span data-f="t">${esc(x.t)}</span></p>
<p class="fb-ai"><span data-f="g">${x.g}</span> <a data-f="gu" href="${esc(x.gu)}" target="_blank" rel="noopener"><span data-f="gt">${x.gt}</span><span class="sr"> (새 창)</span></a></p>
<div class="fb-act"><a class="btn go" href="#show">창구에 내밀기</a><p class="js-only">휴대폰을 직원 쪽으로 눕히면 글자가 돌아가요.<span data-talk hidden> 말하기 어려우면 대신 읽어 줘요.</span></p></div>
<div class="fb-more"><div class="fb-age"><p data-rng>${esc(x.r)}</p>${ageSelect()}</div><p data-sub>${esc(x.why)}</p><div data-qbox${x.q ? '' : ' hidden'}><p class="fb-h">공식 안내 원문<span data-f="ab">${x.ab}</span></p><blockquote class="of" data-f="q">${esc(x.q)}</blockquote></div>
<p class="of-src"><a data-f="u" href="${esc(x.u)}" target="_blank" rel="noopener"${x.u ? '' : ' hidden'}>원문 보기<span class="sr"> (새 창)</span></a><a data-f="p" href="/p/${linkSlug(r.slug)}">이 장소 자세히 보기</a><span data-f="src">${x.src.map(esc).join(' · ')}</span></p>
</div></article>
<noscript><p class="nojs">장소를 바꾸려면 <a href="/places">모든 장소</a>에서 골라 주세요.</p></noscript></section>`,
    body: `<section class="left" id="left"><div><h2>내 청소년 요금은 언제까지?</h2><p>만 18세까지인 곳은 만 19세 생일 전날까지 청소년 요금이에요. 태어난 해와 달을 고르면 남은 기간을 세고, 끝나는 날을 달력에 넣을 수 있어요.</p>
<div class="when js-only">${ageSelect()}${picker('달', 'data-bm', '월', 12, '안 골랐어요')}${picker('날 (선택)', 'data-bd', '일', 31, '몰라도 돼요')}</div></div>
<div class="stub" data-left data-cuts="${esc(JSON.stringify(cuts))}"><p data-lh>예시 · ${born}년 6월생이라면</p><p class="stub-n" data-ln>${eg.years ? `${eg.years}년 ` : ''}${eg.months ? `${eg.months}개월 ` : ''}남았어요</p><p data-ls role="status">${born + 19}년 6월 생일 전날까지 청소년 요금이에요. 해와 달을 고르면 내 날짜로 바뀌어요.</p><button class="btn line" type="button" data-ics hidden>마지막 날 달력에 넣기</button><p class="msg" role="status" data-lm></p><a href="/receipt" data-lg hidden></a></div>
<details class="next" data-next="${esc(JSON.stringify(next))}" hidden><summary></summary><ul></ul></details></section>
${f.ai ? `<section class="fact"><div><h2>AI 답변 ${num(f.ai.n)}편 중 <em>${num(f.ai.told)}편</em>${f.few ? '만' : '이'} 청소년 요금을 적었어요</h2><p>이번 주 AI가 추천한 곳 중 ${num(f.list.length)}곳은 청소년이 어른보다 덜 내요. 한 번씩 가면 모두 <b>${num(f.total)}원</b>이에요.</p><p class="to"><a href="/receipt">할인 영수증 보기</a></p>${source(W, '', 'GenRank.com API로 읽은 답변')}</div>${barcode(f.ai, new Set(f.list.map(r => r.slug)))}</section>` : ''}
<section class="tryit"><div><h2>아직 고르는 중인가요?</h2><p>AI가 추천한 답을 붙여넣으면, 그 답이 안 알려 준 청소년 할인을 빨간펜으로 표시해요.</p><a class="btn line" href="/check">내 AI 답 검사하기</a></div>
${e ? `<div class="pen"><p class="pens">${[...e.list.filter(isCut).slice(0, 2), ...e.list.filter(r => !isCut(r)).slice(0, 1)].sort((a, b) => e.list.indexOf(a) - e.list.indexOf(b)).map(pen).join(' ')}</p><p class="src">“${esc(e.ask)}”에 ${esc(e.ai)}가 추천한 곳 중 셋 · ${out(`${GR}/q/${enc(e.q)}`, 'GenRank.com 질문 원문')} · ${shortWeek(W)} 측정</p></div>` : ''}</section>
<section class="more-p"><h2>다른 곳도 볼까요?</h2><p>장소 ${num(R.length)}곳을 종류로 찾을 수 있어요. 매주 월요일에 새 AI 답변을 읽어서 추천 순서와 할인 합계가 바뀔 수 있어요.</p><a class="btn line" href="/places">모든 장소 보기</a></section>${showScreen({ say: x.say, place: x.n, rule: r, law: ctx.law })}` });
}

/** 모든 장소: 표, 종류, 규정 확인 전 목록, 질문 목록, 다시 볼 날. */
export function places(ctx) {
  const { W } = ctx, R = ranked(ctx), by = new Map(R.map(r => [r.slug, r])), tags = [...new Set(R.map(r => r.tag).filter(Boolean))], seen = R.filter(checked).length;
  const rest = Object.entries(W?.places || {}).filter(([s]) => !by.has(s)).sort((a, b) => b[1].answers - a[1].answers);
  const desc = `장소 ${num(R.length)}곳의 청소년 요금과, 청소년증이 되는지를 종류와 이름으로 찾아요. ${num(seen)}곳은 공식 안내를 확인했어요.`;
  return layout(ctx, { path: '/places', title: `장소 ${num(R.length)}곳의 청소년 요금`, desc, og: 'places', cls: 'all',
    ld: { '@type': 'ItemList', name: `장소 ${num(R.length)}곳의 청소년 요금`, description: desc, numberOfItems: R.length, itemListElement: R.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: `${ctx.origin}/p/${enc(r.slug)}` })) },
    top: `<section class="booth"><div><h1>모든 장소</h1><p class="lead">청소년이 덜 내는 곳부터 보여 드려요. 이름을 누르면 공식 안내 문장과 창구에 내밀 화면이 나와요.</p>
<form class="find js-only" role="search" data-find><label class="fld wide"><span>이름으로 찾기</span><input type="search" data-q placeholder="장소 이름" autocomplete="off" enterkeyhint="search"></label>${ageSelect()}
<label class="fld"><span>종류</span><select data-tagsel autocomplete="off"><option value="">전체</option>${tags.map(t => `<option>${esc(t)}</option>`).join('')}</select></label></form></div></section>`,
    body: `${again(R)}<div class="lst"><h2 data-title>아낄 수 있는 곳부터</h2><p><span data-order>AI 추천 많은 순 · </span><span data-count role="status">${num(R.length)}곳</span></p></div>${board(W, R.map(r => row(r, answersOf(W, r))), { id: 'list' })}${R.length > 12 ? `<button class="btn line more-b js-only" type="button" data-more>나머지 ${num(R.length - 12)}곳 더 보기</button>` : ''}
${rest.length ? `<details class="others" data-others><summary>AI가 추천한 다른 곳 <b data-ocount>${num(rest.length)}곳</b> <span>규정 확인 전</span></summary><ul>${rest.map(([s, p]) => restRow(W, s, p.answers)).join('')}</ul></details>` : ''}
<div class="none"><p><b data-none hidden>찾는 이름이 목록에 없어요.</b> <span>목록에 없는 곳이라면 이 화면을 보여 주고 물어보세요.</span></p><div class="none-b"><button class="btn line" type="button" data-clear hidden>검색어 지우기</button><a class="btn" href="#show">창구에 물어보기</a></div></div>${source(W)}${fresh(W, by)}
<section class="qs"><h2>AI 답 고쳐 읽기</h2><p>AI에게 이렇게 물었을 때 나온 곳을 요금 규정과 맞춰 봤어요.</p><ul>${Object.entries(W?.q || {}).map(([s, q]) => `<li><a href="/q/${enc(s)}">${esc(q.text)}</a>${out(`${GR}/q/${enc(s)}`, 'GenRank', 'gq')}</li>`).join('')}</ul></section>${showScreen({ say: ASK, law: ctx.law })}` });
}

const AI = { 'anthropic/claude': 'Claude', 'google/gemini': 'Gemini', 'openai/gpt': 'GPT', 'serpapi/google-ai-overview': '구글 AI 개요', 'serpapi/naver-ai-mode': '네이버 AI 모드', 'serpapi/naver-ai-overview': '네이버 AI 개요' };
const aiName = id => AI[Object.keys(AI).find(k => id.startsWith(k))] || id.split('/').pop();

/** 규정을 모르는 화면에서 이어 갈 곳: 같은 종류, 없으면 같은 질문에 나온 곳. */
function near(ctx, r) {
  if (checked(r)) return '';
  const all = ranked(ctx).filter(x => checked(x) && x.slug !== r.slug), qs = Object.keys(ctx.W?.places?.[r.slug]?.q || {}), same = all.filter(x => x.tag === r.tag), also = all.filter(x => x.tag !== r.tag && qs.some(k => ctx.W.places[x.slug]?.q?.[k])), pick = [...same, ...also].slice(0, 3);
  return pick.length ? `<section><h2>${same.length >= pick.length ? '같은 종류에서' : '비슷한 곳 중'} 규정을 확인한 곳</h2>${board(ctx.W, pick.map(x => row(x, answersOf(ctx.W, x))))}</section>` : '';
}

export function place(ctx, r) {
  const { W } = ctx, s = st(r), g = W?.places?.[r.slug], y = r.status === 'free' ? null : youthOf(r), a = r.status === 'free' ? null : r.adult, un = r.status === 'unchecked', kid = r.status === 'no_youth' && ageData(r), url = http(r.url);
  const diff = saving(r), tel = String(r.phone || '').replace(/[^\d+]/g, ''), total = new Set(Object.values(W?.places || {}).flatMap(p => p.ai || [])).size;
  const fare = (p, label) => p ? `<div><dt>${label}</dt><dd>${has(p.won) ? `<b>${won(p.won)}</b>` : ''}${fareText(p) ? `<span>${esc(fareText(p))}</span>` : ''}</dd></div>` : '';
  const desc = `${r.name}: ${s.big}. ${s.why}${r.checked ? ` ${day(r.checked)} 확인.` : ''}`;
  return layout(ctx, { path: '/p/' + enc(r.slug), title: un ? `${r.name} 청소년 요금, 규정 확인 전` : `${r.name} 청소년 요금, 청소년증 되나요?`, desc, og: un ? 'home' : ogName(r.slug), cls: 'pl',
    ld: { '@type': 'WebPage', name: `${r.name} 청소년 요금`, url: `${ctx.origin}/p/${enc(r.slug)}`, inLanguage: 'ko', description: desc, about: { '@type': 'Place', name: r.name, ...(r.phone ? { telephone: r.phone } : {}) }, ...(url ? { citation: url } : {}), ...(r.checked ? { lastReviewed: r.checked } : {}) },
    body: `<div class="two"><div class="col"><article class="tk tk-${s.mark}" data-place${ageData(r)} data-scene="${esc(JSON.stringify(scene(ctx, r)))}"><header><span class="m" data-mark>${mark(s.mark)}</span><h1>${esc(r.name)}</h1>${r.tag ? `<span>${esc(r.tag)}</span>` : ''}</header>
<div class="big"><p data-big>${s.big.replace('. ', '.<br>')}</p></div><p class="sub" data-sub>${s.why}</p>
${range(r) ? `<p class="rng" data-rng>${has(r.freeHi) ? '무료' : '청소년 요금'} ${r.born ? '대상' : '나이'} <b>${range(r)}</b></p>` : kid ? `<p class="rng" data-rng>${has(r.kidHi) ? `${esc(r.kidHi)}세 이하는` : '초등학생은'} 어린이 요금이 따로 있어요.</p>` : old(r) && r.status === 'with_child' ? `<p class="rng">요금은 ${r.bornYear}년 표예요. 새해 표는 아직 확인 전이에요.</p>` : ''}
${y || a ? `<dl class="fares">${fare(y, '청소년')}${fare(a, '어른')}</dl>${diff > 0 ? `<p class="diff">${s.mark === 'o' ? '' : '청소년 요금이 되면 '}어른 요금보다 <b>${num(diff)}원</b> 적어요</p>` : diff === 0 ? '<p class="diff">어른 요금과 같아요</p>' : ''}` : ''}</article>
${r.status === 'no_youth' ? '' : `<div class="act"><a class="btn go" href="#show">${un ? '창구에 물어보기' : '창구에 보여 주기'}</a>${isCut(r) ? `<div class="bought js-only" data-bought data-s="${esc(r.slug)}" data-w="${saving(r)}" hidden><button class="btn line" type="button" aria-pressed="false"><span data-label>청소년 요금으로 샀어요</span></button><a href="/receipt" data-after hidden>지금까지 <b data-sum="got"></b> 아꼈어요. 영수증 보기</a></div>` : ''}</div>`}
${tel ? `<a class="btn line tel" href="tel:${esc(tel)}">전화 걸기 <small>${esc(r.phone)}</small></a>` : ''}<div class="mini">${ageData(r) ? ageSelect() : ''}<a href="/card">청소년증이 없어요</a></div></div>
<div class="col"><section><h2>공식 안내 원문</h2>${r.quote ? `${aboutAge(r) && `<p class="note">${aboutAge(r)}</p>`}<blockquote class="of">${esc(r.quote)}</blockquote>` : `<p>${un ? '아직 공식 안내를 찾아보지 않았어요.' : r.note ? esc(r.note) : '옮겨 적을 공식 문장을 찾지 못했어요.'}</p>`}${r.other ? `<blockquote class="of more">${esc(r.other)}</blockquote>${r.otherUrl ? `<p class="of-src">${out(r.otherUrl, '이 문장이 있는 곳 보기')}</p>` : ''}` : ''}
<p class="of-src">${[url && out(url, `${esc(host(url))} 원문 보기`), r.checked && `<span>${day(r.checked)}에 ${r.quote ? '확인' : '찾아봤어요'}</span>`].filter(Boolean).join('')}</p>${r.note && r.quote ? `<p class="note">${esc(r.note)}</p>` : ''}</section>
${near(ctx, r)}<section><h2>AI는 뭐라고 했나</h2>${g ? `<p class="say">AI ${num(total)}곳 중 <b>${num(g.ai.length)}곳</b>이 답변 <b>${num(g.answers)}편</b>에서 여기를 추천했어요. 그중 청소년증을 말한 답변은 <b>${num(g.card)}편</b>이에요.</p><p class="ais">${g.ai.map(i => esc(aiName(i)).replace(/ /g, '\u00a0')).join(', ')}</p>
<h3>이런 질문이었어요</h3><ul class="ql">${Object.entries(g.q || {}).sort((m, n) => n[1] - m[1]).map(([k, n]) => `<li><a href="/q/${enc(k)}">${esc(W.q?.[k]?.text || k)}</a>${out(`${GR}/q/${enc(k)}`, `${num(n)}편 · GenRank`, 'gq')}</li>`).join('')}</ul>${un && grPath(W, r.slug).startsWith('/q/') ? source(W, grPath(W, r.slug), 'GenRank.com 질문 원문') : source(W, '/e/' + enc(r.slug), `GenRank.com ${r.name}`)}` : `<p>이번 측정에서는 추천한 답변이 없어요.</p>${source(W)}`}</section></div></div>${r.status === 'no_youth' ? '' : showScreen({ say: r.ask || s.say, place: r.name, rule: r, law: ctx.law })}` });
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

/** 다른 화면에서 붙여넣기 화면으로 잇는 한 줄 */
const toCheck = '<p class="to"><a href="/check">내가 받은 AI 답도 빨간펜으로 검사하기</a></p>';
export function question(ctx, slug) {
  const { W } = ctx, q = W?.q && Object.hasOwn(W.q, slug) ? W.q[slug] : null;
  if (!q) return notFound(ctx);
  const by = new Map((ctx.R || []).map(r => [r.slug, r])), n = s => W.places?.[s]?.q?.[slug] || 0, all = [...q.places].sort((a, b) => n(b) - n(a)), known = ranked({ W, R: all.filter(s => by.has(s)).map(s => by.get(s)) }), rest = all.filter(s => !by.has(s)), t = tally(known), lost = known.length - t.n;
  return layout(ctx, { path: '/q/' + enc(slug), title: `${q.text} - ${t.line}`, desc: `"${q.text}"라고 물었을 때 AI가 추천한 ${num(all.length)}곳을 요금 규정과 맞춰 봤어요. ${t.line}.`, og: ogQuestion(slug), cls: 'qp',
    ld: { '@type': 'ItemList', name: q.text, numberOfItems: known.length, itemListElement: known.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: `${ctx.origin}/p/${enc(r.slug)}` })) },
    body: `<div class="ttl"><p class="ask">AI에게 물었어요 <q>${esc(q.text)}</q></p><h1>${t.line}</h1><p>AI는 답변 ${num(q.answers)}편에서 ${num(all.length)}곳을 추천했어요.${lost ? ` 공식 안내를 못 읽은 ${num(lost)}곳은 세지 않았어요.` : ''}</p>${t.rows.length > 1 ? `<ul class="tally">${t.rows.map(x => `<li>${mark(x.m)}<b>${num(x.n)}곳</b><span>${x.text}</span></li>`).join('')}</ul>` : ''}${toCheck}</div>
${known.length ? `<div class="lst"><h2>요금 규정과 맞춰 본 곳</h2><p>${num(known.length)}곳</p></div>${board(W, known.map(r => row(r, n(r.slug))), { path: '/q/' + enc(slug) })}` : ''}
${rest.length ? `<section class="rest"><h2>규정 확인 전 <small>${num(rest.length)}곳</small></h2><p>AI가 추천했지만 요금 규정은 아직 안 봤어요.</p><ul>${rest.map(s => restRow(W, s, n(s))).join('')}</ul></section>` : ''}${source(W, '/q/' + enc(slug), 'GenRank.com 질문 원문')}` });
}

/** 답변 한 편을 막대 하나로 그린 바코드. 굵기는 이 영수증의 장소를 추천한 수, 길게 내려온 초록 막대는 청소년 요금을 적은 답변이다. */
function barcode({ all, n, told }, slugs) {
  let x = 0, thin = '', long = '';
  for (const a of all) { const w = .9 + Math.min(6, a.s.filter(s => slugs.has(s)).length) * 1.3; if (a.fare) long += `M${x.toFixed(1)} 0h${(w + 2).toFixed(1)}v64h-${(w + 2).toFixed(1)}z`; else thin += `M${x.toFixed(1)} 0h${w.toFixed(1)}v48h-${w.toFixed(1)}z`; x += w + (a.fare ? 2 : 0) + 2.4; }
  return `<figure class="code"><svg viewBox="0 0 ${(x - 2.4).toFixed(1)} 64" role="img" aria-label="AI 답변 ${num(n)}편을 막대 하나씩으로 그린 바코드. 청소년 요금을 적은 답변은 ${num(told)}편."><path d="${thin}"/><path class="c1" d="${long}"/></svg><figcaption>막대 하나가 AI 답변 한 편이고, 굵을수록 이곳들을 많이 추천했어요. ${told ? `길게 내려온 초록 막대 ${num(told)}개${told * 2 < n ? '만' : '가'} 청소년 요금을 적은 답변이에요.` : '청소년 요금을 적은 답변은 없었어요.'}</figcaption></figure>`;
}
/** 어떤 표의 값인지만 남긴다. '58,000원 (종합이용권 1Day 어른)' → '종합이용권 1Day' */
const ticket = p => fareText(p).replace(won(p.won), '').replace(/^[^,]*무료, /, '').replace(/(^|\s)(어른|성인|대인|개인|일반)(?=\s|$)/g, ' ').replace(/\s+(?=\()/, '').trim();
/** 센 답변을 하나씩 보여 주는 목록. 청소년 요금을 적은 답변이 먼저다. */
function evidence({ W, R }, f) {
  const name = new Map(f.list.map(r => [r.slug, r.name])), li = [...f.ai.all].sort((a, b) => (b.fare ? 1 : 0) - (a.fare ? 1 : 0));
  return `<details class="ev" id="answers"><summary>AI 답변 ${num(f.ai.n)}편 모두 보기</summary><p>질문은 모두 갈 곳을 추천해 달라는 것이었고, 요금을 따로 묻지는 않았어요. 답변 전문은 GenRank 질문 페이지에서 볼 수 있어요.</p>${toldLine({ W, R }, f)}<ol>${li.map(x => `<li${x.fare ? ' class="yes"' : ''}><p><b>${esc(typeof x.ai === 'string' ? aiName(x.ai) : 'AI')}</b><em>${x.fare ? '청소년 요금 적음' : '안 적음'}</em></p><p>${x.s.filter(s => name.has(s)).map(s => esc(name.get(s))).join(', ')}</p>${out(`${GR}/q/${enc(x.q)}`, `${esc(W.q?.[x.q]?.text || '질문')} · GenRank`)}</li>`).join('')}</ol></details>`;
}
/** 청소년 요금을 적은 답변이 무엇을 추천했는지. 어느 장소의 요금인지는 자료에 없어서 쓰지 않는다. */
function toldLine({ W, R }, f) {
  const by = new Map((R || []).map(r => [r.slug, r.name])), hit = f.ai.all.filter(x => x.fare); if (!hit.length || hit.length > 3) return '';
  return hit.map(x => { const all = x.s.map(s => by.get(s) || W.places?.[s]?.name || s), few = all.slice(0, 4).map(esc).join(', '); return `<p>청소년 요금을 적은 답변은 ${esc(typeof x.ai === 'string' ? aiName(x.ai) : 'AI')}의 “${esc(W.q?.[x.q]?.text || '질문')}” 답변이에요. 추천한 곳: ${few}${all.length > 4 ? ` 등 ${num(all.length)}곳` : ''}. 한 답변이 여러 곳을 추천하므로, 이 중 한 곳의 요금만 적었어도 1편으로 셌어요.</p>`; }).join('');
}
export function receipt(ctx) {
  const { W } = ctx, f = finding(ctx), n = f.list.length, title = `${f.name} ${num(f.total)}원`;
  if (!n) return plain(ctx, '이번 주 영수증은 비어 있어요', '할인을 확인한 곳 가운데 이번 주에 AI가 추천한 곳이 없어요.');
  const desc = `${f.ai ? `AI 답변 ${num(f.ai.n)}편 중 청소년 요금을 적은 답변은 ${num(f.ai.told)}편이에요. ` : ''}청소년이 어른보다 적게 내는 ${num(n)}곳을 한 번씩 가면 모두 ${num(f.total)}원이에요.`;
  const item = r => { const y = youthOf(r), t = ticket(r.adult), a = answersOf(W, r); return `<li data-s="${esc(r.slug)}" data-w="${saving(r)}"${bill(r)}${ageData(r)}><button type="button" aria-pressed="false" disabled><span class="slot" aria-hidden="true"><span class="stamp">받음<small data-d></small></span></span><span class="it"><b>${esc(r.name)}</b><span>${t ? `${esc(t)}<br>` : ''}어른 ${won(r.adult.won)} → 청소년 ${won(y.won)}</span><span data-short></span></span><span class="cut"><span class="sr">할인 </span>-${num(saving(r))}원</span></button><p>${out(`${GR}/e/${enc(r.slug)}`, `AI 답변 ${num(a)}편 · GenRank<span class="sr">, ${esc(r.name)}</span>`)}<a href="/p/${linkSlug(r.slug)}">공식 안내<span class="sr">, ${esc(r.name)}</span></a></p></li>`; };
  return layout(ctx, { path: '/receipt', title, desc, og: 'receipt', cls: 'rc',
    ld: { '@type': 'ItemList', name: title, description: desc, numberOfItems: n, itemListElement: f.list.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: `${ctx.origin}/p/${enc(r.slug)}` })) },
    body: `<div class="desk"><article class="paper" data-receipt><header><p>할인 영수증</p><h1>${f.name}<b>${num(f.total)}원</b></h1><p>${num(n)}곳을 모두 한 번씩 갔을 때의 합이에요. 청소년이 어른보다 적게 내는 돈이에요.</p></header>
<dl class="ln">${f.ai ? `<div><dt>이곳들을 추천한 AI 답변</dt><dd>${num(f.ai.n)}편</dd></div><div class="hot"><dt>청소년 요금을 적은 답변</dt><dd>${num(f.ai.told)}편</dd></div>` : ''}<div><dt>측정</dt><dd>${weekLine(W)}</dd></div></dl>
<div class="who js-only">${ageSelect()}<p>할인받은 곳을 누르면 도장이 찍혀요.</p></div>
<h2 class="sr">할인되는 곳, AI가 많이 추천한 순</h2><ol class="items">${f.list.map(item).join('')}</ol>
<dl class="ln sum"><div><dt>${num(n)}곳 합계</dt><dd>${num(f.total)}원</dd></div><div class="js-only"><dt>받은 할인 <span data-n="got"></span></dt><dd data-sum="got">0원</dd></div><div data-row="gone" hidden><dt>그중 지금 영수증에 없는 곳 <span data-n="gone"></span></dt><dd data-sum="gone"></dd></div><div data-row="ask" hidden><dt>생일이나 나이 세는 법을 확인할 곳 <span data-n="ask"></span></dt><dd data-sum="ask"></dd></div><div data-row="off" hidden><dt>대상이 아닌 곳 <span data-n="off"></span></dt><dd data-sum="off"></dd></div><div class="js-only left"><dt>남은 할인 <span data-n="left">${num(n)}곳</span></dt><dd data-sum="left">${num(f.total)}원</dd></div></dl>
<p class="kid" data-kidnote hidden>어린이 요금은 이 영수증에 없어요. 창구에 물어보세요.</p>
${f.held.length ? `<p class="kid">${thisYear()}년 표를 확인하는 중이라 뺀 곳: ${f.held.map(r => esc(r.name)).join(', ')}</p>` : ''}
${toCheck}
${f.ai ? barcode(f.ai, new Set(f.list.map(r => r.slug))) + evidence(ctx, f) : ''}
<p class="fine">금액은 장소마다 공식 안내로 확인한 값이에요. 규정과 요금은 바뀔 수 있으니 창구 안내가 다르면 창구가 맞아요.${f.ai ? ' <a href="/why#fare">어떻게 셌나요</a>' : ''}</p>${source(W)}<button class="btn line js-only" type="button" data-share data-total="${f.total}" data-name="${f.name}">영수증 링크 보내기</button></article>
<aside class="till js-only" aria-label="받은 할인"><p><span>받은 할인</span><b data-sum="got">0원</b></p><button class="btn" type="button" data-pic data-name="${f.name}"><span>영수증 </span>그림 보내기</button><p class="msg" role="status" data-msg></p></aside></div>` });
}

/** 붙여넣은 AI 답에서 찾은 곳 한 줄. 찾은 곳만 app.js가 꺼내 쓴다. */
function line(r, W) {
  const seen = (Array.isArray(W?.a) ? W.a : []).filter(x => Array.isArray(x?.s) && x.s.includes(r.slug)), told = seen.filter(x => x.fare).length;
  const gr = seen.length ? `<p class="gk"><span>추천 ${num(seen.length)}편, 청소년 요금 줄이 있는 답 ${num(told)}편</span>${out(`${GR}/e/${enc(r.slug)}`, `GenRank<span class="sr">, ${esc(r.name)}</span>`)}</p>` : '';
  const k = kind(r), y = youthOf(r), names = esc([r.name, ...(r.alias || [])].join('|'));
  return k === 'cut' ? `<li data-s="${esc(r.slug)}" data-k="cut" data-w="${saving(r)}" data-n="${names}"${bill(r)}${ageData(r)}><a href="/p/${linkSlug(r.slug)}"><b>${esc(r.name)}</b><span>${ticket(r.adult) ? `${esc(ticket(r.adult))}<br>` : ''}<i>어른 ${won(r.adult.won)}</i> <i>→ 청소년 ${won(y.won)}</i></span><span data-short></span></a><span class="cut"><span class="sr">할인 </span>-${num(saving(r))}원</span>${gr}</li>`
    : `<li data-s="${esc(r.slug)}" data-k="${k}" data-n="${names}"${ageData(r)}><a href="/p/${linkSlug(r.slug)}"><span class="m" data-mark>${mark(st(r).mark)}</span><b>${esc(r.name)}</b><span data-short>${st(r).short}</span></a></li>`;
}
export function check(ctx) {
  const R = ranked(ctx), e = sample(ctx), desc = 'ChatGPT 같은 AI가 추천한 답을 붙여넣으면, 청소년이 어른보다 덜 내는 곳을 빨간펜으로 표시하고 할인을 더해 드려요. 글은 기기 밖으로 나가지 않아요.';
  return layout(ctx, { path: '/check', title: '내 AI 답에서 청소년 할인 찾기', desc, og: 'check', cls: 'ck',
    ld: { '@type': 'WebApplication', name: '내 AI 답에서 청소년 할인 찾기', url: ctx.origin + '/check', description: desc, inLanguage: 'ko', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web', isAccessibleForFree: true },
    body: `<div class="two" data-form><div class="col"><div class="ttl"><h1>AI 답을 <br>붙여넣어 보세요</h1><p>답에 나온 곳 중 청소년이 덜 내는 곳을 빨간펜으로 표시하고, 얼마나 덜 내는지 더해 드려요.</p></div></div>
<div class="col"><div class="put js-only" data-check><div class="pl-h"><label for="ans">AI가 준 답</label><button type="button" data-clip hidden>복사한 글 붙여넣기</button></div>
<textarea id="ans" data-ans rows="6" placeholder="ChatGPT, Gemini, Claude가 준 답을 통째로 넣으세요" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-describedby="priv"></textarea>
<p id="priv" class="priv">붙여넣은 글은 이 기기 안에서만 읽고, 보내지도 저장하지도 않아요. 공유를 누를 때만 장소 이름이 그림이나 링크에 담겨요.</p>
<div class="act"><button class="btn go" type="button" data-run>할인 찾기</button>${e ? `<button class="btn line" type="button" data-try="${esc(e.text)}">예시로 해 보기</button>` : ''}</div><p class="msg" role="status" data-hint></p></div>
<noscript><p class="note">자바스크립트를 켜야 쓸 수 있어요. 이번 주 AI 답변에서 찾은 할인은 영수증에 있어요.</p><p class="act"><a class="btn" href="/receipt">할인 영수증 보기</a></p></noscript></div></div>
<section class="res" data-res hidden><p class="from-f" data-friend hidden>친구가 검사한 AI 답</p><h2 tabindex="-1" data-head></h2><p data-note></p><button class="btn go sun" type="button" data-mine hidden>내 AI 답도 검사하기</button><div class="two" data-found><div class="col"><div class="pen"><h3 data-penh>빨간펜으로 표시한 답</h3><ul class="keys">${Object.entries(KEYS).map(([k, [m, text]]) => `<li data-key="${k}" hidden>${m ? mark(m) : `<i class="ring" data-is="${k}"></i>`}<span>${text}</span> <b></b></li>`).join('')}</ul><div class="ans" data-pen></div><button class="btn line" type="button" data-unfold hidden>글 전체 보기</button></div></div>
<div class="col"><article class="paper"><header><p>할인 영수증</p><h3 class="big-h"><span data-name></span><b data-total></b></h3><p data-sub></p></header><div class="who" data-who>${ageSelect()}</div>
<ol class="fx" data-cuts></ol><dl class="ln" data-extra="ask" hidden><div><dt>생일이나 나이 세는 법을 확인할 곳 <span data-cn></span></dt><dd></dd></div></dl><dl class="ln" data-extra="off" hidden><div><dt>대상이 아닌 곳 <span data-cn></span></dt><dd></dd></div></dl>
<div data-others-box><h3>답에 나온 다른 곳</h3><ol class="fx" data-rest></ol></div><p class="fine">요금을 살펴본 ${num(R.length)}곳의 이름만 알아봐요. ‘청소년 요금 줄이 있는 답’은 어느 곳의 요금인지 가리지 않고, 한 줄이라도 있으면 셌어요. 표시가 없는 곳은 우리가 모르는 곳이에요. 할인이 없다는 뜻은 아니에요. 창구 안내가 다르면 창구가 맞아요.</p>
<div class="re" data-re><h3>AI에게 다시 물어볼 말</h3><p data-again></p><button class="btn line" type="button" data-copy>물어볼 말 복사하기</button></div><div class="out" data-out><button class="btn" type="button" data-pic>영수증 그림 보내기</button><button class="btn line" type="button" data-send>결과 링크 보내기</button></div><p class="msg" role="status" data-msg></p></article></div></div>
<div class="act"><button class="btn line inv" type="button" data-reset>다른 답 넣기</button><a class="btn line inv" href="/">장소 이름으로 찾기</a></div></section>
${e ? `<section class="eg" data-eg><h2>이렇게 표시해요</h2><div class="pen"><p>“${esc(e.ask)}”에 ${esc(e.ai)}가 추천한 곳</p><p class="pens">${e.list.map(pen).join(' ')}</p><p class="egs">이 답에는 청소년 요금이 없었어요. 덜 내는 돈을 더하면 <b>${num(e.w)}원</b>이에요.</p></div><p class="src">실제 답변에서 장소 이름만 옮겼어요. ${out(`${GR}/q/${enc(e.q)}`, 'GenRank.com 질문 원문')} · ${shortWeek(ctx.W)} 측정</p></section>` : ''}
<details class="others know"><summary>이름을 알아보는 곳 <b>${num(R.length)}곳</b></summary><ul>${R.map(r => `<li><a href="/p/${linkSlug(r.slug)}">${esc(r.name)}</a></li>`).join('')}</ul></details><template data-lines>${R.map(r => line(r, ctx.W)).join('')}</template>` });
}

// law 항목 중 신청할 사람에게 필요한 것만, 필요한 순서로 보여 준다.
const LAW = { '청소년증_정의': '누가 받나요', '청소년증_신청장소': '어디서 신청하나요', '청소년증_서류': '무엇을 가져가나요', '청소년증_비용': '돈이 드나요', '청소년증_임시확인서': '나오기 전에 쓸 것이 필요하면', '청소년증_유효기간': '언제까지 쓰나요', '우대_증표': '할인받을 때 보여 주는 것' };
export function card(ctx) {
  const all = Array.isArray(ctx.law) ? ctx.law : ctx.law?.items || [], law = Object.keys(LAW).map(k => all.find(l => l?.key === k && l.quote)).filter(Boolean), go = ranked(ctx).filter(r => r.status === 'age' || r.status === 'free');
  return layout(ctx, { path: '/card', og: 'card', title: '청소년증이 없을 때', desc: '학생증도 청소년증도 없을 때 매표소 앞에서 할 일과 청소년증 공식 안내.', cls: 'cd',
    body: `<div class="ttl"><h1>청소년증도<br>아직 없다면</h1><p>지금 할 일과 다음을 위해 할 일이에요.</p></div>
<section class="now"><h2>지금 매표소 앞이라면</h2><p>표를 사기 전에 물어보세요. 여권처럼 나이가 보이는 신분증이 있으면 함께 보여 주세요. 되는지는 창구가 정해요.</p><a class="btn go" href="#show">창구에 보여 주기</a></section>
${law.length ? `<section class="law"><h2>청소년증 공식 안내</h2><dl>${law.map(l => { const u = http(l.url); return `<div><dt>${LAW[l.key]}</dt><dd><blockquote class="of">${esc(l.quote)}</blockquote><p class="of-src">${[u && out(u, esc((l.source || host(u)).replace(/\s*\[[^\]]*\]/g, '')) + ' 원문 보기'), l.checked && `<span>${day(l.checked)}에 확인</span>`].filter(Boolean).join('')}</p></dd></div>`; }).join('')}</dl></section>` : ''}
${go.length ? `<section><div class="lst"><h2>증 이름을 따로 적지 않은 곳</h2><p>${num(go.length)}곳</p></div><p class="hint">무료이거나, 공식 안내에 나이만 적힌 곳이에요. 나이를 확인할 수는 있어요.</p>${board(ctx.W, go.map(r => row(r, answersOf(ctx.W, r))))}</section>` : ''}
${showScreen({ say: '학생증과 청소년증이 지금 없어요. 청소년 요금을 받으려면 무엇을 보여 드리면 될까요?', no: '다음에 청소년 요금을 받으려면 무엇을 가져오면 되나요?' })}` });
}

/** 답변 하나를 칸 하나로 그린 표. 앞에서부터 teen, 그다음 card 칸을 칠한다. */
function grid(total, teen, cardN) {
  const C = 37, U = 10, cells = (from, n, cls) => { let d = ''; for (let i = from, e = from + n; i < e;) { const x = i % C, w = Math.min(C - x, e - i); d += Array.from({ length: w }, (_, k) => `M${(x + k) * U + 1} ${Math.floor(i / C) * U + 1}h8v8h-8z`).join(''); i += w; } return d ? `<path class="${cls}" d="${d}"/>` : ''; };
  return `<svg class="grid" viewBox="0 0 ${C * U} ${Math.ceil(total / C) * U}" role="img" aria-label="답변 ${num(total)}편을 한 칸씩 그린 표. 중고등학생을 말한 답변 ${num(teen)}편, 청소년증을 말한 답변 ${num(cardN)}편.">${cells(0, teen, 'g1')}${cells(teen, Math.max(0, total - teen), 'g0')}</svg>`;
}

export function demo(ctx) {
  const o = ctx.origin || '', f = finding(ctx), desc = `실제 화면을 눌러 보는 ${VIDEO_SEC}초 시연 영상이에요. 학생증을 보여 달라는 말에 폰을 창구로 내밀고, 눕히면 글자가 직원 쪽으로 돌아가요. 장소 고르기, 남은 기간, AI 답 검사까지 가요.`;
  return layout(ctx, { path: '/demo', og: 'demo', title: '시연 영상', desc, cls: 'dm',
    ld: { '@type': 'VideoObject', name: NAME + ' 시연 영상', description: desc, contentUrl: o + '/demo.mp4', thumbnailUrl: o + '/demo.jpg', uploadDate: '2026-12-31', duration: `PT${VIDEO_SEC}S`, inLanguage: 'ko' },
    body: `<div class="two"><div class="col"><div class="ttl"><h1>시연 영상</h1><p>배포된 화면을 처음부터 눌러 본 ${VIDEO_SEC}초예요. 소리는 없고 자막이 있어요.</p></div>
<ol class="steps"><li>매표소에서 학생증을 보여 달라고 하는데, 학생증이 없어요</li><li>‘창구에 내밀기’를 눌러요</li><li>폰을 눕히면 글자가 직원 쪽으로 돌아가요</li><li>거두면 내 쪽으로 돌아와요</li><li>안 된다고 하면 이어서 할 말을 보여 줘요</li><li>다른 장소를 골라요</li><li>내 청소년 요금이 얼마나 남았는지 봐요</li><li>AI가 준 답에서 빠진 할인을 찾아요</li>${f.ai ? `<li>이번 주 AI 답변 ${num(f.ai.n)}편 중 청소년 요금을 적은 답이 ${num(f.ai.told)}편인 것을 봐요</li>` : ''}</ol><div class="act"><a class="btn go" href="/">직접 써 보기</a></div><p class="of-src"><a href="/demo.mp4">영상 파일 열기</a></p></div>
<div class="col"><video controls playsinline preload="metadata" poster="/demo.jpg" width="1080" height="1920" aria-label="${NAME} 시연 영상, 소리 없음"><source src="/demo.mp4" type="video/mp4"></video></div></div>` });
}
const CATS = { 'places-entertainment': '놀 곳', 'places-cultural': '문화 시설', 'places-travel-attractions': '여행 명소', 'places-sports': '운동하는 곳', 'places-study-cafes': '스터디 카페', 'events-entertainment': '행사', 'software-education': '공부 앱', 'software-entertainment': 'OTT 같은 즐길 거리 앱', 'services-education': '교육 서비스', 'services-travel': '여행 서비스' };
export function why(ctx) {
  const { W } = ctx, w = W?.words || {}, n = W?.answers || 0, c = w.card || 0, v = W?.venue, f = finding(ctx), every = answers(W), asked = Object.entries(W?.q || {}), from = `<p class="src">${weekLine(W)} 측정 · <a href="#from">센 분야와 질문의 GenRank 페이지</a></p>`;
  return layout(ctx, { path: '/why', title: `AI 답변 ${num(n)}편 중 청소년증은 ${num(c)}편`, desc: `AI 답변 ${num(n)}편에서 청소년증을 말한 답변은 ${num(c)}편이었어요. 어떻게 셌는지 적었어요.`, og: 'why', cls: 'wy',
    body: `<div class="two"><div class="col"><div class="ttl"><h1>답변 ${num(n)}편 중<br>청소년증 <em>${num(c)}편</em></h1>${from}<p>놀 곳부터 학원, 여행 서비스, OTT까지 물은 질문의 답을 모두 합친 수예요. ${c === 0 ? '청소년증을 말한 답은 하나도 없었어요.' : `청소년증을 말한 답은 ${num(c)}편이었어요.`}</p>${v ? `<p class="venue">갈 곳을 물은 질문 ${num(v.questions)}개만 보면 답변 <b>${num(v.answers)}편 중 ${num(v.card)}편</b>이에요. 이 사이트의 장소는 모두 여기서 나왔어요. <a href="#asked">질문 보기</a></p>` : ''}<p>그래서 장소마다 공식 안내를 따로 찾아 적었어요.</p></div>
<table class="cnt"><caption>전체 답변 ${num(n)}편에 나온 말</caption><tbody><tr><th scope="row">청소년증</th><td>${num(c)}편</td></tr><tr><th scope="row">학교 밖</th><td>${num(w.outside)}편</td></tr><tr><th scope="row">중학생, 고등학생</th><td>${num(w.teen)}편</td></tr></tbody></table>${from}</div>
<div class="col"><figure>${grid(n, w.teen || 0, c)}<figcaption>한 칸이 답변 한 편이에요. <span class="k k1"></span>칠한 칸 ${num(w.teen)}편은 중학생이나 고등학생을 말했어요.</figcaption></figure>${from}</div></div>
<section class="from" id="from"><h2>센 분야 ${num(COUNT_CATEGORIES.length)}곳</h2><p>답변 ${num(n)}편이 나온 GenRank 분야예요. ${weekLine(W)}의 자료로 셌어요.</p><ul>${COUNT_CATEGORIES.map(k => `<li>${out(`${GR}/c/${k}`, CATS[k] || k)}</li>`).join('')}</ul>${asked.length ? `<h2 id="asked">갈 곳을 물은 질문 ${num(asked.length)}개</h2><p>AI별 답변 전문을 GenRank 질문 페이지에서 볼 수 있어요.</p><ul>${asked.map(([k, q]) => `<li>${out(`${GR}/q/${enc(k)}`, `${esc(q.text)} · ${num(q.answers)}편`)}</li>`).join('')}</ul>` : ''}</section>
<section class="how"><h2>이렇게 셌어요</h2><ol><li>GenRank.com이 ${weekLine(W)}에 모은 한국어 질문 ${num(W?.questions)}개를 골랐어요. 청소년이 돈을 내고 가거나 쓰는 분야로, 놀 곳, 문화 시설, 여행 명소, 운동, 스터디 카페, 행사, 학원 같은 교육 서비스, 여행 서비스, 공부 앱과 OTT 같은 프로그램이 들어가요.</li>${v ? `<li>그중 테마파크, 박물관, 스키장처럼 갈 곳을 추천해 달라는 질문은 ${num(v.questions)}개예요. 이 답변 ${num(v.answers)}편은 따로 한 번 더 셌어요.</li>` : ''}<li>그 질문에 AI가 한 답변 ${num(n)}편의 원문 전체에서 위의 낱말을 찾았어요.</li><li>말이 한 번이라도 나오면 그 답변을 1편으로 셌어요. ‘청소년 증’처럼 띄어 쓴 것도, ‘중고생’처럼 줄인 말도 넣었어요.</li><li>낱말만 셌기 때문에, 다른 말로 돌려 설명한 답은 빠졌을 수 있어요.</li></ol>${f.ai ? `<h2 id="fare">할인 ${num(f.total)}원은 이렇게 셌어요</h2><ol><li>공식 안내로 청소년이 어른보다 적게 내거나 무료라고 확인했고, 이번 주에 AI가 추천한 곳만 골랐어요. ${num(f.list.length)}곳이에요. 한 번씩 갔을 때 어른 요금과 청소년 요금의 차이를 더했어요.</li><li>갈 곳을 물은 답변을 한 줄씩 봤어요. 한 줄에 청소년을 가리키는 말(청소년, 중학생, 고등학생, 중고생, 학생, ‘24세 이하’처럼 나이로 쓴 말)과 값을 가리키는 말(몇 원, 요금, 입장료, 할인, 우대, 무료)이 같이 있으면 청소년 요금을 적은 답변으로 셌어요. 초등학생과 대학생은 뺐어요.</li><li>갈 곳을 물은 답변 전체로는 ${num(every.length)}편 중 <b>${num(every.filter(x => x.fare).length)}편</b>, 이 ${num(f.list.length)}곳을 하나라도 추천한 답변으로는 ${num(f.ai.n)}편 중 <b>${num(f.ai.told)}편</b>이에요.</li><li>질문은 모두 갈 곳을 추천해 달라는 것이었고, 요금을 따로 묻지는 않았어요.</li><li>그 줄이 어느 장소의 요금인지까지는 가리지 않았어요.</li></ol>${toldLine(ctx, f)}<p class="src">${weekLine(W)} 측정 · <a href="/receipt#answers">센 답변 ${num(f.ai.n)}편 모두 보기</a></p><a class="btn line" href="/receipt">할인 영수증 보기</a>` : ''}${W?.readAt ? `<p>${day(new Date(Date.parse(W.readAt) + 324e5).toISOString())}에 읽은 자료예요.</p>` : ''}${source(W)}<a class="btn" href="/">장소 찾기</a></section>` });
}

const plain = (ctx, title, text, again = false) => layout(ctx, { path: '/', lost: true, title, desc: text, body: `<div class="ttl"><h1>${esc(title)}</h1><p>${esc(text)}</p><p class="act">${again ? RELOAD.replace('<a ', '<a class="btn go" ') : ''}<a class="btn ${again ? 'line' : 'go'}" href="/">장소 찾기</a><a class="btn line" href="#show">창구에 물어보기</a></p></div>${showScreen({ say: ASK, law: ctx.law })}` });
export const notFound = ctx => plain(ctx, '없는 주소예요', '주소가 바뀌었거나 아직 살펴보지 않은 곳이에요.');
export const oops = (ctx, text) => plain(ctx, '잠시 문제가 생겼어요', text || '조금 뒤에 다시 열어 주세요.', true);
