// Cloudflare Worker 진입점. 화면은 view.js, GenRank 읽기는 genrank.js 가 맡는다.
import { step, PLACE_QUESTIONS } from './genrank.js';
import * as view from './view.js';
import seed from './seed.json' with { type: 'json' };
import rules from './rules.json' with { type: 'json' };
import law from './law.json' with { type: 'json' };

const CACHE_MS = 5 * 60 * 1000;
const SLOW_MS = 1500;                                             // 저장소가 이보다 느리면 기다리게 하지 않고 배포 때 담아 둔 자료를 보여 준다
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STALE_MS = 14 * 24 * 60 * 60 * 1000;

// JSON-LD 는 실행되지 않는 데이터 블록이라 script-src 'self' 로도 남고, 다른 inline script 는 막힌다.
const SECURITY = {
  'Content-Security-Policy': [
    "default-src 'self'", "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000',
};
const HTML = 'text/html; charset=utf-8';
const TEXT = 'text/plain; charset=utf-8';

function reply(request, body, status, type, cache, extra) {
  return new Response(request.method === 'HEAD' ? null : body, {
    status, headers: { ...SECURITY, 'Content-Type': type, 'Cache-Control': cache, ...extra },
  });
}
// 저장소를 못 읽어 옛 자료로 그린 화면은 남겨 두지 않는다. 다시 불러오면 새로 읽어야 한다
const page = (request, html, status = 200, trouble = null) => reply(request, html, status, HTML, trouble === 'store' ? 'no-store' : 'public, max-age=300');

/** 경로 한 조각을 푼다. 잘못된 % 인코딩이면 null. */
function decodeSlug(part) {
  try { return decodeURIComponent(part).normalize('NFC'); } catch { return null; }
}
/** 규정을 아직 안 본 GenRank 장소. 분류는 그 장소가 가장 많이 나온 질문에서 가져온다. */
function unchecked(W, slug) {
  if (slug === null || !Object.hasOwn(W.places, slug)) return null;
  const { name, q } = W.places[slug];
  const top = Object.entries(q).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { slug, name, tag: PLACE_QUESTIONS[top] ?? '', status: 'unchecked' };
}
const xml = (s) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

function sitemap(ctx) {
  const paths = ['/', '/places', '/check', '/receipt', '/card', '/why', '/demo',
    ...ctx.R.map((r) => '/p/' + encodeURIComponent(r.slug)),
    ...Object.keys(ctx.W.q).map((s) => '/q/' + encodeURIComponent(s))];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + paths.map((p) => `<url><loc>${xml(ctx.origin + p)}</loc></url>`).join('\n') + '\n</urlset>\n';
}

/** 영상은 구간 요청에 답해야 아이폰에서도 재생된다. 정적 파일 서버는 전체만 준다. */
async function ranged(request, asset) {
  const all = await asset.arrayBuffer(), size = all.byteLength, m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  const head = { 'Accept-Ranges': 'bytes' };
  if (!m || (!m[1] && !m[2])) return reply(request, all, 200, 'video/mp4', 'public, max-age=3600', { ...head, 'Content-Length': String(size) });
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from > to || from >= size) return reply(request, null, 416, TEXT, 'no-store', { ...head, 'Content-Range': `bytes */${size}` });
  return reply(request, all.slice(from, to + 1), 206, 'video/mp4', 'public, max-age=3600', { ...head, 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1) });
}
/** 미리 확인한 새해 출생연도 표(next)는 그해 1월 1일부터 쓰고, 기한이 지난 요금은 보여 주지 않는다. */
export const fresh = (R, at) => {
  const today = new Date(at + 324e5).toISOString().slice(0, 10);   // 한국 날짜
  return R.map((o) => { if (!o.next) return o; const { next, ...r } = o; return +today.slice(0, 4) >= next.year ? { ...r, born: next.born, bornYear: next.year, checked: next.checked, note: next.note } : r; }).map((r) => (r.until && r.until < today
    ? { ...r, youth: null, adult: null, note: [r.note, '확인한 요금의 기한이 지나 금액을 지웠어요. 공식 페이지에서 보세요.'].filter(Boolean).join(' ') } : r));
};
export function createApp(view, { R = rules, fallback = seed, now = Date.now } = {}) {
  let cached = null;

  async function weekly(env) {
    if (cached && now() - cached.at < CACHE_MS) return cached;
    let W = null, trouble = null, fail = null, timer;
    try {
      const slow = new Promise((_, no) => { timer = setTimeout(() => no(new DOMException('slow', 'TimeoutError')), SLOW_MS); });
      let failed;
      [W, failed] = await Promise.race([Promise.all([env.WEEKLY.get('latest', 'json'), env.WEEKLY.get('failed', 'json')]), slow]);
      fail = failed;
    } catch (e) {
      console.error('weekly read failed', e?.name);
      trouble = 'store';
    } finally {
      clearTimeout(timer);
    }
    if (!W?.week || !W.places || !W.q) W = fallback;
    // 보여 주는 자료보다 새 주가 나왔을 때 실패한 것만 알린다. 이미 가진 주를 다시 확인하다 실패한 것은 알리지 않는다
    if (Date.parse(fail?.at) - Date.parse(W.week) > WEEK_MS) trouble = { at: fail.at };
    // 못 읽었을 때는 오래 붙들지 않고 곧 다시 읽어 본다
    cached = { W, trouble, at: trouble === 'store' ? now() - CACHE_MS + 15000 : now() };
    return cached;
  }

  async function context(env, origin) {
    const { W, trouble } = await weekly(env);
    return { W, trouble, R: fresh(R, now()), law, origin, stale: now() - Date.parse(W.week) > STALE_MS };
  }

  async function route(request, env, url) {
    const path = url.pathname;
    // 끝 슬래시와 겹친 슬래시는 한 주소로 모은다. 절대 주소로 보내 //other.host 꼴이 밖으로 나가지 않게 한다.
    const clean = path.replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
    if (clean !== path) return reply(request, null, 301, TEXT, 'public, max-age=300', { Location: url.origin + clean + url.search });

    if (path === '/robots.txt') {
      return reply(request, `User-agent: *\nAllow: /\n\nSitemap: ${url.origin}/sitemap.xml\n`, 200, TEXT, 'public, max-age=3600');
    }
    const ctx = await context(env, url.origin);
    if (path === '/health') {
      const { week, readAt, answers } = ctx.W;
      return reply(request, JSON.stringify({ week, readAt, answers }), 200, 'application/json; charset=utf-8', 'no-store');
    }
    if (path === '/sitemap.xml') return reply(request, sitemap(ctx), 200, 'application/xml; charset=utf-8', 'public, max-age=3600');
    if (path === '/') return page(request, await view.home(ctx), 200, ctx.trouble);
    if (path === '/places') return page(request, await view.places(ctx), 200, ctx.trouble);
    if (path === '/check') return page(request, await view.check(ctx), 200, ctx.trouble);
    if (path === '/receipt') return page(request, await view.receipt(ctx), 200, ctx.trouble);
    if (path === '/card') return page(request, await view.card(ctx), 200, ctx.trouble);
    if (path === '/why') return page(request, await view.why(ctx), 200, ctx.trouble);
    if (path === '/demo') return page(request, await view.demo(ctx), 200, ctx.trouble);

    const m = /^\/([pq])\/([^/]+)$/.exec(path);
    if (m) {
      const slug = decodeSlug(m[2]);
      if (m[1] === 'p') {
        const rule = ctx.R.find((r) => r.slug === slug) ?? unchecked(ctx.W, slug);
        if (rule) return page(request, await view.place(ctx, rule), 200, ctx.trouble);
      } else if (slug !== null && Object.hasOwn(ctx.W.q, slug)) {
        return page(request, await view.question(ctx, slug), 200, ctx.trouble);
      }
    } else if (env.ASSETS) {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) {
        if (path.endsWith('.mp4') && asset.status === 200) return ranged(request, asset);
        const res = new Response(asset.body, asset);
        for (const [k, v] of Object.entries(SECURITY)) res.headers.set(k, v);
        return res;
      }
    }
    return page(request, await view.notFound(ctx), 404, ctx.trouble);
  }

  return {
    async fetch(request, env) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return reply(request, 'Method Not Allowed', 405, TEXT, 'no-store', { Allow: 'GET, HEAD' });
      }
      const url = new URL(request.url);
      try {
        return await route(request, env, url);
      } catch (e) {
        console.error('request failed', e?.name);
        const message = '화면을 만들지 못했어요. 잠시 뒤에 다시 열어 주세요.';
        try {
          const ctx = await context(env, url.origin);
          return reply(request, await view.oops(ctx, message), 500, HTML, 'no-store');
        } catch {
          return reply(request, message, 500, TEXT, 'no-store');
        }
      }
    },

    // 크론 한 번에 한 단계. 남은 일은 KV 에 있어 다음 호출이 이어받는다.
    async scheduled(_event, env) {
      try {
        console.log('genrank step', await step(env));
        if (await env.WEEKLY.get('failed')) await env.WEEKLY.delete('failed');
      } catch (e) {
        // 키나 응답 본문이 섞이지 않게 상태 코드(없으면 오류 종류)만 남긴다.
        console.error('genrank step failed', e?.status ?? e?.name);
        // 화면에 알릴 수 있게 언제 실패했는지만 적는다. 다음에 성공하면 지운다.
        try { await env.WEEKLY.put('failed', JSON.stringify({ at: new Date(now()).toISOString() }), { expirationTtl: 7 * 86400 }); } catch {}
      }
    },
  };
}

export default createApp(view);
