// 태어난 날, 친 글, 받은 할인은 이 기기 안에서만 쓰고 어디로도 보내지 않는다. 다만 첫 화면에서 장소를 고르면 그 장소의 주소(/p/)를 이 사이트에서 읽고, 다음에 첫 화면을 열 때도 고른 곳을 한 번 다시 읽는다. 고르기 전에는 읽지 않는다.
import { watcher, ends, ics } from '/counter.js';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const store = { get() { try { return localStorage.getItem('born') || ''; } catch { return ''; } }, set(v) { try { v ? localStorage.setItem('born', v) : localStorage.removeItem('born'); } catch {} } };

// 고른 달과 날. 올해 생일이 지났으면 true, 아직이면 false, 모르면 null.
const readMd = () => { try { const b = JSON.parse(localStorage.getItem('birth')); return b && b.m >= 1 && b.m <= 12 ? { m: +b.m, d: b.d >= 1 && b.d <= 31 ? +b.d : 0 } : null; } catch { return null; } };
let md = readMd();
function passed() {
  if (!md) return null; const m = now.getUTCMonth() + 1; if (md.m !== m) return md.m < m;
  return md.d ? now.getUTCDate() >= Math.min(md.d, new Date(Date.UTC(YEAR, m, 0)).getUTCDate()) : null;
}
// 원래 글을 기억해 두고, 태어난 해에 따라 바꾼다.
const first = new WeakMap();
const put = (el, text) => { if (!el) return; if (!first.has(el)) first.set(el, el.innerHTML); if (text === null) el.innerHTML = first.get(el); else el.textContent = text; };
const now = new Date(Date.now() + 324e5), YEAR = now.getUTCFullYear(); // 한국 시각
/** in 해당, out 해당 없음, edge 경계 나이라 확인 필요, before 생일 전까지만 해당, after 생일이 지나야 해당. by: a 만 나이, b 태어난 해, y 올해에서 태어난 해를 뺀 나이 */
function check(d, born, had = passed()) {
  const ok = v => v >= +d.lo && v <= +d.hi, year = ok(YEAR - born), last = ok(YEAR - born - 1);
  // 생일을 알면 만 나이가 하나로 정해진다. 나이 세는 법을 모르는 곳은 생일이 지나 두 셈이 같아졌을 때만 정해진다.
  const b = had === true ? year : last, a = had === false && !('edge' in d) ? last : year;
  // 원문이 나이 세는 법을 밝히지 않으면, 만 나이로 세든 연 나이로 세든 답이 같을 때만 말한다.
  if ('edge' in d && d.by !== 'b') return a && b ? 'in' : a || b ? 'edge' : 'out';
  if (d.by !== 'a') return ok(d.by === 'b' ? born : YEAR - born) ? 'in' : 'out';
  return a && b ? 'in' : a ? 'after' : b ? 'before' : 'out';
}
// 초등학생은 그해에 12살이 되는 해까지다. 1~2월에는 아직 졸업 전이라 지난해로 센다. 나이로 정한 곳은 생일 전 나이까지 넉넉히 본다.
const SCHOOL = now.getUTCMonth() < 2 ? YEAR - 1 : YEAR;
const isKid = (d, born) => ('school' in d && SCHOOL - born <= 12) || (d.kid !== '' && YEAR - born - (passed() === true ? 0 : 1) <= +d.kid);
const ASKING = '<svg class="mk mk-t" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 21.5 20h-19Z"/></svg>';
const swap = (el, on) => { if (!el) return; if (!first.has(el)) first.set(el, el.innerHTML); el.innerHTML = on ? ASKING : first.get(el); };
function applyAge(v) {
  const born = v ? +v : null, after = YEAR - born;
  for (const el of $$('[data-kid]')) {
    const kid = born !== null && isKid(el.dataset, born);
    swap($('[data-mark]', el), kid);
    put($('[data-short]', el), kid ? '어린이 요금 확인' : null);
    put($('[data-big]', el), kid ? '어린이 요금을 확인하세요' : null);
    put($('[data-sub]', el), kid ? `${born}년생은 어린이 요금에 들 수 있어요. 어른 요금으로 사기 전에 확인하세요.` : null);
  }
  for (const el of $$('[data-range]')) {
    const d = el.dataset, is = born === null ? null : check(d, born), off = is === 'out', half = is === 'before' || is === 'after', edge = is === 'edge', raw = born === null ? null : check(d, born, null), who = raw !== is && md ? `${born}년 ${md.m}월생` : `${born}년생`; // 생일로 정해졌으면 달까지 말한다
    el.classList.toggle('off', off); el.classList.toggle('edge', edge); swap($('[data-mark]', el), half || edge);
    if (!('place' in d)) { put($('[data-short]', el), off ? `${who}은 아니에요` : half ? '생일에 따라 달라요' : edge ? '경계 나이, 확인하세요' : null); continue; }
    put($('[data-big]', el), off ? `${who}은 청소년 요금 대상이 아니에요` : edge ? '경계 나이예요. 창구에 확인하세요' : null);
    put($('[data-sub]', el), off ? '내 나이에 맞는 요금은 창구에 물어보세요.' : edge ? '공식 안내만으로는 나이를 어떻게 세는지 알 수 없어요. 한 살 차이로 달라질 수 있어요.' : null);
    put($('[data-rng]', el), is === 'in' ? (raw === 'before' && passed() === false ? `${who}은 올해 생일 전까지 대상이에요 (${d.range})` : `${who}은 대상이에요 (${d.range})`)
      : is === 'before' ? `${born}년생은 올해 생일 전(만 ${after - 1}세)까지만 대상이에요 (${d.range})`
      : is === 'after' ? `${born}년생은 올해 생일이 지나야(만 ${after}세) 대상이에요 (${d.range})` : null);
    if (!('ask' in d)) for (const el of $$('[data-say]')) put(el, edge ? `${born}년생이에요. 청소년 요금을 받을 수 있는 나이인가요?` : off ? `${who}이에요. 제 나이에 맞는 요금을 알려 주시겠어요?` : null);
    const nos = $('[data-nos]'); if (nos) { put(nos, off ? '그럼 제 나이에 맞는 요금은 어떤 건가요?' : null); nos.classList.toggle('long', nos.textContent.length > 60); for (const el of $$('[data-nl],[data-nlaw]')) el.hidden = off || !('on' in el.dataset); }
    const line = $('[data-show-age]'); if (line) { line.hidden = born === null || (!('ask' in d) && (off || edge)); line.textContent = `${born}년생이에요`; }
  }
  const face = $('.phone-s'); if (face) face.classList.toggle('long', face.textContent.length > 46);
  nextYear(born); paint(); recount(); remain();
}
/** 11월부터는 다음 해, 그 전에는 올해 달라지는 것을 적는다. */
function nextYear(born) {
  const box = $('[data-next]'); if (!box) return;
  box.hidden = born === null; if (born === null) return;
  const y = now.getUTCMonth() >= 10 ? YEAR + 1 : YEAR, age = y - born, data = JSON.parse(box.dataset.next), li = [];
  if (age > 19) li.push('만 18세까지인 청소년 요금은 이제 받을 수 없어요.');
  else if (age === 19) li.push(`${y}년 생일에 만 19세가 돼요. 만 18세까지인 청소년 요금은 생일 전까지만 받아요.`);
  else if (age > 13) li.push(`만 18세까지인 청소년 요금은 ${born + 19}년 생일 전까지 받아요.`);
  else li.push(`만 13세부터인 청소년 요금은 ${born + 13}년 생일부터 받아요.`);
  if (age <= 19) li.push(`청소년증은 19세가 되기 바로 전날까지 써요. ${born}년생은 ${born + 19}년 생일 전날까지예요.`);
  for (const [name, lo, hi] of data.years) {
    if (age === hi + 1) li.push(`${name}: 태어난 해로 나이를 세서 ${y}년 1월 1일부터 대상이 아니에요.`);
    if (age === lo) li.push(`${name}: 태어난 해로 나이를 세서 ${y}년 1월 1일부터 대상이에요.`);
  }
  const wait = data.born.filter(([, t]) => t < y).map(([name]) => name);
  if (wait.length) li.push(`출생연도 표를 새로 확인해야 하는 곳: ${wait.join(', ')}`);
  $('summary', box).textContent = `${born}년생, ${y}년에 달라지는 것`;
  $('ul', box).replaceChildren(...li.map(t => Object.assign(document.createElement('li'), { textContent: t })));
}

// 받은 할인: [{ s: 장소, w: 아낀 원, d: 받은 날 }]. 모양이 틀린 값은 버린다.
const wonText = n => n.toLocaleString('ko-KR') + '원', TODAY = now.toISOString().slice(0, 10);
const okGot = x => x && typeof x.s === 'string' && x.s && x.s.length < 200 && Number.isInteger(x.w) && x.w > 0 && x.w <= 1e5 && /^\d{4}-\d\d-\d\d$/.test(x.d);
const readGot = () => { try { const v = JSON.parse(localStorage.getItem('got')); return Array.isArray(v) ? [...new Map(v.filter(okGot).map(x => [x.s, { s: x.s, w: x.w, d: x.d }])).values()] : []; } catch { return []; } };
let got = readGot();
/** 찍혀 있으면 지우고 없으면 찍는다. 다른 탭에서 찍은 것을 덮지 않게 저장된 값부터 다시 읽는다. 저장을 막은 브라우저에서는 이 화면에서만 남는다. */
function stamp(s, w) {
  let ok = true; try { localStorage.setItem('got', localStorage.getItem('got') ?? '[]'); got = readGot(); } catch { ok = false; }
  got = got.some(x => x.s === s) ? got.filter(x => x.s !== s) : [...got, { s, w, d: TODAY }];
  try { localStorage.setItem('got', JSON.stringify(got)); } catch { ok = false; }
  paint(); return ok;
}
const press = li => { $$('.hit').forEach(x => x.classList.remove('hit')); li.classList.add('hit'); }; // 방금 찍은 도장만 움직인다
const NOSAVE = '이 브라우저가 저장을 막아서 화면을 닫으면 도장이 사라져요.', say = text => { const m = $('[data-msg]'); if (m) m.textContent = text; };
const sum = l => l.reduce((n, x) => n + x.w, 0);
function paint() {
  const by = new Map(got.map(x => [x.s, x])), born = +saved || null, lines = $$('.items > li'), here = new Set(lines.map(li => li.dataset.s)), part = { got, gone: got.filter(x => !here.has(x.s)), left: [], ask: [], off: [] };
  for (const li of lines) {
    const x = by.get(li.dataset.s), is = born && 'range' in li.dataset ? check(li.dataset, born) : 'in', b = $('button', li);
    li.classList.toggle('got', Boolean(x)); b.setAttribute('aria-pressed', Boolean(x)); b.disabled = is === 'out' && !x; $('[data-d]', li).textContent = x ? `${+x.d.slice(5, 7)}.${+x.d.slice(8)}` : '';
    if (!x) part[is === 'in' ? 'left' : is === 'out' ? 'off' : 'ask'].push({ w: +li.dataset.w });
  }
  for (const k in part) { for (const el of $$(`[data-sum="${k}"]`)) el.textContent = wonText(sum(part[k])); for (const el of $$(`[data-n="${k}"]`)) el.textContent = `${part[k].length}곳`; const r = $(`[data-row="${k}"]`); if (r) r.hidden = !part[k].length; }
  const kid = $('[data-kidnote]'); if (kid) kid.hidden = !(born && YEAR - born <= 12 && part.off.length);
  const box = $('[data-bought]'); if (box) { const x = by.has(box.dataset.s); if (x) box.hidden = false; box.classList.toggle('got', x); $('button', box).setAttribute('aria-pressed', x); $('[data-label]', box).textContent = x ? '도장을 찍었어요' : '청소년 요금으로 샀어요'; $('[data-after]', box).hidden = !x; }
}
for (const b of $$('.items button')) b.addEventListener('click', () => { const li = b.closest('li'), { s, w } = li.dataset; press(li); say(stamp(s, +w) ? '' : NOSAVE); });
$('[data-bought] button')?.addEventListener('click', e => { const { s, w } = e.currentTarget.parentElement.dataset; stamp(s, +w); });
addEventListener('storage', e => { if (e.key === 'got' || e.key === null) { got = readGot(); paint(); remain(); } });
addEventListener('pageshow', e => { if (e.persisted) { got = readGot(); paint(); remain(); } });
async function send(text, path) {
  const url = location.origin + path;
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (err) { if (err?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); say('글과 주소를 복사했어요. 대화창에 붙여넣으세요.'); } catch { say(`복사하지 못했어요. 주소는 ${url} 이에요.`); }
}
// 영수증 그림과 결과 링크. 붙여넣은 글은 넣지 않는다. 장소, 금액, 확인한 날짜만 담는다.
const engine = $('[data-pic]') && import('/share.js').catch(() => null);
const bill = li => ({ name: $('b', li).textContent, from: +li.dataset.from, to: +li.dataset.to, off: +li.dataset.w });
async function picture(btn, { title, list, sub, text, file }) {
  if (btn.getAttribute('aria-busy') === 'true') return;
  if (!list.length) return say('그림에 담을 할인이 없어요.');
  const face = btn.innerHTML, rows = list.map(bill), total = rows.reduce((n, r) => n + r.off, 0), days = [...new Set(list.map(li => li.dataset.seen).filter(Boolean))].sort();
  btn.setAttribute('aria-busy', 'true'); btn.textContent = '만드는 중'; say('그림을 만들고 있어요.');
  try {
    const eng = await engine, foot = [days.length && `공식 안내 확인: ${days.length > 1 ? `${days[0]}부터 ${days.at(-1)}까지` : days[0]}`, location.host, '추천 자료 출처: GenRank.com'].filter(Boolean);
    const how = await eng.sendPng(await eng.receiptPng({ title, total, rows, sub, foot }), file, text(total));
    say(how === 'shared' ? '그림을 보냈어요.' : how === 'saved' ? '그림을 내려받았어요. 받은 파일을 골라 보내세요.' : '');
  } catch { say('그림을 만들지 못했어요. 다시 누르거나 링크로 보내 주세요.'); }
  btn.innerHTML = face; btn.removeAttribute('aria-busy');
}
if ($('[data-receipt]')) $('[data-pic]').addEventListener('click', e => {
  const btn = e.currentTarget, born = +saved || null, all = $$('.items > li'), mine = all.filter(li => li.classList.contains('got'));
  if (mine.length) picture(btn, { title: '내가 받은 할인', list: mine, sub: `${mine.length}곳에서 어른보다 덜 낸 돈`, file: '받은-할인-영수증.png', text: n => `청소년 할인 ${wonText(n)} 받았어요. ${location.origin}/receipt` });
  else { const list = all.filter(li => !born || !('range' in li.dataset) || check(li.dataset, born) === 'in'); picture(btn, { title: btn.dataset.name, list, sub: `${list.length}곳을 한 번씩 갔을 때 어른보다 덜 내는 돈`, file: '할인-영수증.png', text: n => `${btn.dataset.name} ${wonText(n)}. ${location.origin}/receipt` }); }
});
$('[data-share]')?.addEventListener('click', e => { const { name, total } = e.currentTarget.dataset, mine = sum(got); send(`${name} ${wonText(+total)}.${mine ? ` 저는 ${wonText(mine)} 받았어요.` : ''}`, '/receipt'); });

// AI 답 검사(/check). 붙여넣은 글은 이 변수에만 있다. 보내지 않고, 저장하지 않고, 주소에도 넣지 않는다. 화면에는 textContent로만 넣는다.
const MAX = 20000, tool = $('[data-check]'), fare = tool && import('/fare.js').catch(() => null);
const lines = tool ? $$('li', $('[data-lines]').content) : [], res = $('[data-res]');
let ck = null; // { told, li: 장소마다 한 줄, friend: 링크로 받은 결과인지 }
const make = (tag, text, cls) => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
const names = l => l.map(li => $('b', li).textContent).join(', ');
async function inspect(raw) {
  const hint = $('[data-hint]'), eng = await fare; hint.textContent = '';
  if (!raw.trim()) { res.hidden = true; ck = null; hint.textContent = 'AI가 준 답을 먼저 붙여넣어 주세요.'; $('[data-ans]').focus(); return; }
  if (!eng) { hint.textContent = '찾는 기능을 불러오지 못했어요. 인터넷을 확인하고 화면을 새로 열어 주세요.'; return; }
  const text = raw.slice(0, MAX).normalize('NFC'), hits = eng.findPlaces(text, lines.map(li => ({ s: li.dataset.s, n: li.dataset.n.split('|') }))), by = new Map();
  for (const h of hits) if (!by.has(h.s)) by.set(h.s, lines.find(li => li.dataset.s === h.s).cloneNode(true));
  ck = { long: raw.length > MAX, told: eng.tellsFare(text), li: [...by.values()] };
  frame();
  const box = $('[data-pen]'), write = pencil(); box.replaceChildren(); let at = 0; const seen = new Set();
  for (const [i, h] of hits.entries()) {
    // 장소 이름만 있는 줄은 이름은 왼쪽, 금액은 오른쪽에 맞춘다. 문장 속 이름은 글의 흐름대로 둔다.
    const start = text.lastIndexOf('\n', h.from - 1) + 1, end = text.indexOf('\n', h.to), stop = end < 0 ? text.length : end, pre = text.slice(start, h.from), post = text.slice(h.to, stop);
    const alone = start >= at && !(hits[i + 1]?.from < stop) && /^[\s*#>•·-]*(?:\d{1,2}[.)])?[\s*]*$/.test(pre) && /^[\s*:.,]*(?:\([^()\n]{1,20}\))?[\s*:.,]*$/.test(post);
    const p = make('span', '', alone ? 'pn row' : 'pn'), part = s => { const l = make('span'); write(l, s); if (l.textContent.trim()) p.append(l); return l; };
    p.dataset.of = h.s; write(box, text.slice(at, alone ? start : h.from));
    if (alone && part(pre).parentNode) p.classList.add('num');
    const m = make('mark'); write(m, text.slice(h.from, h.to)); p.append(m);
    if (alone) { part(post); write(null, '\n'); }
    if (!seen.has(h.s)) { seen.add(h.s); p.append(' ', make('b')); }
    box.append(p); at = alone ? Math.min(stop + 1, text.length) : h.to;
  }
  write(box, text.slice(at));
  reveal();
  fold(box);
  $('[data-head]').focus({ preventScroll: true }); res.scrollIntoView({ block: 'start' });
}
/** 긴 글은 접는다. 조금만 넘치면 그대로 두고, 접을 때는 줄 가운데가 잘리지 않게 줄 사이에서 자른다. */
function fold(box) {
  box.style.maxHeight = ''; box.classList.add('fold'); const more = $('[data-unfold]'); more.hidden = box.scrollHeight < box.clientHeight * 1.4; box.classList.toggle('fold', !more.hidden); if (more.hidden) return;
  const all = document.createRange(), { top, bottom } = box.getBoundingClientRect(); all.selectNodeContents(box);
  const cut = Math.min(...[...all.getClientRects()].filter(r => r.top < bottom && r.bottom > bottom).map(r => r.top)); if (cut < bottom && cut > top) box.style.maxHeight = `${Math.floor(cut - top) - 2}px`;
}
/** 찾은 곳을 영수증에 옮기고 결과를 보여 준다. */
function reveal() {
  $('[data-cuts]').replaceChildren(...ck.li.filter(li => li.dataset.k === 'cut')); $('[data-rest]').replaceChildren(...ck.li.filter(li => li.dataset.k !== 'cut'));
  res.hidden = false; const eg = $('[data-eg]'); if (eg) eg.hidden = true; say(''); applyAge(saved);
}
/** 친구에게 받은 결과일 때와 내 결과일 때 보이는 것을 나눈다. */
function frame() {
  const f = Boolean(ck?.friend); document.body.classList.toggle('friend', f); $('[data-friend]').hidden = $('[data-mine]').hidden = !f; $('[data-form]').hidden = $('[data-out]').hidden = f;
  $('[data-penh]').textContent = f ? 'AI가 추천한 곳' : '빨간펜으로 표시한 답'; $('[data-reset]').textContent = f ? '내 AI 답도 검사하기' : '다른 답 넣기';
}
function reset() {
  ck = null; $('[data-ans]').value = ''; res.hidden = true; $('[data-pen]').replaceChildren(); frame(); const eg = $('[data-eg]'); if (eg) eg.hidden = false;
  if (location.hash) history.pushState(null, '', location.pathname); scrollTo(0, 0); $('[data-ans]').focus();
}
/** 주소 끝을 읽는다. #r=…은 친구가 보낸 결과, #try는 예시. 모르는 링크면 보통 화면이다. */
async function link() {
  const hash = location.hash, eg = $('[data-try]');
  if (hash === '#try') { history.replaceState(null, '', location.pathname); if (eg) eg.click(); return; }
  const eng = hash.startsWith('#r=') && await engine, was = eng && eng.unpack(hash, lines.map(li => li.dataset.s));
  if (location.hash !== hash) return;
  if (!was) { if (ck?.friend) { ck = null; res.hidden = true; frame(); if ($('[data-eg]')) $('[data-eg]').hidden = false; } return; }
  ck = { friend: true, told: was.told, li: was.slugs.map(s => lines.find(li => li.dataset.s === s).cloneNode(true)) };
  const box = $('[data-pen]'); box.classList.remove('fold'); box.style.maxHeight = ''; $('[data-unfold]').hidden = true;
  box.replaceChildren(...ck.li.map(li => { const p = make('span', '', 'pn row'); p.dataset.of = li.dataset.s; p.append(make('mark', $('b', li).textContent), ' ', make('b')); return p; }));
  frame(); reveal(); scrollTo(0, 0); $('[data-head]').focus({ preventScroll: true });
}
/** 붙여넣은 글을 글자로만 옮긴다. 마크다운의 굵은 글씨와 제목은 굵게 바꾸고 기호는 뺀다. */
function pencil() {
  let bold = false, head = true; // head: 줄의 맨 앞. '2 ** 3'처럼 양쪽이 빈 ** 와 줄 가운데의 #은 글자다
  return (el, text) => { for (const t of text.split(/((?<!\s)\*\*|\*\*(?!\s)|\n|^#{1,6} +)/m)) { if (!t) continue; if (t === '**') bold = !bold; else if (head && /^#+ +$/.test(t)) bold = true; else { if (t === '\n') bold = false; el?.append(bold ? make('strong', t) : t); } head = t === '\n'; } };
}
/** 태어난 해에 따라 이 줄이 어느 묶음인지. off 대상 아님, ask 생일이나 나이 세는 법을 확인할 곳 */
function group(li, born) {
  const d = li.dataset, is = !born ? 'in' : 'range' in d ? check(d, born) : 'kid' in d && isKid(d, born) ? 'edge' : 'in';
  return is === 'in' ? d.k : is === 'out' ? 'off' : 'ask';
}
function recount() {
  if (!ck) return;
  const born = +saved || null, n = ck.li.length, of = new Map(ck.li.map(li => [li.dataset.s, group(li, born)])), cuts = ck.li.filter(li => li.dataset.k === 'cut'), is = (l, k) => l.filter(li => of.get(li.dataset.s) === k), won = l => l.reduce((m, li) => m + +li.dataset.w, 0), on = is(cuts, 'cut'), total = won(on);
  for (const p of $$('[data-pen] .pn')) {
    const k = p.dataset.is = of.get(p.dataset.of), b = $('b', p), li = ck.li.find(x => x.dataset.s === p.dataset.of); if (!b) continue;
    if (k === 'cut') b.textContent = `-${wonText(+li.dataset.w)}`; else { const svg = $(`[data-key="${k}"] svg`); b.replaceChildren(...(svg ? [svg.cloneNode(true)] : []), $('[data-short]', li).textContent); }
  }
  for (const li of $$('[data-key]')) { const m = is(ck.li, li.dataset.key).length; li.hidden = !m; $('b', li).textContent = `${m}곳`; }
  $('[data-head]').textContent = !n ? '아는 장소를 찾지 못했어요' : on.length ? `${on.length < n ? `${n}곳 중 ${on.length}곳은` : n > 1 ? `${n}곳 모두` : '찾은 1곳은'} ${born ? `${born}년생` : '청소년'}이 덜 내요` : cuts.length ? `${n}곳 중 ${born}년생이 ${is(cuts, 'ask').length ? '확실히 ' : ''}덜 내는 곳은 없어요` : `${n}곳을 찾았지만 할인을 확인한 곳은 없어요`;
  const note = [ck.friend && '링크에는 장소만 있고, 친구가 붙여넣은 글은 없어요.', ck.long && `글이 길어서 앞에서부터 ${MAX.toLocaleString('ko-KR')}자까지만 읽었어요.`, !n && `요금을 살펴본 ${lines.length}곳의 이름만 알아봐요. 할인이 없다는 뜻은 아니니 창구에 물어보세요.`, n && ck.told && `이 답에는 청소년 요금을 적은 줄이 있어요.${on.length ? ' 아래 금액과 맞는지 견줘 보세요.' : ''}`].filter(Boolean).join(' ');
  $('[data-note]').textContent = note; $('[data-note]').hidden = !note; $('[data-found]').hidden = !n;
  $('[data-name]').textContent = !cuts.length ? '확인한 할인이 없어요' : ck.told ? '이 답에 나온 곳의 할인' : '이 답이 안 알려 준 할인'; $('[data-total]').textContent = wonText(total); $('[data-total]').hidden = $('[data-sub]').hidden = !cuts.length; $('[data-who]').hidden = !ck.li.some(li => 'range' in li.dataset || 'kid' in li.dataset);
  $('[data-sub]').textContent = on.length > 1 ? `${on.length}곳을 한 번씩 갔을 때 어른보다 덜 내는 돈이에요.` : on.length ? '한 번 갔을 때 어른보다 덜 내는 돈이에요.' : born && YEAR - born <= 12 && cuts.length ? '어린이 요금은 여기 없어요. 창구에 물어보세요.' : '이 답에서는 더할 할인이 없어요.';
  for (const k of ['ask', 'off']) { const l = is(cuts, k), dl = $(`[data-extra="${k}"]`); dl.hidden = !l.length; $('[data-cn]', dl).textContent = `${l.length}곳`; $('dd', dl).textContent = wonText(won(l)); }
  $('[data-others-box]').hidden = n === cuts.length;
  const ask = on.length ? on : is(ck.li, 'ask'); $('[data-re]').hidden = !ask.length || ck.friend; $('[data-pic]').hidden = !total;
  $('[data-again]').textContent = `${names(ask.slice(0, 8))}에 청소년이 가면 어른보다 얼마나 덜 내나요? 학생증은 없고 청소년증이 있어요. 공식 누리집 주소도 같이 알려 주세요.`;
}
if (tool) {
  // 결과 화면의 글꼴 조각을 미리 받는다. 붙여넣은 글과 찾은 이름은 기기 글꼴로 보여서, 글에 따라 새로 내려받는 것이 없다.
  const FIXED = '0123456789,-원곳중은모두찾은청소년생이확실히덜내는없어요지만할인을아는장소를못했어요찾지답안알려준에나온의한번씩갔을때어른보다돈이에요서더할어린요금여기창구물어보세요글길앞부터자까만읽었살펴본름알아봐뜻아니적줄있래액과맞견줘복사대화붙여넣으위게눌러주세요막인터넷끊겼지금내용그쓸수여는중느려확다시화면계속른이직닫기고열연결되링크친구추천그림만들보냈받파일골라';
  for (const f of ['400 1rem "Black Han Sans"', '400 1rem "IBM Plex Sans KR"', '600 1rem "IBM Plex Sans KR"', '700 1rem "IBM Plex Sans KR"']) document.fonts?.load(f, FIXED).catch(() => {});
  const box = $('[data-ans]'), clip = $('[data-clip]'), put1 = text => { box.value = text; inspect(text); };
  $('[data-run]').addEventListener('click', () => inspect(box.value));
  box.addEventListener('paste', () => setTimeout(() => inspect(box.value)));
  $('[data-try]')?.addEventListener('click', e => put1(e.currentTarget.dataset.try));
  if (navigator.clipboard?.readText) { clip.hidden = false; clip.addEventListener('click', async () => { try { put1(await navigator.clipboard.readText()); } catch { $('[data-hint]').textContent = '브라우저가 막았어요. 칸을 길게 눌러 붙여넣어 주세요.'; box.focus(); } }); }
  $('[data-unfold]').addEventListener('click', e => { $('[data-pen]').classList.remove('fold'); $('[data-pen]').style.maxHeight = ''; e.currentTarget.hidden = true; });
  $('[data-copy]').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('[data-again]').textContent); say('복사했어요. AI 대화창에 붙여넣으세요.'); } catch { say('복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.'); } });
  // 링크는 받은 사람이 보는 숫자와 같게, 내 태어난 해를 넣지 않고 센다. 그림은 지금 보이는 할인만 담는다.
  const tale = (n, m, sum, who = '청소년') => m ? `AI가 추천한 ${n}곳 중 ${m}곳은 ${who}이 덜 내요. ${ck.told ? '청소년 할인' : '안 알려 준 할인'} ${wonText(sum)}` : `AI가 추천한 ${n}곳을 청소년 요금 규정과 맞춰 봤어요.`;
  $('[data-send]').addEventListener('click', async () => {
    const eng = await engine, isCut = li => li.dataset.k === 'cut', list = [...ck.li.filter(isCut), ...ck.li.filter(li => !isCut(li))].slice(0, 40), cuts = list.filter(isCut); // 링크에는 할인되는 곳부터 40곳까지 담긴다
    if (!eng) return say('링크를 만들지 못했어요. 인터넷을 확인하고 화면을 새로 열어 주세요.');
    send(tale(list.length, cuts.length, cuts.reduce((n, li) => n + +li.dataset.w, 0)), '/check' + eng.pack(list.map(li => li.dataset.s), ck.told));
  });
  $('[data-pic]').addEventListener('click', e => {
    const born = +saved || null, list = ck.li.filter(li => group(li, born) === 'cut');
    picture(e.currentTarget, { title: $('[data-name]').textContent, list, sub: (born ? `${born}년생 기준, ` : '') + $('[data-sub]').textContent.replace(/이에요\.$/, ''), file: 'AI-답-할인-영수증.png', text: n => `${tale(ck.li.length, list.length, n, born ? `${born}년생` : undefined)} ${location.origin}/check` });
  });
  for (const b of $$('[data-reset],[data-mine]')) b.addEventListener('click', reset);
}

// 느리거나 끊겼을 때: 사이트 안 링크를 눌렀는데 안 열리면 기다리는 중이라고 알린다.
const net = $('[data-net]'); let waits = [], slow = '', quiet = false; // quiet: 끊김 알림을 사용자가 닫았다
const tell = () => { if (!net) return; const text = slow || (navigator.onLine === false && !quiet ? '인터넷이 끊겼어요. 지금 화면은 계속 쓸 수 있고, 다른 화면은 다시 연결되면 열려요.' : ''); $('p', net).textContent = text; net.classList.toggle('on', Boolean(text)); };
const calm = () => { waits.forEach(clearTimeout); waits = []; slow = ''; tell(); };
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
  if (a.origin !== location.origin || (a.hash && a.pathname === location.pathname && a.search === location.search)) return;
  calm(); waits = [[800, '여는 중이에요.'], [8000, '느려요. 인터넷을 확인하거나 다시 눌러 주세요.'], [25000, '아직 안 열려요. 다시 눌러 주세요.']].map(([ms, text]) => setTimeout(() => { slow = text; tell(); }, ms));
});
addEventListener('pagehide', calm); addEventListener('pageshow', calm); for (const type of ['offline', 'online']) addEventListener(type, () => { quiet = false; tell(); }); tell();
if (net) $('button', net).addEventListener('click', () => { quiet = navigator.onLine === false; calm(); });
for (const a of $$('[data-reload]')) a.addEventListener('click', e => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); location.reload(); });
addEventListener('touchstart', () => {}, { passive: true }); // 아이폰에서도 누름 표시(:active)가 나오게 한다

// ── 첫 화면의 매표소 장면 ────────────────────────────────
const keep = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} } };
const sign = $('[data-spot]'), stand = $('.stand'), MARKS = $('[data-marks]')?.content;
/** 장면에 다른 장소를 끼운다. x는 view.js의 scene()이 만든 값이고, 글자로만 넣는다. */
function stage(x) {
  const fb = $('.fb'), text = (el, t) => { first.delete(el); el.textContent = t || ''; }, f = (k, t) => { const el = $(`[data-f="${k}"]`, fb); text(el, t); return el; }, link = (el, u) => { el.hidden = !/^https?:\/\//.test(u || ''); if (!el.hidden) el.href = u; };
  for (const k of ['kid', 'school', 'by', 'lo', 'hi', 'range', 'edge', 'ask']) delete fb.dataset[k];
  Object.assign(fb.dataset, x.by, { m: x.m }); fb.classList.remove('off', 'edge');
  const m = $('[data-mark]', fb), svg = $(`.mk-${x.m}`, MARKS); first.delete(m); m.replaceChildren(...(svg ? [svg.cloneNode(true)] : []));
  text($('[data-nm]'), x.n); text($('[data-big]', fb), x.big); text($('[data-sub]', fb), x.why); text($('[data-rng]', fb), x.r);
  for (const k of ['y', 'a']) f(k, x[k] || '창구에서 확인').classList.toggle('no', !x[k]);
  for (const k of ['d', 't', 'ab', 'q', 'g', 'gt']) f(k, x[k]); f('src', x.src.join(' · ')); $('[data-qbox]').hidden = !x.q;
  link($('[data-f="u"]'), x.u); link($('[data-f="gu"]'), x.gu); const p = $('[data-f="p"]'); p.hidden = !x.s; p.href = '/p/' + encodeURIComponent(x.s);
  // 창구 화면도 같은 곳으로
  $$('[data-say]').forEach(el => text(el, x.say)); const spans = l => l.flatMap(t => [make('span', t), ' ']), age = $('[data-show-age]'); age.hidden = true; age.textContent = '';
  const sp = $('[data-sp]'); sp.textContent = x.n; sp.hidden = !x.n; const lead = Boolean(x.q) && x.no === x.q, nos = $('[data-nos]'), law = $('[data-nlaw]'); $('[data-sq]').hidden = !x.q; $('[data-nq]').hidden = !x.q || lead; const on = (el, v) => { if (el) { el.toggleAttribute('data-on', v); el.hidden = !v; } }; on($('[data-nl]'), lead); on(law, x.no.startsWith('청소년증은')); text(nos, x.no); nos.classList.toggle('long', x.no.length > 60); $('[data-sab]').textContent = $('[data-nab]').textContent = x.ab; $('[data-sqt]').textContent = $('[data-nq] q').textContent = x.q; $('[data-sqt]').classList.toggle('long', x.q.length > 110);
  $('[data-ssrc]').replaceChildren(...spans(x.src)); $('[data-nsrc]').replaceChildren(...spans(x.src.slice(1))); link($('[data-nu]'), x.u);
  applyAge(saved);
}
if (sign) {
  const box = $('input', sign), pop = $('[data-spots]'), ul = $('ul', pop), note = $('[data-spotmsg]'), data = JSON.parse(sign.dataset.spot), START = JSON.parse($('.fb').dataset.now);
  const flat = s => s.normalize('NFC').toLowerCase().replace(/[\s()·・,.-]+/g, ''), keys = l => l.map(flat).filter(Boolean);
  const all = [...data.p.map(([n, s, al, k, w]) => ({ n, s: s || n, k: keys([n, ...al.split('|')]), v: data.k[k], w })), ...data.r.map(([n, s]) => ({ n, s: s || n, k: keys([n]), v: ['q', '규정 확인 전'] }))];
  let now = START, hits = [], on = -1, turn = 0; const pages = new Map();
  /** 장소 화면(/p/)에 실린 값을 읽는다. null이면 없어진 장소다. */
  const load = s => { if (!pages.has(s)) { const p = (async () => { const res = await Promise.race([fetch('/p/' + encodeURIComponent(s)), new Promise((_, no) => setTimeout(no, 9000))]); if (res.status === 404) return null; if (!res.ok) throw 0; return JSON.parse($('[data-scene]', new DOMParser().parseFromString(await res.text(), 'text/html')).dataset.scene); })(); pages.set(s, p); p.catch(() => pages.delete(s)); } return pages.get(s); };
  // '롯데워'처럼 아직 쓰는 중인 끝 글자의 받침 때문에 결과가 사라지지 않게, 못 찾으면 끝 받침을 빼고 다시 찾는다.
  const look = q => { const at = x => Math.min(...x.k.map(k => k.startsWith(q) ? 0 : k.includes(q) ? 1 : 9)); return all.map((x, i) => [at(x), i, x]).filter(([a]) => a < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]); };
  const find = raw => { const q = flat(raw).replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, ''); if (!q) return all.slice(0, 8); const c = q.charCodeAt(q.length - 1) - 0xAC00, l = look(q); return l.length || c < 0 || c > 11171 || !(c % 28) ? l : look(q.slice(0, -1) + String.fromCharCode(0xAC00 + c - c % 28)); };
  const mark = i => { on = i; [...ul.children].forEach((li, j) => { li.classList.toggle('on', j === i); li.setAttribute('aria-selected', j === i); if (j === i) li.scrollIntoView({ block: 'nearest' }); }); i < 0 ? box.removeAttribute('aria-activedescendant') : box.setAttribute('aria-activedescendant', `spot-${i}`); };
  /** 화면 키보드가 결과를 가리지 않게, 간판을 맨 위로 올리고 남은 높이만큼만 펼친다. */
  const room = () => { const v = window.visualViewport, h = (v ? v.height + v.offsetTop : innerHeight) - box.getBoundingClientRect().bottom - 10; pop.style.maxHeight = `${Math.max(150, Math.min(h, 420))}px`; };
  const shut = () => { pop.hidden = true; box.setAttribute('aria-expanded', 'false'); mark(-1); };
  const open = () => {
    const typed = box.value.trim() === now.n ? '' : box.value; hits = find(typed).slice(0, 30);
    ul.replaceChildren(...(hits.length ? hits : [null]).map((x, i) => { const li = make('li', '', x ? '' : 'no'); li.id = `spot-${i}`; li.setAttribute('role', 'option'); if (!x) { li.append(make('span', '모르는 이름이에요. 그래도 창구에 물어볼 말은 띄울 수 있어요.')); return li; } const r = make('span', '', x.w ? 'dn' : ''), svg = !x.w && $(`.mk-${x.v[0]}`, MARKS); if (svg) r.append(svg.cloneNode(true)); r.append(x.w ? `-${wonText(x.w)}` : x.v[1]); li.append(make('b', x.n), r); return li; }));
    pop.hidden = false; box.setAttribute('aria-expanded', 'true'); ul.scrollTop = 0; mark(typed ? 0 : -1); room();
  };
  const swap = x => { now = x; document.body.classList.toggle('own', !x.s); stage(x); stand.classList.remove('swap'); void stand.offsetWidth; stand.classList.add('swap'); };
  async function pick(x) {
    const mine = ++turn, n = box.value.trim().slice(0, 40); stand.classList.remove('busy'); shut(); note.textContent = ''; box.blur();
    if (!x) { box.value = n; return swap({ ...START, s: '', n, m: 'q', big: '모르는 곳이에요. 물어보세요', why: '우리가 살펴본 곳이 아니에요. 된다고도, 안 된다고도 말할 수 없어요.', say: '학생증은 없고 청소년증이 있어요. 청소년증으로 청소년 요금을 받을 수 있을까요?', no: data.no, y: '', a: '', d: '', t: '', r: '', q: '', ab: '', src: [], u: '', by: {}, g: '', gu: '', gt: '' }); }
    box.value = x.n; stand.classList.add('busy');
    try { const got = await load(x.s); if (mine !== turn) return; if (!got) throw 0; swap(got); keep.set('spot', { at: TODAY, x: got }); }
    catch { if (mine === turn) { box.value = now.n; note.textContent = `${x.n} 안내를 불러오지 못했어요. 인터넷을 확인하고 다시 골라 주세요.`; } }
    if (mine === turn) stand.classList.remove('busy');
  }
  box.addEventListener('focus', () => { box.select(); if (innerWidth < 740) sign.scrollIntoView({ block: 'start' }); open(); });
  box.addEventListener('click', () => { if (!pop.hidden) return; if (box.value === now.n) box.select(); open(); }); box.addEventListener('input', open);
  sign.addEventListener('focusout', e => { if (!sign.contains(e.relatedTarget)) { shut(); if (!stand.classList.contains('busy')) box.value = now.n; } });
  pop.addEventListener('mousedown', e => e.preventDefault()); ul.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(hits[[...ul.children].indexOf(li)]); });
  sign.addEventListener('submit', e => e.preventDefault());
  box.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    const n = ul.children.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (pop.hidden) open(); mark(e.key === 'ArrowDown' ? (on + 1) % n : (on <= 0 ? n : on) - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!pop.hidden && on >= 0) pick(hits[on]); else { shut(); box.blur(); } }
    else if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); box.value = now.n; shut(); }
  });
  window.visualViewport?.addEventListener('resize', () => { if (!pop.hidden) room(); });
  // 지난번에 고른 곳을 먼저 보여 주고, 요금은 새로 읽어 바꾼다.
  const was = keep.get('spot'), x = was?.x, ok = x && ['s', 'n', 'm', 'big', 'say', 'no', 'q'].every(k => typeof x[k] === 'string') && x.s && Array.isArray(x.src) && x.by && typeof x.by === 'object' && /^\d{4}-\d\d-\d\d$/.test(was.at) && was.at.slice(0, 4) === TODAY.slice(0, 4);
  if (ok) {
    if (x.s !== START.s) { now = x; box.value = x.n; queueMicrotask(() => stage(x)); }
    const mine = turn; load(x.s).then(got => { if (mine !== turn) return; const next = got || START; if (!got) keep.set('spot', null); else keep.set('spot', { at: TODAY, x: got }); if (JSON.stringify(next) !== JSON.stringify(now)) { now = next; stage(next); if (document.activeElement !== box) box.value = next.n; } }, () => { if (mine === turn) note.textContent = `새로 읽지 못해 ${+was.at.slice(5, 7)}월 ${+was.at.slice(8)}일에 본 안내를 보여 드려요.`; });
  } else if (was) keep.set('spot', null);
}

// ── 남은 기간 ────────────────────────────────────────────
const stub = $('[data-left]'), bm = $('[data-bm]'), bd = $('[data-bd]'), cutList = stub ? JSON.parse(stub.dataset.cuts) : [];
const date = s => `${+s.slice(0, 4)}년 ${+s.slice(5, 7)}월 ${+s.slice(8, 10)}일`, span = e => e.years || e.months ? [e.years && `${e.years}년`, e.months && `${e.months}개월`].filter(Boolean).join(' ') : `${e.days}일`;
const EXAMPLE = stub ? ['lh', 'ln', 'ls'].map(k => $(`[data-${k}]`).textContent) : []; // 고르기 전에 보이는 예시
let endDay = null;
function remain() {
  if (!stub) return;
  const y = +saved || 0, m = +bm.value, d = +bd.value || undefined, e = y && m ? ends(y, m, d) : null, top = $('[data-left-top]'), set = (h, n, s) => { $('[data-lh]').textContent = h; $('[data-ln]').textContent = n; $('[data-ls]').textContent = s; };
  const last = y && m ? new Date(Date.UTC(y, m, 0)).getUTCDate() : 31; for (const o of bd.options) o.hidden = o.disabled = +o.value > last; if (d > last) { bd.value = ''; return remain(); }
  const soon = e?.about && e.end.slice(0, 7) === TODAY.slice(0, 7), teen = e && ends(y - 6, m, d), young = teen && !teen.over, live = e && !e.over && !young && !soon; endDay = live ? e.end : null; // teen: 만 13세 생일
  stub.classList.toggle('on', Boolean(live)); $('[data-ics]').hidden = !live; $('[data-lm]').textContent = ''; top.hidden = !live;
  if (!e && !y) set(...EXAMPLE);
  else if (!e) set('남은 기간', '달도 골라 주세요', '고른 날짜는 이 기기에만 저장돼요.');
  else if (soon) set('만 18세까지인 곳 기준', '이번 달에 끝나요', `${m}월 생일부터 어른 요금이에요. 날도 고르면 며칠 남았는지 세요.`);
  else if (e.over) set('만 18세까지인 곳 기준', '이제 어른 요금이에요', `${date(e.end)}에 청소년 요금이 끝났어요.${e.about ? ' 날을 안 골라서 1일로 셌어요.' : ''}`);
  else if (young) set('만 13세부터인 곳 기준', `${span(teen)} 뒤에 시작돼요`, `${date(teen.end)}부터 청소년 요금이에요.${teen.about ? ' 날을 안 골라서 1일로 셌어요.' : ''} 지금은 어린이 요금을 물어보세요.`);
  else {
    set('내 청소년 요금', `${span(e)} 남았어요`, `${date(new Date(Date.parse(e.end) - 864e5).toISOString())}까지예요. 만 18세까지인 곳 기준이에요.${e.about ? ' 날을 안 골라서 생일을 1일로 셌어요.' : ''}`);
    top.replaceChildren('청소년 요금 ', make('b', `${span(e)} 남았어요`), make('span', '만 18세까지인 곳 기준'));
  }
  const open = y ? cutList.filter(c => check(c, y) === 'in' && !got.some(g => g.s === c.s)) : [], go = $('[data-lg]'); go.hidden = !open.length; go.textContent = `${live ? '그동안' : '지금'} 덜 낼 수 있는 곳 ${open.length}곳, 모두 ${wonText(sum(open))}`;
}
if (stub) {
  if (md) { bm.value = md.m; if (md.d) bd.value = md.d; }
  for (const s of [bm, bd]) s.addEventListener('change', () => { remain(); keep.set('birth', bm.value ? { m: +bm.value, ...(bd.value ? { d: +bd.value } : {}) } : null); md = bm.value ? { m: +bm.value, d: +bd.value || 0 } : null; applyAge(saved); });
  $('[data-ics]').addEventListener('click', () => { if (!endDay) return; const a = make('a'), url = URL.createObjectURL(new Blob([ics({ end: endDay, url: location.origin + '/' })], { type: 'text/calendar;charset=utf-8' })); a.href = url; a.download = '청소년-요금-마지막-날.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); $('[data-lm]').textContent = `달력 파일을 만들었어요. 파일을 열면 ${Date.parse(endDay) - Date.now() > 30 * 864e5 ? '마지막 날과 그 30일 전이' : '마지막 날이'} 달력에 들어가요.`; });
}

const ages = $$('[data-age]');
// 해가 바뀌어 고를 수 없게 된 값은 버린다.
let saved = store.get(); if (saved && !(/^\d{4}$/.test(saved) && +saved >= YEAR - 20 && +saved <= YEAR - 8)) { saved = ''; store.set(''); }
for (const s of ages) { s.value = saved; s.addEventListener('change', () => { saved = s.value; store.set(saved); ages.forEach(o => { o.value = s.value; }); applyAge(saved); }); }
if (ages.length || $('[data-range],[data-kid]')) applyAge(saved); else paint();
if (tool) { addEventListener('hashchange', link); link(); }

// 목록 거르기: 규정을 본 곳은 표에서, 안 본 곳은 접힌 목록에서 찾는다.
const form = $('[data-find]');
if (form) {
  const flat = s => s.normalize('NFC').toLowerCase().replace(/[\s()·・,.-]+/g, '');
  const q = $('[data-q]'), tag = $('[data-tagsel]'), more = $('[data-others]');
  const rows = $$('#list > li').map(li => ({ li, tag: li.dataset.tag, key: (li.dataset.name + '|' + li.dataset.tag).split('|').map(flat).join('|') })), others = more ? $$('li', more).map(li => ({ li, key: flat($('a', li).textContent) })) : [];
  const list = $('#list'), all = $('[data-more]'); let open = false; // 폰에서는 12곳만 먼저 보인다. 찾거나 종류를 고르면 전체에서 찾는다
  const run = () => {
    const key = flat(q.value); let n = 0, m = 0;
    for (const o of rows) { const ok = (!key || o.key.includes(key)) && (!tag.value || o.tag === tag.value); o.li.hidden = !ok; n += ok; }
    for (const o of others) { const ok = !tag.value && (!key || o.key.includes(key)); o.li.hidden = !ok; m += ok; }
    if (more) { more.hidden = !m; more.open = Boolean(key) && m > 0; $('[data-ocount]').textContent = `${m}곳`; }
    $('[data-count]').textContent = !n && m ? `규정 확인 전 ${m}곳` : `${n}곳`; $('[data-none]').hidden = $('[data-clear]').hidden = n + m > 0; $('[data-title]').textContent = key ? '검색 결과' : tag.value || '아낄 수 있는 곳부터'; $('[data-order]').hidden = Boolean(key); $('.board').hidden = !n; $('.wk').hidden = !n; const again = $('.again'); if (again) again.hidden = Boolean(key || tag.value); 
    list.classList.toggle('few', !open && !key && !tag.value); if (all) all.hidden = !list.classList.contains('few');
  };
  // 폰에서는 화면 키보드가 결과를 가리지 않게 검색 칸을 맨 위로 올린다.
  q.addEventListener('input', () => { run(); if (innerWidth < 1000 && q.value) form.scrollIntoView({ block: 'start' }); }); tag.addEventListener('change', run); run();
  all?.addEventListener('click', () => { open = true; run(); $('a', list.children[12])?.focus(); });
  $('[data-clear]').addEventListener('click', () => { q.value = tag.value = ''; run(); q.focus({ preventScroll: true }); form.scrollIntoView({ block: 'start' }); });
  form.addEventListener('submit', e => { e.preventDefault(); q.blur(); $('#main').scrollIntoView(); });
}

// ── 창구 화면: 주소 끝의 #show로 여닫아서 휴대폰의 뒤로 가기로도 닫힌다 ──
document.documentElement.classList.add('js'); // 이때부터 :target 대신 showModal이 연다
const dlg = $('#show');
if (dlg) {
  let lock = null, mine = false, from = $('a[href="#show"]'), feel = null, alive = false, talk = null, wait = 0;
  const box = $('[data-bought]'), tip = $('[data-tip]'), calmly = matchMedia('(prefers-reduced-motion:reduce)');
  const awake = async () => { try { if (dlg.open && document.visibilityState === 'visible' && (!lock || lock.released)) { const l = await navigator.wakeLock?.request('screen'); if (dlg.open) lock = l; else l?.release(); } } catch {} };
  const NOFEEL = matchMedia('(pointer:fine)').matches ? '휴대폰에서는 눕히면 저절로 돌아가요. 여기서는 ‘글자 뒤집기’를 눌러 보세요.' : '‘글자 뒤집기’를 누르면 글자가 직원 쪽으로 돌아가요.';
  const flip = (on, self) => { dlg.classList.toggle('flip', on); $('[data-flip]').setAttribute('aria-pressed', on); tip.textContent = !on ? '' : self ? '직원 쪽으로 돌렸어요. 거두면 돌아와요.' : '직원 쪽으로 돌렸어요.'; };

  // 폰을 내밀었는지. 센서는 이 화면이 열려 있을 때만 읽고, 값은 어디에도 남기지 않는다.
  const Tilt = window.DeviceOrientationEvent;
  /** 아이폰은 누른 그 순간에만 허락을 물을 수 있다. 거절하면 글자 뒤집기 단추로 똑같이 쓴다. */
  const allow = () => { try { return Promise.resolve(Tilt?.requestPermission?.()).catch(() => {}); } catch { return Promise.resolve(); } };
  const listen = () => {
    if (feel || !Tilt) return; const see = watcher(s => { flip(s === 'staff', true); navigator.vibrate?.(30); });
    feel = e => {
      if (e.beta === null) return;
      if (!alive) { alive = true; clearTimeout(wait); if (tip.textContent === NOFEEL) tip.textContent = ''; if (!dlg.classList.contains('flip') && !keep.get('laid')) { tip.textContent = '폰을 창구 쪽으로 눕혀 보세요'; keep.set('laid', 1); } }
      see(e.beta, e.gamma ?? 0, e.timeStamp, screen.orientation?.angle ?? window.orientation ?? 0);
    };
    addEventListener('deviceorientation', feel);
  };
  const deaf = () => { if (feel) removeEventListener('deviceorientation', feel); feel = null; alive = false; };

  // 대신 말해 주기. 태어난 해는 소리 내어 읽지 않는다.
  const voice = window.speechSynthesis, speak = $('[data-speak]'), korean = () => voice?.getVoices().find(v => /^ko/i.test(v.lang));
  const hush = () => { if (!talk) return; talk = null; voice.cancel(); speak.setAttribute('aria-pressed', false); $('span', speak).textContent = '대신 말해 주기'; };
  const ready = () => { speak.hidden = !korean(); const t = $('[data-talk]'); if (t) t.hidden = speak.hidden; };
  if (voice) { ready(); voice.addEventListener?.('voiceschanged', ready); }
  speak.addEventListener('click', () => {
    if (talk) return hush();
    const u = talk = new SpeechSynthesisUtterance((dlg.classList.contains('no') ? `${$('[data-nl]').hidden ? '' : '공식 안내에 이렇게 적혀 있어요. '}${$('[data-nos]').textContent}` : $('[data-say]', dlg).textContent).replace(/\d{4}년(?: \d+월)?생이에요\.\s*/, '')); u.lang = 'ko-KR'; u.voice = korean() || null; u.rate = .95; u.onend = u.onerror = () => { if (talk === u) hush(); };
    voice.cancel(); voice.speak(u); speak.setAttribute('aria-pressed', true); $('span', speak).textContent = '그만 말하기';
  });

  // 안 된다고 하면: 보여 주는 말을 다음 말로 바꾼다. 뒤집기와 대신 말해 주기도 그 말로 이어진다.
  const no = $('[data-no]'), refuse = on => { if (on !== dlg.classList.contains('no')) hush(); dlg.classList.toggle('no', on); no.setAttribute('aria-pressed', on); no.textContent = on ? '처음 말로' : '안 된다고 하면'; $('.show-no details').open = false; dlg.setAttribute('aria-labelledby', on ? 'say-no' : 'say'); $('.show-body').scrollTop = 0; };
  no.addEventListener('click', () => refuse(!dlg.classList.contains('no')));

  const show = () => { if (dlg.open || location.hash !== '#show') return; dlg.showModal(); awake(); listen(); wait = setTimeout(() => { if (dlg.open && !alive && !dlg.classList.contains('flip')) tip.textContent = NOFEEL; }, 1000); };
  const hide = () => { if (!dlg.open) return; dlg.close(); deaf(); clearTimeout(wait); hush(); refuse(false); if (box) box.hidden = $('[data-place]')?.classList.contains('off') && !box.classList.contains('got'); flip(false); lock?.release().catch(() => {}); lock = null; mine = false; from?.focus({ preventScroll: true }); };
  // 첫 화면에서는 그림 속 폰이 커지면서 창구 화면이 된다.
  const sync = () => { if (location.hash !== '#show') return hide(); if (mine && sign && document.startViewTransition && !calmly.matches) document.startViewTransition(show); else show(); };
  // 버튼으로 열었으면 뒤로 가고, 주소로 바로 열었으면 기록을 바꿔서 뒤로 가기가 다시 열지 않게 한다.
  const shut = e => { e.preventDefault(); if (mine) return history.back(); history.replaceState(null, '', location.pathname + location.search); hide(); };
  for (const a of $$('a[href="#show"]')) a.addEventListener('click', () => { mine = true; from = a; allow().then(() => { if (dlg.open) { deaf(); listen(); } }); });
  $('[data-close]').addEventListener('click', shut); dlg.addEventListener('cancel', shut);
  $('[data-flip]').addEventListener('click', () => flip(!dlg.classList.contains('flip')));
  addEventListener('hashchange', sync); addEventListener('pagehide', hush); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); awake(); }); sync();
}
// 근거 목록으로 바로 온 주소면 펼쳐서 보여 준다.
const proof = $('#answers'), unfold = () => { if (proof && location.hash === '#answers') { proof.open = true; proof.scrollIntoView(); } };
addEventListener('hashchange', unfold); unfold();
