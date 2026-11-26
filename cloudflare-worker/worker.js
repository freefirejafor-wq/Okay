/**
 * CinePulse Cloudflare Worker — Zero-Load Edge Stream & API Gateway
 * =================================================================
 * Offloads 100% of video/subtitle bandwidth AND 85–95% of API JSON traffic
 * off Render onto Cloudflare's global Free Edge (100,000 requests/day free).
 *
 * QUICK 2-MINUTE DEPLOY (Cloudflare Dashboard — No CLI needed):
 *   1. Go to https://dash.cloudflare.com -> Workers & Pages -> Create -> Create Worker
 *   2. Name it e.g. `cinepulse-edge` -> Deploy -> Click "Edit code"
 *   3. Paste this entire file and click "Deploy"
 *   4. Go to Worker Settings -> Variables and Secrets -> Add:
 *        - ORIGIN_URL       = https://okay-891h.onrender.com   (your Render URL, no trailing slash)
 *        - CF_WORKER_SECRET = <any-strong-random-string>       (same value on Render!)
 *   5. In Render -> Environment Variables -> Add:
 *        - CLOUDFLARE_WORKER_URL = https://cinepulse-edge.<your-subdomain>.workers.dev
 *        - CF_WORKER_SECRET      = <same-strong-random-string>
 *   Done! Render video bandwidth immediately drops to ~0 MB.
 */

const DEFAULT_ORIGIN_URL = ''; // Set ORIGIN_URL in Cloudflare Worker Variables (e.g. https://okay-891h.onrender.com)
const DEFAULT_REFERER = 'https://movie-box.co/';
const DEFAULT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// Trusted media CDN host suffixes allowed when CF_WORKER_SECRET is not set (prevents open-proxy abuse)
const ALLOWED_MEDIA_HOST_SUFFIXES = [
  'hakunaymatata.com',
  'aoneroom.com',
  'moviebox.ng',
  'moviebox.ph',
  'moviebox.id',
  'moviebox01.com',
  'movie-box.co',
  'themoviebox.xyz',
  'h5-static.aoneroom.com',
  'fsl.movielink.tv',
  'movielink.tv',
  'movielinkbd.at',
  'movielinkbd.li',
  'movielinkbd.to',
  'movielinkbd.co',
  'fsldownload.com',
  'fsldownload.net',
  'fsldownload.org',
  'akamaized.net',
  'cloudfront.net',
  'workers.dev',
  'r2.dev',
  'bcdn.net',
  'b-cdn.net',
  'googlevideo.com',
  'storage.googleapis.com',
];

// Read-heavy /api/v1/* endpoints eligible for Cloudflare Edge caching (in seconds)
const EDGE_CACHE_TTL_SECONDS = {
  '/api/v1/home': 120,
  '/api/v1/trending': 120,
  '/api/v1/ranking': 120,
  '/api/v1/categories': 300,
  '/api/v1/hot-search': 120,
  '/api/v1/filter-options': 300,
  '/api/v1/bottom-tabs': 300,
  '/api/v1/app-info': 300,
  '/api/v1/upcoming': 180,
  '/api/v1/updates-24h': 90,
  '/api/v1/catalog': 90,
  '/api/v1/search': 75,
  '/api/v1/suggest': 90,
  '/api/v1/filter': 90,
  '/api/v1/platform': 90,
  '/api/v1/details': 120,
  '/api/v1/related': 180,
  '/api/v1/reels': 90,
  '/api/v1/sports/matches': 30,
  '/api/v1/sports/leagues': 180,
};

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, Content-Type, Authorization, x-api-key, X-App-Package',
    'Access-Control-Expose-Headers':
      'Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition, X-CinePulse-Edge',
    ...extra,
  };
}

function jsonResp(obj, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: corsHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    }),
  });
}

function decodeBase64Url(input) {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    const bin = atob(normalized + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function computeHmacBase64Url(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toBase64Url(new Uint8Array(sigBuf));
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function isPrivateOrBlockedHost(hostname) {
  const h = (hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:')) return true;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function isAllowedMediaHost(hostname) {
  const h = (hostname || '').toLowerCase();
  return ALLOWED_MEDIA_HOST_SUFFIXES.some((s) => h === s || h.endsWith(`.${s}`));
}

async function validateSignedMediaParams(url, kind, secret) {
  const u = (url.searchParams.get('u') || '').trim();
  const expRaw = (url.searchParams.get('exp') || '').trim();
  const sig = (url.searchParams.get('sig') || '').trim();
  if (!u) return { ok: false, status: 400, error: 'Missing media token (?u=)' };

  const targetUrl = decodeBase64Url(u).trim();
  let parsedTarget;
  try {
    parsedTarget = new URL(targetUrl);
  } catch {
    return { ok: false, status: 400, error: 'Invalid media target URL' };
  }

  if (parsedTarget.protocol !== 'https:' && parsedTarget.protocol !== 'http:') {
    return { ok: false, status: 400, error: 'Unsupported media protocol' };
  }
  if (isPrivateOrBlockedHost(parsedTarget.hostname)) {
    return { ok: false, status: 403, error: 'Blocked private target host' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (expRaw) {
    const expSec = Number(expRaw);
    if (!Number.isFinite(expSec) || expSec < nowSec) {
      return { ok: false, status: 410, error: 'Edge stream link expired — request fresh /api/v1/stream' };
    }
  }

  if (secret) {
    if (!sig || !expRaw) {
      return { ok: false, status: 403, error: 'Missing edge signature' };
    }
    const expectedSig = await computeHmacBase64Url(secret, `${kind}:${u}:${expRaw}`);
    if (!timingSafeEqualStr(sig, expectedSig)) {
      return { ok: false, status: 403, error: 'Invalid edge signature' };
    }
  } else if (!isAllowedMediaHost(parsedTarget.hostname)) {
    return { ok: false, status: 403, error: 'Target media host is not on allowlist' };
  }

  const customRef = (url.searchParams.get('r') || '').trim();
  const referer = /^https?:\/\//i.test(customRef) ? customRef : DEFAULT_REFERER;
  let originHeader = '';
  try {
    originHeader = new URL(referer).origin;
  } catch {
    originHeader = 'https://movie-box.co';
  }

  return { ok: true, targetUrl, referer, originHeader };
}

function srtToVtt(srtText) {
  const clean = srtText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (clean.trimStart().startsWith('WEBVTT')) return clean;
  const converted = clean.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    '$1.$2 --> $3.$4'
  );
  return `WEBVTT\n\n${converted}`;
}

async function handleStreamProxy(request, url, secret) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonResp({ ok: false, error: 'Method not allowed' }, 405);
  }

  const check = await validateSignedMediaParams(url, 'stream', secret);
  if (!check.ok) return jsonResp({ ok: false, error: check.error }, check.status);

  const reqHeaders = new Headers();
  reqHeaders.set('User-Agent', DEFAULT_UA);
  reqHeaders.set('Accept', '*/*');
  reqHeaders.set('Referer', check.referer);
  if (check.originHeader) reqHeaders.set('Origin', check.originHeader);

  const rangeHeader = request.headers.get('Range');
  if (rangeHeader) reqHeaders.set('Range', rangeHeader);
  const ifRange = request.headers.get('If-Range');
  if (ifRange) reqHeaders.set('If-Range', ifRange);

  const upstream = await fetch(check.targetUrl, {
    method: request.method,
    headers: reqHeaders,
    redirect: 'follow',
  });

  const outHeaders = new Headers(corsHeaders());
  const copyHeaders = [
    'content-type',
    'content-length',
    'content-range',
    'accept-ranges',
    'etag',
    'last-modified',
  ];
  for (const h of copyHeaders) {
    const v = upstream.headers.get(h);
    if (v) outHeaders.set(h, v);
  }
  if (!outHeaders.has('accept-ranges')) outHeaders.set('Accept-Ranges', 'bytes');
  if (!outHeaders.has('content-type')) outHeaders.set('Content-Type', 'video/mp4');
  outHeaders.set('Cache-Control', 'public, max-age=1800');
  outHeaders.set('X-CinePulse-Edge', 'STREAM-PASSTHROUGH');

  const isDownload = url.searchParams.get('dl') === '1';
  if (isDownload) {
    const rawName = (url.searchParams.get('name') || 'CinePulse-HD.mp4')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'CinePulse-HD.mp4';
    outHeaders.set('Content-Disposition', `attachment; filename="${rawName}"`);
  }

  return new Response(request.method === 'HEAD' ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders,
  });
}

async function handleSubtitleProxy(request, url, secret) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  const check = await validateSignedMediaParams(url, 'sub', secret);
  if (!check.ok) return jsonResp({ ok: false, error: check.error }, check.status);

  const upstream = await fetch(check.targetUrl, {
    headers: {
      'User-Agent': DEFAULT_UA,
      Referer: check.referer,
      Accept: '*/*',
    },
    cf: { cacheEverything: true, cacheTtl: 21600 },
  });

  if (!upstream.ok) {
    return jsonResp({ ok: false, error: 'Upstream subtitle unavailable' }, upstream.status);
  }

  const rawText = await upstream.text();
  const wantVtt = (url.searchParams.get('format') || '').toLowerCase() === 'vtt';
  const body = wantVtt ? srtToVtt(rawText) : rawText;

  return new Response(body, {
    status: 200,
    headers: corsHeaders({
      'Content-Type': wantVtt ? 'text/vtt; charset=utf-8' : 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=21600',
      'X-CinePulse-Edge': 'SUB-EDGE',
    }),
  });
}

function extractClientApiKey(request, url) {
  const hdr = (request.headers.get('x-api-key') || '').trim();
  if (hdr) return hdr;
  const q1 = (url.searchParams.get('apiKey') || '').trim();
  if (q1) return q1;
  const q2 = (url.searchParams.get('api_key') || '').trim();
  if (q2) return q2;
  const auth = (request.headers.get('authorization') || '').trim();
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return '';
}

async function verifyKeyWithEdgeCache(apiKey, originUrl, request, ctx) {
  const keyHash = await sha256Hex(apiKey);
  const authCacheUrl = new Request(`https://cinepulse-edge-auth.internal/k/${keyHash}`, {
    method: 'GET',
  });
  const cache = caches.default;
  const cachedAuth = await cache.match(authCacheUrl);
  if (cachedAuth) {
    return cachedAuth.status === 200;
  }

  const checkHeaders = new Headers();
  checkHeaders.set('x-api-key', apiKey);
  const appPkg = request.headers.get('x-app-package');
  if (appPkg) checkHeaders.set('x-app-package', appPkg);
  const reqOrigin = request.headers.get('origin');
  if (reqOrigin) checkHeaders.set('origin', reqOrigin);

  const res = await fetch(`${originUrl}/api/v1/key-check`, {
    method: 'GET',
    headers: checkHeaders,
  });

  if (res.status === 200) {
    // Cache valid key check for 60s at the edge (revoked/expired keys block within <=60s)
    const okMarker = new Response('ok', {
      status: 200,
      headers: { 'Cache-Control': 'public, max-age=60' },
    });
    ctx.waitUntil(cache.put(authCacheUrl, okMarker));
    return true;
  }
  return false;
}

function buildCanonicalApiCacheKey(url) {
  const cleanParams = new URLSearchParams();
  const entries = Array.from(url.searchParams.entries())
    .filter(([k]) => !['apikey', 'api_key'].includes(k.toLowerCase()))
    .sort(([a], [b]) => a.localeCompare(b));
  for (const [k, v] of entries) cleanParams.append(k, v);
  const qs = cleanParams.toString();
  return new Request(
    `https://cinepulse-edge-cache.internal${url.pathname}${qs ? `?${qs}` : ''}`,
    { method: 'GET' }
  );
}

async function handleApiGateway(request, url, originUrl, ctx) {
  if (!originUrl) {
    return jsonResp(
      {
        ok: false,
        error:
          'ORIGIN_URL variable is not set on this Cloudflare Worker. Set ORIGIN_URL to your Render server URL (e.g. https://okay-891h.onrender.com).',
      },
      503
    );
  }

  const ttlSec = request.method === 'GET' ? EDGE_CACHE_TTL_SECONDS[url.pathname] || 0 : 0;

  // Smart authenticated Edge Caching for read-heavy /api/v1/* GET routes
  if (ttlSec > 0 && url.pathname.startsWith('/api/v1/')) {
    const apiKey = extractClientApiKey(request, url);
    if (!apiKey) {
      return jsonResp(
        {
          ok: false,
          error: 'Missing API key. Pass x-api-key header or ?apiKey= parameter.',
        },
        401,
        { 'X-CinePulse-Edge': 'AUTH-REJECT' }
      );
    }

    const isKeyValid = await verifyKeyWithEdgeCache(apiKey, originUrl, request, ctx);
    if (!isKeyValid) {
      // Forward once to origin so client receives exact quota/expiry error message
      return forwardToOrigin(request, url, originUrl);
    }

    const cache = caches.default;
    const cacheKey = buildCanonicalApiCacheKey(url);
    const cached = await cache.match(cacheKey);
    if (cached) {
      const hitHeaders = new Headers(cached.headers);
      hitHeaders.set('X-CinePulse-Edge', 'HIT');
      hitHeaders.set('Access-Control-Allow-Origin', '*');
      return new Response(cached.body, {
        status: cached.status,
        headers: hitHeaders,
      });
    }

    const upstreamResp = await forwardToOrigin(request, url, originUrl);
    const originCc = (upstreamResp.headers.get('cache-control') || '').toLowerCase();
    const originSkip = (upstreamResp.headers.get('x-cinepulse-cache') || '').toLowerCase() === 'skip';
    if (upstreamResp.status === 200 && !originSkip && !originCc.includes('no-store')) {
      const cacheHeaders = new Headers(upstreamResp.headers);
      cacheHeaders.set('Cache-Control', `public, max-age=${ttlSec}`);
      cacheHeaders.set('X-CinePulse-Edge', 'MISS');
      const [forClient, forCache] = upstreamResp.body
        ? upstreamResp.body.tee()
        : [null, null];
      if (forCache) {
        ctx.waitUntil(
          cache.put(
            cacheKey,
            new Response(forCache, { status: 200, headers: cacheHeaders })
          )
        );
      }
      return new Response(forClient, { status: 200, headers: cacheHeaders });
    }
    if (upstreamResp.status === 200 && (originSkip || originCc.includes('no-store'))) {
      const bypassHeaders = new Headers(upstreamResp.headers);
      bypassHeaders.set('X-CinePulse-Edge', 'BYPASS-EMPTY');
      return new Response(upstreamResp.body, { status: 200, headers: bypassHeaders });
    }
    return upstreamResp;
  }

  return forwardToOrigin(request, url, originUrl);
}

async function forwardToOrigin(request, url, originUrl) {
  const target = `${originUrl}${url.pathname}${url.search}`;
  const fwdHeaders = new Headers(request.headers);
  fwdHeaders.set('X-Forwarded-Host', url.host);
  fwdHeaders.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
  fwdHeaders.delete('host');

  const init = {
    method: request.method,
    headers: fwdHeaders,
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  const upstream = await fetch(target, init);
  const respHeaders = new Headers(upstream.headers);
  respHeaders.set('X-CinePulse-Edge', 'PASS');
  if (url.pathname.startsWith('/api/')) {
    respHeaders.set('Access-Control-Allow-Origin', '*');
  }
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: respHeaders,
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const originUrl = String(env.ORIGIN_URL || DEFAULT_ORIGIN_URL || '')
      .trim()
      .replace(/\/+$/, '');
    const secret = String(env.CF_WORKER_SECRET || '').trim();

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    if (url.pathname === '/health' || url.pathname === '/edge-health') {
      return jsonResp({
        ok: true,
        service: 'CinePulse Cloudflare Edge Worker',
        originConfigured: Boolean(originUrl),
        signedStreamMode: Boolean(secret),
        timestamp: Date.now(),
      });
    }

    if (url.pathname === '/stream' || url.pathname === '/stream.mp4') {
      return handleStreamProxy(request, url, secret);
    }

    if (url.pathname === '/sub' || url.pathname === '/subtitle') {
      return handleSubtitleProxy(request, url, secret);
    }

    return handleApiGateway(request, url, originUrl, ctx);
  },
};
