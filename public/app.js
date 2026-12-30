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
  nextYear(born); paint();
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
$('[data-share]')?.addEventListener('click', async e => {
  const { name, total } = e.currentTarget.dataset, mine = sum(got), url = location.origin + '/receipt', text = `${name} ${wonText(+total)}.${mine ? ` 저는 ${wonText(mine)} 받았어요.` : ''}`;
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (err) { if (err?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); say('글과 주소를 복사했어요.'); } catch { say(`복사하지 못했어요. 주소는 ${url} 이에요.`); }
});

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
    $('[data-count]').textContent = !n && m ? `규정 확인 전 ${m}곳` : `${n}곳`; $('[data-none]').hidden = n + m > 0; $('[data-title]').textContent = key ? '검색 결과' : tag.value || '아낄 수 있는 곳부터'; $('[data-order]').hidden = Boolean(key); $('.board').hidden = !n; $('.wk').hidden = !n; const again = $('.again'); if (again) again.hidden = Boolean(key || tag.value); const peek = $('.peek'); if (peek) peek.hidden = Boolean(key) && innerWidth < 1000;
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
