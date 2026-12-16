import crypto from 'crypto';
import type { Express, NextFunction, Request, Response } from 'express';
import { SUBSCRIPTION_PLANS, type SubscriptionPlan, type ZeroBloatApiKeyStore } from './apiKeyStore.ts';
import { renderAdminPortalHtml } from './adminDashboardHtml.ts';
import { renderClientTesterHtml } from './clientTesterHtml.ts';
import { buildCloudflareEdgeUrl, isCloudflareEdgeEnabled } from './cloudflareEdge.ts';
import { computeShieldSignature } from '../src/utils/securityShield.ts';
import type { MovieCardItem, MovieDetailData, StreamSource, DirectDownloadButton } from '../src/types/cinema.ts';

export const MB_PRIMARY_API = 'https://h5-api.aoneroom.com';
export const MB_LATEST_WEB = 'https://moviebox01.com';
export const MB_CLASSIC_WEB = 'https://movie-box.co';
export const MB_THEMOVIEBOX_WEB = 'https://themoviebox.xyz';
export const MB_SPORTS_API = 'https://h5-sport-api.aoneroom.com';

const MB_API_HOSTS = [MB_PRIMARY_API, MB_LATEST_WEB, MB_CLASSIC_WEB, MB_THEMOVIEBOX_WEB];

const ALLOWED_MB_LANGS = new Set([
  'en', 'hi', 'ar', 'fr', 'id', 'ur', 'fil', 'bn', 'es', 'pt', 'ru', 'tr', 'vi', 'th', 'zh',
]);

function resolveRequestLang(req: Request): string {
  const raw = String(req.query.lang || req.headers['x-request-lang'] || 'en').trim().toLowerCase();
  return ALLOWED_MB_LANGS.has(raw) ? raw : 'en';
}

const MLBD_OTT_PLATFORMS = [
  { slug: 'chorki', name: 'Chorki', path: '/ott/chorki' },
  { slug: 'hoichoi', name: 'Hoichoi', path: '/ott/hoichoi' },
  { slug: 'bongo', name: 'Bongo', path: '/ott/bongo' },
  { slug: 'deepto', name: 'DeeptoPlay', path: '/ott/deepto' },
  { slug: 'iscreen', name: 'iScreen', path: '/ott/iscreen' },
  { slug: 'netflix', name: 'Netflix', path: '/ott/netflix' },
  { slug: 'prime', name: 'Prime Video', path: '/ott/prime' },
  { slug: 'jiohotstar', name: 'JioHotstar', path: '/ott/jiohotstar' },
  { slug: 'zee5', name: 'ZEE5', path: '/ott/zee5' },
  { slug: 'sonyliv', name: 'SonyLIV', path: '/ott/sonyliv' },
  { slug: 'mxplayer', name: 'MX Player', path: '/ott/mxplayer' },
  { slug: 'crunchyroll', name: 'Crunchyroll', path: '/ott/crunchyroll' },
  { slug: 'disney', name: 'Disney+', path: '/ott/disney' },
  { slug: 'hbomax', name: 'HBO Max', path: '/ott/hbomax' },
  { slug: 'hulu', name: 'Hulu', path: '/ott/hulu' },
  { slug: 'paramount', name: 'Paramount+', path: '/ott/paramount' },
  { slug: 'viki', name: 'Rakuten Viki', path: '/ott/viki' },
];

const MLBD_COLLECTIONS = [
  { slug: 'bangla-web-series', name: 'Bangla Web Series', path: '/collection/bangla-web-series' },
  { slug: 'best-bangla-dubbed-movies', name: 'Best Bangla Dubbed Movies', path: '/collection/best-bangla-dubbed-movies' },
  { slug: 'best-of-2025', name: 'Best of 2025', path: '/collection/best-of-2025' },
  { slug: 'mcu-marvel-cinematic-universe', name: 'MCU (Marvel Cinematic Universe)', path: '/collection/mcu-marvel-cinematic-universe' },
  { slug: 'dc-universe-dceu-dcu', name: 'DC Universe (DCEU / DCU)', path: '/collection/dc-universe-dceu-dcu' },
  { slug: 'south-indian-blockbusters', name: 'South Indian Blockbusters', path: '/collection/south-indian-blockbusters' },
  { slug: 'korean-drama-must-watch', name: 'Korean Drama Must Watch', path: '/collection/korean-drama-must-watch' },
  { slug: 'top-rated-hindi-dubbed-action', name: 'Top Rated Hindi Dubbed Action', path: '/collection/top-rated-hindi-dubbed-action' },
  { slug: 'horror-night', name: 'Horror Night', path: '/collection/horror-night' },
  { slug: 'thriller-mystery', name: 'Thriller & Mystery', path: '/collection/thriller-mystery' },
  { slug: 'family-animation', name: 'Family & Animation', path: '/collection/family-animation' },
  { slug: 'romantic-movies', name: 'Romantic Movies', path: '/collection/romantic-movies' },
  { slug: 'shah-rukh-khan-collection', name: 'Shah Rukh Khan Collection', path: '/collection/shah-rukh-khan-collection' },
  { slug: 'salman-khan-collection', name: 'Salman Khan Collection', path: '/collection/salman-khan-collection' },
];

const MLBD_LANGUAGES = [
  'bangla', 'bangla-dubbed', 'hindi', 'hindi-dubbed', 'dual-audio', 'english',
  'tamil', 'telugu', 'malayalam', 'kannada', 'korean', 'japanese', 'chinese',
  'indonesian', 'turkish', 'spanish', 'french', 'german', 'italian', 'portuguese',
  'punjabi', 'marathi', 'gujrati', 'malaysian', 'vietnamese', 'others',
];

const MLBD_GENRES = [
  'action', 'adventure', 'animation', 'biographical', 'comedy', 'crime',
  'documentary', 'drama', 'family', 'fantasy', 'historical', 'horror',
  'music', 'musical', 'mystery', 'romance', 'sci-fi', 'sports',
  'superhero', 'survival', 'suspense', 'thriller', 'war',
];

const MLBD_FILTER_OPTIONS = {
  categories: ['movies', 'series', 'kdrama', 'anime', 'bollywood', 'hollywood', 'south'],
  genres: [
    'action', 'adventure', 'animation', 'comedy', 'crime', 'documentary', 'drama',
    'family', 'fantasy', 'history', 'horror', 'music', 'mystery', 'romance',
    'scifi', 'thriller', 'war', 'western', 'sport', 'biography',
  ],
  languages: [
    'bangla', 'hindi', 'hindidub', 'dual', 'english', 'korean',
    'japanese', 'chinese', 'tamil', 'telugu', 'malayalam',
  ],
};

const MB_RANKING_PRESETS: Record<string, string> = {
  top: '872031290915189720',
  trending: '872031290915189720',
  movies: 'filter:movies',
  hollywood: 'filter:hollywood',
  action: '7269188813871016696',
  series: 'filter:series',
  anime: 'filter:anime',
  animation: 'filter:animation',
  kdrama: 'filter:kdrama',
  bollywood: 'filter:bollywood',
};

interface RankingFilterSpec {
  title: string;
  body: Record<string, unknown>;
  mlbdPath: string;
}

const MB_RANKING_FILTER_SPECS: Record<string, RankingFilterSpec> = {
  movies: {
    title: 'Top Movies',
    body: { channelId: 1, sort: 'Hottest' },
    mlbdPath: '/type/movies',
  },
  hollywood: {
    title: 'Top Hollywood Movies',
    body: { channelId: 1, country: 'United States', sort: 'Hottest' },
    mlbdPath: '/language/english',
  },
  series: {
    title: 'Top TV Series',
    body: { channelId: 2, sort: 'Hottest' },
    mlbdPath: '/type/series',
  },
  anime: {
    title: 'Top Anime',
    body: { channelId: 1006, country: 'Japan', sort: 'Hottest' },
    mlbdPath: '/anime',
  },
  animation: {
    title: 'Top Animation',
    body: { channelId: 1006, sort: 'Hottest' },
    mlbdPath: '/genre/animation',
  },
  action: {
    title: 'Top Action Movies',
    body: { channelId: 1, genre: 'Action', sort: 'Hottest' },
    mlbdPath: '/genre/action',
  },
  kdrama: {
    title: 'Top K-Drama',
    body: { channelId: 2, country: 'Korea', sort: 'Hottest' },
    mlbdPath: '/drama',
  },
  bollywood: {
    title: 'Top Bollywood Movies',
    body: { channelId: 1, country: 'India', sort: 'Hottest' },
    mlbdPath: '/bollywood',
  },
};

const UA_DESKTOP =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface BoundedCacheItem<T> {
  data: T;
  expiresAt: number;
  staleUntil: number;
}

class BoundedTtlCache<T> {
  private map = new Map<string, BoundedCacheItem<T>>();
  private readonly maxEntries: number;
  constructor(maxEntries: number) {
    this.maxEntries = maxEntries;
  }

  get(key: string): T | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt <= Date.now()) {
      if (hit.staleUntil <= Date.now()) this.map.delete(key);
      return undefined;
    }
    return hit.data;
  }

  getWithStale(key: string): { data: T; isStale: boolean } | undefined {
    const hit = this.map.get(key);
    if (!hit) return undefined;
    const now = Date.now();
    if (hit.staleUntil <= now) {
      this.map.delete(key);
      return undefined;
    }
    return { data: hit.data, isStale: hit.expiresAt <= now };
  }

  set(key: string, data: T, ttlMs: number, staleGraceMs?: number): void {
    if (this.map.size >= this.maxEntries && !this.map.has(key)) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
    const now = Date.now();
    const grace = staleGraceMs ?? Math.max(ttlMs * 3, 15 * 60_000);
    this.map.set(key, { data, expiresAt: now + ttlMs, staleUntil: now + ttlMs + grace });
  }

  size(): number {
    return this.map.size;
  }

  sweepExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.map.entries()) {
      if (!entry || entry.staleUntil <= now) {
        this.map.delete(key);
      }
    }
  }
}

type GeoRegionKey = 'bd' | 'in' | 'global';

const GEO_REGION_PRESETS: Record<GeoRegionKey, { label: string; ip?: string; timezone: string; country?: string }> = {
  bd: { label: 'bangladesh', ip: '103.106.238.10', timezone: 'Asia/Dhaka', country: 'BD' },
  in: { label: 'india', ip: '103.21.124.10', timezone: 'Asia/Kolkata', country: 'IN' },
  global: { label: 'global', timezone: 'UTC' },
};

function resolveRequestGeoRegion(req: Request): GeoRegionKey {
  const raw = String(req.query.region || '').trim().toLowerCase();
  if (String(req.query.raw || '').trim() === '1' || raw === 'global' || raw === 'all' || raw === 'raw') {
    return 'global';
  }
  if (raw === 'in' || raw === 'india') return 'in';
  // Default to official Bangladesh (Dhaka) MovieBox feed (BD Banner, Cinema, Top Series, Bollywood, South Indian, Bengali Short TV)
  return 'bd';
}

export interface UnifiedApiBridge {
  getActiveMlbdOrigin: () => string;
  discoverMlbdOrigin: (force?: boolean) => Promise<string>;
  fetchMlbdCatalog: (category: string, page: number, search: string) => Promise<{ items: MovieCardItem[]; maxPage: number }>;
  fetchMlbdFilter?: (params: {
    cats?: string[];
    genres?: string[];
    langs?: string[];
    years?: string[];
    page?: number;
  }) => Promise<{ items: MovieCardItem[]; maxPage: number; appliedPath: string }>;
  fetchMlbdDetail: (pathStr: string, titleHint?: string) => Promise<MovieDetailData | null>;
  resolveMlbdDirectStreams?: (sources: StreamSource[], refererPath: string) => Promise<StreamSource[]>;
  fetchMbCatalog: (category: string, page: number, search: string) => Promise<{ items: MovieCardItem[]; maxPage: number }>;
  fetchMbDetail: (mbPath: string) => Promise<MovieDetailData>;
  fetchMbPlayStreams: (
    subjectId: string,
    detailPath: string,
    se: number,
    ep: number,
    title: string,
    lang: string,
    cookieHeader: string
  ) => Promise<{ sources: StreamSource[]; buttons: DirectDownloadButton[]; streamId?: string }>;
  resolveImdbId: (title: string, year: string, isSeries: boolean) => Promise<string>;
  resolveTmdbId?: (imdbId: string, isSeries: boolean) => Promise<string>;
  buildEmbedBackups: (imdbId: string, se: number, ep: number, title: string, lang: string) => StreamSource[];
  buildAdFreeEmbeds?: (
    imdbId: string,
    tmdbId: string,
    se: number,
    ep: number
  ) => Array<{
    name: string;
    url: string;
    type: 'iframe';
    format: 'iframe';
    adFree: boolean;
    sandbox: string;
    referrerPolicy: string;
    iframeHtml: string;
  }>;
  normalizeCards: (items: MovieCardItem[]) => MovieCardItem[];
  encodeGatewayUrl?: (rawUrl: string) => string;
  prewarmStreamUrl?: (rawUrl: string) => void;
  decodeGatewayUrl?: (maybeProxiedUrl: string) => string;
  getTelegramBotStatus?: () => Record<string, unknown>;
  syncTelegramWebhook?: () => Promise<{ ok: boolean; mode: string; detail: string }>;
}

export function generateMovieBoxClientToken(clockOffsetSec = 0): string {
  const ts = Math.floor(Date.now() / 1000) + Math.trunc(clockOffsetSec);
  const rev = String(ts).split('').reverse().join('');
  const hash = crypto.createHash('md5').update(rev).digest('hex');
  return `${ts},${hash}`;
}

export function mountUnifiedApiV1AndAdmin(
  app: Express,
  keyStore: ZeroBloatApiKeyStore,
  bridge: UnifiedApiBridge
) {
  const v1Cache = new BoundedTtlCache<unknown>(100);
  if (!process.env.VERCEL) {
    setInterval(() => {
      v1Cache.sweepExpired();
    }, 60_000).unref();
  }
  const inFlightUpstream = new Map<string, Promise<{ ok: boolean; status: number; host: string; data: unknown }>>();
  let cachedJwtToken = '';
  let cachedJwtCookie = '';
  let jwtExpiresAt = 0;
  let serverClockOffsetSec = 0;
  let inFlightJwtPromise: Promise<{ token: string; cookie: string }> | null = null;

  async function ensureMovieBoxJwt(force = false): Promise<{ token: string; cookie: string }> {
    if (!force && cachedJwtToken && jwtExpiresAt > Date.now()) {
      return { token: cachedJwtToken, cookie: cachedJwtCookie };
    }
    if (!force && inFlightJwtPromise) {
      return inFlightJwtPromise;
    }
    const task = (async () => {
      for (const host of MB_API_HOSTS) {
        try {
          const res = await fetch(`${host}/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox`, {
            headers: {
              'User-Agent': UA_DESKTOP,
              Accept: 'application/json',
              Referer: `${MB_LATEST_WEB}/`,
              'X-Forwarded-For': GEO_REGION_PRESETS.bd.ip!,
              'X-Real-IP': GEO_REGION_PRESETS.bd.ip!,
              'X-Client-Info': JSON.stringify({ timezone: 'Asia/Dhaka', country: 'BD' }),
              'X-Vip-Restrict': '0',
              'X-No-High-Risk-Restrict': '1',
              'X-Request-Lang': 'en',
            },
            signal: AbortSignal.timeout(4000),
          });
          const serverDateHdr = res.headers.get('date');
          if (serverDateHdr) {
            const parsedMs = Date.parse(serverDateHdr);
            if (Number.isFinite(parsedMs)) {
              serverClockOffsetSec = Math.round((parsedMs - Date.now()) / 1000);
            }
          }
          const getSetCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
          const cookies = typeof getSetCookie === 'function' ? getSetCookie.call(res.headers) : [];
          const cookieStr = cookies.map((c) => c.split(';')[0]).join('; ');
          const tokenFromCookie = cookieStr.match(/token=([^;]+)/)?.[1] || '';

          let tokenFromHeader = '';
          const xUser = res.headers.get('x-user') || res.headers.get('x-user-info') || '';
          if (xUser) {
            try {
              const parsed = JSON.parse(xUser) as { token?: string };
              tokenFromHeader = parsed.token || '';
            } catch {
              // ignore non-json header
            }
          }
          const resolved = tokenFromHeader || tokenFromCookie;
          if (resolved) {
            cachedJwtToken = resolved;
            cachedJwtCookie = cookieStr || `token=${resolved}`;
            jwtExpiresAt = Date.now() + 90 * 60_000;
            return { token: cachedJwtToken, cookie: cachedJwtCookie };
          }
        } catch {
          // try next host
        }
      }
      return { token: cachedJwtToken, cookie: cachedJwtCookie };
    })();

    inFlightJwtPromise = task;
    try {
      return await task;
    } finally {
      inFlightJwtPromise = null;
    }
  }

  async function callMovieBoxUpstream(
    pathWithQuery: string,
    opts?: {
      method?: 'GET' | 'POST';
      body?: Record<string, unknown>;
      sports?: boolean;
      referer?: string;
      requireJwt?: boolean;
      cacheTtlMs?: number;
      cacheKey?: string;
      lang?: string;
      region?: GeoRegionKey;
    }
  ): Promise<{ ok: boolean; status: number; host: string; data: unknown }> {
    const reqLang = opts?.lang && ALLOWED_MB_LANGS.has(opts.lang) ? opts.lang : 'en';
    const geoKey: GeoRegionKey = opts?.region || 'bd';
    const geo = GEO_REGION_PRESETS[geoKey];
    const cacheKey = opts?.cacheKey ? `${opts.cacheKey}:lang=${reqLang}:reg=${geoKey}` : undefined;

    const executeFetch = async (): Promise<{ ok: boolean; status: number; host: string; data: unknown }> => {
      const hosts = opts?.sports ? [MB_SPORTS_API] : MB_API_HOSTS;
      const jwt = opts?.sports
        ? { token: '', cookie: '' }
        : opts?.requireJwt
          ? await ensureMovieBoxJwt(false)
          : { token: cachedJwtToken, cookie: cachedJwtCookie };

      let lastStatus = 502;
      let lastData: unknown = { code: 502, message: 'Upstream unreachable' };
      let lastHost = hosts[0];

      for (let hIdx = 0; hIdx < hosts.length; hIdx++) {
        const host = hosts[hIdx];
        lastHost = host;
        try {
          const clientInfo: Record<string, string> = { timezone: geo.timezone };
          if (geo.country) clientInfo.country = geo.country;
          const headers: Record<string, string> = {
            'User-Agent': UA_DESKTOP,
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Referer: opts?.referer || `${MB_LATEST_WEB}/`,
            'X-Client-Info': JSON.stringify(clientInfo),
            'X-Vip-Restrict': '0',
            'X-No-High-Risk-Restrict': '1',
            'X-Request-Lang': reqLang,
          };
          if (geo.ip && !opts?.sports) {
            headers['X-Forwarded-For'] = geo.ip;
            headers['X-Real-IP'] = geo.ip;
          }
          if (!opts?.requireJwt && !opts?.sports) {
            headers['X-Client-Token'] = generateMovieBoxClientToken(serverClockOffsetSec);
          }
          if (!opts?.sports && jwt.token) {
            headers.Authorization = `Bearer ${jwt.token}`;
            headers['x-token'] = jwt.token;
          }
          if (!opts?.sports && jwt.cookie) {
            headers.Cookie = jwt.cookie;
          }

          const timeoutMs = hIdx === 0 ? 4500 : 5000;
          const res = await fetch(`${host}${pathWithQuery}`, {
            method: opts?.method || 'GET',
            headers,
            body: opts?.body ? JSON.stringify(opts.body) : undefined,
            signal: AbortSignal.timeout(timeoutMs),
          });
          lastStatus = res.status;
          const json = (await res.json()) as { code?: number; data?: unknown };
          lastData = json;

          // If JWT expired or token rejected, refresh once and retry immediately without stale X-Client-Token
          if (res.status === 400 || json.code === 400) {
            const fresh = await ensureMovieBoxJwt(true);
            delete headers['X-Client-Token'];
            if (fresh.token) {
              headers.Authorization = `Bearer ${fresh.token}`;
              headers['x-token'] = fresh.token;
              headers.Cookie = fresh.cookie;
            }
            const retry = await fetch(`${host}${pathWithQuery}`, {
              method: opts?.method || 'GET',
              headers,
              body: opts?.body ? JSON.stringify(opts.body) : undefined,
              signal: AbortSignal.timeout(5000),
            });
            lastStatus = retry.status;
            const retryJson = (await retry.json()) as { code?: number; data?: unknown };
            lastData = retryJson;
            if (retry.ok && (retryJson.code === 0 || retryJson.code === undefined)) {
              const payload = retryJson.data ?? retryJson;
              if (cacheKey && opts?.cacheTtlMs) v1Cache.set(cacheKey, payload, opts.cacheTtlMs);
              return { ok: true, status: 200, host, data: payload };
            }
          }

          if (res.ok && (json.code === 0 || json.code === undefined)) {
            const payload = json.data ?? json;
            if (cacheKey && opts?.cacheTtlMs) v1Cache.set(cacheKey, payload, opts.cacheTtlMs);
            return { ok: true, status: 200, host, data: payload };
          }
        } catch (err) {
          lastData = { error: (err as Error)?.message || 'Network timeout' };
        }
      }

      return { ok: false, status: lastStatus, host: lastHost, data: lastData };
    };

    // Stale-While-Revalidate + In-Flight Deduplication: return warm cache in 0ms while refreshing silently!
    if (cacheKey) {
      const hit = v1Cache.getWithStale(cacheKey);
      if (hit) {
        if (hit.isStale && !inFlightUpstream.has(cacheKey)) {
          const bgRefresh = executeFetch().finally(() => {
            inFlightUpstream.delete(cacheKey);
          });
          inFlightUpstream.set(cacheKey, bgRefresh);
        }
        return { ok: true, status: 200, host: hit.isStale ? 'ram-swr' : 'ram-cache', data: hit.data };
      }

      const existing = inFlightUpstream.get(cacheKey);
      if (existing) {
        return existing;
      }

      const promise = executeFetch().finally(() => {
        inFlightUpstream.delete(cacheKey);
      });
      inFlightUpstream.set(cacheKey, promise);
      return promise;
    }

    return executeFetch();
  }

  function extractOriginHost(req: Request): string {
    const raw = String(req.headers.origin || req.headers.referer || '').trim();
    if (!raw) return '';
    try {
      return new URL(raw).hostname.toLowerCase();
    } catch {
      return '';
    }
  }

  function getPublicApiOrigin(req: Request): string {
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const isLocalHost = /^(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(reqHost);
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim().toLowerCase();
    // Force HTTPS for public domains behind Cloudflare Tunnel/reverse proxies so HTTPS websites never hit Mixed Content blocks
    const reqProto = !isLocalHost ? 'https' : rawProto === 'https' ? 'https' : 'http';
    if (reqHost && !isLocalHost) {
      return `${reqProto}://${reqHost}`.replace(/\/+$/, '');
    }
    const hfSpaceUrl = process.env.SPACE_HOST
      ? `https://${String(process.env.SPACE_HOST).trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`
      : '';
    const vercelHost = String(
      process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || ''
    )
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '');
    const vercelUrl = vercelHost ? `https://${vercelHost}` : '';
    const envOrigin = (
      process.env.APP_URL ||
      process.env.RENDER_EXTERNAL_URL ||
      hfSpaceUrl ||
      vercelUrl ||
      ''
    )
      .trim()
      .replace(/\/+$/, '');
    if (envOrigin.startsWith('https://')) return envOrigin;
    return reqHost ? `${reqProto}://${reqHost}`.replace(/\/+$/, '') : '';
  }

  function buildStreamPlaybackHeaders(
    directUrl: string,
    sourceHint?: 'moviebox' | 'movielinkbd'
  ): Record<string, string> {
    const isMlbd =
      sourceHint === 'movielinkbd' ||
      /workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(directUrl || '');
    if (isMlbd) {
      const mlbdOrigin = bridge.getActiveMlbdOrigin();
      return {
        Referer: `${mlbdOrigin}/`,
        Origin: mlbdOrigin,
        'User-Agent': UA_DESKTOP,
      };
    }
    return {
      Referer: `${MB_CLASSIC_WEB}/`,
      Origin: MB_CLASSIC_WEB,
      'User-Agent': UA_DESKTOP,
    };
  }

  function isMlbdHtmlDownloadPageUrl(url: string): boolean {
    if (!url) return false;
    return /movielinkbd\.[a-z]{2,6}\/file\//i.test(url) || /^\/file\//i.test(url);
  }

  function isDirectMediaFileUrl(url: string): boolean {
    if (!url || !/^https?:\/\//i.test(url)) return false;
    if (isMlbdHtmlDownloadPageUrl(url)) return false;
    return (
      /\.(mp4|m3u8|mkv|webm|m4v)(\?|$)/i.test(url) ||
      /fsl\.movielink\.tv\/d\/|fsldownload\.com\/|bcdnxw\.|pbcdnw\.|aoneroom\.com|hakunaymatata\.com/i.test(url)
    );
  }

  function isDirectPlayableMediaSource(src: StreamSource, resolvedUrl: string): boolean {
    if (!resolvedUrl) return false;
    if (src.type === 'iframe') return false;
    if (isMlbdHtmlDownloadPageUrl(resolvedUrl)) return false;
    if (
      /vidsrc|2embed|multiembed|autoembed|superembed|embed\.su|smashy|vidlink\.pro|moviesapi|videasy|embed\//i.test(
        resolvedUrl
      )
    ) {
      return false;
    }
    return (
      src.type === 'mp4' ||
      src.type === 'hls' ||
      src.type === 'mkv' ||
      /\.(mp4|m3u8|mkv|webm)(\?|$)/i.test(resolvedUrl) ||
      /fsl\.movielink\.tv\/d\/|fsldownload\.com\//i.test(resolvedUrl) ||
      resolvedUrl.includes('/api/mb-stream') ||
      resolvedUrl.includes('/api/mb-ep-stream')
    );
  }

  function toClientPlayableUrl(
    rawOrProxied: string,
    apiOrigin: string,
    rawApiKey: string
  ): {
    url: string;
    proxyUrl?: string;
    resolveStreamUrl?: string;
    isDirectMedia?: boolean;
  } {
    const clean = (rawOrProxied || '').trim();
    if (!clean) return { url: '', isDirectMedia: false };

    const appendKey = (absUrl: string): string => {
      if (!rawApiKey) return absUrl;
      const sep = absUrl.includes('?') ? '&' : '?';
      return `${absUrl}${sep}api_key=${encodeURIComponent(rawApiKey)}`;
    };

    const buildProxyFromDirect = (directHttpUrl: string): string | undefined => {
      if (!/^https?:\/\//i.test(directHttpUrl)) return undefined;
      if (isMlbdHtmlDownloadPageUrl(directHttpUrl)) return undefined;
      const isHls = /\.m3u8(\?|$)/i.test(directHttpUrl);
      // Offload non-HLS direct video proxy traffic 100% to Cloudflare Worker when configured (0 bytes on Vercel/Render!)
      if (!isHls && isCloudflareEdgeEnabled()) {
        const cfUrl = buildCloudflareEdgeUrl(directHttpUrl, { kind: 'stream' });
        if (cfUrl) return cfUrl;
      }
      if (!apiOrigin || !bridge.encodeGatewayUrl) return undefined;
      const endpoint = isHls ? '/api/mb-stream' : '/api/mb-stream.mp4';
      const tok = bridge.encodeGatewayUrl(directHttpUrl);
      return appendKey(`${apiOrigin}${endpoint}?t=${encodeURIComponent(tok)}`);
    };

    if (/^https?:\/\//i.test(clean)) {
      const direct = isDirectMediaFileUrl(clean);
      return {
        url: clean,
        ...(direct ? { proxyUrl: buildProxyFromDirect(clean) } : {}),
        isDirectMedia: direct,
      };
    }

    const decodedDirect = bridge.decodeGatewayUrl ? bridge.decodeGatewayUrl(clean) : '';
    const absoluteProxy = apiOrigin && clean.startsWith('/') ? appendKey(`${apiOrigin}${clean}`) : clean;

    if (clean.startsWith('/api/mb-ep-stream')) {
      let resolveStreamUrl: string | undefined;
      try {
        const u = new URL(clean, 'http://localhost');
        const sid = u.searchParams.get('subjectId') || '';
        const dp = u.searchParams.get('detailPath') || 'movie';
        const se = u.searchParams.get('se') || '1';
        const ep = u.searchParams.get('ep') || '1';
        if (sid && apiOrigin) {
          resolveStreamUrl = appendKey(
            `${apiOrigin}/api/v1/stream?subjectId=${encodeURIComponent(sid)}&detailPath=${encodeURIComponent(dp)}&se=${encodeURIComponent(se)}&ep=${encodeURIComponent(ep)}`
          );
        }
      } catch {
        // ignore parse failure
      }
      return {
        url: absoluteProxy,
        proxyUrl: absoluteProxy,
        resolveStreamUrl,
        isDirectMedia: true,
      };
    }

    // If a /api/mb-stream.mp4 token wraps a MovieLinkBD /file/... resolver link, keep the /api/mb-stream.mp4 URL
    // (which resolves transparently to the real fsl.movielink.tv video on playback) rather than exposing the HTML page!
    if (decodedDirect && isMlbdHtmlDownloadPageUrl(decodedDirect)) {
      return {
        url: absoluteProxy,
        proxyUrl: absoluteProxy,
        isDirectMedia: true,
      };
    }

    if (decodedDirect && /^https?:\/\//i.test(decodedDirect)) {
      const cleanProxy = buildProxyFromDirect(decodedDirect) || absoluteProxy;
      return {
        url: decodedDirect,
        proxyUrl: cleanProxy,
        isDirectMedia: true,
      };
    }

    return { url: absoluteProxy, proxyUrl: absoluteProxy, isDirectMedia: false };
  }

  function mapClientSources(
    sources: StreamSource[],
    apiOrigin: string,
    rawApiKey: string,
    opts?: { directOnly?: boolean; sourceHint?: 'moviebox' | 'movielinkbd'; resolveStreamUrl?: string }
  ): Array<
    StreamSource & {
      format: 'mp4' | 'hls' | 'mkv' | 'iframe';
      headers: Record<string, string>;
      proxyHeaders: Record<string, string>;
      proxyUrl?: string;
      resolveStreamUrl?: string;
    }
  > {
    const directOnly = opts?.directOnly !== false;
    const mapped: Array<
      StreamSource & {
        format: 'mp4' | 'hls' | 'mkv' | 'iframe';
        headers: Record<string, string>;
        proxyHeaders: Record<string, string>;
        proxyUrl?: string;
        resolveStreamUrl?: string;
      }
    > = [];

    for (const src of sources || []) {
      const resolved = toClientPlayableUrl(src.url, apiOrigin, rawApiKey);
      const finalUrl = resolved.url || src.url;
      if (directOnly && !isDirectPlayableMediaSource(src, finalUrl)) {
        continue;
      }
      const isHls = src.type === 'hls' || /\.m3u8(\?|$)/i.test(finalUrl);
      const isMkv = src.type === 'mkv' || /\.mkv(\?|$)/i.test(finalUrl);
      const format: 'mp4' | 'hls' | 'mkv' | 'iframe' =
        src.type === 'iframe' ? 'iframe' : isHls ? 'hls' : isMkv ? 'mkv' : 'mp4';
      const resolvedDl = src.downloadUrl
        ? toClientPlayableUrl(src.downloadUrl, apiOrigin, rawApiKey).url
        : undefined;
      const isAlreadyProxy =
        finalUrl.includes('/api/mb-stream') || finalUrl.includes('/api/mb-ep-stream');
      const resolveUrl = resolved.resolveStreamUrl || opts?.resolveStreamUrl;
      mapped.push({
        ...src,
        type: format === 'iframe' ? 'iframe' : format,
        format,
        url: finalUrl,
        headers: isAlreadyProxy ? {} : buildStreamPlaybackHeaders(finalUrl, opts?.sourceHint),
        proxyHeaders: {},
        ...(resolved.proxyUrl ? { proxyUrl: resolved.proxyUrl } : {}),
        ...(resolveUrl ? { resolveStreamUrl: resolveUrl } : {}),
        ...(resolvedDl ? { downloadUrl: resolvedDl } : {}),
      });
    }
    return mapped;
  }

  function mapClientDownloadButtons(
    buttons: DirectDownloadButton[],
    apiOrigin: string,
    rawApiKey: string
  ): Array<DirectDownloadButton & { isDirectMedia: boolean; proxyUrl?: string; headers?: Record<string, string> }> {
    return (buttons || []).map((btn) => {
      const resolved = toClientPlayableUrl(btn.url, apiOrigin, rawApiKey);
      const finalUrl = resolved.url || btn.url;
      const isDirectMedia = Boolean(resolved.isDirectMedia) && !isMlbdHtmlDownloadPageUrl(finalUrl);
      // Only attach a download proxyUrl if it is offloaded to Cloudflare Worker Edge (0 bytes on Vercel/Render!)
      const edgeOnlyProxy =
        resolved.proxyUrl && resolved.proxyUrl.includes('workers.dev')
          ? resolved.proxyUrl
          : undefined;
      return {
        ...btn,
        url: finalUrl,
        isDirectMedia,
        ...(isDirectMedia && edgeOnlyProxy ? { proxyUrl: edgeOnlyProxy } : {}),
        ...(isDirectMedia ? { headers: buildStreamPlaybackHeaders(finalUrl) } : {}),
      };
    });
  }

  type SourceTag = 'moviebox' | 'movielinkbd';

  interface TaggedApiCard extends MovieCardItem {
    source: SourceTag;
    subjectId?: string;
    detailPath?: string;
    bannerImage?: string;
    year?: string;
    genre?: string;
    durationSec?: number;
  }

  const MUSIC_CLIP_TITLE_RX =
    /\b(?:lyrical|full\s*video\s*song|official\s*(?:music\s*)?video|video\s*song|audio\s*song|jukebox|dj\s*remix|\(remix\)|teaser\s*trailer|official\s*teaser|promo\s*song|theme\s*song|ost\s*video|status\s*video|ringtone)\b/i;

  function isMusicOrYoutubeJunk(title: string, durationSec: number, subjectType: number): boolean {
    if (subjectType === 6 || subjectType === 9) return true;
    const t = (title || '').trim();
    if (!t) return true;
    if (MUSIC_CLIP_TITLE_RX.test(t)) return true;
    // Pipe-heavy YouTube music/clip uploads (e.g. "Song | Movie | Actor | Singer | Label")
    const pipeCount = (t.match(/\|/g) || []).length;
    if (pipeCount >= 3 && (durationSec > 0 && durationSec < 1200)) return true;
    if (pipeCount >= 4) return true;
    if (subjectType === 1 && durationSec > 0 && durationSec < 600 && /\b(?:song|remix|ft\.|feat\.|official\s*video|teaser|trailer|shorts|reel)\b/i.test(t)) {
      return true;
    }
    return false;
  }

  function transliterateV1Query(raw: string): string {
    const trimmed = String(raw || '').trim();
    if (!trimmed || !/[\u0980-\u09FF]/.test(trimmed)) return trimmed;
    const phraseMap: Array<[RegExp, string]> = [
      [/গোপাল\s*ভাঁড়|গোপাল\s*ভার|গোপাল/gi, 'Gopal Bhar'],
      [/গোলমাল/gi, 'Golmaal'],
      [/তুফান/gi, 'Toofan'],
      [/বহুরূপী/gi, 'Bohurupi'],
      [/বরবাদ/gi, 'Borbaad'],
      [/তাণ্ডব|তান্ডব/gi, 'Taandob'],
      [/দাগি/gi, 'Daagi'],
      [/চক্কর/gi, 'Chokkor'],
      [/জংলি/gi, 'Jongli'],
      [/সুড়ঙ্গ|সুড়ঙ্গ|সুরঙ্গ/gi, 'Surongo'],
      [/প্রিয়তমা|প্রিয়তমা/gi, 'Priyotoma'],
      [/রাজকুমার/gi, 'Rajkumar'],
      [/দরদ/gi, 'Dorod'],
      [/হাওয়া|হাওয়া/gi, 'Hawa'],
      [/পরাণ|পরান/gi, 'Poran'],
      [/ব্যাচেলর\s*পয়েন্ট|ব্যাচেলর\s*পয়েন্ট/gi, 'Bachelor Point'],
      [/মির্জাপুর/gi, 'Mirzapur'],
      [/পঞ্চায়েত|পঞ্চায়েত/gi, 'Panchayat'],
      [/পুষ্পা/gi, 'Pushpa'],
      [/কেজিএফ/gi, 'KGF'],
      [/বাহুবলী/gi, 'Baahubali'],
      [/সালার/gi, 'Salaar'],
      [/কল্কি/gi, 'Kalki'],
      [/পাঠান/gi, 'Pathaan'],
      [/জওয়ান|জওয়ান/gi, 'Jawan'],
      [/অ্যানিম্যাল|এনিমেল/gi, 'Animal'],
      [/স্ত্রী/gi, 'Stree'],
      [/দৃশ্যম/gi, 'Drishyam'],
      [/স্কুইড\s*গেম/gi, 'Squid Game'],
      [/ওয়ান\s*পিস|ওয়ান\s*পিস/gi, 'One Piece'],
      [/নারুতো|নারুটো/gi, 'Naruto'],
      [/সোলো\s*লেভেলিং/gi, 'Solo Leveling'],
      [/ডেমন\s*স্লেয়ার|ডেমন\s*স্লেয়ার/gi, 'Demon Slayer'],
      [/ড্রাগন\s*বল/gi, 'Dragon Ball'],
      [/অ্যানিমে|এনিমে/gi, 'Anime'],
      [/হিন্দি/gi, 'Hindi'],
      [/বাংলা/gi, 'Bangla'],
      [/নাটক/gi, 'Natok'],
      [/মুভি|সিনেমা/gi, 'Movie'],
      [/সিরিজ/gi, 'Series'],
    ];
    let out = trimmed;
    for (const [rx, rep] of phraseMap) {
      out = out.replace(rx, ` ${rep} `);
    }
    if (/[\u0980-\u09FF]/.test(out)) {
      const charMap: Record<string, string> = {
        'অ': 'o', 'আ': 'a', 'ই': 'i', 'ঈ': 'i', 'উ': 'u', 'ঊ': 'u', 'ঋ': 'ri',
        'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou',
        'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
        'চ': 'ch', 'ছ': 'chh', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
        'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
        'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
        'প': 'p', 'ফ': 'ph', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
        'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh', 'স': 's', 'হ': 'h',
        'ড়': 'r', 'ড়': 'r', 'ঢ়': 'rh', 'ঢ়': 'rh', 'য়': 'y', 'য়': 'y', 'ৎ': 't',
        'ং': 'ng', 'ঃ': 'h', 'ঁ': '',
        'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri',
        'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou', '্': '', '়': '',
      };
      out = Array.from(out)
        .map((ch) => (charMap[ch] !== undefined ? charMap[ch] : ch))
        .join('');
    }
    return out.replace(/\s{2,}/g, ' ').trim() || trimmed;
  }

  const ADULT_GENRE_RX = /\b(?:erotic|adult|porn|pornographic|hentai|ecchi|18\+|xxx|softcore|nsfw|hot)\b/i;
  const ADULT_TEXT_RX =
    /\b(?:18\+|xxx|porn|erotic|softcore|hentai|ullu|kooku|altbalaji|fliz|hotshots|uncut\s*(?:18|hot|web)|sex\s+and\s+truth|kamakatha|desix|onlyfans|nude\s+scene|adult\s+only|bhabhi\s*uncut|charmsukh|gandii\s*baat|palang\s*tod|mastram|panty\s+the\s+animation)\b/i;

  function detectAdultContent(meta: {
    isPornographic?: unknown;
    isAdult?: unknown;
    title?: string;
    genre?: string;
    description?: string;
    path?: string;
  }): boolean {
    if (Boolean(meta.isPornographic) || Boolean(meta.isAdult)) return true;
    const p = String(meta.path || '').toLowerCase();
    if (p.includes('18plus') || p.includes('adult18')) return true;
    if (meta.genre && ADULT_GENRE_RX.test(meta.genre)) return true;
    if (meta.title && ADULT_TEXT_RX.test(meta.title)) return true;
    if (meta.description && /\b(?:erotic|pornograph|softcore|18\+|adult\s+film|explicit\s+sex)\b/i.test(meta.description)) {
      return true;
    }
    return false;
  }

  function shouldExcludeAdult(req: Request, _explicitCategory = ''): boolean {
    const rawExcl = String(req.query.excludeAdult ?? req.query.hideAdult ?? req.query.safe ?? '').trim().toLowerCase();
    const rawIncl = String(req.query.includeAdult ?? '').trim().toLowerCase();
    if (rawExcl === 'true' || rawExcl === '1' || rawExcl === 'yes') return true;
    if (rawExcl === 'false' || rawExcl === '0' || rawExcl === 'no') return false;
    if (rawIncl === 'true' || rawIncl === '1' || rawIncl === 'yes') return false;
    if (rawIncl === 'false' || rawIncl === '0' || rawIncl === 'no') return true;
    // Return ALL content including 18+ by default (clients can opt-in to ?excludeAdult=true if desired)
    return false;
  }

  function shouldFilterForeignRegional(req: Request): boolean {
    const region = String(req.query.region || '').trim().toLowerCase();
    const raw = String(req.query.raw || '').trim();
    if (region === 'global' || region === 'all' || region === 'raw' || raw === '1') return false;
    // Default to Bangladesh / South Asia MovieBox homepage (no Africa / Nollywood / Bet+ clutter)
    return true;
  }

  const IRRELEVANT_REGIONAL_SHELF_RX =
    /(?:^|[\s\-_/])bet\+(?:$|[\s\-_/])|\b(?:nollywood|ghallywood|must-watch\s*black|african|africa|swahili|yoruba|hausa|igbo|ghana|nigeria|kenya|bl\s*story)\b/i;
  const IRRELEVANT_REGIONAL_COUNTRY_RX =
    /\b(?:nigeria|ghana|kenya|tanzania|uganda|zimbabwe|cameroon|senegal|ethiopia|south\s*africa|congo|ivory\s*coast|cote\s*d'?ivoire|rwanda|zambia|malawi|namibia|botswana|mozambique|angola|mali|niger|benin|togo|burkina)\b/i;
  const IRRELEVANT_REGIONAL_GENRE_RX = /\b(?:nollywood|ghallywood|yoruba|hausa|igbo|swahili)\b/i;
  const IRRELEVANT_HOT_SEARCH_RX = /\b(?:kwa\s*baba|sistas|tyler\s*perry|nollywood|jenifa|black\s*shows|bet\+)\b/i;

  function isIrrelevantForeignCard(card: TaggedApiCard): boolean {
    if (card.country && IRRELEVANT_REGIONAL_COUNTRY_RX.test(card.country)) return true;
    if (card.genre && IRRELEVANT_REGIONAL_GENRE_RX.test(card.genre)) return true;
    if (
      card.title &&
      /\b(?:tyler\s*perry|kwa\s*baba|jenifa|nollywood|ghallywood|yoruba|the\s+gospel\s+of\s+christmas)\b/i.test(card.title)
    ) {
      return true;
    }
    return false;
  }

  function isIrrelevantRawMovieBoxSubject(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const s = raw as Record<string, unknown>;
    const country = String(s.countryName || s.country || '').trim();
    if (country && IRRELEVANT_REGIONAL_COUNTRY_RX.test(country)) return true;
    const genre = String(s.genre || '').trim();
    if (genre && IRRELEVANT_REGIONAL_GENRE_RX.test(genre)) return true;
    const title = String(s.title || '').trim();
    if (
      title &&
      /\b(?:tyler\s*perry|kwa\s*baba|jenifa|nollywood|ghallywood|yoruba|the\s+gospel\s+of\s+christmas)\b/i.test(title)
    ) {
      return true;
    }
    return false;
  }

  function normalizeForTitleMatch(raw: string): string {
    // Collapse dotted acronyms first so "K.G.F: Chapter 2" -> "kgf chapter 2" and "S.H.I.E.L.D." -> "shield"
    let s = String(raw || '')
      .toLowerCase()
      .replace(/\b(?:[a-z]\.){2,}[a-z]?/g, (m) => m.replace(/\./g, ''))
      .replace(/\((?:19|20)\d{2}\)/g, ' ')
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\b(?:s\d+(?:-s?\d+)?|season\s*\d+|ep(?:isode)?\s*\d+(?:-\d+)?|complete(?:d)?|full\s*(?:movie|series|hd)|web-?dl|hdtc|hdts|cam|4k|1080p|720p|480p|bangla|bengali|hindi|english|dubbed|dual\s*audio|multi\s*audio|org|added|watch|online|download)\b/gi, ' ')
      .replace(/[^a-z0-9\u0980-\u09ff]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Strip bare release year (e.g. "avatar 2009" -> "avatar") ONLY when other words exist (keep "1917" / "2012")
    const withoutBareYear = s.replace(/\b(?:19|20)\d{2}\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (withoutBareYear.length >= 2) {
      s = withoutBareYear;
    }
    return s;
  }

  const MATCH_STOPWORDS = new Set([
    'the', 'a', 'an', 'of', 'in', 'on', 'at', 'to', 'for', 'and', 'or', 'is', 'are', 'with', 'from', 'by', 'part', 'movie', 'series',
  ]);

  function extractSequelNumbers(normText: string): string[] {
    const tokens = normText.split(' ').filter(Boolean);
    if (tokens.length <= 1) return [];
    // Detect trailing/subsequent sequel numbers (2..9) like "pushpa 2", "kgf chapter 2", "part 2"
    // Ignore leading numbers like "3 idiots" or "12th fail"
    return tokens.slice(1).filter((t) => /^[2-9]$/.test(t));
  }

  function computeTitleMatchScore(query: string, candidateTitle: string): number {
    const qNorm = normalizeForTitleMatch(query);
    const cNorm = normalizeForTitleMatch(candidateTitle);
    if (!qNorm || !cNorm) return 0;
    if (qNorm === cNorm) return 1.0;

    // Sequel-number guard: if user asks for "Pushpa 2" or "KGF Chapter 2", do NOT let Part 1 ("Pushpa") beat it!
    const qSeqNums = extractSequelNumbers(qNorm);
    const cTokensRaw = cNorm.split(' ').filter(Boolean);
    const missingRequiredSequel =
      qSeqNums.length > 0 && !qSeqNums.every((num) => cTokensRaw.includes(num));

    // Exact phrase boundary match inside candidate title
    const escapedQ = qNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|\\s)${escapedQ}(?:\\s|$)`).test(cNorm)) {
      const lengthRatio = qNorm.length / Math.max(cNorm.length, 1);
      const base = Math.min(0.96, 0.8 + lengthRatio * 0.16);
      return missingRequiredSequel ? base * 0.5 : base;
    }

    const qAllTokens = qNorm.split(' ').filter(Boolean);
    const cAllTokens = cTokensRaw;
    const qSig = qAllTokens.filter((t) => (t.length >= 2 || /^[2-9]$/.test(t)) && !MATCH_STOPWORDS.has(t));
    const cSig = cAllTokens.filter((t) => (t.length >= 2 || /^[2-9]$/.test(t)) && !MATCH_STOPWORDS.has(t));
    const qTokens = qSig.length > 0 ? qSig : qAllTokens;
    const cTokens = cSig.length > 0 ? cSig : cAllTokens;
    if (qTokens.length === 0 || cTokens.length === 0) return 0;
    // Never allow a single-word candidate (e.g. "Premika") to match a 3+ word query ("Premik Premika aar Petnee")
    if (qTokens.length >= 3 && cTokens.length === 1) return 0;

    // One-to-one matching so multiple query tokens cannot double-count the same candidate token
    const usedCandidateIdx = new Set<number>();
    const unmatchedQueryTokens: string[] = [];
    let matched = 0;
    let exactTokenMatches = 0;

    for (const qt of qTokens) {
      const exactIdx = cTokens.findIndex((ct, idx) => !usedCandidateIdx.has(idx) && ct === qt);
      if (exactIdx !== -1) {
        usedCandidateIdx.add(exactIdx);
        matched += 1;
        exactTokenMatches += 1;
      } else {
        unmatchedQueryTokens.push(qt);
      }
    }

    for (const qt of unmatchedQueryTokens) {
      if (qt.length < 4) continue;
      const prefixIdx = cTokens.findIndex(
        (ct, idx) => !usedCandidateIdx.has(idx) && ct.length >= 4 && (ct.startsWith(qt) || qt.startsWith(ct))
      );
      if (prefixIdx !== -1) {
        usedCandidateIdx.add(prefixIdx);
        matched += 0.65;
      }
    }

    const queryCoverage = Math.min(1, matched / qTokens.length);
    const candidateCoverage = Math.min(1, matched / Math.max(cTokens.length, 1));
    if (qTokens.length >= 2 && exactTokenMatches === 0) return 0;
    // Prevent partial/incidental single-word overlap (e.g., "Saga" matching "Vinland Saga" or "Premika" matching 4-word title)
    if (qTokens.length >= 2 && (queryCoverage < 0.55 || (matched <= 1 && queryCoverage < 0.65))) return 0;
    if (qTokens.length >= 3 && exactTokenMatches < 2 && queryCoverage < 0.7) return 0;

    const rawScore = queryCoverage * 0.75 + candidateCoverage * 0.25;
    return missingRequiredSequel ? rawScore * 0.52 : rawScore;
  }

  function findStrictTitleMatch<T>(
    query: string,
    items: T[],
    getTitle: (item: T) => string,
    minScore = 0.62
  ): { item: T; score: number } | null {
    let best: { item: T; score: number } | null = null;
    for (const item of items) {
      const score = computeTitleMatchScore(query, getTitle(item));
      if (score >= minScore && (!best || score > best.score)) {
        best = { item, score };
      }
    }
    return best;
  }

  function mapMovieBoxRawSubjectToCard(rawInput: unknown, bannerImageOverride?: string): TaggedApiCard | null {
    if (!rawInput || typeof rawInput !== 'object') return null;
    const raw = rawInput as Record<string, unknown>;
    const subjectId = String(raw.subjectId || raw.id || '').trim();
    const rawTitle = String(raw.title || raw.name || '').trim();
    if (!subjectId || !rawTitle) return null;
    const subjectType = Number(raw.subjectType || 1);
    const durationSec = Number(raw.duration || 0) || 0;
    // Drop MovieBox Sports clips (9), YouTube Music Videos / Songs (6), and lyrical/remix/trailer junk!
    if (isMusicOrYoutubeJunk(rawTitle, durationSec, subjectType)) return null;

    const rawDetailPath = String(raw.detailPath || '').trim();
    const slugFallback = rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const detailPath = rawDetailPath || slugFallback || 'movie';
    const itemPath = `/mb/${subjectId}/${detailPath}`;

    const releaseDate = String(raw.releaseDate || '').trim();
    const year = releaseDate.includes('-') ? releaseDate.split('-')[0] : releaseDate.slice(0, 4);
    const hasYear = /\b(19|20)\d{2}\b/.test(rawTitle);
    const displayTitle = year.length === 4 && !hasYear ? `${rawTitle} (${year})` : rawTitle;

    const coverObj = raw.cover as { url?: string } | undefined;
    const imageObj = raw.image as { url?: string } | undefined;
    const stillsObj = raw.stills as { url?: string } | undefined;
    const poster = String(coverObj?.url || imageObj?.url || stillsObj?.url || bannerImageOverride || '').trim();
    const bannerImage = String(bannerImageOverride || stillsObj?.url || imageObj?.url || coverObj?.url || '').trim();

    const rawRate = Number(raw.imdbRatingValue || raw.imdbRate || 0);
    const ratingStr = rawRate > 0 ? rawRate.toFixed(1) : '8.0';
    const genre = String(raw.genre || '').trim();
    const country = String(raw.countryName || '').trim();
    const corner = String(raw.corner || '').trim().toUpperCase();
    const description = String(raw.description || '').trim();

    let typeBadge: 'MOVIE' | 'SERIES' | 'ANIME' | 'DRAMA' = 'MOVIE';
    if (subjectType === 1006 || genre.toUpperCase().includes('ANIMATION') || genre.toUpperCase().includes('ANIME')) {
      typeBadge = subjectType === 2 || genre.toUpperCase().includes('ANIME') ? 'ANIME' : 'MOVIE';
    } else if (subjectType === 2 || subjectType === 7) {
      typeBadge = /KOREA|CHINA|TURKEY/i.test(country) ? 'DRAMA' : 'SERIES';
    }

    const dubsArr = Array.isArray(raw.dubs)
      ? (raw.dubs as Array<{ lanName?: string }>).map((d) => String(d?.lanName || '').trim()).filter(Boolean)
      : [];

    let language = 'ENGLISH';
    if (/BENGALI|BANGLA/i.test(corner) || /\[(bengali|bangla)\]/i.test(rawTitle)) {
      language = 'BANGLA DUBBED';
    } else if (/HINDI/i.test(corner) || /\[hindi\]/i.test(rawTitle)) {
      language = /INDIA/i.test(country) ? 'HINDI' : 'HINDI DUBBED';
    } else if (corner) {
      language = corner;
    } else if (dubsArr.length > 0) {
      language = dubsArr[0].toUpperCase();
    } else if (/BANGLADESH/i.test(country)) {
      language = 'BANGLA';
    } else if (/INDIA/i.test(country)) {
      language = 'HINDI';
    } else if (/KOREA/i.test(country)) {
      language = 'KOREAN';
    } else if (/JAPAN/i.test(country)) {
      language = 'JAPANESE';
    }

    const epMatch = rawTitle.match(/\bS\d+(?:-S?\d+)?/i);
    const episodePill = subjectType === 2 || subjectType === 7 ? (epMatch ? epMatch[0].toUpperCase() : 'FULL SERIES') : '';
    const isAdult = detectAdultContent({
      isPornographic: raw.isPornographic,
      title: rawTitle,
      genre,
      description,
      path: itemPath,
    });

    return {
      id: `mb_${subjectId}`,
      source: 'moviebox',
      subjectId,
      detailPath,
      title: displayTitle,
      url: itemPath,
      path: itemPath,
      poster,
      previewImage: bannerImage || poster,
      bannerImage: bannerImage || poster,
      description: description || undefined,
      country: country || undefined,
      genre: genre || undefined,
      sportGenre: genre || undefined,
      year: year.length === 4 ? year : undefined,
      durationSec: durationSec > 0 ? durationSec : undefined,
      quality: /\[cam\]|\bhdtc\b|\bhdts\b/i.test(rawTitle) ? 'CAM / HDTC' : '1080p FHD',
      views: `★ ${ratingStr}`,
      rating: ratingStr,
      language,
      typeBadge,
      timeAgo: year.length === 4 ? year : 'HD Release',
      episodePill,
      isPinned: false,
      isAdult,
    };
  }

  function tagMovieBoxCards(items: MovieCardItem[]): TaggedApiCard[] {
    const normalized = bridge.normalizeCards(items);
    const seen = new Set<string>();
    const out: TaggedApiCard[] = [];
    for (const item of normalized) {
      if (!item.path || !item.path.startsWith('/mb/')) continue;
      if (seen.has(item.path)) continue;
      seen.add(item.path);
      const parts = item.path.replace(/^\/mb\//, '').split('/').filter(Boolean);
      const isAdult = detectAdultContent({
        isAdult: item.isAdult,
        title: item.title,
        genre: item.sportGenre,
        description: item.description,
        path: item.path,
      });
      out.push({
        ...item,
        isAdult,
        source: 'moviebox',
        subjectId: parts[0] || '',
        detailPath: parts[1] || 'movie',
        bannerImage: item.previewImage || item.poster,
      });
    }
    return out;
  }

  function tagMovieLinkBdCards(items: MovieCardItem[]): TaggedApiCard[] {
    const normalized = bridge.normalizeCards(items);
    const seen = new Set<string>();
    const out: TaggedApiCard[] = [];
    for (const item of normalized) {
      if (!item.path || item.path.startsWith('/mb/')) continue;
      if (seen.has(item.path)) continue;
      seen.add(item.path);
      const isAdult = detectAdultContent({
        isAdult: item.isAdult,
        title: item.title,
        genre: item.sportGenre,
        description: item.description,
        path: item.path,
      });
      out.push({
        ...item,
        isAdult,
        source: 'movielinkbd',
      });
    }
    return out;
  }

  function parseMovieBoxHomeExact(
    rawHomeData: unknown,
    opts?: { excludeAdult?: boolean; filterForeign?: boolean }
  ) {
    const excludeAdult = opts?.excludeAdult === true;
    const filterForeign = opts?.filterForeign !== false;
    const data = (rawHomeData && typeof rawHomeData === 'object' ? rawHomeData : {}) as {
      operatingList?: Array<Record<string, unknown>>;
      platformList?: Array<Record<string, unknown>>;
    };
    const ops = Array.isArray(data.operatingList) ? data.operatingList : [];
    const platforms = Array.isArray(data.platformList)
      ? data.platformList.map((p) => ({
          name: String(p.name || p.title || '').trim(),
          logo: String(p.logo || p.icon || p.uploadBy || '').trim(),
          raw: p,
        }))
      : [];

    const heroSlideshow: TaggedApiCard[] = [];
    const seenBanner = new Set<string>();
    const categories: Array<{ title: string; image: string; query: string }> = [];
    const seenShelfTitles = new Set<string>();
    const shelves: Array<{
      id: string;
      position: number;
      type: string;
      title: string;
      itemCount: number;
      items: TaggedApiCard[];
    }> = [];

    ops.forEach((op, idx) => {
      const opType = String(op.type || '').trim();
      const opTitle = String(op.title || '').trim();

      if (opType === 'BANNER') {
        const bannerObj = op.banner as { items?: Array<Record<string, unknown>> } | undefined;
        const bItems = Array.isArray(bannerObj?.items) ? bannerObj.items : [];
        for (const bItem of bItems) {
          if (Number(bItem.subjectType) === 0 && !bItem.subject) continue;
          const bannerImg = String((bItem.image as { url?: string } | undefined)?.url || '').trim();
          const hasRealSubject = Boolean(bItem.subject && typeof bItem.subject === 'object');
          const subjectObj = (hasRealSubject ? bItem.subject : bItem) as Record<string, unknown>;
          const mapped = mapMovieBoxRawSubjectToCard(subjectObj, bannerImg);
          if (!mapped || seenBanner.has(mapped.path)) continue;
          if (!hasRealSubject && (!mapped.subjectId || mapped.subjectId === '0')) continue;
          if (
            /\b(?:get\s+free\s+premium|invite\s+friends|join\s+moviebox|download\s+app|vip\s+pass|subscribe\s+now)\b/i.test(
              mapped.title
            )
          ) {
            continue;
          }
          if (excludeAdult && mapped.isAdult) continue;
          if (filterForeign && isIrrelevantForeignCard(mapped)) continue;
          seenBanner.add(mapped.path);
          heroSlideshow.push(mapped);
        }
      } else if (opType === 'FILTER' && Array.isArray(op.filters)) {
        for (const f of op.filters as Array<Record<string, unknown>>) {
          const fTitle = String(f.title || '').trim();
          const fImg = String((f.image as { url?: string } | undefined)?.url || '').trim();
          const fQuery = String(f.query || '').trim();
          if (fTitle) {
            categories.push({ title: fTitle, image: fImg, query: fQuery });
          }
        }
      } else {
        if (filterForeign && opTitle && IRRELEVANT_REGIONAL_SHELF_RX.test(opTitle)) return;
        if (excludeAdult && opTitle && /\b(?:adult|18\+|erotic|midnight)\b/i.test(opTitle)) return;
        // Deduplicate duplicate MovieBox BD shelves (e.g. "🔥Trending Now" and "🔥Trending now")
        const normShelfKey = opTitle
          .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim();
        if (normShelfKey && seenShelfTitles.has(normShelfKey)) return;

        const rawSubjects = Array.isArray(op.subjects) ? op.subjects : [];
        const mappedItems: TaggedApiCard[] = [];
        const seenShelf = new Set<string>();
        for (const s of rawSubjects) {
          const card = mapMovieBoxRawSubjectToCard(s);
          if (!card || seenShelf.has(card.path)) continue;
          if (excludeAdult && card.isAdult) continue;
          if (filterForeign && isIrrelevantForeignCard(card)) continue;
          seenShelf.add(card.path);
          mappedItems.push(card);
        }
        if (opTitle && mappedItems.length > 0) {
          if (normShelfKey) seenShelfTitles.add(normShelfKey);
          shelves.push({
            id: `mb-shelf-${idx}`,
            position: Number(op.position ?? idx),
            type: opType || 'SUBJECTS_MOVIE',
            title: opTitle,
            itemCount: mappedItems.length,
            items: mappedItems,
          });
        }
      }
    });

    return {
      heroSlideshow,
      categories,
      platforms,
      shelves,
      rawOperatingCount: ops.length,
    };
  }

  // =========================================================================
  // ADMIN PORTAL & AUTHENTICATED ADMIN API (/admin & /api/admin/*)
  // =========================================================================

  app.get('/admin', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(renderAdminPortalHtml());
  });

  // Live Client Tester Portal (/tester & /trial alias — buyers test their key live in browser)
  app.get(['/tester', '/trial'], (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(renderClientTesterHtml());
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const telegramConfigured = Boolean(
      (process.env.TELEGRAM_BOT_TOKEN || '').trim() && (process.env.TELEGRAM_ADMIN_IDS || '').trim()
    );
    res.json({
      ok: true,
      setupRequired: keyStore.isAdminSetupRequired(),
      envSecretConfigured: Boolean((process.env.ADMIN_API_SECRET || '').trim()),
      telegramBotActive: telegramConfigured,
      storageBackend: keyStore.getStorageBackendLabel(),
      plans: SUBSCRIPTION_PLANS,
    });
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    const password = String((req.body as { password?: string })?.password || '');
    const result = await keyStore.claimFirstRunAdminPassword(password);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    const session = keyStore.issueAdminSessionToken();
    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (keyStore.isAdminSetupRequired()) {
      res.status(409).json({ ok: false, setupRequired: true, error: 'Complete first-run admin password setup first.' });
      return;
    }
    const password = String((req.body as { password?: string })?.password || '');
    if (!keyStore.verifyAdminPassword(password)) {
      res.status(401).json({ ok: false, error: 'Invalid admin password.' });
      return;
    }
    const session = keyStore.issueAdminSessionToken();
    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });

  const requireAdminAuth = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (bearer && keyStore.verifyAdminSessionToken(bearer)) {
      next();
      return;
    }
    const adminSecretHeader = String(req.headers['x-admin-secret'] || '').trim();
    if (adminSecretHeader && keyStore.verifyAdminPassword(adminSecretHeader)) {
      next();
      return;
    }
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
  };

  app.get('/api/admin/keys', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({
      ok: true,
      stats: keyStore.getStats(),
      cacheEntries: v1Cache.size(),
      mlbdActiveMirror: bridge.getActiveMlbdOrigin(),
      keys: keyStore.listKeys(),
    });
  });

  app.post('/api/admin/keys', requireAdminAuth, async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      label?: string;
      plan?: string;
      allowedDomains?: string[] | string;
      allowedPackages?: string[] | string;
      dailyLimit?: number;
      minuteLimit?: number;
    };
    const plan = keyStore.normalizePlan(body.plan || '1m');
    if (!plan) {
      res.status(400).json({
        ok: false,
        error: 'Invalid plan. Use 1h, 6h, 12h, 24h, 3d, 7d, 15d, 1m, 2m, 3m, 6m, 1y, or lifetime.',
      });
      return;
    }
    const parseList = (v?: string[] | string): string[] =>
      Array.isArray(v)
        ? v.map(String)
        : typeof v === 'string'
          ? v.split(',').map((s) => s.trim()).filter(Boolean)
          : [];

    try {
      const created = await keyStore.createKey({
        label: String(body.label || 'Client Key'),
        plan,
        allowedDomains: parseList(body.allowedDomains),
        allowedPackages: parseList(body.allowedPackages),
        dailyLimit: body.dailyLimit,
        minuteLimit: body.minuteLimit,
      });
      res.status(201).json({
        ok: true,
        apiKey: created.rawKey,
        record: { ...created.record, keyHash: undefined },
      });
    } catch (err) {
      res.status(400).json({ ok: false, error: (err as Error)?.message || 'Could not create API key.' });
    }
  });

  app.get('/api/admin/keys/expiring', requireAdminAuth, (req: Request, res: Response) => {
    const hours = Math.max(1, Math.min(168, parseInt(String(req.query.hours || '24'), 10) || 24));
    res.json({ ok: true, hours, keys: keyStore.listExpiringSoon(hours) });
  });

  app.post('/api/admin/keys/purge-expired', requireAdminAuth, async (_req: Request, res: Response) => {
    const removed = await keyStore.purgeExpiredKeys();
    res.json({ ok: true, removed, stats: keyStore.getStats() });
  });

  app.post('/api/admin/keys/:id/reset-quota', requireAdminAuth, (req: Request, res: Response) => {
    const rec = keyStore.resetDailyQuota(req.params.id);
    if (!rec) {
      res.status(404).json({ ok: false, error: 'Key not found.' });
      return;
    }
    res.json({ ok: true, record: { ...rec, keyHash: undefined } });
  });

  app.post('/api/admin/keys/:id/quota', requireAdminAuth, async (req: Request, res: Response) => {
    const body = (req.body || {}) as { dailyLimit?: number | string; minuteLimit?: number | string };
    const rawDaily = String(body.dailyLimit ?? '').trim().toLowerCase();
    const daily = rawDaily === 'unlimited' || rawDaily === '0' ? 0 : Number(body.dailyLimit);
    if (!Number.isFinite(daily) || (daily !== 0 && daily < 50)) {
      res.status(400).json({ ok: false, error: 'dailyLimit must be 0 (unlimited) or a number >= 50.' });
      return;
    }
    let min: number | undefined;
    if (body.minuteLimit !== undefined && String(body.minuteLimit).trim() !== '') {
      const rawMin = String(body.minuteLimit).trim().toLowerCase();
      min = rawMin === 'unlimited' || rawMin === '0' ? 0 : Number(body.minuteLimit);
      if (!Number.isFinite(min) || (min !== 0 && min < 10)) {
        res.status(400).json({ ok: false, error: 'minuteLimit must be 0 (unlimited) or a number >= 10.' });
        return;
      }
    }
    const updated = await keyStore.updateKeyQuota(req.params.id, daily, min);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Key not found.' });
      return;
    }
    res.json({ ok: true, record: { ...updated, keyHash: undefined } });
  });

  app.post('/api/admin/keys/:id/renew', requireAdminAuth, async (req: Request, res: Response) => {
    const plan = keyStore.normalizePlan(String((req.body as { plan?: string })?.plan || '1m'));
    if (!plan) {
      res.status(400).json({ ok: false, error: 'Invalid renewal plan.' });
      return;
    }
    const updated = await keyStore.renewKey(req.params.id, plan);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'API key not found.' });
      return;
    }
    res.json({ ok: true, record: { ...updated, keyHash: undefined } });
  });

  app.post('/api/admin/keys/:id/status', requireAdminAuth, async (req: Request, res: Response) => {
    const rawStatus = String((req.body as { status?: string })?.status || '').toLowerCase();
    if (rawStatus !== 'active' && rawStatus !== 'paused' && rawStatus !== 'revoked') {
      res.status(400).json({ ok: false, error: 'Status must be active, paused, or revoked.' });
      return;
    }
    const updated = await keyStore.setKeyStatus(req.params.id, rawStatus);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'API key not found.' });
      return;
    }
    res.json({ ok: true, record: { ...updated, keyHash: undefined } });
  });

  app.delete('/api/admin/keys/:id', requireAdminAuth, async (req: Request, res: Response) => {
    const deleted = await keyStore.deleteKey(req.params.id);
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'API key not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/health', requireAdminAuth, async (_req: Request, res: Response) => {
    const [mlbdOrigin, mbHome, mbSports] = await Promise.all([
      bridge.discoverMlbdOrigin(true),
      callMovieBoxUpstream('/wefeed-h5api-bff/subject/trending?page=1&perPage=2'),
      callMovieBoxUpstream('/wefeed-h5api-bff/live/league-tab', { sports: true }),
    ]);
    res.json({
      ok: true,
      movieBoxApi: { ok: mbHome.ok, host: mbHome.host, status: mbHome.status },
      movieBoxSports: { ok: mbSports.ok, host: mbSports.host, status: mbSports.status },
      movieLinkBd: { ok: Boolean(mlbdOrigin), activeMirror: mlbdOrigin },
      telegramBot: bridge.getTelegramBotStatus ? bridge.getTelegramBotStatus() : null,
      storage: keyStore.getStats(),
    });
  });

  app.post('/api/admin/telegram/sync', requireAdminAuth, async (_req: Request, res: Response) => {
    if (!bridge.syncTelegramWebhook) {
      res.status(503).json({ ok: false, error: 'Telegram bot controller unavailable.' });
      return;
    }
    const result = await bridge.syncTelegramWebhook();
    res.json({
      ...result,
      status: bridge.getTelegramBotStatus ? bridge.getTelegramBotStatus() : null,
    });
  });

  // =========================================================================
  // UNIFIED /api/v1/* GATEWAY (Website + Android APK · API Key Protected)
  // =========================================================================

  app.use('/api/v1', async (req: Request, res: Response, next: NextFunction) => {
    // Universal CORS (*) for all external Website, WebView, and Mobile clients using API keys
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, HEAD, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Range, If-Range, Authorization, x-api-key, X-App-Package, X-Request-Lang, Cache-Control, Pragma, x-cp-ts, x-cp-sig, x-cp-client'
    );
    res.setHeader(
      'Access-Control-Expose-Headers',
      'Content-Length, Content-Range, Accept-Ranges, Content-Type, X-Plan, X-Quota-Remaining, X-Plan-Expires'
    );
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    // Internal same-app web preview bypass ONLY when cryptographically signed with a fresh timestamp (±5 min)
    const sigHeader = String(req.headers['x-cp-sig'] || '').trim();
    const tsHeader = String(req.headers['x-cp-ts'] || '').trim();
    const tsNum = Number(tsHeader);
    const isFreshTs = Number.isFinite(tsNum) && Math.abs(Date.now() - tsNum) <= 5 * 60_000;
    const hasInternalSig =
      Boolean(sigHeader) &&
      isFreshTs &&
      req.headers['x-cp-client'] === 'cp-web-v4' &&
      sigHeader === computeShieldSignature(req.originalUrl || req.url || '/', tsHeader);
    const authHdr = String(req.headers.authorization || '').trim();
    const bearerKey = authHdr.toLowerCase().startsWith('bearer ') ? authHdr.slice(7).trim() : '';
    const rawKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || bearerKey || '').trim();

    if (!rawKey && hasInternalSig) {
      next();
      return;
    }

    // Keep multi-instance Vercel serverless instances in sync with Upstash Redis (at most once per 2 min; 403 below still forces instant refresh)
    await keyStore.refreshFromCloudIfStale(false, 120_000);

    const originHost = extractOriginHost(req);
    const appPackage = String(req.headers['x-app-package'] || '').trim();
    let check = keyStore.validateRequestKey(rawKey, originHost, appPackage);
    // If key was just created/renewed/reactivated via Telegram on another serverless instance, force one fresh Redis read
    if (!check.ok && rawKey && check.status === 403) {
      await keyStore.refreshFromCloudIfStale(true, 0);
      check = keyStore.validateRequestKey(rawKey, originHost, appPackage);
    }
    if (!check.ok) {
      res.status(check.status || 403).json({
        ok: false,
        error: check.error || 'Unauthorized',
        hint: 'Pass a valid API key in the x-api-key header, ?api_key=, or ?apiKey= parameter. Contact admin to get a Trial / Monthly / Lifetime key.',
      });
      return;
    }

    if (check.record) {
      res.setHeader('X-Plan', check.record.plan);
      res.setHeader('X-Quota-Remaining', check.remainingDaily === null ? 'unlimited' : String(check.remainingDaily ?? 0));
      if (check.record.expiresAt) {
        res.setHeader('X-Plan-Expires', new Date(check.record.expiresAt).toISOString());
      } else {
        res.setHeader('X-Plan-Expires', 'lifetime');
      }
      (res.locals as { apiKeyRecord?: unknown }).apiKeyRecord = check.record;
    }

    next();
  });

  // 0. Unified Status & Docs
  app.get('/api/v1/status', (_req: Request, res: Response) => {
    const rec = (
      res.locals as {
        apiKeyRecord?: {
          label: string;
          plan: SubscriptionPlan;
          expiresAt: number | null;
          dailyLimit: number;
          minuteLimit: number;
        };
      }
    ).apiKeyRecord;
    res.json({
      ok: true,
      version: 'v2.4.0-cloudflare-edge-offload',
      strictSourceSeparation: true,
      corsEnabled: '*',
      range206ProxySupported: true,
      cloudflareEdgeOffload: isCloudflareEdgeEnabled(),
      supportedLanguages: Array.from(ALLOWED_MB_LANGS),
      streamMode: isCloudflareEdgeEnabled()
        ? 'direct-with-cloudflare-edge-proxy'
        : 'direct-with-cors-206-proxy-backup',
      upstreamSources: {
        movieBoxPrimary: MB_PRIMARY_API,
        movieBoxWeb: [MB_LATEST_WEB, MB_CLASSIC_WEB, MB_THEMOVIEBOX_WEB],
        movieBoxSports: MB_SPORTS_API,
        movieLinkBdActive: bridge.getActiveMlbdOrigin(),
      },
      clientPlan: rec
        ? {
            label: rec.label,
            plan: rec.plan,
            planLabel: SUBSCRIPTION_PLANS[rec.plan]?.label || rec.plan,
            expiresAt: rec.expiresAt ? new Date(rec.expiresAt).toISOString() : 'lifetime',
            expiresInSeconds: rec.expiresAt ? Math.max(0, Math.floor((rec.expiresAt - Date.now()) / 1000)) : null,
            unlimitedDaily: rec.dailyLimit === 0,
            dailyLimit: rec.dailyLimit === 0 ? 'unlimited' : rec.dailyLimit,
            minuteLimit: rec.minuteLimit === 0 ? 'unlimited' : rec.minuteLimit,
          }
        : {
            label: 'Internal Client',
            plan: 'internal',
            planLabel: 'Internal',
            expiresAt: 'lifetime',
            expiresInSeconds: null,
            unlimitedDaily: true,
            dailyLimit: 'unlimited',
            minuteLimit: 'unlimited',
          },
      endpoints: [
        'GET /api/v1/home?source=all|moviebox|movielinkbd&lang=en (Exact MovieBox Slideshow + Shelves + Separate MovieLinkBD Hubs)',
        'GET /api/v1/categories (Complete Directory of ALL MovieBox Channels + 17 MovieLinkBD OTTs, 14 Collections, 26 Languages, 23 Genres, 18+, WWE)',
        'GET /api/v1/catalog?category=/ott/chorki|/adult18plus|/web/midnight|/collection/mcu-marvel-cinematic-universe|/language/bangla-dubbed&page=1&source=all',
        'GET /api/v1/search?q=Inception&page=1&subjectType=0&source=all|moviebox|movielinkbd&lang=en',
        'GET /api/v1/suggest?q=Squid&perPage=10&source=all|moviebox|movielinkbd&lang=en',
        'GET /api/v1/hot-search?lang=en',
        'GET /api/v1/trending?page=1&perPage=28&lang=en',
        'GET /api/v1/ranking?id=872031290915189720&list=top|movies|series|anime&source=all&page=1&lang=en',
        'GET /api/v1/filter?source=all|moviebox|movielinkbd&channelId=1&cat=movies&genre=action&lang=bangla&year=2025&page=1',
        'GET /api/v1/filter-options?lang=en (Both MovieBox & MovieLinkBD Filter Trees)',
        'GET /api/v1/platform?platform=Netflix|chorki|hoichoi|bongo|deepto|iscreen|zee5|prime&source=all&page=1',
        'GET /api/v1/details?title=Squid+Game  OR  ?id=<id>&slug=<slug>  OR  ?source=movielinkbd&path=/movie/<slug>',
        'GET /api/v1/stream?title=Squid+Game&se=1&ep=1  OR  ?subjectId=<id>&detailPath=<slug>&se=0&ep=0',
        'GET /api/v1/captions?subjectId=<id>&streamId=<streamId>&detailPath=<slug>',
        'GET /api/v1/related?subjectId=<id>&page=1&perPage=18',
        'GET /api/v1/comments?subjectId=<id>&page=0&perPage=20',
        'GET /api/v1/staff?staffId=<id>&page=1&perPage=24',
        'GET /api/v1/upcoming?page=1&perPage=24&lang=en',
        'GET /api/v1/reels?type=all|trailers|shorttv&page=1&perPage=20&lang=en (Playable HD MP4 Movie Trailer Reels + Vertical ShortTV Drama Feed)',
        'GET /api/v1/bottom-tabs',
        'GET /api/v1/sports/matches',
        'GET /api/v1/sports/leagues',
        'GET /api/v1/app-info',
        'GET /api/v1/updates-24h?source=all|moviebox|movielinkbd',
      ],
    });
  });

  // 0a. ULTRA-FAST KEY CHECK FOR CLOUDFLARE EDGE WORKER (Cached 60s at Cloudflare Edge)
  app.get('/api/v1/key-check', (_req: Request, res: Response) => {
    const rec = (res.locals as { apiKeyRecord?: { plan?: string; label?: string } }).apiKeyRecord;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, plan: rec?.plan || 'internal' });
  });

  // 0b. COMPLETE CATEGORIES, OTTs, COLLECTIONS, LANGUAGES & GENRES DIRECTORY (Both Sites)
  app.get('/api/v1/categories', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      separated: true,
      supportedLanguages: Array.from(ALLOWED_MB_LANGS),
      moviebox: {
        source: 'moviebox',
        hosts: [MB_PRIMARY_API, MB_LATEST_WEB, MB_CLASSIC_WEB, MB_THEMOVIEBOX_WEB],
        channels: [
          { slug: 'movies', name: 'Movies', path: '/web/movie', channelId: 1 },
          { slug: 'tv-series', name: 'TV Series', path: '/web/tv-series', channelId: 2 },
          { slug: 'animated-series', name: 'Animated Series / Animation', path: '/web/animated-series', channelId: 1006 },
          { slug: 'midnight', name: 'Midnight / Short Drama', path: '/web/midnight', channelId: 7 },
          { slug: 'anime', name: 'Anime', path: '/anime', channelId: 2 },
          { slug: 'trending-drama', name: 'Trending Drama', path: '/category/trending-drama', channelId: 2 },
          { slug: 'indian-cinema', name: 'Indian Cinema', path: '/category/indian-cinema', channelId: 1 },
          { slug: 'western-tv', name: 'Western TV', path: '/category/western-tv', channelId: 2 },
          { slug: 'arabic-drama', name: 'Arabic Drama', path: '/category/arabic-drama', channelId: 2 },
        ],
        rankingPresets: MB_RANKING_PRESETS,
        platforms: ['Netflix', 'Prime Video', 'Disney+', 'Apple TV+', 'HBO', 'Hulu', 'Paramount+', 'Peacock'],
      },
      movielinkbd: {
        source: 'movielinkbd',
        activeMirror: bridge.getActiveMlbdOrigin(),
        coreSections: [
          { slug: 'latest', name: 'Latest Uploads', path: '/' },
          { slug: 'movies', name: 'All Movies', path: '/type/movies' },
          { slug: 'series', name: 'All TV Series', path: '/type/series' },
          { slug: 'bollywood', name: 'Bollywood', path: '/bollywood' },
          { slug: 'southIndian', name: 'South Indian', path: '/southIndian' },
          { slug: 'anime', name: 'Anime', path: '/anime' },
          { slug: 'drama', name: 'K-Drama / Asian Drama', path: '/drama' },
          { slug: 'ongoing', name: 'Ongoing Series', path: '/ongoing' },
          { slug: 'mostwatch-7d', name: 'Most Watched (7 Days)', path: '/mostwatch/7d' },
          { slug: 'wwe', name: 'WWE / Wrestling', path: '/category/wwe' },
          { slug: 'adult18plus', name: '18+ Adult', path: '/adult18plus' },
        ],
        ottPlatforms: MLBD_OTT_PLATFORMS,
        collections: MLBD_COLLECTIONS,
        languages: MLBD_LANGUAGES.map((slug) => ({ slug, path: `/language/${slug}` })),
        genres: MLBD_GENRES.map((slug) => ({ slug, path: `/genre/${slug}` })),
        filterOptions: MLBD_FILTER_OPTIONS,
      },
      usageExamples: {
        chorkiOtt: '/api/v1/catalog?category=/ott/chorki&page=1&source=movielinkbd',
        platformHub: '/api/v1/platform?platform=chorki&source=all',
        adult18Plus: '/api/v1/catalog?category=/adult18plus&page=1&source=movielinkbd',
        marvelCollection: '/api/v1/catalog?category=/collection/mcu-marvel-cinematic-universe&source=movielinkbd',
        banglaDubbed: '/api/v1/catalog?category=/language/bangla-dubbed&page=1&source=all',
        movieBoxMidnight: '/api/v1/catalog?category=/web/midnight&page=1&source=moviebox',
        multiLangHome: '/api/v1/home?source=all&lang=hi',
        mlbdFilter: '/api/v1/filter?source=movielinkbd&cat=movies&genre=action&lang=bangla&year=2025',
      },
    });
  });

  // Shared Stale-While-Revalidate + In-Flight Deduplicated MovieLinkBD Home Hubs loader
  type MlbdHomeHubsData = {
    latestUploads: TaggedApiCard[];
    bangla: TaggedApiCard[];
    bollywood: TaggedApiCard[];
    south: TaggedApiCard[];
  };
  let inFlightMlbdHubs: Promise<MlbdHomeHubsData> | null = null;

  const loadMlbdHubsFresh = async (): Promise<MlbdHomeHubsData> => {
    const withBudget = (p: Promise<{ items: MovieCardItem[]; maxPage: number }>) =>
      Promise.race([
        p,
        new Promise<{ items: MovieCardItem[]; maxPage: number }>((resolve) =>
          setTimeout(() => resolve({ items: [], maxPage: 1 }), 2800)
        ),
      ]).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }));

    const [latest, bangla, bollywood, south] = await Promise.all([
      withBudget(bridge.fetchMlbdCatalog('/', 1, '')),
      withBudget(bridge.fetchMlbdCatalog('/language/bangla', 1, '')),
      withBudget(bridge.fetchMlbdCatalog('/bollywood', 1, '')),
      withBudget(bridge.fetchMlbdCatalog('/southIndian', 1, '')),
    ]);
    const built: MlbdHomeHubsData = {
      latestUploads: tagMovieLinkBdCards(latest.items),
      bangla: tagMovieLinkBdCards(bangla.items),
      bollywood: tagMovieLinkBdCards(bollywood.items),
      south: tagMovieLinkBdCards(south.items),
    };
    if (built.latestUploads.length > 0 || built.bangla.length > 0) {
      v1Cache.set('mlbd:home:hubs', built, 5 * 60_000, 25 * 60_000);
    }
    return built;
  };

  const fetchMlbdHubs = async (): Promise<MlbdHomeHubsData> => {
    const hit = v1Cache.getWithStale('mlbd:home:hubs') as { data: MlbdHomeHubsData; isStale: boolean } | undefined;
    if (hit) {
      if (hit.isStale && !inFlightMlbdHubs) {
        inFlightMlbdHubs = loadMlbdHubsFresh().finally(() => {
          inFlightMlbdHubs = null;
        });
      }
      return hit.data;
    }
    if (inFlightMlbdHubs) return inFlightMlbdHubs;
    inFlightMlbdHubs = loadMlbdHubsFresh().finally(() => {
      inFlightMlbdHubs = null;
    });
    return inFlightMlbdHubs;
  };

  // 1. HOME FEED (Official Bangladesh/India MovieBox APK Slideshow + Shelves + Categories + Strictly Separate MovieLinkBD Hubs)
  app.get('/api/v1/home', async (req: Request, res: Response) => {
    const source = String(req.query.source || 'all').toLowerCase();
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox';

    try {
      const [mbRaw, mbHotRaw, mbTrendingRaw, mlbdHubs] = await Promise.all([
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/home?host=movie-box.co', {
              cacheKey: 'mb:home',
              cacheTtlMs: 4 * 60_000,
              lang,
              region: geoRegion,
            })
          : Promise.resolve(null),
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/everyone-search', {
              cacheKey: 'mb:everyone-search',
              cacheTtlMs: 10 * 60_000,
              lang,
              region: geoRegion,
            })
          : Promise.resolve(null),
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/trending?page=1&perPage=24', {
              cacheKey: 'mb:trending:1:24',
              cacheTtlMs: 5 * 60_000,
              lang,
              region: geoRegion,
            })
          : Promise.resolve(null),
        includeMlbd ? fetchMlbdHubs() : Promise.resolve(null),
      ]);

      let movieboxBlock: Record<string, unknown> | null = null;
      if (includeMb) {
        const parsedHome = mbRaw?.ok
          ? parseMovieBoxHomeExact(mbRaw.data, { excludeAdult, filterForeign })
          : { heroSlideshow: [], categories: [], platforms: [], shelves: [], rawOperatingCount: 0 };
        const hotData = (mbHotRaw?.data || {}) as { everyoneSearch?: Array<{ title?: string }> };
        let hotSearchSuggestions = Array.isArray(hotData.everyoneSearch)
          ? hotData.everyoneSearch.map((k) => String(k?.title || '').trim()).filter(Boolean)
          : [];
        if (filterForeign) {
          hotSearchSuggestions = hotSearchSuggestions.filter((kw) => !IRRELEVANT_HOT_SEARCH_RX.test(kw));
        }
        if (excludeAdult) {
          hotSearchSuggestions = hotSearchSuggestions.filter((kw) => !ADULT_TEXT_RX.test(kw));
        }
        const trendData = (mbTrendingRaw?.data || {}) as { subjectList?: unknown[] };
        const trending = Array.isArray(trendData.subjectList)
          ? trendData.subjectList
              .map((s) => mapMovieBoxRawSubjectToCard(s))
              .filter((c): c is TaggedApiCard => {
                if (!c) return false;
                if (excludeAdult && c.isAdult) return false;
                if (filterForeign && isIrrelevantForeignCard(c)) return false;
                return true;
              })
          : [];

        movieboxBlock = {
          source: 'moviebox',
          heroSlideshow: parsedHome.heroSlideshow,
          categories: parsedHome.categories,
          platforms: parsedHome.platforms,
          shelves: parsedHome.shelves,
          hotSearchSuggestions,
          trending,
          rawOperatingCount: parsedHome.rawOperatingCount,
        };
      }

      const filterMlbdList = (list: TaggedApiCard[]) =>
        excludeAdult ? list.filter((c) => !c.isAdult) : list;

      const movielinkbdBlock =
        includeMlbd && mlbdHubs
          ? {
              source: 'movielinkbd',
              activeMirror: bridge.getActiveMlbdOrigin(),
              latestUploads: filterMlbdList(mlbdHubs.latestUploads),
              bangla: filterMlbdList(mlbdHubs.bangla),
              bollywood: filterMlbdList(mlbdHubs.bollywood),
              south: filterMlbdList(mlbdHubs.south),
            }
          : null;

      const mbHasData = !includeMb || Boolean(
        movieboxBlock &&
          ((Array.isArray(movieboxBlock.shelves) && movieboxBlock.shelves.length > 0) ||
            (Array.isArray(movieboxBlock.trending) && movieboxBlock.trending.length > 0))
      );
      const mlbdHasData = !includeMlbd || Boolean(
        movielinkbdBlock &&
          ((Array.isArray(movielinkbdBlock.latestUploads) && movielinkbdBlock.latestUploads.length > 0) ||
            (Array.isArray(movielinkbdBlock.bangla) && movielinkbdBlock.bangla.length > 0))
      );
      if (mbHasData && mlbdHasData) {
        res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
      } else {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-CinePulse-Cache', 'skip');
      }
      res.json({
        ok: true,
        separated: true,
        source,
        excludeAdult,
        region: GEO_REGION_PRESETS[geoRegion].label,
        moviebox: movieboxBlock,
        movielinkbd: movielinkbdBlock,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error)?.message || 'Home fetch failed' });
    }
  });

  // 2. DUAL-SOURCE CATALOG — Strictly Separated (MovieBox & MovieLinkBD NEVER mixed)
  app.get('/api/v1/catalog', async (req: Request, res: Response) => {
    const category = String(req.query.category || req.query.path || '/').trim() || '/';
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const rawSearch = String(req.query.q || req.query.search || '').trim();
    const effectiveSearch = rawSearch ? transliterateV1Query(rawSearch) : '';
    const source = String(req.query.source || 'all').toLowerCase();
    const excludeAdult = shouldExcludeAdult(req, category);
    const filterForeign = shouldFilterForeignRegional(req) && !rawSearch;
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox';

    const lowerCat = category.toLowerCase();
    let mbCategoryPath = category;
    let mbSearchOverride = effectiveSearch;
    if (!effectiveSearch) {
      if (/^\/ott\/(chorki|bongo|deepto|iscreen|hoichoi)\b/i.test(lowerCat)) {
        mbCategoryPath = '/language/bangla';
      } else if (/^\/ott\/(zee5|sonyliv|mxplayer|jiohotstar)\b/i.test(lowerCat)) {
        mbCategoryPath = '/bollywood';
      } else if (/^\/(?:category\/)?wwe\b/i.test(lowerCat)) {
        mbCategoryPath = '/';
        mbSearchOverride = 'WWE';
      }
    }

    try {
      const [mbRes, mlbdRes] = await Promise.all([
        includeMb
          ? bridge.fetchMbCatalog(mbCategoryPath, page, mbSearchOverride).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
        includeMlbd
          ? bridge.fetchMlbdCatalog(category, page, rawSearch).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
      ]);

      const mbItems = includeMb
        ? tagMovieBoxCards(mbRes.items)
            .filter((c) => (!excludeAdult || !c.isAdult) && (!filterForeign || !isIrrelevantForeignCard(c)))
            .sort((a, b) => {
              const aCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(a.title) ? 1 : 0;
              const bCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(b.title) ? 1 : 0;
              return aCam - bCam;
            })
        : [];
      const mlbdItems = includeMlbd
        ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult)
        : [];

      if ((includeMb && mbItems.length === 0) || (includeMlbd && mlbdItems.length === 0)) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-CinePulse-Cache', 'skip');
      }

      res.json({
        ok: true,
        separated: true,
        source,
        category,
        page,
        excludeAdult,
        moviebox: includeMb
          ? {
              source: 'moviebox',
              total: mbItems.length,
              maxPage: mbRes.maxPage || 1,
              items: mbItems,
            }
          : null,
        movielinkbd: includeMlbd
          ? {
              source: 'movielinkbd',
              activeMirror: bridge.getActiveMlbdOrigin(),
              total: mlbdItems.length,
              maxPage: mlbdRes.maxPage || 1,
              items: mlbdItems,
            }
          : null,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error)?.message || 'Catalog fetch failed' });
    }
  });

  // 3. DUAL-SITE SEARCH — Queries BOTH MovieBox & MovieLinkBD, Returns Strictly Separated Buckets
  app.get('/api/v1/search', async (req: Request, res: Response) => {
    const q = String(req.query.q || req.query.keyword || req.query.search || '').trim();
    const effectiveQ = transliterateV1Query(q);
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || '24'), 10) || 24));
    const subjectType = Math.max(0, parseInt(String(req.query.subjectType || '0'), 10) || 0);
    const source = String(req.query.source || 'all').toLowerCase();
    const lang = resolveRequestLang(req);
    const excludeAdult = shouldExcludeAdult(req);
    const strictFilter = String(req.query.strict || '1') !== '0';
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox';

    if (!q) {
      res.status(400).json({ ok: false, error: 'Missing ?q= search keyword.' });
      return;
    }

    try {
      const [mbDirect, mlbdRes] = await Promise.all([
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/search', {
              method: 'POST',
              body: { keyword: effectiveQ, page, perPage, subjectType },
              requireJwt: true,
              lang,
              cacheKey: `mb:search:v2:${effectiveQ.toLowerCase()}:${page}:${perPage}:${subjectType}`,
              cacheTtlMs: 2 * 60_000,
            })
          : Promise.resolve(null),
        includeMlbd
          ? bridge.fetchMlbdCatalog('/', page, effectiveQ).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
      ]);

      const mbData = (mbDirect?.data || {}) as { items?: unknown[]; pager?: unknown };
      let mbItems =
        includeMb && mbDirect?.ok && Array.isArray(mbData.items)
          ? mbData.items
              .map((raw) => mapMovieBoxRawSubjectToCard(raw))
              .filter((c): c is TaggedApiCard => c !== null)
          : [];
      let mlbdItems = includeMlbd ? tagMovieLinkBdCards(mlbdRes.items) : [];

      if (excludeAdult) {
        mbItems = mbItems.filter((c) => !c.isAdult);
        mlbdItems = mlbdItems.filter((c) => !c.isAdult);
      }

      // Drop completely unrelated fuzzy MovieBox noise (e.g. "God, Sex and Truth" for "Gopal Bhar"),
      // BUT preserve semantic/category/18+ searches ("18+", "ullu", "adult", "erotic", "hot", "midnight", "uncut", genres, languages)!
      const isSemanticOrAdultQuery =
        /(?:^|\b)(?:18\+?|adult|erotic|ullu|kooku|altbalaji|fliz|hotshots|hot|sex|porn|softcore|hentai|uncut|midnight|bhabhi|desix|romance|romantic|action|horror|comedy|thriller|anime|drama|hindi|bangla|bengali|korean|tamil|telugu|punjabi|bollywood|hollywood|south)(?:\b|$)/i.test(
          effectiveQ
        );
      if (strictFilter && !isSemanticOrAdultQuery && mbItems.length > 0) {
        const qTokens = normalizeForTitleMatch(effectiveQ).split(' ').filter((t) => t.length >= 2 && !MATCH_STOPWORDS.has(t));
        if (qTokens.length > 0) {
          mbItems = mbItems.filter((c) => {
            const hay = normalizeForTitleMatch(`${c.title} ${c.description || ''} ${c.genre || ''}`);
            return qTokens.some((tok) => hay.includes(tok));
          });
        }
      }

      // Rank MovieBox search results: exact/sequel match first, real full-length titles above 0s dummies & CAM prints
      if (mbItems.length > 1) {
        mbItems = [...mbItems].sort((a, b) => {
          const scoreCard = (c: TaggedApiCard): number => {
            let sc = computeTitleMatchScore(effectiveQ, c.title) * 100;
            const isSer = c.typeBadge === 'SERIES' || c.typeBadge === 'DRAMA' || c.typeBadge === 'ANIME';
            if (isSer || (c.durationSec && c.durationSec >= 1800)) sc += 12;
            else if (!c.durationSec) sc -= 10;
            if (/\[cam\]|\bhdtc\b|\bhdts\b/i.test(c.title)) sc -= 8;
            sc += (parseFloat(c.rating || '7.0') || 7.0) * 0.5;
            return sc;
          };
          return scoreCard(b) - scoreCard(a);
        });
      }

      if ((includeMb && mbItems.length === 0) || (includeMlbd && mlbdItems.length === 0)) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-CinePulse-Cache', 'skip');
      }

      res.json({
        ok: true,
        separated: true,
        query: q,
        ...(effectiveQ !== q ? { normalizedQuery: effectiveQ } : {}),
        source,
        page,
        excludeAdult,
        totalAcrossBothSites: mbItems.length + mlbdItems.length,
        moviebox: includeMb
          ? {
              source: 'moviebox',
              total: mbItems.length,
              pager: mbDirect?.ok ? mbData.pager || null : null,
              items: mbItems,
            }
          : null,
        movielinkbd: includeMlbd
          ? {
              source: 'movielinkbd',
              activeMirror: bridge.getActiveMlbdOrigin(),
              total: mlbdItems.length,
              maxPage: mlbdRes.maxPage || 1,
              items: mlbdItems,
            }
          : null,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error)?.message || 'Search failed' });
    }
  });

  // 4. SEARCH AUTO-SUGGEST — Both MovieBox & MovieLinkBD, Strictly Separated
  app.get('/api/v1/suggest', async (req: Request, res: Response) => {
    const q = String(req.query.q || req.query.keyword || '').trim();
    const effectiveQ = transliterateV1Query(q);
    const perPage = Math.max(1, Math.min(20, parseInt(String(req.query.perPage || '10'), 10) || 10));
    const source = String(req.query.source || 'all').toLowerCase();
    const lang = resolveRequestLang(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox';

    if (!q) {
      res.status(400).json({ ok: false, error: 'Missing ?q= parameter.' });
      return;
    }

    const [mbSug, mlbdSug] = await Promise.all([
      includeMb
        ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/search-suggest', {
            method: 'POST',
            body: { keyword: effectiveQ, perPage },
            lang,
            cacheKey: `mb:suggest:${effectiveQ.toLowerCase()}:${perPage}`,
            cacheTtlMs: 3 * 60_000,
          })
        : Promise.resolve(null),
      includeMlbd
        ? bridge
            .fetchMlbdCatalog('/', 1, effectiveQ)
            .then((r) => tagMovieLinkBdCards(r.items).filter((c) => !excludeAdult || !c.isAdult).slice(0, perPage))
            .catch(() => [] as TaggedApiCard[])
        : Promise.resolve([] as TaggedApiCard[]),
    ]);

    const mbSugData = (mbSug?.data || {}) as { items?: Array<Record<string, unknown>> };
    const rawMbSugItems = Array.isArray(mbSugData.items) ? mbSugData.items : [];
    const filteredMbSug = rawMbSugItems.filter((item) => {
      const word = String(item?.word || item?.title || '').trim();
      if (!word) return false;
      if (excludeAdult && ADULT_TEXT_RX.test(word)) return false;
      if (filterForeign && IRRELEVANT_HOT_SEARCH_RX.test(word)) return false;
      if (MUSIC_CLIP_TITLE_RX.test(word)) return false;
      // Drop staff/person-only suggestions (type === 2 in MovieBox suggest) when looking for titles
      if (filterForeign && Number(item?.type) === 2) return false;
      return true;
    });

    if (filteredMbSug.length === 0 && mlbdSug.length === 0) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-CinePulse-Cache', 'skip');
    }

    res.json({
      ok: true,
      separated: true,
      query: q,
      ...(effectiveQ !== q ? { normalizedQuery: effectiveQ } : {}),
      lang,
      excludeAdult,
      region: filterForeign ? 'south-asia' : 'global',
      moviebox: includeMb ? { source: 'moviebox', items: filteredMbSug } : null,
      movielinkbd: includeMlbd ? { source: 'movielinkbd', items: mlbdSug } : null,
    });
  });

  // 5. HOT / EVERYONE SEARCHING (#4)
  app.get('/api/v1/hot-search', async (req: Request, res: Response) => {
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/subject/everyone-search', {
      lang,
      region: geoRegion,
      cacheKey: 'mb:everyone-search',
      cacheTtlMs: 10 * 60_000,
    });
    let payload: unknown = r.data;
    if (r.ok && r.data && typeof r.data === 'object') {
      const d = r.data as { everyoneSearch?: Array<{ title?: string }> };
      if (Array.isArray(d.everyoneSearch)) {
        const cleaned = d.everyoneSearch.filter((item) => {
          const t = String(item?.title || '').trim();
          if (!t) return false;
          if (excludeAdult && ADULT_TEXT_RX.test(t)) return false;
          if (filterForeign && IRRELEVANT_HOT_SEARCH_RX.test(t)) return false;
          return true;
        });
        payload = { ...d, everyoneSearch: cleaned };
      }
    }
    res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=600');
    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      lang,
      excludeAdult,
      region: GEO_REGION_PRESETS[geoRegion].label,
      data: payload,
    });
  });

  // 6. REGIONAL / GLOBAL TRENDING (#5)
  app.get('/api/v1/trending', async (req: Request, res: Response) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || '28'), 10) || 28));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const r = await callMovieBoxUpstream(`/wefeed-h5api-bff/subject/trending?page=${page}&perPage=${perPage}`, {
      lang,
      region: geoRegion,
      cacheKey: `mb:trending:${page}:${perPage}`,
      cacheTtlMs: 5 * 60_000,
    });
    let payload: unknown = r.data;
    if (r.ok && r.data && typeof r.data === 'object') {
      const d = r.data as { subjectList?: unknown[] };
      if (Array.isArray(d.subjectList)) {
        const filtered = d.subjectList.filter((raw) => {
          const card = mapMovieBoxRawSubjectToCard(raw);
          if (!card) return false;
          if (excludeAdult && card.isAdult) return false;
          if (filterForeign && isIrrelevantForeignCard(card)) return false;
          return true;
        });
        payload = { ...d, subjectList: filtered };
      }
    }
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      lang,
      excludeAdult,
      region: GEO_REGION_PRESETS[geoRegion].label,
      data: payload,
    });
  });

  // 7. OFFICIAL RANKING LIST / TOP CHARTS (#6 — Supports ?id= OR ?list=top|movies|series|anime|hollywood|action|kdrama|bollywood|animation)
  app.get('/api/v1/ranking', async (req: Request, res: Response) => {
    const listPreset = String(req.query.list || '').trim().toLowerCase();
    const explicitId = String(req.query.id || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || '20'), 10) || 20));
    const source = String(req.query.source || 'moviebox').toLowerCase();
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source === 'all' || source === 'movielinkbd';

    const filterSpec = !explicitId && listPreset ? MB_RANKING_FILTER_SPECS[listPreset] : undefined;
    const resolvedId = explicitId || (!filterSpec ? MB_RANKING_PRESETS[listPreset] || '872031290915189720' : `filter:${listPreset}`);
    const mlbdRankingPath = filterSpec?.mlbdPath || '/mostwatch/7d';

    const [mbRes, mlbdRes] = await Promise.all([
      includeMb
        ? filterSpec
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: { ...filterSpec.body, page, perPage },
              lang,
              region: geoRegion,
              cacheKey: `mb:rank-filter:${listPreset}:${page}:${perPage}`,
              cacheTtlMs: 10 * 60_000,
            })
          : callMovieBoxUpstream(
              `/wefeed-h5api-bff/ranking-list/content?id=${encodeURIComponent(resolvedId)}&page=${page}&perPage=${perPage}`,
              {
                lang,
                region: geoRegion,
                cacheKey: `mb:ranking:${resolvedId}:${page}:${perPage}`,
                cacheTtlMs: 10 * 60_000,
              }
            )
        : Promise.resolve(null),
      includeMlbd
        ? bridge.fetchMlbdCatalog(mlbdRankingPath, page, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
        : Promise.resolve(null),
    ]);

    let mbFormattedData: Record<string, unknown> | null = null;
    if (includeMb && mbRes?.ok && mbRes.data && typeof mbRes.data === 'object') {
      const rawObj = mbRes.data as {
        title?: string;
        subjectList?: unknown[];
        items?: unknown[];
        pager?: unknown;
      };
      const rawArr = Array.isArray(rawObj.subjectList)
        ? rawObj.subjectList
        : Array.isArray(rawObj.items)
          ? rawObj.items
          : [];
      const filteredRaw = rawArr.filter((entry) => {
        const card = mapMovieBoxRawSubjectToCard(entry);
        if (!card) return false;
        if (excludeAdult && card.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(card)) return false;
        return true;
      });
      const mappedCards = filteredRaw
        .map((entry) => mapMovieBoxRawSubjectToCard(entry))
        .filter((c): c is TaggedApiCard => c !== null);

      mbFormattedData = {
        ...rawObj,
        title: filterSpec?.title || rawObj.title || 'Top Ranking',
        subjectList: filteredRaw,
        items: mappedCards,
        pager: rawObj.pager || null,
      };
    }

    const mlbdItems = mlbdRes
      ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult)
      : [];
    const ok = Boolean((mbRes && mbRes.ok) || (mlbdRes && mlbdItems.length > 0));
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      source,
      list: listPreset || (explicitId ? 'custom' : 'top'),
      id: resolvedId,
      lang,
      excludeAdult,
      presets: Object.keys(MB_RANKING_PRESETS),
      data: includeMb ? mbFormattedData ?? mbRes?.data ?? null : { title: filterSpec?.title || 'Most Watched', items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 },
      moviebox: includeMb ? mbFormattedData ?? mbRes?.data ?? null : null,
      movielinkbd: includeMlbd
        ? {
            source: 'movielinkbd',
            activeMirror: bridge.getActiveMlbdOrigin(),
            path: mlbdRankingPath,
            total: mlbdItems.length,
            maxPage: mlbdRes?.maxPage || 1,
            items: mlbdItems,
          }
        : null,
    });
  });

  // 8. DUAL-SOURCE BROWSE / FILTER (#7 — Supports MovieBox /subject/filter AND MovieLinkBD /filter?cat[]&genre[]&lang[]&yr[])
  app.get('/api/v1/filter', async (req: Request, res: Response) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || '24'), 10) || 24));
    const channelId = Math.max(1, parseInt(String(req.query.channelId || '1'), 10) || 1);
    const source = String(req.query.source || (req.query.cat ? 'all' : 'moviebox')).toLowerCase();
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req) && !req.query.country;
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source === 'all' || source === 'movielinkbd';

    const splitCsv = (val: unknown): string[] => {
      if (Array.isArray(val)) return val.flatMap((v) => String(v || '').split(',')).map((s) => s.trim()).filter(Boolean);
      return String(val || '').split(',').map((s) => s.trim()).filter(Boolean);
    };

    // Default to 'Hottest' so MovieBox never falls back to raw Nigerian/Yoruba 'ForYou' uploads
    const resolvedSort = String(req.query.sort || 'Hottest').trim() || 'Hottest';
    const body: Record<string, unknown> = { page, perPage, channelId, sort: resolvedSort };
    if (req.query.genre) body.genre = String(req.query.genre);
    if (req.query.country) body.country = String(req.query.country);
    if (req.query.year) body.year = String(req.query.year);
    if (req.query.classify) body.classify = String(req.query.classify);

    const mlbdCats = splitCsv(req.query.cat || req.query.category);
    const mlbdGenres = splitCsv(req.query.genre);
    const mlbdLangs = splitCsv(req.query.language || req.query.mlbdLang || (source === 'movielinkbd' ? req.query.lang : ''));
    const mlbdYears = splitCsv(req.query.year || req.query.yr);

    const [mbRes, mlbdRes] = await Promise.all([
      includeMb
        ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
            method: 'POST',
            body,
            lang,
            region: geoRegion,
            cacheKey: `mb:filter:${JSON.stringify(body)}`,
            cacheTtlMs: 5 * 60_000,
          })
        : Promise.resolve(null),
      includeMlbd && bridge.fetchMlbdFilter
        ? bridge
            .fetchMlbdFilter({
              cats: mlbdCats,
              genres: mlbdGenres,
              langs: mlbdLangs,
              years: mlbdYears,
              page,
            })
            .catch(() => ({ items: [] as MovieCardItem[], maxPage: 1, appliedPath: '/filter' }))
        : Promise.resolve(null),
    ]);

    let filteredMbData: unknown = mbRes?.data ?? null;
    if (includeMb && (excludeAdult || filterForeign) && mbRes?.ok && mbRes.data && typeof mbRes.data === 'object') {
      const mbObj = mbRes.data as { items?: unknown[]; subjectList?: unknown[] };
      const keepRaw = (raw: unknown): boolean => {
        if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return false;
        const c = mapMovieBoxRawSubjectToCard(raw);
        if (!c) return false;
        if (excludeAdult && c.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(c)) return false;
        return true;
      };
      const nextObj: Record<string, unknown> = { ...mbObj };
      if (Array.isArray(mbObj.items)) nextObj.items = mbObj.items.filter(keepRaw);
      if (Array.isArray(mbObj.subjectList)) nextObj.subjectList = mbObj.subjectList.filter(keepRaw);
      filteredMbData = nextObj;
    }

    const mlbdItems = mlbdRes
      ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult)
      : [];
    const ok = Boolean((mbRes && mbRes.ok) || (mlbdRes && mlbdItems.length > 0) || includeMlbd);
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      separated: true,
      source,
      page,
      lang,
      excludeAdult,
      data: includeMb ? filteredMbData : { items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 },
      moviebox: includeMb ? filteredMbData : null,
      movielinkbd: includeMlbd
        ? {
            source: 'movielinkbd',
            activeMirror: bridge.getActiveMlbdOrigin(),
            appliedPath: mlbdRes?.appliedPath || '/filter',
            total: mlbdItems.length,
            maxPage: mlbdRes?.maxPage || 1,
            items: mlbdItems,
          }
        : null,
    });
  });

  // 9. FILTER OPTIONS TREE (#8 — Both MovieBox & MovieLinkBD)
  app.get('/api/v1/filter-options', async (req: Request, res: Response) => {
    const lang = resolveRequestLang(req);
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/filter', {
      lang,
      cacheKey: 'mb:filter-tree',
      cacheTtlMs: 60 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      lang,
      data: r.data,
      moviebox: r.data,
      movielinkbd: MLBD_FILTER_OPTIONS,
    });
  });

  // 10. DUAL-SOURCE OTT PLATFORM PLAYLIST (#9 — Supports MovieBox Platforms + ALL 17 MovieLinkBD OTTs like Chorki/Hoichoi/Bongo/Deepto/iScreen/Zee5/Netflix)
  app.get('/api/v1/platform', async (req: Request, res: Response) => {
    const rawPlatform = String(req.query.platform || 'Netflix').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(6, parseInt(String(req.query.perPage || '6'), 10) || 6));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);

    const normalizedSlug = rawPlatform.toLowerCase().replace(/[^a-z0-9]/g, '');
    const mlbdOttSlugMap: Record<string, string> = {
      chorki: 'chorki',
      hoichoi: 'hoichoi',
      bongo: 'bongo',
      bongobd: 'bongo',
      deepto: 'deepto',
      deeptoplay: 'deepto',
      iscreen: 'iscreen',
      netflix: 'netflix',
      prime: 'prime',
      primevideo: 'prime',
      amazonprime: 'prime',
      jiohotstar: 'jiohotstar',
      hotstar: 'jiohotstar',
      disneyhotstar: 'jiohotstar',
      zee5: 'zee5',
      sonyliv: 'sonyliv',
      mxplayer: 'mxplayer',
      crunchyroll: 'crunchyroll',
      disney: 'disney',
      disneyplus: 'disney',
      hbomax: 'hbomax',
      hbo: 'hbomax',
      hulu: 'hulu',
      paramount: 'paramount',
      paramountplus: 'paramount',
      viki: 'viki',
    };
    const matchedMlbdOtt = mlbdOttSlugMap[normalizedSlug] || '';

    // Exact canonical platform names accepted by MovieBox /wefeed-h5api-bff/platform/play-list
    // (discovered from live platformList: Netflix, PrimeVideo, Disney, AppleTV, Viu, Hulu, Zee5, Vivamax, Hoichoi, Showmax)
    const mbCanonicalPlatformMap: Record<string, string> = {
      netflix: 'Netflix',
      prime: 'PrimeVideo',
      primevideo: 'PrimeVideo',
      amazonprime: 'PrimeVideo',
      disney: 'Disney',
      disneyplus: 'Disney',
      appletv: 'AppleTV',
      appletvplus: 'AppleTV',
      viu: 'Viu',
      hulu: 'Hulu',
      zee5: 'Zee5',
      vivamax: 'Vivamax',
      hoichoi: 'Hoichoi',
      showmax: 'Showmax',
      hbo: 'HBO',
      hbomax: 'HBO',
    };
    const canonicalMbPlatform = mbCanonicalPlatformMap[normalizedSlug] || '';

    const isBanglaRegionalOtt = ['chorki', 'bongo', 'deepto', 'iscreen'].includes(matchedMlbdOtt);
    const isIndianRegionalOtt = ['sonyliv', 'mxplayer', 'jiohotstar'].includes(matchedMlbdOtt);

    const source = String(req.query.source || 'all').toLowerCase();
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox' && Boolean(matchedMlbdOtt);

    // If platform isn't natively supported by MovieBox /platform/play-list, fall back to a matching MovieBox /subject/filter
    const mbFallbackFilterBody: Record<string, unknown> | null = !canonicalMbPlatform
      ? isBanglaRegionalOtt
        ? { page, perPage: Math.max(perPage, 20), channelId: 1, country: 'Bangladesh', sort: 'Hottest' }
        : isIndianRegionalOtt
          ? { page, perPage: Math.max(perPage, 20), channelId: 2, country: 'India', sort: 'Hottest' }
          : normalizedSlug === 'crunchyroll'
            ? { page, perPage: Math.max(perPage, 20), channelId: 1006, sort: 'Hottest' }
            : normalizedSlug === 'viki'
              ? { page, perPage: Math.max(perPage, 20), channelId: 2, country: 'South Korea', sort: 'Hottest' }
              : { page, perPage: Math.max(perPage, 20), channelId: 2, country: 'United States', sort: 'Hottest' }
      : null;

    const effectiveMbPlatform = canonicalMbPlatform || rawPlatform;

    const [mbRes, mlbdRes] = await Promise.all([
      includeMb
        ? mbFallbackFilterBody
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: mbFallbackFilterBody,
              lang,
              region: geoRegion,
              cacheKey: `mb:platform-reg:${normalizedSlug || 'us'}:${page}:${perPage}`,
              cacheTtlMs: 10 * 60_000,
            })
          : callMovieBoxUpstream(
              `/wefeed-h5api-bff/platform/play-list?page=${page}&perPage=${perPage}&platform=${encodeURIComponent(effectiveMbPlatform)}`,
              {
                lang,
                region: geoRegion,
                cacheKey: `mb:platform:${effectiveMbPlatform}:${page}:${perPage}`,
                cacheTtlMs: 10 * 60_000,
              }
            )
        : Promise.resolve(null),
      includeMlbd
        ? bridge.fetchMlbdCatalog(`/ott/${matchedMlbdOtt}`, page, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
        : Promise.resolve(null),
    ]);

    let filteredMbPlatformData: unknown = mbRes?.data ?? null;
    if (includeMb && mbRes?.ok && mbRes.data && typeof mbRes.data === 'object') {
      const mbObj = mbRes.data as {
        items?: unknown[];
        subjectList?: unknown[];
        subjects?: unknown[];
        monthList?: Array<{ subjects?: unknown[]; [key: string]: unknown }>;
      };
      const keepRaw = (raw: unknown): boolean => {
        if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return false;
        const c = mapMovieBoxRawSubjectToCard(raw);
        if (!c) return false;
        if (excludeAdult && c.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(c)) return false;
        return true;
      };
      const nextObj: Record<string, unknown> = { ...mbObj };
      if (Array.isArray(mbObj.items)) nextObj.items = mbObj.items.filter(keepRaw);
      if (Array.isArray(mbObj.subjectList)) nextObj.subjectList = mbObj.subjectList.filter(keepRaw);
      if (Array.isArray(mbObj.subjects)) nextObj.subjects = mbObj.subjects.filter(keepRaw);
      if (Array.isArray(mbObj.monthList)) {
        const filteredMonths = mbObj.monthList.map((m) =>
          m && typeof m === 'object' && Array.isArray(m.subjects)
            ? { ...m, subjects: m.subjects.filter(keepRaw) }
            : m
        );
        nextObj.monthList = filteredMonths;
        if (!Array.isArray(nextObj.items)) {
          const flattened: unknown[] = [];
          const seenIds = new Set<string>();
          for (const m of filteredMonths) {
            const subs = Array.isArray((m as { subjects?: unknown[] })?.subjects)
              ? ((m as { subjects: unknown[] }).subjects)
              : [];
            for (const rawSub of subs) {
              const sid = String((rawSub as { subjectId?: string })?.subjectId || '');
              if (sid && seenIds.has(sid)) continue;
              if (sid) seenIds.add(sid);
              flattened.push(rawSub);
            }
          }
          nextObj.items = flattened;
        }
      }
      filteredMbPlatformData = nextObj;
    }

    const mlbdItems = mlbdRes
      ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult)
      : [];
    const ok = Boolean((mbRes && mbRes.ok) || (mlbdRes && mlbdItems.length > 0));
    if (!ok) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-CinePulse-Cache', 'skip');
    }
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      separated: true,
      source,
      platform: rawPlatform,
      perPage,
      lang,
      availableMlbdOtts: MLBD_OTT_PLATFORMS.map((o) => o.slug),
      data:
        includeMb && mbRes?.ok
          ? filteredMbPlatformData
          : includeMlbd
            ? { items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 }
            : filteredMbPlatformData,
      moviebox: includeMb ? filteredMbPlatformData : null,
      movielinkbd: includeMlbd
        ? {
            source: 'movielinkbd',
            activeMirror: bridge.getActiveMlbdOrigin(),
            ottPath: `/ott/${matchedMlbdOtt}`,
            total: mlbdItems.length,
            maxPage: mlbdRes?.maxPage || 1,
            items: mlbdItems,
          }
        : null,
    });
  });

  async function resolveTitleToMovieBoxSubject(
    rawTitle: string,
    opts?: { excludeAdult?: boolean }
  ): Promise<{ subjectId: string; detailPath: string; title: string; isSeries: boolean } | null> {
    const clean = (rawTitle || '').trim().slice(0, 120);
    if (!clean) return null;
    const effectiveTitle = transliterateV1Query(clean);
    const excludeAdult = opts?.excludeAdult === true;
    const cacheKey = `mb:title-resolve:v3:${excludeAdult ? 'safe' : 'all'}:${effectiveTitle.toLowerCase()}`;
    const cached = v1Cache.get(cacheKey) as
      | { subjectId: string; detailPath: string; title: string; isSeries: boolean }
      | null
      | undefined;
    if (cached !== undefined) return cached;

    const searchRes = await callMovieBoxUpstream('/wefeed-h5api-bff/subject/search', {
      method: 'POST',
      body: { keyword: effectiveTitle, page: 1, perPage: 16, subjectType: 0 },
      requireJwt: true,
    });
    const items = Array.isArray((searchRes.data as { items?: unknown[] })?.items)
      ? ((searchRes.data as { items: unknown[] }).items)
      : [];
    const cards = items
      .map((raw) => mapMovieBoxRawSubjectToCard(raw))
      .filter((c): c is TaggedApiCard => {
        if (!c || !c.subjectId) return false;
        if (excludeAdult && c.isAdult) return false;
        return true;
      });

    if (cards.length === 0) {
      v1Cache.set(cacheKey, null, 3 * 60_000);
      return null;
    }

    // Strict title matching + playability bonus (prefer real full-length movies/series over 0s placeholders & CAM prints)
    let best: { card: TaggedApiCard; totalScore: number } | null = null;
    for (const card of cards) {
      const baseScore = computeTitleMatchScore(effectiveTitle, card.title);
      if (baseScore < 0.6) continue;
      const isSer = card.typeBadge === 'SERIES' || card.typeBadge === 'DRAMA' || card.typeBadge === 'ANIME';
      let bonus = 0;
      if (isSer || (card.durationSec && card.durationSec >= 1800)) bonus += 0.1;
      else if (!card.durationSec) bonus -= 0.14;
      if (/\[cam\]|\bhdtc\b|\bhdts\b/i.test(card.title)) bonus -= 0.05;
      const totalScore = baseScore + bonus;
      if (!best || totalScore > best.totalScore) {
        best = { card, totalScore };
      }
    }

    if (!best) {
      v1Cache.set(cacheKey, null, 3 * 60_000);
      return null;
    }

    const picked = best.card;
    const resolved = {
      subjectId: picked.subjectId || '',
      detailPath: picked.detailPath || 'movie',
      title: picked.title || effectiveTitle,
      isSeries: picked.typeBadge === 'SERIES' || picked.typeBadge === 'DRAMA' || picked.typeBadge === 'ANIME',
    };
    if (resolved.subjectId) {
      v1Cache.set(cacheKey, resolved, 10 * 60_000);
      return resolved;
    }
    return null;
  }

  async function resolveTitleToMovieLinkBdPath(
    rawTitle: string,
    opts?: { excludeAdult?: boolean }
  ): Promise<{ path: string; title: string } | null> {
    const clean = (rawTitle || '').trim().slice(0, 120);
    if (!clean) return null;
    const effectiveTitle = transliterateV1Query(clean);
    const excludeAdult = opts?.excludeAdult === true;
    const mlRes = await bridge
      .fetchMlbdCatalog('/', 1, effectiveTitle)
      .catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }));
    const tagged = tagMovieLinkBdCards(mlRes.items).filter((c) => !excludeAdult || !c.isAdult);
    if (tagged.length === 0) return null;
    const strictHit = findStrictTitleMatch(effectiveTitle, tagged, (c) => c.title, 0.58);
    if (!strictHit || !strictHit.item.path) return null;
    return { path: strictHit.item.path, title: strictHit.item.title };
  }

  // 11. FULL DETAILS — Strictly Source-Isolated (Supports ?path=, ?id=, OR direct ?title=)
  app.get('/api/v1/details', async (req: Request, res: Response) => {
    const rawPath = String(req.query.path || req.query.url || '').trim();
    const subjectId = String(req.query.id || req.query.subjectId || '').trim();
    const slug = String(req.query.slug || req.query.detailPath || 'movie').trim();
    const titleHint = String(req.query.title || req.query.q || '').trim().slice(0, 120);
    const explicitSource = String(req.query.source || '').trim().toLowerCase();
    const excludeAdult = shouldExcludeAdult(req);

    let targetPath = rawPath;
    if (!targetPath && subjectId) {
      targetPath = `/mb/${subjectId}/${slug}`;
    }

    // Direct ?title= resolution when neither ?path= nor ?id= is provided (strict matching on both sources!)
    if (!targetPath && titleHint) {
      if (explicitSource === 'movielinkbd') {
        const mlMatch = await resolveTitleToMovieLinkBdPath(titleHint, { excludeAdult });
        if (mlMatch?.path) targetPath = mlMatch.path;
      } else {
        const mbMatch = await resolveTitleToMovieBoxSubject(titleHint, { excludeAdult });
        if (mbMatch?.subjectId) {
          targetPath = `/mb/${mbMatch.subjectId}/${mbMatch.detailPath}`;
        } else if (explicitSource !== 'moviebox') {
          const mlMatch = await resolveTitleToMovieLinkBdPath(titleHint, { excludeAdult });
          if (mlMatch?.path) targetPath = mlMatch.path;
        }
      }
      if (!targetPath) {
        res.status(404).json({ ok: false, error: `No title found matching "${titleHint}".` });
        return;
      }
    }

    if (!targetPath) {
      res.status(400).json({
        ok: false,
        error: 'Provide ?title=Squid+Game, ?id=<subjectId>, or ?path=/mb/<subjectId>/<slug> or /movie/<mlbd-slug>',
      });
      return;
    }

    const isMovieBoxPath = targetPath.startsWith('/mb/');
    if (explicitSource === 'moviebox' && !isMovieBoxPath) {
      res.status(400).json({
        ok: false,
        error: 'Source mismatch: source=moviebox requires a /mb/<subjectId>/<slug> path or ?subjectId=.',
      });
      return;
    }
    if (explicitSource === 'movielinkbd' && isMovieBoxPath) {
      res.status(400).json({
        ok: false,
        error: 'Source mismatch: source=movielinkbd cannot load a MovieBox (/mb/...) path.',
      });
      return;
    }

    const resolvedSource: SourceTag = isMovieBoxPath ? 'moviebox' : 'movielinkbd';

    try {
      const detail = isMovieBoxPath
        ? await bridge.fetchMbDetail(targetPath)
        : await bridge.fetchMlbdDetail(targetPath, titleHint);

      if (!detail) {
        res.status(404).json({ ok: false, source: resolvedSource, error: 'Title details not found.' });
        return;
      }

      const apiOrigin = getPublicApiOrigin(req);
      const rawApiKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || '').trim();
      const keySuffix = rawApiKey ? `&api_key=${encodeURIComponent(rawApiKey)}` : '';

      // Strictly strip any cross-source relatedSeasons & resolve client-playable direct HTTPS URLs
      const isolatedRelatedSeasons = isMovieBoxPath
        ? tagMovieBoxCards(detail.relatedSeasons || [])
        : tagMovieLinkBdCards(detail.relatedSeasons || []);

      const isolatedEpisodes = (detail.episodes || []).map((ep) => {
        const epResolveUrl =
          !isMovieBoxPath && apiOrigin
            ? `${apiOrigin}/api/v1/stream?path=${encodeURIComponent(targetPath)}&se=${encodeURIComponent(String(ep.season || 1))}&ep=${encodeURIComponent(String(ep.number || 1))}${keySuffix}`
            : undefined;
        return {
          ...ep,
          source: resolvedSource,
          ...(epResolveUrl ? { streamEndpoint: epResolveUrl } : {}),
          sources: mapClientSources(ep.sources || [], apiOrigin, rawApiKey, {
            directOnly: true,
            sourceHint: resolvedSource,
            resolveStreamUrl: epResolveUrl,
          }),
        };
      });

      const isolatedDetail = {
        ...detail,
        source: resolvedSource,
        episodes: isolatedEpisodes,
        relatedSeasons: isolatedRelatedSeasons,
        downloadButtons: mapClientDownloadButtons(detail.downloadButtons || [], apiOrigin, rawApiKey),
      };

      const seasons = Array.from(
        new Set(isolatedEpisodes.map((e) => e.season).filter((s): s is number => s !== null && s > 0))
      ).sort((a, b) => a - b);

      res.json({
        ok: true,
        separated: true,
        source: resolvedSource,
        totalSeasons: seasons.length || (detail.typeBadge === 'SERIES' ? 1 : 0),
        seasons,
        totalEpisodes: isolatedEpisodes.length,
        playbackHeaders: buildStreamPlaybackHeaders('', resolvedSource),
        proxyHeaders: {},
        detail: isolatedDetail,
      });
    } catch (err) {
      res.status(500).json({ ok: false, source: resolvedSource, error: (err as Error)?.message || 'Detail fetch failed' });
    }
  });

  // 12. DIRECT MP4 / MKV / HLS PLAY STREAMS (#11 — Direct Playable Media Only + MovieLinkBD FSL Direct Resolver + HTTP 206 CORS Proxy Backup)
  app.get('/api/v1/stream', async (req: Request, res: Response) => {
    let subjectId = String(req.query.subjectId || req.query.id || '').trim();
    let detailPath = String(req.query.detailPath || req.query.slug || 'movie').trim();
    let rawPathParam = String(req.query.path || '').trim();
    const explicitSource = String(req.query.source || '').trim().toLowerCase();
    const excludeAdult = shouldExcludeAdult(req);
    const hasExplicitSe = req.query.se !== undefined || req.query.season !== undefined;
    const hasExplicitEp = req.query.ep !== undefined || req.query.episode !== undefined;
    let se = Math.max(0, parseInt(String(req.query.se || req.query.season || '0'), 10) || 0);
    let ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || '0'), 10) || 0);
    const titleQuery = String(req.query.title || req.query.q || '').trim().slice(0, 120);
    let title = titleQuery || detailPath;
    const lang = String(req.query.lang || 'Original Audio').trim();
    const includeEmbeds = String(req.query.includeEmbeds || '0') === '1';
    const apiOrigin = getPublicApiOrigin(req);
    const streamAuthHdr = String(req.headers.authorization || '').trim();
    const streamBearerKey = streamAuthHdr.toLowerCase().startsWith('bearer ') ? streamAuthHdr.slice(7).trim() : '';
    const rawApiKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || streamBearerKey || '').trim();

    const serveMlbdDirectStream = async (mlbdPath: string): Promise<void> => {
      const mlbdDetail = await bridge.fetchMlbdDetail(mlbdPath, titleQuery);
      if (!mlbdDetail) {
        res.status(404).json({ ok: false, source: 'movielinkbd', error: 'MovieLinkBD title not found.', sources: [] });
        return;
      }
      const episodes = mlbdDetail.episodes || [];
      const explicitSeOrEpRequested = hasExplicitSe || hasExplicitEp;
      const exactMatchedEp =
        se > 0 || ep > 0
          ? episodes.find((e) => {
              const sMatch = se <= 0 || (e.season || 1) === se;
              if (!sMatch) return false;
              if (ep <= 0) return true;
              if (e.number === ep) return true;
              if (
                typeof e.rangeStart === 'number' &&
                typeof e.rangeEnd === 'number' &&
                ep >= e.rangeStart &&
                ep <= e.rangeEnd
              ) {
                return true;
              }
              return false;
            })
          : null;

      // Strictly prevent returning a different episode when a specific season/episode was requested!
      if (explicitSeOrEpRequested && (se > 0 || ep > 0) && !exactMatchedEp) {
        res.status(404).json({
          ok: false,
          source: 'movielinkbd',
          resolvedTitle: mlbdDetail.title,
          path: mlbdPath,
          season: se,
          episode: ep,
          totalEpisodes: episodes.length,
          availableEpisodes: episodes.slice(0, 50).map((e) => ({
            season: e.season || 1,
            episode: e.number,
            rangeStart: e.rangeStart,
            rangeEnd: e.rangeEnd,
            label: e.label,
          })),
          error: `Requested episode S${String(se || 1).padStart(2, '0')}E${String(ep || 0).padStart(2, '0')} not found for "${mlbdDetail.title}".`,
          sources: [],
        });
        return;
      }

      const matchedEp = exactMatchedEp || (!explicitSeOrEpRequested ? episodes[0] : null);

      const rawEpSources = matchedEp?.sources || [];
      const resolvedDirectRaw = bridge.resolveMlbdDirectStreams
        ? await bridge.resolveMlbdDirectStreams(rawEpSources, mlbdPath)
        : rawEpSources;

      const directSources = mapClientSources(resolvedDirectRaw, apiOrigin, rawApiKey, {
        directOnly: true,
        sourceHint: 'movielinkbd',
      });
      // Non-blocking startup chunk pre-warm on primary playable source so client playback starts in ~0ms
      const topMlbdPlayable = directSources.find((s) => s.format === 'mp4' || s.format === 'mkv');
      if (topMlbdPlayable?.url && (!topMlbdPlayable.proxyUrl || !topMlbdPlayable.proxyUrl.includes('workers.dev'))) {
        bridge.prewarmStreamUrl?.(topMlbdPlayable.url);
      }
      const clientDownloads = mapClientDownloadButtons(mlbdDetail.downloadButtons || [], apiOrigin, rawApiKey);
      res.setHeader('Cache-Control', 'private, max-age=20');
      res.json({
        ok: true,
        source: 'movielinkbd',
        mode: 'direct-with-cors-206-proxy',
        resolvedTitle: mlbdDetail.title,
        path: mlbdPath,
        season: matchedEp?.season || se,
        episode: matchedEp?.number || ep,
        episodeLabel: matchedEp?.label || null,
        totalEpisodes: episodes.length,
        playbackHeaders: buildStreamPlaybackHeaders('', 'movielinkbd'),
        proxyHeaders: {},
        muteIntroSeconds: 7,
        introMuteWindow: { startSec: 0, endSec: 7 },
        directMediaCount: directSources.length,
        directMp4Count: directSources.filter((s) => s.format === 'mp4' || s.format === 'mkv').length,
        directHlsCount: directSources.filter((s) => s.format === 'hls').length,
        sources: directSources.map((s) => ({ ...s, muteIntroSeconds: 7 })),
        downloads: clientDownloads,
        ...(directSources.length === 0
          ? {
              note: 'No direct playable video stream available for this episode/title (only archive/external download links exist).',
            }
          : {}),
      });
    };

    try {
      // Support MovieLinkBD ?path=/movie/... or ?path=/series/... directly if provided
      if (!subjectId && rawPathParam && !rawPathParam.startsWith('/mb/')) {
        await serveMlbdDirectStream(rawPathParam);
        return;
      }

      if (!subjectId && rawPathParam.startsWith('/mb/')) {
        const mbParts = rawPathParam.replace(/^\/mb\//, '').split('/').filter(Boolean);
        if (mbParts[0]) subjectId = mbParts[0];
        if (mbParts[1]) detailPath = mbParts[1];
      }

      if (!subjectId && titleQuery) {
        if (explicitSource === 'movielinkbd') {
          const mlMatch = await resolveTitleToMovieLinkBdPath(titleQuery, { excludeAdult });
          if (!mlMatch) {
            res.status(404).json({
              ok: false,
              source: 'movielinkbd',
              error: `No matching MovieLinkBD title found for "${titleQuery}".`,
              sources: [],
            });
            return;
          }
          await serveMlbdDirectStream(mlMatch.path);
          return;
        }

        const matched = await resolveTitleToMovieBoxSubject(titleQuery, { excludeAdult });
        if (matched) {
          subjectId = matched.subjectId;
          detailPath = matched.detailPath;
          title = matched.title;
          if (matched.isSeries && !hasExplicitSe && !hasExplicitEp) {
            se = 1;
            ep = 1;
          }
        } else if (explicitSource !== 'moviebox') {
          // Strict fallback to MovieLinkBD for Bangla / Chorki / South titles not on MovieBox
          const mlMatch = await resolveTitleToMovieLinkBdPath(titleQuery, { excludeAdult });
          if (mlMatch) {
            rawPathParam = mlMatch.path;
            await serveMlbdDirectStream(mlMatch.path);
            return;
          }
          res.status(404).json({
            ok: false,
            error: `No matching title found for "${titleQuery}".`,
            sources: [],
          });
          return;
        } else {
          res.status(404).json({
            ok: false,
            source: 'moviebox',
            error: `No matching MovieBox title found for "${titleQuery}".`,
            sources: [],
          });
          return;
        }
      }

      if (!subjectId) {
        res.status(400).json({
          ok: false,
          error: 'Provide ?subjectId=<id>, ?title=Lucifer&se=1&ep=1, or ?path=/movie/...',
        });
        return;
      }

      let resolvedSe = se;
      let resolvedEp = ep;
      let playRes = await bridge.fetchMbPlayStreams(subjectId, detailPath, resolvedSe, resolvedEp, title, lang, '');

      // Safe bidirectional fallback between Movie (se=0, ep=0) and Series Ep 1 (se=1, ep=1):
      // Many client APKs pass se=0&ep=0 for ShortTV/Series OR se=1&ep=1 by default for Movies (e.g. Godzilla Minus Zero).
      // We still NEVER substitute a different episode when a caller asks for S02+ or E02+ (e.g. se=2&ep=5).
      if (playRes.sources.length === 0 && resolvedSe === 0 && resolvedEp === 0) {
        const seriesFallback = await bridge.fetchMbPlayStreams(subjectId, detailPath, 1, 1, title, lang, '');
        if (seriesFallback.sources.length > 0) {
          playRes = seriesFallback;
          resolvedSe = 1;
          resolvedEp = 1;
        }
      } else if (playRes.sources.length === 0 && resolvedSe === 1 && resolvedEp === 1) {
        const movieFallback = await bridge.fetchMbPlayStreams(subjectId, detailPath, 0, 0, title, lang, '');
        if (movieFallback.sources.length > 0) {
          playRes = movieFallback;
          resolvedSe = 0;
          resolvedEp = 0;
        }
      }

      if (playRes.sources.length === 0) {
        res.status(404).json({
          ok: false,
          source: 'moviebox',
          resolvedTitle: title,
          subjectId,
          detailPath,
          season: resolvedSe,
          episode: resolvedEp,
          error: `Requested stream (S${String(resolvedSe).padStart(2, '0')}E${String(resolvedEp).padStart(2, '0')}) not found for "${title}".`,
          sources: [],
        });
        return;
      }

      // Strictly direct playable MP4 / HLS streams ONLY in `sources` (zero HTML/embed pages!)
      // NOTE: Clients should play `source.url` directly from upstream CDN (0 bytes through Render!).
      // `source.proxyUrl` is provided strictly as an optional CORS fallback for web browsers.
      const clientDirectSources = mapClientSources(playRes.sources, apiOrigin, rawApiKey, {
        directOnly: true,
        sourceHint: 'moviebox',
      });
      // Non-blocking startup chunk pre-warm (first 512KB + 256KB tail moov atom) for instant 0ms video start!
      const topMbPlayable = clientDirectSources.find((s) => s.format === 'mp4' || s.format === 'mkv');
      if (topMbPlayable?.url) {
        bridge.prewarmStreamUrl?.(topMbPlayable.url);
      }
      const clientDownloads = mapClientDownloadButtons(playRes.buttons, apiOrigin, rawApiKey);

      let adFreeEmbeds: Array<{
        name: string;
        url: string;
        type: 'iframe';
        format: 'iframe';
        adFree: boolean;
        sandbox: string;
        referrerPolicy: string;
        iframeHtml: string;
      }> = [];
      let imdbId: string | null = null;
      let tmdbId: string | null = null;
      if (includeEmbeds) {
        const isSeriesItem = resolvedSe > 0;
        imdbId =
          (await Promise.race([
            bridge.resolveImdbId(title, '', isSeriesItem),
            new Promise<string>((r) => setTimeout(() => r(''), 1400)),
          ])) || null;
        if (imdbId && bridge.resolveTmdbId) {
          tmdbId =
            (await Promise.race([
              bridge.resolveTmdbId(imdbId, isSeriesItem),
              new Promise<string>((r) => setTimeout(() => r(''), 1400)),
            ])) || null;
        }
        if ((imdbId || tmdbId) && bridge.buildAdFreeEmbeds) {
          adFreeEmbeds = bridge.buildAdFreeEmbeds(imdbId || '', tmdbId || '', resolvedSe, resolvedEp);
        }
      }

      const defaultPlaybackHeaders = buildStreamPlaybackHeaders('', 'moviebox');
      res.setHeader('Cache-Control', 'private, max-age=20');
      res.json({
        ok: true,
        source: 'moviebox',
        mode: 'direct-with-cors-206-proxy',
        resolvedTitle: title,
        subjectId,
        detailPath,
        streamId: playRes.streamId || null,
        season: resolvedSe,
        episode: resolvedEp,
        imdbId,
        ...(tmdbId ? { tmdbId } : {}),
        playbackHeaders: defaultPlaybackHeaders,
        proxyHeaders: {},
        muteIntroSeconds: 0,
        introMuteWindow: null,
        directMediaCount: clientDirectSources.length,
        directMp4Count: clientDirectSources.filter((s) => s.format === 'mp4').length,
        directHlsCount: clientDirectSources.filter((s) => s.format === 'hls').length,
        sources: clientDirectSources,
        downloads: clientDownloads,
        ...(includeEmbeds ? { embeds: adFreeEmbeds } : {}),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error)?.message || 'Stream resolution failed' });
    }
  });

  // 13. OFFICIAL SUBTITLES / CAPTIONS (#12 — Includes CORS * SRT & WebVTT Proxy URLs for Browser & Android!)
  app.get('/api/v1/captions', async (req: Request, res: Response) => {
    const subjectId = String(req.query.subjectId || req.query.id || '').trim();
    let streamId = String(req.query.streamId || req.query.stream_id || '').trim();
    const detailPath = String(req.query.detailPath || req.query.slug || 'movie').trim();
    const se = Math.max(0, parseInt(String(req.query.se || req.query.season || '0'), 10) || 0);
    const ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || '0'), 10) || 0);

    if (!subjectId) {
      res.status(400).json({ ok: false, error: 'Provide ?subjectId=<id>&streamId=<streamId> (or ?subjectId=<id>&se=1&ep=1).' });
      return;
    }

    // Auto-resolve streamId if caller only supplied subjectId (+ optional se/ep)
    if (!streamId) {
      try {
        let playRes = await bridge.fetchMbPlayStreams(subjectId, detailPath, se, ep, detailPath, 'Original Audio', '');
        if (!playRes.streamId && se === 0 && ep === 0) {
          playRes = await bridge.fetchMbPlayStreams(subjectId, detailPath, 1, 1, detailPath, 'Original Audio', '');
        }
        streamId = playRes.streamId || '';
      } catch {
        // continue with empty streamId check below
      }
    }

    if (!streamId) {
      res.status(400).json({ ok: false, error: 'Could not resolve streamId. Pass ?subjectId=<id>&streamId=<streamId>.' });
      return;
    }

    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/subject/caption?format=MP4&id=${encodeURIComponent(streamId)}&subjectId=${encodeURIComponent(subjectId)}&detailPath=${encodeURIComponent(detailPath)}`,
      {
        referer: `${MB_CLASSIC_WEB}/movies/${encodeURIComponent(detailPath)}?id=${encodeURIComponent(subjectId)}`,
        cacheKey: `mb:cap:${subjectId}:${streamId}`,
        cacheTtlMs: 20 * 60_000,
      }
    );

    const apiOrigin = getPublicApiOrigin(req);
    const rawApiKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || '').trim();
    const keySuffix = rawApiKey ? `&api_key=${encodeURIComponent(rawApiKey)}` : '';
    const rawCaptions = Array.isArray((r.data as { captions?: unknown[] } | null)?.captions)
      ? ((r.data as { captions: Array<Record<string, unknown>> }).captions)
      : [];

    const captions = rawCaptions
      .map((c) => {
        const directUrl = String(c.url || '').trim();
        if (!directUrl || !/^https?:\/\//i.test(directUrl)) return null;
        const cfSubProxy = isCloudflareEdgeEnabled()
          ? buildCloudflareEdgeUrl(directUrl, { kind: 'sub' })
          : null;
        const cfVttProxy = isCloudflareEdgeEnabled()
          ? buildCloudflareEdgeUrl(directUrl, { kind: 'sub', format: 'vtt' })
          : null;
        const tok = !cfSubProxy && bridge.encodeGatewayUrl ? bridge.encodeGatewayUrl(directUrl) : '';
        const proxyUrl = cfSubProxy
          ? cfSubProxy
          : tok && apiOrigin
          ? `${apiOrigin}/api/mb-subtitle-srt?t=${encodeURIComponent(tok)}${keySuffix}`
          : directUrl;
        const vttUrl = cfVttProxy
          ? cfVttProxy
          : tok && apiOrigin
          ? `${apiOrigin}/api/mb-subtitle-srt?t=${encodeURIComponent(tok)}&format=vtt${keySuffix}`
          : directUrl;
        return {
          id: String(c.id || ''),
          lang: String(c.lan || c.lang || 'en'),
          label: String(c.lanName || c.label || c.lan || 'Subtitle'),
          url: directUrl,
          proxyUrl,
          vttUrl,
          size: Number(c.size || 0) || 0,
        };
      })
      .filter(Boolean);

    res.status(r.ok ? 200 : r.status).json({
      ok: r.ok,
      subjectId,
      streamId,
      totalCaptions: captions.length,
      captions,
      data: r.data,
    });
  });

  // 14. RELATED / SIMILAR MOVIES (#13)
  app.get('/api/v1/related', async (req: Request, res: Response) => {
    const subjectId = String(req.query.subjectId || req.query.id || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(30, parseInt(String(req.query.perPage || '18'), 10) || 18));
    if (!subjectId) {
      res.status(400).json({ ok: false, error: 'Missing ?subjectId= parameter.' });
      return;
    }
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/subject/detail-rec?subjectId=${encodeURIComponent(subjectId)}&page=${page}&perPage=${perPage}`,
      {
        cacheKey: `mb:rec:${subjectId}:${page}:${perPage}`,
        cacheTtlMs: 15 * 60_000,
      }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 15. USER COMMENTS & REVIEWS (#14)
  app.get('/api/v1/comments', async (req: Request, res: Response) => {
    const subjectId = String(req.query.subjectId || req.query.id || '').trim();
    const page = Math.max(0, parseInt(String(req.query.page || '0'), 10) || 0);
    const perPage = Math.max(1, Math.min(30, parseInt(String(req.query.perPage || '20'), 10) || 20));
    if (!subjectId) {
      res.status(400).json({ ok: false, error: 'Missing ?subjectId= parameter.' });
      return;
    }
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/post/list/subject?id=${encodeURIComponent(subjectId)}&page=${page}&perPage=${perPage}`,
      {
        cacheKey: `mb:comments:${subjectId}:${page}:${perPage}`,
        cacheTtlMs: 5 * 60_000,
      }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 16. ACTOR / DIRECTOR FILMOGRAPHY (#15)
  app.get('/api/v1/staff', async (req: Request, res: Response) => {
    const staffId = String(req.query.staffId || req.query.id || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || '24'), 10) || 24));
    if (!staffId) {
      res.status(400).json({ ok: false, error: 'Missing ?staffId= parameter.' });
      return;
    }
    const [listRes, infoRes] = await Promise.all([
      callMovieBoxUpstream(
        `/wefeed-h5api-bff/staff/subject-list?perPage=${perPage}&page=${page}&staffId=${encodeURIComponent(staffId)}`,
        { cacheKey: `mb:staff:list:${staffId}:${page}:${perPage}`, cacheTtlMs: 30 * 60_000 }
      ),
      callMovieBoxUpstream(
        `/wefeed-h5api-bff/staff/staff-related?staffId=${encodeURIComponent(staffId)}`,
        { cacheKey: `mb:staff:info:${staffId}`, cacheTtlMs: 30 * 60_000 }
      ),
    ]);
    res.json({ ok: listRes.ok || infoRes.ok, staffId, works: listRes.data, related: infoRes.data });
  });

  // 17. UPCOMING / COMING SOON CALENDAR (#16)
  app.get('/api/v1/upcoming', async (req: Request, res: Response) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || '24'), 10) || 24));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/upcoming-subject-list?page=${page}&perPage=${perPage}`,
      { lang, region: geoRegion, cacheKey: `mb:upcoming:${page}:${perPage}`, cacheTtlMs: 20 * 60_000 }
    );
    let payload: unknown = r.data;
    if (r.ok && (excludeAdult || filterForeign) && r.data && typeof r.data === 'object') {
      const obj = r.data as { items?: unknown[]; subjectList?: unknown[]; subjects?: unknown[] };
      const keepRaw = (raw: unknown): boolean => {
        if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return false;
        const c = mapMovieBoxRawSubjectToCard(raw);
        if (!c) return false;
        if (excludeAdult && c.isAdult) return false;
        if (filterForeign && isIrrelevantForeignCard(c)) return false;
        return true;
      };
      const nextObj: Record<string, unknown> = { ...obj };
      if (Array.isArray(obj.items)) nextObj.items = obj.items.filter(keepRaw);
      if (Array.isArray(obj.subjectList)) nextObj.subjectList = obj.subjectList.filter(keepRaw);
      if (Array.isArray(obj.subjects)) nextObj.subjects = obj.subjects.filter(keepRaw);
      payload = nextObj;
    }
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, lang, data: payload });
  });

  // 18. BOTTOM TABS CONFIG (#17)
  app.get('/api/v1/bottom-tabs', async (_req: Request, res: Response) => {
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/tab/get-bottom-tab-list', {
      cacheKey: 'mb:bottom-tabs',
      cacheTtlMs: 60 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 19a. LIVE SPORTS & FOOTBALL MATCHES (#18a)
  app.get('/api/v1/sports/matches', async (_req: Request, res: Response) => {
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/live/match-list-v5', {
      sports: true,
      cacheKey: 'mb:sports:matches',
      cacheTtlMs: 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 19b. LIVE SPORTS LEAGUES (#18b)
  app.get('/api/v1/sports/leagues', async (_req: Request, res: Response) => {
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/live/league-tab', {
      sports: true,
      cacheKey: 'mb:sports:leagues',
      cacheTtlMs: 10 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 20. LATEST APP PACKAGES (#19)
  app.get('/api/v1/app-info', async (_req: Request, res: Response) => {
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox', {
      cacheKey: 'mb:app-pkgs',
      cacheTtlMs: 30 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 21. 24-HOUR UPLOADS — Strictly Separated (MovieLinkBD & MovieBox NEVER mixed)
  app.get('/api/v1/updates-24h', async (req: Request, res: Response) => {
    const source = String(req.query.source || 'all').toLowerCase();
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox';
    try {
      const [mlbdRes, mbRes] = await Promise.all([
        includeMlbd
          ? bridge.fetchMlbdCatalog('/', 1, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
        includeMb
          ? bridge.fetchMbCatalog('/new-releases', 1, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
      ]);
      const mlbdItems = includeMlbd
        ? tagMovieLinkBdCards(mlbdRes.items).filter((c) => !excludeAdult || !c.isAdult)
        : [];
      const mbItems = includeMb
        ? tagMovieBoxCards(mbRes.items).filter(
            (c) => (!excludeAdult || !c.isAdult) && (!filterForeign || !isIrrelevantForeignCard(c))
          )
        : [];
      res.json({
        ok: true,
        separated: true,
        source,
        excludeAdult,
        moviebox: includeMb
          ? {
              source: 'moviebox',
              total: mbItems.length,
              items: mbItems,
            }
          : null,
        movielinkbd: includeMlbd
          ? {
              source: 'movielinkbd',
              activeMirror: bridge.getActiveMlbdOrigin(),
              total: mlbdItems.length,
              items: mlbdItems,
            }
          : null,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error)?.message || '24h updates fetch failed' });
    }
  });

  // 22. MOVIE REELS & SHORTTV VERTICAL FEED (#25 — Direct Playable HD MP4 Trailer Reels + ShortTV Vertical Dramas)
  app.get('/api/v1/reels', async (req: Request, res: Response) => {
    const type = String(req.query.type || 'all').trim().toLowerCase();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(30, parseInt(String(req.query.perPage || '20'), 10) || 20));
    const lang = resolveRequestLang(req);
    const geoRegion = resolveRequestGeoRegion(req);
    const excludeAdult = shouldExcludeAdult(req);
    const filterForeign = shouldFilterForeignRegional(req);
    const wantTrailers = type !== 'shorttv';
    const wantShortTv = type !== 'trailers';

    interface ReelFeedItem {
      id: string;
      subjectId: string;
      detailPath: string;
      source: 'moviebox';
      reelType: 'trailer' | 'shorttv';
      title: string;
      description: string;
      poster: string;
      thumbnail: string;
      rating: string;
      year: string;
      genres: string[];
      typeBadge: string;
      videoUrl: string | null;
      proxyUrl: string | null;
      headers: Record<string, string>;
      proxyHeaders: Record<string, string>;
      durationSec: number;
      width: number;
      height: number;
      detailsEndpoint: string;
      streamEndpoint: string;
    }

    const reelApiOrigin = getPublicApiOrigin(req);
    const reelRawApiKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || '').trim();

    const toReelItem = (raw: unknown, reelType: 'trailer' | 'shorttv'): ReelFeedItem | null => {
      if (!raw || typeof raw !== 'object') return null;
      if (filterForeign && isIrrelevantRawMovieBoxSubject(raw)) return null;
      const s = raw as Record<string, unknown>;
      const subjectId = String(s.subjectId || '').trim();
      const title = String(s.title || '').trim();
      if (!subjectId || !title) return null;
      if (
        excludeAdult &&
        detectAdultContent({
          isPornographic: s.isPornographic,
          title,
          genre: String(s.genre || ''),
          description: String(s.description || ''),
        })
      ) {
        return null;
      }

      const detailPath = String(s.detailPath || 'movie').trim();
      const coverObj = (s.cover && typeof s.cover === 'object' ? s.cover : {}) as Record<string, unknown>;
      const stillsObj = (s.stills && typeof s.stills === 'object' ? s.stills : {}) as Record<string, unknown>;
      const trailerObj = (s.trailer && typeof s.trailer === 'object' ? s.trailer : {}) as Record<string, unknown>;
      const vidObj = (trailerObj.videoAddress && typeof trailerObj.videoAddress === 'object'
        ? trailerObj.videoAddress
        : {}) as Record<string, unknown>;
      const trailerCoverObj = (trailerObj.cover && typeof trailerObj.cover === 'object'
        ? trailerObj.cover
        : {}) as Record<string, unknown>;

      const videoUrlRaw = String(vidObj.url || '').trim();
      const videoUrl = /^https?:\/\//i.test(videoUrlRaw) ? videoUrlRaw : null;
      if (reelType === 'trailer' && !videoUrl) return null;

      const resolvedVideo = videoUrl ? toClientPlayableUrl(videoUrl, reelApiOrigin, reelRawApiKey) : null;
      const subjectType = Number(s.subjectType || 1);
      const isSeries = subjectType === 2 || subjectType === 7;
      const se = isSeries ? 1 : 0;
      const ep = isSeries ? 1 : 0;
      const releaseDate = String(s.releaseDate || '').trim();
      const yearMatch = releaseDate.match(/\b(19|20)\d{2}\b/);
      const genreStr = String(s.genre || '').trim();
      const genres = genreStr ? genreStr.split(',').map((g) => g.trim()).filter(Boolean) : [];
      const poster = String(coverObj.url || '').trim();
      const thumbnail = String(trailerCoverObj.url || stillsObj.url || poster).trim();

      return {
        id: subjectId,
        subjectId,
        detailPath,
        source: 'moviebox',
        reelType,
        title,
        description: String(s.description || '').trim(),
        poster,
        thumbnail,
        rating: String(s.imdbRatingValue || '').trim(),
        year: yearMatch ? yearMatch[0] : '',
        genres,
        typeBadge: reelType === 'shorttv' ? 'SHORTTV' : isSeries ? 'SERIES' : 'MOVIE',
        videoUrl,
        proxyUrl: resolvedVideo?.proxyUrl || null,
        headers: videoUrl ? buildStreamPlaybackHeaders(videoUrl, 'moviebox') : {},
        proxyHeaders: {},
        durationSec: Number(vidObj.duration || s.duration || 0) || 0,
        width: Number(vidObj.width || coverObj.width || 0) || 0,
        height: Number(vidObj.height || coverObj.height || 0) || 0,
        detailsEndpoint: `/api/v1/details?id=${encodeURIComponent(subjectId)}&slug=${encodeURIComponent(detailPath)}`,
        streamEndpoint: `/api/v1/stream?subjectId=${encodeURIComponent(subjectId)}&detailPath=${encodeURIComponent(detailPath)}&se=${se}&ep=${ep}`,
      };
    };

    try {
      const [trendRes, movieFilterRes, seriesFilterRes, shortTvRes] = await Promise.all([
        wantTrailers
          ? callMovieBoxUpstream(`/wefeed-h5api-bff/subject/trending?page=${page}&perPage=${Math.max(24, perPage)}`, {
              lang,
              region: geoRegion,
              cacheKey: `mb:reels:trend:${page}:${perPage}`,
              cacheTtlMs: 5 * 60_000,
            })
          : Promise.resolve(null),
        wantTrailers
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: { page, perPage: 24, channelId: 1, sort: 'Hottest' },
              lang,
              region: geoRegion,
              cacheKey: `mb:reels:mv:${page}`,
              cacheTtlMs: 5 * 60_000,
            })
          : Promise.resolve(null),
        wantTrailers
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: { page, perPage: 24, channelId: 2, sort: 'Hottest' },
              lang,
              region: geoRegion,
              cacheKey: `mb:reels:tv:${page}`,
              cacheTtlMs: 5 * 60_000,
            })
          : Promise.resolve(null),
        wantShortTv
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: { page, perPage, channelId: 7, sort: 'Hottest' },
              lang,
              region: geoRegion,
              cacheKey: `mb:reels:shorttv:${page}:${perPage}`,
              cacheTtlMs: 5 * 60_000,
            })
          : Promise.resolve(null),
      ]);

      const seenTrailerIds = new Set<string>();
      const trailerReels: ReelFeedItem[] = [];
      if (wantTrailers) {
        const trendData = (trendRes?.data || {}) as { subjectList?: unknown[] };
        const mvData = (movieFilterRes?.data || {}) as { items?: unknown[] };
        const tvData = (seriesFilterRes?.data || {}) as { items?: unknown[] };
        const combinedRaw = [
          ...(Array.isArray(trendData.subjectList) ? trendData.subjectList : []),
          ...(Array.isArray(mvData.items) ? mvData.items : []),
          ...(Array.isArray(tvData.items) ? tvData.items : []),
        ];
        for (const raw of combinedRaw) {
          const mapped = toReelItem(raw, 'trailer');
          if (!mapped || seenTrailerIds.has(mapped.subjectId)) continue;
          seenTrailerIds.add(mapped.subjectId);
          trailerReels.push(mapped);
          if (trailerReels.length >= perPage) break;
        }
      }

      const seenShortIds = new Set<string>();
      const shortTvReels: ReelFeedItem[] = [];
      if (wantShortTv) {
        const stData = (shortTvRes?.data || {}) as { items?: unknown[] };
        const rawShorts = Array.isArray(stData.items) ? stData.items : [];
        for (const raw of rawShorts) {
          const mapped = toReelItem(raw, 'shorttv');
          if (!mapped || seenShortIds.has(mapped.subjectId)) continue;
          seenShortIds.add(mapped.subjectId);
          shortTvReels.push(mapped);
          if (shortTvReels.length >= perPage) break;
        }
      }

      const primaryItems =
        type === 'shorttv'
          ? shortTvReels
          : type === 'trailers'
            ? trailerReels
            : trailerReels.length > 0
              ? trailerReels
              : shortTvReels;

      res.json({
        ok: true,
        source: 'moviebox',
        type,
        page,
        perPage,
        lang,
        total: primaryItems.length,
        items: primaryItems,
        trailers: wantTrailers
          ? {
              total: trailerReels.length,
              directPlayableMp4: true,
              items: trailerReels,
            }
          : null,
        shorttv: wantShortTv
          ? {
              total: shortTvReels.length,
              note: 'Call item.streamEndpoint on active swipe card to fetch direct HD MP4 stream.',
              items: shortTvReels,
            }
          : null,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error)?.message || 'Reels feed fetch failed' });
    }
  });

  // Background Cache Warm-Up & Silent Refresh (keeps /api/v1/home, /api/v1/trending & JWT warm for ~5-20ms responses!)
  const prewarmUnifiedV1Caches = () => {
    void ensureMovieBoxJwt(false).catch(() => {});
    void callMovieBoxUpstream('/wefeed-h5api-bff/home?host=movie-box.co', {
      cacheKey: 'mb:home',
      cacheTtlMs: 4 * 60_000,
      lang: 'en',
      region: 'bd',
    }).catch(() => {});
    void callMovieBoxUpstream('/wefeed-h5api-bff/subject/trending?page=1&perPage=24', {
      cacheKey: 'mb:trending:1:24',
      cacheTtlMs: 5 * 60_000,
      lang: 'en',
      region: 'bd',
    }).catch(() => {});
    void callMovieBoxUpstream('/wefeed-h5api-bff/subject/everyone-search', {
      cacheKey: 'mb:everyone-search',
      cacheTtlMs: 10 * 60_000,
      lang: 'en',
      region: 'bd',
    }).catch(() => {});
    void fetchMlbdHubs().catch(() => {});
  };
  if (!process.env.VERCEL) {
    setTimeout(prewarmUnifiedV1Caches, 400).unref();
    setInterval(prewarmUnifiedV1Caches, 4 * 60_000).unref();
  }

  return {
    getLiveHealthSummary: async (): Promise<string> => {
      const [mlbdOrigin, mbRes, sportRes] = await Promise.all([
        bridge.discoverMlbdOrigin(true),
        callMovieBoxUpstream('/wefeed-h5api-bff/subject/trending?page=1&perPage=2'),
        callMovieBoxUpstream('/wefeed-h5api-bff/live/league-tab', { sports: true }),
      ]);
      return [
        '🩺 <b>CinePulse Upstream Health</b>',
        `• MovieBox API: ${mbRes.ok ? '🟢 Online' : '🔴 Error'} (${mbRes.host})`,
        `• MovieBox Sports: ${sportRes.ok ? '🟢 Online' : '🔴 Error'}`,
        `• MovieLinkBD Mirror: 🟢 <code>${mlbdOrigin}</code>`,
        `• RAM Cache Entries: ${v1Cache.size()}`,
      ].join('\n');
    },
  };
}
