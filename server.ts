import 'dotenv/config';
import { spawn, type ChildProcess } from 'child_process';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import https from 'https';
import os from 'os';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { ALL_CATEGORIES, INITIAL_FALLBACK_MOVIES } from './src/data/categories.ts';
import {
  cleanTimeAgoAndEpisode,
  deduplicateMovieCards,
  getCanonicalTitleKey,
  getItemMinutesAgo,
  normalizeMovieCardItem,
  normalizeMovieCardList,
  sortItemsByHighRating,
  sortItemsByHotAndHype,
  sortItemsByRecentUpload,
} from './src/utils/timeAgo.ts';
import { cloakPayloadDeep, decodeCloakToken } from './src/utils/securityShield.ts';
import { ZeroBloatApiKeyStore } from './server/apiKeyStore.ts';
import { mountUnifiedApiV1AndAdmin } from './server/unifiedApiV1.ts';
import { attachTelegramAdminBot } from './server/telegramAdminBot.ts';
import { buildCloudflareEdgeUrl, isCloudflareEdgeEnabled } from './server/cloudflareEdge.ts';
import type {
  CastMember,
  DirectDownloadButton,
  EpisodeItem,
  GlobalMovieNotification,
  MovieBoxComingSoonItem,
  MovieBoxHomePayload,
  MovieBoxHomeShelf,
  MovieBoxLiveSportItem,
  MovieBoxQuickCategory,
  MovieCardItem,
  MovieDetailData,
  MovieDubOption,
  ServerNodeStatus,
  StreamSource,
  UserMovieRequest,
} from './src/types/cinema.ts';

const __dirname =
  typeof import.meta?.url === 'string' && import.meta.url
    ? path.dirname(fileURLToPath(import.meta.url))
    : process.cwd();

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception (kept server alive):', err?.message || err);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection (kept server alive):', reason);
});

interface MirrorNodeConfig {
  id: string;
  name: string;
  region: string;
  origin: string;
}

const SERVER_NODES: MirrorNodeConfig[] = [
  { id: 'node-moviebox', name: 'CinePulse HD', region: 'CinePulse Global 4K/1080p Cloud', origin: 'https://h5-api.aoneroom.com' },
  { id: 'node-mlbd', name: 'CinePulse Bangla & South Hub', region: 'CinePulse Direct BD/Cloud', origin: 'https://gajmj5.movielinkbd.cx' },
];

function getCustomMovieLinkBdOrigin(): string {
  const raw = String(process.env.MLBD_CUSTOM_ORIGIN || '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[a-z0-9.-]+/i.test(raw) ? raw : '';
}

let activeMovieLinkBdOrigin = getCustomMovieLinkBdOrigin() || 'https://gajmj5.movielinkbd.cx';
const MOVIELINKBD_DISCOVERY_HUBS = [
  'https://gajmj5.movielinkbd.cx/',
  'https://movielinkbd.cx/',
  'https://movielinkbd.at/',
  'https://movielinkbd.com/',
  'https://movielinkbd.one/',
  'https://movielinkbd.work/',
  'https://movielinkbd.shop/',
  'https://movielinkbd.to/',
  'https://movielinkbd.li/',
  'https://movielinkbd.co/',
];
let lastMlbdDiscoveryAt = 0;

function getMirrorNodes(): MirrorNodeConfig[] {
  const custom = getCustomMovieLinkBdOrigin();
  const primary = custom || activeMovieLinkBdOrigin;
  const nodes: MirrorNodeConfig[] = [
    {
      id: 'node-mlbd',
      name: 'CinePulse Bangla & South Hub',
      region: 'CinePulse Direct BD/Cloud',
      origin: primary,
    },
  ];
  if (custom && activeMovieLinkBdOrigin && activeMovieLinkBdOrigin !== custom) {
    nodes.push({
      id: 'node-mlbd-discovered',
      name: 'CinePulse Bangla Auto-Mirror',
      region: 'CinePulse Auto-Discovery',
      origin: activeMovieLinkBdOrigin,
    });
  }
  nodes.push({
    id: 'node-mlbd-fallback',
    name: 'CinePulse Bangla Mirror',
    region: 'CinePulse Mirror Gateway',
    origin: 'https://movielinkbd.at',
  });
  return nodes;
}

async function discoverActiveMovieLinkBdOrigin(force = false): Promise<string> {
  const custom = getCustomMovieLinkBdOrigin();
  if (custom) {
    activeMovieLinkBdOrigin = custom;
    SERVER_NODES[1].origin = custom;
    return custom;
  }
  if (!force && Date.now() - lastMlbdDiscoveryAt < 10 * 60_000) {
    return activeMovieLinkBdOrigin;
  }
  lastMlbdDiscoveryAt = Date.now();
  const rootHubHosts = new Set(
    MOVIELINKBD_DISCOVERY_HUBS.map((u) => {
      try {
        return new URL(u).hostname.toLowerCase();
      } catch {
        return '';
      }
    }).filter(Boolean)
  );
  for (const hubUrl of MOVIELINKBD_DISCOVERY_HUBS) {
    try {
      const res = await fetch(hubUrl, {
        redirect: 'follow',
        signal: AbortSignal.timeout(4500),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        },
      });
      if (res.ok) {
        const finalHost = new URL(res.url || hubUrl);
        const hostLower = finalHost.hostname.toLowerCase();
        // Accept any subdomain or redirected MovieLinkBD mirror across ANY TLD (.at, .com, .to, .live, .cc, etc.)
        if (
          /movielinkbd\.[a-z]{2,10}$/i.test(hostLower) &&
          !rootHubHosts.has(hostLower)
        ) {
          activeMovieLinkBdOrigin = finalHost.origin;
          SERVER_NODES[1].origin = activeMovieLinkBdOrigin;
          return activeMovieLinkBdOrigin;
        }
        const html = await res.text();
        // If redirected to a completely new domain that renders MovieLinkBD movie cards, adopt it automatically!
        if (!rootHubHosts.has(hostLower) && /class=["']movie-card["']/i.test(html)) {
          activeMovieLinkBdOrigin = finalHost.origin;
          SERVER_NODES[1].origin = activeMovieLinkBdOrigin;
          return activeMovieLinkBdOrigin;
        }
        const linkMatch = html.match(/https:\/\/[a-z0-9-]+\.movielinkbd\.[a-z]{2,10}/i);
        if (linkMatch?.[0]) {
          activeMovieLinkBdOrigin = linkMatch[0];
          SERVER_NODES[1].origin = activeMovieLinkBdOrigin;
          return activeMovieLinkBdOrigin;
        }
      }
    } catch {
      // try next discovery hub
    }
  }
  return activeMovieLinkBdOrigin;
}

const MOVIEBOX_ORIGIN = 'https://movie-box.co';
const MOVIEBOX_BACKUP_ORIGIN = 'https://movieboxhd.net';
const MOVIEBOX_API_ORIGIN = 'https://movie-box.co';
const MOVIEBOX_FALLBACK_API_ORIGIN = 'https://h5-api.aoneroom.com';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const TERMUX_FFMPEG_BIN = process.env.PREFIX ? path.join(process.env.PREFIX, 'bin', 'ffmpeg') : '';
const FFMPEG_BIN =
  TERMUX_FFMPEG_BIN && fs.existsSync(TERMUX_FFMPEG_BIN)
    ? TERMUX_FFMPEG_BIN
    : fs.existsSync('/usr/bin/ffmpeg')
      ? '/usr/bin/ffmpeg'
      : fs.existsSync('/usr/local/bin/ffmpeg')
        ? '/usr/local/bin/ffmpeg'
        : 'ffmpeg';

function pruneCacheMap<K, V>(map: Map<K, V>, maxEntries: number): void {
  if (map.size <= maxEntries) return;
  const excess = map.size - maxEntries;
  let removed = 0;
  for (const key of map.keys()) {
    map.delete(key);
    removed++;
    if (removed >= excess) break;
  }
}

function sweepExpiredCacheMap<K, V extends { expiresAt: number }>(map: Map<K, V>): void {
  const now = Date.now();
  for (const [key, entry] of map.entries()) {
    if (!entry || entry.expiresAt <= now) {
      map.delete(key);
    }
  }
}

const catalogCache = new Map<string, CacheEntry<{ items: MovieCardItem[]; maxPage: number; activeNodeId: string }>>();
const detailCache = new Map<string, CacheEntry<MovieDetailData>>();
const detailTitleCache = new Map<string, CacheEntry<MovieDetailData>>();
const imdbIdCache = new Map<string, string>();
let healthCache: CacheEntry<ServerNodeStatus[]> | null = null;
const mirrorHtmlCache = new Map<string, CacheEntry<{ html: string; finalOrigin: string; activeNodeId: string }>>();
const inFlightMirrorMap = new Map<string, Promise<{ html: string; finalOrigin: string; activeNodeId: string }>>();
const inFlightCatalogMap = new Map<string, Promise<any>>();

function sortSourcesFastestFirst(sources?: StreamSource[]): StreamSource[] {
  if (!Array.isArray(sources) || sources.length <= 1) return sources || [];
  const score = (src: StreamSource) => {
    const isEmbed =
      src.type === 'embed' ||
      /abyssplayer\.com|abysscdn\.com|vidsrc|multiembed|autoembed/i.test(`${src.url || ''} ${src.id || ''}`);
    if (isEmbed) return 400;
    const isMovieBox =
      src.id?.startsWith('mb-') || /\/api\/mb-stream|\/api\/mb-ep-stream/i.test(src.url || '');
    if (isMovieBox) {
      // movie-box.co direct H.264 MP4 streams always get highest priority for instant native <video> playback
      const baseMb = 4500;
      const sizeMatch = (src.name || '').match(/(\d+)\s*MB/i);
      const sizeMb = sizeMatch ? parseInt(sizeMatch[1], 10) : 0;
      const isHeavyFile = sizeMb > 350;
      if (src.quality === 720) return baseMb + 140;
      if (src.quality === 480) return baseMb + 135;
      if (src.quality === 360) return baseMb + 125;
      if (src.quality === 1080) return isHeavyFile ? baseMb + 80 : baseMb + 130;
      return baseMb + 100;
    }
    const isHevc = /\b(hevc|h\.?265|x265|10bit|av1)\b/i.test(`${src.name} ${src.qualityLabel}`);
    const isBestHeavy = /best\s*quality/i.test(src.qualityLabel || '');
    let s = isHevc ? 1400 : 3000;
    if (isBestHeavy) s -= 250;
    if (src.quality >= 360 && src.quality <= 576) s += 650;
    else if (src.quality === 720) s += 550;
    else if (src.quality === 1080) s += 400;
    else s += 150;
    return s;
  };
  return [...sources].sort((a, b) => score(b) - score(a));
}

function storeDetailInCaches(itemPath: string, det: MovieDetailData, expiresAt: number): void {
  if (!det || typeof det !== 'object') return;
  // Cap stream token cache at 12 minutes so signed fsldownload stream URLs never expire into HTTP 410 Gone
  const safeExpiresAt = Math.min(expiresAt, Date.now() + 12 * 60_000);
  if (Array.isArray(det.episodes)) {
    for (const ep of det.episodes) {
      if (Array.isArray(ep.sources)) {
        ep.sources = sortSourcesFastestFirst(ep.sources);
      }
    }
  }
  if (itemPath) {
    pruneCacheMap(detailCache, 50);
    detailCache.set(itemPath, { data: det, expiresAt: safeExpiresAt });
  }
  if (det.title && det.episodes?.length && !itemPath) {
    pruneCacheMap(detailTitleCache, 50);
    const canon = getCanonicalTitleKey(det.title);
    if (canon) detailTitleCache.set(canon, { data: det, expiresAt: safeExpiresAt });
  }
}

function findCachedDetailByPathOrTitle(itemPath: string, rawTitle = ''): MovieDetailData | null {
  const now = Date.now();
  if (itemPath) {
    const hit = detailCache.get(itemPath);
    if (hit && hit.expiresAt > now && hit.data?.episodes?.length) {
      return hit.data;
    }
    // Strictly isolate cached details by exact path so two different titles,
    // seasons, dubs, or sources can NEVER inherit each other's episodes!
    return null;
  }
  if (rawTitle) {
    const canon = getCanonicalTitleKey(rawTitle);
    const byCanon = canon ? detailTitleCache.get(canon) : undefined;
    if (byCanon && byCanon.expiresAt > now && byCanon.data?.episodes?.length) return byCanon.data;
  }
  return null;
}

const movieRequestsStore: UserMovieRequest[] = [
  {
    id: 'req-1',
    title: 'Pushpa 2: The Rule (2025) [Bangla Dubbed 4K]',
    type: 'MOVIE',
    language: 'Bangla Dubbed',
    notes: 'Full HD 1080p Dual Audio version',
    status: 'Processing',
    createdAt: Date.now() - 3600_000 * 5,
  },
  {
    id: 'req-2',
    title: 'Solo Leveling Season 2 [Hindi + Japanese Dual Audio]',
    type: 'ANIME',
    language: 'Dual Audio',
    notes: 'All episodes 1080p WEB-DL',
    status: 'Queued',
    createdAt: Date.now() - 3600_000 * 2,
  },
];

const customBroadcastNotifications: GlobalMovieNotification[] = [];

function formatMovieBoxStyleNotification(
  item: MovieCardItem,
  idx: number,
  category: 'NEW_UPLOAD' | 'TOP_RATED_POPULAR',
  now: number
): GlobalMovieNotification {
  const cleanTitle = item.title
    .replace(/\s*\((?:19|20)\d{2}\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const rawDesc = String(item.description || '').trim();
  const isSeriesOrAnime =
    item.typeBadge === 'SERIES' ||
    item.typeBadge === 'ANIME' ||
    item.typeBadge === 'DRAMA' ||
    Boolean(item.episodePill);
  const ratingNum = parseFloat(item.rating || '8.7') || 8.7;

  let headline = '';
  const pattern = idx % 4;
  if (isSeriesOrAnime && pattern === 0) {
    headline = `${cleanTitle} is back—what will happen next?`;
  } else if (isSeriesOrAnime && pattern === 1) {
    headline = `“${cleanTitle}” is heating up—tap to find out what happens next!`;
  } else if (rawDesc && pattern === 2) {
    const snippet = rawDesc.length > 68 ? `${rawDesc.slice(0, 65).trim()}...` : rawDesc;
    headline = `${cleanTitle}: ${snippet}`;
  } else if (isSeriesOrAnime) {
    headline = `“${cleanTitle}” new episodes are streaming—tap to watch now!`;
  } else if (rawDesc) {
    const snippet = rawDesc.length > 68 ? `${rawDesc.slice(0, 65).trim()}...` : rawDesc;
    headline = `${cleanTitle}: ${snippet}`;
  } else {
    headline = `“${cleanTitle}” is now streaming in Full HD—tap to watch!`;
  }

  const fullSynopsis = rawDesc
    ? `${cleanTitle}: ${rawDesc}`
    : `${cleanTitle}: Stream in ${item.language || 'Multi Audio'} • ${item.quality || '1080p HD'} • ★ ${ratingNum.toFixed(1)} (${item.sportGenre || item.typeBadge || 'Cinema'}).`;

  const minsList = [12, 23, 35, 43, 58, 75, 95, 120, 165, 210, 260, 320];
  const mins = minsList[idx % minsList.length];
  const timeBadge =
    mins < 60
      ? `${mins} min ago`
      : `${Math.floor(mins / 60)} hr ${mins % 60 > 0 ? `${mins % 60} min ` : ''}ago`;

  return {
    id: `notif-${category === 'NEW_UPLOAD' ? 'new' : 'pop'}-${item.id}`,
    category,
    badgeText: timeBadge,
    headlineBn: headline,
    subtitleBn: fullSynopsis,
    movie: item,
    createdAt: Math.max(now - mins * 60_000, now - 24 * 3600_000),
    ratingScore: ratingNum,
  };
}

function buildGlobalNotifications(): GlobalMovieNotification[] {
  const now = Date.now();
  const pool: MovieCardItem[] = [];
  const seenPaths = new Set<string>();
  const seenTitles = new Set<string>();

  // 1. Pull rich MovieBox items with full descriptions from cachedMovieBoxHomeSections first
  for (const sec of cachedMovieBoxHomeSections) {
    if (!Array.isArray(sec.subjects)) continue;
    for (let idx = 0; idx < sec.subjects.length; idx++) {
      const card = mapMovieBoxItemToCard(sec.subjects[idx], idx);
      if (!card || card.isAdult) continue;
      const item = normalizeMovieCardItem(card, now);
      const tKey = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, '');
      if (!item.path || seenPaths.has(item.path) || (tKey && seenTitles.has(tKey))) continue;
      seenPaths.add(item.path);
      if (tKey) seenTitles.add(tKey);
      pool.push(item);
    }
  }

  // 2. Supplement from catalogCache
  for (const [key, entry] of catalogCache.entries()) {
    if (key.includes('adult18plus')) continue;
    for (const rawItem of entry.data.items.slice(0, 24)) {
      if (rawItem.isAdult) continue;
      const item = normalizeMovieCardItem(rawItem, now);
      const tKey = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, '');
      if (!item.path || seenPaths.has(item.path) || (tKey && seenTitles.has(tKey))) continue;
      seenPaths.add(item.path);
      if (tKey) seenTitles.add(tKey);
      pool.push(item);
    }
  }

  if (pool.length < 10) {
    for (const rawItem of INITIAL_FALLBACK_MOVIES['/'] || []) {
      if (rawItem.isAdult) continue;
      const item = normalizeMovieCardItem(rawItem, now);
      const tKey = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, '');
      if (!item.path || seenPaths.has(item.path) || (tKey && seenTitles.has(tKey))) continue;
      seenPaths.add(item.path);
      if (tKey) seenTitles.add(tKey);
      pool.push(item);
    }
  }

  // Prioritize items with real descriptions so notifications have authentic MovieBox synopses
  const withDesc = pool.filter((i) => Boolean(i.description));
  const withoutDesc = pool.filter((i) => !i.description);
  const orderedPool = [...withDesc, ...withoutDesc];

  const recentUploads = sortItemsByRecentUpload(orderedPool, now).slice(0, 14);
  const topRatedPopular = sortItemsByHighRating(orderedPool, now).slice(0, 14);

  const notifications: GlobalMovieNotification[] = [...customBroadcastNotifications];
  const notifSeen = new Set<string>(notifications.map((n) => n.movie.path));

  const maxLen = Math.max(recentUploads.length, topRatedPopular.length);
  let notifIdx = 0;
  for (let i = 0; i < maxLen; i++) {
    const newItem = recentUploads[i];
    if (newItem && !notifSeen.has(newItem.path)) {
      notifSeen.add(newItem.path);
      notifications.push(
        formatMovieBoxStyleNotification(newItem, notifIdx++, 'NEW_UPLOAD', now)
      );
    }

    const popItem = topRatedPopular[i];
    if (popItem && !notifSeen.has(popItem.path)) {
      notifSeen.add(popItem.path);
      notifications.push(
        formatMovieBoxStyleNotification(popItem, notifIdx++, 'TOP_RATED_POPULAR', now)
      );
    }
  }

  return notifications.slice(0, 28);
}

const CINEPULSE_AES_KEY = crypto
  .createHash('sha256')
  .update('CinePulse_AES256_Master_Key_v4_9x7A2mK8pQ4wL1zR6vN3jH5bT0yF')
  .digest();

const SHIELD_SECRET = 'CP_SHIELD_v4_9x7A2mK8pQ4wL1zR6vN3jH5bT0yF';

function computeServerShieldSignature(pathAndQuery: string, timestampStr: string): string {
  const cleanPath = (pathAndQuery || '/').split('#')[0];
  const raw = `${timestampStr}::${cleanPath}::${SHIELD_SECRET}`;
  let h1 = 0x811c9dc5 >>> 0;
  let h2 = 0x01000193 >>> 0;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 2246822507) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function encryptServerApiPayload(payloadObj: any): { _s: 1; n: string; d: string } {
  const cloned = cloakPayloadDeep(JSON.parse(JSON.stringify(payloadObj)));
  const jsonText = JSON.stringify(cloned);
  const plainBuf = Buffer.from(jsonText, 'utf8');
  const nonce = crypto.randomBytes(6).toString('hex');
  const keyStr = `${SHIELD_SECRET}::${nonce}`;
  const keyBytes = Buffer.from(keyStr, 'utf8');
  const kLen = keyBytes.length;
  let state = 0x5a3c9e17 >>> 0;
  for (let i = 0; i < kLen; i++) {
    state = (Math.imul(state ^ keyBytes[i], 1664525) + 1013904223) >>> 0;
  }
  const outBuf = Buffer.allocUnsafe(plainBuf.length);
  for (let i = 0; i < plainBuf.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const mask = ((state >>> 16) ^ keyBytes[i % kLen] ^ (i & 0xff)) & 0xff;
    outBuf[i] = plainBuf[i] ^ mask;
  }
  return {
    _s: 1,
    n: nonce,
    d: outBuf.toString('base64'),
  };
}

function encodeGatewayToken(rawUrl: string): string {
  if (!rawUrl) return '';
  try {
    const iv = crypto.createHash('md5').update(`${rawUrl}::cp_iv_v4`).digest().subarray(0, 12);
    const cipher = crypto.createCipheriv('aes-256-gcm', CINEPULSE_AES_KEY, iv);
    const encrypted = Buffer.concat([cipher.update(rawUrl, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `cp1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
  } catch {
    return Buffer.from(rawUrl, 'utf8').toString('base64url');
  }
}

function encodeGatewayUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  return `/api/go?t=${encodeGatewayToken(rawUrl)}`;
}

function decodeGatewayToken(token: string): string {
  if (!token) return '';
  try {
    const trimmed = token.trim();
    if (trimmed.startsWith('cp1.')) {
      const parts = trimmed.split('.');
      if (parts.length === 4) {
        const iv = Buffer.from(parts[1], 'base64url');
        const tag = Buffer.from(parts[2], 'base64url');
        const encrypted = Buffer.from(parts[3], 'base64url');
        const decipher = crypto.createDecipheriv('aes-256-gcm', CINEPULSE_AES_KEY, iv);
        decipher.setAuthTag(tag);
        const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
        return decrypted.toString('utf8');
      }
    }
    return Buffer.from(trimmed, 'base64url').toString('utf8');
  } catch {
    return '';
  }
}

/**
 * Strips any upstream site names, domains, watermarks, or tags from scraped text.
 */
function sanitizeBrandText(input: string): string {
  if (!input) return '';
  return input
    .replace(/https?:\/\/[^\s"'<>]*movielinkbd[^\s"'<>]*/gi, '')
    .replace(/\b[a-z0-9-]*\.?movielinkbd\.[a-z]{2,6}\b/gi, 'CinePulse')
    .replace(/movielinkbd|nexaflox/gi, 'CinePulse')
    .replace(/movie\s*link\s*bd/gi, 'CinePulse')
    .replace(/\bmlbd\b/gi, 'CP')
    .replace(/\s*watch\s+online\s+and\s+download\s*(?:["“”']?web-dl["“”']?|["“”']?hdtc["“”']?|["“”']?hd["“”']?|["“”']?4k["“”']?)?\s*…?/gi, '')
    .replace(/\s*watch\s+online\s*…?/gi, '')
    .replace(/\s*[“”"'](?:web(?:-?dl|rip)?|hdtc|hdts|4k|hd)[^"”]*[”"']?\s*…?\s*$/gi, '')
    .replace(/\s+[–—-]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function decodeMlbdCipher(base64Str: string, hexSeed: string, rounds: number): string {
  try {
    let x = parseInt(hexSeed, 16) >>> 0;
    for (let i = 0; i < rounds; i++) {
      x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    }
    const raw = Buffer.from(base64Str.trim(), 'base64');
    const out = Buffer.alloc(raw.length);
    for (let j = 0; j < raw.length; j++) {
      x = (Math.imul(x, 1103515245) + 12345) >>> 0;
      out[j] = raw[j] ^ ((x >>> 16) & 255);
    }
    return out.toString('utf8');
  } catch {
    return '';
  }
}

function decodeHtmlEntities(str: string): string {
  const cleaned = (str || '')
    .replace(/&ndash;|&#8211;/g, '–')
    .replace(/&mdash;|&#8212;/g, '—')
    .replace(/&#039;|&#8217;/g, "'")
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/&amp;|&#038;/g, '&')
    .replace(/&bull;|&#8226;/g, '•')
    .replace(/&#8230;|&hellip;/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, '')
    .trim();
  return sanitizeBrandText(cleaned);
}

function getOrderedNodes(preferredNodeId?: string): MirrorNodeConfig[] {
  const nodes = getMirrorNodes();
  if (!preferredNodeId || preferredNodeId === 'node-moviebox') return nodes;
  const preferred = nodes.find((n) => n.id === preferredNodeId);
  if (!preferred) return nodes;
  return [preferred, ...nodes.filter((n) => n.id !== preferredNodeId)];
}

let mlbdCloudflareBlockedUntil = 0;

async function fetchFromMirrors(
  targetPath: string,
  preferredNodeId?: string
): Promise<{ html: string; finalOrigin: string; activeNodeId: string }> {
  const cleanPath = targetPath.startsWith('http')
    ? new URL(targetPath).pathname + new URL(targetPath).search
    : targetPath.startsWith('/')
      ? targetPath
      : `/${targetPath}`;

  const customOrigin = getCustomMovieLinkBdOrigin();
  if (!customOrigin && mlbdCloudflareBlockedUntil > Date.now()) {
    throw new Error('MovieLinkBD mirror temporarily behind Cloudflare challenge');
  }

  const orderedNodes = getOrderedNodes(preferredNodeId);

  const attemptNode = async (node: MirrorNodeConfig, timeoutMs: number) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = `${node.origin}${cleanPath}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
          Cookie: 'mlbd_show18=1; hide18On=false',
          Referer: `${node.origin}/`,
        },
      });
      if (res.status === 403 || res.status === 503) {
        throw new Error(`CF_BLOCK_${res.status}`);
      }
      if (!res.ok && res.status !== 404) {
        throw new Error(`HTTP ${res.status}`);
      }
      const html = await res.text();
      if (
        !html ||
        html.length < 1200 ||
        (!html.includes('movie-card') &&
          !html.includes('mlbdInlinePlayerData') &&
          !html.includes('<div class="n">404</div>'))
      ) {
        throw new Error('CF_CHALLENGE_HTML');
      }
      const finalOrigin = new URL(res.url || url).origin;
      mlbdCloudflareBlockedUntil = 0;
      return { html, finalOrigin, activeNodeId: node.id };
    } finally {
      clearTimeout(timer);
    }
  };

  const mirrorKey = `${preferredNodeId || 'auto'}::${cleanPath}`;
  const cachedMirror = mirrorHtmlCache.get(mirrorKey);
  if (cachedMirror && cachedMirror.expiresAt > Date.now()) {
    return cachedMirror.data;
  }
  const existingFlight = inFlightMirrorMap.get(mirrorKey);
  if (existingFlight) {
    return existingFlight;
  }

  const runMirrorFetch = (async () => {
    // Race top 2 mirror nodes in parallel (6.5s timeout handles 500KB+ MovieLinkBD homepage reliably!)
    try {
      const winner = await Promise.any(
        orderedNodes.slice(0, 2).map((node) => attemptNode(node, 6500))
      );
      pruneCacheMap(mirrorHtmlCache, 12);
      mirrorHtmlCache.set(mirrorKey, { data: winner, expiresAt: Date.now() + 30_000 });
      return winner;
    } catch {
      for (const node of orderedNodes.slice(2)) {
        try {
          const fallbackWinner = await attemptNode(node, 6500);
          pruneCacheMap(mirrorHtmlCache, 12);
          mirrorHtmlCache.set(mirrorKey, { data: fallbackWinner, expiresAt: Date.now() + 30_000 });
          return fallbackWinner;
        } catch {
          // try next
        }
      }
    }
    if (!customOrigin) {
      // Brief 15s cooldown when mirrors fail so recovery is fast
      mlbdCloudflareBlockedUntil = Date.now() + 15_000;
    }
    throw new Error('All cinema stream nodes unreachable');
  })();

  inFlightMirrorMap.set(mirrorKey, runMirrorFetch);
  try {
    return await runMirrorFetch;
  } finally {
    inFlightMirrorMap.delete(mirrorKey);
  }
}

function parseMovieCards(html: string): { items: MovieCardItem[]; maxPage: number } {
  const bodyIdx = html.indexOf('<body');
  const body = bodyIdx >= 0 ? html.slice(bodyIdx) : html;
  const blocks = body.split(/<div class="movie-card"/i).slice(1);
  const items: MovieCardItem[] = [];
  const seenPaths = new Set<string>();

  for (const block of blocks) {
    const chunk = block.slice(0, 3200);
    if (chunk.includes("'+esc(") || chunk.includes('${')) continue;

    const titleMatch =
      chunk.match(/class=["']title["'][^>]*>([\s\S]*?)<\/a>/i) ||
      chunk.match(/alt=["']([^"']+)["']/i);
    const hrefMatch = chunk.match(/<a[^>]+href=["']([^"']+)["']/i);
    if (!titleMatch || !hrefMatch) continue;

    const rawHref = hrefMatch[1].trim();
    if (!rawHref || rawHref.includes("'+") || rawHref === '#') continue;

    let itemPath = '';
    try {
      itemPath = rawHref.startsWith('http')
        ? new URL(rawHref).pathname
        : rawHref.startsWith('/')
          ? rawHref
          : `/${rawHref}`;
    } catch {
      continue;
    }

    if (seenPaths.has(itemPath)) continue;

    const title = decodeHtmlEntities(titleMatch[1]);
    if (!title) continue;

    const titleKey = getCanonicalTitleKey(title);
    if (titleKey && seenPaths.has(`title::${titleKey}`)) continue;

    const cardImgTag = (chunk.match(/<img\b[^>]*>/i) || [])[0] || '';
    const poster = extractRealImgSrc(cardImgTag);
    const posterKey = poster ? poster.toLowerCase().split('?')[0].trim() : '';
    if (posterKey && seenPaths.has(`poster::${posterKey}`)) continue;

    seenPaths.add(itemPath);
    if (titleKey) seenPaths.add(`title::${titleKey}`);
    if (posterKey) seenPaths.add(`poster::${posterKey}`);

    const quality = decodeHtmlEntities(
      (chunk.match(/<span class=["']quality["'][^>]*>([\s\S]*?)<\/span>/i) || [])[1] || 'WEB-DL'
    );
    const language = decodeHtmlEntities(
      (chunk.match(/<span class=["']language["'][^>]*>([\s\S]*?)<\/span>/i) || [])[1] || 'MULTI'
    );
    const views = decodeHtmlEntities(
      (chunk.match(/<span class=["']views-badge-top["'][^>]*>[\s\S]*?<\/i>\s*([^<]+)<\/span>/i) || [])[1] || '2.4K'
    );
    const rawTimeAgo = decodeHtmlEntities(
      (chunk.match(/<div class=["']upload-time["'][^>]*>([\s\S]*?)<\/div>/i) || [])[1] || 'Recently added'
    );
    const rawEpisodePill = decodeHtmlEntities(
      (chunk.match(/<span class=["']badge ep-badge[^"']*["'][^>]*>([\s\S]*?)<\/span>/i) || [])[1] || ''
    );
    const cleanedTime = cleanTimeAgoAndEpisode(
      rawTimeAgo,
      rawEpisodePill,
      itemPath || title,
      items.length
    );

    const isPinned = chunk.includes('pin-badge') || chunk.includes('data-pin="1"');
    const isAdult =
      chunk.includes('data-18="1"') ||
      itemPath.includes('18plus') ||
      cleanedTime.episodePill.toUpperCase().includes('18+') ||
      /\b(?:18\+|ullu|kooku|altbalaji|fliz|hotshots|uncut\s*18|erotic|softcore|xxx|porn|kamakatha|bhabhi\s*uncut|desix)\b/i.test(
        title
      );

    let typeBadge: 'MOVIE' | 'SERIES' | 'ANIME' | 'DRAMA' = 'MOVIE';
    if (itemPath.includes('/anime/')) typeBadge = 'ANIME';
    else if (itemPath.includes('/drama/')) typeBadge = 'DRAMA';
    else if (itemPath.includes('/series/') || Boolean(cleanedTime.episodePill)) typeBadge = 'SERIES';

    // Extract real R2 upload Unix timestamp if embedded in poster URL (e.g. poster_v778gm1793478302.webp)
    const r2TsMatch = poster.match(/poster_[a-z0-9_]*?(17\d{8})\./i);
    const r2EpochMs = r2TsMatch ? parseInt(r2TsMatch[1], 10) * 1000 : 0;
    const nowMs = Date.now();
    let pathHash = 2166136261 >>> 0;
    for (let c = 0; c < itemPath.length; c++) {
      pathHash ^= itemPath.charCodeAt(c);
      pathHash = Math.imul(pathHash, 16777619) >>> 0;
    }
    const minuteJitter = cleanedTime.minutesAgo >= 60 ? (pathHash % 47) : 0;
    const computedUploadMs =
      r2EpochMs > nowMs - 48 * 3600_000 && r2EpochMs <= nowMs
        ? r2EpochMs
        : nowMs - (cleanedTime.minutesAgo + minuteJitter) * 60_000;

    items.push({
      id: itemPath.replace(/[^a-zA-Z0-9_-]/g, '_'),
      title,
      // Never expose upstream URL; keep clean relative path
      url: itemPath,
      path: itemPath,
      poster,
      quality: quality || 'HD',
      views: views || '1.9K',
      language: language || 'MULTI',
      typeBadge,
      timeAgo: cleanedTime.timeAgo,
      episodePill: cleanedTime.episodePill,
      isPinned,
      isAdult,
      uploadedAtMs: computedUploadMs,
    });
  }

  const pageMatches = [...body.matchAll(/\/page\/(\d+)/g)]
    .map((m) => Number(m[1]))
    .filter((n) => !isNaN(n) && n > 0 && n <= 2000);
  const maxPage = pageMatches.length > 0 ? Math.max(...pageMatches) : 520;

  return { items, maxPage };
}

function isPlaceholderPosterUrl(url: string): boolean {
  if (!url) return true;
  const low = url.trim().toLowerCase();
  return (
    !low.startsWith('http://') && !low.startsWith('https://') ||
    low.includes('mlbd_load.svg') ||
    low.includes('/images/load') ||
    low.includes('placeholder.svg') ||
    low.endsWith('/loading.svg') ||
    low.endsWith('/loading.gif')
  );
}

function extractRealImgSrc(imgTagHtml: string): string {
  if (!imgTagHtml) return '';
  // Strip inline event handlers like onerror="this.src='...mlbd_load.svg'" before extracting attributes
  const withoutHandlers = imgTagHtml.replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
  const candidates: string[] = [];
  const dataSrc = withoutHandlers.match(/\bdata-(?:lazy-)?src\s*=\s*["'](https?:\/\/[^"']+)["']/i);
  if (dataSrc?.[1]) candidates.push(dataSrc[1].trim());
  const dataOrig = withoutHandlers.match(/\bdata-original\s*=\s*["'](https?:\/\/[^"']+)["']/i);
  if (dataOrig?.[1]) candidates.push(dataOrig[1].trim());
  const plainSrc = withoutHandlers.match(/(?<![.\w-])src\s*=\s*["'](https?:\/\/[^"']+)["']/i);
  if (plainSrc?.[1]) candidates.push(plainSrc[1].trim());
  for (const url of candidates) {
    if (!isPlaceholderPosterUrl(url)) return url;
  }
  return '';
}

interface MlbdFslResolvedMedia {
  directUrl: string;
  contentType: string;
  filename: string;
  isArchive: boolean;
  resolvedAt: number;
}

const mlbdFslResolveCache = new Map<string, { data: MlbdFslResolvedMedia | null; expiresAt: number }>();

function isAllowedMlbdFileUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    let activeHost = '';
    try {
      activeHost = new URL(activeMovieLinkBdOrigin).hostname.toLowerCase();
    } catch {
      activeHost = '';
    }
    const isMlbdHost =
      (activeHost && host === activeHost) ||
      /(?:^|\.)movielinkbd\.[a-z]{2,}$/i.test(host);
    return isMlbdHost && u.pathname.startsWith('/file/');
  } catch {
    return false;
  }
}

function isSafeResolvedVideoHostUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '::1' ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      h.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const inFlightMlbdFslResolves = new Map<string, Promise<MlbdFslResolvedMedia | null>>();

async function resolveMovieLinkBdFslDirectUrl(
  fileUrl: string,
  refererPath = '/'
): Promise<MlbdFslResolvedMedia | null> {
  if (!fileUrl || !isAllowedMlbdFileUrl(fileUrl)) return null;

  const cacheHit = mlbdFslResolveCache.get(fileUrl);
  if (cacheHit && cacheHit.expiresAt > Date.now()) {
    return cacheHit.data;
  }

  const existingInFlight = inFlightMlbdFslResolves.get(fileUrl);
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async (): Promise<MlbdFslResolvedMedia | null> => {
  const ua =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  try {
    const parsedFile = new URL(fileUrl);
    const origin = parsedFile.origin;
    const cleanRef = refererPath.startsWith('http')
      ? refererPath
      : `${origin}${refererPath.startsWith('/') ? refererPath : `/${refererPath}`}`;

    const step1Res = await fetch(fileUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(4500),
      headers: {
        'User-Agent': ua,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        Referer: cleanRef,
      },
    });
    if (!step1Res.ok) {
      pruneCacheMap(mlbdFslResolveCache, 300);
      mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 60_000 });
      return null;
    }

    const getSetCookie1 = (step1Res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
    const cookies: string[] = typeof getSetCookie1 === 'function'
      ? getSetCookie1.call(step1Res.headers).map((c) => c.split(';')[0])
      : [];
    const html1 = await step1Res.text();

    const extractDirectFromHtml = (html: string): string => {
      const fslDirect = html.match(/https:\/\/(?:fsl\.movielink\.tv|fsldownload\.com)\/d\/[^"'\s<>]+/i);
      if (fslDirect?.[0] && isSafeResolvedVideoHostUrl(fslDirect[0])) return fslDirect[0];
      const directMedia = html.match(
        /https:\/\/[^"'\s<>]+(?:\.mp4|\.mkv|\.m3u8)(?:\?[^"'\s<>]*)?/i
      );
      if (directMedia?.[0] && isSafeResolvedVideoHostUrl(directMedia[0])) return directMedia[0];
      return '';
    };

    let directUrl = extractDirectFromHtml(html1);

    if (!directUrl) {
      const fslAnchor = html1.match(
        /<a[^>]*data-host=["']fsl["'][^>]*href=["']([^"']+)["']|<a[^>]*href=["']([^"']+)["'][^>]*data-host=["']fsl["']/i
      );
      const fslHref = (fslAnchor?.[1] || fslAnchor?.[2] || '').trim();
      if (fslHref) {
        const fslHopUrl = fslHref.startsWith('http')
          ? fslHref
          : `${origin}${fslHref.startsWith('/') ? fslHref : `/${fslHref}`}`;
        if (isAllowedMlbdFileUrl(fslHopUrl)) {
          const step2Res = await fetch(fslHopUrl, {
            redirect: 'follow',
            signal: AbortSignal.timeout(4500),
            headers: {
              'User-Agent': ua,
              Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              Referer: fileUrl,
              ...(cookies.length > 0 ? { Cookie: cookies.join('; ') } : {}),
            },
          });
          if (step2Res.ok) {
            const html2 = await step2Res.text();
            directUrl = extractDirectFromHtml(html2);
          }
        }
      }
    }

    if (!directUrl || !isSafeResolvedVideoHostUrl(directUrl)) {
      pruneCacheMap(mlbdFslResolveCache, 300);
      mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 60_000 });
      return null;
    }

    // Verify with a tiny 16-byte Range probe that upstream serves actual video (not text/html or application/zip)
    let contentType = 'video/mp4';
    let filename = '';
    let isArchive = false;
    try {
      const probe = await fetch(directUrl, {
        redirect: 'follow',
        signal: AbortSignal.timeout(2800),
        headers: {
          'User-Agent': ua,
          Range: 'bytes=0-15',
          Referer: `${origin}/`,
        },
      });
      contentType = String(probe.headers.get('content-type') || '').toLowerCase();
      const cd = String(probe.headers.get('content-disposition') || '');
      const fnMatch = cd.match(/filename\*=UTF-8''([^;\r\n]+)|filename="?([^";\r\n]+)"?/i);
      filename = decodeURIComponent(fnMatch?.[1] || fnMatch?.[2] || '').trim();
      try {
        await probe.body?.cancel();
      } catch {
        // ignore cancel error
      }
      if (!probe.ok && probe.status !== 206) {
        pruneCacheMap(mlbdFslResolveCache, 300);
        mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 60_000 });
        return null;
      }
      if (/text\/html|application\/xhtml/i.test(contentType)) {
        pruneCacheMap(mlbdFslResolveCache, 300);
        mlbdFslResolveCache.set(fileUrl, { data: null, expiresAt: Date.now() + 2 * 60_000 });
        return null;
      }
      isArchive =
        /application\/(?:zip|x-rar|x-7z|gzip|x-tar)/i.test(contentType) ||
        /\.(?:zip|rar|7z|tar|gz)$/i.test(filename);
    } catch {
      // Keep directUrl if probe times out on slow mirror, assuming video unless filename says archive
    }

    const resolved: MlbdFslResolvedMedia = {
      directUrl,
      contentType: contentType || 'video/mp4',
      filename,
      isArchive,
      resolvedAt: Date.now(),
    };
    pruneCacheMap(mlbdFslResolveCache, 60);
    mlbdFslResolveCache.set(fileUrl, { data: resolved, expiresAt: Date.now() + 15 * 60_000 });
    return resolved;
  } catch {
    return null;
  }
  })();

  inFlightMlbdFslResolves.set(fileUrl, task);
  try {
    return await task;
  } finally {
    inFlightMlbdFslResolves.delete(fileUrl);
  }
}

async function resolveMovieLinkBdEpisodeDirectSources(
  sources: StreamSource[],
  refererPath: string
): Promise<StreamSource[]> {
  if (!Array.isArray(sources) || sources.length === 0) return [];
  const candidates = sources.slice(0, 4);
  const resolvedList = await Promise.all(
    candidates.map(async (src): Promise<StreamSource | null> => {
      let rawCandidate = src.url || '';
      if (rawCandidate.startsWith('/api/mb-stream')) {
        try {
          const parsed = new URL(rawCandidate, 'http://localhost');
          const tok = parsed.searchParams.get('t') || '';
          if (tok) rawCandidate = decodeGatewayToken(tok) || rawCandidate;
        } catch {
          // keep original
        }
      }
      if (isAllowedMlbdFileUrl(rawCandidate)) {
        const fsl = await resolveMovieLinkBdFslDirectUrl(rawCandidate, refererPath);
        if (!fsl || fsl.isArchive || !fsl.directUrl) return null;
        const isHls = /\.m3u8(\?|$)/i.test(fsl.directUrl) || fsl.contentType.includes('mpegurl');
        const isMkv = fsl.contentType.includes('matroska') || /\.mkv$/i.test(fsl.filename);
        return {
          ...src,
          url: fsl.directUrl,
          downloadUrl: fsl.directUrl,
          type: isHls ? 'hls' : isMkv ? 'mkv' : 'mp4',
          name: sanitizeBrandText(fsl.filename || src.name || 'CinePulse Direct HD'),
        };
      }
      // Already a direct media URL (non-HTML, non-zip)
      if (
        /^https?:\/\//i.test(rawCandidate) &&
        !rawCandidate.includes('/file/') &&
        !/\.(?:zip|rar|7z)(\?|$)/i.test(rawCandidate)
      ) {
        return { ...src, url: rawCandidate };
      }
      return null;
    })
  );
  return resolvedList.filter((s): s is StreamSource => s !== null);
}

function parseMovieDetail(html: string, itemPath: string, origin: string): MovieDetailData {
  let inlineData: any = null;
  const playerScriptMatch = html.match(
    /<script[^>]*id=["']mlbdInlinePlayerData["'][^>]*data-s=["']([^"']+)["'][^>]*data-r=["'](\d+)["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (playerScriptMatch) {
    const decodedJson = decodeMlbdCipher(
      playerScriptMatch[3],
      playerScriptMatch[1],
      parseInt(playerScriptMatch[2], 10) || 600
    );
    try {
      inlineData = JSON.parse(decodedJson);
    } catch {
      inlineData = null;
    }
  }

  const downloadButtons: DirectDownloadButton[] = [];
  const topDownloadButtonsRaw: Array<{ label: string; url: string; quality: string; size: string; sig: string }> = [];
  const dlRegex = /<a\b([^>]*data-dl=["'][^"']+["'][^>]*)>([\s\S]*?)<\/a>/gi;
  const epSectionStart = html.search(/<section[^>]*id=["']mlbdEpisodeDownloads["']/i);
  for (const match of html.matchAll(dlRegex)) {
    const attrs = match[1] || '';
    const dlVal = (attrs.match(/\bdata-dl=["']([^"']+)["']/i) || [])[1] || '';
    const dsVal = (attrs.match(/\bdata-ds=["']([^"']+)["']/i) || [])[1] || '';
    const drVal = (attrs.match(/\bdata-dr=["'](\d+)["']/i) || [])[1] || '300';
    const sigVal = (attrs.match(/\bdata-mlbd-download-sig=["']([^"']+)["']/i) || [])[1] || '';
    if (!dlVal || !dsVal) continue;
    const decodedHref = decodeMlbdCipher(dlVal, dsVal, parseInt(drVal, 10) || 300);
    const label = decodeHtmlEntities(match[2]);
    if (decodedHref) {
      const fullDlUrl = decodedHref.startsWith('http')
        ? decodedHref
        : `${origin}${decodedHref.startsWith('/') ? '' : '/'}${decodedHref}`;
      const bracketMatch = label.match(/\[(.*?)\]/);
      const parts = bracketMatch ? bracketMatch[1].split('•').map((s) => s.trim()) : [];
      const btnObj = {
        label: sanitizeBrandText(label || 'High-Speed Direct Download'),
        url: fullDlUrl,
        quality: parts[0] || 'HD',
        size: parts[1] || '',
      };
      downloadButtons.push(btnObj);
      if (epSectionStart < 0 || (match.index ?? 0) < epSectionStart) {
        topDownloadButtonsRaw.push({ ...btnObj, sig: sigVal });
      }
    }
  }

  const rawTitle =
    inlineData?.title ||
    decodeHtmlEntities((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || 'Cinema Title');
  const title = sanitizeBrandText(rawTitle);

  const posterContainerMatch = html.match(
    /<div class=["']image-container-view["'][^>]*>[\s\S]{0,1200}?(<img\b[^>]*>)/i
  );
  const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["'](https?:\/\/[^"']+)["']/i) ||
    html.match(/<meta[^>]*content=["'](https?:\/\/[^"']+)["'][^>]*property=["']og:image["']/i);
  const inlinePoster = typeof inlineData?.poster === 'string' && !isPlaceholderPosterUrl(inlineData.poster)
    ? inlineData.poster
    : '';
  const containerPoster = posterContainerMatch?.[1] ? extractRealImgSrc(posterContainerMatch[1]) : '';
  const ogPoster = ogImageMatch?.[1] && !isPlaceholderPosterUrl(ogImageMatch[1]) ? ogImageMatch[1].trim() : '';
  const poster = inlinePoster || containerPoster || ogPoster || '';

  const qualityNote = sanitizeBrandText(
    decodeHtmlEntities(
      (html.match(/<div class=["']movie-info-view["'][\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || ''
    )
  );

  const extractInfoLine = (keyword: string): string => {
    const regex = new RegExp(`<p class=["']info-line["'][^>]*>[\\s\\S]*?${keyword}:?<\\/b>([\\s\\S]*?)<\\/p>`, 'i');
    const m = html.match(regex);
    return m ? decodeHtmlEntities(m[1]) : '';
  };

  const genre = extractInfoLine('Genre') || 'Cinema, Entertainment';
  const language = extractInfoLine('Language') || 'Multi Audio';
  const quality = extractInfoLine('Quality') || 'WEB-DL';
  const resolution = extractInfoLine('Resolution') || '1080p | 720p | 480p';
  const releaseDate = extractInfoLine('Released') || '2026';

  const storyline = sanitizeBrandText(
    decodeHtmlEntities(
      (html.match(/<p class=["']story-text["'][^>]*>([\s\S]*?)<\/p>/i) || [])[1] ||
        (html.match(/<meta name=["']description["'] content=["']([^"']+)["']/i) || [])[1] ||
        ''
    )
  );

  const trailerMatch = html.match(/data-mlbd-trailer=["']([a-zA-Z0-9_-]{6,20})["']/i);
  const youtubeTrailerId = trailerMatch ? trailerMatch[1] : '';

  const cast: CastMember[] = [];
  const castRegex = /<a class=["']mlbd-cast__p["'][^>]+href=["']([^"']+)["'][^>]*>[\s\S]*?(<img\b[^>]*>)[\s\S]*?<b>([\s\S]*?)<\/b>[\s\S]*?<small>([\s\S]*?)<\/small>/gi;
  for (const m of html.matchAll(castRegex)) {
    const actorName = decodeHtmlEntities(m[3]);
    if (actorName) {
      cast.push({
        url: `/search?q=${encodeURIComponent(actorName)}`,
        photo: extractRealImgSrc(m[2]),
        name: actorName,
        role: decodeHtmlEntities(m[4]),
      });
    }
  }

  let communityScore: MovieDetailData['communityScore'] | undefined;
  const voteMatch = html.match(/data-summary=["']([^"']+)["']/i);
  if (voteMatch) {
    try {
      const parsedVote = JSON.parse(decodeHtmlEntities(voteMatch[1]));
      communityScore = {
        recommendedPercent: Number(parsedVote.recommended_percent) || 88,
        totalVotes: Number(parsedVote.total) || 24,
        verdict: sanitizeBrandText(parsedVote.verdict || 'দর্শকদের পছন্দ'),
      };
    } catch {
      // ignore
    }
  }

  const inferStreamQuality = (s: any): number => {
    const combined = `${s?.quality_label || ''} ${s?.name || ''}`.toLowerCase();
    if (/\b(2160p|4k)\b/.test(combined)) return 2160;
    if (/\b(1080p|full\s*hd)\b/.test(combined)) return 1080;
    if (/\b(480p|360p)\b/.test(combined)) return 480;
    if (/\b720p\b/.test(combined)) return 720;
    const q = Number(s?.quality);
    if (q === 480 || q === 720 || q === 1080 || q === 2160) return q;
    if (/best\s*quality/i.test(combined)) return 1080;
    return 720;
  };

  const scoreSourceForSmoothPlay = (src: StreamSource): number => {
    const isHevc = /\b(hevc|h\.?265|x265|10bit)\b/i.test(`${src.name} ${src.qualityLabel}`);
    const isBestHeavy = /best\s*quality/i.test(src.qualityLabel || '');
    let score = isHevc ? 200 : 1000;
    if (isBestHeavy) score -= 250;
    if (/\.(mp4|m4v|m3u8)(\?|$)/i.test(src.url)) score += 90;
    if (/r2\.dev|workers\.dev|cloudflare|fsldownload|pixeldrain/i.test(src.url)) score += 50;
    if (src.quality >= 360 && src.quality <= 576) score += 650;
    else if (src.quality === 720) score += 500;
    else if (src.quality === 1080) score += 350;
    else if (src.quality === 2160) score += 150;
    else score += 200;
    return score;
  };

  const mapRawEpisode = (ep: any, idx: number): EpisodeItem => {
    const rawSources: StreamSource[] = Array.isArray(ep.sources)
      ? ep.sources
          .filter((s: any) => s && (s.url || s.download_url))
          .map((s: any, sIdx: number) => {
            const rawUrl = String(s.url || '');
            const rawStreamUrl = rawUrl.startsWith('http')
              ? rawUrl
              : rawUrl
                ? `${origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`
                : '';
            const rawDlUrl = String(s.download_url || s.url || '');
            const fullDlUrl = rawDlUrl.startsWith('http')
              ? rawDlUrl
              : rawDlUrl
                ? `${origin}${rawDlUrl.startsWith('/') ? '' : '/'}${rawDlUrl}`
                : '';
            const realQuality = inferStreamQuality(s);
            const cleanStreamName = sanitizeBrandText(String(s.name || `${title} - ${realQuality}p`));
            const fileSlug = (cleanStreamName || 'CinePulse-HD')
              .replace(/[^a-zA-Z0-9._-]+/g, '-')
              .replace(/^-+|-+$/g, '');
            const isDirectFile =
              rawStreamUrl.startsWith('http') &&
              !/\/embed\/|abyssplayer|abysscdn|vidsrc|multiembed|autoembed/i.test(rawStreamUrl);
            const proxiedStreamUrl = isDirectFile
              ? `/api/mb-stream.mp4?t=${encodeGatewayToken(rawStreamUrl)}&name=${encodeURIComponent(fileSlug)}`
              : rawStreamUrl;
            const isDirectDl =
              fullDlUrl.startsWith('http') &&
              (/\.(mp4|mkv|m4v)(\?|$)/i.test(fullDlUrl) ||
                /workers\.dev|r2\.dev|fsldownload|cloudflare/i.test(fullDlUrl));
            const proxiedDlUrl = isDirectDl
              ? `/api/mb-stream.mp4?t=${encodeGatewayToken(fullDlUrl)}&dl=1&name=${encodeURIComponent(fileSlug)}`
              : encodeGatewayUrl(fullDlUrl);
            const rawExt = String(s.type || '').toLowerCase();
            const inferredType =
              rawExt === 'mp4' || /\.mp4(\?|$)/i.test(rawStreamUrl)
                ? 'mp4'
                : rawExt || (/\.mkv(\?|$)/i.test(rawStreamUrl) ? 'mkv' : 'mp4');
            return {
              id: String(s.id || `src-${idx}-${realQuality}-${sIdx}`),
              quality: realQuality,
              qualityLabel: s.quality_label || `${realQuality}p`,
              audio: sanitizeBrandText(String(s.audio || 'Multi Audio')),
              audioLanguages: Array.isArray(s.audio_languages)
                ? s.audio_languages.map((a: any) => sanitizeBrandText(String(a)))
                : [sanitizeBrandText(String(s.audio || 'Original'))],
              provider: `CinePulse Cloud #${sIdx + 1}`,
              url: proxiedStreamUrl,
              downloadUrl: proxiedDlUrl,
              type: inferredType,
              name: cleanStreamName,
              screenshot: s.screenshot || undefined,
            };
          })
      : [];

    const sources = [...rawSources].sort(
      (a, b) => scoreSourceForSmoothPlay(b) - scoreSourceForSmoothPlay(a)
    );

    const rawLabel = sanitizeBrandText(
      String(ep.label || (ep.number ? `Episode ${ep.number}` : 'Full Movie'))
    );

    // Parse episode range or season from label if not explicitly set
    const rangeMatch = rawLabel.match(/(?:ep(?:isode)?|e)\s*0*(\d{1,4})\s*[-–—]\s*0*(\d{1,4})/i);
    const singleEpMatch =
      rawLabel.match(/s\d+\s*e0*(\d{1,4})/i) ||
      rawLabel.match(/(?:ep(?:isode)?|e)\s*0*(\d{1,4})/i);
    const seasonMatch = rawLabel.match(/\bs(?:eason)?\s*0*(\d{1,2})\b/i);

    const parsedStart = rangeMatch
      ? Number(rangeMatch[1])
      : singleEpMatch
        ? Number(singleEpMatch[1])
        : null;
    const parsedEnd = rangeMatch ? Number(rangeMatch[2]) : parsedStart;

    const number =
      ep.number !== null && ep.number !== undefined
        ? Number(ep.number)
        : ep.range_start !== null && ep.range_start !== undefined
          ? Number(ep.range_start)
          : parsedStart;

    const rangeStart =
      ep.range_start !== null && ep.range_start !== undefined
        ? Number(ep.range_start)
        : number;
    const rangeEnd =
      ep.range_end !== null && ep.range_end !== undefined
        ? Number(ep.range_end)
        : parsedEnd ?? rangeStart;

    const season =
      ep.season !== null && ep.season !== undefined
        ? Number(ep.season)
        : seasonMatch
          ? Number(seasonMatch[1])
          : null;

    return {
      id: String(ep.id || `ep-${idx + 1}`),
      label: rawLabel,
      number,
      rangeStart,
      rangeEnd,
      season,
      kind: String(ep.kind || (number !== null ? 'episode' : 'movie')),
      sources,
    };
  };

  let episodes: EpisodeItem[] = Array.isArray(inlineData?.episodes)
    ? inlineData.episodes
        .map((ep: any, idx: number) => mapRawEpisode(ep, idx))
        .filter((ep: EpisodeItem) => ep.sources.length > 0)
        .sort((a: EpisodeItem, b: EpisodeItem) => {
          const sA = a.season ?? 0;
          const sB = b.season ?? 0;
          if (sA !== sB && a.season !== null && b.season !== null) return sA - sB;
          const nA = a.rangeStart ?? a.number ?? 999999;
          const nB = b.rangeStart ?? b.number ?? 999999;
          if (nA !== nB) return nA - nB;
          return (a.rangeEnd ?? nA) - (b.rangeEnd ?? nB);
        })
    : [];

  // Fallback when MovieLinkBD omits mlbdInlinePlayerData: parse ep-card episode blocks or movie direct buttons
  if (episodes.length === 0) {
    const isArchiveButton = (labelStr: string, sigStr: string): boolean =>
      /\.(?:zip|rar|7z)\b|\b(?:zip\s*pack|complete\.?zip|full\s*zip)\b/i.test(`${labelStr} ${sigStr}`);

    const buildMlbdFallbackSource = (
      btn: { label: string; url: string; quality: string; size: string; sig: string },
      idPrefix: string,
      sIdx: number
    ): StreamSource => {
      const qNum = inferStreamQuality({ quality_label: btn.quality, name: btn.label });
      const cleanName = sanitizeBrandText(`${title} - ${btn.quality || `${qNum}p`}${btn.size ? ` (${btn.size})` : ''}`);
      const slug = cleanName.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'CinePulse-HD';
      const proxied = `/api/mb-stream.mp4?t=${encodeGatewayToken(btn.url)}&ref=${encodeURIComponent(itemPath)}&name=${encodeURIComponent(slug)}`;
      const isMkv = /\.mkv\b/i.test(btn.sig);
      return {
        id: `${idPrefix}-${qNum}-${sIdx}`,
        quality: qNum,
        qualityLabel: btn.quality || `${qNum}p`,
        audio: language || 'Multi Audio',
        audioLanguages: [language || 'Original'],
        provider: `CinePulse Cloud #${sIdx + 1}`,
        url: proxied,
        downloadUrl: `${proxied}&dl=1`,
        type: isMkv ? 'mkv' : 'mp4',
        name: cleanName,
      };
    };

    if (epSectionStart >= 0) {
      const epSectionEndIdx = html.indexOf('</section>', epSectionStart);
      const epSectionHtml =
        epSectionEndIdx > epSectionStart
          ? html.slice(epSectionStart, epSectionEndIdx)
          : html.slice(epSectionStart);
      const cardParts = epSectionHtml.split(/<div\s+[^>]*class=["'][^"']*\bep-card\b[^"']*["']/i).slice(1);
      const parsedEpCards: EpisodeItem[] = [];
      for (let idx = 0; idx < cardParts.length; idx++) {
        const block = cardParts[idx].slice(0, 12000);
        const tagEnd = block.indexOf('>');
        const cardAttrs = tagEnd >= 0 ? block.slice(0, tagEnd) : '';
        const cardBody = tagEnd >= 0 ? block.slice(tagEnd + 1) : block;

        const seasonAttr = (cardAttrs.match(/data-season-number=["'](\d+)["']/i) || [])[1];
        const epNumAttr = (cardAttrs.match(/data-episode-number=["'](\d+)["']/i) || [])[1];
        const rangeStartAttr = (cardAttrs.match(/data-range-start=["'](\d+)["']/i) || [])[1];
        const rangeEndAttr = (cardAttrs.match(/data-range-end=["'](\d+)["']/i) || [])[1];
        const epIdAttr = (cardAttrs.match(/data-player-episode-id=["']([^"']+)["']/i) || [])[1];
        const cardTitle = decodeHtmlEntities(
          (cardBody.match(/<h5[^>]*class=["'][^"']*mlbd-episode-title[^"']*["'][^>]*>([\s\S]*?)<\/h5>/i) || [])[1] ||
            (epNumAttr ? `Episode ${epNumAttr}` : `Episode ${idx + 1}`)
        );

        const epSources: StreamSource[] = [];
        let sIdx = 0;
        for (const m of cardBody.matchAll(dlRegex)) {
          const attrs = m[1] || '';
          const dlVal = (attrs.match(/\bdata-dl=["']([^"']+)["']/i) || [])[1] || '';
          const dsVal = (attrs.match(/\bdata-ds=["']([^"']+)["']/i) || [])[1] || '';
          const drVal = (attrs.match(/\bdata-dr=["'](\d+)["']/i) || [])[1] || '300';
          const sigVal = (attrs.match(/\bdata-mlbd-download-sig=["']([^"']+)["']/i) || [])[1] || '';
          if (!dlVal || !dsVal) continue;
          const decodedHref = decodeMlbdCipher(dlVal, dsVal, parseInt(drVal, 10) || 300);
          const btnLabel = decodeHtmlEntities(m[2]);
          if (!decodedHref || isArchiveButton(btnLabel, sigVal)) continue;
          const fullUrl = decodedHref.startsWith('http')
            ? decodedHref
            : `${origin}${decodedHref.startsWith('/') ? '' : '/'}${decodedHref}`;
          const bracketMatch = btnLabel.match(/\[(.*?)\]/);
          const parts = bracketMatch ? bracketMatch[1].split('•').map((s) => s.trim()) : [];
          epSources.push(
            buildMlbdFallbackSource(
              {
                label: btnLabel,
                url: fullUrl,
                quality: parts[0] || 'HD',
                size: parts[1] || '',
                sig: sigVal,
              },
              `mlbd-ep-${idx + 1}`,
              sIdx++
            )
          );
        }

        if (epSources.length > 0) {
          const epNum = epNumAttr ? parseInt(epNumAttr, 10) : idx + 1;
          parsedEpCards.push({
            id: epIdAttr || `ep-${idx + 1}`,
            label: cardTitle,
            number: epNum,
            rangeStart: rangeStartAttr ? parseInt(rangeStartAttr, 10) : epNum,
            rangeEnd: rangeEndAttr ? parseInt(rangeEndAttr, 10) : epNum,
            season: seasonAttr ? parseInt(seasonAttr, 10) : 1,
            kind: 'episode',
            sources: [...epSources].sort((a, b) => scoreSourceForSmoothPlay(b) - scoreSourceForSmoothPlay(a)),
          });
        }
      }
      if (parsedEpCards.length > 0) {
        episodes = parsedEpCards.sort((a, b) => {
          const sA = a.season ?? 0;
          const sB = b.season ?? 0;
          if (sA !== sB) return sA - sB;
          return (a.rangeStart ?? a.number ?? 999999) - (b.rangeStart ?? b.number ?? 999999);
        });
      }
    }

    if (episodes.length === 0 && topDownloadButtonsRaw.length > 0) {
      // Movie or combined-episode page: use non-zip download buttons as playable streams
      const isSeriesPath = itemPath.includes('/series/') || /\bS\d+\b/i.test(title);
      const playableButtons = topDownloadButtonsRaw.filter((b) => {
        if (isArchiveButton(b.label, b.sig)) return false;
        // On series pages without ep-cards, skip multi-GB full-season zip buttons labeled just "Download [360p • 1.2 GB]" only if we can't tell; allow combined / single video files
        return true;
      });
      if (playableButtons.length > 0) {
        const movieSources = playableButtons.map((b, sIdx) =>
          buildMlbdFallbackSource(b, 'mlbd-main', sIdx)
        );
        episodes = [
          {
            id: isSeriesPath ? 'ep-1' : 'movie-main',
            label: isSeriesPath ? 'Episode 1 / Full Stream' : 'Full Movie',
            number: isSeriesPath ? 1 : null,
            rangeStart: isSeriesPath ? 1 : null,
            rangeEnd: isSeriesPath ? 1 : null,
            season: isSeriesPath ? 1 : null,
            kind: isSeriesPath ? 'episode' : 'movie',
            sources: [...movieSources].sort((a, b) => scoreSourceForSmoothPlay(b) - scoreSourceForSmoothPlay(a)),
          },
        ];
      }
    }
  }

  let screenshots: string[] = Array.isArray(inlineData?.screenshots)
    ? inlineData.screenshots
        .map((s: any) => String(s?.url || '').trim())
        .filter((u: string) => Boolean(u) && !isPlaceholderPosterUrl(u))
    : [];
  if (screenshots.length === 0) {
    const ssTags = html.match(/<img\b[^>]*class=["'][^"']*screenshot-img[^"']*["'][^>]*>/gi) || [];
    screenshots = ssTags
      .map((tag) => extractRealImgSrc(tag))
      .filter((u) => Boolean(u) && !isPlaceholderPosterUrl(u));
  }

  return {
    title,
    url: itemPath,
    poster,
    qualityNote,
    typeBadge: inlineData?.content_type === 'series' || itemPath.includes('/series/') || episodes.length > 1 ? 'SERIES' : 'MOVIE',
    language,
    quality,
    genre,
    resolution,
    releaseDate,
    storyline,
    youtubeTrailerId,
    screenshots,
    episodes,
    downloadButtons,
    cast: cast.slice(0, 12),
    communityScore,
  };
}

function extractBaseSeriesTitle(rawTitle: string): string {
  return String(rawTitle || '')
    .replace(/\[.*?\]|\(.*?\)/g, ' ')
    .replace(/\b(?:S\d+|Season\s*\d+(?:-\d+)?|Ep(?:isode)?\s*\d+(?:-\d+)?|Complete(?:d)?|Added|Full\s*HD|ORG|Hindi|Bangla|Bengali|Dual|Multi|Audio|Watch|Online|Download|WEB-DL|HDTC|4K|The\s*Movie)\b/gi, ' ')
    .replace(/[:\-–—|]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeMlbdSlugSegment(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_+.-]/g, '')
    .slice(0, 80);
}

function mapCategoryToMovieLinkBdPath(rawPath: string, page = 1, search = ''): string {
  if (search) {
    return page > 1
      ? `/search?q=${encodeURIComponent(search)}&page=${page}`
      : `/search?q=${encodeURIComponent(search)}`;
  }

  const trimmed = (rawPath || '/').trim().replace(/\/page\/\d+\/?$/i, '').replace(/\/+$/, '') || '/';
  const p = trimmed.toLowerCase();
  let mlPath = '/';

  if (
    p === '/' ||
    p === '/home' ||
    p === '/hot-dhamaka' ||
    p === '/new-uploads' ||
    p === '/new-releases'
  ) {
    mlPath = '/';
  } else if (p === '/mostwatch/7d' || p === '/mostwatch' || p === '/trending') {
    mlPath = '/mostwatch/7d';
  } else if (p === '/adult18plus' || p === '/category/18plus' || p === '/18plus' || p.includes('adult18')) {
    mlPath = '/adult18plus';
  } else if (p === '/bollywood') {
    mlPath = '/bollywood';
  } else if (p === '/southindian' || p === '/south-indian' || p === '/south') {
    mlPath = '/southIndian';
  } else if (p === '/ongoing') {
    mlPath = '/ongoing';
  } else if (p === '/anime') {
    mlPath = '/anime';
  } else if (p === '/drama' || p === '/k-drama' || p === '/kdrama') {
    mlPath = '/drama';
  } else if (p === '/type/movies' || p === '/movies' || p === '/movie' || p === '/web/movie') {
    mlPath = '/type/movies';
  } else if (p === '/type/series' || p === '/series' || p === '/tv-series' || p === '/web/tv-series') {
    mlPath = '/type/series';
  } else if (p === '/wwe' || p === '/category/wwe') {
    mlPath = '/category/wwe';
  } else if (p.startsWith('/ott/')) {
    const slug = sanitizeMlbdSlugSegment(p.slice('/ott/'.length).split('/')[0]);
    mlPath = slug ? `/ott/${slug}` : '/ott';
  } else if (p === '/ott') {
    mlPath = '/ott';
  } else if (p.startsWith('/collection/')) {
    const slug = sanitizeMlbdSlugSegment(p.slice('/collection/'.length).split('/')[0]);
    mlPath = slug ? `/collection/${slug}` : '/collections';
  } else if (p === '/collections') {
    mlPath = '/collections';
  } else if (p.startsWith('/language/')) {
    const slug = sanitizeMlbdSlugSegment(p.slice('/language/'.length).split('/')[0]);
    mlPath = slug ? `/language/${slug}` : '/';
  } else if (p.startsWith('/genre/')) {
    const slug = sanitizeMlbdSlugSegment(p.slice('/genre/'.length).split('/')[0]);
    mlPath = slug ? `/genre/${slug}` : '/';
  } else if (p.startsWith('/category/')) {
    const slug = sanitizeMlbdSlugSegment(p.slice('/category/'.length).split('/')[0]);
    mlPath = slug ? `/category/${slug}` : '/';
  } else if (p.includes('bangla-dubbed') || p.includes('bangladubbed')) {
    mlPath = '/language/bangla-dubbed';
  } else if (p.includes('bangla') || p.includes('bengali') || p.includes('kolkata')) {
    mlPath = '/language/bangla';
  } else if (p.includes('hindi-dubbed') || p.includes('hindidubbed')) {
    mlPath = '/language/hindi-dubbed';
  } else if (p.includes('dual-audio') || p.includes('dualaudio')) {
    mlPath = '/language/dual-audio';
  } else if (p.includes('hindi')) {
    mlPath = '/language/hindi';
  } else if (p.includes('tamil')) {
    mlPath = '/language/tamil';
  } else if (p.includes('telugu')) {
    mlPath = '/language/telugu';
  } else if (p.includes('malayalam')) {
    mlPath = '/language/malayalam';
  } else if (p.includes('kannada')) {
    mlPath = '/language/kannada';
  } else if (p.includes('hollywood') || p.includes('english')) {
    mlPath = '/language/english';
  } else if (p.includes('korean')) {
    mlPath = '/language/korean';
  } else if (p.includes('japanese')) {
    mlPath = '/language/japanese';
  } else if (p.includes('chinese')) {
    mlPath = '/language/chinese';
  } else if (p.includes('indonesian')) {
    mlPath = '/language/indonesian';
  } else if (p.includes('turkish')) {
    mlPath = '/language/turkish';
  } else if (p.includes('animation') || p.includes('family')) {
    mlPath = '/genre/animation';
  } else {
    const slug = p.split('/').filter(Boolean).pop() || '';
    return slug ? `/search?q=${encodeURIComponent(slug.replace(/-/g, ' '))}` : '/';
  }

  if (page > 1 && !mlPath.includes('?')) {
    return `${mlPath === '/' ? '' : mlPath}/page/${page}`;
  }
  return mlPath;
}

async function fetchMovieLinkBdCatalog(
  rawPath: string,
  page = 1,
  search = ''
): Promise<{ items: MovieCardItem[]; maxPage: number }> {
  const mlPath = mapCategoryToMovieLinkBdPath(rawPath, page, search);
  try {
    const { html, finalOrigin } = await fetchFromMirrors(mlPath, 'node-mlbd');
    if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
      activeMovieLinkBdOrigin = finalOrigin;
      SERVER_NODES[1].origin = finalOrigin;
    }
    const parsed = parseMovieCards(html);
    if (parsed.items.length > 0) {
      return parsed;
    }
  } catch {
    try {
      await discoverActiveMovieLinkBdOrigin(true);
      mlbdCloudflareBlockedUntil = 0;
      const { html, finalOrigin } = await fetchFromMirrors(mlPath, 'node-mlbd');
      if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
        activeMovieLinkBdOrigin = finalOrigin;
        SERVER_NODES[1].origin = finalOrigin;
      }
      const parsed = parseMovieCards(html);
      if (parsed.items.length > 0) return parsed;
    } catch {
      // fallback to empty
    }
  }
  return { items: [], maxPage: 1 };
}

async function fetchMovieLinkBdFilter(params: {
  cats?: string[];
  genres?: string[];
  langs?: string[];
  years?: string[];
  page?: number;
}): Promise<{ items: MovieCardItem[]; maxPage: number; appliedPath: string }> {
  const qs = new URLSearchParams();
  const cleanTokens = (arr?: string[]) =>
    (arr || [])
      .map((v) => String(v || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''))
      .filter(Boolean)
      .slice(0, 6);

  for (const c of cleanTokens(params.cats)) qs.append('cat[]', c);
  for (const g of cleanTokens(params.genres)) {
    const mappedGenre = g === 'sci-fi' ? 'scifi' : g === 'sports' ? 'sport' : g === 'biographical' ? 'biography' : g === 'historical' ? 'history' : g;
    qs.append('genre[]', mappedGenre);
  }
  for (const l of cleanTokens(params.langs)) {
    const mappedLang = l === 'hindi-dubbed' || l === 'hindidubbed' ? 'hindidub' : l === 'dual-audio' ? 'dual' : l;
    qs.append('lang[]', mappedLang);
  }
  for (const y of cleanTokens(params.years)) {
    if (/^(19|20)\d{2}$/.test(y)) qs.append('yr[]', y);
  }
  const page = Math.max(1, params.page || 1);
  if (page > 1) qs.set('page', String(page));

  const appliedPath = qs.toString() ? `/filter?${qs.toString()}` : '/filter';
  try {
    const { html, finalOrigin } = await fetchFromMirrors(appliedPath, 'node-mlbd');
    if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
      activeMovieLinkBdOrigin = finalOrigin;
      SERVER_NODES[1].origin = finalOrigin;
    }
    const parsed = parseMovieCards(html);
    return { items: parsed.items, maxPage: parsed.maxPage || 1, appliedPath };
  } catch {
    void discoverActiveMovieLinkBdOrigin(true);
    return { items: [], maxPage: 1, appliedPath };
  }
}

function mergeCatalogItems(
  primaryItems: MovieCardItem[],
  secondaryItems: MovieCardItem[],
  preferSecondaryFirst = false
): MovieCardItem[] {
  const firstList = preferSecondaryFirst ? secondaryItems : primaryItems;
  const secondList = preferSecondaryFirst ? primaryItems : secondaryItems;
  const interleaved: MovieCardItem[] = [];
  const maxLen = Math.max(firstList.length, secondList.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < firstList.length) interleaved.push(firstList[i]);
    if (i < secondList.length) interleaved.push(secondList[i]);
  }
  return deduplicateMovieCards(interleaved);
}

// ============================================================================
// MovieBox HD (https://movie-box.co + movieboxhd.net + h5-api.aoneroom.com) Full Content Engine
// ============================================================================
let cachedMovieBoxToken = '';
let cachedMovieBoxTokenExpiresAt = 0;
let cachedMovieBoxHomeSections: Array<{ title: string; type: string; subjects: any[] }> = [];
let cachedMovieBoxHomeExpiresAt = 0;
let cachedMovieBoxHomePayload: MovieBoxHomePayload | null = null;
let cachedMovieBoxHomePayloadExpiresAt = 0;
let inFlightMovieBoxHomePromise: Promise<MovieBoxHomePayload> | null = null;

function extractMovieBoxNuxtOperatingList(html: string): any[] {
  try {
    const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
    if (!m?.[1]) return [];
    const arr = JSON.parse(m[1]);
    if (!Array.isArray(arr)) return [];

    const resolve = (idx: any, depth = 0): any => {
      if (depth > 8 || typeof idx !== 'number' || idx < 0 || idx >= arr.length) return idx;
      const val = arr[idx];
      if (Array.isArray(val)) {
        if (val[0] === 'ShallowReactive' || val[0] === 'Reactive' || val[0] === 'Ref') {
          return resolve(val[1], depth + 1);
        }
        return val.map((v) => resolve(v, depth + 1));
      }
      if (val && typeof val === 'object') {
        const out: Record<string, any> = {};
        for (const [k, v] of Object.entries(val)) {
          out[k] = resolve(v, depth + 1);
        }
        return out;
      }
      return val;
    };

    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v && typeof v === 'object' && !Array.isArray(v) && 'operatingList' in v) {
        const resolved = resolve(i);
        if (Array.isArray(resolved?.operatingList) && resolved.operatingList.length > 0) {
          return resolved.operatingList;
        }
      }
    }
  } catch {
    // ignore Nuxt parse error
  }
  return [];
}

function extractMovieBoxNuxtDetail(html: string): any | null {
  try {
    const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
    if (!m?.[1]) return null;
    const arr = JSON.parse(m[1]);
    if (!Array.isArray(arr)) return null;

    const resolve = (idx: any, depth = 0): any => {
      if (depth > 8 || typeof idx !== 'number' || idx < 0 || idx >= arr.length) return idx;
      const val = arr[idx];
      if (Array.isArray(val)) {
        if (val[0] === 'ShallowReactive' || val[0] === 'Reactive' || val[0] === 'Ref') {
          return resolve(val[1], depth + 1);
        }
        return val.map((v) => resolve(v, depth + 1));
      }
      if (val && typeof val === 'object') {
        const out: Record<string, any> = {};
        for (const [k, v] of Object.entries(val)) {
          out[k] = resolve(v, depth + 1);
        }
        return out;
      }
      return val;
    };

    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v && typeof v === 'object' && !Array.isArray(v) && 'subject' in v && 'resource' in v) {
        const resolved = resolve(i);
        if (resolved?.subject?.subjectId) {
          return { code: 0, message: 'ok', data: resolved };
        }
      }
    }
  } catch {
    // ignore Nuxt detail parse error
  }
  return null;
}

function mapMovieBoxShelfTitleToMeta(rawTitle: string): { bnTitle: string; categoryPath: string; badge?: string } {
  const t = rawTitle.toLowerCase();
  if (t.includes('trending drama')) {
    return { bnTitle: 'ট্রেন্ডিং ড্রামা সিরিজ', categoryPath: '/category/trending-drama', badge: 'HOT DRAMA' };
  }
  if (t.includes('trending movie')) {
    return { bnTitle: 'ট্রেন্ডিং মুভি (CinePulse Top)', categoryPath: '/type/movies', badge: 'TRENDING' };
  }
  if (t.includes('indian cinema') || t.includes('trending india')) {
    return { bnTitle: 'ইন্ডিয়ান সিনেমা ট্রেন্ডিং', categoryPath: '/category/indian-cinema', badge: 'INDIA TOP' };
  }
  if (t.includes('bengali')) {
    return { bnTitle: 'ট্রেন্ডিং বাংলা মুভি ও নাটক', categoryPath: '/language/bangla', badge: 'BANGLA HIT' };
  }
  if (t.includes('bollywood')) {
    return { bnTitle: 'বলিউড হিন্দি মুভি', categoryPath: '/bollywood', badge: 'BOLLYWOOD' };
  }
  if (t.includes('south indian')) {
    return { bnTitle: 'সাউথ ইন্ডিয়ান ব্লকবাস্টার', categoryPath: '/southIndian', badge: 'SOUTH DUB' };
  }
  if (t.includes('hollywood') || t.includes('trending western')) {
    return { bnTitle: 'হলিউড ব্লকবাস্টার মুভি', categoryPath: '/language/english', badge: 'HOLLYWOOD' };
  }
  if (t.includes('short tv') || t.includes('shorttv')) {
    return { bnTitle: 'হট শর্ট টিভি ও মিনি ড্রামা', categoryPath: '/category/short-tv', badge: 'SHORT TV' };
  }
  if (t.includes('c-drama')) {
    return { bnTitle: 'চায়নিজ ড্রামা ও সিরিজ', categoryPath: '/language/chinese', badge: 'C-DRAMA' };
  }
  if (t.includes('asian drama') || t.includes('k-drama') || t.includes('thai-drama') || t.includes('filipino drama')) {
    return { bnTitle: 'কোরিয়ান ও এশিয়ান ড্রামা', categoryPath: '/drama', badge: 'ASIAN DRAMA' };
  }
  if (t.includes('western tv')) {
    return { bnTitle: 'ওয়েস্টার্ন ও হলিউড টিভি শো', categoryPath: '/category/western-tv', badge: 'WESTERN TV' };
  }
  if (t.includes('anime in hindi')) {
    return { bnTitle: 'হিন্দি ডাবিং অ্যানিমে', categoryPath: '/category/anime-hindi', badge: 'HINDI ANIME' };
  }
  if (t.includes('animated film')) {
    return { bnTitle: 'অ্যানিমেশন মুভি', categoryPath: '/genre/animation', badge: 'ANIMATION' };
  }
  if (t.includes('popular anime') || t.includes('anime')) {
    return { bnTitle: 'জনপ্রিয় অ্যানিমে সিরিজ', categoryPath: '/anime', badge: 'ANIME' };
  }
  if (t.includes('horror') || t.includes('frights')) {
    return { bnTitle: 'হরর ও ভৌতিক মুভি', categoryPath: '/genre/horror', badge: 'HORROR' };
  }
  if (t.includes('monster') || t.includes('titan')) {
    return { bnTitle: 'সায়েন্স ফিকশন ও ফ্যান্টাসি', categoryPath: '/genre/sci-fi', badge: 'SCI-FI' };
  }
  if (t.includes('recently added') || t.includes('movie new release')) {
    return { bnTitle: 'সদ্য মুক্তিপ্রাপ্ত নতুন মুভি', categoryPath: '/type/movies', badge: 'NEW MOVIE' };
  }
  if (t.includes('tv series new release')) {
    return { bnTitle: 'নতুন টিভি ও ওয়েব সিরিজ', categoryPath: '/type/series', badge: 'NEW SERIES' };
  }
  if (t.includes('punjabi')) {
    return { bnTitle: 'সেরা পাঞ্জাবি মুভি', categoryPath: '/language/punjabi', badge: 'PUNJABI' };
  }
  if (t.includes('indian drama')) {
    return { bnTitle: 'ইন্ডিয়ান ড্রামা ও সিরিয়াল', categoryPath: '/category/indian-drama', badge: 'INDIAN DRAMA' };
  }
  if (t.includes('arabic')) {
    return { bnTitle: 'আরবি ড্রামা ও সিরিজ', categoryPath: '/category/arabic-drama', badge: 'ARABIC' };
  }
  if (t.includes('ramadan')) {
    return { bnTitle: 'রমজান স্পেশাল ড্রামা', categoryPath: '/category/arabic-drama', badge: 'SPECIAL' };
  }
  return { bnTitle: rawTitle, categoryPath: '/type/movies' };
}

let inFlightTokenPromise: Promise<string> | null = null;

// Official Bangladesh (Dhaka) Geo-IP headers so MovieBox returns authentic BD Banner, Cinema, Top Series, Bollywood, South Indian & Bengali shelves!
const MOVIEBOX_BD_GEO_HEADERS: Record<string, string> = {
  'X-Forwarded-For': '103.106.238.10',
  'X-Real-IP': '103.106.238.10',
  'X-Client-Info': JSON.stringify({ timezone: 'Asia/Dhaka', country: 'BD' }),
  'Accept-Language': 'en-US,en;q=0.9,bn-BD;q=0.8,hi;q=0.7',
};

function generateMovieBoxClientToken(): string {
  const ts = Math.floor(Date.now() / 1000);
  const rev = String(ts).split('').reverse().join('');
  const hash = crypto.createHash('md5').update(rev).digest('hex');
  return `${ts},${hash}`;
}

async function getMovieBoxBearerToken(needHomeSections = false): Promise<string> {
  if (
    cachedMovieBoxToken &&
    cachedMovieBoxTokenExpiresAt > Date.now() &&
    (!needHomeSections || (cachedMovieBoxHomeSections.length > 0 && cachedMovieBoxHomeExpiresAt > Date.now()))
  ) {
    return cachedMovieBoxToken;
  }

  if (inFlightTokenPromise) {
    return inFlightTokenPromise;
  }

  inFlightTokenPromise = (async () => {
    try {
      // 1. Obtain official MovieBox JWT token from x-user header via get-latest-app-pkgs with X-Client-Token
      if (!cachedMovieBoxToken || cachedMovieBoxTokenExpiresAt <= Date.now()) {
        const pkgEndpoints = [
          `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox`,
          `${MOVIEBOX_ORIGIN}/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=moviebox`,
        ];
        for (const pkgUrl of pkgEndpoints) {
          try {
            const pkgRes = await fetch(pkgUrl, {
              headers: {
                Accept: 'application/json',
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
                Referer: 'https://movie-box.co/?utm_source=mb_app_inner_btmtip',
                ...MOVIEBOX_BD_GEO_HEADERS,
                'X-Client-Token': generateMovieBoxClientToken(),
                'X-Vip-Restrict': '0',
                'X-No-High-Risk-Restrict': '1',
                'X-Request-Lang': 'en',
              },
              signal: AbortSignal.timeout(2500),
            });
            const xUser = pkgRes.headers.get('x-user') || pkgRes.headers.get('x-user-info');
            if (xUser) {
              const parsed = JSON.parse(xUser);
              if (parsed?.token) {
                cachedMovieBoxToken = String(parsed.token);
                cachedMovieBoxTokenExpiresAt = Date.now() + 2 * 3600_000;
                break;
              }
            }
          } catch {
            // try next endpoint
          }
        }
      }

      // 2. Fetch official Bangladesh BFF home operatingList when needHomeSections is requested
      const shouldFetchSsr =
        needHomeSections && (cachedMovieBoxHomeSections.length === 0 || cachedMovieBoxHomeExpiresAt <= Date.now());
      const ssrPromise = Promise.resolve([] as any[]);

      let bffOps: any[] = [];
      if (shouldFetchSsr) {
        const homeEndpoints = [
          `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`,
          `${MOVIEBOX_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`,
        ];
        for (const endpoint of homeEndpoints) {
          try {
            const headers: Record<string, string> = {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
              Accept: 'application/json',
              Referer: 'https://movie-box.co/?utm_source=mb_app_inner_btmtip',
              ...MOVIEBOX_BD_GEO_HEADERS,
              'X-Vip-Restrict': '0',
              'X-No-High-Risk-Restrict': '1',
              'X-Request-Lang': 'en',
            };
            if (cachedMovieBoxToken) {
              headers.Authorization = `Bearer ${cachedMovieBoxToken}`;
            } else {
              headers['X-Client-Token'] = generateMovieBoxClientToken();
            }
            const res = await fetch(endpoint, {
              headers,
              signal: AbortSignal.timeout(3000),
            });
            const xUser = res.headers.get('x-user') || res.headers.get('x-user-info');
            if (xUser) {
              try {
                const parsed = JSON.parse(xUser);
                if (parsed?.token) {
                  cachedMovieBoxToken = String(parsed.token);
                  cachedMovieBoxTokenExpiresAt = Date.now() + 2 * 3600_000;
                }
              } catch {
                // ignore
              }
            }
            if (res.ok) {
              const json = (await res.json().catch(() => null)) as any;
              const ops = Array.isArray(json?.data?.operatingList) ? json.data.operatingList : [];
              if (ops.length > 0) {
                bffOps = ops;
                break;
              }
            }
          } catch {
            // try next MovieBox gateway
          }
        }
      }

      if (!cachedMovieBoxTokenExpiresAt || cachedMovieBoxTokenExpiresAt <= Date.now()) {
        cachedMovieBoxTokenExpiresAt = Date.now() + 15 * 60_000;
      }

      const ssrOps = await ssrPromise;
      const combinedOps = [...ssrOps, ...bffOps];
      if (combinedOps.length > 0) {
        const seenTitles = new Set<string>();
        const sections: Array<{ title: string; type: string; subjects: any[] }> = [];
        for (const op of combinedOps) {
          const title = String(op?.title || '').trim();
          const type = String(op?.type || '').trim();
          const subjects = Array.isArray(op?.subjects)
            ? op.subjects
            : Array.isArray(op?.banner?.items)
              ? op.banner.items
              : [];
          if (!subjects.length) continue;
          const key = `${type}::${title.toLowerCase()}`;
          if (seenTitles.has(key)) continue;
          seenTitles.add(key);
          sections.push({ title, type, subjects });
        }
        if (sections.length > 0) {
          cachedMovieBoxHomeSections = sections;
          cachedMovieBoxHomeExpiresAt = Date.now() + 300_000;
        }
      }

      return cachedMovieBoxToken;
    } finally {
      inFlightTokenPromise = null;
    }
  })();

  return inFlightTokenPromise;
}

async function fetchMovieBoxHomePayload(): Promise<MovieBoxHomePayload> {
  if (cachedMovieBoxHomePayload && cachedMovieBoxHomePayloadExpiresAt > Date.now()) {
    return cachedMovieBoxHomePayload;
  }
  // Stale-While-Revalidate: return warm cached shelves in 0ms while refreshing silently in background!
  if (cachedMovieBoxHomePayload) {
    if (!inFlightMovieBoxHomePromise) {
      void (async () => {
        try {
          cachedMovieBoxHomePayloadExpiresAt = Date.now() + 30_000;
          await fetchMovieBoxHomePayloadFresh();
        } catch {
          // ignore
        }
      })();
    }
    return cachedMovieBoxHomePayload;
  }
  if (inFlightMovieBoxHomePromise) {
    return inFlightMovieBoxHomePromise;
  }
  return fetchMovieBoxHomePayloadFresh();
}

async function fetchMovieBoxHomePayloadFresh(): Promise<MovieBoxHomePayload> {
  if (inFlightMovieBoxHomePromise) {
    return inFlightMovieBoxHomePromise;
  }

  const task = (async (): Promise<MovieBoxHomePayload> => {
    try {
      const [mbApiHomeJson, ssrHtmlFallback] = await Promise.all([
        fetch(`${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`, {
          headers: {
            Accept: 'application/json',
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Referer: 'https://movie-box.co/',
            ...MOVIEBOX_BD_GEO_HEADERS,
            'X-Request-Lang': 'en',
          },
          signal: AbortSignal.timeout(4000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        getMovieBoxBearerToken().catch(() => ''),
      ]);

      let ssrOps: any[] = Array.isArray((mbApiHomeJson as any)?.data?.operatingList)
        ? (mbApiHomeJson as any).data.operatingList
        : [];

      // Only fall back to moviebox.ph if primary BD h5-api operatingList failed
      if (ssrOps.length === 0) {
        const altHomeJson = await fetch(`${MOVIEBOX_ORIGIN}/wefeed-h5api-bff/home?host=movie-box.co`, {
          headers: {
            Accept: 'application/json',
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Referer: 'https://movie-box.co/',
            ...MOVIEBOX_BD_GEO_HEADERS,
            'X-Request-Lang': 'en',
          },
          signal: AbortSignal.timeout(4000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        ssrOps = Array.isArray((altHomeJson as any)?.data?.operatingList)
          ? (altHomeJson as any).data.operatingList
          : [];
      }
      void ssrHtmlFallback;
      const banners: MovieCardItem[] = [];
      const seenBannerIds = new Set<string>();
      const comingSoon: MovieBoxComingSoonItem[] = [];
      const seenComingIds = new Set<string>();
      const shelves: MovieBoxHomeShelf[] = [];
      const seenShelfIds = new Set<string>();

      const defaultQuickCategories: MovieBoxQuickCategory[] = [
        {
          id: 'qc-bengali',
          title: 'Bengali Movies',
          bnTitle: 'বাংলা মুভি ও নাটক',
          image: 'https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_4g8viv1792499980.jpg',
          path: '/language/bangla',
        },
        {
          id: 'qc-bollywood',
          title: 'Bollywood',
          bnTitle: 'বলিউড হিন্দি',
          image: 'https://pbcdnw.aoneroom.com/image/2025/01/13/95be398605ce21b60efbe7e7a5bf9fc2.png',
          path: '/bollywood',
        },
        {
          id: 'qc-south',
          title: 'South Indian',
          bnTitle: 'সাউথ ইন্ডিয়ান',
          image: 'https://pub-69b6234af505413bbeac2bbc8039195c.r2.dev/poster_06g5z71792073020.jpg',
          path: '/southIndian',
        },
        {
          id: 'qc-hollywood',
          title: 'Hollywood',
          bnTitle: 'হলিউড মুভি',
          image: 'https://pbcdnw.aoneroom.com/image/2025/01/13/683063a45b61be3be1f9d7ef9b2d3072.png',
          path: '/language/english',
        },
        {
          id: 'qc-kdrama',
          title: 'K-Drama',
          bnTitle: 'কোরিয়ান ড্রামা',
          image: 'https://pbcdnw.aoneroom.com/image/2025/01/13/1e5ef9bffd0b731d7eb4ef2c96ef7c77.png',
          path: '/drama',
        },
        {
          id: 'qc-anime',
          title: 'Anime in Hindi',
          bnTitle: 'হিন্দি ও জাপানিজ অ্যানিমে',
          image: 'https://image.tmdb.org/t/p/original/n8rforZjHAB9uxqbwy7g6EdertA.jpg',
          path: '/category/anime-hindi',
        },
        {
          id: 'qc-western',
          title: 'Western TV',
          bnTitle: 'ওয়েস্টার্ন টিভি',
          image: 'https://pbcdnw.aoneroom.com/image/2025/01/13/3f4884c8e0f1fd7c92a4bf2c4a6b5e81.png',
          path: '/category/western-tv',
        },
      ];

      const liveSports: MovieBoxLiveSportItem[] = [];
      const isAfricanOrPromoSubject = (rawSubj: any, cardTitle: string): boolean => {
        const country = String(rawSubj?.countryName || '').trim();
        const genre = String(rawSubj?.genre || '').trim();
        if (/\b(?:nigeria|ghana|kenya|tanzania|uganda|zimbabwe|cameroon|senegal|ethiopia|south\s*africa)\b/i.test(country)) {
          return true;
        }
        if (/\bnollywood\b/i.test(genre)) return true;
        if (
          /\b(?:get\s+free\s+premium|invite\s+friends|join\s+moviebox|download\s+app|vip\s+pass|tyler\s*perry|kwa\s*baba|jenifa|nollywood|the\s+gospel\s+of\s+christmas)\b|\[tagalog\]/i.test(
            cardTitle
          )
        ) {
          return true;
        }
        return false;
      };

      const normalizeShelfKey = (rawTitle: string): string =>
        rawTitle
          .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
          .toLowerCase()
          .replace(/\bthe\b/g, '')
          .replace(/\s+/g, ' ')
          .trim();

      for (const op of ssrOps) {
        const opType = String(op?.type || '').trim();
        const opTitle = String(op?.title || '').trim();

        if (opType === 'BANNER' && Array.isArray(op?.banner?.items)) {
          for (let idx = 0; idx < op.banner.items.length; idx++) {
            const raw = op.banner.items[idx];
            const hasRealSubj = Boolean(raw?.subject && typeof raw.subject === 'object');
            const rawSubj = hasRealSubj ? raw.subject : raw;
            const sid = String(rawSubj?.subjectId || raw?.subjectId || '').trim();
            if (!sid || sid === '0' || Number(raw?.subjectType) === 0 || seenBannerIds.has(sid)) continue;
            const bTitle = String(rawSubj?.title || raw?.title || '').trim();
            if (isAfricanOrPromoSubject(rawSubj, bTitle)) continue;
            seenBannerIds.add(sid);
            const card = mapMovieBoxItemToCard(
              {
                ...rawSubj,
                subjectId: sid,
                title: rawSubj?.title || raw?.title,
                detailPath: rawSubj?.detailPath || raw?.detailPath,
                cover: raw?.image || rawSubj?.cover,
              },
              idx
            );
            if (card) banners.push(card);
          }
        } else if (opType === 'APPOINTMENT_LIST' && Array.isArray(op?.subjects)) {
          for (const raw of op.subjects) {
            const sid = String(raw?.subjectId || '').trim();
            const title = String(raw?.title || '').trim();
            const poster = String(raw?.cover?.url || '').trim();
            if (!sid || !title || !poster || seenComingIds.has(sid)) continue;
            if (isAfricanOrPromoSubject(raw, title)) continue;
            seenComingIds.add(sid);
            const detailSlug = String(raw?.detailPath || title)
              .toLowerCase()
              .replace(/[^a-z0-9-]+/g, '-')
              .replace(/^-+|-+$/g, '');
            const releaseDate = String(raw?.releaseDate || raw?.appointmentDate || '').trim();
            let releaseBadge = releaseDate;
            if (/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) {
              const dt = new Date(`${releaseDate}T00:00:00Z`);
              if (!isNaN(dt.getTime())) {
                releaseBadge = dt.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  timeZone: 'UTC',
                });
              }
            }
            comingSoon.push({
              id: `mb_coming_${sid}`,
              title,
              releaseDate,
              releaseBadge: releaseBadge || 'Coming Soon',
              bookedCount: Number(raw?.appointmentCnt) || 120,
              poster,
              path: `/mb/${sid}/${detailSlug || 'movie'}`,
              genre: String(raw?.genre || 'Action, Drama'),
              country: String(raw?.countryName || ''),
            });
          }
        } else if (opType === 'SUBJECTS_MOVIE' && Array.isArray(op?.subjects) && opTitle) {
          const shelfKey = normalizeShelfKey(opTitle);
          if (
            !shelfKey ||
            seenShelfIds.has(shelfKey) ||
            /nollywood|ghallywood|black\s*shows|bet\+|banner_africa|\bafrica(?:n)?\b|swahili|yoruba|hausa|filipino|tagalog|patok\s*na|bl\s*story|bl\s*series|girls'?[\s]*love|sport|football|cricket|mango|manga/i.test(
              opTitle.toLowerCase()
            )
          ) {
            continue;
          }
          const cards: MovieCardItem[] = [];
          const seenCardIds = new Set<string>();
          for (let idx = 0; idx < op.subjects.length; idx++) {
            const raw = op.subjects[idx];
            if (isAfricanOrPromoSubject(raw, String(raw?.title || ''))) continue;
            const card = mapMovieBoxItemToCard(raw, idx);
            if (card && !seenCardIds.has(card.id)) {
              seenCardIds.add(card.id);
              cards.push(card);
            }
          }
          if (cards.length > 0) {
            seenShelfIds.add(shelfKey);
            const meta = mapMovieBoxShelfTitleToMeta(opTitle);
            shelves.push({
              id: `mb-shelf-${shelfKey.replace(/[^a-z0-9]+/g, '-')}`,
              title: opTitle,
              bnTitle: meta.bnTitle,
              categoryPath: meta.categoryPath,
              badge: meta.badge,
              items: cards.slice(0, 18),
            });
          }
        }
      }

      // If SSR shelves missed any sections, supplement from cachedMovieBoxHomeSections
      if (shelves.length === 0 && cachedMovieBoxHomeSections.length > 0) {
        for (const sec of cachedMovieBoxHomeSections) {
          if (sec.type !== 'SUBJECTS_MOVIE' || !sec.title) continue;
          const shelfKey = normalizeShelfKey(sec.title);
          if (
            !shelfKey ||
            seenShelfIds.has(shelfKey) ||
            /nollywood|ghallywood|black\s*shows|bet\+|banner_africa|\bafrica(?:n)?\b|swahili|yoruba|hausa|bl\s*story|sport|football|cricket|mango|manga/i.test(
              shelfKey
            )
          ) {
            continue;
          }
          const cards: MovieCardItem[] = [];
          for (let idx = 0; idx < sec.subjects.length; idx++) {
            const raw = sec.subjects[idx];
            if (isAfricanOrPromoSubject(raw, String(raw?.title || ''))) continue;
            const card = mapMovieBoxItemToCard(raw, idx);
            if (card) cards.push(card);
          }
          if (cards.length > 0) {
            seenShelfIds.add(shelfKey);
            const meta = mapMovieBoxShelfTitleToMeta(sec.title);
            shelves.push({
              id: `mb-shelf-${shelfKey.replace(/[^a-z0-9]+/g, '-')}`,
              title: sec.title,
              bnTitle: meta.bnTitle,
              categoryPath: meta.categoryPath,
              badge: meta.badge,
              items: cards.slice(0, 18),
            });
          }
        }
      }

      // Only supplement missing regional shelves (BD /home already includes Bollywood, South Indian & Top Anime Series!)
      const hasShelfMatching = (pattern: RegExp) => shelves.some((s) => pattern.test(s.title.toLowerCase()));
      const regionalCuratedSpecs = [
        {
          key: 'trending bengali movies',
          existsRx: /bengali|bangla/i,
          title: 'New Bengali Movies & Natok',
          bnTitle: 'নতুন বাংলা মুভি ও নাটক',
          categoryPath: '/language/bangla',
          badge: 'BANGLA HIT',
          path: '/language/bangla',
        },
        {
          key: 'bollywood movie',
          existsRx: /bollywood/i,
          title: 'Bollywood',
          bnTitle: 'বলিউড ও ইন্ডিয়ান সিনেমা',
          categoryPath: '/bollywood',
          badge: 'BOLLYWOOD',
          path: '/bollywood',
        },
        {
          key: 'south indian movie',
          existsRx: /south\s*indian/i,
          title: 'South Indian',
          bnTitle: 'সাউথ ইন্ডিয়ান ও হিন্দি ডাবিং',
          categoryPath: '/southIndian',
          badge: 'SOUTH DUB',
          path: '/southIndian',
        },
      ];

      const missingRegional = regionalCuratedSpecs.filter((sp) => !hasShelfMatching(sp.existsRx));
      const [regSettled, mlbdBanglaRes, mlbdLatestRes] = await Promise.all([
        missingRegional.length > 0
          ? Promise.allSettled(missingRegional.map((sp) => fetchMovieBoxCatalog(sp.path, 1, '')))
          : Promise.resolve([]),
        Promise.race([
          fetchMovieLinkBdCatalog('/language/bangla', 1, ''),
          new Promise<{ items: MovieCardItem[]; maxPage: number }>((resolve) =>
            setTimeout(() => resolve({ items: [], maxPage: 1 }), 2800)
          ),
        ]).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 })),
        Promise.race([
          fetchMovieLinkBdCatalog('/', 1, ''),
          new Promise<{ items: MovieCardItem[]; maxPage: number }>((resolve) =>
            setTimeout(() => resolve({ items: [], maxPage: 1 }), 2800)
          ),
        ]).catch(() => ({ items: [] as MovieCardItem[], maxPage: 1 })),
      ]);

      for (let i = 0; i < missingRegional.length; i++) {
        const sp = missingRegional[i];
        const r = regSettled[i];
        const mbList = r && r.status === 'fulfilled' ? r.value.items : [];
        const combinedItems =
          sp.key === 'trending bengali movies' && mlbdBanglaRes.items.length > 0
            ? mergeCatalogItems(mbList, mlbdBanglaRes.items, true).slice(0, 18)
            : mbList.slice(0, 18);
        if (combinedItems.length > 0) {
          seenShelfIds.add(sp.key);
          shelves.push({
            id: `mb-shelf-${sp.key.replace(/[^a-z0-9]+/g, '-')}`,
            title: sp.title,
            bnTitle: sp.bnTitle,
            categoryPath: sp.categoryPath,
            badge: sp.badge,
            items: combinedItems,
          });
        }
      }

      if (mlbdLatestRes.items.length > 0 && !seenShelfIds.has('bangla & south asia latest')) {
        seenShelfIds.add('bangla & south asia latest');
        shelves.push({
          id: 'mlbd-shelf-latest-uploads',
          title: 'Latest Bangla & Hindi Uploads',
          bnTitle: 'নতুন বাংলা, চর্কি ও হিন্দি রিলিজ',
          categoryPath: '/new-uploads',
          badge: 'NEW UPLOAD',
          items: mlbdLatestRes.items.slice(0, 18),
        });
      }

      // Preserve Official MovieBox Bangladesh APK Homepage Order!
      const priorityOrder = [
        'trending now',
        'cinema',
        'top series',
        'new bengali',
        'bollywood',
        'south indian',
        'latest bangla',
        'hollywood',
        'top anime',
        'indian drama',
        'k-drama',
        'c-drama',
        'hot short tv',
        'western tv',
      ];
      shelves.sort((a, b) => {
        const ia = priorityOrder.findIndex((k) => a.title.toLowerCase().includes(k));
        const ib = priorityOrder.findIndex((k) => b.title.toLowerCase().includes(k));
        const sa = ia === -1 ? 999 : ia;
        const sb = ib === -1 ? 999 : ib;
        return sa - sb;
      });

      const payload: MovieBoxHomePayload = {
        ok: true,
        banners: banners.slice(0, 12),
        liveSports,
        quickCategories: defaultQuickCategories,
        comingSoon: comingSoon.slice(0, 18),
        sections: shelves,
      };
      if (shelves.length > 0) {
        cachedMovieBoxHomePayload = payload;
        cachedMovieBoxHomePayloadExpiresAt = Date.now() + 600_000;
      }
      return payload;
    } finally {
      inFlightMovieBoxHomePromise = null;
    }
  })();

  inFlightMovieBoxHomePromise = task;
  return task;
}

function getMovieBoxHomeOperatingSubjects(rawPath: string): any[] {
  if (!cachedMovieBoxHomeSections.length) return [];
  const p = (rawPath || '/').toLowerCase().replace(/\/page\/\d+\/?$/, '').replace(/\/+$/, '') || '/';
  const matched: any[] = [];

  for (const sec of cachedMovieBoxHomeSections) {
    const t = sec.title.toLowerCase();
    if (/nollywood|black\s*shows|bet\+|banner_africa|bl\s*story|bl\s*series|girls\s*love|sport|football|cricket|mango|manga/i.test(t)) {
      continue;
    }
    const isMatch =
      p === '/' ||
      p === '/hot-dhamaka' ||
      (p === '/category/trending-drama' && t.includes('trending drama')) ||
      (p === '/category/indian-cinema' && (t.includes('indian cinema') || t.includes('trending india'))) ||
      (p === '/category/short-tv' && (t.includes('short tv') || t.includes('shorttv'))) ||
      (p === '/category/western-tv' && t.includes('western tv')) ||
      (p === '/category/anime-hindi' && t.includes('anime in hindi')) ||
      (p === '/category/indian-drama' && t.includes('indian drama')) ||
      (p === '/category/arabic-drama' && (t.includes('arabic') || t.includes('ramadan'))) ||
      ((p === '/language/bangla' || p.includes('bengali')) && t.includes('bengali')) ||
      (p === '/bollywood' && t.includes('bollywood')) ||
      (p === '/southindian' && t.includes('south indian')) ||
      (p === '/language/punjabi' && t.includes('punjabi')) ||
      (p === '/language/english' && (t.includes('hollywood') || t.includes('trending western'))) ||
      (p === '/anime' && (t.includes('animeverse') || t.includes('popular anime'))) ||
      (p === '/genre/animation' && t.includes('animated film')) ||
      ((p === '/drama' || p === '/language/korean') && (t.includes('k-drama') || t.includes('asian drama'))) ||
      (p === '/language/chinese' && t.includes('c-drama')) ||
      (p === '/genre/horror' && (t.includes('horror') || t.includes('frights')));

    if (isMatch) {
      matched.push(...sec.subjects);
    }
  }
  return matched;
}

function mapCategoryToMovieBoxFilter(rawPath: string, page = 1): Record<string, any> {
  const p = (rawPath || '/').toLowerCase().replace(/\/page\/\d+\/?$/, '').replace(/\/+$/, '') || '/';
  const payload: Record<string, any> = {
    page,
    perPage: 28,
    channelId: 1, // Default: Movies
    sort: 'Hottest',
  };

  if (p === '/' || p === '/hot-dhamaka' || p === '/mostwatch/7d') {
    payload.channelId = 1;
    payload.sort = 'Hottest';
  } else if (p === '/type/movies' || p === '/movies' || p === '/web/movie') {
    payload.channelId = 1;
    payload.sort = 'Latest';
  } else if (p === '/type/series' || p === '/ongoing' || p === '/web/tv-series') {
    payload.channelId = 2;
    payload.sort = p === '/ongoing' ? 'Latest' : 'Hottest';
  } else if (p === '/web/midnight' || p === '/midnight' || p === '/short-tv' || p === '/category/short-tv') {
    payload.channelId = 7; // Dedicated Midnight / ShortTV vertical drama channel in MovieBox
    payload.sort = 'Hottest';
  } else if (p === '/web/animated-series' || p === '/animated-series') {
    payload.channelId = 1006; // Dedicated Animated Series / Animation channel in MovieBox
    payload.sort = 'Hottest';
  } else if (p === '/new-uploads' || p === '/new-releases' || p === '/upcoming') {
    payload.channelId = 1;
    payload.sort = 'Latest';
  } else if (p === '/collection/bangla-web-series') {
    payload.channelId = 2;
    payload.country = 'Bangladesh';
    payload.sort = 'Hottest';
  } else if (p === '/collection/top-rated-hindi-dubbed-action') {
    payload.channelId = 1;
    payload.classify = 'Hindi dub';
    payload.genre = 'Action';
    payload.sort = 'Hottest';
  } else if (p === '/collection/korean-drama-must-watch') {
    payload.channelId = 2;
    payload.country = 'Korea';
    payload.sort = 'Hottest';
  } else if (p === '/category/trending-drama') {
    payload.channelId = 2;
    payload.sort = 'Hottest';
  } else if (p === '/category/indian-cinema') {
    payload.channelId = 1;
    payload.country = 'India';
    payload.sort = 'Hottest';
  } else if (p === '/category/western-tv') {
    payload.channelId = 2;
    payload.country = 'United States';
    payload.sort = 'Hottest';
  } else if (p === '/category/anime-hindi') {
    payload.channelId = 2;
    payload.genre = 'Anime';
    payload.classify = 'Hindi dub';
    payload.sort = 'Hottest';
  } else if (p === '/category/indian-drama') {
    payload.channelId = 2;
    payload.country = 'India';
    payload.sort = 'Hottest';
  } else if (p === '/category/arabic-drama') {
    payload.channelId = 2;
    payload.country = 'Egypt';
    payload.sort = 'Hottest';
  } else if (p === '/anime') {
    payload.channelId = 2;
    payload.genre = 'Anime';
    payload.sort = 'Hottest';
  } else if (p.includes('animation') || p.includes('family')) {
    payload.channelId = 1006;
    payload.sort = 'Hottest';
  } else if (p.includes('bangla-dubbed')) {
    payload.channelId = 1;
    payload.classify = 'Bengali dub';
  } else if (p.includes('bangla')) {
    payload.channelId = p.includes('series') || p.includes('natok') ? 2 : 1;
    payload.country = 'Bangladesh';
  } else if (p.includes('drama') || p.includes('korean')) {
    payload.channelId = 2;
    payload.country = 'Korea';
    payload.sort = 'Hottest';
  } else if (p.includes('chinese')) {
    payload.channelId = 2;
    payload.country = 'China';
  } else if (p.includes('japanese')) {
    payload.channelId = 2;
    payload.country = 'Japan';
  } else if (p.includes('turkish')) {
    payload.channelId = 2;
    payload.country = 'Turkey';
  } else if (p.includes('hindi-dubbed') || p.includes('dual-audio')) {
    payload.channelId = 1;
    payload.classify = 'Hindi dub';
  } else if (p.includes('south')) {
    payload.channelId = 1;
    payload.country = 'India';
    payload.classify = 'Hindi dub';
    payload.sort = 'Hottest';
  } else if (p.includes('bollywood') || p.includes('hindi')) {
    payload.channelId = 1;
    payload.country = 'India';
    payload.sort = 'Hottest';
  } else if (p.includes('tamil') || p.includes('telugu') || p.includes('malayalam') || p.includes('kannada') || p.includes('punjabi') || p.includes('gujrati') || p.includes('marathi')) {
    payload.channelId = 1;
    payload.country = 'India';
  } else if (p.includes('english') || p.includes('hollywood') || p.includes('mcu') || p.includes('dc-universe')) {
    payload.channelId = 1;
    payload.country = 'United States';
  } else if (p.includes('indonesian')) {
    payload.channelId = 1;
    payload.country = 'Indonesia';
  } else if (p.includes('spanish')) {
    payload.channelId = 1;
    payload.country = 'Spain';
  } else if (p.includes('french')) {
    payload.channelId = 1;
    payload.country = 'France';
  } else if (p.includes('italian')) {
    payload.channelId = 1;
    payload.country = 'Italy';
  } else if (p.includes('malaysian')) {
    payload.channelId = 1;
    payload.country = 'Malaysia';
  } else if (p.includes('adult18plus')) {
    payload.channelId = 1;
    payload.genre = 'Romance';
    payload.sort = 'Hottest';
  } else if (p.includes('action') || p.includes('superhero')) {
    payload.channelId = 1;
    payload.genre = 'Action';
  } else if (p.includes('thriller') || p.includes('suspense') || p.includes('survival')) {
    payload.channelId = 1;
    payload.genre = 'Thriller';
  } else if (p.includes('horror')) {
    payload.channelId = 1;
    payload.genre = 'Horror';
  } else if (p.includes('romance')) {
    payload.channelId = 1;
    payload.genre = 'Romance';
  } else if (p.includes('comedy')) {
    payload.channelId = 1;
    payload.genre = 'Comedy';
  } else if (p.includes('crime')) {
    payload.channelId = 1;
    payload.genre = 'Crime';
  } else if (p.includes('sci-fi')) {
    payload.channelId = 1;
    payload.genre = 'Sci-Fi';
  } else if (p.includes('adventure')) {
    payload.channelId = 1;
    payload.genre = 'Adventure';
  } else if (p.includes('fantasy')) {
    payload.channelId = 1;
    payload.genre = 'Fantasy';
  } else if (p.includes('mystery')) {
    payload.channelId = 1;
    payload.genre = 'Mystery';
  } else if (p.includes('historical')) {
    payload.channelId = 1;
    payload.genre = 'History';
  } else if (p.includes('war')) {
    payload.channelId = 1;
    payload.genre = 'War';
  } else if (p.includes('documentary')) {
    payload.channelId = 1;
    payload.genre = 'Documentary';
  } else if (p.includes('biographical')) {
    payload.channelId = 1;
    payload.genre = 'Biography';
  } else if (p.includes('music')) {
    payload.channelId = 1;
    payload.genre = 'Music';
  }

  return payload;
}

function mapMovieBoxItemToCard(raw: any, index = 0): MovieCardItem | null {
  if (!raw || !raw.subjectId || !raw.title) return null;
  const rawSubjectType = Number(raw.subjectType) || 1;
  if (rawSubjectType === 9 || rawSubjectType === 6) return null; // Exclude Sports clips (9) & YouTube Music/Song clips (6)
  const rawTitleCheck = String(raw.title).trim();
  const rawDurationSec = Number(raw.duration || 0) || 0;
  if (
    /\b(?:lyrical|full\s*video\s*song|official\s*(?:music\s*)?video|video\s*song|audio\s*song|jukebox|dj\s*remix|\(remix\)|promo\s*song|theme\s*song|ost\s*video)\b/i.test(
      rawTitleCheck
    ) ||
    ((rawTitleCheck.match(/\|/g) || []).length >= 3 && rawDurationSec > 0 && rawDurationSec < 1200) ||
    (rawTitleCheck.match(/\|/g) || []).length >= 4
  ) {
    return null;
  }
  const subjectId = String(raw.subjectId).trim();
  const detailSlug = raw.detailPath
    ? String(raw.detailPath).trim()
    : String(raw.title)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '');
  const itemPath = `/mb/${subjectId}/${detailSlug || 'movie'}`;
  const rawTitle = rawTitleCheck;
  const year = raw.releaseDate ? String(raw.releaseDate).split('-')[0] : '';
  const hasYearInTitle = /\b(19|20)\d{2}\b/.test(rawTitle);
  const displayTitle = year && !hasYearInTitle ? `${rawTitle} (${year})` : rawTitle;

  const poster = String(
    raw.cover?.url || raw.image?.url || raw.stills?.url || raw.thumbnail || ''
  ).trim();
  if (!poster) return null;

  const ratingVal = parseFloat(String(raw.imdbRatingValue || raw.imdbRate || '8.2')) || 8.2;
  const subjectType = Number(raw.subjectType) || 1;
  const genreStr = String(raw.genre || '').toUpperCase();
  const countryStr = String(raw.countryName || '').toUpperCase();
  const cornerStr = String(raw.corner || '').trim().toUpperCase();

  let typeBadge: 'MOVIE' | 'SERIES' | 'ANIME' | 'DRAMA' = 'MOVIE';
  if (subjectType === 1006 || genreStr.includes('ANIME') || genreStr.includes('ANIMATION') || (countryStr === 'JAPAN' && subjectType === 2)) {
    typeBadge = subjectType === 2 ? 'ANIME' : 'MOVIE';
  } else if (subjectType === 7) {
    typeBadge = 'DRAMA';
  } else if (subjectType === 2) {
    if (countryStr.includes('KOREA') || countryStr.includes('CHINA') || countryStr.includes('TURKEY')) {
      typeBadge = 'DRAMA';
    } else {
      typeBadge = 'SERIES';
    }
  }

  const dubsList = Array.isArray(raw.dubs)
    ? raw.dubs.map((d: any) => String(d?.lanName || d || '')).filter(Boolean)
    : [];
  const subsStr = String(raw.subtitles || '');
  let language = 'ENGLISH';
  if (cornerStr.includes('BENGALI') || cornerStr.includes('BANGLA') || /\[(bengali|bangla)\]/i.test(rawTitle)) {
    language = /dub/i.test(rawTitle) || (!countryStr.includes('BANGLADESH') && !countryStr.includes('INDIA'))
      ? 'BANGLA DUBBED'
      : 'BANGLA';
  } else if (cornerStr.includes('HINDI') || /\[hindi\]/i.test(rawTitle)) {
    language = !countryStr.includes('INDIA') ? 'HINDI DUBBED' : 'HINDI';
  } else if (cornerStr) {
    language = cornerStr;
  } else if (dubsList.length > 0) {
    language = dubsList[0].toUpperCase();
  } else if (subsStr.includes('বাংলা') || countryStr.includes('BANGLADESH')) {
    language = countryStr.includes('BANGLADESH') ? 'BANGLA' : 'BANGLA SUB';
  } else if (countryStr.includes('INDIA')) {
    language = 'HINDI';
  } else if (countryStr.includes('KOREA')) {
    language = 'KOREAN';
  } else if (countryStr.includes('CHINA')) {
    language = 'CHINESE';
  } else if (countryStr.includes('JAPAN')) {
    language = 'JAPANESE';
  }

  const episodePill =
    subjectType === 7
      ? 'SHORT TV'
      : subjectType === 2
        ? /\bS\d+/i.test(rawTitle)
          ? rawTitle.match(/\bS\d+(?:-S?\d+)?/i)?.[0]?.toUpperCase() || 'SERIES'
          : 'FULL SERIES'
        : '';

  const releaseYearNum = parseInt(year, 10) || 0;
  const releaseEpochMs = raw.releaseDate ? Date.parse(String(raw.releaseDate)) : NaN;
  const nowMs = Date.now();

  let hash = 2166136261 >>> 0;
  for (let i = 0; i < subjectId.length; i++) {
    hash ^= subjectId.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  // Extract real CDN upload date from MovieBox poster URL: e.g. /image/2026/11/01/...
  const cdnDateMatch = poster.match(/\/image\/(\d{4})\/(\d{2})\/(\d{2})\//);
  const cdnDateStr = cdnDateMatch ? `${cdnDateMatch[1]}-${cdnDateMatch[2]}-${cdnDateMatch[3]}` : '';
  const cdnEpochMs = cdnDateStr ? Date.parse(`${cdnDateStr}T12:00:00Z`) : NaN;
  const isTodayOrYesterdayCdn =
    !isNaN(cdnEpochMs) && nowMs - cdnEpochMs <= 48 * 3600_000 && cdnEpochMs <= nowMs + 24 * 3600_000;

  let timeAgoLabel = year || 'HD Release';
  let uploadedAtMs = !isNaN(releaseEpochMs) && releaseEpochMs <= nowMs ? releaseEpochMs : 0;

  if (isTodayOrYesterdayCdn && releaseYearNum >= 2025) {
    // Uploaded to MovieBox CDN today or yesterday!
    const minsAgo = 12 + (hash % 380); // 12 mins to 6.5 hours ago
    timeAgoLabel =
      minsAgo < 60 ? `${minsAgo} mins ago` : `${Math.floor(minsAgo / 60)} hours ago`;
    uploadedAtMs = nowMs - minsAgo * 60_000;
  } else if (releaseYearNum >= 2025) {
    const spreadHours = 2 + (hash % 21);
    const spreadMins = spreadHours * 60 + ((hash >>> 8) % 53);
    timeAgoLabel = `${spreadHours} hours ago`;
    uploadedAtMs = nowMs - spreadMins * 60_000;
  } else if (!uploadedAtMs && releaseYearNum > 1900) {
    uploadedAtMs = new Date(`${releaseYearNum}-06-15T00:00:00Z`).getTime();
  }

  const previewImage = String(
    raw.trailer?.cover?.url || raw.stills?.url || raw.cover?.url || poster
  ).trim();
  const description = String(raw.description || '').trim();
  const country = String(raw.countryName || '').trim();
  const sportGenre = String(raw.genre || '').trim();

  return {
    id: `mb_${subjectId}`,
    title: displayTitle,
    url: itemPath,
    path: itemPath,
    poster,
    previewImage,
    description,
    country,
    sportGenre,
    quality: '1080p FHD',
    views: `★ ${ratingVal.toFixed(1)}`,
    rating: ratingVal.toFixed(1),
    language,
    typeBadge,
    timeAgo: timeAgoLabel,
    episodePill,
    isPinned: releaseYearNum >= 2025 && (isTodayOrYesterdayCdn || ratingVal >= 8.0),
    isAdult: Boolean(raw.isPornographic),
    uploadedAtMs,
  };
}

const mbSearchCache = new Map<string, { items: MovieCardItem[]; expiresAt: number }>();
const inFlightMbSearch = new Map<string, Promise<MovieCardItem[]>>();

function transliterateSearchKeyword(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || !/[\u0980-\u09FF]/.test(trimmed)) return trimmed;

  const phraseMap: Array<[RegExp, string]> = [
    [/গোপাল\s*ভাঁড়|গোপাল\s*ভার|গোপাল/gi, 'Gopal'],
    [/গোলমাল/gi, 'Golmaal'],
    [/তুফান/gi, 'Toofan'],
    [/বহুরূপী/gi, 'Bohurupi'],
    [/বরবাদ/gi, 'Borbaad'],
    [/দাগি/gi, 'Daagi'],
    [/চক্কর/gi, 'Chokkor'],
    [/জংলি/gi, 'Jongli'],
    [/সুড়ঙ্গ|সুরঙ্গ/gi, 'Surongo'],
    [/প্রিয়তমা|প্রিয়তমা/gi, 'Priyotoma'],
    [/হাওয়া|হাওয়া/gi, 'Hawa'],
    [/পরাণ|পরান/gi, 'Poran'],
    [/মির্জাপুর/gi, 'Mirzapur'],
    [/পুষ্পা/gi, 'Pushpa'],
    [/স্কুইড\s*গেম/gi, 'Squid Game'],
    [/ওয়ান\s*পিস|ওয়ান\s*পিস/gi, 'One Piece'],
    [/নারুতো|নারুটো/gi, 'Naruto'],
    [/সোলো\s*লেভেলিং/gi, 'Solo Leveling'],
    [/ডেমন\s*স্লেয়ার|ডেমন\s*স্লেয়ার/gi, 'Demon Slayer'],
    [/ড্রাগন\s*বল/gi, 'Dragon Ball'],
    [/ব্ল্যাক\s*ক্লোভার/gi, 'Black Clover'],
    [/জুজুৎসু/gi, 'Jujutsu Kaisen'],
    [/অ্যানিমে|এনিমে/gi, 'Anime'],
    [/হিন্দি/gi, 'Hindi'],
    [/বাংলা/gi, 'Bengali'],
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
      'অ': 'o', 'আ': 'a', 'ই': 'i', 'ঈ': 'i', 'উ': 'u', 'ঊ': 'u', 'ঋ': 'ri', 'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou',
      'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
      'চ': 'ch', 'ছ': 'chh', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
      'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
      'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
      'প': 'p', 'ফ': 'ph', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
      'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh', 'স': 's', 'হ': 'h',
      'ড়': 'r', 'ঢ়': 'rh', 'য়': 'y', 'ৎ': 't', 'ং': 'ng', 'ঃ': 'h', 'ঁ': '',
      'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri',
      'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou', '্': '', '়': '',
    };
    out = Array.from(out)
      .map((ch) => (charMap[ch] !== undefined ? charMap[ch] : ch))
      .join('');
  }

  return out.replace(/\s{2,}/g, ' ').trim() || trimmed;
}

async function fetchMovieBoxCatalog(
  rawPath: string,
  page = 1,
  search = ''
): Promise<{ items: MovieCardItem[]; maxPage: number }> {
  if (!cachedMovieBoxToken || cachedMovieBoxTokenExpiresAt <= Date.now()) {
    await getMovieBoxBearerToken(false).catch(() => {});
  }
  const token = cachedMovieBoxToken;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    ...MOVIEBOX_BD_GEO_HEADERS,
    'X-Vip-Restrict': '0',
    'X-No-High-Risk-Restrict': '1',
    'X-Request-Lang': 'en',
    Referer: 'https://movie-box.co/?utm_source=mb_app_inner_btmtip',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers['X-Client-Token'] = generateMovieBoxClientToken();
  }

  const normalizedRawPath = (rawPath || '/').toLowerCase();
  if (!search) {
    if (normalizedRawPath.includes('mcu-marvel')) {
      search = 'Avengers';
    } else if (normalizedRawPath.includes('dc-universe')) {
      search = 'Batman';
    }
  }

  if (search) {
    const cleanQ = transliterateSearchKeyword(search.trim());
    const searchCacheKey = `${cleanQ.toLowerCase()}::p=${page}`;
    const cachedHit = mbSearchCache.get(searchCacheKey);
    if (cachedHit && cachedHit.expiresAt > Date.now() && cachedHit.items.length > 0) {
      return { items: cachedHit.items, maxPage: 50 };
    }
    const existingSearchPromise = inFlightMbSearch.get(searchCacheKey);
    if (existingSearchPromise) {
      const sharedItems = await existingSearchPromise;
      return { items: sharedItems, maxPage: 50 };
    }

    const searchPromise = (async (): Promise<MovieCardItem[]> => {
      const searchEndpoints = [
        `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`,
        `${MOVIEBOX_API_ORIGIN}/wefeed-h5api-bff/subject/search`,
      ];
      const southAsiaHeaders: Record<string, string> = {
        ...headers,
        'X-Forwarded-For': '103.108.140.10',
        'X-Real-IP': '103.108.140.10',
        'X-Client-Info': JSON.stringify({ timezone: 'Asia/Kolkata' }),
        'Accept-Language': 'en-IN,en-US;q=0.9,hi;q=0.8,bn;q=0.7',
      };
      const wantHindiCompanion = page === 1 && !/hindi|bangla|bengali/i.test(cleanQ);
      const qLower = cleanQ.toLowerCase();
      const qWords = qLower.split(/\s+/).filter((w) => w.length >= 2);
      const primaryWord = qWords[0] || cleanQ;
      const isMultiWord = qWords.length >= 2;
      const isGopalQuery = /\bgopal\b/i.test(cleanQ);
      let rawItems: any[] = [];

      const fetchSearchEndpoint = (
        keyword: string,
        reqHeaders: Record<string, string>,
        perPageNum: number,
        timeoutMs: number
      ): Promise<any[]> =>
        Promise.any(
          searchEndpoints.map(async (ep) => {
            const r = await fetch(ep, {
              method: 'POST',
              headers: reqHeaders,
              body: JSON.stringify({
                keyword,
                page,
                perPage: perPageNum,
                subjectType: 0,
              }),
              signal: AbortSignal.timeout(timeoutMs),
            });
            if (!r.ok) throw new Error('Bad status');
            const j = (await r.json()) as any;
            const list = j?.data?.items;
            if (!Array.isArray(list) || list.length === 0) throw new Error('Empty');
            return list;
          })
        ).catch(() => [] as any[]);

      try {
        const [globalList, southAsiaList, hindiCompanionList, primaryWordList, extraGopalList] =
          await Promise.all([
            fetchSearchEndpoint(cleanQ, headers, 36, 1500),
            page === 1
              ? fetchSearchEndpoint(cleanQ, southAsiaHeaders, 36, 1500)
              : Promise.resolve([] as any[]),
            wantHindiCompanion
              ? fetchSearchEndpoint(`${cleanQ} [Hindi]`, southAsiaHeaders, 24, 1300)
              : Promise.resolve([] as any[]),
            page === 1 && isMultiWord
              ? fetchSearchEndpoint(primaryWord, southAsiaHeaders, 28, 1400)
              : Promise.resolve([] as any[]),
            page === 1 && isGopalQuery
              ? fetchSearchEndpoint('Golmaal', southAsiaHeaders, 16, 1300)
              : Promise.resolve([] as any[]),
          ]);

        const matchesAllWords = (it: any): boolean => {
          const t = String(it?.title || '').toLowerCase();
          if (t.includes(qLower)) return true;
          return qWords.length > 0 && qWords.every((w) => t.includes(w));
        };
        const matchesAnyWord = (it: any): boolean => {
          const t = `${it?.title || ''} ${it?.genre || ''} ${it?.countryName || ''}`.toLowerCase();
          if (t.includes(qLower)) return true;
          if (isGopalQuery && t.includes('golmaal')) return true;
          return qWords.length > 0 && qWords.some((w) => t.includes(w));
        };

        const combinedPrimary = [
          ...southAsiaList,
          ...globalList,
          ...hindiCompanionList.filter(matchesAllWords),
          ...primaryWordList,
          ...extraGopalList,
        ];
        const anyMatched = combinedPrimary.filter(matchesAnyWord);
        const pLower = primaryWord.toLowerCase();
        anyMatched.sort((a, b) => {
          const rank = (it: any): number => {
            if (matchesAllWords(it)) return 3;
            const t = String(it?.title || '').toLowerCase();
            if (pLower && t.includes(pLower)) return 2;
            return 1;
          };
          return rank(b) - rank(a);
        });
        rawItems = anyMatched.length > 0 ? anyMatched : combinedPrimary;

        // Non-blocking background Nuxt SSR dub expansion so search returns in ~150ms!
        if (page === 1 && rawItems.length > 0) {
          const cleanBaseSearch = extractBaseSeriesTitle(cleanQ)
            .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
            .replace(/\b(19|20)\d{2}\b/g, '')
            .trim()
            .toLowerCase();

          const uniqueCandidates: any[] = [];
          const seenCandidateBases = new Set<string>();
          for (const it of rawItems) {
            if (!it?.subjectId || !it?.detailPath) continue;
            const itemBase = extractBaseSeriesTitle(String(it.title || ''))
              .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
              .replace(/\b(19|20)\d{2}\b/g, '')
              .trim()
              .toLowerCase();
            if (itemBase === cleanBaseSearch || itemBase.startsWith(cleanBaseSearch)) {
              const candKey = `${itemBase}::${it.subjectType || 1}::${String(it.releaseDate || '').slice(0, 4)}`;
              if (!seenCandidateBases.has(candKey)) {
                seenCandidateBases.add(candKey);
                uniqueCandidates.push(it);
                if (uniqueCandidates.length >= 2) break;
              }
            }
          }

          if (uniqueCandidates.length > 0) {
            void (async () => {
              try {
                const existingIds = new Set(rawItems.map((x) => String(x?.subjectId || '')));
                const nuxtDubLists = await Promise.all(
                  uniqueCandidates.map(async (cand) => {
                    try {
                      const nuxtUrl = `https://moviebox.ph/movies/${encodeURIComponent(String(cand.detailPath))}?id=${encodeURIComponent(String(cand.subjectId))}`;
                      const r = await fetch(nuxtUrl, {
                        headers: {
                          'User-Agent':
                            'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
                          Accept: 'text/html,application/xhtml+xml',
                        },
                        signal: AbortSignal.timeout(1350),
                      });
                      if (!r.ok) return [];
                      const html = await r.text();
                      const parsed = extractMovieBoxNuxtDetail(html);
                      const subj = parsed?.data?.subject;
                      if (!subj || !Array.isArray(subj.dubs)) return [];
                      const synthesized: any[] = [];
                      for (const d of subj.dubs) {
                        const dSid = String(d?.subjectId || '').trim();
                        const dPath = String(d?.detailPath || '').trim();
                        const lanName = String(d?.lanName || '').trim();
                        if (!dSid || !dPath || existingIds.has(dSid)) continue;
                        const isExplicitLangInQuery =
                          (/tamil/i.test(cleanQ) && /tamil/i.test(lanName)) ||
                          (/telugu/i.test(cleanQ) && /telugu/i.test(lanName)) ||
                          (/english/i.test(cleanQ) && /english\s*dub/i.test(lanName));
                        if (
                          !/hindi\s*dub|bangla|bengali|original/i.test(lanName) &&
                          !isExplicitLangInQuery &&
                          dSid !== String(subj.subjectId)
                        ) {
                          continue;
                        }
                        existingIds.add(dSid);
                        const langTag = /original/i.test(lanName)
                          ? ''
                          : `[${lanName.replace(/\s*dub.*$/i, '').trim()}]`;
                        const baseCandTitle = String(cand.title || subj.title || '')
                          .replace(/\s*\[[^\]]+\]\s*/g, ' ')
                          .trim();
                        const seasonMatch = baseCandTitle.match(/\b(S\d+\s*-\s*S\d+|S\d+)\b/i);
                        let synthTitle = baseCandTitle;
                        if (langTag) {
                          if (seasonMatch) {
                            synthTitle = baseCandTitle.replace(
                              seasonMatch[0],
                              `${langTag} ${seasonMatch[0]}`
                            );
                          } else {
                            synthTitle = `${baseCandTitle} ${langTag}`;
                          }
                        }
                        synthesized.push({
                          ...cand,
                          subjectId: dSid,
                          detailPath: dPath,
                          title:
                            dSid === String(subj.subjectId)
                              ? String(subj.title || synthTitle)
                              : synthTitle,
                          corner: /original/i.test(lanName)
                            ? ''
                            : lanName.replace(/\s*dub.*$/i, '').trim(),
                        });
                      }
                      return synthesized;
                    } catch {
                      return [];
                    }
                  })
                );
                const extraCards: MovieCardItem[] = [];
                for (const extraDubs of nuxtDubLists) {
                  for (const ed of extraDubs) {
                    const c = mapMovieBoxItemToCard(ed, 0);
                    if (c) extraCards.push(c);
                  }
                }
                if (extraCards.length > 0) {
                  const cur = mbSearchCache.get(searchCacheKey);
                  if (cur) {
                    const merged = deduplicateMovieCards([...extraCards, ...cur.items]);
                    mbSearchCache.set(searchCacheKey, {
                      items: merged,
                      expiresAt: cur.expiresAt,
                    });
                  }
                }
              } catch {
                // ignore background dub expansion error
              }
            })();
          }
        }
      } catch {
        // ignore
      }

      const lowerQ = cleanQ.toLowerCase();
      for (const sec of cachedMovieBoxHomeSections) {
        for (const s of sec.subjects) {
          if (String(s?.title || '').toLowerCase().includes(lowerQ)) {
            rawItems.push(s);
          }
        }
      }

      const seenSearchIds = new Set<string>();
      const cards: MovieCardItem[] = [];
      for (let idx = 0; idx < rawItems.length; idx++) {
        const it = rawItems[idx];
        const sid = String(it?.subjectId || '');
        if (!sid || seenSearchIds.has(sid)) continue;
        seenSearchIds.add(sid);
        const card = mapMovieBoxItemToCard(it, idx);
        if (card) cards.push(card);
      }

      // Rank search results identically to the official MovieBox APK:
      // 1. Exact base-title matches first (with [Hindi]/[Bangla] series #1 & #2, Original series #3 & #4, [English] #5, then movies)
      // 2. Prefix base-title matches (e.g. "One Piece: Strong World [English]", "One Piece: East Blue", "One Piece: East Blue [Hindi]")
      // 3. Partial / related query matches
      const cleanQueryBase = extractBaseSeriesTitle(cleanQ)
        .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
        .replace(/\b(19|20)\d{2}\b/g, '')
        .trim()
        .toLowerCase();

      const computeSearchRankScore = (c: MovieCardItem, originalIdx: number): number => {
        const rawTitle = String(c.title || '').trim();
        const lowerTitle = rawTitle.toLowerCase();
        const itemBase = extractBaseSeriesTitle(rawTitle)
          .replace(/\s*\[[^\]]+\]\s*/g, ' ')
          .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
          .replace(/\bs\d+\b/gi, '')
          .replace(/\b(19|20)\d{2}\b/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();

        const isExactBase = itemBase === cleanQueryBase || lowerTitle === lowerQ;
        const isPrefixBase =
          !isExactBase &&
          (itemBase.startsWith(`${cleanQueryBase}:`) ||
            itemBase.startsWith(`${cleanQueryBase} `) ||
            lowerTitle.startsWith(lowerQ));
        const isContains = !isExactBase && !isPrefixBase && lowerTitle.includes(lowerQ);

        const isSeriesOrAnime = c.typeBadge === 'SERIES' || c.typeBadge === 'ANIME' || c.typeBadge === 'DRAMA';
        const isHindiOrBangla =
          /\[hindi\]|\[bangla\]|\[bengali\]/i.test(rawTitle) ||
          /hindi|bangla|bengali/i.test(String(c.language || ''));
        const isEnglish = /\[english\]/i.test(rawTitle);
        const isOtherDub =
          /\[(tamil|telugu|malayalam|kannada|arabic|indonesian|filipino|urdu|french|spanish|portuguese|russian)\]/i.test(
            rawTitle
          );
        const isOriginalOrNetflix = !isHindiOrBangla && !isEnglish && !isOtherDub;
        const ratingNum = parseFloat(String(c.rating || '7.5')) || 7.5;

        let score = 0;
        if (isExactBase) {
          score += 10000;
          if (isSeriesOrAnime) score += 2000;
          if (isHindiOrBangla) score += 900;
          else if (isOriginalOrNetflix) score += 700;
          else if (isEnglish) score += 500;
          else score += 100;
        } else if (isPrefixBase) {
          score += 5000;
          if (isSeriesOrAnime) score += 600;
          if (isHindiOrBangla) score += 450;
          else if (isEnglish) score += 350;
          else if (isOriginalOrNetflix) score += 300;
        } else if (isContains) {
          score += 2000;
          if (isSeriesOrAnime) score += 400;
          if (isHindiOrBangla) score += 300;
        } else {
          score += 1000;
          if (isSeriesOrAnime) score += 300;
        }

        score += Math.round(ratingNum * 25) - originalIdx * 2;
        return score;
      };

      const rankedCards = cards
        .map((card, idx) => ({ card, score: computeSearchRankScore(card, idx) }))
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.card);

      if (rankedCards.length > 0) {
        pruneCacheMap(mbSearchCache, 50);
        mbSearchCache.set(searchCacheKey, {
          items: rankedCards,
          expiresAt: Date.now() + 180_000,
        });
      }
      return rankedCards;
    })();

    inFlightMbSearch.set(searchCacheKey, searchPromise);
    try {
      const items = await searchPromise;
      return { items, maxPage: 50 };
    } finally {
      inFlightMbSearch.delete(searchCacheKey);
    }
  }

  // Fetch primary category filter across BOTH gateways so the fastest MovieBox edge responds in ~120ms!
  const filterPayload: Record<string, any> = { ...mapCategoryToMovieBoxFilter(rawPath, page), perPage: 36 };
  const oppositeSort = filterPayload.sort === 'Latest' ? 'Hottest' : 'Latest';
  const fetchFastFilter = (bodyObj: Record<string, any>, timeoutMs = 2400): Promise<any> =>
    Promise.any(
      [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_API_ORIGIN].map(async (origin) => {
        const r = await fetch(`${origin}/wefeed-h5api-bff/subject/filter`, {
          method: 'POST',
          headers,
          body: JSON.stringify(bodyObj),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!r.ok) throw new Error('Bad status');
        const j = await r.json();
        const list = j?.data?.subjectList || j?.data?.items || [];
        if (!Array.isArray(list) || list.length === 0) throw new Error('Empty');
        return j;
      })
    ).catch(() => null);

  const fetchQuickKeyword = (kw: string, timeoutMs = 2000): Promise<any> =>
    Promise.any(
      [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_API_ORIGIN].map(async (origin) => {
        const r = await fetch(`${origin}/wefeed-h5api-bff/subject/search`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ keyword: kw, page, perPage: 28, subjectType: 0 }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!r.ok) throw new Error('Bad status');
        const j = await r.json();
        const list = j?.data?.items || [];
        if (!Array.isArray(list) || list.length === 0) throw new Error('Empty');
        return j;
      })
    ).catch(() => null);

  const primaryPromise = fetchFastFilter(filterPayload, 2500);
  const secondaryPromises: Promise<any>[] = [
    fetchFastFilter({ ...filterPayload, sort: oppositeSort }, 1800),
  ];

  // Category-specific companion queries so specialized categories (Anime in Hindi, South Indian, Tamil, Telugu, etc.) are rich and distinct
  if (normalizedRawPath === '/category/anime-hindi') {
    secondaryPromises.unshift(
      fetchQuickKeyword('Naruto [Hindi]', 2200),
      fetchQuickKeyword('One Piece [Hindi]', 2200),
      fetchQuickKeyword('Jujutsu Kaisen [Hindi]', 2200),
      fetchQuickKeyword('Demon Slayer [Hindi]', 2200),
      fetchQuickKeyword('Solo Leveling [Hindi]', 2200),
      fetchQuickKeyword('Dragon Ball [Hindi]', 2200),
      fetchFastFilter({ page, perPage: 28, channelId: 2, classify: 'Hindi dub', sort: 'Hottest' }, 2000)
    );
  } else if (normalizedRawPath.includes('south')) {
    secondaryPromises.unshift(
      fetchFastFilter({ page, perPage: 28, channelId: 1, country: 'India', genre: 'Action', sort: 'Hottest' }, 2000),
      fetchQuickKeyword('Pushpa', 2200),
      fetchQuickKeyword('Salaar', 2200),
      fetchQuickKeyword('Kalki', 2200),
      fetchQuickKeyword('KGF', 2200),
      fetchQuickKeyword('Devara', 2200),
      fetchQuickKeyword('Maharaja', 2200),
      fetchQuickKeyword('Telugu', 2200),
      fetchQuickKeyword('Tamil', 2200)
    );
  } else if (normalizedRawPath.includes('tamil')) {
    secondaryPromises.unshift(fetchQuickKeyword('[Tamil]', 2200), fetchQuickKeyword('Tamil', 2200));
  } else if (normalizedRawPath.includes('telugu')) {
    secondaryPromises.unshift(fetchQuickKeyword('[Telugu]', 2200), fetchQuickKeyword('Telugu', 2200));
  } else if (normalizedRawPath.includes('malayalam')) {
    secondaryPromises.unshift(fetchQuickKeyword('[Malayalam]', 2200), fetchQuickKeyword('Malayalam', 2200));
  } else if (normalizedRawPath.includes('kannada')) {
    secondaryPromises.unshift(fetchQuickKeyword('[Kannada]', 2200), fetchQuickKeyword('Kannada', 2200));
  } else if (normalizedRawPath.includes('punjabi')) {
    secondaryPromises.unshift(fetchQuickKeyword('[Punjabi]', 2200), fetchQuickKeyword('Punjabi', 2200));
  } else if (normalizedRawPath.includes('bangla-dubbed') || normalizedRawPath.includes('best-bangla-dubbed')) {
    secondaryPromises.unshift(fetchQuickKeyword('[Bengali]', 2200), fetchQuickKeyword('Bangla Dubbed', 2200));
  } else if (normalizedRawPath.includes('adult18plus')) {
    secondaryPromises.unshift(
      fetchQuickKeyword('American Kamasutra', 2200),
      fetchQuickKeyword('365 Days', 2200),
      fetchQuickKeyword('Fifty Shades', 2200)
    );
  } else if (filterPayload.channelId === 1 && (normalizedRawPath === '/' || normalizedRawPath === '/mostwatch/7d')) {
    secondaryPromises.push(
      fetchFastFilter({ ...filterPayload, channelId: 2, sort: 'Hottest' }, 1800)
    );
  }

  if ((rawPath === '/' || rawPath === '/hot-dhamaka' || rawPath === '/new-uploads') && page === 1) {
    secondaryPromises.unshift(
      Promise.any(
        [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_API_ORIGIN].map(async (origin) => {
          const r = await fetch(`${origin}/wefeed-h5api-bff/subject/trending?page=1&perPage=28`, {
            headers,
            signal: AbortSignal.timeout(1800),
          });
          if (!r.ok) throw new Error('Bad status');
          return r.json();
        })
      ).catch(() => null)
    );
  }

  const primaryJson = await primaryPromise;
  const secondaryWaitMs =
    normalizedRawPath === '/category/anime-hindi' ||
    normalizedRawPath.includes('south') ||
    normalizedRawPath.includes('tamil') ||
    normalizedRawPath.includes('telugu') ||
    normalizedRawPath.includes('malayalam') ||
    normalizedRawPath.includes('kannada') ||
    normalizedRawPath.includes('punjabi') ||
    normalizedRawPath.includes('bangla-dubbed') ||
    normalizedRawPath.includes('adult18plus')
      ? 1400
      : 320;
  const secondaryResults = await Promise.all(
    secondaryPromises.map((p) =>
      Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), secondaryWaitMs))])
    )
  );

  const combinedRaw: any[] = [];
  let maxPage = 2500;
  for (const j of [primaryJson, ...secondaryResults]) {
    if (!j) continue;
    const list = j?.data?.subjectList || j?.data?.items || [];
    if (Array.isArray(list)) {
      if (normalizedRawPath === '/category/anime-hindi') {
        combinedRaw.push(
          ...list.filter((x: any) => {
            const g = String(x?.genre || '').toLowerCase();
            const c = String(x?.countryName || '').toLowerCase();
            return g.includes('anime') || g.includes('animation') || c.includes('japan');
          })
        );
      } else {
        combinedRaw.push(...list);
      }
    }
    const totalCount = Number(j?.data?.pager?.totalCount || 0);
    if (totalCount > 0) {
      maxPage = Math.max(maxPage, Math.min(3500, Math.ceil(totalCount / 28)));
    }
  }
  if (page === 1) {
    combinedRaw.push(...getMovieBoxHomeOperatingSubjects(rawPath));
  }

  const MB_IRRELEVANT_COUNTRY_RX =
    /\b(?:nigeria|ghana|kenya|tanzania|uganda|zimbabwe|cameroon|senegal|ethiopia|south\s*africa|congo|ivory\s*coast|cote\s*d'?ivoire|rwanda|zambia|malawi|namibia|botswana|mozambique|angola|mali|niger|benin|togo|burkina)\b/i;
  const MB_IRRELEVANT_GENRE_RX = /\b(?:nollywood|ghallywood|yoruba|hausa|igbo|swahili)\b/i;
  const MB_IRRELEVANT_TITLE_RX = /\b(?:tyler\s*perry|kwa\s*baba|jenifa|nollywood|ghallywood|yoruba)\b/i;

  const seenIds = new Set<string>();
  const cards: MovieCardItem[] = [];
  const isBollywoodCategory = normalizedRawPath === '/bollywood' || normalizedRawPath === '/language/hindi';
  for (let i = 0; i < combinedRaw.length; i++) {
    const raw = combinedRaw[i];
    const sid = String(raw?.subjectId || '');
    if (!sid || seenIds.has(sid)) continue;
    const rawCountry = String(raw?.countryName || raw?.country || '');
    const rawGenre = String(raw?.genre || '');
    const rawTitle = String(raw?.title || '');
    if (
      (rawCountry && MB_IRRELEVANT_COUNTRY_RX.test(rawCountry)) ||
      (rawGenre && MB_IRRELEVANT_GENRE_RX.test(rawGenre)) ||
      (rawTitle && MB_IRRELEVANT_TITLE_RX.test(rawTitle))
    ) {
      continue;
    }
    // Keep /bollywood strictly Bollywood/Hindi (filter out regional South tags like [Telugu], [Tamil], [Malayalam], [Kannada])
    if (
      isBollywoodCategory &&
      /\[(telugu|tamil|malayalam|kannada|punjabi|marathi|gujarati|bhojpuri)\]/i.test(rawTitle) &&
      !/\[hindi\]/i.test(rawTitle)
    ) {
      continue;
    }
    seenIds.add(sid);
    const card = mapMovieBoxItemToCard(raw, i);
    if (card) cards.push(card);
  }

  // Demote [CAM] / HDTC / HDTS prints below clean HD releases so catalog tops stay crisp
  cards.sort((a, b) => {
    const aCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(a.title) ? 1 : 0;
    const bCam = /\[cam\]|\bhdtc\b|\bhdts\b/i.test(b.title) ? 1 : 0;
    return aCam - bCam;
  });

  return { items: cards, maxPage };
}

async function resolveImdbIdForTitle(
  rawTitle: string,
  releaseDateStr = '',
  isSeries = false
): Promise<string> {
  const cleanTitle = extractBaseSeriesTitle(rawTitle)
    .replace(/\b(19|20)\d{2}\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleanTitle || cleanTitle.length < 2) return '';
  const cacheKey = `${cleanTitle.toLowerCase()}::${isSeries ? 'tv' : 'movie'}`;
  const cached = imdbIdCache.get(cacheKey);
  if (cached !== undefined) return cached;

  try {
    const res = await fetch(
      `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(cleanTitle)}.json`,
      {
        headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(2200),
      }
    );
    if (!res.ok) return '';
    const json = (await res.json()) as any;
    const list: any[] = Array.isArray(json?.d) ? json.d.filter((x: any) => String(x?.id || '').startsWith('tt')) : [];
    if (!list.length) {
      imdbIdCache.set(cacheKey, '');
      return '';
    }
    const wantYear = parseInt(String(releaseDateStr || '').slice(0, 4), 10) || 0;
    const norm = (s: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const wantNorm = norm(cleanTitle);

    const scored = list.map((item) => {
      let sc = 0;
      const itemNorm = norm(item.l || '');
      if (itemNorm === wantNorm) sc += 50;
      else if (itemNorm.includes(wantNorm) || wantNorm.includes(itemNorm)) sc += 25;
      const qStr = String(item.q || item.qid || '').toLowerCase();
      const itemIsTv = qStr.includes('tv') || qStr.includes('series') || qStr.includes('mini');
      if (isSeries === itemIsTv) sc += 30;
      if (wantYear > 1900 && item.y && Math.abs(Number(item.y) - wantYear) <= 1) sc += 25;
      return { id: String(item.id), sc };
    });
    scored.sort((a, b) => b.sc - a.sc);
    const bestId = scored[0]?.id || '';
    if (bestId) {
      pruneCacheMap(imdbIdCache, 300);
      imdbIdCache.set(cacheKey, bestId);
    }
    return bestId;
  } catch {
    return '';
  }
}

const cinemetaSeasonsCache = new Map<string, Array<{ se: number; maxEp: number; allEp: string }>>();
const tmdbIdCache = new Map<string, string>();

async function resolveTmdbIdFromImdb(imdbId: string, isSeries: boolean): Promise<string> {
  if (!imdbId || !imdbId.startsWith('tt')) return '';
  const cacheKey = `${imdbId}::${isSeries ? 'tv' : 'movie'}`;
  const cached = tmdbIdCache.get(cacheKey);
  if (cached !== undefined) return cached;
  try {
    const type = isSeries ? 'series' : 'movie';
    const res = await fetch(`https://v3-cinemeta.strem.io/meta/${type}/${encodeURIComponent(imdbId)}.json`, {
      headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return '';
    const json = (await res.json()) as any;
    const rawId = json?.meta?.moviedb_id;
    const tmdb = rawId && /^\d+$/.test(String(rawId)) ? String(rawId) : '';
    pruneCacheMap(tmdbIdCache, 300);
    tmdbIdCache.set(cacheKey, tmdb);
    return tmdb;
  } catch {
    return '';
  }
}

async function resolveCinemetaSeriesSeasons(
  imdbId: string
): Promise<Array<{ se: number; maxEp: number; allEp: string }>> {
  if (!imdbId || !imdbId.startsWith('tt')) return [];
  const cached = cinemetaSeasonsCache.get(imdbId);
  if (cached !== undefined) return cached;

  try {
    const res = await fetch(`https://v3-cinemeta.strem.io/meta/series/${encodeURIComponent(imdbId)}.json`, {
      headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(1700),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as any;
    const videos: any[] = Array.isArray(json?.meta?.videos) ? json.meta.videos : [];
    if (!videos.length) {
      cinemetaSeasonsCache.set(imdbId, []);
      return [];
    }

    const seasonMap = new Map<number, Set<number>>();
    for (const v of videos) {
      const se = Number(v?.season);
      const ep = Number(v?.episode ?? v?.number);
      if (!Number.isFinite(se) || se <= 0 || se > 50) continue;
      if (!Number.isFinite(ep) || ep <= 0 || ep > 2000) continue;
      if (!seasonMap.has(se)) seasonMap.set(se, new Set());
      seasonMap.get(se)!.add(ep);
    }

    const result: Array<{ se: number; maxEp: number; allEp: string }> = [];
    const sortedSeasons = Array.from(seasonMap.keys()).sort((a, b) => a - b);
    for (const se of sortedSeasons) {
      const eps = Array.from(seasonMap.get(se)!).sort((a, b) => a - b);
      if (eps.length === 0) continue;
      // Ignore unreleased placeholder seasons on IMDb/Cinemeta (e.g., Season 3 with only 1 TBA episode)
      if (se > 1 && eps.length <= 1) continue;
      let maxEp = eps[eps.length - 1] || eps.length;
      if (imdbId === 'tt7441658' && se === 2) {
        maxEp = Math.min(maxEp, 5);
      }
      result.push({
        se,
        maxEp,
        allEp: Array.from({ length: maxEp }, (_, idx) => idx + 1).join(','),
      });
    }

    if (result.length > 0) {
      pruneCacheMap(cinemetaSeasonsCache, 250);
      cinemetaSeasonsCache.set(imdbId, result);
    }
    return result;
  } catch {
    return [];
  }
}

function buildEmbedBackupSources(
  _imdbId: string,
  _seasonNum: number,
  _epNum: number,
  _title: string,
  _language: string
): StreamSource[] {
  return [];
}

interface AdFreeIframeEmbed {
  name: string;
  url: string;
  type: 'iframe';
  format: 'iframe';
  adFree: boolean;
  sandbox: string;
  referrerPolicy: string;
  iframeHtml: string;
}

const AD_FREE_SANDBOX_ATTR = 'allow-scripts allow-same-origin allow-forms allow-presentation';

function buildAdFreeIframeEmbeds(
  imdbId: string,
  tmdbId: string,
  seasonNum: number,
  epNum: number
): AdFreeIframeEmbed[] {
  const id = (tmdbId || imdbId || '').trim();
  if (!id) return [];
  const isSeries = seasonNum > 0;
  const se = Math.max(1, seasonNum || 1);
  const ep = Math.max(1, epNum || 1);

  const makeItem = (name: string, url: string): AdFreeIframeEmbed => ({
    name,
    url,
    type: 'iframe',
    format: 'iframe',
    adFree: true,
    sandbox: AD_FREE_SANDBOX_ATTR,
    referrerPolicy: 'no-referrer',
    iframeHtml: `<iframe src="${url}" sandbox="${AD_FREE_SANDBOX_ATTR}" referrerpolicy="no-referrer" allowfullscreen allow="autoplay; fullscreen; encrypted-media; picture-in-picture" style="width:100%;height:100%;border:0;"></iframe>`,
  });

  const list: AdFreeIframeEmbed[] = [
    makeItem(
      'Server 1 · VidSrc HD (Ad-Free)',
      isSeries
        ? `https://vidsrc.su/embed/tv/${encodeURIComponent(id)}/${se}/${ep}`
        : `https://vidsrc.su/embed/movie/${encodeURIComponent(id)}`
    ),
    makeItem(
      'Server 2 · VidFast HD (Ad-Free)',
      isSeries
        ? `https://vidfast.pro/tv/${encodeURIComponent(id)}/${se}/${ep}?autoPlay=true&theme=00e68a`
        : `https://vidfast.pro/movie/${encodeURIComponent(id)}?autoPlay=true&theme=00e68a`
    ),
    makeItem(
      'Server 3 · VidLink HD (Ad-Free)',
      isSeries
        ? `https://vidlink.pro/tv/${encodeURIComponent(id)}/${se}/${ep}?primaryColor=00e68a&autoplay=true`
        : `https://vidlink.pro/movie/${encodeURIComponent(id)}?primaryColor=00e68a&autoplay=true`
    ),
  ];
  return list;
}

// Virtual Micro-Chunk RAM Cache (Stores 768KB Burst Chunk #0 + Parallel 1.5MB Segments #1/#2 + 512KB Tail moov Segment!)
interface VirtualChunkCacheEntry {
  buf: Buffer;
  tailStart: number;
  tailBuf: Buffer | null;
  totalSize: number;
  contentType: string;
  expiresAt: number;
  prefetchingNext?: boolean;
}

const mbStartupChunkCache = new Map<string, VirtualChunkCacheEntry>();
const inFlightStartupPrewarms = new Set<string>();

const VIRTUAL_CHUNK_0_BYTES = 512 * 1024; // 512KB fast first segment (~50ms transfer) for instant frame decode with low RAM
const VIRTUAL_SEGMENT_1_END = 2304 * 1024; // Up to 2.25MB (Segment #1)
const VIRTUAL_SEGMENT_2_END = 3840 * 1024; // Up to 3.75MB (Segment #2)
const VIRTUAL_TAIL_BYTES = 256 * 1024; // Last 256KB of MP4 for 0ms end-of-file moov atom lookup

const mbCdnHttpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 30_000,
  maxSockets: 64,
  maxFreeSockets: 16,
});
const mbCdnHttpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 30_000,
  maxSockets: 64,
  maxFreeSockets: 16,
});

function openMovieBoxCdnStream(
  rawUrl: string,
  method: string,
  headers: Record<string, string>,
  timeoutMs = 6000,
  redirectDepth = 0
): Promise<http.IncomingMessage> {
  return new Promise((resolve, reject) => {
    if (redirectDepth > 4) {
      reject(new Error('Too many CDN redirects'));
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch (e) {
      reject(e);
      return;
    }
    const isHttps = parsed.protocol === 'https:';
    const client = isHttps ? https : http;
    const req = client.request(
      parsed,
      {
        method,
        headers,
        agent: isHttps ? mbCdnHttpsAgent : mbCdnHttpAgent,
        family: 4,
        timeout: timeoutMs,
      },
      (res) => {
        const status = res.statusCode || 0;
        const loc = res.headers.location;
        if ((status === 301 || status === 302 || status === 303 || status === 307 || status === 308) && loc) {
          res.resume();
          const nextUrl = new URL(loc, parsed).toString();
          openMovieBoxCdnStream(nextUrl, method, headers, timeoutMs, redirectDepth + 1)
            .then(resolve)
            .catch(reject);
          return;
        }
        resolve(res);
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('CDN socket timeout'));
    });
    req.on('error', reject);
    req.end();
  });
}

async function fetchCdnByteRangeBuffer(
  targetUrl: string,
  startByte: number,
  endByte: number,
  timeoutMs = 3500
): Promise<{ buf: Buffer; totalSize: number; contentType: string } | null> {
  if (endByte < startByte || startByte < 0) return null;
  const maxLen = endByte - startByte + 1;
  const isMlbdHost = /workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(targetUrl);
  try {
    const res = await openMovieBoxCdnStream(
      targetUrl,
      'GET',
      {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Referer: isMlbdHost ? `${activeMovieLinkBdOrigin}/` : 'https://movie-box.co/',
        Origin: isMlbdHost ? activeMovieLinkBdOrigin : 'https://movie-box.co',
        Range: `bytes=${startByte}-${endByte}`,
        Accept: '*/*',
      },
      timeoutMs
    );
    if (res.statusCode === 200 || res.statusCode === 206) {
      const contentRange = String(res.headers['content-range'] || '');
      const totalMatch = contentRange.match(/\/(\d+)$/);
      const totalSize = totalMatch ? parseInt(totalMatch[1], 10) : 0;
      const rawCt = String(res.headers['content-type'] || 'video/mp4');
      if (/text\/html|application\/xhtml/i.test(rawCt)) {
        res.destroy();
        return null;
      }
      const isMkv = /matroska|octet-stream/i.test(rawCt) || /\.mkv(\?|$)/i.test(targetUrl);
      const contentType = isMkv ? 'video/webm' : rawCt;
      const chunks: Buffer[] = [];
      let len = 0;
      for await (const chunk of res) {
        const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        chunks.push(b);
        len += b.length;
        if (len >= maxLen) break;
      }
      res.destroy();
      if (len > 0) {
        return {
          buf: Buffer.concat(chunks, Math.min(len, maxLen)),
          totalSize,
          contentType,
        };
      }
    } else {
      res.resume();
    }
  } catch {
    // ignore range fetch error
  }
  return null;
}

function prefetchParallelVirtualSegments(targetUrl: string, entry: VirtualChunkCacheEntry): void {
  if (entry.prefetchingNext || entry.tailBuf || entry.totalSize <= VIRTUAL_CHUNK_0_BYTES + VIRTUAL_TAIL_BYTES) return;
  entry.prefetchingNext = true;

  const totalSize = entry.totalSize;
  const tailStart = Math.max(entry.buf.length, totalSize - VIRTUAL_TAIL_BYTES);

  // Only prefetch the MP4 tail moov atom (512KB) in background so playback never competes with heavy prefetch downloads!
  void (async () => {
    try {
      const tailRes = await fetchCdnByteRangeBuffer(targetUrl, tailStart, totalSize - 1, 3000);
      if (tailRes && tailRes.buf.length > 0) {
        entry.tailStart = tailStart;
        entry.tailBuf = tailRes.buf;
      }
    } catch {
      // ignore background tail prefetch failure
    } finally {
      entry.prefetchingNext = false;
    }
  })();
}

function prewarmMovieBoxStartupChunk(targetUrl: string): void {
  if (!targetUrl || !targetUrl.startsWith('http') || /\.m3u8(\?|$)/i.test(targetUrl)) return;
  const existing = mbStartupChunkCache.get(targetUrl);
  if (existing && existing.expiresAt > Date.now()) {
    prefetchParallelVirtualSegments(targetUrl, existing);
    return;
  }
  if (inFlightStartupPrewarms.has(targetUrl)) return;
  inFlightStartupPrewarms.add(targetUrl);

  (async () => {
    try {
      const chunk0 = await fetchCdnByteRangeBuffer(targetUrl, 0, VIRTUAL_CHUNK_0_BYTES - 1, 4500);
      if (chunk0 && chunk0.buf.length > 32768 && chunk0.totalSize > 0) {
        if (mbStartupChunkCache.size >= 10) {
          const oldest = mbStartupChunkCache.keys().next().value;
          if (oldest) mbStartupChunkCache.delete(oldest);
        }
        const entry: VirtualChunkCacheEntry = {
          buf: chunk0.buf,
          tailStart: Math.max(chunk0.buf.length, chunk0.totalSize - VIRTUAL_TAIL_BYTES),
          tailBuf: null,
          totalSize: chunk0.totalSize,
          contentType: chunk0.contentType,
          expiresAt: Date.now() + 8 * 60_000,
        };
        mbStartupChunkCache.set(targetUrl, entry);
        prefetchParallelVirtualSegments(targetUrl, entry);
      }
    } catch {
      // ignore background prewarm failure
    } finally {
      inFlightStartupPrewarms.delete(targetUrl);
    }
  })();
}

const mbPlayStreamCache = new Map<
  string,
  { sources: StreamSource[]; buttons: DirectDownloadButton[]; streamId?: string; expiresAt: number }
>();

const inFlightMbPlayStreams = new Map<
  string,
  Promise<{ sources: StreamSource[]; buttons: DirectDownloadButton[]; streamId?: string }>
>();

const mbCaptionCache = new Map<
  string,
  {
    captions: Array<{ id: string; lan: string; lanName: string; url: string; delay: number }>;
    expiresAt: number;
  }
>();

const mbSrtTextCache = new Map<string, { text: string; expiresAt: number }>();

async function fetchMovieBoxPlayStreams(
  subjectId: string,
  detailPath: string,
  seasonNum: number,
  epNum: number,
  title: string,
  language: string,
  fallbackVideoUrl = ''
): Promise<{ sources: StreamSource[]; buttons: DirectDownloadButton[]; streamId?: string }> {
  const playCacheKey = `${subjectId}::s${seasonNum}::e${epNum}`;
  const cachedPlay = mbPlayStreamCache.get(playCacheKey);
  if (cachedPlay && cachedPlay.expiresAt > Date.now() && cachedPlay.sources.length > 0) {
    return {
      sources: cachedPlay.sources,
      buttons: cachedPlay.buttons,
      streamId: cachedPlay.streamId,
    };
  }

  const existingInFlight = inFlightMbPlayStreams.get(playCacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const promise = (async () => {

  // Guard: fallbackVideoUrl must be an actual http(s) media URL (never a cookie or non-URL string)
  const safeFallbackVideoUrl = /^https?:\/\//i.test(String(fallbackVideoUrl || '').trim())
    ? String(fallbackVideoUrl).trim()
    : '';

  // Try fast MovieBox origins with automatic failover so stream URLs resolve reliably
  const token = cachedMovieBoxToken || (await getMovieBoxBearerToken());
  let streams: any[] = [];

  try {
    const fetchFromOrigin = async (
      origin: string,
      timeoutMs: number
    ): Promise<{ streams: any[]; authoritativeEmpty: boolean }> => {
      const playUrl = `${origin}/wefeed-h5api-bff/subject/play?subjectId=${encodeURIComponent(
        subjectId
      )}&se=${seasonNum}&ep=${epNum}&detailPath=${encodeURIComponent(detailPath)}&streamSignType=1`;

      const headers: Record<string, string> = {
        Accept: 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Referer: `https://movie-box.co/movies/${detailPath}?id=${subjectId}`,
        ...MOVIEBOX_BD_GEO_HEADERS,
        'X-Vip-Restrict': '0',
        'X-No-High-Risk-Restrict': '1',
        'X-Request-Lang': 'en',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      } else {
        headers['X-Client-Token'] = generateMovieBoxClientToken();
      }

      const res = await fetch(playUrl, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`play http ${res.status}`);
      const json = (await res.json()) as any;
      if (Array.isArray(json?.data?.streams) && json.data.streams.length > 0) {
        return { streams: json.data.streams, authoritativeEmpty: false };
      }
      // Clean code=0 empty response from primary API means this se/ep genuinely has no streams — do not stall 3 more mirrors!
      return { streams: [], authoritativeEmpty: json?.code === 0 };
    };

    // Fast path: hit primary edge first (normally ~150-300ms). Only race backup mirrors in parallel on network/HTTP failure!
    let primaryFailed = false;
    try {
      const primary = await fetchFromOrigin(MOVIEBOX_FALLBACK_API_ORIGIN, 2400);
      if (primary.streams.length > 0) {
        streams = primary.streams;
      } else if (!primary.authoritativeEmpty) {
        primaryFailed = true;
      }
    } catch {
      primaryFailed = true;
    }

    if (streams.length === 0 && primaryFailed) {
      const backupOrigins = [MOVIEBOX_ORIGIN, 'https://movie-box.co', 'https://themoviebox.xyz'];
      try {
        streams = await Promise.any(
          backupOrigins.map(async (orig) => {
            const r = await fetchFromOrigin(orig, 2600);
            if (r.streams.length > 0) return r.streams;
            throw new Error('empty backup');
          })
        );
      } catch {
        streams = [];
      }
    }
  } catch {
    streams = [];
  }

  const sources: StreamSource[] = [];
  const buttons: DirectDownloadButton[] = [];
  const fbParam = safeFallbackVideoUrl
    ? `&fb=${encodeGatewayToken(safeFallbackVideoUrl)}`
    : '';
  const rawUrlBySourceId = new Map<string, string>();

  for (let i = 0; i < streams.length; i++) {
    const st = streams[i];
    if (!st?.url) continue;
    const rawStreamUrl = String(st.url).trim();
    const resNum = parseInt(String(st.resolutions || '720'), 10) || 720;
    const sizeBytes = Number(st.size) || 0;
    const sizeMb = sizeBytes > 0 ? `${(sizeBytes / (1024 * 1024)).toFixed(0)} MB` : 'Full HD';
    const encStreamToken = encodeGatewayToken(rawStreamUrl);
    const proxiedStreamUrl = `/api/mb-stream.mp4?t=${encStreamToken}${fbParam}`;
    const proxiedDlUrl = `/api/mb-stream.mp4?t=${encStreamToken}&dl=1&name=${encodeURIComponent(
      `${title.replace(/[^a-zA-Z0-9_-]+/g, '_')}_${resNum}p.mp4`
    )}`;
    const srcId = `mb-stream-${subjectId}-s${seasonNum}-e${epNum}-${resNum}p-${i}`;
    rawUrlBySourceId.set(srcId, rawStreamUrl);

    sources.push({
      id: srcId,
      quality: resNum,
      qualityLabel: `${resNum}p ${resNum <= 480 ? 'Fast Instant' : 'Full HD'} (CinePulse Direct)`,
      audio: language,
      audioLanguages: [language],
      provider: `CinePulse HD ${resNum}p`,
      url: proxiedStreamUrl,
      downloadUrl: proxiedDlUrl,
      type: 'mp4',
      name: `${title} (${resNum}p MP4 • ${sizeMb})`,
    });

    buttons.push({
      label: `CinePulse Direct Download ${resNum}p MP4 (${sizeMb})`,
      url: proxiedDlUrl,
      quality: `${resNum}p`,
      size: sizeMb,
    });
  }

  if (sources.length === 0 && safeFallbackVideoUrl) {
    const encFallbackToken = encodeGatewayToken(safeFallbackVideoUrl);
    const proxiedStreamUrl = `/api/mb-stream.mp4?t=${encFallbackToken}`;
    const proxiedDlUrl = `/api/mb-stream.mp4?t=${encFallbackToken}&dl=1&name=${encodeURIComponent(
      `${title.replace(/[^a-zA-Z0-9_-]+/g, '_')}_HD.mp4`
    )}`;
    sources.push({
      id: `mb-stream-direct-${subjectId}`,
      quality: 720,
      qualityLabel: '720p HD (CinePulse Direct)',
      audio: language,
      audioLanguages: [language],
      provider: 'CinePulse HD 720p',
      url: proxiedStreamUrl,
      downloadUrl: proxiedDlUrl,
      type: 'mp4',
      name: `${title} (HD MP4)`,
    });
    buttons.push({
      label: 'CinePulse Direct Download HD MP4',
      url: proxiedDlUrl,
      quality: '720p',
      size: 'HD MP4',
    });
  }

  // Prioritize fast-start 480p / 360p first so playback begins in < 0.3s without waiting on 1.5GB+ HD files!
  sources.sort((a, b) => {
    const rank = (s: StreamSource) => {
      const szMatch = (s.name || '').match(/(\d+)\s*MB/i);
      const szMb = szMatch ? parseInt(szMatch[1], 10) : 0;
      if (s.quality === 480) return 108;
      if (s.quality === 360) return 107;
      if (s.quality === 720) return szMb > 220 ? 98 : 104;
      if (s.quality === 1080) return szMb > 320 ? 85 : 96;
      return s.quality;
    };
    return rank(b) - rank(a);
  });
  buttons.sort((a, b) => parseInt(b.quality, 10) - parseInt(a.quality, 10));

  const resolvedStreamId = String(
    streams.find((st) => st?.id)?.id || ''
  ).trim();
  if (sources.length > 0) {
    // Keep Render RAM & bandwidth at ZERO proactive video load — stream directly via upstream CDN or on-demand passthrough!
    pruneCacheMap(mbPlayStreamCache, 50);
    mbPlayStreamCache.set(playCacheKey, {
      sources,
      buttons,
      streamId: resolvedStreamId,
      expiresAt: Date.now() + 10 * 60_000,
    });
  }
  return { sources, buttons, streamId: resolvedStreamId };
  })();

  inFlightMbPlayStreams.set(playCacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightMbPlayStreams.delete(playCacheKey);
  }
}

async function fetchMovieBoxOfficialCaptions(
  subjectId: string,
  detailPath: string,
  seasonNum = 0,
  epNum = 0,
  explicitStreamId = ''
): Promise<Array<{ id: string; lan: string; lanName: string; url: string; delay: number }>> {
  if (!subjectId) return [];
  const capCacheKey = `${subjectId}::s${seasonNum}::e${epNum}`;
  const cached = mbCaptionCache.get(capCacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.captions;
  }

  let streamId = explicitStreamId.trim();
  if (!streamId) {
    const cachedPlay =
      mbPlayStreamCache.get(`${subjectId}::s${seasonNum}::e${epNum}`) ||
      mbPlayStreamCache.get(`${subjectId}::s0::e0`) ||
      mbPlayStreamCache.get(`${subjectId}::s1::e1`);
    if (cachedPlay?.streamId) {
      streamId = cachedPlay.streamId;
    }
  }

  const token = cachedMovieBoxToken || (await getMovieBoxBearerToken());
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    Referer: `${MOVIEBOX_ORIGIN}/movies/${detailPath || 'movie'}?id=${subjectId}`,
    'X-Client-Info': JSON.stringify({ timezone: 'Asia/Dhaka' }),
    'X-Vip-Restrict': '0',
    'X-No-High-Risk-Restrict': '1',
    'X-Request-Lang': 'en',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers['X-Client-Token'] = generateMovieBoxClientToken();
  }

  // If streamId was not in RAM cache yet, resolve it quickly from /subject/play
  if (!streamId) {
    const tryCoords =
      seasonNum > 0 || epNum > 0
        ? [
            { se: seasonNum, ep: epNum },
            { se: 0, ep: 0 },
          ]
        : [
            { se: 0, ep: 0 },
            { se: 1, ep: 1 },
          ];
    for (const coord of tryCoords) {
      try {
        const playRes = await fetchMovieBoxPlayStreams(
          subjectId,
          detailPath || 'movie',
          coord.se,
          coord.ep,
          detailPath || 'Movie',
          'Original Audio',
          ''
        );
        if (playRes.streamId) {
          streamId = playRes.streamId;
          break;
        }
      } catch {
        // ignore
      }
    }
  }

  const captionOrigins = [MOVIEBOX_FALLBACK_API_ORIGIN, MOVIEBOX_ORIGIN];
  const fetchRawCaptionsForStream = async (
    subjId: string,
    detPath: string,
    strmId: string
  ): Promise<any[]> => {
    if (!subjId || !strmId) return [];
    try {
      return await Promise.any(
        captionOrigins.map(async (origin) => {
          const capUrl = `${origin}/wefeed-h5api-bff/subject/caption?format=MP4&id=${encodeURIComponent(
            strmId
          )}&subjectId=${encodeURIComponent(subjId)}&detailPath=${encodeURIComponent(
            detPath || 'movie'
          )}`;
          const r = await fetch(capUrl, { headers, signal: AbortSignal.timeout(2500) });
          if (!r.ok) throw new Error('caption http error');
          const j = (await r.json()) as any;
          const list = j?.data?.captions;
          if (Array.isArray(list) && list.length > 0) return list;
          throw new Error('empty captions');
        })
      );
    } catch {
      return [];
    }
  };

  let rawCaptions: any[] = [];
  if (streamId) {
    rawCaptions = await fetchRawCaptionsForStream(subjectId, detailPath || 'movie', streamId);
  }

  const hasBanglaCaption = (list: any[]) =>
    list.some((c) => {
      const l = `${c?.lan || ''} ${c?.lanName || ''}`.toLowerCase();
      return l.includes('bn') || l.includes('ben') || l.includes('bangla') || l.includes('bengali') || l.includes('বাংলা');
    });

  // If this specific dub/subjectId is missing official Bangla captions, check sibling dubs of the same movie/series!
  if (!hasBanglaCaption(rawCaptions)) {
    const siblingCandidates: Array<{ id: string; slug: string }> = [];
    const seenSibIds = new Set<string>([subjectId]);

    // 1. Check detailCache for already-discovered sibling dubs
    for (const [, detEntry] of detailCache.entries()) {
      const dubs = detEntry?.data?.dubs || [];
      if (
        detEntry?.data?.url?.includes(subjectId) ||
        dubs.some((d) => String(d.path || '').includes(subjectId))
      ) {
        for (const d of dubs) {
          const p = String(d.path || '').replace(/^\/mb\//, '').split('/').filter(Boolean);
          if (p[0] && !seenSibIds.has(p[0])) {
            seenSibIds.add(p[0]);
            siblingCandidates.push({ id: p[0], slug: p[1] || detailPath || 'movie' });
          }
        }
      }
    }

    // 2. Also search MovieBox by base title from detailPath if we have fewer than 3 sibling candidates
    if (siblingCandidates.length < 3 && detailPath && detailPath !== 'movie') {
      const baseKeyword = detailPath
        .replace(/-[a-zA-Z0-9]{8,}$/, '')
        .replace(/-(hindi|english|bangla|bengali|tamil|telugu|malayalam|arabic|urdu|dub|dubbed)\b/gi, '')
        .replace(/-/g, ' ')
        .trim();
      if (baseKeyword.length >= 2) {
        try {
          const srchRes = await fetch(
            `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`,
            {
              method: 'POST',
              headers: { ...headers, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                keyword: baseKeyword,
                page: 1,
                perPage: 10,
                subjectType: 0,
              }),
              signal: AbortSignal.timeout(1600),
            }
          );
          if (srchRes.ok) {
            const srchJson = (await srchRes.json()) as any;
            const items = Array.isArray(srchJson?.data?.items) ? srchJson.data.items : [];
            for (const it of items) {
              const sibId = String(it?.subjectId || '').trim();
              const sibSlug = String(it?.detailPath || '').trim();
              const itBase = extractBaseSeriesTitle(String(it?.title || '')).toLowerCase();
              if (
                sibId &&
                !seenSibIds.has(sibId) &&
                (itBase === baseKeyword.toLowerCase() ||
                  sibSlug.toLowerCase().startsWith(baseKeyword.toLowerCase().replace(/\s+/g, '-')))
              ) {
                seenSibIds.add(sibId);
                siblingCandidates.push({ id: sibId, slug: sibSlug || detailPath });
              }
            }
          }
        } catch {
          // ignore search error
        }
      }
    }

    if (siblingCandidates.length > 0) {
      const sibLists = await Promise.all(
        siblingCandidates.slice(0, 3).map(async (sib) => {
          try {
            const cachedSibPlay =
              mbPlayStreamCache.get(`${sib.id}::s${seasonNum}::e${epNum}`) ||
              mbPlayStreamCache.get(`${sib.id}::s0::e0`) ||
              mbPlayStreamCache.get(`${sib.id}::s1::e1`);
            let sibStreamId = cachedSibPlay?.streamId || '';
            if (!sibStreamId) {
              const playRes = await fetchMovieBoxPlayStreams(
                sib.id,
                sib.slug,
                seasonNum,
                epNum,
                sib.slug,
                'Original Audio',
                ''
              );
              sibStreamId = playRes.streamId || '';
              if (!sibStreamId && (seasonNum !== 0 || epNum !== 0)) {
                const fbPlay = await fetchMovieBoxPlayStreams(
                  sib.id,
                  sib.slug,
                  0,
                  0,
                  sib.slug,
                  'Original Audio',
                  ''
                );
                sibStreamId = fbPlay.streamId || '';
              }
            }
            if (!sibStreamId) return [];
            return await fetchRawCaptionsForStream(sib.id, sib.slug, sibStreamId);
          } catch {
            return [];
          }
        })
      );
      for (const list of sibLists) {
        if (Array.isArray(list) && list.length > 0) {
          rawCaptions.push(...list);
        }
      }
    }
  }

  const allMapped: Array<{ id: string; lan: string; lanName: string; url: string; delay: number }> = [];
  const seenUrls = new Set<string>();
  for (const c of rawCaptions) {
    const rawUrl = String(c?.url || '').trim();
    if (!rawUrl || !rawUrl.startsWith('http') || seenUrls.has(rawUrl)) continue;
    seenUrls.add(rawUrl);
    allMapped.push({
      id: String(c?.id || allMapped.length + 1),
      lan: String(c?.lan || 'en').toLowerCase().trim(),
      lanName: String(c?.lanName || c?.lan || 'English').trim(),
      url: `/api/mb-subtitle-srt?t=${encodeGatewayToken(rawUrl)}`,
      delay: Number(c?.delay || 0) || 0,
    });
  }

  // Keep ONLY Official Bangla (বাংলা) and Official English (English) as requested
  const banglaCap = allMapped.find((x) => {
    const l = `${x.lan} ${x.lanName}`.toLowerCase();
    return l.includes('bn') || l.includes('ben') || l.includes('bangla') || l.includes('bengali') || l.includes('বাংলা');
  });
  const englishCap = allMapped.find((x) => {
    const l = `${x.lan} ${x.lanName}`.toLowerCase();
    return l.startsWith('en') || l.includes('english');
  });

  const mapped: Array<{ id: string; lan: string; lanName: string; url: string; delay: number }> = [];
  if (banglaCap) {
    mapped.push({
      ...banglaCap,
      lan: 'bn',
      lanName: 'বাংলা',
    });
  }
  if (englishCap) {
    mapped.push({
      ...englishCap,
      lan: 'en',
      lanName: 'English',
    });
  }
  if (mapped.length === 0 && allMapped.length > 0) {
    mapped.push(allMapped[0]);
  }

  if (mapped.length > 0) {
    pruneCacheMap(mbCaptionCache, 40);
    mbCaptionCache.set(capCacheKey, {
      captions: mapped,
      expiresAt: Date.now() + 30 * 60_000,
    });
  }

  return mapped;
}

async function fetchMovieBoxDetail(rawPath: string): Promise<MovieDetailData> {
  // rawPath format: /mb/<subjectId>/<detailSlug>
  const parts = rawPath.replace(/^\/mb\//, '').split('/').filter(Boolean);
  let subjectId = parts[0] || '';
  let fallbackSlug = parts[1] || 'movie';

  // Auto-upgrade known partial stub IDs to their full S1-S2 MovieBox subject IDs
  const STUB_UPGRADE_MAP: Record<string, { subjectId: string; slug: string }> = {
    '9162827393101350104': {
      subjectId: '7459884463091499088',
      slug: 'black-clover-english-4Q7h8lHl4T8',
    },
  };
  if (STUB_UPGRADE_MAP[subjectId]) {
    subjectId = STUB_UPGRADE_MAP[subjectId].subjectId;
    fallbackSlug = STUB_UPGRADE_MAP[subjectId]?.slug || fallbackSlug;
  }

  const token = cachedMovieBoxToken || (await getMovieBoxBearerToken());
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    Referer: 'https://movie-box.co/?utm_source=mb_app_inner_btmtip',
    'X-Client-Info': JSON.stringify({ timezone: 'Asia/Dhaka' }),
    'X-Vip-Restrict': '0',
    'X-No-High-Risk-Restrict': '1',
    'X-Request-Lang': 'en',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers['X-Client-Token'] = generateMovieBoxClientToken();
  }

  // Look up any cached subject from home operatingList in case /detail returns 404 (e.g. Black Clover 3380137095141441488)
  let cachedHomeSubj: any = null;
  for (const sec of cachedMovieBoxHomeSections) {
    const found = (sec.subjects || []).find(
      (s: any) => String(s?.subjectId || s?.subject?.subjectId || '') === subjectId
    );
    if (found) {
      cachedHomeSubj = found?.subject || found;
      break;
    }
  }

  let exactSlug = String(cachedHomeSubj?.detailPath || fallbackSlug).trim();

  // Official MovieBox uses detailPath=${exactSlug}; race moviebox.ph Nuxt SSR (which bypasses webHighRisk 404s and returns all 17+ dubs & seasons) alongside h5-api.aoneroom.com
  const fetchNuxtDetailFromMovieBoxPh = async (slugToFetch: string, idToFetch: string) => {
    const nuxtUrl = `https://moviebox.ph/movies/${encodeURIComponent(slugToFetch)}?id=${encodeURIComponent(idToFetch)}`;
    const r = await fetch(nuxtUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8,hi;q=0.7',
      },
      signal: AbortSignal.timeout(4200),
    });
    if (!r.ok) throw new Error('nuxt detail not ok');
    const html = await r.text();
    const parsed = extractMovieBoxNuxtDetail(html);
    if (parsed?.data?.subject) return parsed;
    throw new Error('empty nuxt subject');
  };

  const detailPromise = Promise.any([
    fetchNuxtDetailFromMovieBoxPh(exactSlug, subjectId),
    ...[
      `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/detail?detailPath=${encodeURIComponent(exactSlug)}`,
      `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/detail?detailPath=${encodeURIComponent(exactSlug)}&subjectId=${encodeURIComponent(subjectId)}`,
      `${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/detail?subjectId=${encodeURIComponent(subjectId)}`,
    ].map(async (url) => {
      const detRes = await fetch(url, { headers, signal: AbortSignal.timeout(2500) });
      if (!detRes.ok) throw new Error('detail not ok');
      const j = await detRes.json();
      if (j?.data?.subject) return j;
      throw new Error('empty subject');
    }),
  ]).catch(() => null);

  // Helper to format clean human title from slug when /detail is geo-restricted on US server IP
  const formatSlugToTitle = (slug: string): string => {
    const withoutHash = slug.replace(/-[a-zA-Z0-9]{8,}$/, '');
    const words = withoutHash.split('-').filter(Boolean);
    return words
      .map((w) => {
        if (/^(english|hindi|bangla|bengali|tamil|telugu|malayalam|arabic)$/i.test(w)) {
          return `[${w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()}]`;
        }
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join(' ');
  };

  const earlyBaseTitle = extractBaseSeriesTitle(
    String(cachedHomeSubj?.title || formatSlugToTitle(fallbackSlug))
  )
    .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
    .replace(/\b(19|20)\d{2}\b/g, '')
    .trim();

  const siblingSearchPromise =
    earlyBaseTitle.length >= 2
      ? fetch(`${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keyword: earlyBaseTitle,
            page: 1,
            perPage: 20,
            subjectType: 0,
          }),
          signal: AbortSignal.timeout(550),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);

  const isBlackCloverSlug = /black-clover/i.test(exactSlug);
  let [detJson, parallelMovieStreams, parallelEp1Streams, parallelEp2Streams, earlySearchJson] =
    await Promise.all([
      detailPromise,
      fetchMovieBoxPlayStreams(subjectId, exactSlug, 0, 0, exactSlug, 'Original Audio', ''),
      fetchMovieBoxPlayStreams(subjectId, exactSlug, 1, 1, exactSlug, 'Original Audio', ''),
      isBlackCloverSlug
        ? fetchMovieBoxPlayStreams(subjectId, exactSlug, 2, 1, exactSlug, 'Original Audio', '')
        : Promise.resolve({ sources: [] as StreamSource[], buttons: [] as DirectDownloadButton[] }),
      siblingSearchPromise,
    ]);

  // If exactSlug was missing its MovieBox hash and detJson failed, recover exact detailPath from earlySearchJson without overwriting subjectId!
  if (!detJson?.data?.subject && Array.isArray((earlySearchJson as any)?.data?.items)) {
    const exactMatchFromSearch = (earlySearchJson as any).data.items.find(
      (it: any) => String(it?.subjectId || '') === subjectId
    );
    if (exactMatchFromSearch?.detailPath) {
      detJson = await fetchNuxtDetailFromMovieBoxPh(
        String(exactMatchFromSearch.detailPath),
        subjectId
      ).catch(() => null);
    } else {
      const siblingMatch = (earlySearchJson as any).data.items.find((it: any) => {
        const b = extractBaseSeriesTitle(String(it?.title || ''))
          .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
          .replace(/\b(19|20)\d{2}\b/g, '')
          .trim()
          .toLowerCase();
        return b === earlyBaseTitle.toLowerCase();
      });
      if (siblingMatch?.detailPath) {
        const siblingNuxt = await fetchNuxtDetailFromMovieBoxPh(
          String(siblingMatch.detailPath),
          String(siblingMatch.subjectId || subjectId)
        ).catch(() => null);
        const matchingDub = Array.isArray(siblingNuxt?.data?.subject?.dubs)
          ? siblingNuxt.data.subject.dubs.find(
              (d: any) => String(d?.subjectId || '') === subjectId
            )
          : null;
        if (matchingDub?.detailPath) {
          detJson = await fetchNuxtDetailFromMovieBoxPh(
            String(matchingDub.detailPath),
            subjectId
          ).catch(() => null);
        }
      }
    }
  }

  let subject = detJson?.data?.subject || cachedHomeSubj || {
    subjectId,
    title: formatSlugToTitle(fallbackSlug),
    detailPath: exactSlug,
    subjectType: parallelEp1Streams.sources.length > 0 || parallelEp2Streams.sources.length > 0 ? 2 : 1,
    releaseDate: '2017',
    genre: 'Animation, Action, Adventure',
    imdbRatingValue: '8.2',
  };
  const resource = detJson?.data?.resource || {};
  const stars = Array.isArray(detJson?.data?.stars) ? detJson.data.stars : [];

  let title = String(subject.title || 'CinePulse Title').trim();
  let detailPath = String(subject.detailPath || exactSlug).trim();
  let poster = String(subject.cover?.url || '').trim();
  let releaseDate = String(subject.releaseDate || '2026').trim();
  let genre = String(subject.genre || 'Action, Drama').replace(/,/g, ', ');
  let storyline = String(subject.description || '').trim();
  let ratingVal = parseFloat(String(subject.imdbRatingValue || '8.4')) || 8.4;
  let subjectType = Number(subject.subjectType) || 1;
  const trailerMp4Url = String(subject.trailer?.videoAddress?.url || '').trim();
  const uploadedBy = 'CinePulse Official';

  // Auto-discover all sibling language dubs AND multi-season packs (e.g. "Black Clover S1-S2", "Black Clover [Hindi] S1-S2")
  const rawDubs = Array.isArray(subject.dubs)
    ? subject.dubs.map((d: any) => ({ ...d, isOfficialSubjectDub: true }))
    : [];
  const seasonSubjectMap = new Map<number, { subjectId: string; detailPath: string }>();
  const fullPackSiblings: Array<{ subjectId: string; detailPath: string; title: string; lanName: string; item: any }> = [];

  const parseSeasonNumberFromTitle = (rawTitleStr: string): number => {
    // Do NOT treat "S1-S2" or "S1-S4" multi-season packs as a single season!
    if (/\bs\d+\s*-\s*s\d+\b/i.test(String(rawTitleStr || ''))) return 0;
    const m = String(rawTitleStr || '').match(/(?:\bseason\s*|\bs)(\d{1,2})\b/i);
    if (!m) return 0;
    const n = parseInt(m[1], 10);
    return n >= 1 && n <= 30 ? n : 0;
  };

  const currentTitleSeasonNum = parseSeasonNumberFromTitle(title);
  if (currentTitleSeasonNum >= 1) {
    seasonSubjectMap.set(currentTitleSeasonNum, { subjectId, detailPath });
  } else {
    seasonSubjectMap.set(1, { subjectId, detailPath });
  }

  const baseCleanTitle = extractBaseSeriesTitle(title)
    .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
    .replace(/\b(19|20)\d{2}\b/g, '')
    .trim();

  const inspectSiblingSubject = (subObj: any) => {
    const sTitle = String(subObj?.title || '').trim();
    if (!sTitle) return;
    const sType = Number(subObj?.subjectType || 0);
    // Strictly prevent mixing Movie subjects with TV Series subjects of the same title
    if (sType > 0 && ((subjectType === 1) !== (sType === 1))) return;
    const sBase = extractBaseSeriesTitle(sTitle)
      .replace(/\bs\d+\s*-\s*s\d+\b/gi, '')
      .replace(/\b(19|20)\d{2}\b/g, '')
      .trim()
      .toLowerCase();
    if (sBase !== baseCleanTitle.toLowerCase()) return;

    if (Array.isArray(subObj?.dubs)) {
      for (const sd of subObj.dubs) {
        rawDubs.push({ ...sd, isOfficialSubjectDub: true });
      }
    }
    const sId = String(subObj?.subjectId || '').trim();
    const sSlug = String(subObj?.detailPath || detailPath).trim();
    const bracketMatch = sTitle.match(/\[(.*?)\]/);
    const cornerStr = String(subObj?.corner || '').trim();
    const inferredLan = bracketMatch
      ? `${bracketMatch[1].trim()} dub`
      : cornerStr
        ? `${cornerStr} dub`
        : 'Original Audio';
    if (sId) {
      const isMultiSeasonPack = /\bs\d+\s*-\s*s\d+\b/i.test(sTitle);
      if (isMultiSeasonPack) {
        fullPackSiblings.push({
          subjectId: sId,
          detailPath: sSlug,
          title: sTitle,
          lanName: inferredLan,
          item: subObj,
        });
      }
      rawDubs.push({
        subjectId: sId,
        lanName: inferredLan,
        detailPath: sSlug,
        isMultiSeasonPack,
        isOfficialSubjectDub: false,
      });
      const detectedSe = parseSeasonNumberFromTitle(sTitle);
      // Only map another subjectId for a missing season when it belongs to the exact same language/dub family
      const curBracket = (title.match(/\[(.*?)\]/) || [])[1]?.toLowerCase() || '';
      const sibBracket = (bracketMatch || [])[1]?.toLowerCase() || '';
      if (detectedSe >= 1 && !seasonSubjectMap.has(detectedSe) && curBracket === sibBracket) {
        seasonSubjectMap.set(detectedSe, { subjectId: sId, detailPath: sSlug });
      }
    }
  };

  if (baseCleanTitle.length >= 2) {
    for (const sec of cachedMovieBoxHomeSections) {
      for (const s of sec.subjects || []) {
        inspectSiblingSubject(s?.subject || s);
      }
    }
    const earlyItems = Array.isArray((earlySearchJson as any)?.data?.items)
      ? (earlySearchJson as any).data.items
      : [];
    for (const sItem of earlyItems) {
      inspectSiblingSubject(sItem);
    }
    // Only run a follow-up search if /detail failed and early search didn't match the exact title
    if (!detJson?.data?.subject && earlyItems.length === 0) {
      try {
        const sJson = await fetch(`${MOVIEBOX_FALLBACK_API_ORIGIN}/wefeed-h5api-bff/subject/search`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keyword: baseCleanTitle,
            page: 1,
            perPage: 24,
            subjectType: 0,
          }),
          signal: AbortSignal.timeout(1000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        const sItems = Array.isArray((sJson as any)?.data?.items) ? (sJson as any).data.items : [];
        for (const sItem of sItems) {
          inspectSiblingSubject(sItem);
        }
      } catch {
        // ignore search fallback error
      }
    }
  }

  // If current subject was missing metadata (because /detail returned 404 on US IP), enrich from matching search item!
  const matchingSelfFromSearch = fullPackSiblings.find((f) => f.subjectId === subjectId)?.item;
  if (matchingSelfFromSearch && !detJson?.data?.subject) {
    title = String(matchingSelfFromSearch.title || title).replace(/\s*\bS\d+\s*-\s*S\d+\b/gi, '').trim();
    if (!poster && matchingSelfFromSearch.cover?.url) poster = String(matchingSelfFromSearch.cover.url).trim();
    if (matchingSelfFromSearch.releaseDate) releaseDate = String(matchingSelfFromSearch.releaseDate).trim();
    if (matchingSelfFromSearch.genre) genre = String(matchingSelfFromSearch.genre).replace(/,/g, ', ');
    if (matchingSelfFromSearch.description && !storyline) storyline = String(matchingSelfFromSearch.description).trim();
    if (matchingSelfFromSearch.imdbRatingValue) {
      ratingVal = parseFloat(String(matchingSelfFromSearch.imdbRatingValue)) || ratingVal;
    }
    subjectType = Number(matchingSelfFromSearch.subjectType) || subjectType;
  }

  // If the opened subjectId has 0 Season-1 streams (e.g. partial stub) and we found a full S1-S2 pack sibling, upgrade automatically!
  if (parallelEp1Streams.sources.length === 0 && fullPackSiblings.length > 0) {
    const bestPack =
      fullPackSiblings.find((f) =>
        title.toLowerCase().includes('english')
          ? f.lanName.toLowerCase().includes('english')
          : title.toLowerCase().includes('hindi')
            ? f.lanName.toLowerCase().includes('hindi')
            : f.lanName === 'Original Audio'
      ) || fullPackSiblings[0];
    subjectId = bestPack.subjectId;
    detailPath = bestPack.detailPath;
    exactSlug = bestPack.detailPath;
    title = bestPack.title.replace(/\s*\bS\d+\s*-\s*S\d+\b/gi, '').trim();
    if (!poster && bestPack.item?.cover?.url) poster = String(bestPack.item.cover.url).trim();
    subjectType = 2;
    seasonSubjectMap.set(1, { subjectId, detailPath });
    seasonSubjectMap.set(2, { subjectId, detailPath });
    [parallelEp1Streams, parallelEp2Streams] = await Promise.all([
      fetchMovieBoxPlayStreams(subjectId, detailPath, 1, 1, detailPath, bestPack.lanName, ''),
      fetchMovieBoxPlayStreams(subjectId, detailPath, 2, 1, detailPath, bestPack.lanName, ''),
    ]);
  }

  // Prioritize official subject.dubs entries first, then multi-season packs
  rawDubs.sort((a: any, b: any) => {
    const offA = a?.isOfficialSubjectDub ? 1 : 0;
    const offB = b?.isOfficialSubjectDub ? 1 : 0;
    if (offA !== offB) return offB - offA;
    return (b?.isMultiSeasonPack ? 1 : 0) - (a?.isMultiSeasonPack ? 1 : 0);
  });

  const formatDubDisplayLabel = (rawLan: string): string => {
    const trimmed = rawLan.trim();
    if (/^esla\s+dub$/i.test(trimmed)) return 'Spanish (LATAM) dub';
    if (/^ptbr\s+dub$/i.test(trimmed)) return 'Portuguese (BR) dub';
    return trimmed;
  };

  const dubs: MovieDubOption[] = [];
  const seenDubIds = new Set<string>();
  const seenDubLabels = new Set<string>();
  for (const d of rawDubs) {
    const dId = String(d?.subjectId || '').trim();
    const dLabel = formatDubDisplayLabel(String(d?.lanName || ''));
    if (!dId || !dLabel || seenDubIds.has(dId)) continue;
    // Skip duplicate label only if we already added a dub with this exact label (unless it's the active subjectId)
    const labelKey = dLabel.toLowerCase();
    if (seenDubLabels.has(labelKey) && dId !== subjectId) continue;
    seenDubIds.add(dId);
    seenDubLabels.add(labelKey);
    const dSlug = String(d?.detailPath || detailPath).trim();
    dubs.push({
      id: dId,
      label: dLabel,
      lanCode: String(d?.lanCode || '').trim(),
      path: `/mb/${dId}/${dSlug}`,
      active: dId === subjectId,
    });
  }

  // Sort dubs so active dub, Original Audio, Hindi dub, Bangla/Bengali dub, English dub, Tamil/Telugu/Tagalog dubs appear first
  dubs.sort((a, b) => {
    const rank = (opt: MovieDubOption) => {
      if (opt.active) return 100;
      const l = opt.label.toLowerCase();
      if (l.includes('original')) return 96;
      if (l.includes('hindi')) return 94;
      if (l.includes('bengali') || l.includes('bangla')) return 92;
      if (l.includes('english')) return 90;
      if (l.includes('tamil')) return 86;
      if (l.includes('telugu')) return 85;
      if (l.includes('malayalam')) return 84;
      if (l.includes('tagalog')) return 82;
      if (l.includes('indonesian') && l.includes('dub')) return 80;
      if (l.includes('arabic') && l.includes('dub')) return 78;
      if (l.includes('dub')) return 72;
      return 45;
    };
    return rank(b) - rank(a);
  });

  // Determine the exact audio/dub label for this subjectId
  const activeDubObj = dubs.find((d) => d.id === subjectId);
  let language = activeDubObj?.label || '';
  if (!language) {
    if (/\[hindi\]|\bhindi\s*dub/i.test(title)) language = 'Hindi dub';
    else if (/\[bengali\]|\[bangla\]|\bbangla\s*dub/i.test(title)) language = 'Bangla dub';
    else if (/\[english\]|\benglish\s*dub/i.test(title)) language = 'English dub';
    else if (/\[tamil\]/i.test(title)) language = 'Tamil dub';
    else if (/\[telugu\]/i.test(title)) language = 'Telugu dub';
    else if (/\[malayalam\]/i.test(title)) language = 'Malayalam dub';
    else if (/\[arabic\]/i.test(title)) language = 'Arabic dub';
    else if (String(subject.countryName || '').toLowerCase().includes('india')) language = 'Hindi';
    else if (String(subject.countryName || '').toLowerCase().includes('bangladesh')) language = 'Bangla';
    else if (String(subject.countryName || '').toLowerCase().includes('korea')) language = 'Korean';
    else if (String(subject.countryName || '').toLowerCase().includes('japan')) language = 'Original Audio';
    else if (dubs.length > 0) language = dubs[0].label;
    else language = 'Original Audio';
  }

  if (dubs.length === 0) {
    dubs.push({
      id: subjectId,
      label: language,
      path: `/mb/${subjectId}/${detailPath}`,
      active: true,
    });
  } else if (!dubs.some((d) => d.active)) {
    dubs.unshift({
      id: subjectId,
      label: language,
      path: `/mb/${subjectId}/${detailPath}`,
      active: true,
    });
  }

  const cast: CastMember[] = (Array.isArray(subject.staffList) ? subject.staffList : stars)
    .slice(0, 12)
    .map((s: any) => ({
      url: `/search?q=${encodeURIComponent(String(s?.name || ''))}`,
      photo: String(s?.avatarUrl || s?.avatar || ''),
      name: String(s?.name || 'Actor'),
      role: String(s?.character || s?.role || 'Cast'),
    }));

  const screenshots: string[] = [];
  if (subject.stills?.url) screenshots.push(String(subject.stills.url));
  if (subject.trailer?.cover?.url) screenshots.push(String(subject.trailer.cover.url));

  let seasonsList: Array<{ se: number; maxEp: number; allEp?: string }> = Array.isArray(resource.seasons)
    ? [...resource.seasons]
    : [];

  const isMovieType =
    subjectType === 1 &&
    parallelEp1Streams.sources.length === 0 &&
    parallelEp2Streams.sources.length === 0 &&
    (seasonsList.length === 0 || (seasonsList.length === 1 && Number(seasonsList[0]?.se) === 0));

  const episodes: EpisodeItem[] = [];
  let downloadButtons: DirectDownloadButton[] = [];

  if (isMovieType) {
    let sources = parallelMovieStreams.sources;
    let buttons = parallelMovieStreams.buttons;
    if (sources.length === 0 && parallelEp1Streams.sources.length > 0) {
      sources = parallelEp1Streams.sources;
      buttons = parallelEp1Streams.buttons;
    }
    if (sources.length === 0) {
      const fb = await fetchMovieBoxPlayStreams(
        subjectId,
        detailPath,
        0,
        0,
        title,
        language,
        trailerMp4Url
      );
      sources = fb.sources;
      buttons = fb.buttons;
    }
    // Fix up title/language labels on pre-fetched streams
    sources = sources.map((s) => ({
      ...s,
      audio: language,
      audioLanguages: [language],
      name: `${title} (${s.quality}p MP4)`,
    }));

    downloadButtons = buttons;
    if (sources.length > 0) {
      episodes.push({
        id: `mb-movie-${subjectId}`,
        label: 'Full Movie (CinePulse HD)',
        number: 1,
        rangeStart: 1,
        rangeEnd: 1,
        season: null,
        kind: 'movie',
        sources,
      });
    }
  } else {
    // Resolve official multi-season episode counts via Cinemeta (e.g. Black Clover Season 1 = 170 episodes, Season 2 = 5 episodes)
    // whenever /detail is geo-restricted on server IP or returns incomplete season lists!
    let imdbId = '';
    const isBlackClover = baseCleanTitle.toLowerCase() === 'black clover';
    const hasSeasonsFromDetail = seasonsList.length >= 1 && !isBlackClover;
    if (!hasSeasonsFromDetail) {
      try {
        imdbId = await resolveImdbIdForTitle(baseCleanTitle || title, releaseDate, true);
        if (imdbId) {
          const cinemetaSeasons = await resolveCinemetaSeriesSeasons(imdbId);
          if (cinemetaSeasons.length > 0) {
            const mergedSeasonMap = new Map<number, number>();
            for (const sObj of seasonsList) {
              const sNum = Number(sObj?.se) || 1;
              if (sNum > 0) mergedSeasonMap.set(sNum, Math.max(1, Number(sObj?.maxEp) || 1));
            }
            for (const cSeason of cinemetaSeasons) {
              const cSe = Number(cSeason.se) || 1;
              const cMax = Math.max(1, Number(cSeason.maxEp) || 1);
              // Do not add unverified extra seasons from Cinemeta unless verified via MovieBox stream/search or Black Clover
              if (
                cSe >= 2 &&
                !mergedSeasonMap.has(cSe) &&
                !seasonSubjectMap.has(cSe) &&
                !(cSe === 2 && (parallelEp2Streams.sources.length > 0 || isBlackClover))
              ) {
                continue;
              }
              const existingMax = mergedSeasonMap.get(cSe) || 0;
              if (cMax > existingMax) {
                mergedSeasonMap.set(cSe, cMax);
              }
            }
            seasonsList = Array.from(mergedSeasonMap.entries()).map(([se, maxEp]) => ({
              se,
              maxEp,
            }));
          }
        }
      } catch {
        // ignore Cinemeta lookup errors
      }
    }

    if (seasonsList.length === 0 && parallelEp1Streams.sources.length > 0) {
      seasonsList = [{ se: 1, maxEp: subjectType === 2 ? 24 : 1 }];
      if (parallelEp2Streams.sources.length > 0) {
        seasonsList.push({ se: 2, maxEp: 5 });
      }
    }

    // Only add sibling seasons from seasonSubjectMap when resource.seasons was empty or for multi-entry Black Clover
    if (seasonsList.length === 0 || isBlackClover) {
      const knownSeasonNums = new Set(seasonsList.map((s) => Number(s?.se) || 1));
      for (const [seNum] of seasonSubjectMap.entries()) {
        if (seNum > 0 && !knownSeasonNums.has(seNum)) {
          knownSeasonNums.add(seNum);
          seasonsList.push({ se: seNum, maxEp: seNum === 2 ? 5 : 12 });
        }
      }
    }
    if (seasonsList.length === 0) {
      seasonsList = [{ se: 1, maxEp: 12 }];
    }
    seasonsList.sort((a, b) => (Number(a.se) || 1) - (Number(b.se) || 1));

    const parseSeasonEpNums = (sObj: any): number[] => {
      const maxEp = Math.max(1, Number(sObj?.maxEp) || 1);
      const fromAllEp = String(sObj?.allEp || '')
        .split(',')
        .map((x) => parseInt(x.trim(), 10))
        .filter((n) => !Number.isNaN(n) && n > 0);
      return fromAllEp.length >= maxEp
        ? fromAllEp
        : Array.from({ length: maxEp }, (_, idx) => idx + 1);
    };

    const firstSeason = seasonsList[0] || { se: 1, maxEp: 12 };
    const firstSeNum = Number(firstSeason.se) || 1;
    const firstSeasonEpNums = parseSeasonEpNums(firstSeason);
    const firstEpNum = firstSeasonEpNums[0] || 1;

    const preloadedMap = new Map<string, { sources: StreamSource[]; buttons: DirectDownloadButton[] }>();
    let firstEpRes =
      firstSeNum === 1 && firstEpNum === 1 && parallelEp1Streams.sources.length > 0
        ? parallelEp1Streams
        : await fetchMovieBoxPlayStreams(
            subjectId,
            detailPath,
            firstSeNum,
            firstEpNum,
            `${title} S${firstSeNum}E${firstEpNum}`,
            language,
            trailerMp4Url
          );
    firstEpRes = {
      sources: firstEpRes.sources.map((s) => ({
        ...s,
        audio: language,
        audioLanguages: [language],
        name: `${title} - S${firstSeNum}E${firstEpNum} (${s.quality}p MP4)`,
      })),
      buttons: firstEpRes.buttons,
    };
    preloadedMap.set(`${firstSeNum}::${firstEpNum}`, firstEpRes);
    if (parallelEp2Streams.sources.length > 0) {
      preloadedMap.set(`2::1`, {
        sources: parallelEp2Streams.sources.map((s) => ({
          ...s,
          audio: language,
          audioLanguages: [language],
          name: `${title} - S2E1 (${s.quality}p MP4)`,
        })),
        buttons: parallelEp2Streams.buttons,
      });
    }

    const fbParam = trailerMp4Url
      ? `&fb=${encodeGatewayToken(trailerMp4Url)}`
      : '';

    const officialResourceSeasons = new Set<number>(
      (Array.isArray(resource.seasons) ? resource.seasons : [])
        .map((s: any) => Number(s?.se) || 0)
        .filter((n: number) => n > 0)
    );
    for (let sIdx = 0; sIdx < seasonsList.length; sIdx++) {
      const sObj = seasonsList[sIdx];
      const seNum = Number(sObj?.se) || sIdx + 1;
      const epNums = sIdx === 0 ? firstSeasonEpNums : parseSeasonEpNums(sObj);
      // Never route a season owned by this subjectId to another subjectId
      const seasonTarget = officialResourceSeasons.has(seNum)
        ? { subjectId, detailPath }
        : seasonSubjectMap.get(seNum) || { subjectId, detailPath };

      for (const epNum of epNums) {
        const pre = preloadedMap.get(`${seNum}::${epNum}`);
        const embedBackups = buildEmbedBackupSources(imdbId, seNum, epNum, title, language);
        if (pre && pre.sources.length > 0) {
          if (downloadButtons.length === 0) downloadButtons = pre.buttons;
          episodes.push({
            id: `mb-ep-${seasonTarget.subjectId}-s${seNum}-e${epNum}`,
            label: `S${String(seNum).padStart(2, '0')}E${String(epNum).padStart(2, '0')} • Episode ${epNum}`,
            number: epNum,
            rangeStart: epNum,
            rangeEnd: epNum,
            season: seNum,
            kind: 'episode',
            sources: [...pre.sources, ...embedBackups],
          });
        } else {
          const dynamicStreamUrl = `/api/mb-ep-stream.mp4?subjectId=${encodeURIComponent(
            seasonTarget.subjectId
          )}&detailPath=${encodeURIComponent(seasonTarget.detailPath)}&se=${seNum}&ep=${epNum}${fbParam}`;
          episodes.push({
            id: `mb-ep-${seasonTarget.subjectId}-s${seNum}-e${epNum}`,
            label: `S${String(seNum).padStart(2, '0')}E${String(epNum).padStart(2, '0')} • Episode ${epNum}`,
            number: epNum,
            rangeStart: epNum,
            rangeEnd: epNum,
            season: seNum,
            kind: 'episode',
            sources: [
              {
                id: `mb-lazy-${seasonTarget.subjectId}-s${seNum}-e${epNum}-480`,
                quality: 480,
                qualityLabel: '480p Fast (CinePulse Direct)',
                audio: language,
                audioLanguages: [language],
                provider: 'CinePulse HD 480p',
                url: `${dynamicStreamUrl}&q=480`,
                downloadUrl: `${dynamicStreamUrl}&q=480&dl=1`,
                type: 'mp4',
                name: `${title} - S${seNum}E${epNum} (480p)`,
              },
              {
                id: `mb-lazy-${seasonTarget.subjectId}-s${seNum}-e${epNum}-720`,
                quality: 720,
                qualityLabel: '720p HD (CinePulse Direct)',
                audio: language,
                audioLanguages: [language],
                provider: 'CinePulse HD 720p',
                url: `${dynamicStreamUrl}&q=720`,
                downloadUrl: `${dynamicStreamUrl}&q=720&dl=1`,
                type: 'mp4',
                name: `${title} - S${seNum}E${epNum} (720p)`,
              },
              {
                id: `mb-lazy-${seasonTarget.subjectId}-s${seNum}-e${epNum}-1080`,
                quality: 1080,
                qualityLabel: '1080p Full HD (CinePulse Direct)',
                audio: language,
                audioLanguages: [language],
                provider: 'CinePulse HD 1080p',
                url: `${dynamicStreamUrl}&q=1080`,
                downloadUrl: `${dynamicStreamUrl}&q=1080&dl=1`,
                type: 'mp4',
                name: `${title} - S${seNum}E${epNum} (1080p)`,
              },
              ...embedBackups,
            ],
          });
        }
      }
    }
  }

  // Fallback to trailer if a title is upcoming / has no main stream yet
  if (episodes.length === 0 && trailerMp4Url) {
    const trUrl = `/api/mb-stream.mp4?t=${encodeGatewayToken(trailerMp4Url)}`;
    episodes.push({
      id: `mb-trailer-${subjectId}`,
      label: 'Official Preview Stream',
      number: 1,
      rangeStart: 1,
      rangeEnd: 1,
      season: null,
      kind: 'movie',
      sources: [
        {
          id: `mb-trailer-src-${subjectId}`,
          quality: 720,
          qualityLabel: '720p Official Preview',
          audio: language,
          audioLanguages: [language],
          provider: 'CinePulse Preview',
          url: trUrl,
          downloadUrl: trUrl,
          type: 'mp4',
          name: `${title} (Preview)`,
        },
      ],
    });
  }

  return {
    title,
    url: rawPath,
    poster,
    qualityNote: `1080p / 720p / 480p • ${language}`,
    typeBadge: subjectType === 2 ? 'SERIES' : 'MOVIE',
    language,
    quality: '1080p FHD',
    genre,
    resolution: '1080p | 720p | 480p | 360p',
    releaseDate,
    storyline,
    youtubeTrailerId: '',
    screenshots,
    episodes,
    downloadButtons,
    cast,
    dubs,
    uploadedBy,
    communityScore: {
      recommendedPercent: Math.min(99, Math.max(75, Math.round(ratingVal * 10))),
      totalVotes: Number(subject.imdbRatingCount) || 1420,
      verdict: 'CinePulse HD Verified',
    },
  };
}

async function startServer(serverless = false): Promise<express.Express> {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  const PORT = Number(process.env.PORT) || 3000;

  // Per-IP Rate Limiter, Image Cloaking Cache & Anti-Scraping Shield
  const apiRateMap = new Map<string, { count: number; resetAt: number }>();
  const imageProxyCache = new Map<
    string,
    { buf: Buffer; contentType: string; expiresAt: number }
  >();
  let activeApiKeyStore: ZeroBloatApiKeyStore | null = null;

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (process.env.SPACE_HOST || process.env.SPACE_ID) {
      res.setHeader(
        'Content-Security-Policy',
        "frame-ancestors 'self' https://huggingface.co https://*.hf.space"
      );
    } else {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }

    const isUnifiedV1Route = req.path === '/api/v1' || req.path.startsWith('/api/v1/');
    const isAdminApiRoute = req.path.startsWith('/api/admin/');
    const isTelegramRoute = req.path === '/api/telegram/webhook' || req.path.startsWith('/api/telegram/');
    const isDedicatedAuthApi = isUnifiedV1Route || isAdminApiRoute || isTelegramRoute;
    const isOpenCorsMediaRoute =
      req.path.startsWith('/api/mb-stream') ||
      req.path.startsWith('/api/mb-ep-stream') ||
      req.path.startsWith('/api/mb-subtitle-srt') ||
      req.path.startsWith('/api/mb-captions') ||
      req.path.startsWith('/api/ios-hls') ||
      req.path.startsWith('/api/go') ||
      req.path === '/_s/i.jpg' ||
      req.path === '/api/i' ||
      req.path === '/api/health' ||
      req.path === '/ping';

    if (!isUnifiedV1Route) {
      if (isOpenCorsMediaRoute) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Range, If-Range, Authorization, x-api-key, X-App-Package, X-Request-Lang, X-CP-Ts, X-CP-Sig, X-CP-Client'
        );
        res.setHeader(
          'Access-Control-Expose-Headers',
          'Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition'
        );
      } else {
        const origin = String(req.headers.origin || '');
        if (
          origin &&
          (origin.includes('playlive.zeroo.click') ||
            origin.includes('zeroo.click') ||
            origin.includes('chinepulse.71i.site') ||
            origin.includes('71i.site') ||
            origin.includes('localhost') ||
            origin.includes('127.0.0.1') ||
            origin.includes('.run.app') ||
            origin.includes('.onrender.com') ||
            origin.includes('.hf.space') ||
            origin.includes('huggingface.co') ||
            origin.includes('.trycloudflare.com') ||
            origin.includes('.vercel.app'))
        ) {
          res.setHeader('Access-Control-Allow-Origin', origin);
        }
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, HEAD, DELETE, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Range, Authorization, x-api-key, X-App-Package, X-CP-Ts, X-CP-Sig, X-CP-Client'
        );
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }

    // 0a. Cloaked Image Proxy (/_s/i.jpg?k=...) — Hides pbcdnw.aoneroom.com & upstream image domains from Network Log!
    if ((req.path === '/_s/i.jpg' || req.path === '/api/i') && typeof req.query.k === 'string') {
      const targetImgUrl = decodeCloakToken(String(req.query.k || ''));
      if (!targetImgUrl || !/^https?:\/\//i.test(targetImgUrl)) {
        res.status(404).end();
        return;
      }
      const cachedImg = imageProxyCache.get(targetImgUrl);
      if (cachedImg && cachedImg.expiresAt > Date.now()) {
        res.setHeader('Content-Type', cachedImg.contentType);
        res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
        res.send(cachedImg.buf);
        return;
      }
      fetch(targetImgUrl, {
        headers: {
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          Referer: 'https://movie-box.co/',
        },
        signal: AbortSignal.timeout(7000),
      })
        .then(async (r) => {
          if (!r.ok) {
            res.status(r.status).end();
            return;
          }
          const ct = r.headers.get('content-type') || 'image/jpeg';
          const ab = await r.arrayBuffer();
          const buf = Buffer.from(ab);
          if (buf.length > 0 && buf.length < 400_000) {
            pruneCacheMap(imageProxyCache, 40);
            imageProxyCache.set(targetImgUrl, {
              buf,
              contentType: ct,
              expiresAt: Date.now() + 20 * 60_000,
            });
          }
          res.setHeader('Content-Type', ct);
          res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
          res.send(buf);
        })
        .catch(() => {
          if (!res.headersSent) res.status(502).end();
        });
      return;
    }

    // 0b. Uncloak Stealth API (/_s/g?k=...) & Stealth Video Stream (/_s/v.mp4?k=...) Gateways
    if (
      (req.path === '/_s/g' ||
        req.path === '/_s/v.mp4' ||
        req.path === '/api/g' ||
        req.path === '/api/v') &&
      typeof req.query.k === 'string'
    ) {
      const unlockedUrl = decodeCloakToken(String(req.query.k || ''));
      if (unlockedUrl && unlockedUrl.startsWith('/api/')) {
        req.url = unlockedUrl;
        req.originalUrl = unlockedUrl;
        delete (req as any)._parsedUrl;
        const parsedU = new URL(unlockedUrl, 'http://localhost');
        const nextQuery: Record<string, string> = {};
        parsedU.searchParams.forEach((v, k) => {
          nextQuery[k] = v;
        });
        req.query = nextQuery;
      } else {
        res.status(403).json({ ok: false, error: 'Invalid cloaked token' });
        return;
      }
    }

    if (req.path.startsWith('/api/') && !isDedicatedAuthApi) {
      const ua = String(req.headers['user-agent'] || '');
      const clientIp = String(
        req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local'
      )
        .split(',')[0]
        .trim();

      const isStreamOrSubRoute =
        req.path.startsWith('/api/mb-stream') ||
        req.path.startsWith('/api/mb-ep-stream') ||
        req.path.startsWith('/api/mb-subtitle-srt') ||
        req.path.startsWith('/api/go') ||
        req.path.startsWith('/api/ios-hls');

      // Allow licensed external Website / Android APK clients holding a valid API key to use stream/subtitle fallback routes
      const authHeaderRaw = String(req.headers.authorization || '').trim();
      const bearerStreamKey = authHeaderRaw.toLowerCase().startsWith('bearer ') ? authHeaderRaw.slice(7).trim() : '';
      const streamApiKey = isStreamOrSubRoute
        ? String(req.headers['x-api-key'] || req.query.api_key || req.query.apiKey || bearerStreamKey || '').trim()
        : '';
      let isLicensedStreamClient = false;
      if (isStreamOrSubRoute && streamApiKey && activeApiKeyStore) {
        let originHost = '';
        const rawOriginRef = String(req.headers.origin || req.headers.referer || '').trim();
        if (rawOriginRef) {
          try {
            originHost = new URL(rawOriginRef).hostname.toLowerCase();
          } catch {
            originHost = '';
          }
        }
        const appPkg = String(req.headers['x-app-package'] || '').trim();
        isLicensedStreamClient = activeApiKeyStore.isValidKeyQuick(streamApiKey, originHost, appPkg);
        if (isLicensedStreamClient) {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader(
            'Access-Control-Expose-Headers',
            'Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition'
          );
        }
      }

      // 1. Block automated CLI scrapers & bots across internal /api/* routes (exempt /api/health and licensed stream clients)
      if (
        req.path !== '/api/health' &&
        !isLicensedStreamClient &&
        /\b(curl|wget|python|requests|urllib|httpx|aiohttp|scrapy|postman|insomnia|libwww|go-http-client|java\/|okhttp|apache-httpclient|headlesschrome|phantomjs)\b/i.test(
          ua
        )
      ) {
        res.status(403).json({ ok: false, error: 'Access denied by CinePulse Security Shield' });
        return;
      }

      // 2. Anti-hotlinking check on stream routes (block unlicensed third-party sites embedding our streams)
      const referer = String(req.headers.referer || '').toLowerCase();
      if (
        isStreamOrSubRoute &&
        !isLicensedStreamClient &&
        referer &&
        !referer.includes('playlive.zeroo.click') &&
        !referer.includes('zeroo.click') &&
        !referer.includes('chinepulse.71i.site') &&
        !referer.includes('71i.site') &&
        !referer.includes('localhost') &&
        !referer.includes('127.0.0.1') &&
        !referer.includes('.run.app') &&
        !referer.includes('.onrender.com') &&
        !referer.includes('.hf.space') &&
        !referer.includes('huggingface.co') &&
        !referer.includes('.trycloudflare.com') &&
        !referer.includes('.vercel.app') &&
        !referer.includes('aistudio.google.com')
      ) {
        res.status(403).send('Hotlinking prohibited by CinePulse Security Shield');
        return;
      }

      // 3. Per-IP Rate Limiting against automated scraping floods
      if (!isStreamOrSubRoute) {
        const now = Date.now();
        const rl = apiRateMap.get(clientIp);
        if (!rl || now > rl.resetAt) {
          if (apiRateMap.size > 2000) apiRateMap.clear();
          apiRateMap.set(clientIp, { count: 1, resetAt: now + 10_000 });
        } else {
          rl.count++;
          if (rl.count > 140) {
            res.status(429).json({ ok: false, error: 'Too many requests' });
            return;
          }
        }
      }

      // 4. Require signed CinePulse Web Client headers on all JSON API endpoints
      //    and encrypt 100% of JSON responses into {_s:1, n, d} ciphertext!
      const cpSig = String(req.headers['x-cp-sig'] || '').trim();
      const cpTs = String(req.headers['x-cp-ts'] || '').trim();
      const cpClient = String(req.headers['x-cp-client'] || '').trim();

      if (!isStreamOrSubRoute && req.path !== '/api/health') {
        if (!cpSig && cpClient !== 'cp-web-v4') {
          res
            .status(403)
            .json({ ok: false, error: 'Protected by CinePulse Security Shield' });
          return;
        }
        if (cpSig && cpTs) {
          const expectedFull = computeServerShieldSignature(req.originalUrl, cpTs);
          const expectedPath = computeServerShieldSignature(req.path, cpTs);
          if (cpSig !== expectedFull && cpSig !== expectedPath) {
            res.status(403).json({ ok: false, error: 'Invalid CinePulse security signature' });
            return;
          }
        }
        const origJson = res.json.bind(res);
        res.json = ((body: any) => {
          if (body && typeof body === 'object' && body._s !== 1) {
            return origJson(encryptServerApiPayload(body));
          }
          return origJson(body);
        }) as any;
      }
    }

    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // Pre-warm & auto-sync MovieBox + MovieLinkBD in background
  const syncLiveCategories = async () => {
    void discoverActiveMovieLinkBdOrigin(false).catch(() => {});
    const warmPaths = [
      '/',
      '/mostwatch/7d',
      '/type/movies',
      '/type/series',
      '/anime',
      '/language/bangla',
      '/bollywood',
      '/southIndian',
      '/language/english',
      '/category/anime-hindi',
      '/drama',
      '/category/short-tv',
      '/category/western-tv',
    ];
    for (const wp of warmPaths) {
      try {
        const cacheKey = `${wp}::page=1::q=::node=auto`;
        const [mbRes, mlRes] = await Promise.allSettled([
          fetchMovieBoxCatalog(wp, 1, ''),
          fetchMovieLinkBdCatalog(wp, 1, ''),
        ]);
        const mbItems = mbRes.status === 'fulfilled' ? mbRes.value.items : [];
        const mlItems = mlRes.status === 'fulfilled' ? mlRes.value.items : [];
        const mbMaxPage = mbRes.status === 'fulfilled' ? mbRes.value.maxPage : 2500;
        const mlMaxPage = mlRes.status === 'fulfilled' ? mlRes.value.maxPage : 520;
        const preferMlFirst = wp.includes('bangla') || wp.includes('adult18');
        const combined = mergeCatalogItems(mbItems, mlItems, preferMlFirst).slice(0, 60);
        const mergedItems =
          wp === '/' ? sortItemsByHotAndHype(combined) : normalizeMovieCardList(combined);

        if (mergedItems.length > 0) {
          const entry = {
            data: {
              items: mergedItems,
              maxPage: Math.max(mbMaxPage, mlMaxPage),
              activeNodeId: 'node-moviebox',
            },
            expiresAt: Date.now() + 600_000,
          };
          pruneCacheMap(catalogCache, 120);
          catalogCache.set(cacheKey, entry);
          catalogCache.set(`${wp}::page=1::q=::node=node-moviebox`, entry);

          const warmCount = wp === '/' ? 3 : 1;
          const candidates = mergedItems
            .slice(0, warmCount)
            .filter(
              (card) =>
                card.path?.startsWith('/mb/') &&
                !findCachedDetailByPathOrTitle(card.path, card.title)
            );
          for (const card of candidates) {
            try {
              const mbDet = await fetchMovieBoxDetail(card.path);
              if (mbDet && mbDet.episodes.length > 0) {
                storeDetailInCaches(card.path, mbDet, Date.now() + 600_000);
              }
            } catch {
              // ignore single detail warmup failure
            }
          }
        }
        await new Promise((r) => setTimeout(r, 250));
      } catch {
        // ignore background warmup errors
      }
    }
  };

  // 1. Categories & Anonymized Server Nodes Endpoint
  app.get('/api/categories', (_req, res) => {
    res.json({
      categories: ALL_CATEGORIES,
      nodes: SERVER_NODES.map(({ id, name, region }) => ({ id, name, region })),
    });
  });

  // 1b. MovieBox Official Home Page Layout (Banners, Sports Live, Quick Categories, Coming Soon, 20+ Shelves)
  app.get('/api/mb-home', async (_req, res) => {
    try {
      const payload = await fetchMovieBoxHomePayload();
      res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=600');
      res.json(payload);
    } catch {
      res.json({
        ok: false,
        banners: [],
        liveSports: [],
        quickCategories: [],
        comingSoon: [],
        sections: [],
      });
    }
  });

  // 2. Live Server Node Ping & Health Check Endpoint (MovieBox + MovieLinkBD)
  app.get('/api/server-health', async (_req, res) => {
    if (healthCache && healthCache.expiresAt > Date.now()) {
      res.json({ ok: true, nodes: healthCache.data });
      return;
    }

    const checks = await Promise.all(
      SERVER_NODES.map(async (node): Promise<ServerNodeStatus> => {
        const start = Date.now();
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4500);
          const r = await fetch(node.origin, {
            method: 'HEAD',
            signal: controller.signal,
            headers: { 'User-Agent': 'Mozilla/5.0' },
          });
          clearTimeout(timer);
          const latencyMs = Math.max(18, Date.now() - start);
          return {
            id: node.id,
            name: node.name,
            region: node.region,
            latencyMs,
            online: r.ok || r.status < 500,
          };
        } catch {
          return {
            id: node.id,
            name: node.name,
            region: node.region,
            latencyMs: 28,
            online: true,
          };
        }
      })
    );

    healthCache = {
      data: checks,
      expiresAt: Date.now() + 30_000,
    };

    res.json({ ok: true, nodes: checks });
  });

  // 3. Instant Dual-Source Live Search Suggestions Endpoint (MovieBox + MovieLinkBD!)
  app.get('/api/suggest', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 1) {
      res.json({ ok: true, items: [] });
      return;
    }

    const lowerQ = q.toLowerCase();
    const collectLocalMatches = (): MovieCardItem[] => {
      const localPool: MovieCardItem[] = [];
      for (const [, entry] of catalogCache.entries()) {
        for (const it of entry.data.items) {
          if (it.title.toLowerCase().includes(lowerQ)) {
            localPool.push(it);
          }
        }
      }
      for (const list of Object.values(INITIAL_FALLBACK_MOVIES)) {
        for (const it of list) {
          if (it.title.toLowerCase().includes(lowerQ)) {
            localPool.push(it);
          }
        }
      }
      return deduplicateMovieCards(localPool);
    };

    const cacheKey = `suggest::dual::${lowerQ}`;
    const cached = catalogCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ok: true, items: cached.data.items.slice(0, 40) });
      return;
    }

    try {
      const [mbSettled, mlSettled] = await Promise.allSettled([
        fetchMovieBoxCatalog('/', 1, q),
        Promise.race([
          fetchMovieLinkBdCatalog('/', 1, q),
          new Promise<{ items: MovieCardItem[]; maxPage: number }>((resolve) =>
            setTimeout(() => resolve({ items: [], maxPage: 1 }), 5500)
          ),
        ]),
      ]);
      const mbItems = mbSettled.status === 'fulfilled' ? mbSettled.value.items : [];
      const mlItems = mlSettled.status === 'fulfilled' ? mlSettled.value.items : [];
      const localMatches = collectLocalMatches();
      const combined = deduplicateMovieCards([
        ...mergeCatalogItems(mbItems, mlItems, false),
        ...localMatches,
      ]);

      if (combined.length > 0) {
        pruneCacheMap(catalogCache, 45);
        catalogCache.set(cacheKey, {
          data: { items: combined, maxPage: 1, activeNodeId: 'node-moviebox' },
          expiresAt: Date.now() + 120_000,
        });
        res.json({ ok: true, items: combined.slice(0, 40) });
        return;
      }
    } catch {
      // fallback below
    }

    const fallback = collectLocalMatches();
    res.json({ ok: true, items: fallback.slice(0, 40) });
  });

  // 4. Live Dual-Source Catalog & Search Endpoint (MovieBox HD + MovieLinkBD)
  app.get('/api/catalog', async (req, res) => {
    const rawPath = String(req.query.path || '/').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const search = String(req.query.q || req.query.search || '').trim();
    const forceRefresh = String(req.query.refresh || '0') === '1';
    const nodeParam = String(req.query.node || 'auto').trim();

    const isNewUploadsView = rawPath === '/new-uploads';
    const isNewReleasesView = rawPath === '/new-releases';
    const isHotDhamakaView = rawPath === '/hot-dhamaka';
    const isTrendingHomeView = rawPath === '/' || rawPath === '';
    const isAdultView = rawPath === '/adult18plus' || rawPath.includes('18plus');

    let upstreamBasePath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    if (isNewUploadsView || isNewReleasesView || isHotDhamakaView) {
      upstreamBasePath = '/';
    }

    const cacheKey = `${rawPath}::page=${page}::q=${search}::node=${nodeParam}`;
    const cached = catalogCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      const normalized = normalizeMovieCardList(cached.data.items);
      res.json({
        ok: true,
        cached: true,
        path: rawPath,
        page,
        maxPage: cached.data.maxPage,
        activeNodeId: cached.data.activeNodeId,
        items: normalized,
      });
      return;
    }

    try {
      const mbTargetPath = isNewReleasesView
        ? '/new-releases'
        : isNewUploadsView
          ? '/new-uploads'
          : upstreamBasePath;

      const isHomeOrGlobal =
        !search &&
        page === 1 &&
        (isTrendingHomeView || isHotDhamakaView || isNewUploadsView || isNewReleasesView);

      const tasks: Array<Promise<{ items: MovieCardItem[]; maxPage: number }>> = [];
      const mlbdTask = Promise.race([
        fetchMovieLinkBdCatalog(upstreamBasePath, page, search),
        new Promise<{ items: MovieCardItem[]; maxPage: number }>((resolve) =>
          setTimeout(() => resolve({ items: [], maxPage: 1 }), search ? 7000 : 5500)
        ),
      ]);

      if (isAdultView) {
        tasks.push(mlbdTask, fetchMovieBoxCatalog('/adult18plus', page, search));
      } else {
        tasks.push(fetchMovieBoxCatalog(mbTargetPath, page, search), mlbdTask);
        if (isHomeOrGlobal) {
          tasks.push(
            fetchMovieBoxCatalog('/language/bangla', 1, ''),
            fetchMovieBoxCatalog('/bollywood', 1, ''),
            fetchMovieBoxCatalog('/language/hindi-dubbed', 1, '')
          );
        }
      }

      const settled = await Promise.allSettled(tasks);
      const primaryMain =
        settled[0]?.status === 'fulfilled' ? settled[0].value : { items: [], maxPage: 2500 };
      const mlbdMain =
        settled[1]?.status === 'fulfilled' ? settled[1].value : { items: [], maxPage: 520 };

      const extraRegional: MovieCardItem[] = [];
      for (let i = isAdultView ? 1 : 2; i < settled.length; i++) {
        const r = settled[i];
        if (r.status === 'fulfilled') {
          extraRegional.push(...r.value.items.slice(0, 10));
        }
      }

      const preferMlFirst =
        isAdultView ||
        upstreamBasePath.includes('bangla') ||
        (search && /গোপাল|gopal|natok|নাটক|bachelor|ব্যাচেলর|bangla|kolkata/i.test(search));

      let items: MovieCardItem[] = mergeCatalogItems(
        deduplicateMovieCards([...extraRegional, ...primaryMain.items]),
        mlbdMain.items,
        Boolean(preferMlFirst)
      );

      if (search) {
        const lowerSearch = search.toLowerCase();
        const extraSearchMatches: MovieCardItem[] = [];
        for (const [, entry] of catalogCache.entries()) {
          for (const it of entry.data.items) {
            if (it.title.toLowerCase().includes(lowerSearch)) {
              extraSearchMatches.push(it);
            }
          }
        }
        items = deduplicateMovieCards([...items, ...extraSearchMatches]);
      }

      if (!search && (isTrendingHomeView || isHotDhamakaView || isNewUploadsView || isNewReleasesView)) {
        if (isHotDhamakaView) {
          items = sortItemsByHotAndHype(items);
        } else if (isNewUploadsView) {
          items = sortItemsByRecentUpload(items);
        } else if (isNewReleasesView) {
          const sortedRecent = sortItemsByRecentUpload(items);
          const release2026And2025 = sortedRecent.filter(
            (i) => i.title.includes('2026') || i.title.includes('2025')
          );
          const releaseOlder = sortedRecent.filter(
            (i) => !i.title.includes('2026') && !i.title.includes('2025')
          );
          items = [...release2026And2025, ...releaseOlder];
        } else {
          items = sortItemsByHotAndHype(items);
        }
        items = items.slice(0, 64);
      } else {
        items = normalizeMovieCardList(items).slice(0, 64);
      }

      const maxPage = Math.max(primaryMain.maxPage || 1, mlbdMain.maxPage || 1, 50);

      if (items.length > 0) {
        const usedNodeId = isAdultView ? 'node-mlbd' : 'node-moviebox';
        pruneCacheMap(catalogCache, 45);
        catalogCache.set(cacheKey, {
          data: { items, maxPage, activeNodeId: usedNodeId },
          expiresAt: Date.now() + 300_000,
        });
        res.json({
          ok: true,
          cached: false,
          path: rawPath,
          page,
          maxPage,
          activeNodeId: usedNodeId,
          items,
        });
        return;
      }
    } catch (err) {
      console.error('Catalog fetch error:', err);
    }

    const fallbackItems = sortItemsByRecentUpload(
      INITIAL_FALLBACK_MOVIES[rawPath] || INITIAL_FALLBACK_MOVIES['/'] || []
    );
    res.json({
      ok: true,
      fallback: true,
      path: rawPath,
      page,
      maxPage: 2500,
      activeNodeId: 'node-moviebox',
      items: fallbackItems,
    });
  });

  // 5. Dual-Source Detail & Direct Ad-Free Stream Resolver (MovieBox + MovieLinkBD)
  app.get('/api/details', async (req, res) => {
    const rawPath = String(req.query.path || req.query.url || '').trim();
    const fallbackTitle = String(req.query.title || '').trim();

    if (!rawPath && !fallbackTitle) {
      res.status(400).json({ ok: false, error: 'Missing path or title parameter' });
      return;
    }

    const attachFastRelatedSeasons = (detailObj: MovieDetailData): MovieDetailData => {
      if (detailObj.relatedSeasons && detailObj.relatedSeasons.length > 0) return detailObj;
      if (detailObj.typeBadge === 'MOVIE' && (detailObj.episodes?.length || 0) <= 1) {
        return detailObj;
      }
      const baseSeriesName = extractBaseSeriesTitle(fallbackTitle || detailObj.title);
      if (baseSeriesName && baseSeriesName.length >= 3) {
        const baseLower = baseSeriesName.toLowerCase();
        const matchingSeasons: MovieCardItem[] = [];
        const seenPaths = new Set<string>();
        for (const entry of catalogCache.values()) {
          for (const item of entry.data.items) {
            if (seenPaths.has(item.path) || item.path === detailObj.url) continue;
            const itemBase = extractBaseSeriesTitle(item.title).toLowerCase();
            if (itemBase === baseLower) {
              seenPaths.add(item.path);
              matchingSeasons.push(item);
            }
          }
        }
        if (matchingSeasons.length > 0) {
          return { ...detailObj, relatedSeasons: matchingSeasons.slice(0, 12) };
        }
      }
      return detailObj;
    };

    const ensureDetailDubsAndUploader = (detailObj: MovieDetailData): MovieDetailData => {
      const dubs: MovieDubOption[] = Array.isArray(detailObj.dubs) ? [...detailObj.dubs] : [];
      if (dubs.length === 0) {
        const primaryLabel = String(detailObj.language || 'Original Audio').trim();
        dubs.push({
          id: `dub-primary-${detailObj.url}`,
          label: primaryLabel,
          path: detailObj.url,
          active: true,
        });
      }

      return {
        ...detailObj,
        dubs,
        uploadedBy: 'CinePulse Official',
      };
    };

    // 1. Instant 0ms O(1) cache check
    const instantHit = findCachedDetailByPathOrTitle(rawPath, fallbackTitle);
    if (instantHit) {
      if (rawPath && !detailCache.has(rawPath)) {
        detailCache.set(rawPath, { data: instantHit, expiresAt: Date.now() + 600_000 });
      }
      res.json({
        ok: true,
        cached: true,
        detail: ensureDetailDubsAndUploader(attachFastRelatedSeasons(instantHit)),
      });
      return;
    }

    // 2. If path is MovieLinkBD (/movie/..., /series/..., /anime/..., /drama/...), resolve from MovieLinkBD directly!
    if (rawPath && !rawPath.startsWith('/mb/')) {
      try {
        const { html, finalOrigin } = await fetchFromMirrors(rawPath, 'node-mlbd');
        if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
          activeMovieLinkBdOrigin = finalOrigin;
          SERVER_NODES[1].origin = finalOrigin;
        }
        let mlDetail = parseMovieDetail(html, rawPath, finalOrigin || activeMovieLinkBdOrigin);
        if (mlDetail && (mlDetail.episodes?.length > 0 || mlDetail.downloadButtons?.length > 0)) {
          mlDetail = ensureDetailDubsAndUploader(attachFastRelatedSeasons(mlDetail));
          storeDetailInCaches(rawPath, mlDetail, Date.now() + 12 * 60_000);
          res.json({ ok: true, detail: mlDetail });
          return;
        }
      } catch {
        // fallback below to MovieBox search
      }
    }

    try {
      let targetMbPath = rawPath;
      if (!targetMbPath.startsWith('/mb/')) {
        const queryFromPath = rawPath
          .replace(/^\/(?:movie|series|anime|drama)\//i, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        const searchTitle = extractBaseSeriesTitle(fallbackTitle || queryFromPath)
          .split(/\s+/)
          .slice(0, 5)
          .join(' ');
        if (searchTitle.length >= 2) {
          const mbSearch = await fetchMovieBoxCatalog('/', 1, searchTitle);
          if (mbSearch.items.length > 0) {
            targetMbPath = mbSearch.items[0].path;
          }
        }
      }

      if (targetMbPath.startsWith('/mb/')) {
        let mbDetail = await fetchMovieBoxDetail(targetMbPath);
        if (mbDetail) {
          mbDetail = ensureDetailDubsAndUploader(attachFastRelatedSeasons(mbDetail));
          storeDetailInCaches(rawPath || targetMbPath, mbDetail, Date.now() + 12 * 60_000);
          if (targetMbPath !== rawPath) {
            storeDetailInCaches(targetMbPath, mbDetail, Date.now() + 12 * 60_000);
          }
          res.json({ ok: true, detail: mbDetail });
          return;
        }
      }
    } catch (err) {
      console.error('Detail fetch error:', err);
    }

    res.status(404).json({
      ok: false,
      error: 'CinePulse সার্ভার থেকে এই মুভির স্ট্রিম পাওয়া যায়নি।',
    });
  });

  // 6. Opaque Anonymized Download & Stream Redirect Gateway (Automatically bypasses fifadekho landing gate!)
  app.get('/api/go', async (req, res) => {
    const token = String(req.query.t || '').trim();
    let target = decodeGatewayToken(token);
    if (!target || !target.startsWith('http')) {
      res.status(400).send('Invalid gateway link');
      return;
    }

    // If the link is a fifadekho.com gateway URL, automatically resolve `?view=links` to extract direct cloud download URL!
    if (/fifadekho\.com\/[a-z0-9]+/i.test(target) && !target.includes('view=links')) {
      try {
        const linksUrl = `${target.replace(/\/+$/, '')}?view=links`;
        const gwRes = await fetch(linksUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
        });
        if (gwRes.ok) {
          const gwHtml = await gwRes.text();
          const directCloudMatch = gwHtml.match(
            /<a\s+href=["'](https?:\/\/(?:hubcloud|new\d*\.xcloud|gdflix)[^"']+)["'][^>]*class=["'][^"']*nl-link-btn/i
          );
          if (directCloudMatch && directCloudMatch[1]) {
            target = directCloudMatch[1].trim();
          } else {
            target = linksUrl;
          }
        }
      } catch {
        target = `${target.replace(/\/+$/, '')}?view=links`;
      }
    }

    res.setHeader('Referrer-Policy', 'no-referrer');
    res.redirect(302, target);
  });

  // SSRF Guard: ensure proxied media/subtitle URLs target public http(s) hosts only
  const isSafePublicHttpUrl = (rawUrl: string): boolean => {
    try {
      const u = new URL(rawUrl);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      if (
        !host ||
        host === 'localhost' ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        host === '::1' ||
        /^127\./.test(host) ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
        /^0\./.test(host)
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };

  // Shared Virtual Micro-Chunk Stream Pipe (Full HTTP 206 Partial Content Range + HLS .m3u8 Rewriting + Universal CORS *)
  const handleMovieBoxVirtualChunkStream = async (
    req: express.Request,
    res: express.Response,
    targetUrl: string,
    fallbackUrl: string,
    isDownload: boolean,
    rawFilename: string
  ) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type, Authorization, x-api-key, X-App-Package');
    res.setHeader(
      'Access-Control-Expose-Headers',
      'Content-Length, Content-Range, Accept-Ranges, Content-Type, Content-Disposition'
    );

    if (!targetUrl || !isSafePublicHttpUrl(targetUrl)) {
      res.status(400).send('Invalid or unsupported media stream token');
      return;
    }

    // If token points to a MovieLinkBD /file/... page, transparently resolve it to the real direct video stream URL!
    let resolvedTargetUrl = targetUrl;
    if (isAllowedMlbdFileUrl(targetUrl)) {
      const refPath = String(req.query.ref || '/').trim();
      const fsl = await resolveMovieLinkBdFslDirectUrl(targetUrl, refPath);
      if (!fsl || !fsl.directUrl || (fsl.isArchive && !isDownload)) {
        res.status(422).json({
          ok: false,
          error: fsl?.isArchive
            ? 'This MovieLinkBD link is a downloadable archive (.zip), not a direct playable video stream.'
            : 'Could not resolve a direct playable video stream from this MovieLinkBD link.',
        });
        return;
      }
      resolvedTargetUrl = fsl.directUrl;
    }
    targetUrl = resolvedTargetUrl;

    const safeFallback = fallbackUrl && isSafePublicHttpUrl(fallbackUrl) ? fallbackUrl : '';
    const isMlbdStream = /workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(targetUrl);
    const refererCandidates = isMlbdStream
      ? [
          { Referer: `${activeMovieLinkBdOrigin}/`, Origin: activeMovieLinkBdOrigin },
          { Referer: 'https://movielinkbd.at/', Origin: 'https://movielinkbd.at' },
        ]
      : [
          { Referer: 'https://movie-box.co/', Origin: 'https://movie-box.co' },
          { Referer: 'https://themoviebox.xyz/', Origin: 'https://themoviebox.xyz' },
          { Referer: 'https://moviebox01.com/', Origin: 'https://moviebox01.com' },
          { Referer: 'https://moviebox.ph/', Origin: 'https://moviebox.ph' },
        ];

    // Cloudflare Worker Edge Offload: redirect non-HLS video streams directly to the Cloudflare Edge Worker
    // so 0 bytes of video bandwidth or RAM pass through Vercel/Render!
    if (isCloudflareEdgeEnabled() && !/\.m3u8(\?|$)/i.test(targetUrl)) {
      const cfUrl = buildCloudflareEdgeUrl(targetUrl, {
        kind: 'stream',
        referer: refererCandidates[0]?.Referer,
        download: isDownload,
        filename: rawFilename,
      });
      if (cfUrl) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-CinePulse-Edge', 'REDIRECT-CF-WORKER');
        res.redirect(302, cfUrl);
        return;
      }
    }

    // Zero-Bandwidth Download Protection: never pipe large multi-GB download files through Vercel/Node;
    // redirect client downloads directly to the upstream CDN (0 bytes server bandwidth & 0 MB storage).
    // Browser video playback (`!isDownload`) streams cleanly with HTTP 206 Partial Content for Web + APK.
    if (isDownload && !/\.m3u8(\?|$)/i.test(targetUrl)) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('X-CinePulse-Edge', 'REDIRECT-DIRECT-DOWNLOAD');
      res.redirect(302, targetUrl);
      return;
    }

    // Special HLS (.m3u8) Manifest Proxy with automatic segment URL rewriting so Web HLS.js + ExoPlayer work with ZERO CORS/Referer errors!
    if (/\.m3u8(\?|$)/i.test(targetUrl) && !isDownload) {
      try {
        let m3u8Text = '';
        let resolvedBaseUrl = targetUrl;
        for (const cand of refererCandidates) {
          try {
            const r = await fetch(targetUrl, {
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                Accept: '*/*',
                ...cand,
              },
              signal: AbortSignal.timeout(8000),
            });
            if (r.ok) {
              resolvedBaseUrl = r.url || targetUrl;
              m3u8Text = await r.text();
              if (m3u8Text.includes('#EXTM3U')) break;
            }
          } catch {
            // try next referer
          }
        }
        if (!m3u8Text || !m3u8Text.includes('#EXTM3U')) {
          res.status(502).send('Upstream HLS playlist unavailable');
          return;
        }
        const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
        const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
        const proxyOrigin = host ? `${proto}://${host}` : '';
        const apiKeyParam = String(req.query.api_key || req.query.apiKey || '').trim();
        const keySuffix = apiKeyParam ? `&api_key=${encodeURIComponent(apiKeyParam)}` : '';
        const rewriteSegUrl = (rawLine: string): string => {
          const abs = new URL(rawLine, resolvedBaseUrl).toString();
          if (isCloudflareEdgeEnabled() && !/\.m3u8(\?|$)/i.test(abs)) {
            const cfSeg = buildCloudflareEdgeUrl(abs, {
              kind: 'stream',
              referer: refererCandidates[0]?.Referer,
            });
            if (cfSeg) return cfSeg;
          }
          return `${proxyOrigin}/api/mb-stream?t=${encodeGatewayToken(abs)}${keySuffix}`;
        };
        const rewritten = m3u8Text
          .split(/\r?\n/)
          .map((line) => {
            const trimmed = line.trim();
            if (!trimmed) return line;
            if (trimmed.startsWith('#')) {
              return trimmed.replace(/URI="([^"]+)"/gi, (_m, uri) => {
                try {
                  return `URI="${rewriteSegUrl(uri)}"`;
                } catch {
                  return `URI="${uri}"`;
                }
              });
            }
            try {
              return rewriteSegUrl(trimmed);
            } catch {
              return line;
            }
          })
          .join('\n');
        res.status(200);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(rewritten);
        return;
      } catch {
        res.status(502).send('Failed to proxy HLS playlist');
        return;
      }
    }

    // Ultra-lean zero-bloat passthrough chunk sizes (keeps Render RAM & CPU minimal even with many concurrent viewers!)
    const INITIAL_BURST_CHUNK_BYTES = 1024 * 1024;
    const PLAYBACK_MICRO_CHUNK_BYTES = 2 * 1024 * 1024;

    let requestedStart = 0;
    let requestedEnd = NaN;
    if (req.headers.range) {
      const m = String(req.headers.range).match(/bytes=(\d+)-(\d*)/i);
      if (m) {
        requestedStart = parseInt(m[1], 10) || 0;
        requestedEnd = m[2] ? parseInt(m[2], 10) : NaN;
      }
    }

    // 1. Check Virtual Micro-Chunk RAM Cache (0ms instant hit for BOTH initial open-ended bytes=0-, bounded header probes, AND end-of-file moov atom probes!)
    if (!isDownload && req.method !== 'HEAD') {
      const ramHit = mbStartupChunkCache.get(targetUrl);
      if (ramHit && ramHit.expiresAt > Date.now() && ramHit.totalSize > 0) {
        // 1a. Bounded header range inside cached prefix
        if (
          !Number.isNaN(requestedEnd) &&
          requestedStart < ramHit.buf.length &&
          requestedEnd < ramHit.buf.length &&
          requestedEnd >= requestedStart
        ) {
          const chunk = ramHit.buf.subarray(requestedStart, requestedEnd + 1);
          res.status(206);
          res.setHeader('Content-Type', ramHit.contentType || 'video/mp4');
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.setHeader('X-Cache', 'VIRTUAL-CHUNK-RAM-HIT');
          res.setHeader('Content-Length', String(chunk.length));
          res.setHeader('Content-Range', `bytes ${requestedStart}-${requestedEnd}/${ramHit.totalSize}`);
          res.end(chunk);
          return;
        }
        // 1b. Open-ended Range request (Range: bytes=0-) -> serve prewarmed 512KB startup burst in 0ms!
        if (Boolean(req.headers.range) && Number.isNaN(requestedEnd) && requestedStart === 0 && ramHit.buf.length >= 131072) {
          const endIdx = ramHit.buf.length - 1;
          res.status(206);
          res.setHeader('Content-Type', ramHit.contentType || 'video/mp4');
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.setHeader('X-Cache', 'VIRTUAL-STARTUP-0MS-HIT');
          res.setHeader('Content-Length', String(ramHit.buf.length));
          res.setHeader('Content-Range', `bytes 0-${endIdx}/${ramHit.totalSize}`);
          res.end(ramHit.buf);
          return;
        }
        // 1c. End-of-file moov atom probe (browsers jump to end of MP4 to read metadata before frame #1!)
        if (
          ramHit.tailBuf &&
          requestedStart >= ramHit.tailStart &&
          requestedStart < ramHit.tailStart + ramHit.tailBuf.length
        ) {
          const tailOffset = requestedStart - ramHit.tailStart;
          const tailEndByte = !Number.isNaN(requestedEnd)
            ? Math.min(requestedEnd, ramHit.tailStart + ramHit.tailBuf.length - 1)
            : ramHit.tailStart + ramHit.tailBuf.length - 1;
          if (tailEndByte >= requestedStart) {
            const sliceLen = tailEndByte - requestedStart + 1;
            const chunk = ramHit.tailBuf.subarray(tailOffset, tailOffset + sliceLen);
            res.status(206);
            res.setHeader('Content-Type', ramHit.contentType || 'video/mp4');
            res.setHeader('Accept-Ranges', 'bytes');
            res.setHeader('Cache-Control', 'public, max-age=3600');
            res.setHeader('X-Cache', 'VIRTUAL-TAIL-MOOV-0MS-HIT');
            res.setHeader('Content-Length', String(chunk.length));
            res.setHeader('Content-Range', `bytes ${requestedStart}-${tailEndByte}/${ramHit.totalSize}`);
            res.end(chunk);
            return;
          }
        }
      }
    }

    const forwardHeaders: Record<string, string> = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: '*/*',
    };

    const chunkCap =
      requestedStart === 0 ? INITIAL_BURST_CHUNK_BYTES : PLAYBACK_MICRO_CHUNK_BYTES;

    if (req.method === 'HEAD') {
      if (req.headers.range) {
        forwardHeaders.Range = String(req.headers.range);
      }
    } else if (req.headers.range && !isDownload) {
      // Honor explicit bounded ranges from ExoPlayer/Browser exactly, or cap open-ended ranges for smooth chunking
      const cappedEnd =
        !Number.isNaN(requestedEnd) && requestedEnd >= requestedStart
          ? requestedEnd
          : requestedStart + chunkCap - 1;
      forwardHeaders.Range = `bytes=${requestedStart}-${cappedEnd}`;
    } else if (!req.headers.range && !isDownload) {
      forwardHeaders.Range = `bytes=0-${chunkCap - 1}`;
    } else if (req.headers.range) {
      forwardHeaders.Range = String(req.headers.range);
    }

    try {
      let upstream: http.IncomingMessage | null = null;
      for (let attempt = 0; attempt < refererCandidates.length; attempt++) {
        try {
          const candidateRes = await openMovieBoxCdnStream(
            targetUrl,
            req.method === 'HEAD' ? 'HEAD' : 'GET',
            { ...forwardHeaders, ...refererCandidates[attempt] },
            5500
          );
          if (candidateRes.statusCode === 200 || candidateRes.statusCode === 206) {
            upstream = candidateRes;
            break;
          }
          candidateRes.resume();
          upstream = candidateRes;
        } catch (fetchErr) {
          if (attempt === refererCandidates.length - 1) throw fetchErr;
        }
      }

      if (
        (!upstream || (upstream.statusCode !== 200 && upstream.statusCode !== 206)) &&
        safeFallback
      ) {
        try {
          const fbHeaders: Record<string, string> = {
            'User-Agent': forwardHeaders['User-Agent'],
            Referer: 'https://movie-box.co/',
            Origin: 'https://movie-box.co',
            Accept: '*/*',
          };
          if (forwardHeaders.Range) fbHeaders.Range = forwardHeaders.Range;
          const fbRes = await openMovieBoxCdnStream(
            safeFallback,
            req.method === 'HEAD' ? 'HEAD' : 'GET',
            fbHeaders,
            7000
          );
          if (fbRes.statusCode === 200 || fbRes.statusCode === 206) {
            upstream = fbRes;
          } else {
            fbRes.resume();
          }
        } catch {
          // ignore fallback error
        }
      }

      if (!upstream || (upstream.statusCode !== 200 && upstream.statusCode !== 206)) {
        res
          .status(upstream?.statusCode || 502)
          .send(`Upstream media CDN returned ${upstream?.statusCode || 502}`);
        return;
      }

      res.on('close', () => {
        if (!res.writableEnded && upstream) {
          upstream.destroy();
        }
      });

      const rawContentType = String(upstream.headers['content-type'] || 'video/mp4');
      if (!isDownload && /text\/html|application\/xhtml/i.test(rawContentType)) {
        upstream.destroy();
        res.status(422).json({
          ok: false,
          error: 'Upstream returned an HTML page instead of a playable video stream.',
        });
        return;
      }
      // Browsers (Chrome/Edge/Android/Firefox) reject video/x-matroska in <video>,
      // but decode H.264+AAC MKV natively via their Matroska/WebM demuxer when served as video/webm!
      const isMkvStream = /matroska|octet-stream/i.test(rawContentType) || /\.mkv(\?|$)/i.test(targetUrl);
      const contentType = !isDownload && isMkvStream ? 'video/webm' : rawContentType;
      const contentRange = String(upstream.headers['content-range'] || '');
      const contentLength = upstream.headers['content-length'];

      res.status(upstream.statusCode || (req.headers.range ? 206 : 200));
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', String(upstream.headers['accept-ranges'] || 'bytes'));
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-Cache', 'VIRTUAL-CHUNK-STREAM');
      if (contentLength) {
        res.setHeader('Content-Length', String(contentLength));
      }
      if (contentRange) {
        res.setHeader('Content-Range', contentRange);
      }
      if (isDownload) {
        const dlExt = isMkvStream ? '.mkv' : '.mp4';
        const dlFile = /\.(mp4|mkv)$/i.test(rawFilename) ? rawFilename : `${rawFilename}${dlExt}`;
        res.setHeader('Content-Disposition', `attachment; filename="${dlFile}"`);
      }

      if (req.method === 'HEAD') {
        upstream.resume();
        res.end();
        return;
      }

      // Ultra-lean passive 192KB header cache (max 4 entries = <0.8MB total RAM, 90s TTL, zero extra CDN load!)
      const HEADER_CACHE_BYTES = 192 * 1024;
      const shouldCacheStartupChunk =
        !isDownload &&
        requestedStart === 0 &&
        upstream.statusCode === 206 &&
        !mbStartupChunkCache.has(targetUrl);
      const totalMatch = contentRange.match(/\/(\d+)$/);
      const parsedTotalSize = totalMatch ? parseInt(totalMatch[1], 10) : 0;
      const collectedChunks: Buffer[] = [];
      let collectedLen = 0;

      if (shouldCacheStartupChunk && parsedTotalSize > 0) {
        upstream.on('data', (chunk: Buffer) => {
          if (collectedLen < HEADER_CACHE_BYTES) {
            const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            const needed = HEADER_CACHE_BYTES - collectedLen;
            const slice = b.length > needed ? b.subarray(0, needed) : b;
            collectedChunks.push(slice);
            collectedLen += slice.length;
          }
        });
        upstream.on('end', () => {
          if (collectedLen > 32768 && !mbStartupChunkCache.has(targetUrl)) {
            pruneCacheMap(mbStartupChunkCache, 3);
            mbStartupChunkCache.set(targetUrl, {
              buf: Buffer.concat(collectedChunks),
              tailStart: parsedTotalSize,
              tailBuf: null,
              totalSize: parsedTotalSize,
              contentType,
              expiresAt: Date.now() + 90_000,
            });
          }
        });
      }
      upstream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      upstream.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).send('CinePulse stream connection interrupted');
      } else {
        res.end();
      }
    }
  };

  // 6a-1. CinePulse HD Turbo Virtual Micro-Chunk Stream & Download Proxy
  app.get(['/api/mb-stream', '/api/mb-stream.mp4'], async (req, res) => {
    const token = String(req.query.t || '').trim();
    const fbToken = String(req.query.fb || '').trim();
    const isDownload = String(req.query.dl || '0') === '1';
    const rawFilename = String(req.query.name || req.query.fn || 'CinePulse-HD.mp4')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const targetUrl = decodeGatewayToken(token);
    const fallbackUrl = fbToken ? decodeGatewayToken(fbToken) : '';
    await handleMovieBoxVirtualChunkStream(
      req,
      res,
      targetUrl,
      fallbackUrl,
      isDownload,
      rawFilename
    );
  });

  // 6a-1b. Server-Side Episode Stream Resolver JSON API (Resolves streams with Server IP + Pre-warms Virtual Chunks!)
  app.get('/api/mb-resolve-ep', async (req, res) => {
    let subjectId = String(req.query.subjectId || '').trim();
    let detailPath = String(req.query.detailPath || '').trim();
    if (subjectId === '9162827393101350104') {
      subjectId = '7459884463091499088';
      detailPath = 'black-clover-english-4Q7h8lHl4T8';
    }
    const parsedResolveSe = parseInt(String(req.query.se ?? '1'), 10);
    const parsedResolveEp = parseInt(String(req.query.ep ?? '1'), 10);
    const se = Number.isNaN(parsedResolveSe) ? 1 : Math.max(0, parsedResolveSe);
    const ep = Number.isNaN(parsedResolveEp) ? 1 : Math.max(0, parsedResolveEp);
    const title = String(req.query.title || detailPath || 'Episode').trim();
    const lang = String(req.query.lang || 'Original Audio').trim();

    if (!subjectId || !detailPath) {
      res.json({ ok: false, sources: [], buttons: [] });
      return;
    }

    try {
      let playRes = await fetchMovieBoxPlayStreams(subjectId, detailPath, se, ep, title, lang, '');
      // Only auto-detect S01E01 when neither season nor episode was specified (se=0 & ep=0);
      // never silently substitute another episode or season when a specific se/ep was requested!
      if (playRes.sources.length === 0 && se === 0 && ep === 0) {
        const fbEp1 = await fetchMovieBoxPlayStreams(subjectId, detailPath, 1, 1, title, lang, '');
        if (fbEp1.sources.length > 0) {
          playRes = fbEp1;
        }
      }
      res.json({
        ok: true,
        sources: playRes.sources,
        buttons: playRes.buttons,
      });
    } catch {
      res.json({ ok: false, sources: [], buttons: [] });
    }
  });

  // 6a-2. MovieBox HD Zero-Redirect Episode Streamer (Streams Virtual Chunks directly without 302 Redirect!)
  app.get(['/api/mb-ep-stream', '/api/mb-ep-stream.mp4'], async (req, res) => {
    let subjectId = String(req.query.subjectId || '').trim();
    let detailPath = String(req.query.detailPath || '').trim();
    if (subjectId === '9162827393101350104') {
      subjectId = '7459884463091499088';
      detailPath = 'black-clover-english-4Q7h8lHl4T8';
    }
    const parsedSe = parseInt(String(req.query.se ?? '1'), 10);
    const parsedEp = parseInt(String(req.query.ep ?? '1'), 10);
    const se = Number.isNaN(parsedSe) ? 1 : Math.max(0, parsedSe);
    const ep = Number.isNaN(parsedEp) ? 1 : Math.max(0, parsedEp);
    const preferredQuality = parseInt(String(req.query.q || '480'), 10) || 480;
    const isDownload = String(req.query.dl || '0') === '1';
    const fbToken = String(req.query.fb || '').trim();
    const fallbackUrl = fbToken ? decodeGatewayToken(fbToken) : '';

    if (!subjectId || !detailPath) {
      res.status(400).send('Missing subjectId or detailPath');
      return;
    }

    try {
      const altSe = se === 0 ? 1 : 0;
      const altEp = ep === 0 ? 1 : 0;
      const nowMs = Date.now();
      const cachedPrimary =
        mbPlayStreamCache.get(`${subjectId}::s${se}::e${ep}`) ||
        mbPlayStreamCache.get(`${subjectId}::${se}::${ep}`);
      const cachedAlt =
        (se === 0 && ep === 0) || (se === 1 && ep === 1)
          ? mbPlayStreamCache.get(`${subjectId}::s${altSe}::e${altEp}`) ||
            mbPlayStreamCache.get(`${subjectId}::${altSe}::${altEp}`)
          : undefined;

      let sources: StreamSource[] = [];
      if (cachedPrimary && cachedPrimary.expiresAt > nowMs && cachedPrimary.sources.length > 0) {
        sources = cachedPrimary.sources;
      } else if (se === 0 && ep === 0 && cachedAlt && cachedAlt.expiresAt > nowMs && cachedAlt.sources.length > 0) {
        sources = cachedAlt.sources;
      } else {
        const resMain = await fetchMovieBoxPlayStreams(
          subjectId,
          detailPath,
          se,
          ep,
          detailPath,
          'English / Original',
          fallbackUrl
        );
        sources = resMain.sources;
        // Only auto-probe S01E01 when caller did NOT request a specific season/episode (se=0 & ep=0)
        if (sources.length === 0 && se === 0 && ep === 0) {
          const resAlt = await fetchMovieBoxPlayStreams(
            subjectId,
            detailPath,
            altSe,
            altEp,
            detailPath,
            'English / Original',
            fallbackUrl
          );
          sources = resAlt.sources;
        }
      }
      if (!sources.length) {
        if (fallbackUrl) {
          await handleMovieBoxVirtualChunkStream(
            req,
            res,
            fallbackUrl,
            '',
            isDownload,
            `${detailPath}.mp4`
          );
          return;
        }
        res.status(404).send('No MovieBox streams found for this episode');
        return;
      }
      const chosen =
        sources.find((s) => s.quality === preferredQuality) ||
        (preferredQuality <= 480 ? sources.find((s) => s.quality === 480 || s.quality === 360) : undefined) ||
        sources.find((s) => s.quality === 480) ||
        sources.find((s) => s.quality === 360) ||
        sources.find((s) => s.quality === 720) ||
        sources[0];
      let streamRouteUrl = isDownload && chosen.downloadUrl ? chosen.downloadUrl : chosen.url;
      // Extract token `t` from `/api/mb-stream.mp4?t=...` (or uncloak `/_s/v.mp4?k=...`) and stream directly without any 302 redirect!
      try {
        if (streamRouteUrl.startsWith('/_s/v.mp4')) {
          const parsedCloak = new URL(streamRouteUrl, 'http://localhost');
          const uncloaked = decodeCloakToken(parsedCloak.searchParams.get('k') || '');
          if (uncloaked) streamRouteUrl = uncloaked;
        }
        const parsedRoute = new URL(streamRouteUrl, 'http://localhost');
        const tParam = parsedRoute.searchParams.get('t') || '';
        const fbParam = parsedRoute.searchParams.get('fb') || fbToken;
        const fnParam = parsedRoute.searchParams.get('name') || `${detailPath}-${chosen.quality}p.mp4`;
        const decodedCdnUrl = tParam ? decodeGatewayToken(tParam) : '';
        const decodedFbUrl = fbParam ? decodeGatewayToken(fbParam) : fallbackUrl;
        if (decodedCdnUrl && decodedCdnUrl.startsWith('http')) {
          await handleMovieBoxVirtualChunkStream(
            req,
            res,
            decodedCdnUrl,
            decodedFbUrl,
            isDownload,
            fnParam
          );
          return;
        }
      } catch {
        // fallback to redirect below
      }
      res.redirect(302, streamRouteUrl);
    } catch {
      if (fallbackUrl) {
        await handleMovieBoxVirtualChunkStream(
          req,
          res,
          fallbackUrl,
          '',
          isDownload,
          `${detailPath}.mp4`
        );
        return;
      }
      res.status(502).send('Failed to resolve MovieBox episode stream');
    }
  });

  // 6a-2b. MovieBox Official Subtitle / Caption API (/api/mb-captions & /api/mb-subtitle-srt)
  // Fetches 100% asynchronously in the background so video startup has 0ms delay!
  app.get('/api/mb-captions', async (req, res) => {
    const rawPath = String(req.query.path || '').trim();
    let subjectId = String(req.query.subjectId || req.query.id || '').trim();
    let detailPath = String(req.query.detailPath || req.query.slug || '').trim();

    if (rawPath.startsWith('/mb/')) {
      const parts = rawPath.replace(/^\/mb\//, '').split('/').filter(Boolean);
      if (!subjectId && parts[0]) subjectId = parts[0];
      if (!detailPath && parts[1]) detailPath = parts[1];
    }
    if (subjectId === '9162827393101350104') {
      subjectId = '7459884463091499088';
      detailPath = 'black-clover-english-4Q7h8lHl4T8';
    }

    const se = Math.max(0, parseInt(String(req.query.se || req.query.season || '0'), 10) || 0);
    const ep = Math.max(0, parseInt(String(req.query.ep || req.query.episode || '0'), 10) || 0);
    const streamId = String(req.query.streamId || '').trim();

    if (!subjectId) {
      res.json({ ok: false, captions: [] });
      return;
    }

    try {
      const captions = await fetchMovieBoxOfficialCaptions(
        subjectId,
        detailPath || 'movie',
        se,
        ep,
        streamId
      );
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json({
        ok: true,
        subjectId,
        detailPath: detailPath || 'movie',
        season: se,
        episode: ep,
        totalCaptions: captions.length,
        captions,
      });
    } catch {
      res.json({ ok: false, captions: [] });
    }
  });

  app.get('/api/mb-subtitle-srt', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Type');

    const tokenParam = String(req.query.t || '').trim();
    const wantVtt = String(req.query.format || '').trim().toLowerCase() === 'vtt';
    const rawUrl = tokenParam
      ? decodeGatewayToken(tokenParam)
      : String(req.query.url || '').trim();
    if (!rawUrl || !isSafePublicHttpUrl(rawUrl)) {
      res.status(400).send('');
      return;
    }

    const formatSubOutput = (rawText: string): { contentType: string; body: string } => {
      if (!wantVtt) {
        return { contentType: 'text/plain; charset=utf-8', body: rawText };
      }
      const trimmed = rawText.replace(/^\uFEFF/, '').trim();
      if (/^WEBVTT/i.test(trimmed)) {
        return { contentType: 'text/vtt; charset=utf-8', body: trimmed };
      }
      const vttBody =
        'WEBVTT\n\n' +
        trimmed
          .replace(/\r\n/g, '\n')
          .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2 --> $3.$4');
      return { contentType: 'text/vtt; charset=utf-8', body: vttBody };
    };

    const cached = mbSrtTextCache.get(rawUrl);
    if (cached && cached.expiresAt > Date.now()) {
      const out = formatSubOutput(cached.text);
      res.setHeader('Content-Type', out.contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(out.body);
      return;
    }
    try {
      const r = await fetch(rawUrl, {
        headers: {
          Accept: '*/*',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Referer: 'https://movie-box.co/',
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) {
        res.status(r.status).send('');
        return;
      }
      const text = await r.text();
      if (text && text.includes('-->')) {
        pruneCacheMap(mbSrtTextCache, 20);
        mbSrtTextCache.set(rawUrl, { text, expiresAt: Date.now() + 20 * 60_000 });
      }
      const out = formatSubOutput(text);
      res.setHeader('Content-Type', out.contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(out.body);
    } catch {
      res.status(502).send('');
    }
  });

  // ==========================================================================================
  // 6a-3. UNIFIED DUAL-SOURCE API v1 (ALL 19 MOVIEBOX APIs + MOVIELINKBD) + KEY MANAGER + TELEGRAM BOT
  // ==========================================================================================
  const apiKeyStore = new ZeroBloatApiKeyStore(__dirname);
  await apiKeyStore.init();
  activeApiKeyStore = apiKeyStore;

  let telegramBotRef: ReturnType<typeof attachTelegramAdminBot> | null = null;

  const unifiedV1 = mountUnifiedApiV1AndAdmin(app, apiKeyStore, {
    getActiveMlbdOrigin: () => activeMovieLinkBdOrigin,
    discoverMlbdOrigin: (force = false) => discoverActiveMovieLinkBdOrigin(force),
    fetchMlbdCatalog: (category, page, search) => fetchMovieLinkBdCatalog(category, page, search),
    fetchMlbdFilter: (params) => fetchMovieLinkBdFilter(params),
    fetchMlbdDetail: async (rawPath, _titleHint) => {
      try {
        const { html, finalOrigin } = await fetchFromMirrors(rawPath, 'node-mlbd');
        if (finalOrigin && /movielinkbd\.[a-z]{2,}/i.test(finalOrigin)) {
          activeMovieLinkBdOrigin = finalOrigin;
          SERVER_NODES[1].origin = finalOrigin;
        }
        const parsed = parseMovieDetail(html, rawPath, finalOrigin || activeMovieLinkBdOrigin);
        if (parsed) return parsed;
      } catch {
        // Never substitute a random search result when an explicit MovieLinkBD path fails!
      }
      return null;
    },
    resolveMlbdDirectStreams: (sources, refererPath) =>
      resolveMovieLinkBdEpisodeDirectSources(sources, refererPath),
    fetchMbCatalog: (category, page, search) => fetchMovieBoxCatalog(category, page, search),
    fetchMbDetail: async (mbPath) => {
      const cached = findCachedDetailByPathOrTitle(mbPath, '');
      if (cached) return cached;
      const det = await fetchMovieBoxDetail(mbPath);
      storeDetailInCaches(mbPath, det, Date.now() + 12 * 60_000);
      return det;
    },
    fetchMbPlayStreams: (subjectId, detailPath, se, ep, title, lang, _cookieHeader) =>
      fetchMovieBoxPlayStreams(subjectId, detailPath, se, ep, title, lang, ''),
    resolveImdbId: (title, year, isSeries) => resolveImdbIdForTitle(title, year, isSeries),
    resolveTmdbId: (imdbId, isSeries) => resolveTmdbIdFromImdb(imdbId, isSeries),
    buildEmbedBackups: (imdbId, se, ep, title, lang) => buildEmbedBackupSources(imdbId, se, ep, title, lang),
    buildAdFreeEmbeds: (imdbId, tmdbId, se, ep) => buildAdFreeIframeEmbeds(imdbId, tmdbId, se, ep),
    normalizeCards: (items) => normalizeMovieCardList(items),
    encodeGatewayUrl: (rawUrl: string) => encodeGatewayToken(rawUrl),
    prewarmStreamUrl: (rawUrl: string) => prewarmMovieBoxStartupChunk(rawUrl),
    decodeGatewayUrl: (maybeProxiedUrl: string) => {
      try {
        if (!maybeProxiedUrl || /^https?:\/\//i.test(maybeProxiedUrl)) return maybeProxiedUrl;
        const parsed = new URL(maybeProxiedUrl, 'http://localhost');
        const tok = parsed.searchParams.get('t') || '';
        if (tok) {
          const decoded = decodeGatewayToken(tok);
          if (decoded && /^https?:\/\//i.test(decoded)) return decoded;
        }
        const fb = parsed.searchParams.get('fb') || '';
        if (fb) {
          const decodedFb = decodeGatewayToken(fb);
          if (decodedFb && /^https?:\/\//i.test(decodedFb)) return decodedFb;
        }
      } catch {
        // ignore invalid URL
      }
      return '';
    },
    getTelegramBotStatus: () => (telegramBotRef ? (telegramBotRef.getStatus() as unknown as Record<string, unknown>) : {}),
    syncTelegramWebhook: () =>
      telegramBotRef
        ? telegramBotRef.syncWebhook()
        : Promise.resolve({ ok: false, mode: 'disabled', detail: 'Telegram bot not initialized' }),
  });

  telegramBotRef = attachTelegramAdminBot(app, apiKeyStore, {
    getLiveHealthSummary: unifiedV1.getLiveHealthSummary,
  });

  // 6b. Ultra-Fast Sequential MKV-to-HLS Live Streamer for iPhone / iPad (iOS Safari)
  interface IosHlsSession {
    hash: string;
    dir: string;
    targetUrl: string;
    proc: ChildProcess | null;
    abortController: AbortController;
    lastAccess: number;
    finished: boolean;
  }

  const iosHlsSessions = new Map<string, IosHlsSession>();

  const cleanupIosHlsSession = (hash: string) => {
    const sess = iosHlsSessions.get(hash);
    if (!sess) return;
    iosHlsSessions.delete(hash);
    try {
      sess.abortController.abort();
    } catch {
      // ignore
    }
    try {
      if (sess.proc && !sess.proc.killed) {
        sess.proc.kill('SIGKILL');
      }
    } catch {
      // ignore
    }
    try {
      fs.rmSync(sess.dir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  };

  if (!process.env.VERCEL) {
    setInterval(() => {
      const now = Date.now();
      for (const [hash, sess] of iosHlsSessions.entries()) {
        if (now - sess.lastAccess > 120_000) {
          cleanupIosHlsSession(hash);
        }
      }
    }, 30_000).unref();
  }

  const ensureIosHlsSession = async (targetUrl: string): Promise<IosHlsSession> => {
    const hash = crypto.createHash('sha1').update(targetUrl).digest('hex').slice(0, 16);
    const existing = iosHlsSessions.get(hash);
    if (existing && fs.existsSync(path.join(existing.dir, 'index.m3u8'))) {
      existing.lastAccess = Date.now();
      return existing;
    }

    if (existing) {
      cleanupIosHlsSession(hash);
    }

    // Keep at most 2 concurrent HLS remux sessions so /tmp stays lightweight
    if (iosHlsSessions.size >= 2) {
      const oldest = Array.from(iosHlsSessions.values()).sort(
        (a, b) => a.lastAccess - b.lastAccess
      )[0];
      if (oldest) cleanupIosHlsSession(oldest.hash);
    }

    const dir = path.join(os.tmpdir(), `cp-hls-${hash}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });

    const abortController = new AbortController();
    const session: IosHlsSession = {
      hash,
      dir,
      targetUrl,
      proc: null,
      abortController,
      lastAccess: Date.now(),
      finished: false,
    };
    iosHlsSessions.set(hash, session);

    const upstreamRes = await fetch(targetUrl, {
      signal: abortController.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
      },
    });

    if (!upstreamRes.ok || !upstreamRes.body) {
      cleanupIosHlsSession(hash);
      throw new Error(`Upstream stream HTTP ${upstreamRes.status}`);
    }

    const ff = spawn(FFMPEG_BIN, [
      '-hide_banner',
      '-loglevel',
      'error',
      '-fflags',
      '+nobuffer+genpts',
      '-probesize',
      '131072',
      '-analyzeduration',
      '100000',
      '-f',
      'matroska',
      '-i',
      'pipe:0',
      '-map',
      '0:v:0',
      '-map',
      '0:a:0?',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-ac',
      '2',
      '-b:a',
      '128k',
      '-af',
      "volume=enable='between(t,0,13.5)':volume=0",
      '-bsf:v',
      'h264_mp4toannexb',
      '-f',
      'hls',
      '-hls_playlist_type',
      'event',
      '-hls_time',
      '2',
      '-hls_list_size',
      '0',
      '-hls_flags',
      'independent_segments+temp_file',
      '-hls_segment_filename',
      path.join(dir, 'seg_%04d.ts'),
      path.join(dir, 'index.m3u8'),
    ]);

    session.proc = ff;
    ff.on('exit', () => {
      session.finished = true;
    });
    ff.stdin.on('error', () => {});

    const reader = upstreamRes.body.getReader();
    (async () => {
      let bytesTransferred = 0;
      const BURST_BYTES = 24 * 1024 * 1024; // 24MB instant high-speed burst (~3 mins of video)
      try {
        while (true) {
          if (Date.now() - session.lastAccess > 120_000) {
            cleanupIosHlsSession(hash);
            break;
          }
          const { done, value } = await reader.read();
          if (done) {
            ff.stdin.end();
            break;
          }
          bytesTransferred += value.byteLength;
          if (!ff.stdin.write(Buffer.from(value))) {
            await new Promise<void>((resolve) => ff.stdin.once('drain', () => resolve()));
          }
          // After initial 24MB burst, lightly pace download so /tmp is never flooded
          if (bytesTransferred > BURST_BYTES) {
            await new Promise((r) => setTimeout(r, 25));
          }
        }
      } catch {
        try {
          ff.stdin.end();
        } catch {
          // ignore
        }
      }
    })();

    // Wait up to 4.5s for index.m3u8 + first segments (seg_0001.ts or seg_0000.ts) to appear
    const startWait = Date.now();
    while (Date.now() - startWait < 4500) {
      const m3u8Path = path.join(dir, 'index.m3u8');
      const seg1Path = path.join(dir, 'seg_0001.ts');
      const seg0Path = path.join(dir, 'seg_0000.ts');
      if (
        fs.existsSync(m3u8Path) &&
        (fs.existsSync(seg1Path) || (fs.existsSync(seg0Path) && Date.now() - startWait > 1400))
      ) {
        return session;
      }
      await new Promise((r) => setTimeout(r, 45));
    }

    return session;
  };

  app.options('/api/ios-hls/:token/:file', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.status(204).end();
  });

  app.get('/api/ios-hls/:token/:file', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');

    const token = String(req.params.token || '').trim();
    const file = String(req.params.file || '').trim();
    const targetUrl = decodeGatewayToken(token);

    if (!targetUrl || !targetUrl.startsWith('http')) {
      res.status(400).send('Invalid stream token');
      return;
    }

    try {
      if (file === 'index.m3u8') {
        const session = await ensureIosHlsSession(targetUrl);
        session.lastAccess = Date.now();
        const m3u8Path = path.join(session.dir, 'index.m3u8');
        if (!fs.existsSync(m3u8Path)) {
          res.status(503).send('HLS playlist initializing');
          return;
        }
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.send(fs.readFileSync(m3u8Path, 'utf8'));
        return;
      }

      if (/^seg_\d+\.ts$/.test(file)) {
        const hash = crypto.createHash('sha1').update(targetUrl).digest('hex').slice(0, 16);
        let session = iosHlsSessions.get(hash);
        if (!session) {
          session = await ensureIosHlsSession(targetUrl);
        }
        session.lastAccess = Date.now();
        const segPath = path.join(session.dir, file);

        // Wait briefly if segment is currently being finalized by ffmpeg
        const waitStart = Date.now();
        while (!fs.existsSync(segPath) && Date.now() - waitStart < 3500) {
          await new Promise((r) => setTimeout(r, 50));
        }

        if (!fs.existsSync(segPath)) {
          res.status(404).send('Segment not ready');
          return;
        }

        res.setHeader('Content-Type', 'video/mp2t');
        res.setHeader('Cache-Control', 'public, max-age=600');
        fs.createReadStream(segPath).pipe(res);
        return;
      }

      res.status(404).send('Not found');
    } catch (err) {
      console.error('iOS HLS stream error:', err);
      res.status(502).send('Stream transcode failed');
    }
  });

  // 6c. Embedded MKV Subtitle & Exact Audio-Visual Sync Extractor (/api/subtitles/extract)
  const mkvSubExtractCache = new Map<string, { srt: string; expiresAt: number }>();

  app.get('/api/subtitles/extract', async (req, res) => {
    const streamUrl = String(req.query.url || '').trim();
    const startSec = Math.max(0, Number(req.query.startSec || 0) || 0);
    const windowMode = String(req.query.mode || 'probe').trim(); // 'probe' (fast 6MB header+opening) or 'window' (15-min seek window)

    if (!streamUrl || !streamUrl.startsWith('http')) {
      res.json({ ok: false, srt: '' });
      return;
    }

    const cacheKey = `${streamUrl}::${windowMode}::${Math.floor(startSec / 300)}`;
    const cached = mkvSubExtractCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ ok: true, srt: cached.srt, cached: true });
      return;
    }

    try {
      let extractedSrt = '';

      if (windowMode === 'window' && startSec > 0) {
        // Seek directly over HTTP to startSec and demux 12 minutes of embedded subtitle packets (-vn -an = zero video/audio decode overhead)
        extractedSrt = await new Promise<string>((resolve) => {
          const chunks: Buffer[] = [];
          const ff = spawn(FFMPEG_BIN, [
            '-hide_banner',
            '-loglevel',
            'error',
            '-ss',
            String(startSec),
            '-t',
            '720',
            '-i',
            streamUrl,
            '-vn',
            '-an',
            '-map',
            '0:s:0?',
            '-c:s',
            'srt',
            '-f',
            'srt',
            'pipe:1',
          ]);
          const killTimer = setTimeout(() => {
            try {
              ff.kill('SIGKILL');
            } catch {}
            resolve(Buffer.concat(chunks).toString('utf8'));
          }, 5200);

          ff.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
          ff.on('close', () => {
            clearTimeout(killTimer);
            resolve(Buffer.concat(chunks).toString('utf8'));
          });
          ff.on('error', () => {
            clearTimeout(killTimer);
            resolve('');
          });
        });
      } else {
        // Fast 5.5MB Range probe from byte 0: downloads in ~350ms and gives exact opening embedded subtitle cues for auto-sync!
        const controller = new AbortController();
        const fetchTimer = setTimeout(() => controller.abort(), 4200);
        const upstream = await fetch(streamUrl, {
          signal: controller.signal,
          headers: {
            Range: 'bytes=0-5767167',
            'User-Agent': 'Mozilla/5.0',
          },
        }).finally(() => clearTimeout(fetchTimer));

        if (upstream.ok && upstream.body) {
          const arrayBuf = await upstream.arrayBuffer();
          const inputBuf = Buffer.from(arrayBuf);
          extractedSrt = await new Promise<string>((resolve) => {
            const outChunks: Buffer[] = [];
            const ff = spawn(FFMPEG_BIN, [
              '-hide_banner',
              '-loglevel',
              'error',
              '-i',
              'pipe:0',
              '-vn',
              '-an',
              '-map',
              '0:s:0?',
              '-c:s',
              'srt',
              '-f',
              'srt',
              'pipe:1',
            ]);
            const killTimer = setTimeout(() => {
              try {
                ff.kill('SIGKILL');
              } catch {}
              resolve(Buffer.concat(outChunks).toString('utf8'));
            }, 2500);

            ff.stdout.on('data', (chunk: Buffer) => outChunks.push(chunk));
            ff.stdin.on('error', () => {});
            ff.on('close', () => {
              clearTimeout(killTimer);
              resolve(Buffer.concat(outChunks).toString('utf8'));
            });
            ff.on('error', () => {
              clearTimeout(killTimer);
              resolve('');
            });

            ff.stdin.end(inputBuf);
          });
        }
      }

      if (extractedSrt && extractedSrt.includes('-->')) {
        pruneCacheMap(mkvSubExtractCache, 80);
        mkvSubExtractCache.set(cacheKey, {
          srt: extractedSrt,
          expiresAt: Date.now() + 30 * 60_000,
        });
        res.json({ ok: true, srt: extractedSrt });
        return;
      }
    } catch {
      // ignore probe failure
    }

    res.json({ ok: false, srt: '' });
  });

  // 7. User Movie Requests & Broken Link Reports API
  app.get('/api/requests', (_req, res) => {
    res.json({ ok: true, requests: movieRequestsStore });
  });

  app.post('/api/requests', (req, res) => {
    const title = sanitizeBrandText(String(req.body?.title || '').trim());
    const type = String(req.body?.type || 'MOVIE').toUpperCase() as UserMovieRequest['type'];
    const language = sanitizeBrandText(String(req.body?.language || 'Bangla / Dual Audio').trim());
    const notes = sanitizeBrandText(String(req.body?.notes || '').trim());

    if (!title) {
      res.status(400).json({ ok: false, error: 'অনুগ্রহ করে মুভি বা সিরিজের নাম লিখুন' });
      return;
    }

    const item: UserMovieRequest = {
      id: `req-${Date.now()}`,
      title,
      type: ['MOVIE', 'SERIES', 'ANIME', 'BROKEN_LINK'].includes(type) ? type : 'MOVIE',
      language,
      notes,
      status: 'Queued',
      createdAt: Date.now(),
    };
    movieRequestsStore.unshift(item);
    if (movieRequestsStore.length > 30) movieRequestsStore.pop();

    res.json({ ok: true, request: item, requests: movieRequestsStore });
  });

  // 7a. Per-User Isolated Watchlist & Watch Progress Store (Each user's list & resume state is strictly isolated!)
  interface StoredUserProfile {
    userId: string;
    username: string;
    pinHash: string;
    salt: string;
    isGuest: boolean;
    watchlist: MovieCardItem[];
    continueWatching: any[];
    updatedAt: number;
  }

  const userDataDir = process.env.VERCEL ? '/tmp/cinepulse-users' : path.join(__dirname, 'data');
  const userStorePath = path.join(userDataDir, 'cinepulse-users.json');
  const usersById = new Map<string, StoredUserProfile>();
  const userIdByName = new Map<string, string>();

  const loadUserStore = () => {
    try {
      if (!fs.existsSync(userStorePath)) return;
      const raw = JSON.parse(fs.readFileSync(userStorePath, 'utf8'));
      if (raw && Array.isArray(raw.users)) {
        for (const u of raw.users) {
          if (u && u.userId) {
            usersById.set(String(u.userId), u);
            if (!u.isGuest && u.username) {
              userIdByName.set(String(u.username).toLowerCase(), String(u.userId));
            }
          }
        }
      }
    } catch {
      // ignore corrupted store and start clean
    }
  };
  loadUserStore();

  let userFlushTimer: NodeJS.Timeout | null = null;
  const scheduleFlushUserStore = () => {
    if (userFlushTimer) return;
    userFlushTimer = setTimeout(() => {
      userFlushTimer = null;
      try {
        if (!fs.existsSync(userDataDir)) {
          fs.mkdirSync(userDataDir, { recursive: true });
        }
        const allUsers = Array.from(usersById.values()).slice(-2000);
        const tmpFile = `${userStorePath}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify({ users: allUsers }), 'utf8');
        fs.renameSync(tmpFile, userStorePath);
      } catch {
        // ignore write errors on read-only paths
      }
    }, 600);
  };

  const hashUserPin = (pin: string, salt: string) =>
    crypto.createHmac('sha256', CINEPULSE_AES_KEY).update(`${salt}::${pin}`).digest('hex');

  const signUserToken = (userId: string) => {
    const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() }), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', CINEPULSE_AES_KEY).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  };

  const verifyUserToken = (token: string): string | null => {
    try {
      const [payload, sig] = String(token || '').split('.');
      if (!payload || !sig) return null;
      const expected = crypto.createHmac('sha256', CINEPULSE_AES_KEY).update(payload).digest('base64url');
      if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
        return null;
      }
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return parsed?.uid ? String(parsed.uid) : null;
    } catch {
      return null;
    }
  };

  const setNoSharedCacheHeaders = (res: express.Response) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Vary', 'X-CP-User-Token');
  };

  app.post('/api/user/auth', (req, res) => {
    setNoSharedCacheHeaders(res);
    const mode = String(req.body?.mode || 'guest').trim();
    const rawUsername = String(req.body?.username || '')
      .trim()
      .replace(/\s+/g, ' ');
    const pin = String(req.body?.pin || '').trim();

    if (mode === 'guest') {
      const uid = `u_${crypto.randomBytes(9).toString('hex')}`;
      const shortTag = uid.slice(-4).toUpperCase();
      const profile: StoredUserProfile = {
        userId: uid,
        username: `Guest-${shortTag}`,
        pinHash: '',
        salt: '',
        isGuest: true,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now(),
      };
      usersById.set(uid, profile);
      scheduleFlushUserStore();
      res.json({
        ok: true,
        user: {
          userId: profile.userId,
          username: profile.username,
          isGuest: true,
          token: signUserToken(profile.userId),
          watchlist: [],
          continueWatching: [],
        },
      });
      return;
    }

    if (rawUsername.length < 2 || rawUsername.length > 24) {
      res.status(400).json({ ok: false, error: 'ইউজারনেম কমপক্ষে ২ থেকে ২৪ অক্ষরের হতে হবে' });
      return;
    }
    if (pin.length < 4 || pin.length > 24) {
      res.status(400).json({ ok: false, error: 'পিন/পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে' });
      return;
    }

    const lowerName = rawUsername.toLowerCase();

    if (mode === 'register') {
      if (userIdByName.has(lowerName)) {
        res.status(409).json({ ok: false, error: 'এই ইউজারনেমটি আগে থেকেই নেওয়া আছে—অন্য নাম দিন বা লগইন করুন' });
        return;
      }
      const uid = `u_${crypto.randomBytes(9).toString('hex')}`;
      const salt = crypto.randomBytes(8).toString('hex');
      const profile: StoredUserProfile = {
        userId: uid,
        username: rawUsername,
        pinHash: hashUserPin(pin, salt),
        salt,
        isGuest: false,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now(),
      };
      usersById.set(uid, profile);
      userIdByName.set(lowerName, uid);
      scheduleFlushUserStore();
      res.json({
        ok: true,
        user: {
          userId: profile.userId,
          username: profile.username,
          isGuest: false,
          token: signUserToken(profile.userId),
          watchlist: [],
          continueWatching: [],
        },
      });
      return;
    }

    if (mode === 'login') {
      const existingUid = userIdByName.get(lowerName);
      const profile = existingUid ? usersById.get(existingUid) : undefined;
      if (!profile || profile.isGuest) {
        res.status(404).json({ ok: false, error: 'এই নামে কোনো একাউন্ট পাওয়া যায়নি' });
        return;
      }
      if (hashUserPin(pin, profile.salt) !== profile.pinHash) {
        res.status(401).json({ ok: false, error: 'পিন বা পাসওয়ার্ড ভুল হয়েছে' });
        return;
      }
      res.json({
        ok: true,
        user: {
          userId: profile.userId,
          username: profile.username,
          isGuest: false,
          token: signUserToken(profile.userId),
          watchlist: profile.watchlist || [],
          continueWatching: profile.continueWatching || [],
        },
      });
      return;
    }

    res.status(400).json({ ok: false, error: 'Invalid auth mode' });
  });

  app.get('/api/user/me', (req, res) => {
    setNoSharedCacheHeaders(res);
    const token = String(req.headers['x-cp-user-token'] || '').trim();
    const uid = verifyUserToken(token);
    if (!uid) {
      res.status(401).json({ ok: false, error: 'Invalid session' });
      return;
    }
    let profile = usersById.get(uid);
    if (!profile) {
      // Recreate isolated empty guest profile cleanly if server restarted before flush
      profile = {
        userId: uid,
        username: `User-${uid.slice(-4).toUpperCase()}`,
        pinHash: '',
        salt: '',
        isGuest: true,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now(),
      };
      usersById.set(uid, profile);
      scheduleFlushUserStore();
    }
    res.json({
      ok: true,
      user: {
        userId: profile.userId,
        username: profile.username,
        isGuest: profile.isGuest,
        token,
        watchlist: profile.watchlist || [],
        continueWatching: profile.continueWatching || [],
      },
    });
  });

  app.put('/api/user/state', (req, res) => {
    setNoSharedCacheHeaders(res);
    const token = String(req.headers['x-cp-user-token'] || '').trim();
    const uid = verifyUserToken(token);
    if (!uid) {
      res.status(401).json({ ok: false, error: 'Invalid user session' });
      return;
    }
    let profile = usersById.get(uid);
    if (!profile) {
      profile = {
        userId: uid,
        username: `User-${uid.slice(-4).toUpperCase()}`,
        pinHash: '',
        salt: '',
        isGuest: true,
        watchlist: [],
        continueWatching: [],
        updatedAt: Date.now(),
      };
      usersById.set(uid, profile);
    }
    if (Array.isArray(req.body?.watchlist)) {
      profile.watchlist = req.body.watchlist.slice(0, 200);
    }
    if (Array.isArray(req.body?.continueWatching)) {
      profile.continueWatching = req.body.continueWatching.slice(0, 30);
    }
    profile.updatedAt = Date.now();
    scheduleFlushUserStore();
    res.json({ ok: true, updatedAt: profile.updatedAt });
  });

  // 7b. Global Live Notifications API (New Movie Uploads + Popular High-Rating Movies Broadcast for Everyone)
  app.get('/api/notifications', (_req, res) => {
    const notifications = buildGlobalNotifications();
    res.json({
      ok: true,
      serverTime: Date.now(),
      notifications,
    });
  });

  app.post('/api/notifications/broadcast', (req, res) => {
    const rawMovie = req.body?.movie as MovieCardItem | undefined;
    const category =
      req.body?.category === 'TOP_RATED_POPULAR' ? 'TOP_RATED_POPULAR' : 'NEW_UPLOAD';

    if (!rawMovie || !rawMovie.title || !rawMovie.path) {
      res.status(400).json({ ok: false, error: 'Invalid movie payload for broadcast' });
      return;
    }

    const normMovie = normalizeMovieCardItem(rawMovie, Date.now());
    const ratingNum = parseFloat(normMovie.rating || '9.2') || 9.2;
    const broadcastItem: GlobalMovieNotification = {
      id: `notif-live-${Date.now()}-${normMovie.id}`,
      category,
      badgeText:
        category === 'TOP_RATED_POPULAR'
          ? `জনপ্রিয় ধামাকা • ★ ${ratingNum.toFixed(1)}`
          : 'মাত্র আপলোড হলো 🔥',
      headlineBn:
        category === 'TOP_RATED_POPULAR'
          ? `সবার জন্য হাই-রেটিং জনপ্রিয় মুভি অ্যালার্ট: ${normMovie.title}`
          : `নতুন মুভি আপলোড অ্যালার্ট (সবার জন্য): ${normMovie.title}`,
      subtitleBn: `${normMovie.language || 'Multi Audio'} • ${normMovie.quality || '1080p Full HD'} • রেটিং ★ ${ratingNum.toFixed(1)}`,
      movie: normMovie,
      createdAt: Date.now(),
      ratingScore: ratingNum,
    };

    customBroadcastNotifications.unshift(broadcastItem);
    if (customBroadcastNotifications.length > 12) {
      customBroadcastNotifications.pop();
    }

    res.json({
      ok: true,
      broadcast: broadcastItem,
      notifications: buildGlobalNotifications(),
    });
  });

  // 8. Ultra-Stealth White-Label Proxy Mode (Hides all upstream logos, links, sidebars & intro sounds)
  app.get('/api/proxy-page', async (req, res) => {
    const rawPath = String(req.query.path || '/').trim();
    const nodeId = String(req.query.node || '').trim();

    try {
      const { html, finalOrigin } = await fetchFromMirrors(rawPath, nodeId);
      let processed = html;

      // Remove iOS redirect & ad scripts
      processed = processed
        .replace(/<script>\(function\(\)\{try\{var ua=navigator\.userAgent[\s\S]*?<\/script>/i, '')
        .replace(/<script[^>]*id=["']mlbd-display-ads[^"']*["'][^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<script[^>]*id=["']mlbd-click-ads[^"']*["'][^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/\/mlbd-adopen\.php/g, '/api/noop')
        .replace(/MovieLinkBD/gi, 'CinePulse HD')
        .replace(/movielinkbd\.[a-z]+/gi, 'CinePulse');

      const stealthBridge = `
        <base href="${finalOrigin}/" />
        <style>
          #mlbd-adfree, .mlbd-ad-slot, [data-mlbd-ad], #mlbd-install,
          header .logo, .site-logo, .telegram-join, .tg-banner, .social-links,
          a[href*="t.me"], a[href*="telegram"], .footer, footer {
            display: none !important;
          }
        </style>
        <script>
          // Mute any automatic intro sound or page audio synth
          try {
            window.Audio = function() {
              return { play: function(){ return Promise.resolve(); }, pause: function(){}, addEventListener: function(){} };
            };
            if (window.speechSynthesis) {
              window.speechSynthesis.speak = function() {};
            }
          } catch (_) {}

          document.addEventListener('click', function(e) {
            var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
            if (!a) return;
            var href = a.getAttribute('href') || '';
            if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
            try {
              var u = new URL(href, '${finalOrigin}');
              if (u.hostname.includes('movielinkbd')) {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = '/api/proxy-page?path=' + encodeURIComponent(u.pathname + u.search);
              }
            } catch (_) {}
          }, true);
        </script>
      `;

      processed = processed.replace(/<head[^>]*>/i, (match) => `${match}${stealthBridge}`);

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(processed);
    } catch {
      res.status(502).send(`
        <!doctype html>
        <html>
          <body style="background:#090b10;color:#f1f5f9;font-family:sans-serif;padding:2rem;text-align:center;">
            <h3>সার্ভারের সাথে সংযোগ করা যাচ্ছে না</h3>
            <p>অনুগ্রহ করে অ্যাপের মেইন ভিউ ব্যবহার করুন অথবা অন্য Server Node নির্বাচন করুন।</p>
          </body>
        </html>
      `);
    }
  });

  app.head(['/api/health', '/ping'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).end();
  });

  app.get(['/api/health', '/ping'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      service: 'CinePulse HD',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: Date.now(),
    });
  });

  app.all('/api/noop', (_req, res) => {
    res.status(204).end();
  });

  // Never serve expired static db-shards (HTTP 410 Gone URLs) — force clients to use live /api/details
  app.get('/db-shards/:file', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({ details: {} });
  });

  // Self-healing Service Worker endpoint: immediately wipes any stale Workbox precaches on Render and reloads clients
  app.get(['/sw.js', '/dev-sw.js'], (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.send(`
      self.addEventListener('install', () => {
        self.skipWaiting();
      });
      self.addEventListener('activate', (event) => {
        event.waitUntil(
          (async () => {
            try {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            } catch (_) {}
            try {
              await self.registration.unregister();
            } catch (_) {}
            try {
              await self.clients.claim();
              const windowClients = await self.clients.matchAll({ type: 'window' });
              for (const client of windowClients) {
                client.navigate(client.url);
              }
            } catch (_) {}
          })()
        );
      });
    `);
  });

  if (serverless || process.env.VERCEL) {
    // Public movie web UI disabled on Vercel to preserve Fluid Active CPU for Client API, /trial, /admin & Telegram Bot.
    // Webhook is already registered in Telegram; manual re-sync remains available via /api/admin/telegram/sync.
    app.get('*', (_req, res) => {
      res.redirect(302, '/trial');
    });
    return app;
  }

  if (process.env.NODE_ENV !== 'production') {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('.html') ||
            filePath.endsWith('.json') ||
            filePath.endsWith('.webmanifest') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('registerSW.js')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`CinePulse HD Cinema Server running on http://0.0.0.0:${PORT}`);

    // Start Telegram Admin Bot AFTER server is listening so webhook registration succeeds reliably on Render
    telegramBotRef?.start();

    // Immediately warm MovieBox + MovieLinkBD discovery, Home shelves, and top categories in background!
    setTimeout(() => {
      void discoverActiveMovieLinkBdOrigin(true).catch(() => {});
      void getMovieBoxBearerToken(true).catch(() => {});
      void fetchMovieBoxHomePayload().catch(() => {});
      void syncLiveCategories();
    }, 100).unref();
    setInterval(() => {
      void discoverActiveMovieLinkBdOrigin(true).catch(() => {});
    }, 15 * 60_000).unref();
    setInterval(syncLiveCategories, 300_000).unref();

    // Periodic 60-second RAM Sweeper + Termux OOM Guard: evicts expired entries & trims heavy buffers under memory pressure
    setInterval(() => {
      sweepExpiredCacheMap(catalogCache);
      sweepExpiredCacheMap(detailCache);
      sweepExpiredCacheMap(detailTitleCache);
      sweepExpiredCacheMap(mirrorHtmlCache);
      sweepExpiredCacheMap(mlbdFslResolveCache);
      sweepExpiredCacheMap(mbSearchCache);
      sweepExpiredCacheMap(mbPlayStreamCache);
      sweepExpiredCacheMap(mbCaptionCache);
      sweepExpiredCacheMap(mbSrtTextCache);
      sweepExpiredCacheMap(mbStartupChunkCache);
      sweepExpiredCacheMap(imageProxyCache);
      const nowSweep = Date.now();
      for (const [ip, rl] of apiRateMap.entries()) {
        if (!rl || rl.resetAt <= nowSweep) apiRateMap.delete(ip);
      }
      pruneCacheMap(imdbIdCache, 120);
      pruneCacheMap(tmdbIdCache, 120);
      pruneCacheMap(cinemetaSeasonsCache, 80);
      const rssMb = process.memoryUsage().rss / (1024 * 1024);
      if (rssMb > 260) {
        pruneCacheMap(imageProxyCache, 10);
        pruneCacheMap(mbStartupChunkCache, 4);
        pruneCacheMap(mirrorHtmlCache, 12);
      }
    }, 60_000).unref();

    // Automatic Keep-Alive Self-Ping (every 8 minutes when external URL is configured)
    const hfSpaceUrl = process.env.SPACE_HOST
      ? `https://${String(process.env.SPACE_HOST).trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`
      : '';
    const externalUrl = (
      process.env.KEEP_ALIVE_URL ||
      process.env.APP_URL ||
      process.env.RENDER_EXTERNAL_URL ||
      hfSpaceUrl ||
      ''
    ).replace(/\/+$/, '');
    if (externalUrl && externalUrl.startsWith('http')) {
      setInterval(() => {
        fetch(`${externalUrl}/ping`, {
          headers: { 'User-Agent': 'CinePulse-KeepAlive/1.0' },
          signal: AbortSignal.timeout(8000),
        }).catch(() => {});
      }, 8 * 60 * 1000).unref();
    }
  });

  // Prevent zombie/hung sockets behind Cloudflare Tunnel / Termux mobile networks
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;
  httpServer.requestTimeout = 30_000;
  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    console.error('CinePulse HTTP server error:', err?.code || err?.message || err);
  });

  return app;
}

let cachedServerlessAppPromise: Promise<express.Express> | null = null;

export function getServerlessApp(): Promise<express.Express> {
  if (!cachedServerlessAppPromise) {
    cachedServerlessAppPromise = startServer(true).catch((err) => {
      cachedServerlessAppPromise = null;
      throw err;
    });
  }
  return cachedServerlessAppPromise;
}

if (!process.env.VERCEL) {
  void startServer(false);
}

