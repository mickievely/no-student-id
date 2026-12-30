// 영수증을 그림으로 만들고, 찾은 장소만 담은 링크를 만든다. 모두 브라우저 안에서 한다. 붙여넣은 글은 받지도 담지도 않는다.

/** 장소 slug → 짧은 이름표 4글자. 서버와 상관없이 늘 같은 값이 나온다. */
export const code = slug => { let h = 2166136261; for (const c of new TextEncoder().encode(slug.normalize('NFC'))) h = Math.imul(h ^ c, 16777619) >>> 0; return (h % 1679616).toString(36).padStart(4, '0'); };
/** 장소 목록을 주소의 # 뒤에 담는다. # 뒤는 서버로 가지 않는다. told: 그 답에 청소년 요금이 적혀 있었는지 */
export const pack = (slugs, told = false) => `#r=${told ? 1 : 0}${[...new Set(slugs)].slice(0, 40).map(code).join('')}`;
/** 링크에서 장소 목록을 꺼낸다. 모르는 이름표는 버린다. 링크가 아니거나 남는 곳이 없으면 null */
export function unpack(hash, slugs) {
  const m = /^#r=([01])((?:[0-9a-z]{4}){1,40})$/.exec(hash || ''); if (!m) return null;
  const by = new Map(slugs.map(s => [code(s), s])), list = [...new Set(m[2].match(/.{4}/g).map(c => by.get(c)).filter(Boolean))];
  return list.length ? { slugs: list, told: m[1] === '1' } : null;
}

const W = 1080, PAD = 96, HEAD = '"Black Han Sans","Malgun Gothic",sans-serif', TEXT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const won = n => n.toLocaleString('ko-KR') + '원';
/** 폭에 맞을 때까지 글자를 줄이고, 그래도 넘치면 끝을 줄인다 */
function fit(c, text, font, size, min, width) {
  do c.font = font.replace('$', size); while (c.measureText(text).width > width && (size -= 2) >= min);
  while (c.measureText(text).width > width && text.length > 1) text = text.slice(0, -2) + '…';
  return text;
}
/** { title, total, rows: [{ name, from, to, off }], more, sub, foot: [줄…] } → PNG Blob. rows는 8줄까지 그리고 나머지는 '그 밖에 N곳'으로 적는다. */
export async function receiptPng({ title, total, rows, sub = '', foot = [] }) {
  // 제목 글꼴은 늘 같은 글자만 부른다. 장소 이름은 기기 글꼴로 그려서 글꼴 요청으로 새지 않게 한다.
  try { await document.fonts.load(`80px "Black Han Sans"`, title + '0123456789,원-할인영수증'); } catch {}
  const show = rows.slice(0, 8), rest = rows.slice(8), rowH = 132, top = 470, H = top + show.length * rowH + (rest.length ? 90 : 0) + 190 + foot.length * 50 + 90;
  const el = document.createElement('canvas'); el.width = W; el.height = H; const c = el.getContext('2d'), L = PAD + 24, R = W - PAD - 24;
  c.fillStyle = '#00583f'; c.fillRect(0, 0, W, H);
  // 종이: 위아래가 톱니
  const x0 = 60, x1 = W - 60, y0 = 70, y1 = H - 70, n = 32, w = (x1 - x0) / n; c.beginPath(); c.moveTo(x0, y0);
  for (let i = 0; i < n; i++) { c.lineTo(x0 + (i + .5) * w, y0 - 16); c.lineTo(x0 + (i + 1) * w, y0); }
  c.lineTo(x1, y1); for (let i = n; i > 0; i--) { c.lineTo(x0 + (i - .5) * w, y1 + 16); c.lineTo(x0 + (i - 1) * w, y1); }
  c.closePath(); c.fillStyle = '#fff'; c.fill();
  const line = y => { c.save(); c.strokeStyle = '#10160f'; c.lineWidth = 4; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke(); c.restore(); };
  c.textBaseline = 'alphabetic'; c.fillStyle = '#10160f'; c.textAlign = 'center';
  c.font = `600 34px ${TEXT}`; c.fillText('할 인   영 수 증', W / 2, 150);
  c.fillText(fit(c, title, `400 $px ${HEAD}`, 66, 40, R - L), W / 2, 236);
  c.fillStyle = '#00583f'; c.fillText(fit(c, won(total), `400 $px ${HEAD}`, 128, 80, R - L), W / 2, 366);
  if (sub) { c.fillStyle = '#4b564d'; c.fillText(fit(c, sub, `500 $px ${TEXT}`, 34, 26, R - L), W / 2, 424); }
  line(top - 14);
  let y = top;
  for (const r of show) {
    c.textAlign = 'right'; c.font = `400 52px ${HEAD}`; c.fillStyle = '#c8102e'; const cut = '-' + won(r.off), cw = c.measureText(cut).width; c.fillText(cut, R, y + 78);
    c.textAlign = 'left'; c.fillStyle = '#10160f'; c.fillText(fit(c, r.name, `700 $px ${TEXT}`, 44, 28, R - L - cw - 40), L, y + 62);
    c.fillStyle = '#4b564d'; c.fillText(fit(c, `어른 ${won(r.from)} → 청소년 ${r.to ? won(r.to) : '무료'}`, `400 $px ${TEXT}`, 32, 24, R - L - cw - 40), L, y + 108);
    y += rowH;
  }
  if (rest.length) { c.textAlign = 'left'; c.font = `600 34px ${TEXT}`; c.fillStyle = '#10160f'; c.fillText(`그 밖에 ${rest.length}곳`, L, y + 50); c.textAlign = 'right'; c.fillText('-' + won(rest.reduce((s, r) => s + r.off, 0)), R, y + 50); y += 90; }
  line(y + 24);
  c.textAlign = 'center'; c.fillStyle = '#10160f'; c.font = `400 44px ${HEAD}`; c.fillText('학생증 없는데요', W / 2, y + 104);
  c.fillStyle = '#4b564d'; y += 158; for (const f of foot) { c.fillText(fit(c, f, `500 $px ${TEXT}`, 30, 20, R - L), W / 2, y); y += 50; }
  return new Promise((ok, no) => el.toBlob(b => b ? ok(b) : no(new Error('그림을 만들지 못함')), 'image/png'));
}
/** 그림을 보낸다. 파일 공유가 안 되는 기기에서는 내려받는다. 'shared' | 'saved' | 'canceled' */
export async function sendPng(blob, name, text) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'canceled'; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return 'saved';
}
