import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import {
  SUBSCRIPTION_PLANS,
  type SubscriptionPlan,
  type ZeroBloatApiKeyStore,
} from './apiKeyStore.ts';

interface TelegramUser {
  id: number;
  username?: string;
  first_name?: string;
}

interface TelegramMessage {
  message_id: number;
  text?: string;
  from?: TelegramUser;
  chat: { id: number; type: string };
}

interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage;
  data?: string;
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

type ButtonStyle = 'success' | 'danger' | 'primary';

interface InlineButton {
  text: string;
  callback_data?: string;
  url?: string;
  style?: ButtonStyle;
}

interface InlineKeyboardMarkup {
  inline_keyboard: InlineButton[][];
}

interface PendingNewKeyWizard {
  plan: SubscriptionPlan;
  expiresAt: number;
}

export interface TelegramBotHooks {
  getLiveHealthSummary: () => Promise<string>;
}

export interface TelegramBotStatus {
  configured: boolean;
  mode: 'webhook' | 'polling' | 'disabled';
  botUsername: string | null;
  adminCount: number;
  webhookUrl: string | null;
  webhookSecretEnabled: boolean;
  lastSyncOk: boolean;
  lastSyncAt: number | null;
  lastError: string | null;
  updatesHandled: number;
}

export interface TelegramBotController {
  start: () => void;
  syncWebhook: () => Promise<{ ok: boolean; mode: string; detail: string }>;
  getStatus: () => TelegramBotStatus;
}

function stripWrappingQuotes(raw: string): string {
  return raw.trim().replace(/^["']+|["']+$/g, '').trim();
}

function stripStylesFromMarkup(markup: InlineKeyboardMarkup): InlineKeyboardMarkup {
  return {
    inline_keyboard: markup.inline_keyboard.map((row) =>
      row.map(({ style: _omit, ...rest }) => rest)
    ),
  };
}

const KEYS_PER_PAGE = 6;

export function attachTelegramAdminBot(
  app: Express,
  keyStore: ZeroBloatApiKeyStore,
  hooks: TelegramBotHooks
): TelegramBotController {
  const rawToken = stripWrappingQuotes(process.env.TELEGRAM_BOT_TOKEN || '');
  // Guard against common copy-paste mistake like "bot123456:ABC..."
  const token = rawToken.replace(/^bot(?=\d+:)/i, '');

  const rawAdminEntries = stripWrappingQuotes(process.env.TELEGRAM_ADMIN_IDS || '')
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const invalidAdminEntries = rawAdminEntries.filter((s) => !/^\d+$/.test(s));
  const adminIds = new Set(rawAdminEntries.filter((s) => /^\d+$/.test(s)));

  if (invalidAdminEntries.length > 0) {
    console.warn(
      `[TelegramBot] Ignored non-numeric TELEGRAM_ADMIN_IDS entries (${invalidAdminEntries.length}). Use numeric Telegram user IDs (e.g. from @userinfobot), not @usernames.`
    );
  }

  const rawWebhookSecret = stripWrappingQuotes(process.env.TELEGRAM_WEBHOOK_SECRET || '');
  // Telegram setWebhook only accepts [A-Za-z0-9_-]{1,256} for secret_token
  const effectiveWebhookSecret = rawWebhookSecret
    ? /^[A-Za-z0-9_-]{1,256}$/.test(rawWebhookSecret)
      ? rawWebhookSecret
      : crypto.createHash('sha256').update(rawWebhookSecret).digest('base64url')
    : '';

  const hfSpaceUrl = process.env.SPACE_HOST
    ? `https://${stripWrappingQuotes(process.env.SPACE_HOST).replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`
    : '';
  const vercelHost = stripWrappingQuotes(
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || ''
  )
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const vercelUrl = vercelHost ? `https://${vercelHost}` : '';
  const externalUrl = stripWrappingQuotes(
    process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || hfSpaceUrl || vercelUrl || ''
  ).replace(/\/+$/, '');

  const status: TelegramBotStatus = {
    configured: Boolean(token),
    mode: !token ? 'disabled' : externalUrl.startsWith('https://') ? 'webhook' : 'polling',
    botUsername: null,
    adminCount: adminIds.size,
    webhookUrl:
      token && externalUrl.startsWith('https://')
        ? `${externalUrl}/api/telegram/webhook`
        : null,
    webhookSecretEnabled: Boolean(effectiveWebhookSecret),
    lastSyncOk: false,
    lastSyncAt: null,
    lastError: null,
    updatesHandled: 0,
  };

  // Ephemeral wizard state per admin user (auto-expires after 5 minutes)
  const pendingWizards = new Map<string, PendingNewKeyWizard>();
  // Ephemeral 15-min cache of freshly created raw keys so admin can tap "Send Client Delivery Pack" (never persisted!)
  const recentRawKeys = new Map<string, { rawKey: string; expiresAt: number }>();
  let started = false;

  function cacheRecentRawKey(keyId: string, rawKey: string): void {
    const now = Date.now();
    for (const [id, entry] of recentRawKeys) {
      if (entry.expiresAt <= now) recentRawKeys.delete(id);
    }
    recentRawKeys.set(keyId, { rawKey, expiresAt: now + 15 * 60_000 });
  }

  function getRecentRawKey(keyId: string): string | null {
    const hit = recentRawKeys.get(keyId);
    if (!hit) return null;
    if (hit.expiresAt <= Date.now()) {
      recentRawKeys.delete(keyId);
      return null;
    }
    return hit.rawKey;
  }

  async function callTelegramApi<T = unknown>(
    method: string,
    body?: Record<string, unknown>,
    timeoutMs = 10_000
  ): Promise<{ ok: boolean; status: number; result?: T; description?: string }> {
    if (!token) {
      return { ok: false, status: 0, description: 'TELEGRAM_BOT_TOKEN not configured' };
    }
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: body ? 'POST' : 'GET',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: T;
        description?: string;
      };
      return {
        ok: Boolean(res.ok && json.ok),
        status: res.status,
        result: json.result,
        description: json.description || (res.ok ? undefined : `HTTP ${res.status}`),
      };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        description: (err as Error)?.message || 'Network error',
      };
    }
  }

  async function sendTelegramMessage(
    chatId: number,
    text: string,
    replyMarkup?: InlineKeyboardMarkup
  ): Promise<void> {
    if (!token) return;
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    };
    let resp = await callTelegramApi('sendMessage', payload, 8000);
    if (!resp.ok && replyMarkup && resp.status === 400 && /style/i.test(resp.description || '')) {
      resp = await callTelegramApi(
        'sendMessage',
        { ...payload, reply_markup: stripStylesFromMarkup(replyMarkup) },
        8000
      );
    }
    if (!resp.ok) {
      console.warn(`[TelegramBot] sendMessage failed: ${resp.description || 'unknown error'}`);
    }
  }

  async function editTelegramMessage(
    chatId: number,
    messageId: number,
    text: string,
    replyMarkup?: InlineKeyboardMarkup
  ): Promise<void> {
    if (!token) return;
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    };
    let resp = await callTelegramApi('editMessageText', payload, 8000);
    if (!resp.ok && replyMarkup && resp.status === 400 && /style/i.test(resp.description || '')) {
      resp = await callTelegramApi(
        'editMessageText',
        { ...payload, reply_markup: stripStylesFromMarkup(replyMarkup) },
        8000
      );
    }
    if (!resp.ok) {
      const desc = resp.description || '';
      if (/message is not modified/i.test(desc)) return;
      // If message can no longer be edited, send a fresh message so user is never stuck
      await sendTelegramMessage(chatId, text, replyMarkup);
    }
  }

  async function answerCallback(
    callbackQueryId: string,
    text?: string,
    showAlert = false
  ): Promise<void> {
    if (!token) return;
    await callTelegramApi(
      'answerCallbackQuery',
      {
        callback_query_id: callbackQueryId,
        ...(text ? { text: text.slice(0, 180) } : {}),
        ...(showAlert ? { show_alert: true } : {}),
      },
      6000
    );
  }

  function escapeHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function formatExpiry(exp: number | null): string {
    if (exp === null) return 'Lifetime';
    const diffMs = exp - Date.now();
    const dateStr = new Date(exp).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    if (diffMs <= 0) return `${dateStr} (EXPIRED)`;
    const totalMins = Math.ceil(diffMs / 60_000);
    if (totalMins < 60) return `${dateStr} (${totalMins}m left)`;
    const totalHours = Math.floor(totalMins / 60);
    const remMins = totalMins % 60;
    if (totalHours < 48) {
      return `${dateStr} (${totalHours}h${remMins > 0 ? ` ${remMins}m` : ''} left)`;
    }
    const diffDays = Math.ceil(diffMs / 86_400_000);
    return `${new Date(exp).toISOString().slice(0, 10)} (${diffDays}d left)`;
  }

  function formatShortExpiry(exp: number | null): string {
    if (exp === null) return 'Life';
    const diffMs = exp - Date.now();
    if (diffMs <= 0) return 'EXP';
    const totalMins = Math.ceil(diffMs / 60_000);
    if (totalMins < 60) return `${totalMins}m`;
    const totalHours = Math.ceil(diffMs / 3_600_000);
    if (totalHours < 48) return `${totalHours}h`;
    const diffDays = Math.ceil(diffMs / 86_400_000);
    return `${diffDays}d`;
  }

  function parseOptionalLock(lockRaw: string): {
    allowedDomains: string[];
    allowedPackages: string[];
  } {
    const allowedDomains: string[] = [];
    const allowedPackages: string[] = [];
    const clean = (lockRaw || '').trim();
    // Ignore literal example placeholders like [domain_or_pkg] or <domain>
    if (!clean || /^[\[<].*[\]>]$/.test(clean)) return { allowedDomains, allowedPackages };
    if (clean.startsWith('pkg:')) {
      allowedPackages.push(clean.slice(4));
    } else if (
      /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/i.test(clean) &&
      !/\.(com|net|org|io|app|xyz|co|in|bd|dev|pages\.dev|vercel\.app)$/i.test(clean)
    ) {
      allowedPackages.push(clean);
    } else {
      allowedDomains.push(clean);
    }
    return { allowedDomains, allowedPackages };
  }

  function getBaseUrl(): string {
    const cfEdge = stripWrappingQuotes(process.env.CLOUDFLARE_WORKER_URL || '').replace(/\/+$/, '');
    if (cfEdge.startsWith('https://') || cfEdge.startsWith('http://')) {
      return cfEdge;
    }
    return externalUrl || 'https://YOUR-API-DOMAIN';
  }

  // ---- Screen Builders (Green = success, Red = danger, Blue = primary) ----

  function buildMainMenuView(): { text: string; markup: InlineKeyboardMarkup } {
    const st = keyStore.getStats();
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    const text = [
      '🎬 <b>CinePulse API Control Panel</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      `🟢 Active Keys: <b>${st.activeKeys}</b> / ${st.totalKeys}   •   ⛔ Paused: <b>${st.pausedOrRevokedKeys}</b>`,
      `⚡ Total API Hits: <b>${st.totalHits.toLocaleString()}</b>`,
      `💾 DB: <b>${(st.storageBytes / 1024).toFixed(2)} KB</b>   •   🧠 RAM: <b>${memMb} MB</b>`,
      '',
      '👇 <i>যেকোনো বাটনে ট্যাপ করে কন্ট্রোল করুন:</i>',
    ].join('\n');

    const rows: InlineButton[][] = [
      [
        {
          text: '⚡ Instant 1h Demo',
          callback_data: 'nk:instant:trial1h',
          style: 'success',
        },
        {
          text: '⏱️ Instant 24h Trial',
          callback_data: 'nk:instant:trial24h',
          style: 'success',
        },
      ],
      [
        {
          text: '➕ Create Custom Key (All Plans)',
          callback_data: 'menu:newkey',
          style: 'primary',
        },
      ],
      [
        {
          text: '🔑 All API Keys',
          callback_data: 'menu:keys:0',
          style: 'success',
        },
        {
          text: '⛔ Ban / Delete Key',
          callback_data: 'menu:manage:0',
          style: 'danger',
        },
      ],
      [
        {
          text: '⏳ Expiring Soon (24h)',
          callback_data: 'menu:expiring',
          style: 'primary',
        },
        {
          text: '🧹 Clean Expired',
          callback_data: 'menu:cleanexpired',
          style: 'danger',
        },
      ],
      [
        {
          text: '📊 Server Stats',
          callback_data: 'menu:stats',
          style: 'success',
        },
        {
          text: '🩺 Live Health',
          callback_data: 'menu:health',
          style: 'primary',
        },
      ],
      [
        {
          text: '📡 All 25 API Endpoints',
          callback_data: 'ep:cat:core',
          style: 'primary',
        },
        ...(externalUrl.startsWith('https://')
          ? [
              {
                text: '🧪 Live Tester Portal',
                url: `${externalUrl}/tester`,
                style: 'success' as ButtonStyle,
              },
            ]
          : []),
      ],
      [
        ...(externalUrl.startsWith('https://')
          ? [
              {
                text: '🌐 Web Admin Panel',
                url: `${externalUrl}/admin`,
                style: 'primary' as ButtonStyle,
              },
            ]
          : []),
        {
          text: '📖 Commands',
          callback_data: 'menu:help',
          style: 'danger',
        },
      ],
    ];

    return { text, markup: { inline_keyboard: rows } };
  }

  function buildEndpointsCategoryView(
    cat: 'core' | 'media' | 'discover' | 'sports' | 'code'
  ): { text: string; markup: InlineKeyboardMarkup } {
    const base = escapeHtml(getBaseUrl());
    let body = '';

    if (cat === 'core') {
      body = [
        '🎬 <b>Core Dual-Source Endpoints (MovieBox + MovieLinkBD)</b>',
        '━━━━━━━━━━━━━━━━━━━━━━',
        `🌐 Base URL: <code>${base}</code>`,
        '🔐 Auth: Header <code>x-api-key: YOUR_KEY</code> অথবা <code>&amp;api_key=YOUR_KEY</code>',
        '',
        '1️⃣ <b>Home (Slideshow + Shelves + MLBD Latest)</b>',
        `<code>${base}/api/v1/home?source=all</code>`,
        '   <i>source: all | moviebox | movielinkbd</i>',
        '',
        '2️⃣ <b>Category / Catalog List</b>',
        `<code>${base}/api/v1/catalog?category=/&amp;page=1&amp;source=all</code>`,
        '',
        '3️⃣ <b>Dual-Site Search (Separated Results)</b>',
        `<code>${base}/api/v1/search?q=Inception&amp;page=1&amp;source=all</code>`,
        '',
        '4️⃣ <b>Live Search Suggestions</b>',
        `<code>${base}/api/v1/suggest?q=aven&amp;source=all</code>`,
        '',
        '5️⃣ <b>Last 24h New Uploads</b>',
        `<code>${base}/api/v1/updates-24h?source=all</code>`,
      ].join('\n');
    } else if (cat === 'media') {
      body = [
        '🎞️ <b>Details, Direct MP4 Streams &amp; Subtitles (6)</b>',
        '━━━━━━━━━━━━━━━━━━━━━━',
        '6️⃣ <b>Movie / Series Full Details (By Title OR ID)</b>',
        `<code>${base}/api/v1/details?title=Squid+Game</code>`,
        `<code>${base}/api/v1/details?id={subjectId}&amp;slug={detailPath}</code>`,
        `<code>${base}/api/v1/details?path=/movie-slug/</code> <i>(MovieLinkBD)</i>`,
        '',
        '7️⃣ <b>Direct Stream &amp; Download URLs (By Title OR ID)</b>',
        `<code>${base}/api/v1/stream?title=Squid+Game&amp;se=1&amp;ep=1</code>`,
        `<code>${base}/api/v1/stream?subjectId={id}&amp;detailPath={slug}&amp;se=1&amp;ep=1</code>`,
        '',
        '8️⃣ <b>Multi-Language Subtitles (SRT/VTT)</b>',
        `<code>${base}/api/v1/captions?subjectId={id}&amp;streamId={streamId}</code>`,
        '',
        '9️⃣ <b>Related / Recommendations</b>',
        `<code>${base}/api/v1/related?subjectId={id}&amp;page=1</code>`,
        '',
        '🔟 <b>Comments &amp; Reviews</b>',
        `<code>${base}/api/v1/comments?subjectId={id}&amp;page=0</code>`,
        '',
        '1️⃣1️⃣ <b>Cast / Actor Filmography</b>',
        `<code>${base}/api/v1/staff?staffId={id}&amp;page=1</code>`,
      ].join('\n');
    } else if (cat === 'discover') {
      body = [
        '🔥 <b>Trending, Ranking &amp; Filter Endpoints (7)</b>',
        '━━━━━━━━━━━━━━━━━━━━━━',
        '1️⃣2️⃣ <b>Trending Now</b>',
        `<code>${base}/api/v1/trending?page=1&amp;perPage=28</code>`,
        '',
        '1️⃣3️⃣ <b>Top Ranking Charts</b>',
        `<code>${base}/api/v1/ranking?id=872031290915189720&amp;page=1</code>`,
        '',
        '1️⃣4️⃣ <b>Hot Search Keywords</b>',
        `<code>${base}/api/v1/hot-search</code>`,
        '',
        '1️⃣5️⃣ <b>Dual-Site Filter (Genre / Lang / Cat / Year)</b>',
        `<code>${base}/api/v1/filter?source=all&amp;cat=movies&amp;genre=action&amp;lang=bangla&amp;year=2025</code>`,
        '',
        '1️⃣6️⃣ <b>Filter Options + All Categories / 17 OTTs / Collections</b>',
        `<code>${base}/api/v1/filter-options</code>`,
        `<code>${base}/api/v1/categories</code>`,
        '',
        '1️⃣7️⃣ <b>OTT Platform Hub (Chorki / Hoichoi / Netflix / Prime / Zee5)</b>',
        `<code>${base}/api/v1/platform?platform=chorki&amp;source=all&amp;page=1</code>`,
        '',
        '1️⃣8️⃣ <b>Coming Soon / Upcoming &amp; Movie Reels Feed (MP4 + ShortTV)</b>',
        `<code>${base}/api/v1/upcoming?page=1&amp;lang=en</code>`,
        `<code>${base}/api/v1/reels?type=all&amp;page=1&amp;perPage=20</code>`,
      ].join('\n');
    } else if (cat === 'sports') {
      body = [
        '⚽ <b>Live Sports, Navigation &amp; Key Status (5)</b>',
        '━━━━━━━━━━━━━━━━━━━━━━',
        '1️⃣9️⃣ <b>Live Sports Matches</b>',
        `<code>${base}/api/v1/sports/matches</code>`,
        '',
        '2️⃣0️⃣ <b>Sports Leagues</b>',
        `<code>${base}/api/v1/sports/leagues</code>`,
        '',
        '2️⃣1️⃣ <b>App Bottom Navigation Tabs</b>',
        `<code>${base}/api/v1/bottom-tabs</code>`,
        '',
        '2️⃣2️⃣ <b>App Info &amp; Latest Metadata</b>',
        `<code>${base}/api/v1/app-info</code>`,
        '',
        '2️⃣3️⃣ <b>Check Key Plan, Quota &amp; Expiry</b>',
        `<code>${base}/api/v1/status</code>`,
      ].join('\n');
    } else {
      body = [
        '💻 <b>Client Integration Guide (Website + Android APK)</b>',
        '━━━━━━━━━━━━━━━━━━━━━━',
        '🌐 <b>1) Website / JavaScript (fetch):</b>',
        `<pre>const res = await fetch("${base}/api/v1/home?source=all", {\n  headers: { "x-api-key": "YOUR_API_KEY" }\n});\nconst data = await res.json();\n// data.moviebox  -&gt; MovieBox Home\n// data.movielinkbd -&gt; MovieLinkBD Home</pre>`,
        '',
        '📱 <b>2) Android APK (Kotlin / OkHttp):</b>',
        `<pre>val req = Request.Builder()\n  .url("${base}/api/v1/stream?subjectId=ID&amp;detailPath=SLUG&amp;se=1&amp;ep=1")\n  .header("x-api-key", "YOUR_API_KEY")\n  .header("X-App-Package", BuildConfig.APPLICATION_ID)\n  .build()</pre>`,
        '',
        '🔗 <b>3) Quick Browser Test (No Code):</b>',
        `<code>${base}/api/v1/home?source=all&amp;api_key=YOUR_API_KEY</code>`,
      ].join('\n');
    }

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          {
            text: cat === 'core' ? '✅ Core (5)' : '🎬 Core (5)',
            callback_data: 'ep:cat:core',
            style: cat === 'core' ? 'success' : 'primary',
          },
          {
            text: cat === 'media' ? '✅ Stream (6)' : '🎞️ Stream (6)',
            callback_data: 'ep:cat:media',
            style: cat === 'media' ? 'success' : 'primary',
          },
        ],
        [
          {
            text: cat === 'discover' ? '✅ Discover (7)' : '🔥 Discover (7)',
            callback_data: 'ep:cat:discover',
            style: cat === 'discover' ? 'success' : 'primary',
          },
          {
            text: cat === 'sports' ? '✅ Sports (5)' : '⚽ Sports (5)',
            callback_data: 'ep:cat:sports',
            style: cat === 'sports' ? 'success' : 'primary',
          },
        ],
        [
          {
            text: cat === 'code' ? '✅ Web & APK Code' : '💻 Web & APK Code',
            callback_data: 'ep:cat:code',
            style: cat === 'code' ? 'success' : 'primary',
          },
          { text: '➕ Create Key', callback_data: 'menu:newkey', style: 'success' },
        ],
        [
          { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' },
        ],
      ],
    };

    return { text: body, markup };
  }

  function buildForwardableClientPack(
    label: string,
    planLabel: string,
    expiryText: string,
    dailyLimit: number,
    minuteLimit: number,
    rawKeyOrPlaceholder: string,
    allowedDomains: string[],
    allowedPackages: string[]
  ): string {
    const base = escapeHtml(getBaseUrl());
    const keyEsc = escapeHtml(rawKeyOrPlaceholder);
    const dailyTxt = dailyLimit === 0 ? 'Unlimited/day' : `${dailyLimit.toLocaleString()}/day`;
    const minTxt = minuteLimit === 0 ? 'Unlimited req/min' : `${minuteLimit} req/min`;
    return [
      '🎬 <b>CinePulse Unified Movie API — Client Access Pack</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      `👤 <b>Client:</b> ${escapeHtml(label)}`,
      `📦 <b>Plan:</b> ${escapeHtml(planLabel)} · <b>Expiry:</b> ${escapeHtml(expiryText)}`,
      `⚡ <b>Quota:</b> ${dailyTxt} · ${minTxt}`,
      allowedDomains.length ? `🌐 <b>Domain Lock:</b> <code>${escapeHtml(allowedDomains.join(', '))}</code>` : '',
      allowedPackages.length ? `📱 <b>APK Lock:</b> <code>${escapeHtml(allowedPackages.join(', '))}</code>` : '',
      '',
      '🔑 <b>Your API Key:</b>',
      `<code>${keyEsc}</code>`,
      '',
      `🌐 <b>Base URL:</b> <code>${base}</code>`,
      `🧪 <b>Live Tester Portal:</b> ${base}/tester`,
      `🔐 <b>Auth Header:</b> <code>x-api-key: ${keyEsc}</code>`,
      `<i>(Or pass <code>?apiKey=${keyEsc}</code> / <code>?api_key=${keyEsc}</code> in URL)</i>`,
      '',
      '⚡ <b>Instant Test Link (Open in Browser):</b>',
      `<code>${base}/api/v1/home?source=all&amp;apiKey=${keyEsc}</code>`,
      '',
      '📡 <b>All 25 Live Endpoints (MovieBox + MovieLinkBD):</b>',
      '<b>• Core, Reels &amp; Categories:</b>',
      '  <code>/api/v1/home?source=all&amp;lang=en</code>',
      '  <code>/api/v1/reels?type=all&amp;page=1</code> <i>(Direct HD MP4 Trailer Reels + ShortTV Vertical Drama)</i>',
      '  <code>/api/v1/categories</code> <i>(All 17 OTTs, 14 Collections, 26 Languages, 23 Genres, 18+, WWE)</i>',
      '  <code>/api/v1/catalog?category=/ott/chorki|/adult18plus|/web/midnight&amp;page=1&amp;source=all</code>',
      '  <code>/api/v1/search?q=Inception&amp;page=1&amp;source=all</code>',
      '  <code>/api/v1/suggest?q=aven&amp;source=all</code> · <code>/api/v1/updates-24h?source=all</code>',
      '<b>• Details, Direct Stream &amp; Subtitles (By Title OR ID):</b>',
      '  <code>/api/v1/details?title=Squid+Game</code>',
      '  <code>/api/v1/stream?title=Squid+Game&amp;se=1&amp;ep=1</code>',
      '  <code>/api/v1/captions?subjectId={id}&amp;streamId={streamId}</code>',
      '  <code>/api/v1/related?subjectId={id}</code> · <code>/api/v1/comments?subjectId={id}</code>',
      '  <code>/api/v1/staff?staffId={id}</code>',
      '<b>• Discovery, OTT &amp; Dual-Site Filters:</b>',
      '  <code>/api/v1/trending</code> · <code>/api/v1/ranking?list=top&amp;source=all</code> · <code>/api/v1/hot-search</code>',
      '  <code>/api/v1/filter?source=all&amp;cat=movies&amp;genre=action&amp;year=2025</code> · <code>/api/v1/filter-options</code>',
      '  <code>/api/v1/platform?platform=chorki|netflix</code> · <code>/api/v1/upcoming</code>',
      '<b>• Sports &amp; Utility:</b>',
      '  <code>/api/v1/sports/matches</code> · <code>/api/v1/sports/leagues</code>',
      '  <code>/api/v1/bottom-tabs</code> · <code>/api/v1/app-info</code> · <code>/api/v1/status</code>',
      '',
      '<i>💡 Note: Supports <code>source=moviebox|movielinkbd|all</code> &amp; <code>lang=en|hi|bn|ar|fr|id|ur</code>. Both sites stay cleanly separated.</i>',
    ]
      .filter(Boolean)
      .join('\n');
  }

  function buildPlanPickerView(): { text: string; markup: InlineKeyboardMarkup } {
    const text = [
      '✨ <b>Create New Client API Key</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      '📦 <b>Step 1/2:</b> নিচ থেকে প্ল্যান সিলেক্ট করুন 👇',
    ].join('\n');

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          { text: '⚡ 1-Hour Demo (300/d)', callback_data: 'nk:plan:trial1h', style: 'primary' },
          { text: '⏱️ 6-Hour Trial (600/d)', callback_data: 'nk:plan:trial6h', style: 'primary' },
        ],
        [
          { text: '⏱️ 12-Hour Trial (1K/d)', callback_data: 'nk:plan:trial12h', style: 'primary' },
          { text: '🟢 24-Hour Trial (2K/d)', callback_data: 'nk:plan:trial24h', style: 'success' },
        ],
        [
          { text: '🟢 3-Day Trial (3K/d)', callback_data: 'nk:plan:trial3d', style: 'success' },
          { text: '🟢 7-Day Trial (5K/d)', callback_data: 'nk:plan:trial7d', style: 'success' },
        ],
        [
          { text: '♾️ 15 Days (Unlimited)', callback_data: 'nk:plan:15d', style: 'success' },
          { text: '♾️ 1 Month (Unlimited)', callback_data: 'nk:plan:1m', style: 'success' },
        ],
        [
          { text: '♾️ 2 Months (Unlimited)', callback_data: 'nk:plan:2m', style: 'success' },
          { text: '♾️ 3 Months (Unlimited)', callback_data: 'nk:plan:3m', style: 'success' },
        ],
        [
          { text: '♾️ 6 Months (Unlimited)', callback_data: 'nk:plan:6m', style: 'success' },
          { text: '♾️ 1 Year (Unlimited)', callback_data: 'nk:plan:1y', style: 'success' },
        ],
        [
          { text: '👑 Lifetime (Unlimited · 600/min)', callback_data: 'nk:plan:lifetime', style: 'primary' },
        ],
        [
          { text: '❌ Cancel & Back', callback_data: 'menu:home', style: 'danger' },
        ],
      ],
    };

    return { text, markup };
  }

  function buildNamePromptView(plan: SubscriptionPlan): {
    text: string;
    markup: InlineKeyboardMarkup;
  } {
    const def = SUBSCRIPTION_PLANS[plan];
    const dailyTxt = def.defaultDailyLimit === 0 ? 'Unlimited/day' : `${def.defaultDailyLimit.toLocaleString()}/day`;
    const text = [
      '✨ <b>Create New Client API Key</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      `📦 Selected Plan: <b>${escapeHtml(def.label)}</b>`,
      `⚡ Quota: <b>${dailyTxt}</b> · ${def.defaultMinuteLimit}/min`,
      '',
      '✍️ <b>Step 2/2:</b> এখন ক্লায়েন্টের নাম লিখে পাঠান',
      '<i>উদাহরণ:</i> <code>RahimApp</code> অথবা <code>RahimSite mysite.com</code>',
      '',
      '👇 অথবা নিচের সবুজ বাটনে ক্লিক করে সাথে সাথে তৈরি করুন:',
    ].join('\n');

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          {
            text: `⚡ Instant Generate (${def.label})`,
            callback_data: `nk:instant:${plan}`,
            style: 'success',
          },
        ],
        [
          { text: '🔄 Change Plan', callback_data: 'menu:newkey', style: 'primary' },
          { text: '❌ Cancel', callback_data: 'nk:cancel', style: 'danger' },
        ],
      ],
    };

    return { text, markup };
  }

  function buildCreatedKeyView(
    rawKey: string,
    record: {
      id: string;
      label: string;
      plan: SubscriptionPlan;
      expiresAt: number | null;
      dailyLimit: number;
      minuteLimit: number;
      allowedDomains: string[];
      allowedPackages: string[];
    }
  ): { text: string; markup: InlineKeyboardMarkup } {
    cacheRecentRawKey(record.id, rawKey);
    const base = escapeHtml(getBaseUrl());
    const keyEsc = escapeHtml(rawKey);
    const text = [
      '✅ <b>New API Key Created!</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      `👤 Client: <b>${escapeHtml(record.label)}</b>`,
      `📦 Plan: <b>${SUBSCRIPTION_PLANS[record.plan].label}</b>`,
      `⏳ Expiry: <b>${formatExpiry(record.expiresAt)}</b>`,
      `⚡ Quota: ${record.dailyLimit === 0 ? 'Unlimited/day' : `${record.dailyLimit.toLocaleString()}/day`} · ${record.minuteLimit === 0 ? 'Unlimited' : `${record.minuteLimit}/min`}`,
      record.allowedDomains.length
        ? `🌐 Domain Lock: <code>${escapeHtml(record.allowedDomains.join(', '))}</code>`
        : '',
      record.allowedPackages.length
        ? `📱 APK Lock: <code>${escapeHtml(record.allowedPackages.join(', '))}</code>`
        : '',
      '',
      '🔑 <b>API Key (কপি করে রাখুন):</b>',
      `<code>${keyEsc}</code>`,
      '',
      '⚡ <b>Quick Endpoints (Browser / Web / APK):</b>',
      `• Home: <code>${base}/api/v1/home?source=all&amp;api_key=${keyEsc}</code>`,
      `• Search: <code>${base}/api/v1/search?q=Inception&amp;source=all</code>`,
      `• Details: <code>${base}/api/v1/details?id={id}&amp;slug={slug}</code>`,
      `• Stream: <code>${base}/api/v1/stream?subjectId={id}&amp;detailPath={slug}&amp;se=1&amp;ep=1</code>`,
      `• 24h Updates: <code>${base}/api/v1/updates-24h?source=all</code>`,
      `• Header: <code>x-api-key: ${keyEsc}</code>`,
      '',
      '👇 <i>ক্লায়েন্টকে ফরোয়ার্ড করার জন্য নিচের সবুজ বাটনে ট্যাপ করুন:</i>',
    ]
      .filter(Boolean)
      .join('\n');

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          {
            text: '📤 Send Client Pack (All 25 Endpoints)',
            callback_data: `key:pack:${record.id}`,
            style: 'success',
          },
        ],
        [
          { text: '📡 Browse All Endpoints', callback_data: 'ep:cat:core', style: 'primary' },
          { text: '⚙️ Manage Key', callback_data: `key:view:${record.id}`, style: 'primary' },
        ],
        [
          { text: '➕ Create Another', callback_data: 'menu:newkey', style: 'success' },
          { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' },
        ],
      ],
    };

    return { text, markup };
  }

  function buildKeysListView(
    pageInput: number,
    manageMode = false
  ): { text: string; markup: InlineKeyboardMarkup } {
    const list = keyStore.listKeys();
    if (list.length === 0) {
      return {
        text: [
          '🔑 <b>API Keys (0)</b>',
          '━━━━━━━━━━━━━━━━━━━━━━',
          'এখনো কোনো API Key তৈরি করা হয়নি।',
          'নিচের সবুজ বাটনে ক্লিক করে প্রথম Key তৈরি করুন 👇',
        ].join('\n'),
        markup: {
          inline_keyboard: [
            [{ text: '➕ Create First API Key', callback_data: 'menu:newkey', style: 'success' }],
            [{ text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' }],
          ],
        },
      };
    }

    const totalPages = Math.max(1, Math.ceil(list.length / KEYS_PER_PAGE));
    const page = Math.max(0, Math.min(pageInput, totalPages - 1));
    const slice = list.slice(page * KEYS_PER_PAGE, (page + 1) * KEYS_PER_PAGE);

    const headerTitle = manageMode
      ? `⛔ <b>Quick Ban / Renew / Delete (${list.length})</b>`
      : `🔑 <b>All API Keys (${list.length})</b>`;

    const summaryLines = slice.map((k) => {
      const icon = k.status !== 'active' ? '🔴' : k.isExpired ? '🟡' : '🟢';
      const statusTxt = k.status !== 'active' ? k.status.toUpperCase() : k.isExpired ? 'EXPIRED' : 'ACTIVE';
      const limitStr = k.dailyLimit === 0 ? '∞' : String(k.dailyLimit);
      return `${icon} <b>${escapeHtml(k.label)}</b> · ${SUBSCRIPTION_PLANS[k.plan].label} · ${statusTxt} (${k.todayHits}/${limitStr})`;
    });

    const text = [
      headerTitle,
      '━━━━━━━━━━━━━━━━━━━━━━',
      ...summaryLines,
      '',
      `📄 Page <b>${page + 1}/${totalPages}</b> — <i>যে Key কন্ট্রোল করবেন তাতে ট্যাপ করুন 👇</i>`,
    ].join('\n');

    const rows: InlineButton[][] = slice.map((k) => {
      const isHealthy = k.status === 'active' && !k.isExpired;
      const icon = isHealthy ? '🟢' : '🔴';
      const shortName = k.label.length > 18 ? `${k.label.slice(0, 17)}…` : k.label;
      return [
        {
          text: `${icon} ${shortName} · ${k.plan} (${formatShortExpiry(k.expiresAt)})`,
          callback_data: `key:view:${k.id}`,
          style: isHealthy ? 'success' : 'danger',
        },
      ];
    });

    if (totalPages > 1) {
      const prefix = manageMode ? 'menu:manage' : 'menu:keys';
      const navRow: InlineButton[] = [];
      if (page > 0) {
        navRow.push({ text: '◀️ Prev', callback_data: `${prefix}:${page - 1}`, style: 'primary' });
      }
      navRow.push({
        text: `📄 ${page + 1}/${totalPages}`,
        callback_data: `${prefix}:${page}`,
      });
      if (page < totalPages - 1) {
        navRow.push({ text: 'Next ▶️', callback_data: `${prefix}:${page + 1}`, style: 'primary' });
      }
      rows.push(navRow);
    }

    rows.push([
      { text: '➕ New Key', callback_data: 'menu:newkey', style: 'success' },
      {
        text: '🔄 Refresh',
        callback_data: `${manageMode ? 'menu:manage' : 'menu:keys'}:${page}`,
        style: 'primary',
      },
      { text: '🏠 Menu', callback_data: 'menu:home', style: 'danger' },
    ]);

    return { text, markup: { inline_keyboard: rows } };
  }

  function buildKeyDetailView(keyId: string): {
    found: boolean;
    text: string;
    markup: InlineKeyboardMarkup;
  } {
    const rec = keyStore.listKeys().find((k) => k.id === keyId);
    if (!rec) {
      return {
        found: false,
        text: '❌ <b>Key not found</b> (হয়তো ডিলিট হয়ে গেছে)।',
        markup: {
          inline_keyboard: [
            [{ text: '🔑 All Keys', callback_data: 'menu:keys:0', style: 'success' }],
            [{ text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' }],
          ],
        },
      };
    }

    const statusBadge =
      rec.status !== 'active'
        ? `🔴 <b>${rec.status.toUpperCase()}</b>`
        : rec.isExpired
          ? '🟡 <b>EXPIRED</b>'
          : '🟢 <b>ACTIVE</b>';

    const lockText = [
      rec.allowedDomains.length ? `Domain: ${rec.allowedDomains.join(', ')}` : '',
      rec.allowedPackages.length ? `APK: ${rec.allowedPackages.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const text = [
      `🔑 <b>${escapeHtml(rec.label)}</b>`,
      '━━━━━━━━━━━━━━━━━━━━━━',
      `• Status: ${statusBadge}`,
      `• Key ID: <code>${rec.id}</code> (${escapeHtml(rec.prefix)}…)`,
      `• Plan: <b>${SUBSCRIPTION_PLANS[rec.plan].label}</b>`,
      `• Expiry: <b>${formatExpiry(rec.expiresAt)}</b>`,
      `• Today Hits: <b>${rec.todayHits.toLocaleString()} / ${rec.dailyLimit === 0 ? 'Unlimited (∞)' : rec.dailyLimit.toLocaleString()}</b>`,
      `• Total Hits: <b>${rec.totalHits.toLocaleString()}</b> · Limit: ${rec.minuteLimit === 0 ? 'Unlimited' : `${rec.minuteLimit}/min`}`,
      `• Lock: ${lockText ? `<code>${escapeHtml(lockText)}</code>` : 'None (Any Site / APK)'}`,
    ].join('\n');

    const rows: InlineButton[][] = [
      [
        rec.status === 'active'
          ? { text: '⛔ Ban / Pause Key', callback_data: `key:ban:${rec.id}`, style: 'danger' }
          : { text: '✅ Unban / Activate', callback_data: `key:unban:${rec.id}`, style: 'success' },
        { text: '🔄 Renew Plan', callback_data: `key:renewmenu:${rec.id}`, style: 'success' },
      ],
      [
        {
          text: '📤 Send Client Pack',
          callback_data: `key:pack:${rec.id}`,
          style: 'primary',
        },
        {
          text: '🔑 Regenerate Key',
          callback_data: `key:rotateask:${rec.id}`,
          style: 'success',
        },
      ],
      [
        {
          text: '♻️ Reset Today Quota',
          callback_data: `key:resetquota:${rec.id}`,
          style: 'primary',
        },
        {
          text: rec.dailyLimit === 0 ? '🚀 Boost Speed (+100/m)' : '♾️ Set Unlimited',
          callback_data: `key:boostquota:${rec.id}`,
          style: 'success',
        },
      ],
      [
        {
          text: '🗑️ Delete Permanently',
          callback_data: `key:delask:${rec.id}`,
          style: 'danger',
        },
      ],
      [
        { text: '⬅️ All Keys', callback_data: 'menu:keys:0', style: 'primary' },
        { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'success' },
      ],
    ];

    return { found: true, text, markup: { inline_keyboard: rows } };
  }

  function buildExpiringSoonView(): { text: string; markup: InlineKeyboardMarkup } {
    const soon = keyStore.listExpiringSoon(24);
    if (soon.length === 0) {
      return {
        text: [
          '⏳ <b>Expiring Within 24 Hours (0)</b>',
          '━━━━━━━━━━━━━━━━━━━━━━',
          'আগামী ২৪ ঘণ্টার মধ্যে কোনো Active Key এক্সপায়ার হচ্ছে না ✅',
        ].join('\n'),
        markup: {
          inline_keyboard: [
            [{ text: '🧹 Clean Expired Keys', callback_data: 'menu:cleanexpired', style: 'danger' }],
            [{ text: '🏠 Main Menu', callback_data: 'menu:home', style: 'success' }],
          ],
        },
      };
    }

    const lines = soon.slice(0, 15).map(
      (k) => `⏳ <b>${escapeHtml(k.label)}</b> · ${SUBSCRIPTION_PLANS[k.plan]?.label || k.plan} · <b>${formatShortExpiry(k.expiresAt)} left</b>`
    );
    const rows: InlineButton[][] = soon.slice(0, 6).map((k) => [
      {
        text: `🔄 Renew ${k.label.slice(0, 16)} (${formatShortExpiry(k.expiresAt)})`,
        callback_data: `key:renewmenu:${k.id}`,
        style: 'success',
      },
    ]);
    rows.push([{ text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' }]);

    return {
      text: [
        `⏳ <b>Expiring Within 24 Hours (${soon.length})</b>`,
        '━━━━━━━━━━━━━━━━━━━━━━',
        ...lines,
        '',
        '👇 <i>রিনিউ করতে নিচের বাটনে ট্যাপ করুন:</i>',
      ].join('\n'),
      markup: { inline_keyboard: rows },
    };
  }

  function buildRenewPickerView(keyId: string): { text: string; markup: InlineKeyboardMarkup } {
    const rec = keyStore.findByIdOrPrefix(keyId);
    const label = rec ? escapeHtml(rec.label) : keyId;
    const text = [
      `🔄 <b>Renew Key — ${label}</b>`,
      '━━━━━━━━━━━━━━━━━━━━━━',
      'নতুন মেয়াদ বাড়াতে নিচের সবুজ প্ল্যান বাটনে ট্যাপ করুন 👇',
    ].join('\n');

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          { text: '⚡ +1h Demo', callback_data: `key:renew:${keyId}:trial1h`, style: 'primary' },
          { text: '⏱️ +24h Trial', callback_data: `key:renew:${keyId}:trial24h`, style: 'success' },
        ],
        [
          { text: '🟢 +3d Trial', callback_data: `key:renew:${keyId}:trial3d`, style: 'success' },
          { text: '🟢 +7d Trial', callback_data: `key:renew:${keyId}:trial7d`, style: 'success' },
        ],
        [
          { text: '🟢 +15 Days', callback_data: `key:renew:${keyId}:15d`, style: 'success' },
          { text: '🟢 +1 Month', callback_data: `key:renew:${keyId}:1m`, style: 'success' },
        ],
        [
          { text: '🟢 +3 Months', callback_data: `key:renew:${keyId}:3m`, style: 'success' },
          { text: '🟢 +6 Months', callback_data: `key:renew:${keyId}:6m`, style: 'success' },
        ],
        [
          { text: '🟢 +1 Year', callback_data: `key:renew:${keyId}:1y`, style: 'success' },
          { text: '👑 Lifetime', callback_data: `key:renew:${keyId}:lifetime`, style: 'primary' },
        ],
        [
          { text: '❌ Cancel', callback_data: `key:view:${keyId}`, style: 'danger' },
        ],
      ],
    };

    return { text, markup };
  }

  function buildDeleteConfirmView(keyId: string): { text: string; markup: InlineKeyboardMarkup } {
    const rec = keyStore.findByIdOrPrefix(keyId);
    const label = rec ? escapeHtml(rec.label) : keyId;
    const text = [
      '⚠️ <b>Confirm Permanent Delete</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      `আপনি কি নিশ্চিতভাবে <b>${label}</b> (<code>${escapeHtml(keyId)}</code>) ডিলিট করতে চান?`,
      '<i>ডিলিট করলে এই Key আর রিকভার করা যাবে না!</i>',
    ].join('\n');

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          { text: '🗑️ Yes, Delete Forever', callback_data: `key:delconfirm:${keyId}`, style: 'danger' },
        ],
        [
          { text: '🛡️ No, Keep Key', callback_data: `key:view:${keyId}`, style: 'success' },
        ],
      ],
    };

    return { text, markup };
  }

  function buildStatsView(): { text: string; markup: InlineKeyboardMarkup } {
    const st = keyStore.getStats();
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    const text = [
      '📊 <b>CinePulse API Server Stats</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      `🟢 Active Keys: <b>${st.activeKeys}</b> / ${st.totalKeys}`,
      `🟡 Expired: <b>${st.expiredKeys}</b>   •   🔴 Paused: <b>${st.pausedOrRevokedKeys}</b>`,
      `⚡ Total API Hits: <b>${st.totalHits.toLocaleString()}</b>`,
      `💾 Key DB Size: <b>${(st.storageBytes / 1024).toFixed(2)} KB</b> (Zero video storage)`,
      `🗄️ Storage: <code>${escapeHtml(st.storageBackend)}</code>`,
      `🧠 Server RAM: <b>${memMb} MB</b>`,
      `🤖 Bot Mode: <b>${status.mode.toUpperCase()}</b> (${status.updatesHandled} events)`,
    ].join('\n');

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          { text: '🔄 Refresh Stats', callback_data: 'menu:stats', style: 'success' },
          { text: '🩺 Live Health', callback_data: 'menu:health', style: 'primary' },
        ],
        [
          { text: '🔑 All Keys', callback_data: 'menu:keys:0', style: 'success' },
          { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' },
        ],
      ],
    };

    return { text, markup };
  }

  function buildHelpView(): { text: string; markup: InlineKeyboardMarkup } {
    const text = [
      '📖 <b>Quick Slash Commands</b>',
      '━━━━━━━━━━━━━━━━━━━━━━',
      '• <code>/start</code> — Open Button Control Panel',
      '• <code>/trial1h [Name]</code> — Instant 1-Hour Demo Key',
      '• <code>/trial24h [Name]</code> — Instant 24-Hour Trial Key',
      '• <code>/endpoints</code> — All 25 API Endpoints + Code',
      '• <code>/newkey Name 1m [domain_or_pkg]</code>',
      '  Plans: <code>1h</code> <code>6h</code> <code>12h</code> <code>24h</code> <code>3d</code> <code>7d</code> <code>15d</code> <code>1m</code> <code>2m</code> <code>3m</code> <code>6m</code> <code>1y</code> <code>lifetime</code>',
      '• <code>/renew &lt;id&gt; &lt;plan&gt;</code> — Extend plan',
      '• <code>/quota &lt;id&gt; &lt;dailyLimit&gt; [minLimit]</code> — Custom quota',
      '• <code>/expiring</code> — Keys expiring in 24h',
      '• <code>/cleanexpired</code> — Remove all expired trial keys',
      '• <code>/ban &lt;id&gt;</code> / <code>/unban &lt;id&gt;</code> — Pause / Activate',
      '• <code>/delkey &lt;id&gt;</code> — Delete key',
      '• <code>/keys</code> · <code>/stats</code> · <code>/health</code>',
    ].join('\n');

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [
          { text: '➕ Create Key', callback_data: 'menu:newkey', style: 'success' },
          { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' },
        ],
      ],
    };

    return { text, markup };
  }

  function isAuthorizedAdmin(userId: number): boolean {
    const idStr = String(userId);
    return adminIds.size > 0 && adminIds.has(idStr);
  }

  // ---- Callback Query Handler (All Inline Button Clicks) ----

  async function handleCallbackQuery(cq: TelegramCallbackQuery): Promise<void> {
    const fromId = String(cq.from.id);
    if (!isAuthorizedAdmin(cq.from.id)) {
      await answerCallback(
        cq.id,
        `⛔ Access Denied. Your ID: ${fromId}`,
        true
      );
      return;
    }

    const chatId = cq.message?.chat.id;
    const messageId = cq.message?.message_id;
    const data = String(cq.data || '').trim();
    if (!chatId || !messageId || !data) {
      await answerCallback(cq.id);
      return;
    }

    status.updatesHandled += 1;

    if (data === 'menu:home') {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildMainMenuView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data === 'menu:newkey') {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildPlanPickerView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data === 'nk:cancel') {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id, 'Cancelled');
      const v = buildMainMenuView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('nk:plan:')) {
      const plan = keyStore.normalizePlan(data.slice('nk:plan:'.length));
      if (!plan) {
        await answerCallback(cq.id, 'Invalid plan', true);
        return;
      }
      pendingWizards.set(fromId, { plan, expiresAt: Date.now() + 5 * 60_000 });
      await answerCallback(cq.id, `Selected: ${SUBSCRIPTION_PLANS[plan].label}`);
      const v = buildNamePromptView(plan);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('nk:instant:')) {
      const plan = keyStore.normalizePlan(data.slice('nk:instant:'.length));
      pendingWizards.delete(fromId);
      if (!plan) {
        await answerCallback(cq.id, 'Invalid plan', true);
        return;
      }
      try {
        const autoLabel = `Client-${new Date().toISOString().slice(5, 10).replace('-', '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        const { rawKey, record } = await keyStore.createKey({ label: autoLabel, plan });
        await answerCallback(cq.id, '✅ API Key Generated!');
        const v = buildCreatedKeyView(rawKey, record);
        await editTelegramMessage(chatId, messageId, v.text, v.markup);
      } catch (err) {
        await answerCallback(cq.id, `❌ ${(err as Error)?.message || 'Failed'}`, true);
      }
      return;
    }

    if (data.startsWith('menu:keys:') || data.startsWith('menu:manage:')) {
      pendingWizards.delete(fromId);
      const manageMode = data.startsWith('menu:manage:');
      const pageNum = parseInt(data.split(':')[2] || '0', 10) || 0;
      await answerCallback(cq.id);
      const v = buildKeysListView(pageNum, manageMode);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data === 'menu:stats') {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id, '📊 Stats updated');
      const v = buildStatsView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data === 'menu:health') {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id, '🩺 Checking live mirrors...');
      const summary = await hooks.getLiveHealthSummary();
      const markup: InlineKeyboardMarkup = {
        inline_keyboard: [
          [
            { text: '🔄 Re-check Health', callback_data: 'menu:health', style: 'success' },
            { text: '📊 Server Stats', callback_data: 'menu:stats', style: 'primary' },
          ],
          [
            { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' },
          ],
        ],
      };
      await editTelegramMessage(chatId, messageId, summary, markup);
      return;
    }

    if (data === 'menu:expiring') {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildExpiringSoonView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data === 'menu:cleanexpired') {
      pendingWizards.delete(fromId);
      const removed = await keyStore.purgeExpiredKeys();
      await answerCallback(
        cq.id,
        removed > 0 ? `🧹 Removed ${removed} expired key(s)` : '✅ No expired keys to clean',
        true
      );
      const v = buildMainMenuView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data === 'menu:help') {
      pendingWizards.delete(fromId);
      await answerCallback(cq.id);
      const v = buildHelpView();
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('ep:cat:')) {
      pendingWizards.delete(fromId);
      const rawCat = data.slice('ep:cat:'.length);
      const cat =
        rawCat === 'media' || rawCat === 'discover' || rawCat === 'sports' || rawCat === 'code'
          ? rawCat
          : 'core';
      await answerCallback(cq.id);
      const v = buildEndpointsCategoryView(cat);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:pack:')) {
      const keyId = data.slice('key:pack:'.length);
      const rec = keyStore.findByIdOrPrefix(keyId);
      if (!rec) {
        await answerCallback(cq.id, '❌ Key not found', true);
        return;
      }
      const cachedRaw = getRecentRawKey(rec.id);
      const rawOrHint = cachedRaw || `${rec.prefix}...(paste_full_key_here)`;
      const warningPrefix = cachedRaw
        ? ''
        : '⚠️ <i>নিরাপত্তার জন্য পুরোনো Key হ্যাশ করে রাখা হয়। নিচে আসল Key বসিয়ে পাঠান, অথবা নিচের <b>Regenerate Key</b> বাটনে ট্যাপ করে নতুন ফুল Key নিন।</i>\n\n';
      const packText =
        warningPrefix +
        buildForwardableClientPack(
          rec.label,
          SUBSCRIPTION_PLANS[rec.plan].label,
          formatExpiry(rec.expiresAt),
          rec.dailyLimit,
          rec.minuteLimit,
          rawOrHint,
          rec.allowedDomains,
          rec.allowedPackages
        );
      await answerCallback(cq.id, '📤 Forwardable Client Pack sent below!');
      // Send as a clean standalone message so the admin can directly Forward it to their buyer!
      await sendTelegramMessage(chatId, packText, {
        inline_keyboard: [
          ...(!cachedRaw
            ? [
                [
                  {
                    text: '🔑 Regenerate Full Working Key',
                    callback_data: `key:rotateask:${rec.id}`,
                    style: 'success' as ButtonStyle,
                  },
                ],
              ]
            : []),
          [
            { text: '💻 Web & APK Code Guide', callback_data: 'ep:cat:code', style: 'primary' },
            { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'success' },
          ],
        ],
      });
      return;
    }

    if (data.startsWith('key:rotateask:')) {
      const keyId = data.slice('key:rotateask:'.length);
      const rec = keyStore.findByIdOrPrefix(keyId);
      if (!rec) {
        await answerCallback(cq.id, '❌ Key not found', true);
        return;
      }
      await answerCallback(cq.id);
      await editTelegramMessage(
        chatId,
        messageId,
        [
          '🔑 <b>Regenerate API Key?</b>',
          '━━━━━━━━━━━━━━━━━━━━━━',
          `👤 Client: <b>${escapeHtml(rec.label)}</b>`,
          `📦 Plan: <b>${SUBSCRIPTION_PLANS[rec.plan].label}</b> (${formatExpiry(rec.expiresAt)})`,
          '',
          '<i>নতুন ফুল Key তৈরি হবে (আগের Key বাতিল হয়ে যাবে, কিন্তু প্ল্যান ও মেয়াদ ঠিক থাকবে)।</i>',
        ].join('\n'),
        {
          inline_keyboard: [
            [
              {
                text: '✅ Yes, Generate New Full Key',
                callback_data: `key:rotateconfirm:${rec.id}`,
                style: 'success',
              },
            ],
            [
              {
                text: '❌ Cancel',
                callback_data: `key:view:${rec.id}`,
                style: 'danger',
              },
            ],
          ],
        }
      );
      return;
    }

    if (data.startsWith('key:rotateconfirm:')) {
      const keyId = data.slice('key:rotateconfirm:'.length);
      const rotated = await keyStore.rotateKey(keyId);
      if (!rotated) {
        await answerCallback(cq.id, '❌ Key not found', true);
        return;
      }
      cacheRecentRawKey(rotated.record.id, rotated.rawKey);
      await answerCallback(cq.id, '✅ New Full Key Generated!');
      const packText = buildForwardableClientPack(
        rotated.record.label,
        SUBSCRIPTION_PLANS[rotated.record.plan].label,
        formatExpiry(rotated.record.expiresAt),
        rotated.record.dailyLimit,
        rotated.record.minuteLimit,
        rotated.rawKey,
        rotated.record.allowedDomains,
        rotated.record.allowedPackages
      );
      await editTelegramMessage(chatId, messageId, packText, {
        inline_keyboard: [
          [
            { text: '⚙️ Manage Key', callback_data: `key:view:${rotated.record.id}`, style: 'primary' },
            { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' },
          ],
        ],
      });
      return;
    }

    if (data.startsWith('key:view:')) {
      const keyId = data.slice('key:view:'.length);
      await answerCallback(cq.id);
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:ban:')) {
      const keyId = data.slice('key:ban:'.length);
      const updated = await keyStore.setKeyStatus(keyId, 'paused');
      await answerCallback(cq.id, updated ? '⛔ Key Paused / Banned!' : '❌ Key not found');
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:unban:')) {
      const keyId = data.slice('key:unban:'.length);
      const updated = await keyStore.setKeyStatus(keyId, 'active');
      await answerCallback(cq.id, updated ? '✅ Key Activated!' : '❌ Key not found');
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:renewmenu:')) {
      const keyId = data.slice('key:renewmenu:'.length);
      await answerCallback(cq.id);
      const v = buildRenewPickerView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:renew:')) {
      const parts = data.split(':');
      const keyId = parts[2] || '';
      const plan = keyStore.normalizePlan(parts[3] || '');
      if (!keyId || !plan) {
        await answerCallback(cq.id, 'Invalid renew action', true);
        return;
      }
      const updated = await keyStore.renewKey(keyId, plan);
      await answerCallback(
        cq.id,
        updated ? `✅ Renewed (${SUBSCRIPTION_PLANS[plan].label})` : '❌ Key not found'
      );
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:resetquota:')) {
      const keyId = data.slice('key:resetquota:'.length);
      const rec = keyStore.resetDailyQuota(keyId);
      await answerCallback(cq.id, rec ? '♻️ Today Quota Reset to 0!' : '❌ Key not found');
      const v = buildKeyDetailView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:boostquota:')) {
      const keyId = data.slice('key:boostquota:'.length);
      const existing = keyStore.findByIdOrPrefix(keyId);
      if (!existing) {
        await answerCallback(cq.id, '❌ Key not found', true);
        return;
      }
      if (existing.dailyLimit === 0) {
        const nextMin = existing.minuteLimit === 0 ? 0 : Math.min(10_000, existing.minuteLimit + 100);
        await keyStore.updateKeyQuota(existing.id, 0, nextMin);
        await answerCallback(cq.id, `🚀 Unlimited + ${nextMin === 0 ? 'Unlimited' : `${nextMin}/min`}!`);
      } else {
        const nextMin = Math.max(180, existing.minuteLimit);
        await keyStore.updateKeyQuota(existing.id, 0, nextMin);
        await answerCallback(cq.id, `♾️ Set Unlimited/day · ${nextMin}/min!`);
      }
      const v = buildKeyDetailView(existing.id);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:delask:')) {
      const keyId = data.slice('key:delask:'.length);
      await answerCallback(cq.id);
      const v = buildDeleteConfirmView(keyId);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    if (data.startsWith('key:delconfirm:')) {
      const keyId = data.slice('key:delconfirm:'.length);
      const ok = await keyStore.deleteKey(keyId);
      await answerCallback(cq.id, ok ? '🗑️ Key Deleted Permanently' : '❌ Key not found');
      const v = buildKeysListView(0, false);
      await editTelegramMessage(chatId, messageId, v.text, v.markup);
      return;
    }

    await answerCallback(cq.id);
  }

  // ---- Message / Slash Command Handler ----

  async function handleUpdate(update: TelegramUpdate): Promise<void> {
    // Always sync latest API keys from Upstash Redis before handling Telegram admin commands on serverless
    await keyStore.refreshFromCloudIfStale(true, 2000);

    if (update?.callback_query) {
      await handleCallbackQuery(update.callback_query);
      return;
    }

    const msg = update?.message;
    if (!msg || typeof msg.text !== 'string' || !msg.from) return;
    if (msg.text.length > 4096) return;

    status.updatesHandled += 1;
    const fromId = String(msg.from.id);
    if (!isAuthorizedAdmin(msg.from.id)) {
      await sendTelegramMessage(
        msg.chat.id,
        `⛔ Access Denied.\nYour Telegram ID: <code>${escapeHtml(fromId)}</code>\nAdd this ID to <code>TELEGRAM_ADMIN_IDS</code> on the server.`
      );
      return;
    }

    const trimmedText = msg.text.trim();

    // Check if admin is replying with a Client Name for the interactive "Create New API Key" wizard
    const wizard = pendingWizards.get(fromId);
    if (wizard && !trimmedText.startsWith('/')) {
      pendingWizards.delete(fromId);
      if (wizard.expiresAt > Date.now()) {
        const tokens = trimmedText.split(/\s+/);
        const label = tokens[0] || 'Client Key';
        const lockRaw = tokens[1] || '';
        const { allowedDomains, allowedPackages } = parseOptionalLock(lockRaw);
        try {
          const { rawKey, record } = await keyStore.createKey({
            label,
            plan: wizard.plan,
            allowedDomains,
            allowedPackages,
          });
          const v = buildCreatedKeyView(rawKey, record);
          await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        } catch (err) {
          await sendTelegramMessage(
            msg.chat.id,
            `❌ Failed: ${escapeHtml((err as Error)?.message || 'error')}`,
            buildMainMenuView().markup
          );
        }
        return;
      }
    }

    const parts = trimmedText.split(/\s+/);
    const cmd = parts[0].toLowerCase().split('@')[0];
    const args = parts.slice(1);

    if (cmd === '/start' || cmd === '/menu') {
      pendingWizards.delete(fromId);
      const v = buildMainMenuView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }

    if (cmd === '/help') {
      pendingWizards.delete(fromId);
      const v = buildHelpView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }

    if (cmd === '/endpoints' || cmd === '/docs' || cmd === '/api') {
      pendingWizards.delete(fromId);
      const v = buildEndpointsCategoryView('core');
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }

    if (cmd === '/trial1h' || cmd === '/trial24h' || cmd === '/1h' || cmd === '/24h') {
      pendingWizards.delete(fromId);
      const plan: SubscriptionPlan = cmd === '/trial1h' || cmd === '/1h' ? 'trial1h' : 'trial24h';
      const label =
        args[0] ||
        `${plan === 'trial1h' ? 'Demo1H' : 'Trial24H'}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const lockRaw = args[1] || '';
      const { allowedDomains, allowedPackages } = parseOptionalLock(lockRaw);
      try {
        const { rawKey, record } = await keyStore.createKey({ label, plan, allowedDomains, allowedPackages });
        const v = buildCreatedKeyView(rawKey, record);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      } catch (err) {
        await sendTelegramMessage(msg.chat.id, `❌ Failed: ${escapeHtml((err as Error)?.message || 'error')}`);
      }
      return;
    }

    if (cmd === '/expiring') {
      pendingWizards.delete(fromId);
      const v = buildExpiringSoonView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }

    if (cmd === '/cleanexpired') {
      pendingWizards.delete(fromId);
      const removed = await keyStore.purgeExpiredKeys();
      await sendTelegramMessage(
        msg.chat.id,
        removed > 0
          ? `🧹 <b>${removed}টি Expired Key</b> ডিলিট করা হয়েছে।`
          : '✅ কোনো Expired Key নেই।',
        buildMainMenuView().markup
      );
      return;
    }

    if (cmd === '/quota') {
      pendingWizards.delete(fromId);
      const targetId = args[0] || '';
      const rawDaily = (args[1] || '').trim().toLowerCase();
      const dailyNum = rawDaily === 'unlimited' || rawDaily === '0' ? 0 : parseInt(rawDaily, 10);
      const rawMin = (args[2] || '').trim().toLowerCase();
      const minNum = rawMin
        ? rawMin === 'unlimited' || rawMin === '0'
          ? 0
          : parseInt(rawMin, 10)
        : undefined;
      if (!targetId || !Number.isFinite(dailyNum) || (dailyNum !== 0 && dailyNum < 50)) {
        await sendTelegramMessage(
          msg.chat.id,
          'Usage: <code>/quota &lt;key_id&gt; unlimited [minuteLimit]</code> or <code>/quota &lt;key_id&gt; 50000 180</code>'
        );
        return;
      }
      const updated = await keyStore.updateKeyQuota(targetId, dailyNum, minNum);
      if (!updated) {
        await sendTelegramMessage(msg.chat.id, '❌ Key not found.');
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(msg.chat.id, `📈 Quota Updated!\n\n${v.text}`, v.markup);
      return;
    }

    if (cmd === '/newkey') {
      pendingWizards.delete(fromId);
      const label = args[0];
      if (!label) {
        const v = buildPlanPickerView();
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        return;
      }
      const planRaw = args[1] || '1m';
      const lockRaw = args[2] || '';
      const plan = keyStore.normalizePlan(planRaw);
      if (!plan) {
        await sendTelegramMessage(
          msg.chat.id,
          `❌ Unknown plan: <code>${escapeHtml(planRaw)}</code>`,
          buildPlanPickerView().markup
        );
        return;
      }
      const { allowedDomains, allowedPackages } = parseOptionalLock(lockRaw);
      try {
        const { rawKey, record } = await keyStore.createKey({
          label,
          plan,
          allowedDomains,
          allowedPackages,
        });
        const v = buildCreatedKeyView(rawKey, record);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      } catch (err) {
        await sendTelegramMessage(
          msg.chat.id,
          `❌ Failed: ${escapeHtml((err as Error)?.message || 'error')}`
        );
      }
      return;
    }

    if (cmd === '/renew') {
      const target = args[0];
      const plan = keyStore.normalizePlan(args[1] || '1m');
      if (!target || !plan) {
        const v = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        return;
      }
      const updated = await keyStore.renewKey(target, plan);
      if (!updated) {
        await sendTelegramMessage(
          msg.chat.id,
          `❌ Key not found: <code>${escapeHtml(target)}</code>`
        );
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(
        msg.chat.id,
        `✅ Renewed <b>${escapeHtml(updated.label)}</b> to <b>${SUBSCRIPTION_PLANS[updated.plan].label}</b>!\n\n${v.text}`,
        v.markup
      );
      return;
    }

    if (cmd === '/ban' || cmd === '/pause') {
      if (!args[0]) {
        const v = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        return;
      }
      const updated = await keyStore.setKeyStatus(args[0], 'paused');
      if (!updated) {
        await sendTelegramMessage(msg.chat.id, '❌ Key not found.');
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(msg.chat.id, `⛔ Paused!\n\n${v.text}`, v.markup);
      return;
    }

    if (cmd === '/unban' || cmd === '/activate') {
      if (!args[0]) {
        const v = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        return;
      }
      const updated = await keyStore.setKeyStatus(args[0], 'active');
      if (!updated) {
        await sendTelegramMessage(msg.chat.id, '❌ Key not found.');
        return;
      }
      const v = buildKeyDetailView(updated.id);
      await sendTelegramMessage(msg.chat.id, `✅ Activated!\n\n${v.text}`, v.markup);
      return;
    }

    if (cmd === '/delkey') {
      if (!args[0]) {
        const v = buildKeysListView(0, true);
        await sendTelegramMessage(msg.chat.id, v.text, v.markup);
        return;
      }
      const ok = await keyStore.deleteKey(args[0]);
      const v = buildKeysListView(0, false);
      await sendTelegramMessage(
        msg.chat.id,
        ok ? `🗑️ Key deleted permanently.\n\n${v.text}` : '❌ Key not found.',
        ok ? v.markup : undefined
      );
      return;
    }

    if (cmd === '/keys') {
      const v = buildKeysListView(0, false);
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }

    if (cmd === '/stats') {
      const v = buildStatsView();
      await sendTelegramMessage(msg.chat.id, v.text, v.markup);
      return;
    }

    if (cmd === '/health') {
      const summary = await hooks.getLiveHealthSummary();
      const markup: InlineKeyboardMarkup = {
        inline_keyboard: [
          [
            { text: '🔄 Re-check Health', callback_data: 'menu:health', style: 'success' },
            { text: '🏠 Main Menu', callback_data: 'menu:home', style: 'danger' },
          ],
        ],
      };
      await sendTelegramMessage(msg.chat.id, summary, markup);
      return;
    }
  }

  // Webhook endpoint (recommended for Render / Cloud Run / Railway / Cloudflare)
  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    if (!token) {
      res.status(503).json({ ok: false, error: 'Telegram bot token not configured.' });
      return;
    }
    if (effectiveWebhookSecret) {
      const got = String(req.headers['x-telegram-bot-api-secret-token'] || '');
      const a = crypto.createHash('sha256').update(got).digest();
      const b = crypto.createHash('sha256').update(effectiveWebhookSecret).digest();
      if (!crypto.timingSafeEqual(a, b)) {
        res.status(403).json({ ok: false, error: 'Invalid webhook secret.' });
        return;
      }
    }
    if (process.env.VERCEL) {
      // On serverless (Vercel), await handleUpdate before sending response so the runtime does not freeze mid-reply!
      try {
        await handleUpdate(req.body as TelegramUpdate);
      } catch (err) {
        console.warn('[TelegramBot] handleUpdate error:', (err as Error)?.message || err);
      }
      res.json({ ok: true });
      return;
    }
    res.json({ ok: true });
    void handleUpdate(req.body as TelegramUpdate).catch((err) => {
      console.warn('[TelegramBot] handleUpdate error:', (err as Error)?.message || err);
    });
  });

  async function syncWebhook(): Promise<{ ok: boolean; mode: string; detail: string }> {
    if (!token) {
      status.lastSyncOk = false;
      status.lastError = 'TELEGRAM_BOT_TOKEN is not set';
      return { ok: false, mode: 'disabled', detail: status.lastError };
    }

    const me = await callTelegramApi<{ username?: string; first_name?: string }>(
      'getMe',
      undefined,
      8000
    );
    if (!me.ok) {
      status.lastSyncOk = false;
      status.lastSyncAt = Date.now();
      status.lastError = `getMe failed: ${me.description || 'invalid token'}`;
      console.error(`[TelegramBot] ${status.lastError}`);
      return { ok: false, mode: status.mode, detail: status.lastError };
    }

    status.botUsername = me.result?.username || me.result?.first_name || 'unknown';

    // Register clean Telegram slash-command menu shortcuts
    void callTelegramApi(
      'setMyCommands',
      {
        commands: [
          { command: 'start', description: '🎬 Open Button Control Panel' },
          { command: 'trial1h', description: '⚡ Instant 1-Hour Demo Key' },
          { command: 'trial24h', description: '⏱️ Instant 24-Hour Trial Key' },
          { command: 'endpoints', description: '📡 All 25 API Endpoints & Docs' },
          { command: 'newkey', description: '➕ Create Custom API Key' },
          { command: 'keys', description: '🔑 Manage All API Keys' },
          { command: 'expiring', description: '⏳ Keys Expiring in 24h' },
          { command: 'cleanexpired', description: '🧹 Clean Expired Trial Keys' },
          { command: 'stats', description: '📊 Server & Quota Stats' },
          { command: 'health', description: '🩺 Live Upstream Health' },
          { command: 'help', description: '📖 All Commands' },
        ],
      },
      6000
    ).catch(() => {});

    if (externalUrl.startsWith('https://')) {
      const webhookUrl = `${externalUrl}/api/telegram/webhook`;
      status.mode = 'webhook';
      status.webhookUrl = webhookUrl;

      const setRes = await callTelegramApi(
        'setWebhook',
        {
          url: webhookUrl,
          ...(effectiveWebhookSecret ? { secret_token: effectiveWebhookSecret } : {}),
          // IMPORTANT: include callback_query so inline buttons work!
          allowed_updates: ['message', 'callback_query'],
          // Keep pending updates so /start sent during Render cold start is NOT discarded!
          drop_pending_updates: false,
        },
        10_000
      );

      status.lastSyncAt = Date.now();
      if (setRes.ok) {
        status.lastSyncOk = true;
        status.lastError = null;
        console.log(
          `[TelegramBot] Ready as @${status.botUsername} in WEBHOOK mode -> ${webhookUrl} (admins: ${adminIds.size})`
        );
        return { ok: true, mode: 'webhook', detail: `Webhook active at ${webhookUrl}` };
      }

      status.lastSyncOk = false;
      status.lastError = `setWebhook failed: ${setRes.description || 'unknown error'}`;
      console.error(`[TelegramBot] ${status.lastError}`);
      return { ok: false, mode: 'webhook', detail: status.lastError };
    }

    // No public HTTPS URL -> clear any previous webhook before starting long polling
    status.mode = 'polling';
    status.webhookUrl = null;
    const delRes = await callTelegramApi('deleteWebhook', { drop_pending_updates: false }, 8000);
    status.lastSyncAt = Date.now();
    status.lastSyncOk = delRes.ok;
    status.lastError = delRes.ok ? null : `deleteWebhook warning: ${delRes.description || 'error'}`;
    console.log(
      `[TelegramBot] Ready as @${status.botUsername} in LONG POLLING mode (admins: ${adminIds.size})`
    );
    return { ok: true, mode: 'polling', detail: 'Long polling active' };
  }

  function start(): void {
    if (started) return;
    started = true;

    if (!token) {
      console.log('[TelegramBot] Disabled (TELEGRAM_BOT_TOKEN not set).');
      return;
    }

    if (adminIds.size === 0) {
      console.warn(
        '[TelegramBot] TELEGRAM_ADMIN_IDS is empty. Bot will start and reply with your numeric Telegram ID so you can add it.'
      );
    }

    const bootstrap = async (attempt = 1): Promise<void> => {
      const res = await syncWebhook();
      if (!res.ok && attempt < 3) {
        setTimeout(() => void bootstrap(attempt + 1), attempt * 6000).unref();
        return;
      }

      if (res.mode === 'polling' && res.ok) {
        // Never start infinite long-polling loops inside serverless environments (Vercel)
        if (process.env.VERCEL) return;
        let offset = 0;
        const poll = async () => {
          try {
            const resp = await callTelegramApi<TelegramUpdate[]>(
              `getUpdates?timeout=25&offset=${offset}&allowed_updates=${encodeURIComponent(JSON.stringify(['message', 'callback_query']))}`,
              undefined,
              32_000
            );
            if (resp.ok && Array.isArray(resp.result)) {
              for (const upd of resp.result) {
                offset = Math.max(offset, upd.update_id + 1);
                await handleUpdate(upd);
              }
            } else if (!resp.ok && resp.description) {
              status.lastError = resp.description;
              if (resp.status === 409) {
                await callTelegramApi('deleteWebhook', { drop_pending_updates: false }, 8000);
              }
            }
          } catch {
            // retry smoothly
          }
          setTimeout(() => void poll(), 1500).unref();
        };
        setTimeout(() => void poll(), 1000).unref();
      }
    };

    // Run shortly after HTTP server starts listening so Render health & port binding are ready
    setTimeout(() => void bootstrap(1), 1500).unref();
  }

  return {
    start,
    syncWebhook,
    getStatus: () => ({ ...status }),
  };
}
