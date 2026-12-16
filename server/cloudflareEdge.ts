import crypto from 'crypto';

/**
 * Cloudflare Worker Edge Offload Helper
 * -------------------------------------
 * When `CLOUDFLARE_WORKER_URL` is configured (e.g. https://cinepulse-edge.yourname.workers.dev),
 * CinePulse offloads video streaming (`proxyUrl`), HLS segments, and subtitle delivery (`vttUrl`/`proxyUrl`)
 * directly to the Cloudflare Worker edge — dropping Render video bandwidth & RAM load to ~0.
 *
 * Security:
 * - If `CF_WORKER_SECRET` is set (recommended), every edge URL is HMAC-SHA256 signed with an expiry timestamp.
 * - Even without a secret, the Cloudflare Worker enforces a strict trusted-CDN allowlist and blocks private IPs.
 */

export function getCloudflareWorkerBaseUrl(): string {
  const raw = String(process.env.CLOUDFLARE_WORKER_URL || '').trim();
  if (!raw || !/^https?:\/\//i.test(raw)) return '';
  return raw.replace(/\/+$/, '');
}

export function getCloudflareWorkerSecret(): string {
  return String(process.env.CF_WORKER_SECRET || '').trim();
}

export function isCloudflareEdgeEnabled(): boolean {
  return getCloudflareWorkerBaseUrl().length > 0;
}

/**
 * MovieBox's Alibaba Cloud Tengine video CDN (`*.hakunaymatata.com`) returns HTTP 427 Forbidden
 * specifically to Cloudflare Workers egress IPs (AS13335), while allowing subtitles and MovieLinkBD CDN (`fsl.movielink.tv`).
 * Returning false here keeps MovieBox web-browser `proxyUrl` 100% playable (206 video/mp4) via Render passthrough,
 * while Mobile Apps still stream `source.url` directly with 0 bytes on Render, and MovieLinkBD streams + Subtitles + API Cache
 * all stay 100% offloaded on Cloudflare Worker!
 */
export function canCloudflareOffloadStreamUrl(targetUrl: string): boolean {
  if (!isCloudflareEdgeEnabled()) return false;
  try {
    const host = new URL(targetUrl).hostname.toLowerCase();
    if (
      host === 'hakunaymatata.com' ||
      host.endsWith('.hakunaymatata.com') ||
      host === 'valiw.com' ||
      host.endsWith('.valiw.com')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function inferDefaultStreamReferer(targetUrl: string): string {
  if (/workers\.dev|r2\.dev|fsldownload|movielinkbd|fsl\.movielink\.tv|movielink\.tv/i.test(targetUrl)) {
    return 'https://movielinkbd.at/';
  }
  return 'https://movie-box.co/';
}

export interface BuildCfEdgeUrlOptions {
  referer?: string;
  filename?: string;
  download?: boolean;
  ttlSec?: number;
  kind?: 'stream' | 'sub';
  format?: 'vtt' | 'srt';
}

export function buildCloudflareEdgeUrl(
  targetUrl: string,
  opts: BuildCfEdgeUrlOptions = {}
): string | null {
  const base = getCloudflareWorkerBaseUrl();
  if (!base) return null;
  const cleanTarget = (targetUrl || '').trim();
  if (!/^https?:\/\//i.test(cleanTarget)) return null;

  const kind: 'stream' | 'sub' = opts.kind === 'sub' ? 'sub' : 'stream';
  if (kind === 'stream' && !canCloudflareOffloadStreamUrl(cleanTarget)) {
    return null;
  }
  const ttlSec = Math.max(60, Math.min(24 * 3600, opts.ttlSec ?? 6 * 3600));
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const u = Buffer.from(cleanTarget, 'utf8').toString('base64url');
  const referer = (opts.referer || inferDefaultStreamReferer(cleanTarget)).trim();

  const params = new URLSearchParams();
  params.set('u', u);
  params.set('exp', String(exp));
  if (referer) {
    params.set('r', referer);
  }
  if (kind === 'stream') {
    if (opts.download) params.set('dl', '1');
    if (opts.filename) {
      const safeName = opts.filename
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 96);
      if (safeName) params.set('name', safeName);
    }
  } else if (opts.format === 'vtt') {
    params.set('format', 'vtt');
  }

  const secret = getCloudflareWorkerSecret();
  if (secret) {
    const sig = crypto
      .createHmac('sha256', secret)
      .update(`${kind}:${u}:${exp}`)
      .digest('base64url');
    params.set('sig', sig);
  }

  return `${base}/${kind}?${params.toString()}`;
}
