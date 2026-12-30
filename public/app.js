// 태어난 해와 검색어, 받은 할인은 이 기기 안에서만 쓴다. 어디로도 보내지 않는다.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const store = { get() { try { return localStorage.getItem('born') || ''; } catch { return ''; } }, set(v) { try { v ? localStorage.setItem('born', v) : localStorage.removeItem('born'); } catch {} } };

// 원래 글을 기억해 두고, 태어난 해에 따라 바꾼다.
const first = new WeakMap();
const put = (el, text) => { if (!el) return; if (!first.has(el)) first.set(el, el.innerHTML); if (text === null) el.innerHTML = first.get(el); else el.textContent = text; };
const now = new Date(Date.now() + 324e5), YEAR = now.getUTCFullYear(); // 한국 시각
/** in 해당, out 해당 없음, edge 경계 나이라 확인 필요, before 생일 전까지만 해당, after 생일이 지나야 해당. by: a 만 나이, b 태어난 해, y 올해에서 태어난 해를 뺀 나이 */
function check(d, born) {
  const ok = v => v >= +d.lo && v <= +d.hi, a = ok(YEAR - born), b = ok(YEAR - born - 1);
  // 원문이 나이 세는 법을 밝히지 않으면, 만 나이로 세든 연 나이로 세든 답이 같을 때만 말한다.
  if ('edge' in d && d.by !== 'b') return a && b ? 'in' : a || b ? 'edge' : 'out';
  if (d.by !== 'a') return ok(d.by === 'b' ? born : YEAR - born) ? 'in' : 'out';
  return a && b ? 'in' : a ? 'after' : b ? 'before' : 'out';
}
// 초등학생은 그해에 12살이 되는 해까지다. 1~2월에는 아직 졸업 전이라 지난해로 센다. 나이로 정한 곳은 생일 전 나이까지 넉넉히 본다.
const SCHOOL = now.getUTCMonth() < 2 ? YEAR - 1 : YEAR;
const isKid = (d, born) => ('school' in d && SCHOOL - born <= 12) || (d.kid !== '' && YEAR - born - 1 <= +d.kid);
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
    const d = el.dataset, is = born === null ? null : check(d, born), off = is === 'out', half = is === 'before' || is === 'after', edge = is === 'edge';
    el.classList.toggle('off', off); el.classList.toggle('edge', edge); swap($('[data-mark]', el), half || edge);
    if (!('place' in d)) { put($('[data-short]', el), off ? `${born}년생은 아니에요` : half ? '생일에 따라 달라요' : edge ? '경계 나이, 확인하세요' : null); continue; }
    put($('[data-big]', el), off ? `${born}년생은 청소년 요금 대상이 아니에요` : edge ? '경계 나이예요. 창구에 확인하세요' : null);
    put($('[data-sub]', el), off ? '내 나이에 맞는 요금은 창구에 물어보세요.' : edge ? '공식 안내만으로는 나이를 어떻게 세는지 알 수 없어요. 한 살 차이로 달라질 수 있어요.' : null);
    put($('[data-rng]', el), is === 'in' ? `${born}년생은 대상이에요 (${d.range})`
      : is === 'before' ? `${born}년생은 올해 생일 전(만 ${after - 1}세)까지만 대상이에요 (${d.range})`
      : is === 'after' ? `${born}년생은 올해 생일이 지나야(만 ${after}세) 대상이에요 (${d.range})` : null);
    if (!('ask' in d)) put($('[data-say]'), edge ? `${born}년생이에요. 청소년 요금을 받을 수 있는 나이인가요?` : off ? `${born}년생이에요. 제 나이에 맞는 요금을 알려 주시겠어요?` : null);
    const line = $('[data-show-age]'); if (line) { line.hidden = born === null || (!('ask' in d) && (off || edge)); line.textContent = `${born}년생이에요`; }
  }
  nextYear(born); paint(); recount();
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
  const home = $('[data-saved]'); if (home) home.hidden = !got.length;
  const box = $('[data-bought]'); if (box) { const x = by.has(box.dataset.s); if (x) box.hidden = false; box.classList.toggle('got', x); $('button', box).setAttribute('aria-pressed', x); $('[data-label]', box).textContent = x ? '도장을 찍었어요' : '청소년 요금으로 샀어요'; $('[data-after]', box).hidden = !x; }
}
for (const b of $$('.items button')) b.addEventListener('click', () => { const { s, w } = b.closest('li').dataset; say(stamp(s, +w) ? '' : NOSAVE); });
$('[data-bought] button')?.addEventListener('click', e => { const { s, w } = e.currentTarget.parentElement.dataset; stamp(s, +w); });
addEventListener('storage', e => { if (e.key === 'got' || e.key === null) { got = readGot(); paint(); } });
addEventListener('pageshow', e => { if (e.persisted) { got = readGot(); paint(); } });
async function send(text, path) {
  const url = location.origin + path;
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (err) { if (err?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); say('글과 주소를 복사했어요.'); } catch { say(`복사하지 못했어요. 주소는 ${url} 이에요.`); }
}
$('[data-share]')?.addEventListener('click', e => { const { name, total } = e.currentTarget.dataset, mine = sum(got); send(`${name} ${wonText(+total)}.${mine ? ` 저는 ${wonText(mine)} 받았어요.` : ''}`, '/receipt'); });

// AI 답 검사(/check). 붙여넣은 글은 이 변수에만 있다. 보내지 않고, 저장하지 않고, 주소에도 넣지 않는다. 화면에는 textContent로만 넣는다.
const MAX = 20000, tool = $('[data-check]'), fare = tool && import('/fare.js').catch(() => null);
const lines = tool ? $$('li', $('[data-lines]').content) : [], res = $('[data-res]');
let ck = null; // { text, told, li: 장소마다 한 줄 }
const make = (tag, text, cls) => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
const names = l => l.map(li => $('b', li).textContent).join(', ');
async function inspect(raw) {
  const hint = $('[data-hint]'), eng = await fare; hint.textContent = '';
  if (!raw.trim()) { res.hidden = true; ck = null; hint.textContent = 'AI가 준 답을 먼저 붙여넣어 주세요.'; $('[data-ans]').focus(); return; }
  if (!eng) { hint.textContent = '찾는 기능을 불러오지 못했어요. 인터넷을 확인하고 화면을 새로 열어 주세요.'; return; }
  const text = raw.slice(0, MAX).normalize('NFC'), hits = eng.findPlaces(text, lines.map(li => ({ s: li.dataset.s, n: li.dataset.n.split('|') }))), by = new Map();
  for (const h of hits) if (!by.has(h.s)) by.set(h.s, lines.find(li => li.dataset.s === h.s).cloneNode(true));
  ck = { long: raw.length > MAX, told: eng.tellsFare(text), li: [...by.values()] };
  const box = $('[data-pen]'); box.replaceChildren(); let at = 0; const seen = new Set();
  for (const h of hits) {
    const p = make('span', '', 'pn'); p.dataset.of = h.s; p.append(make('mark', text.slice(h.from, h.to)));
    if (!seen.has(h.s)) { seen.add(h.s); p.append(' ', make('b')); }
    box.append(text.slice(at, h.from), p); at = h.to;
  }
  box.append(text.slice(at));
  $('[data-cuts]').replaceChildren(...ck.li.filter(li => li.dataset.k === 'cut')); $('[data-rest]').replaceChildren(...ck.li.filter(li => li.dataset.k !== 'cut'));
  res.hidden = false; const eg = $('[data-eg]'); if (eg) eg.hidden = true; say(''); applyAge(saved);
  box.classList.add('fold'); const more = $('[data-unfold]'); more.hidden = box.scrollHeight <= box.clientHeight + 8; if (more.hidden) box.classList.remove('fold');
  $('[data-head]').focus({ preventScroll: true }); res.scrollIntoView({ block: 'start' });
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
  const note = [ck.long && `글이 길어서 앞에서부터 ${MAX.toLocaleString('ko-KR')}자까지만 읽었어요.`, !n && `요금을 살펴본 ${lines.length}곳의 이름만 알아봐요. 할인이 없다는 뜻은 아니니 창구에 물어보세요.`, n && ck.told && `이 답에는 청소년 요금을 적은 줄이 있어요.${on.length ? ' 아래 금액과 맞는지 견줘 보세요.' : ''}`].filter(Boolean).join(' ');
  $('[data-note]').textContent = note; $('[data-note]').hidden = !note; $('[data-found]').hidden = !n;
  $('[data-name]').textContent = !cuts.length ? '확인한 할인이 없어요' : ck.told ? '이 답에 나온 곳의 할인' : '이 답이 안 알려 준 할인'; $('[data-total]').textContent = wonText(total); $('[data-total]').hidden = $('[data-sub]').hidden = !cuts.length; $('[data-who]').hidden = !ck.li.some(li => 'range' in li.dataset || 'kid' in li.dataset);
  $('[data-sub]').textContent = on.length > 1 ? `${on.length}곳을 한 번씩 갔을 때 어른보다 덜 내는 돈이에요.` : on.length ? '한 번 갔을 때 어른보다 덜 내는 돈이에요.' : born && YEAR - born <= 12 && cuts.length ? '어린이 요금은 여기 없어요. 창구에 물어보세요.' : '이 답에서는 더할 할인이 없어요.';
  for (const k of ['ask', 'off']) { const l = is(cuts, k), dl = $(`[data-extra="${k}"]`); dl.hidden = !l.length; $('[data-cn]', dl).textContent = `${l.length}곳`; $('dd', dl).textContent = wonText(won(l)); }
  $('[data-others-box]').hidden = n === cuts.length;
  const ask = on.length ? on : is(ck.li, 'ask'); $('[data-re]').hidden = !ask.length; $('[data-send]').hidden = !total;
  $('[data-again]').textContent = `${names(ask.slice(0, 8))}에 청소년이 가면 어른보다 얼마나 덜 내나요? 학생증은 없고 청소년증이 있어요. 공식 누리집 주소도 같이 알려 주세요.`;
}
if (tool) {
  // 결과 화면의 글꼴 조각을 미리 받는다. 붙여넣은 글과 찾은 이름은 기기 글꼴로 보여서, 글에 따라 새로 내려받는 것이 없다.
  const FIXED = '0123456789,-원곳중은모두찾은청소년생이확실히덜내는없어요지만할인을아는장소를못했어요찾지답안알려준에나온의한번씩갔을때어른보다돈이에요서더할어린요금여기창구물어보세요글길앞부터자까만읽었살펴본름알아봐뜻아니적줄있래액과맞견줘복사대화붙여넣으위게눌러주세요막인터넷끊겼지금내용그쓸수여는중느려확다시';
  for (const f of ['400 1rem "Black Han Sans"', '400 1rem "IBM Plex Sans KR"', '600 1rem "IBM Plex Sans KR"', '700 1rem "IBM Plex Sans KR"']) document.fonts?.load(f, FIXED).catch(() => {});
  const box = $('[data-ans]'), clip = $('[data-clip]'), put1 = text => { box.value = text; inspect(text); };
  $('[data-run]').addEventListener('click', () => inspect(box.value));
  box.addEventListener('paste', () => setTimeout(() => inspect(box.value)));
  $('[data-try]')?.addEventListener('click', e => put1(e.currentTarget.dataset.try));
  if (navigator.clipboard?.readText) { clip.hidden = false; clip.addEventListener('click', async () => { try { put1(await navigator.clipboard.readText()); } catch { $('[data-hint]').textContent = '브라우저가 막았어요. 칸을 길게 눌러 붙여넣어 주세요.'; box.focus(); } }); }
  $('[data-unfold]').addEventListener('click', e => { $('[data-pen]').classList.remove('fold'); e.currentTarget.hidden = true; });
  $('[data-copy]').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('[data-again]').textContent); say('복사했어요. AI 대화창에 붙여넣으세요.'); } catch { say('복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.'); } });
  $('[data-send]').addEventListener('click', () => send(`${ck.told ? 'AI 답에 나온 곳에서' : 'AI 답이 안 알려 준'} 청소년 할인 ${$('[data-total]').textContent}을 찾았어요.`, '/check'));
  $('[data-reset]').addEventListener('click', () => { ck = null; box.value = ''; res.hidden = true; $('[data-pen]').replaceChildren(); const eg = $('[data-eg]'); if (eg) eg.hidden = false; scrollTo(0, 0); box.focus(); });
}

// 느리거나 끊겼을 때: 사이트 안 링크를 눌렀는데 안 열리면 기다리는 중이라고 알린다.
const net = $('[data-net]'); let waits = [], slow = '';
const tell = () => { if (net) net.textContent = navigator.onLine === false ? '인터넷이 끊겼어요. 지금 보이는 내용은 그대로 쓸 수 있어요.' : slow; };
const calm = () => { waits.forEach(clearTimeout); waits = []; slow = ''; tell(); };
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
  if (a.origin !== location.origin || (a.hash && a.pathname === location.pathname && a.search === location.search)) return;
  calm(); waits = [[800, '여는 중이에요.'], [8000, '느려요. 인터넷을 확인하거나 다시 눌러 주세요.'], [25000, '']].map(([ms, text]) => setTimeout(() => { slow = text; tell(); }, ms));
});
addEventListener('pagehide', calm); addEventListener('pageshow', calm); addEventListener('offline', tell); addEventListener('online', tell); tell();

const ages = $$('[data-age]');
// 해가 바뀌어 고를 수 없게 된 값은 버린다.
let saved = store.get(); if (saved && !(/^\d{4}$/.test(saved) && +saved >= YEAR - 20 && +saved <= YEAR - 8)) { saved = ''; store.set(''); }
for (const s of ages) { s.value = saved; s.addEventListener('change', () => { saved = s.value; store.set(saved); ages.forEach(o => { o.value = s.value; }); applyAge(saved); }); }
if (ages.length || $('[data-range],[data-kid]')) applyAge(saved); else paint();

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
    $('[data-count]').textContent = !n && m ? `규정 확인 전 ${m}곳` : `${n}곳`; $('[data-none]').hidden = n + m > 0; $('[data-title]').textContent = key ? '검색 결과' : tag.value || '아낄 수 있는 곳부터'; $('[data-order]').hidden = Boolean(key); $('.board').hidden = !n; $('.wk').hidden = !n; const again = $('.again'); if (again) again.hidden = Boolean(key || tag.value); const peek = $('.peek'); for (const el of [peek, $('.hook')]) if (el) el.hidden = Boolean(key) && innerWidth < 1000;
    list.classList.toggle('few', !open && !key && !tag.value); if (all) all.hidden = !list.classList.contains('few');
  };
  // 폰에서는 화면 키보드가 결과를 가리지 않게 검색 칸을 맨 위로 올린다.
  q.addEventListener('input', () => { run(); if (innerWidth < 1000 && q.value) form.scrollIntoView({ block: 'start' }); }); tag.addEventListener('change', run); run();
  all?.addEventListener('click', () => { open = true; run(); $('a', list.children[12])?.focus(); });
  form.addEventListener('submit', e => { e.preventDefault(); q.blur(); $('#main').scrollIntoView(); });
}

// 창구 화면: 주소 끝의 #show로 여닫아서 휴대폰의 뒤로 가기로도 닫힌다.
document.documentElement.classList.add('js'); // 이때부터 :target 대신 showModal이 연다
const dlg = $('#show');
if (dlg) {
  let lock = null, mine = false, from = $('a[href="#show"]');
  const box = $('[data-bought]');
  const awake = async () => { try { if (dlg.open && document.visibilityState === 'visible' && (!lock || lock.released)) { const l = await navigator.wakeLock?.request('screen'); if (dlg.open) lock = l; else l?.release(); } } catch {} };
  const flip = on => { dlg.classList.toggle('flip', on); $('[data-flip]').setAttribute('aria-pressed', on); };
  const hide = () => { if (!dlg.open) return; dlg.close(); if (box) box.hidden = $('[data-place]')?.classList.contains('off') && !box.classList.contains('got'); flip(false); lock?.release().catch(() => {}); lock = null; mine = false; from?.focus(); };
  const sync = () => { if (location.hash !== '#show') return hide(); if (!dlg.open) dlg.showModal(); awake(); };
  // 버튼으로 열었으면 뒤로 가고, 주소로 바로 열었으면 기록을 바꿔서 뒤로 가기가 다시 열지 않게 한다.
  const shut = e => { e.preventDefault(); if (mine) return history.back(); history.replaceState(null, '', location.pathname + location.search); hide(); };
  for (const a of $$('a[href="#show"]')) a.addEventListener('click', () => { mine = true; from = a; });
  $('[data-close]').addEventListener('click', shut); dlg.addEventListener('cancel', shut);
  $('[data-flip]').addEventListener('click', () => flip(!dlg.classList.contains('flip')));
  addEventListener('hashchange', sync); document.addEventListener('visibilitychange', awake); sync();
}
// 근거 목록으로 바로 온 주소면 펼쳐서 보여 준다.
const proof = $('#answers'), unfold = () => { if (proof && location.hash === '#answers') { proof.open = true; proof.scrollIntoView(); } };
addEventListener('hashchange', unfold); unfold();
