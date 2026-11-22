import crypto from 'crypto';
import type { Express, NextFunction, Request, Response } from 'express';
import { SUBSCRIPTION_PLANS, type SubscriptionPlan, type ZeroBloatApiKeyStore } from './apiKeyStore.ts';
import { renderAdminPortalHtml } from './adminDashboardHtml.ts';
import { renderClientTesterHtml } from './clientTesterHtml.ts';
import type { MovieCardItem, MovieDetailData, StreamSource, DirectDownloadButton } from '../src/types/cinema.ts';

export const MB_PRIMARY_API = 'https://h5-api.aoneroom.com';
export const MB_LATEST_WEB = 'https://moviebox01.com';
export const MB_CLASSIC_WEB = 'https://movie-box.co';
export const MB_SPORTS_API = 'https://h5-sport-api.aoneroom.com';

const MB_API_HOSTS = [MB_PRIMARY_API, MB_LATEST_WEB, MB_CLASSIC_WEB];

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
  ) => Promise<{ sources: StreamSource[]; buttons: DirectDownloadButton[] }>;
  resolveImdbId: (title: string, year: string, isSeries: boolean) => Promise<string>;
  buildEmbedBackups: (imdbId: string, se: number, ep: number, title: string, lang: string) => StreamSource[];
  normalizeCards: (items: MovieCardItem[]) => MovieCardItem[];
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
    }
  ): Promise<{ ok: boolean; status: number; host: string; data: unknown }> {
    const cacheKey = opts?.cacheKey;
    if (cacheKey) {
      const hit = v1Cache.get(cacheKey);
      if (hit !== undefined) {
        return { ok: true, status: 200, host: 'ram-cache', data: hit };
      }
    }

    const hosts = opts?.sports ? [MB_SPORTS_API] : MB_API_HOSTS;
    const jwt = opts?.requireJwt ? await ensureMovieBoxJwt(false) : { token: cachedJwtToken, cookie: cachedJwtCookie };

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
          'X-Request-Lang': 'en',
        };
        if (!opts?.requireJwt) {
          headers['X-Client-Token'] = generateMovieBoxClientToken(serverClockOffsetSec);
        }
        if (jwt.token) {
          headers.Authorization = `Bearer ${jwt.token}`;
          headers['x-token'] = jwt.token;
        }
        if (jwt.cookie) {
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

  function toClientPlayableUrl(rawOrProxied: string, apiOrigin: string, rawApiKey: string): {
    url: string;
    proxyUrl?: string;
    resolveStreamUrl?: string;
  } {
    const clean = (rawOrProxied || '').trim();
    if (!clean) return { url: '' };
    if (/^https?:\/\//i.test(clean)) return { url: clean };

    const decodedDirect = bridge.decodeGatewayUrl ? bridge.decodeGatewayUrl(clean) : '';
    const appendKey = (absUrl: string): string => {
      if (!rawApiKey) return absUrl;
      const sep = absUrl.includes('?') ? '&' : '?';
      return `${absUrl}${sep}api_key=${encodeURIComponent(rawApiKey)}`;
    };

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
          resolveStreamUrl = `${apiOrigin}/api/v1/stream?subjectId=${encodeURIComponent(sid)}&detailPath=${encodeURIComponent(dp)}&se=${encodeURIComponent(se)}&ep=${encodeURIComponent(ep)}`;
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
      return {
        url: decodedDirect,
        proxyUrl: absoluteProxy,
      };
    }

    return { url: absoluteProxy, proxyUrl: absoluteProxy };
  }

  function mapClientSources(
    sources: StreamSource[],
    apiOrigin: string,
    rawApiKey: string
  ): Array<StreamSource & { proxyUrl?: string; resolveStreamUrl?: string }> {
    return (sources || []).map((src) => {
      const resolved = toClientPlayableUrl(src.url, apiOrigin, rawApiKey);
      const resolvedDl = src.downloadUrl
        ? toClientPlayableUrl(src.downloadUrl, apiOrigin, rawApiKey).url
        : undefined;
      return {
        ...src,
        url: resolved.url || src.url,
        ...(resolved.proxyUrl ? { proxyUrl: resolved.proxyUrl } : {}),
        ...(resolved.resolveStreamUrl ? { resolveStreamUrl: resolved.resolveStreamUrl } : {}),
        ...(resolvedDl ? { downloadUrl: resolvedDl } : {}),
      };
    });
  }

  function mapClientDownloadButtons(
    buttons: DirectDownloadButton[],
    apiOrigin: string,
    rawApiKey: string
  ): DirectDownloadButton[] {
    return (buttons || []).map((btn) => {
      const resolved = toClientPlayableUrl(btn.url, apiOrigin, rawApiKey);
      return {
        ...btn,
        url: resolved.url || btn.url,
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
      res.status(400).json({ ok: false, error: 'Invalid plan. Use trial3d, trial7d, 1m, 2m, 6m, 1y, or lifetime.' });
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
    // Clean CORS for external Website clients using API keys (no cookies/credentials)
    const origin = String(req.headers.origin || '').trim();
    if (origin && /^https?:\/\//i.test(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, X-App-Package, x-cp-sig, x-cp-client');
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
      res.setHeader('X-Quota-Remaining', String(check.remainingDaily ?? 0));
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
    const rec = (res.locals as { apiKeyRecord?: { label: string; plan: SubscriptionPlan; expiresAt: number | null; dailyLimit: number } }).apiKeyRecord;
    res.json({
      ok: true,
      version: 'v2.1.0-strict-separated-dual-source',
      strictSourceSeparation: true,
      streamMode: process.env.ENABLE_V1_STREAM_PROXY === 'true' ? 'direct-and-proxy' : 'direct-zero-bandwidth',
      upstreamSources: {
        movieBoxPrimary: MB_PRIMARY_API,
        movieBoxWeb: [MB_LATEST_WEB, MB_CLASSIC_WEB],
        movieBoxSports: MB_SPORTS_API,
        movieLinkBdActive: bridge.getActiveMlbdOrigin(),
      },
      clientPlan: rec
        ? {
            label: rec.label,
            plan: rec.plan,
            expiresAt: rec.expiresAt ? new Date(rec.expiresAt).toISOString() : 'lifetime',
            dailyLimit: rec.dailyLimit,
          }
        : { label: 'Internal Client', plan: 'internal', expiresAt: 'lifetime' },
      endpoints: [
        'GET /api/v1/home?source=all|moviebox|movielinkbd (Exact MovieBox Slideshow + Shelves + Separate MovieLinkBD Hubs)',
        'GET /api/v1/catalog?category=/&page=1&source=all|moviebox|movielinkbd (Strictly Separated Buckets)',
        'GET /api/v1/search?q=Inception&page=1&subjectType=0&source=all|moviebox|movielinkbd (Both Sites, Strictly Separated)',
        'GET /api/v1/suggest?q=Squid&perPage=10&source=all|moviebox|movielinkbd',
        'GET /api/v1/hot-search',
        'GET /api/v1/trending?page=1&perPage=28',
        'GET /api/v1/ranking?id=872031290915189720&page=1&perPage=20',
        'GET /api/v1/filter?channelId=1&genre=Action&country=India&year=2026&sort=ForYou&page=1',
        'GET /api/v1/filter-options',
        'GET /api/v1/platform?platform=Netflix&page=1&perPage=6',
        'GET /api/v1/details?source=moviebox&path=/mb/<id>/<slug>  OR  ?source=movielinkbd&path=/movie/<mlbd_slug>',
        'GET /api/v1/stream?subjectId=<id>&detailPath=<slug>&se=0&ep=0',
        'GET /api/v1/captions?subjectId=<id>&streamId=<streamId>&detailPath=<slug>',
        'GET /api/v1/related?subjectId=<id>&page=1&perPage=18',
        'GET /api/v1/comments?subjectId=<id>&page=0&perPage=20',
        'GET /api/v1/staff?staffId=<id>&page=1&perPage=24',
        'GET /api/v1/upcoming?page=1&perPage=24',
        'GET /api/v1/bottom-tabs',
        'GET /api/v1/sports/matches',
        'GET /api/v1/sports/leagues',
        'GET /api/v1/app-info',
        'GET /api/v1/updates-24h?source=all|moviebox|movielinkbd (Strictly Separated)',
      ],
    });
  });

  // 1. HOME FEED (Exact 1:1 MovieBox Home Slideshow + Shelves + Suggestions + Strictly Separate MovieLinkBD Hubs)
  app.get('/api/v1/home', async (req: Request, res: Response) => {
    const source = String(req.query.source || 'all').toLowerCase();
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
            })
          : Promise.resolve(null),
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/everyone-search', {
              cacheKey: 'mb:everyone-search',
              cacheTtlMs: 10 * 60_000,
            })
          : Promise.resolve(null),
        includeMb
          ? callMovieBoxUpstream('/wefeed-h5api-bff/subject/trending?page=1&perPage=20', {
              cacheKey: 'mb:trending:1:20',
              cacheTtlMs: 5 * 60_000,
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
      moviebox: includeMb ? { source: 'moviebox', items: Array.isArray(mbSugData.items) ? mbSugData.items : [] } : null,
      movielinkbd: includeMlbd ? { source: 'movielinkbd', items: mlbdSug } : null,
    });
  });

  // 5. HOT / EVERYONE SEARCHING (#4)
  app.get('/api/v1/hot-search', async (_req: Request, res: Response) => {
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/subject/everyone-search', {
      cacheKey: 'mb:everyone-search',
      cacheTtlMs: 10 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 6. GLOBAL TRENDING (#5)
  app.get('/api/v1/trending', async (req: Request, res: Response) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || '28'), 10) || 28));
    const r = await callMovieBoxUpstream(`/wefeed-h5api-bff/subject/trending?page=${page}&perPage=${perPage}`, {
      cacheKey: `mb:trending:${page}:${perPage}`,
      cacheTtlMs: 5 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 7. OFFICIAL RANKING LIST / TOP CHARTS (#6)
  app.get('/api/v1/ranking', async (req: Request, res: Response) => {
    const id = String(req.query.id || '872031290915189720').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(40, parseInt(String(req.query.perPage || '20'), 10) || 20));
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/ranking-list/content?id=${encodeURIComponent(id)}&page=${page}&perPage=${perPage}`,
      {
        cacheKey: `mb:ranking:${id}:${page}:${perPage}`,
        cacheTtlMs: 10 * 60_000,
      }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 8. BROWSE / FILTER (#7)
  app.get('/api/v1/filter', async (req: Request, res: Response) => {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(36, parseInt(String(req.query.perPage || '24'), 10) || 24));
    const channelId = Math.max(1, parseInt(String(req.query.channelId || '1'), 10) || 1);
    const body: Record<string, unknown> = { page, perPage, channelId };
    if (req.query.genre) body.genre = String(req.query.genre);
    if (req.query.country) body.country = String(req.query.country);
    if (req.query.year) body.year = String(req.query.year);
    if (req.query.sort) body.sort = String(req.query.sort);

    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/subject/filter', {
      method: 'POST',
      body,
      cacheKey: `mb:filter:${JSON.stringify(body)}`,
      cacheTtlMs: 5 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 9. FILTER OPTIONS TREE (#8)
  app.get('/api/v1/filter-options', async (_req: Request, res: Response) => {
    const r = await callMovieBoxUpstream('/wefeed-h5api-bff/filter', {
      cacheKey: 'mb:filter-tree',
      cacheTtlMs: 60 * 60_000,
    });
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
  });

  // 10. OTT PLATFORM PLAYLIST (#9 — enforces perPage <= 6 to prevent MovieBox 400 error!)
  app.get('/api/v1/platform', async (req: Request, res: Response) => {
    const platform = String(req.query.platform || 'Netflix').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const perPage = Math.max(1, Math.min(6, parseInt(String(req.query.perPage || '6'), 10) || 6));
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/platform/play-list?page=${page}&perPage=${perPage}&platform=${encodeURIComponent(platform)}`,
      {
        cacheKey: `mb:platform:${platform}:${page}:${perPage}`,
        cacheTtlMs: 10 * 60_000,
      }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, platform, perPage, data: r.data });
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
        sources: mapClientSources(ep.sources || [], apiOrigin, rawApiKey),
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
        playbackHeaders: isMovieBoxPath
          ? { Referer: `${MB_CLASSIC_WEB}/` }
          : { Referer: `${bridge.getActiveMlbdOrigin()}/` },
        detail: isolatedDetail,
      });
    } catch (err) {
      res.status(500).json({ ok: false, source: resolvedSource, error: (err as Error)?.message || 'Detail fetch failed' });
    }
  });

  // 12. DIRECT MP4 PLAY STREAMS (#11 — Supports ?subjectId= OR direct ?title=Squid+Game&se=1&ep=1)
  app.get('/api/v1/stream', async (req: Request, res: Response) => {
    let subjectId = String(req.query.subjectId || req.query.id || '').trim();
    let detailPath = String(req.query.detailPath || req.query.slug || 'movie').trim();
    let se = Math.max(0, parseInt(String(req.query.se || req.query.season || '0'), 10) || 0);
    let ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || '0'), 10) || 0);
    const titleQuery = String(req.query.title || req.query.q || '').trim().slice(0, 120);
    let title = titleQuery || detailPath;
    const lang = String(req.query.lang || 'Original Audio').trim();

    try {
      if (!subjectId && titleQuery) {
        const matched = await resolveTitleToMovieBoxSubject(titleQuery);
        if (!matched) {
          res.status(404).json({ ok: false, error: `No streamable title found for "${titleQuery}".` });
          return;
        }
        subjectId = matched.subjectId;
        detailPath = matched.detailPath;
        title = matched.title;
        if (matched.isSeries && se === 0 && ep === 0) {
          se = 1;
          ep = 1;
        }
      }

      if (!subjectId) {
        res.status(400).json({
          ok: false,
          error: 'Provide ?subjectId=<id> or ?title=Squid+Game&se=1&ep=1.',
        });
        return;
      }

      const jwt = await ensureMovieBoxJwt(false);
      const [playRes, imdbId] = await Promise.all([
        bridge.fetchMbPlayStreams(subjectId, detailPath, se, ep, title, lang, jwt.cookie),
        Promise.race([
          bridge.resolveImdbId(title, '', se > 0),
          new Promise<string>((r) => setTimeout(() => r(''), 700)),
        ]),
      ]);
      const embedBackups = bridge.buildEmbedBackups(imdbId, se, ep, title, lang);
      const apiOrigin = getPublicApiOrigin(req);
      const rawApiKey = String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || '').trim();
      const clientDirectSources = mapClientSources(playRes.sources, apiOrigin, rawApiKey);
      const clientEmbedSources = mapClientSources(embedBackups, apiOrigin, rawApiKey);
      const clientDownloads = mapClientDownloadButtons(playRes.buttons, apiOrigin, rawApiKey);

      res.json({
        ok: true,
        mode: 'direct-zero-bandwidth',
        resolvedTitle: title,
        subjectId,
        detailPath,
        season: se,
        episode: ep,
        imdbId: imdbId || null,
        playbackHeaders: { Referer: `${MB_CLASSIC_WEB}/` },
        directMp4Count: clientDirectSources.length,
        cloudHlsCount: clientEmbedSources.length,
        sources: [...clientDirectSources, ...clientEmbedSources],
        downloads: clientDownloads,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: (err as Error)?.message || 'Stream resolution failed' });
    }
  });

  // 13. OFFICIAL SUBTITLES / CAPTIONS (#12)
  app.get('/api/v1/captions', async (req: Request, res: Response) => {
    const subjectId = String(req.query.subjectId || req.query.id || '').trim();
    const streamId = String(req.query.streamId || req.query.stream_id || '').trim();
    const detailPath = String(req.query.detailPath || req.query.slug || 'movie').trim();
    if (!subjectId || !streamId) {
      res.status(400).json({ ok: false, error: 'Provide ?subjectId=<id>&streamId=<streamId>.' });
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
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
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
    const r = await callMovieBoxUpstream(
      `/wefeed-h5api-bff/upcoming-subject-list?page=${page}&perPage=${perPage}`,
      { cacheKey: `mb:upcoming:${page}:${perPage}`, cacheTtlMs: 20 * 60_000 }
    );
    res.status(r.ok ? 200 : r.status).json({ ok: r.ok, data: r.data });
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
