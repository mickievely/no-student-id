// 공유 그림 생성: node scripts/og.mjs  (src/rules.json, src/seed.json -> public/og/*.png)
// 설치된 Chrome을 임시 프로필로 headless 실행하고, 창 하나를 재사용해 찍는다. 추가 패키지 없음. 글꼴을 받느라 인터넷이 필요하다.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHAPE, conclusion, finding, ogName, verdict } from '../src/view.js'; // 문구, 모양, 파일 이름은 화면과 같은 곳에서 가져온다

const root = fileURLToPath(new URL('..', import.meta.url));
const json = f => JSON.parse(readFileSync(join(root, f), 'utf8'));
const R = json('src/rules.json'), W = json('src/seed.json');
const out = join(root, 'public/og');
mkdirSync(out, { recursive: true });

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = n => Number(n || 0).toLocaleString('ko-KR');
// data-fit="최대,최소" 인 글자는 부모 상자에 들어갈 때까지 줄인다
const fit = (html, max, min) => `<div class="box"><span data-fit="${max},${min}">${html}</span></div>`;
const shape = k => `<svg class="shape" viewBox="0 0 24 24">${SHAPE[k]}</svg>`;
const GEN = `추천 자료 출처: GenRank.com`, WEEK = `${W.week} 시작 주`;
// 바탕은 화면의 입장권과 같다: o 초록, t 노랑, e 먹색, q 흰 바탕에 점선
const page = (k, { top, side = '', big, art, foot }) => ({ cls: 'k-' + k, html: `<header><b>${top}</b>${side && `<i>${side}</i>`}</header><main>${big}${art ?? shape(k)}</main><footer>${foot}</footer>` });

const F = finding({ W, R });
const items = [
  ['home', page('o', { top: '매표소 직원이 물었어요', big: `<div class="ask">${fit('“학생증<br>보여 주세요.”', 150, 90)}</div>`, art: '<div class="phone">학생증은<br>없는데요</div>', foot: `청소년증으로 청소년 요금 받기 · 학생증 없는데요 · 출처: GenRank.com` })],
  ['places', page('q', { top: '어디서 청소년증이 되나요?', big: fit(`장소 ${num(R.length)}곳의<br>청소년 요금`, 160, 90), art: `<div class="trio">${shape('o')}${shape('t')}${shape('e')}</div>`, foot: `공식 안내를 확인한 곳 ${num(R.filter(r => r.status !== 'unread').length)}곳 · ${GEN}` })],
  ['why', page('t', { top: `AI 답변 ${num(W.answers)}편을 세어 봤어요`, big: fit('청소년증을<br>말한 답변', 140, 80), art: `<div class="zero">${num(W.words.card)}<small>편</small></div>`, foot: `질문 ${num(W.questions)}개, ${WEEK} · 답변 자료 출처: GenRank.com` })],
  ['receipt', page('t', { top: `${num(F.list.length)}곳을 한 번씩 갔을 때 청소년이 덜 내는 돈`, big: fit(`${F.name}<br>${num(F.total)}원`, 190, 90), art: '', foot: `${F.ai ? `AI 답변 ${num(F.ai.n)}편 중 ${num(F.ai.told)}편${F.few ? "만" : "이"} 청소년 요금을 적었어요 · ` : ''}출처: GenRank.com` })],
  ['check', page('q', { top: 'ChatGPT 같은 AI가 준 답을 붙여넣으면', big: fit('안 알려 준 할인을<br>찾아 드려요', 150, 90), art: '', foot: `장소 ${num(R.length)}곳의 청소년 요금 규정과 맞춰 봐요 · 학생증 없는데요` })],
  ['card', page('t', { top: '학생증도 청소년증도 없을 때', big: fit('청소년증도<br>아직 없다면', 190, 100), foot: '매표소 앞에서 물어볼 말과 청소년증 공식 안내' })],
  ['demo', page('o', { top: '실제 화면을 눌러 본 시연 영상', big: fit('매표소 앞에서<br>창구까지', 170, 100), art: '<svg class="shape" viewBox="0 0 24 24"><path d="M6 3.5 20 12 6 20.5Z"/></svg>', foot: `학생증 없는데요 · ${GEN}` })],
];
for (const [slug, q] of Object.entries(W.q)) {
  const c = conclusion({ W, R }, slug);
  items.push(['q-' + slug, page(c.mark, { top: `AI에게 물었어요 “${esc(q.text)}”`, big: fit(esc(c.line), 112, 60), foot: `요금 규정은 공식 안내에서 확인 · ${GEN}, ${WEEK}` })]);
}
const skipped = [];
for (const r of R) {
  if (ogName(r.slug) !== r.slug) { skipped.push(r.slug); continue; }
  const v = verdict(r);
  if (!v.big) throw new Error(`알 수 없는 status: ${r.status} (${r.slug})`);
  const seen = r.status === 'unread' ? `공식 안내를 못 읽었어요${r.checked ? ` (${r.checked})` : ''}` : r.checked ? `공식 안내 ${r.checked} 확인` : '공식 안내 확인';
  items.push([r.slug, page(v.mark, { top: `<em>${esc(r.name)}</em>`, side: r.born && r.bornYear ? `${r.bornYear}년 표` : '', big: fit(esc(v.big).replace('. ', '.<br>'), 150, 64), foot: `${seen} · ${GEN}<u>학생증 없는데요</u>` })]);
}

const shell = `<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=IBM+Plex+Sans+KR:wght@700&display=block"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{--bg:#00583f;--fg:#fff;width:1200px;height:630px;overflow:hidden;display:flex;flex-direction:column;padding:52px 64px 0;background:var(--bg);color:var(--fg);font:700 40px/1.3 "IBM Plex Sans KR";word-break:keep-all;overflow-wrap:anywhere}
.k-t{--bg:#ffd21f;--fg:#10160f}.k-e{--bg:#10160f}.k-q{--bg:#f2f5f0;--fg:#10160f;outline:8px dashed #10160f;outline-offset:-22px}
header{display:flex;justify-content:space-between;align-items:center;gap:32px;min-height:56px}header b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
header em{font-style:normal;font-size:56px;line-height:1.15}footer u{margin-left:auto;text-decoration:none}
header i{font-style:normal;white-space:nowrap;border:5px solid;border-radius:6px;padding:2px 18px;font-size:34px}
main{flex:1;min-height:0;display:flex;align-items:center;gap:48px;padding:20px 0}
.box{flex:1;min-width:0;height:100%;display:flex;align-items:center}.box span{display:block;width:100%;font-family:"Black Han Sans";font-weight:400;line-height:1.14;text-wrap:balance}
.shape{width:250px;height:250px;flex:none;fill:none;stroke:currentColor;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}.trio{display:grid;gap:14px}.trio .shape{width:116px;height:116px;color:#ffd21f}
.ask{flex:1;height:100%;background:#fff;color:#10160f;border-radius:14px;padding:0 44px;position:relative}.ask::after{content:"";position:absolute;right:-34px;bottom:70px;border:20px solid transparent;border-left:36px solid #fff;border-right:0}.ask .box{height:100%}
.phone{flex:none;width:236px;height:330px;margin-left:30px;background:#ffd21f;color:#10160f;border:12px solid #10160f;border-radius:30px;display:grid;place-items:center;text-align:center;font:400 46px/1.25 "Black Han Sans";transform:rotate(-7deg)}.k-q .trio .shape{color:#00583f}
.zero{font:400 340px/1 "Black Han Sans";white-space:nowrap}.zero small{font-size:120px}
footer{border-top:6px dotted;height:100px;display:flex;align-items:center;font-size:28px;white-space:nowrap}
</style><body></body></html>`;

const draw = async (cls, html) => {
  document.body.className = cls;
  document.body.innerHTML = html;
  document.body.offsetHeight; // 배치해야 필요한 글꼴 조각을 받기 시작한다
  await document.fonts.ready;
  const over = [];
  for (const el of document.querySelectorAll('[data-fit]')) {
    let [size, min] = el.dataset.fit.split(',').map(Number);
    const box = el.parentElement;
    const big = () => el.offsetHeight > box.clientHeight || el.scrollWidth > el.clientWidth;
    for (el.style.fontSize = size + 'px'; big() && size > min; ) el.style.fontSize = (size -= 2) + 'px';
    if (big()) over.push(el.textContent);
  }
  const foot = document.querySelector('footer');
  if (foot.scrollWidth > foot.clientWidth) over.push('footer');
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  return over;
};

const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
if (!exe) throw new Error('Chrome을 찾지 못했습니다');
const profile = mkdtempSync(join(tmpdir(), 'og-'));
const chrome = spawn(exe, ['--headless=new', '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const guard = setTimeout(() => { console.error('TIMEOUT 90s'); chrome.kill(); process.exit(1); }, 90000);
const t0 = Date.now();
try {
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    await wait(100);
    try {
      const port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page');
    } catch {}
  }
  if (!target) throw new Error('Chrome에 연결하지 못했습니다');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((ok, no) => {
    pending.set(++id, m => m.error ? no(new Error(m.error.message)) : ok(m.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const run = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await run(`new Promise(ok => { document.open(); document.write(${JSON.stringify(shell)}); document.close(); const l = document.querySelector('link'); if (l.sheet) ok(); else l.onload = l.onerror = ok; })`);
  // 제목 글꼴을 못 받았으면 다른 글꼴로 찍지 않고, 있던 그림도 지우지 않는다
  if (!(await run(`Promise.all(['400 40px "Black Han Sans"', '700 40px "IBM Plex Sans KR"'].map(f => document.fonts.load(f, '학생증'))).then(a => a.every(x => x.length), () => false)`))) throw new Error('글꼴을 받지 못했습니다');
  // 지난 실행에서 만든 그림은 지우고 다시 만든다 (목록에서 빠진 장소가 남지 않게)
  for (const f of readdirSync(out)) if (f.endsWith('.png')) rmSync(join(out, f));
  const heavy = [], over = [];
  for (const [name, { cls, html }] of items) {
    const o = await run(`(${draw})(${JSON.stringify(cls)}, ${JSON.stringify(html)})`);
    if (o.length) over.push(`${name} (${o})`);
    const png = Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
    if (png.length > 150 * 1024) heavy.push(name);
    writeFileSync(join(out, name + '.png'), png);
  }
  ws.close();
  console.log(`${items.length}장, ${((Date.now() - t0) / 1000).toFixed(1)}초`);
  if (skipped.length) console.warn('파일 이름으로 못 쓰는 slug (건너뜀):', skipped.join(', '));
  if (over.length) console.warn('글자가 넘침:', over.join(', '));
  if (heavy.length) console.warn('150KB 초과:', heavy.join(', '));
} finally {
  clearTimeout(guard);
  chrome.kill();
  await wait(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
