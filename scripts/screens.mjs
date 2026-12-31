// README에 넣는 휴대폰 화면 5장을 찍는다: node scripts/screens.mjs [주소]. Chrome(Windows 기본 설치 위치)이 필요하다.
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os';
const B = process.argv[2] || 'http://localhost:8790', out = new URL('../public/screens/', import.meta.url), Z = ms => new Promise(r => setTimeout(r, ms)); mkdirSync(out, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'scr-')), p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-first-run', '--hide-scrollbars', '--lang=ko-KR', '--remote-debugging-port=9743', '--user-data-dir=' + dir, 'about:blank'], { stdio: 'ignore' });
let t; for (let i = 0; i < 60 && !t; i++) { await Z(150); try { t = (await (await fetch('http://127.0.0.1:9743/json')).json()).find(x => x.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let n = 0; const cb = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); cb.get(m.id)?.(m.result); };
const C = (method, params = {}) => new Promise(r => { cb.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); }), J = x => C('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true });
await C('Page.enable'); await C('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
const go = async path => { await C('Page.navigate', { url: B + encodeURI(path) }); await Z(1500); await J('await document.fonts.ready'); };
const save = async name => writeFileSync(new URL(name + '.png', out), Buffer.from((await C('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
await go('/'); await Z(4500); await save('home');
await go('/receipt'); await J(`for(const b of [...document.querySelectorAll('.items button')].slice(0,2))b.click()`); await Z(700); await save('receipt');
await go('/check'); await J(`document.querySelector('[data-try]').click()`); await Z(900); await J(`document.querySelector('[data-res]').scrollIntoView()`); await Z(300); await save('check');
const tilt = async beta => { for (let i = 0; i < 9; i++) { await C('DeviceOrientation.setDeviceOrientationOverride', { alpha: 0, beta: beta + i * .01, gamma: 0 }); await Z(70); } await Z(400); };
await go('/'); await J(`document.querySelector('.fb-act .btn').click()`); await Z(800); await tilt(55); await save('counter'); await tilt(4); await save('counter-staff');
ws.close(); p.kill(); await Z(400); try { rmSync(dir, { recursive: true, force: true }); } catch {}
