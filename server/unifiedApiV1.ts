import crypto from 'crypto';
import type { Express, NextFunction, Request, Response } from 'express';
import { SUBSCRIPTION_PLANS, type SubscriptionPlan, type ZeroBloatApiKeyStore } from './apiKeyStore.ts';
import { renderAdminPortalHtml } from './adminDashboardHtml.ts';
import { renderClientTesterHtml } from './clientTesterHtml.ts';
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
  movies: '62133389738001440',
  hollywood: '4771418302981753176',
  action: '7269188813871016696',
  series: '5475136475249497544',
  anime: '7219449993227633120',
};

const UA_DESKTOP =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface BoundedCacheItem<T> {
  data: T;
  expiresAt: number;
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
      this.map.delete(key);
      return undefined;
    }
    return hit.data;
  }

  set(key: string, data: T, ttlMs: number): void {
    if (this.map.size >= this.maxEntries) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
    this.map.set(key, { data, expiresAt: Date.now() + ttlMs });
  }

  size(): number {
    return this.map.size;
  }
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
  buildEmbedBackups: (imdbId: string, se: number, ep: number, title: string, lang: string) => StreamSource[];
  normalizeCards: (items: MovieCardItem[]) => MovieCardItem[];
  encodeGatewayUrl?: (rawUrl: string) => string;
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
  const v1Cache = new BoundedTtlCache<unknown>(250);
  let cachedJwtToken = '';
  let cachedJwtCookie = '';
  let jwtExpiresAt = 0;
  let serverClockOffsetSec = 0;

  async function ensureMovieBoxJwt(force = false): Promise<{ token: string; cookie: string }> {
    if (!force && cachedJwtToken && jwtExpiresAt > Date.now()) {
      return { token: cachedJwtToken, cookie: cachedJwtCookie };
    }
    for (const host of MB_API_HOSTS) {
      try {
        const res = await fetch(`${host}/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox`, {
          headers: {
            'User-Agent': UA_DESKTOP,
            Accept: 'application/json',
            Referer: `${MB_LATEST_WEB}/`,
            'X-Client-Info': JSON.stringify({ timezone: 'Asia/Dhaka' }),
            'X-Vip-Restrict': '0',
            'X-No-High-Risk-Restrict': '1',
            'X-Request-Lang': 'en',
          },
          signal: AbortSignal.timeout(6000),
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
    }
  ): Promise<{ ok: boolean; status: number; host: string; data: unknown }> {
    const reqLang = opts?.lang && ALLOWED_MB_LANGS.has(opts.lang) ? opts.lang : 'en';
    const cacheKey = opts?.cacheKey ? `${opts.cacheKey}:lang=${reqLang}` : undefined;
    if (cacheKey) {
      const hit = v1Cache.get(cacheKey);
      if (hit !== undefined) {
        return { ok: true, status: 200, host: 'ram-cache', data: hit };
      }
    }

    const hosts = opts?.sports ? [MB_SPORTS_API] : MB_API_HOSTS;
    const jwt = opts?.sports
      ? { token: '', cookie: '' }
      : opts?.requireJwt
        ? await ensureMovieBoxJwt(false)
        : { token: cachedJwtToken, cookie: cachedJwtCookie };

    let lastStatus = 502;
    let lastData: unknown = { code: 502, message: 'Upstream unreachable' };
    let lastHost = hosts[0];

    for (const host of hosts) {
      lastHost = host;
      try {
        const headers: Record<string, string> = {
          'User-Agent': UA_DESKTOP,
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Referer: opts?.referer || `${MB_LATEST_WEB}/`,
          'X-Client-Info': JSON.stringify({ timezone: 'Asia/Dhaka' }),
          'X-Vip-Restrict': '0',
          'X-No-High-Risk-Restrict': '1',
          'X-Request-Lang': reqLang,
        };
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

        const res = await fetch(`${host}${pathWithQuery}`, {
          method: opts?.method || 'GET',
          headers,
          body: opts?.body ? JSON.stringify(opts.body) : undefined,
          signal: AbortSignal.timeout(9000),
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
            signal: AbortSignal.timeout(9000),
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
    const envOrigin = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
    if (envOrigin.startsWith('https://')) return envOrigin;
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    return host ? `${proto}://${host}` : '';
  }

  function buildStreamPlaybackHeaders(
    directUrl: string,
    sourceHint?: 'moviebox' | 'movielinkbd'
  ): Record<string, string> {
    const isMlbd =
      sourceHint === 'movielinkbd' ||
      /workers\.dev|r2\.dev|fsldownload|movielinkbd/i.test(directUrl || '');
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

  function isDirectPlayableMediaSource(src: StreamSource, resolvedUrl: string): boolean {
    if (!resolvedUrl) return false;
    if (src.type === 'iframe') return false;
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
      /\.(mp4|m3u8|mkv|webm)(\?|$)/i.test(resolvedUrl) ||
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
  } {
    const clean = (rawOrProxied || '').trim();
    if (!clean) return { url: '' };

    const appendKey = (absUrl: string): string => {
      if (!rawApiKey) return absUrl;
      const sep = absUrl.includes('?') ? '&' : '?';
      return `${absUrl}${sep}api_key=${encodeURIComponent(rawApiKey)}`;
    };

    const buildProxyFromDirect = (directHttpUrl: string): string | undefined => {
      if (!apiOrigin || !bridge.encodeGatewayUrl) return undefined;
      if (!/^https?:\/\//i.test(directHttpUrl)) return undefined;
      const isHls = /\.m3u8(\?|$)/i.test(directHttpUrl);
      const endpoint = isHls ? '/api/mb-stream' : '/api/mb-stream.mp4';
      const tok = bridge.encodeGatewayUrl(directHttpUrl);
      return appendKey(`${apiOrigin}${endpoint}?t=${encodeURIComponent(tok)}`);
    };

    if (/^https?:\/\//i.test(clean)) {
      return {
        url: clean,
        proxyUrl: buildProxyFromDirect(clean),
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
      };
    }

    if (decodedDirect && /^https?:\/\//i.test(decodedDirect)) {
      // Strip any malformed legacy &fb= parameter by rebuilding clean proxy URL when encoder is available
      const cleanProxy = buildProxyFromDirect(decodedDirect) || absoluteProxy;
      return {
        url: decodedDirect,
        proxyUrl: cleanProxy,
      };
    }

    return { url: absoluteProxy, proxyUrl: absoluteProxy };
  }

  function mapClientSources(
    sources: StreamSource[],
    apiOrigin: string,
    rawApiKey: string,
    opts?: { directOnly?: boolean; sourceHint?: 'moviebox' | 'movielinkbd' }
  ): Array<
    StreamSource & {
      format: 'mp4' | 'hls' | 'iframe';
      headers: Record<string, string>;
      proxyHeaders: Record<string, string>;
      proxyUrl?: string;
      resolveStreamUrl?: string;
    }
  > {
    const directOnly = opts?.directOnly !== false;
    const mapped: Array<
      StreamSource & {
        format: 'mp4' | 'hls' | 'iframe';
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
      const format: 'mp4' | 'hls' | 'iframe' =
        src.type === 'iframe' ? 'iframe' : isHls ? 'hls' : 'mp4';
      const resolvedDl = src.downloadUrl
        ? toClientPlayableUrl(src.downloadUrl, apiOrigin, rawApiKey).url
        : undefined;
      const isAlreadyProxy =
        finalUrl.includes('/api/mb-stream') || finalUrl.includes('/api/mb-ep-stream');
      mapped.push({
        ...src,
        type: format === 'iframe' ? 'iframe' : format,
        format,
        url: finalUrl,
        headers: isAlreadyProxy ? {} : buildStreamPlaybackHeaders(finalUrl, opts?.sourceHint),
        proxyHeaders: {},
        ...(resolved.proxyUrl ? { proxyUrl: resolved.proxyUrl } : {}),
        ...(resolved.resolveStreamUrl ? { resolveStreamUrl: resolved.resolveStreamUrl } : {}),
        ...(resolvedDl ? { downloadUrl: resolvedDl } : {}),
      });
    }
    return mapped;
  }

  function mapClientDownloadButtons(
    buttons: DirectDownloadButton[],
    apiOrigin: string,
    rawApiKey: string
  ): Array<DirectDownloadButton & { proxyUrl?: string; headers?: Record<string, string> }> {
    return (buttons || []).map((btn) => {
      const resolved = toClientPlayableUrl(btn.url, apiOrigin, rawApiKey);
      const finalUrl = resolved.url || btn.url;
      return {
        ...btn,
        url: finalUrl,
        ...(resolved.proxyUrl ? { proxyUrl: resolved.proxyUrl } : {}),
        headers: buildStreamPlaybackHeaders(finalUrl),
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
  }

  function mapMovieBoxRawSubjectToCard(rawInput: unknown, bannerImageOverride?: string): TaggedApiCard | null {
    if (!rawInput || typeof rawInput !== 'object') return null;
    const raw = rawInput as Record<string, unknown>;
    const subjectId = String(raw.subjectId || raw.id || '').trim();
    const rawTitle = String(raw.title || raw.name || '').trim();
    if (!subjectId || !rawTitle) return null;
    if (Number(raw.subjectType) === 9) return null;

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
    const subjectType = Number(raw.subjectType || 1);
    const genre = String(raw.genre || '').trim();
    const country = String(raw.countryName || '').trim();
    const corner = String(raw.corner || '').trim().toUpperCase();

    let typeBadge: 'MOVIE' | 'SERIES' | 'ANIME' | 'DRAMA' = 'MOVIE';
    if (subjectType === 6 || subjectType === 1006 || genre.toUpperCase().includes('ANIMATION')) {
      typeBadge = subjectType === 2 || subjectType === 6 ? 'ANIME' : 'MOVIE';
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
      description: String(raw.description || '').trim() || undefined,
      country: country || undefined,
      genre: genre || undefined,
      sportGenre: genre || undefined,
      year: year.length === 4 ? year : undefined,
      quality: '1080p FHD',
      views: `★ ${ratingStr}`,
      rating: ratingStr,
      language,
      typeBadge,
      timeAgo: year.length === 4 ? year : 'HD Release',
      episodePill,
      isPinned: false,
      isAdult: Boolean(raw.isPornographic),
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
      out.push({
        ...item,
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
      out.push({
        ...item,
        source: 'movielinkbd',
      });
    }
    return out;
  }

  function parseMovieBoxHomeExact(rawHomeData: unknown) {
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
          const bannerImg = String((bItem.image as { url?: string } | undefined)?.url || '').trim();
          const subjectObj = (bItem.subject && typeof bItem.subject === 'object' ? bItem.subject : bItem) as Record<string, unknown>;
          const mapped = mapMovieBoxRawSubjectToCard(subjectObj, bannerImg);
          if (mapped && !seenBanner.has(mapped.path)) {
            seenBanner.add(mapped.path);
            heroSlideshow.push(mapped);
          }
        }
      } else {
        const rawSubjects = Array.isArray(op.subjects) ? op.subjects : [];
        const mappedItems: TaggedApiCard[] = [];
        const seenShelf = new Set<string>();
        for (const s of rawSubjects) {
          const card = mapMovieBoxRawSubjectToCard(s);
          if (card && !seenShelf.has(card.path)) {
            seenShelf.add(card.path);
            mappedItems.push(card);
          }
        }
        if (opTitle && mappedItems.length > 0) {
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

  app.use('/api/v1', (req: Request, res: Response, next: NextFunction) => {
    // Universal CORS (*) for all external Website, WebView, and Mobile clients using API keys
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, HEAD, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Range, Authorization, x-api-key, X-App-Package, x-cp-sig, x-cp-client'
    );
    res.setHeader(
      'Access-Control-Expose-Headers',
      'Content-Length, Content-Range, Accept-Ranges, Content-Type, X-Plan, X-Quota-Remaining, X-Plan-Expires'
    );
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    // Internal same-app web preview bypass when explicitly signed by the built-in client
    const hasInternalSig = Boolean(req.headers['x-cp-sig']) && req.headers['x-cp-client'] === 'cp-web-v4';
    const rawKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || '').trim();

    if (!rawKey && hasInternalSig) {
      next();
      return;
    }

    const originHost = extractOriginHost(req);
    const appPackage = String(req.headers['x-app-package'] || '').trim();
    const check = keyStore.validateRequestKey(rawKey, originHost, appPackage);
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
      version: 'v2.3.0-direct-media-cors-206',
      strictSourceSeparation: true,
      corsEnabled: '*',
      range206ProxySupported: true,
      supportedLanguages: Array.from(ALLOWED_MB_LANGS),
      streamMode: 'direct-with-cors-206-proxy-backup',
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

  // 1. HOME FEED (Exact 1:1 MovieBox Home Slideshow + Shelves + Suggestions + Strictly Separate MovieLinkBD Hubs)
  app.get('/api/v1/home', async (req: Request, res: Response) => {
    const source = String(req.query.source || 'all').toLowerCase();
    const lang = resolveRequestLang(req);
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox';

    try {
      const fetchMlbdHubs = async () => {
        const cached = v1Cache.get('mlbd:home:hubs') as
          | {
              latestUploads: TaggedApiCard[];
              bangla: TaggedApiCard[];
              bollywood: TaggedApiCard[];
              south: TaggedApiCard[];
            }
          | undefined;
        if (cached) return cached;
        const [latest, bangla, bollywood, south] = await Promise.all([
          bridge.fetchMlbdCatalog('/', 1, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 })),
          bridge.fetchMlbdCatalog('/language/bangla', 1, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 })),
          bridge.fetchMlbdCatalog('/bollywood', 1, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 })),
          bridge.fetchMlbdCatalog('/southIndian', 1, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 })),
        ]);
        const built = {
          latestUploads: tagMovieLinkBdCards(latest.items),
          bangla: tagMovieLinkBdCards(bangla.items),
          bollywood: tagMovieLinkBdCards(bollywood.items),
          south: tagMovieLinkBdCards(south.items),
        };
        if (built.latestUploads.length > 0) {
          v1Cache.set('mlbd:home:hubs', built, 3 * 60_000);
        }
        return built;
      };

      const [mbRaw, mbHotRaw, mbTrendingRaw, mlbdHubs] = await Promise.all([
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/home?host=movie-box.co', {
              cacheKey: 'mb:home',
              cacheTtlMs: 3 * 60_000,
              lang,
            })
          : Promise.resolve(null),
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/everyone-search', {
              cacheKey: 'mb:everyone-search',
              cacheTtlMs: 10 * 60_000,
              lang,
            })
          : Promise.resolve(null),
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/trending?page=1&perPage=20', {
              cacheKey: 'mb:trending:1:20',
              cacheTtlMs: 5 * 60_000,
              lang,
            })
          : Promise.resolve(null),
        includeMlbd ? fetchMlbdHubs() : Promise.resolve(null),
      ]);

      let movieboxBlock: Record<string, unknown> | null = null;
      if (includeMb) {
        const parsedHome = mbRaw?.ok ? parseMovieBoxHomeExact(mbRaw.data) : { heroSlideshow: [], platforms: [], shelves: [], rawOperatingCount: 0 };
        const hotData = (mbHotRaw?.data || {}) as { everyoneSearch?: Array<{ title?: string }> };
        const hotSearchSuggestions = Array.isArray(hotData.everyoneSearch)
          ? hotData.everyoneSearch.map((k) => String(k?.title || '').trim()).filter(Boolean)
          : [];
        const trendData = (mbTrendingRaw?.data || {}) as { subjectList?: unknown[] };
        const trending = Array.isArray(trendData.subjectList)
          ? trendData.subjectList
              .map((s) => mapMovieBoxRawSubjectToCard(s))
              .filter((c): c is TaggedApiCard => c !== null)
          : [];

        movieboxBlock = {
          source: 'moviebox',
          heroSlideshow: parsedHome.heroSlideshow,
          platforms: parsedHome.platforms,
          shelves: parsedHome.shelves,
          hotSearchSuggestions,
          trending,
          rawOperatingCount: parsedHome.rawOperatingCount,
        };
      }

      const movielinkbdBlock =
        includeMlbd && mlbdHubs
          ? {
              source: 'movielinkbd',
              activeMirror: bridge.getActiveMlbdOrigin(),
              latestUploads: mlbdHubs.latestUploads,
              bangla: mlbdHubs.bangla,
              bollywood: mlbdHubs.bollywood,
              south: mlbdHubs.south,
            }
          : null;

      res.json({
        ok: true,
        separated: true,
        source,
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
    const search = String(req.query.q || req.query.search || '').trim();
    const source = String(req.query.source || 'all').toLowerCase();
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox';

    try {
      const [mbRes, mlbdRes] = await Promise.all([
        includeMb
          ? bridge.fetchMbCatalog(category, page, search).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
        includeMlbd
          ? bridge.fetchMlbdCatalog(category, page, search).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
      ]);

      const mbItems = includeMb ? tagMovieBoxCards(mbRes.items) : [];
      const mlbdItems = includeMlbd ? tagMovieLinkBdCards(mlbdRes.items) : [];

      res.json({
        ok: true,
        separated: true,
        source,
        category,
        page,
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
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || '24'), 10) || 24));
    const subjectType = Math.max(0, parseInt(String(req.query.subjectType || '0'), 10) || 0);
    const source = String(req.query.source || 'all').toLowerCase();
    const lang = resolveRequestLang(req);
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
              body: { keyword: q, page, perPage, subjectType },
              requireJwt: true,
              lang,
              cacheKey: `mb:search:${q.toLowerCase()}:${page}:${perPage}:${subjectType}`,
              cacheTtlMs: 2 * 60_000,
            })
          : Promise.resolve(null),
        includeMlbd
          ? bridge.fetchMlbdCatalog('/', page, q).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
          : Promise.resolve({ items: [] as MovieCardItem[], maxPage: 1 }),
      ]);

      const mbData = (mbDirect?.data || {}) as { items?: unknown[]; pager?: unknown };
      const mbItems =
        includeMb && mbDirect?.ok && Array.isArray(mbData.items)
          ? mbData.items
              .map((raw) => mapMovieBoxRawSubjectToCard(raw))
              .filter((c): c is TaggedApiCard => c !== null)
          : [];
      const mlbdItems = includeMlbd ? tagMovieLinkBdCards(mlbdRes.items) : [];

      res.json({
        ok: true,
        separated: true,
        query: q,
        source,
        page,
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
    const perPage = Math.max(1, Math.min(20, parseInt(String(req.query.perPage || '10'), 10) || 10));
    const source = String(req.query.source || 'all').toLowerCase();
    const lang = resolveRequestLang(req);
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
            body: { keyword: q, perPage },
            lang,
            cacheKey: `mb:suggest:${q.toLowerCase()}:${perPage}`,
            cacheTtlMs: 3 * 60_000,
          })
        : Promise.resolve(null),
      includeMlbd
        ? bridge
            .fetchMlbdCatalog('/', 1, q)
            .then((r) => tagMovieLinkBdCards(r.items).slice(0, perPage))
            .catch(() => [] as TaggedApiCard[])
        : Promise.resolve([] as TaggedApiCard[]),
    ]);

    const mbSugData = (mbSug?.data || {}) as { items?: unknown[] };
    res.json({
      ok: true,
      separated: true,
      query: q,
      lang,
      moviebox: includeMb ? { source: 'moviebox', items: Array.isArray(mbSugData.items) ? mbSugData.items : [] } : null,
      movielinkbd: includeMlbd ? { source: 'movielinkbd', items: mlbdSug } : null,
    });
  });

  // 5. HOT / EVERYONE SEARCHING (#4)
  app.get('/api/v1/hot-search', async (req: Request, res: Response) => {
    const lang = resolveRequestLang(req);
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/subject/everyone-search', {
      lang,
      cacheKey: 'mb:everyone-search',
      cacheTtlMs: 10 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, lang, data: r.data });
  });

  // 6. GLOBAL TRENDING (#5)
  app.get('/api/v1/trending', async (req: Request, res: Response) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || '28'), 10) || 28));
    const lang = resolveRequestLang(req);
    const r = await callMovieBoxUpstream(`/wefeed-h5api-bff/subject/trending?page=${page}&perPage=${perPage}`, {
      lang,
      cacheKey: `mb:trending:${page}:${perPage}`,
      cacheTtlMs: 5 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, lang, data: r.data });
  });

  // 7. OFFICIAL RANKING LIST / TOP CHARTS (#6 — Supports ?id= OR ?list=top|movies|series|anime + optional MovieLinkBD /mostwatch/7d)
  app.get('/api/v1/ranking', async (req: Request, res: Response) => {
    const listPreset = String(req.query.list || '').trim().toLowerCase();
    const id = String(req.query.id || MB_RANKING_PRESETS[listPreset] || '872031290915189720').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || '20'), 10) || 20));
    const source = String(req.query.source || 'moviebox').toLowerCase();
    const lang = resolveRequestLang(req);
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source === 'all' || source === 'movielinkbd';

    const [mbRes, mlbdRes] = await Promise.all([
      includeMb
        ? callMovieBoxUpstream(
            `/wefeed-h5api-bff/ranking-list/content?id=${encodeURIComponent(id)}&page=${page}&perPage=${perPage}`,
            {
              lang,
              cacheKey: `mb:ranking:${id}:${page}:${perPage}`,
              cacheTtlMs: 10 * 60_000,
            }
          )
        : Promise.resolve(null),
      includeMlbd
        ? bridge.fetchMlbdCatalog('/mostwatch/7d', page, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
        : Promise.resolve(null),
    ]);

    const mlbdItems = mlbdRes ? tagMovieLinkBdCards(mlbdRes.items) : [];
    const ok = Boolean((mbRes && mbRes.ok) || (mlbdRes && mlbdItems.length > 0));
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      source,
      id,
      lang,
      presets: MB_RANKING_PRESETS,
      data: includeMb ? mbRes?.data ?? null : { items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 },
      moviebox: includeMb ? mbRes?.data ?? null : null,
      movielinkbd: includeMlbd
        ? {
            source: 'movielinkbd',
            activeMirror: bridge.getActiveMlbdOrigin(),
            path: '/mostwatch/7d',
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
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source === 'all' || source === 'movielinkbd';

    const splitCsv = (val: unknown): string[] => {
      if (Array.isArray(val)) return val.flatMap((v) => String(v || '').split(',')).map((s) => s.trim()).filter(Boolean);
      return String(val || '').split(',').map((s) => s.trim()).filter(Boolean);
    };

    const body: Record<string, unknown> = { page, perPage, channelId };
    if (req.query.genre) body.genre = String(req.query.genre);
    if (req.query.country) body.country = String(req.query.country);
    if (req.query.year) body.year = String(req.query.year);
    if (req.query.sort) body.sort = String(req.query.sort);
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

    const mlbdItems = mlbdRes ? tagMovieLinkBdCards(mlbdRes.items) : [];
    const ok = Boolean((mbRes && mbRes.ok) || (mlbdRes && mlbdItems.length > 0) || includeMlbd);
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      separated: true,
      source,
      page,
      lang,
      data: includeMb ? mbRes?.data ?? null : { items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 },
      moviebox: includeMb ? mbRes?.data ?? null : null,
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
    const isMlbdExclusiveOtt = ['chorki', 'hoichoi', 'bongo', 'deepto', 'iscreen', 'zee5', 'sonyliv', 'mxplayer', 'jiohotstar'].includes(matchedMlbdOtt);

    const source = String(req.query.source || (isMlbdExclusiveOtt ? 'movielinkbd' : 'all')).toLowerCase();
    const includeMb = source !== 'movielinkbd';
    const includeMlbd = source !== 'moviebox' && Boolean(matchedMlbdOtt);

    const [mbRes, mlbdRes] = await Promise.all([
      includeMb
        ? callMovieBoxUpstream(
            `/wefeed-h5api-bff/platform/play-list?page=${page}&perPage=${perPage}&platform=${encodeURIComponent(rawPlatform)}`,
            {
              lang,
              cacheKey: `mb:platform:${rawPlatform}:${page}:${perPage}`,
              cacheTtlMs: 10 * 60_000,
            }
          )
        : Promise.resolve(null),
      includeMlbd
        ? bridge.fetchMlbdCatalog(`/ott/${matchedMlbdOtt}`, page, '').catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }))
        : Promise.resolve(null),
    ]);

    const mlbdItems = mlbdRes ? tagMovieLinkBdCards(mlbdRes.items) : [];
    const ok = Boolean((mbRes && mbRes.ok) || (mlbdRes && mlbdItems.length > 0));
    res.status(ok ? 200 : mbRes?.status || 502).json({
      ok,
      separated: true,
      source,
      platform: rawPlatform,
      perPage,
      lang,
      availableMlbdOtts: MLBD_OTT_PLATFORMS.map((o) => o.slug),
      data: includeMb && mbRes?.ok ? mbRes.data : includeMlbd ? { items: mlbdItems, maxPage: mlbdRes?.maxPage || 1 } : mbRes?.data ?? null,
      moviebox: includeMb ? mbRes?.data ?? null : null,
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
    rawTitle: string
  ): Promise<{ subjectId: string; detailPath: string; title: string; isSeries: boolean } | null> {
    const clean = (rawTitle || '').trim().slice(0, 120);
    if (!clean) return null;
    const cacheKey = `mb:title-resolve:${clean.toLowerCase()}`;
    const cached = v1Cache.get(cacheKey) as
      | { subjectId: string; detailPath: string; title: string; isSeries: boolean }
      | undefined;
    if (cached) return cached;

    const searchRes = await callMovieBoxUpstream('/wefeed-h5api-bff/subject/search', {
      method: 'POST',
      body: { keyword: clean, page: 1, perPage: 6, subjectType: 0 },
      requireJwt: true,
    });
    const items = Array.isArray((searchRes.data as { items?: unknown[] })?.items)
      ? ((searchRes.data as { items: unknown[] }).items)
      : [];
    const cards = items
      .map((raw) => mapMovieBoxRawSubjectToCard(raw))
      .filter((c): c is TaggedApiCard => c !== null && Boolean(c.subjectId));

    if (cards.length === 0) return null;
    const low = clean.toLowerCase();
    const best =
      cards.find((c) => c.title.toLowerCase() === low) ||
      cards.find((c) => c.title.toLowerCase().startsWith(low)) ||
      cards[0];

    const resolved = {
      subjectId: best.subjectId || '',
      detailPath: best.detailPath || 'movie',
      title: best.title || clean,
      isSeries: best.typeBadge === 'SERIES',
    };
    if (resolved.subjectId) {
      v1Cache.set(cacheKey, resolved, 10 * 60_000);
      return resolved;
    }
    return null;
  }

  // 11. FULL DETAILS — Strictly Source-Isolated (Supports ?path=, ?id=, OR direct ?title=)
  app.get('/api/v1/details', async (req: Request, res: Response) => {
    const rawPath = String(req.query.path || req.query.url || '').trim();
    const subjectId = String(req.query.id || req.query.subjectId || '').trim();
    const slug = String(req.query.slug || req.query.detailPath || 'movie').trim();
    const titleHint = String(req.query.title || req.query.q || '').trim().slice(0, 120);
    const explicitSource = String(req.query.source || '').trim().toLowerCase();

    let targetPath = rawPath;
    if (!targetPath && subjectId) {
      targetPath = `/mb/${subjectId}/${slug}`;
    }

    // Direct ?title= resolution when neither ?path= nor ?id= is provided
    if (!targetPath && titleHint) {
      if (explicitSource === 'movielinkbd') {
        const mlRes = await bridge
          .fetchMlbdCatalog('/', 1, titleHint)
          .catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }));
        if (mlRes.items[0]?.path) {
          targetPath = mlRes.items[0].path;
        }
      } else {
        const mbMatch = await resolveTitleToMovieBoxSubject(titleHint);
        if (mbMatch?.subjectId) {
          targetPath = `/mb/${mbMatch.subjectId}/${mbMatch.detailPath}`;
        } else if (explicitSource !== 'moviebox') {
          const mlRes = await bridge
            .fetchMlbdCatalog('/', 1, titleHint)
            .catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 }));
          if (mlRes.items[0]?.path) {
            targetPath = mlRes.items[0].path;
          }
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

      // Strictly strip any cross-source relatedSeasons & resolve client-playable direct HTTPS URLs
      const isolatedRelatedSeasons = isMovieBoxPath
        ? tagMovieBoxCards(detail.relatedSeasons || [])
        : tagMovieLinkBdCards(detail.relatedSeasons || []);

      const isolatedEpisodes = (detail.episodes || []).map((ep) => ({
        ...ep,
        source: resolvedSource,
        sources: mapClientSources(ep.sources || [], apiOrigin, rawApiKey, {
          directOnly: true,
          sourceHint: resolvedSource,
        }),
      }));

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

  // 12. DIRECT MP4 / HLS PLAY STREAMS (#11 — Direct Playable Media Only + Per-Stream Headers + Full HTTP 206 CORS Proxy Backup)
  app.get('/api/v1/stream', async (req: Request, res: Response) => {
    let subjectId = String(req.query.subjectId || req.query.id || '').trim();
    let detailPath = String(req.query.detailPath || req.query.slug || 'movie').trim();
    const rawPathParam = String(req.query.path || '').trim();
    const hasExplicitSe = req.query.se !== undefined || req.query.season !== undefined;
    const hasExplicitEp = req.query.ep !== undefined || req.query.episode !== undefined;
    let se = Math.max(0, parseInt(String(req.query.se || req.query.season || '0'), 10) || 0);
    let ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || '0'), 10) || 0);
    const titleQuery = String(req.query.title || req.query.q || '').trim().slice(0, 120);
    let title = titleQuery || detailPath;
    const lang = String(req.query.lang || 'Original Audio').trim();
    const includeEmbeds = String(req.query.includeEmbeds || '0') === '1';
    const apiOrigin = getPublicApiOrigin(req);
    const rawApiKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || '').trim();

    try {
      // Support MovieLinkBD ?path=/movie/... or ?path=/series/... directly if provided
      if (!subjectId && rawPathParam && !rawPathParam.startsWith('/mb/')) {
        const mlbdDetail = await bridge.fetchMlbdDetail(rawPathParam, titleQuery);
        if (!mlbdDetail) {
          res.status(404).json({ ok: false, source: 'movielinkbd', error: 'MovieLinkBD title not found.' });
          return;
        }
        const episodes = mlbdDetail.episodes || [];
        const matchedEp =
          (se > 0 || ep > 0
            ? episodes.find((e) => (e.season || 1) === (se || 1) && (e.number || 1) === (ep || 1))
            : null) || episodes[0];
        const directSources = mapClientSources(matchedEp?.sources || [], apiOrigin, rawApiKey, {
          directOnly: true,
          sourceHint: 'movielinkbd',
        });
        const clientDownloads = mapClientDownloadButtons(mlbdDetail.downloadButtons || [], apiOrigin, rawApiKey);
        res.json({
          ok: true,
          source: 'movielinkbd',
          mode: 'direct-with-cors-206-proxy',
          resolvedTitle: mlbdDetail.title,
          path: rawPathParam,
          season: matchedEp?.season || se,
          episode: matchedEp?.number || ep,
          playbackHeaders: buildStreamPlaybackHeaders('', 'movielinkbd'),
          proxyHeaders: {},
          directMediaCount: directSources.length,
          directMp4Count: directSources.filter((s) => s.format === 'mp4').length,
          directHlsCount: directSources.filter((s) => s.format === 'hls').length,
          sources: directSources,
          downloads: clientDownloads,
        });
        return;
      }

      if (!subjectId && rawPathParam.startsWith('/mb/')) {
        const mbParts = rawPathParam.replace(/^\/mb\//, '').split('/').filter(Boolean);
        if (mbParts[0]) subjectId = mbParts[0];
        if (mbParts[1]) detailPath = mbParts[1];
      }

      if (!subjectId && titleQuery) {
        const matched = await resolveTitleToMovieBoxSubject(titleQuery);
        if (!matched) {
          res.status(404).json({ ok: false, error: `No streamable title found for "${titleQuery}".` });
          return;
        }
        subjectId = matched.subjectId;
        detailPath = matched.detailPath;
        title = matched.title;
        if (matched.isSeries && !hasExplicitSe && !hasExplicitEp) {
          se = 1;
          ep = 1;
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

      // Automatic Series / Movie Se/Ep Fallback (prevents empty/400 streams on series like Lucifer when se=0&ep=0!)
      if (playRes.sources.length === 0 && resolvedSe === 0 && resolvedEp === 0) {
        const seriesFallback = await bridge.fetchMbPlayStreams(subjectId, detailPath, 1, 1, title, lang, '');
        if (seriesFallback.sources.length > 0) {
          playRes = seriesFallback;
          resolvedSe = 1;
          resolvedEp = 1;
        }
      } else if (playRes.sources.length === 0 && (resolvedSe > 0 || resolvedEp > 0)) {
        if (resolvedSe > 1) {
          const se1Fallback = await bridge.fetchMbPlayStreams(subjectId, detailPath, 1, Math.max(1, resolvedEp), title, lang, '');
          if (se1Fallback.sources.length > 0) {
            playRes = se1Fallback;
            resolvedSe = 1;
            resolvedEp = Math.max(1, resolvedEp);
          }
        }
        if (playRes.sources.length === 0) {
          const movieFallback = await bridge.fetchMbPlayStreams(subjectId, detailPath, 0, 0, title, lang, '');
          if (movieFallback.sources.length > 0) {
            playRes = movieFallback;
            resolvedSe = 0;
            resolvedEp = 0;
          }
        }
      }

      // Strictly direct playable MP4 / HLS streams ONLY in `sources` (zero HTML/embed pages!)
      const clientDirectSources = mapClientSources(playRes.sources, apiOrigin, rawApiKey, {
        directOnly: true,
        sourceHint: 'moviebox',
      });
      const clientDownloads = mapClientDownloadButtons(playRes.buttons, apiOrigin, rawApiKey);

      let optionalEmbeds: ReturnType<typeof mapClientSources> | undefined;
      let imdbId: string | null = null;
      if (includeEmbeds) {
        imdbId =
          (await Promise.race([
            bridge.resolveImdbId(title, '', resolvedSe > 0),
            new Promise<string>((r) => setTimeout(() => r(''), 700)),
          ])) || null;
        if (imdbId) {
          const embedBackups = bridge.buildEmbedBackups(imdbId, resolvedSe, resolvedEp, title, lang);
          optionalEmbeds = mapClientSources(embedBackups, apiOrigin, rawApiKey, { directOnly: false });
        }
      }

      const defaultPlaybackHeaders = buildStreamPlaybackHeaders('', 'moviebox');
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
        playbackHeaders: defaultPlaybackHeaders,
        proxyHeaders: {},
        directMediaCount: clientDirectSources.length,
        directMp4Count: clientDirectSources.filter((s) => s.format === 'mp4').length,
        directHlsCount: clientDirectSources.filter((s) => s.format === 'hls').length,
        sources: clientDirectSources,
        downloads: clientDownloads,
        ...(includeEmbeds ? { embeds: optionalEmbeds || [] } : {}),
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
        const tok = bridge.encodeGatewayUrl ? bridge.encodeGatewayUrl(directUrl) : '';
        const proxyUrl = tok && apiOrigin
          ? `${apiOrigin}/api/mb-subtitle-srt?t=${encodeURIComponent(tok)}${keySuffix}`
          : directUrl;
        const vttUrl = tok && apiOrigin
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
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/upcoming-subject-list?page=${page}&perPage=${perPage}`,
      { lang, cacheKey: `mb:upcoming:${page}:${perPage}`, cacheTtlMs: 20 * 60_000 }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, lang, data: r.data });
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
      const mlbdItems = includeMlbd ? tagMovieLinkBdCards(mlbdRes.items) : [];
      const mbItems = includeMb ? tagMovieBoxCards(mbRes.items) : [];
      res.json({
        ok: true,
        separated: true,
        source,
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
      const s = raw as Record<string, unknown>;
      const subjectId = String(s.subjectId || '').trim();
      const title = String(s.title || '').trim();
      if (!subjectId || !title) return null;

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
              cacheKey: `mb:reels:trend:${page}:${perPage}`,
              cacheTtlMs: 5 * 60_000,
            })
          : Promise.resolve(null),
        wantTrailers
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: { page, perPage: 24, channelId: 1, sort: 'Hottest' },
              lang,
              cacheKey: `mb:reels:mv:${page}`,
              cacheTtlMs: 5 * 60_000,
            })
          : Promise.resolve(null),
        wantTrailers
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: { page, perPage: 24, channelId: 2, sort: 'Hottest' },
              lang,
              cacheKey: `mb:reels:tv:${page}`,
              cacheTtlMs: 5 * 60_000,
            })
          : Promise.resolve(null),
        wantShortTv
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
              method: 'POST',
              body: { page, perPage, channelId: 7, sort: 'Hottest' },
              lang,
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
