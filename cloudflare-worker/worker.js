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
  'movielinkbd.cx',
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

// Read-heavy /api/v1/* endpoints eligible for Cloudflare Edge + L1 Isolate caching (in seconds)
const EDGE_CACHE_TTL_SECONDS = {
  '/api/v1/home': 900,
  '/api/v1/trending': 900,
  '/api/v1/ranking': 900,
  '/api/v1/categories': 3600,
  '/api/v1/hot-search': 900,
  '/api/v1/filter-options': 3600,
  '/api/v1/bottom-tabs': 3600,
  '/api/v1/app-info': 3600,
  '/api/v1/upcoming': 900,
  '/api/v1/updates-24h': 600,
  '/api/v1/catalog': 600,
  '/api/v1/search': 600,
  '/api/v1/suggest': 600,
  '/api/v1/filter': 600,
  '/api/v1/platform': 600,
  '/api/v1/details': 600,
  '/api/v1/stream': 300,
  '/api/v1/captions': 1800,
  '/api/v1/related': 900,
  '/api/v1/reels': 600,
  '/api/v1/sports/matches': 120,
  '/api/v1/sports/leagues': 1800,
};

// Routes whose JSON may include client-scoped proxyUrl tokens — cache per API key hash so keys never leak across clients
const PER_KEY_CACHE_ROUTES = new Set(['/api/v1/details', '/api/v1/stream']);

// L1 In-Memory Isolate Cache (CRITICAL on *.workers.dev where Cloudflare's `caches.default` is a no-op!)
// Cuts Vercel/Origin invocations & Fluid Active CPU by 85-95% even without a custom Cloudflare domain.
const AUTH_MEM_CACHE = new Map(); // keyHash -> { ok: boolean, expiresAt: number }
const API_MEM_CACHE = new Map(); // cacheKey -> { body: string, contentType: string, expiresAt: number, size: number }
const AUTH_CACHE_TTL_SEC = 300; // 5 minutes
const MAX_API_MEM_ENTRIES = 120;
const MAX_API_MEM_ENTRY_BYTES = 512 * 1024; // 512 KB cap per cached JSON entry
let apiMemTotalBytes = 0;
const MAX_API_MEM_TOTAL_BYTES = 14 * 1024 * 1024; // 14 MB total cap inside Worker isolate

function getApiMemCache(key) {
  const hit = API_MEM_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    API_MEM_CACHE.delete(key);
    apiMemTotalBytes = Math.max(0, apiMemTotalBytes - hit.size);
    return null;
  }
  // Refresh LRU order
  API_MEM_CACHE.delete(key);
  API_MEM_CACHE.set(key, hit);
  return hit;
}

function setApiMemCache(key, body, contentType, ttlSec) {
  if (!body || body.length > MAX_API_MEM_ENTRY_BYTES) return;
  const size = body.length;
  const existing = API_MEM_CACHE.get(key);
  if (existing) {
    API_MEM_CACHE.delete(key);
    apiMemTotalBytes = Math.max(0, apiMemTotalBytes - existing.size);
  }
  while (
    (API_MEM_CACHE.size >= MAX_API_MEM_ENTRIES || apiMemTotalBytes + size > MAX_API_MEM_TOTAL_BYTES) &&
    API_MEM_CACHE.size > 0
  ) {
    const oldestKey = API_MEM_CACHE.keys().next().value;
    const oldest = API_MEM_CACHE.get(oldestKey);
    API_MEM_CACHE.delete(oldestKey);
    if (oldest) apiMemTotalBytes = Math.max(0, apiMemTotalBytes - oldest.size);
  }
  API_MEM_CACHE.set(key, {
    body,
    contentType: contentType || 'application/json; charset=utf-8',
    expiresAt: Date.now() + ttlSec * 1000,
    size,
  });
  apiMemTotalBytes += size;
}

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
  const now = Date.now();

  // 1. L1 Isolate Memory Cache (works on *.workers.dev AND custom domains — 0ms, 0 origin calls!)
  const memAuth = AUTH_MEM_CACHE.get(keyHash);
  if (memAuth && now < memAuth.expiresAt) {
    return { valid: memAuth.ok, keyHash };
  }

  // 2. L2 Cloudflare Cache API (active on custom domains)
  const authCacheUrl = new Request(`https://cinepulse-edge-auth.internal/k/${keyHash}`, {
    method: 'GET',
  });
  const cache = caches.default;
  const cachedAuth = await cache.match(authCacheUrl);
  if (cachedAuth) {
    const ok = cachedAuth.status === 200;
    if (AUTH_MEM_CACHE.size > 500) AUTH_MEM_CACHE.clear();
    AUTH_MEM_CACHE.set(keyHash, { ok, expiresAt: now + AUTH_CACHE_TTL_SEC * 1000 });
    return { valid: ok, keyHash };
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
    if (AUTH_MEM_CACHE.size > 500) AUTH_MEM_CACHE.clear();
    AUTH_MEM_CACHE.set(keyHash, { ok: true, expiresAt: now + AUTH_CACHE_TTL_SEC * 1000 });
    const okMarker = new Response('ok', {
      status: 200,
      headers: { 'Cache-Control': `public, max-age=${AUTH_CACHE_TTL_SEC}` },
    });
    ctx.waitUntil(cache.put(authCacheUrl, okMarker));
    return { valid: true, keyHash };
  }
  return { valid: false, keyHash };
}

function buildCanonicalApiCacheKeyString(url, keyHash) {
  const cleanParams = new URLSearchParams();
  const entries = Array.from(url.searchParams.entries())
    .filter(([k]) => !['apikey', 'api_key'].includes(k.toLowerCase()))
    .sort(([a], [b]) => a.localeCompare(b));
  for (const [k, v] of entries) cleanParams.append(k, v);
  const qs = cleanParams.toString();
  const scope = PER_KEY_CACHE_ROUTES.has(url.pathname) ? `k/${keyHash.slice(0, 16)}/` : '';
  return `https://cinepulse-edge-cache.internal/${scope}${url.pathname.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
}

async function handleApiGateway(request, url, originUrl, ctx) {
  if (!originUrl) {
    return jsonResp(
      {
        ok: false,
        error:
          'ORIGIN_URL variable is not set on this Cloudflare Worker. Set ORIGIN_URL to your Vercel/server URL (e.g. https://okay-57zk-swart.vercel.app).',
      },
      503
    );
  }

  const ttlSec = request.method === 'GET' ? EDGE_CACHE_TTL_SECONDS[url.pathname] || 0 : 0;

  // Smart authenticated L1 Isolate + L2 Edge Caching for read-heavy /api/v1/* GET routes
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

    const authCheck = await verifyKeyWithEdgeCache(apiKey, originUrl, request, ctx);
    if (!authCheck.valid) {
      // Forward once to origin so client receives exact quota/expiry error message
      return forwardToOrigin(request, url, originUrl);
    }

    const cacheKeyStr = buildCanonicalApiCacheKeyString(url, authCheck.keyHash);

    // 1. Check L1 Isolate Memory Cache FIRST (works 100% on *.workers.dev — 0ms, 0 Vercel CPU!)
    const memHit = getApiMemCache(cacheKeyStr);
    if (memHit) {
      return new Response(memHit.body, {
        status: 200,
        headers: corsHeaders({
          'Content-Type': memHit.contentType,
          'Cache-Control': `public, max-age=${ttlSec}`,
          'X-CinePulse-Edge': 'HIT-MEM',
        }),
      });
    }

    // 2. Check L2 Cloudflare Cache API (active on custom domains)
    const cache = caches.default;
    const cacheKey = new Request(cacheKeyStr, { method: 'GET' });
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
      const contentType = upstreamResp.headers.get('content-type') || 'application/json; charset=utf-8';
      const bodyText = await upstreamResp.text();
      // Store in L1 Isolate Memory Cache (works on *.workers.dev!)
      setApiMemCache(cacheKeyStr, bodyText, contentType, ttlSec);

      const cacheHeaders = new Headers(upstreamResp.headers);
      cacheHeaders.set('Cache-Control', `public, max-age=${ttlSec}`);
      cacheHeaders.set('X-CinePulse-Edge', 'MISS');
      ctx.waitUntil(
        cache.put(cacheKey, new Response(bodyText, { status: 200, headers: cacheHeaders }))
      );
      return new Response(bodyText, { status: 200, headers: cacheHeaders });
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
