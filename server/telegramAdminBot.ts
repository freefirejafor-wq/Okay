import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import { SUBSCRIPTION_PLANS, type ZeroBloatApiKeyStore } from './apiKeyStore.ts';

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    text?: string;
    from?: { id: number; username?: string; first_name?: string };
    chat: { id: number; type: string };
  };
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

  const externalUrl = stripWrappingQuotes(
    process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || ''
  ).replace(/\/+$/, '');

  const status: TelegramBotStatus = {
    configured: Boolean(token),
    mode: !token ? 'disabled' : externalUrl.startsWith('https://') ? 'webhook' : 'polling',
    botUsername: null,
    adminCount: adminIds.size,
    webhookUrl: token && externalUrl.startsWith('https://') ? `${externalUrl}/api/telegram/webhook` : null,
    webhookSecretEnabled: Boolean(effectiveWebhookSecret),
    lastSyncOk: false,
    lastSyncAt: null,
    lastError: null,
    updatesHandled: 0,
  };

  let started = false;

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

  async function sendTelegramMessage(chatId: number, text: string): Promise<void> {
    if (!token) return;
    const resp = await callTelegramApi(
      'sendMessage',
      {
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      },
      8000
    );
    if (!resp.ok) {
      console.warn(`[TelegramBot] sendMessage failed: ${resp.description || 'unknown error'}`);
    }
  }

  function escapeHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function formatExpiry(exp: number | null): string {
    if (exp === null) return 'Lifetime';
    const diffDays = Math.ceil((exp - Date.now()) / 86_400_000);
    const dateStr = new Date(exp).toISOString().slice(0, 10);
    return diffDays > 0 ? `${dateStr} (${diffDays}d left)` : `${dateStr} (EXPIRED)`;
  }

  async function handleUpdate(update: TelegramUpdate): Promise<void> {
    const msg = update?.message;
    if (!msg || typeof msg.text !== 'string' || !msg.from) return;
    if (msg.text.length > 4096) return;

    status.updatesHandled += 1;
    const fromId = String(msg.from.id);
    if (adminIds.size === 0 || !adminIds.has(fromId)) {
      await sendTelegramMessage(
        msg.chat.id,
        `⛔ Access Denied.\nYour Telegram ID: <code>${escapeHtml(fromId)}</code>\nAdd this ID to <code>TELEGRAM_ADMIN_IDS</code> on the server.`
      );
      return;
    }

    const parts = msg.text.trim().split(/\s+/);
    const cmd = parts[0].toLowerCase().split('@')[0];
    const args = parts.slice(1);

    if (cmd === '/start' || cmd === '/help') {
      await sendTelegramMessage(
        msg.chat.id,
        [
          '🎬 <b>CinePulse API Admin Bot</b>',
          '',
          '<b>Commands:</b>',
          '• <code>/newkey ClientName 1m [domain_or_pkg]</code>',
          '  Plans: <code>trial3d</code>, <code>trial7d</code>, <code>1m</code>, <code>2m</code>, <code>6m</code>, <code>1y</code>, <code>lifetime</code>',
          '• <code>/renew &lt;id_or_prefix&gt; &lt;plan&gt;</code>',
          '• <code>/ban &lt;id_or_prefix&gt;</code> — Pause/Block key',
          '• <code>/unban &lt;id_or_prefix&gt;</code> — Reactivate key',
          '• <code>/delkey &lt;id_or_prefix&gt;</code> — Delete key permanently',
          '• <code>/keys</code> — List all API keys & expiry',
          '• <code>/stats</code> — Zero-bloat storage & usage stats',
          '• <code>/health</code> — Live MovieBox & MovieLinkBD status',
        ].join('\n')
      );
      return;
    }

    if (cmd === '/newkey') {
      const label = args[0];
      const planRaw = args[1] || '1m';
      const lockRaw = args[2] || '';
      if (!label) {
        await sendTelegramMessage(
          msg.chat.id,
          'Usage: <code>/newkey ClientName 1m [optional-domain-or-pkg]</code>\nPlans: trial3d, trial7d, 1m, 2m, 6m, 1y, lifetime'
        );
        return;
      }
      const plan = keyStore.normalizePlan(planRaw);
      if (!plan) {
        await sendTelegramMessage(msg.chat.id, `❌ Unknown plan: <code>${escapeHtml(planRaw)}</code>`);
        return;
      }

      const allowedDomains: string[] = [];
      const allowedPackages: string[] = [];
      if (lockRaw) {
        if (lockRaw.startsWith('pkg:')) {
          allowedPackages.push(lockRaw.slice(4));
        } else if (
          /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/i.test(lockRaw) &&
          !/\.(com|net|org|io|app|xyz|co|in|bd|dev|pages\.dev|vercel\.app)$/i.test(lockRaw)
        ) {
          allowedPackages.push(lockRaw);
        } else {
          allowedDomains.push(lockRaw);
        }
      }

      try {
        const { rawKey, record } = await keyStore.createKey({
          label,
          plan,
          allowedDomains,
          allowedPackages,
        });
        const baseUrl = externalUrl || 'https://YOUR-API-DOMAIN';
        await sendTelegramMessage(
          msg.chat.id,
          [
            `✅ <b>New API Key Created</b>`,
            `• Client: <b>${escapeHtml(record.label)}</b>`,
            `• Plan: <b>${SUBSCRIPTION_PLANS[record.plan].label}</b>`,
            `• Expiry: <b>${formatExpiry(record.expiresAt)}</b>`,
            `• Quota: ${record.dailyLimit.toLocaleString()}/day · ${record.minuteLimit}/min`,
            allowedDomains.length ? `• Domain Lock: <code>${escapeHtml(allowedDomains.join(', '))}</code>` : '',
            allowedPackages.length ? `• APK Lock: <code>${escapeHtml(allowedPackages.join(', '))}</code>` : '',
            '',
            `🔑 <b>API Key (save now — shown once):</b>`,
            `<code>${escapeHtml(rawKey)}</code>`,
            '',
            `🌐 <b>Website / APK Test URL:</b>`,
            `<code>${escapeHtml(baseUrl)}/api/v1/home?source=all</code>`,
            `Header: <code>x-api-key: ${escapeHtml(rawKey)}</code>`,
          ]
            .filter(Boolean)
            .join('\n')
        );
      } catch (err) {
        await sendTelegramMessage(msg.chat.id, `❌ Failed: ${escapeHtml((err as Error)?.message || 'error')}`);
      }
      return;
    }

    if (cmd === '/renew') {
      const target = args[0];
      const plan = keyStore.normalizePlan(args[1] || '1m');
      if (!target || !plan) {
        await sendTelegramMessage(msg.chat.id, 'Usage: <code>/renew &lt;id_or_prefix&gt; &lt;1m|2m|6m|1y|lifetime&gt;</code>');
        return;
      }
      const updated = await keyStore.renewKey(target, plan);
      if (!updated) {
        await sendTelegramMessage(msg.chat.id, `❌ Key not found: <code>${escapeHtml(target)}</code>`);
        return;
      }
      await sendTelegramMessage(
        msg.chat.id,
        `✅ Renewed <b>${escapeHtml(updated.label)}</b> (<code>${updated.id}</code>)\nPlan: <b>${SUBSCRIPTION_PLANS[updated.plan].label}</b>\nNew Expiry: <b>${formatExpiry(updated.expiresAt)}</b>`
      );
      return;
    }

    if (cmd === '/ban' || cmd === '/pause') {
      const updated = await keyStore.setKeyStatus(args[0] || '', 'paused');
      await sendTelegramMessage(
        msg.chat.id,
        updated
          ? `⛔ Paused key <b>${escapeHtml(updated.label)}</b> (<code>${updated.id}</code>)`
          : `❌ Key not found.`
      );
      return;
    }

    if (cmd === '/unban' || cmd === '/activate') {
      const updated = await keyStore.setKeyStatus(args[0] || '', 'active');
      await sendTelegramMessage(
        msg.chat.id,
        updated
          ? `✅ Activated key <b>${escapeHtml(updated.label)}</b> (<code>${updated.id}</code>)`
          : `❌ Key not found.`
      );
      return;
    }

    if (cmd === '/delkey') {
      const ok = await keyStore.deleteKey(args[0] || '');
      await sendTelegramMessage(msg.chat.id, ok ? '🗑️ Key deleted permanently.' : '❌ Key not found.');
      return;
    }

    if (cmd === '/keys') {
      const list = keyStore.listKeys();
      if (list.length === 0) {
        await sendTelegramMessage(msg.chat.id, 'No API keys yet. Use <code>/newkey Client 1m</code> to create one.');
        return;
      }
      const lines = list.slice(0, 25).map((k) => {
        const icon = k.status !== 'active' ? '⛔' : k.isExpired ? '⌛' : '🟢';
        return `${icon} <b>${escapeHtml(k.label)}</b> | <code>${k.id}</code> (${k.prefix}…)\n   ${SUBSCRIPTION_PLANS[k.plan].label} · ${formatExpiry(k.expiresAt)} · Today: ${k.todayHits}/${k.dailyLimit}`;
      });
      await sendTelegramMessage(msg.chat.id, `🔑 <b>API Keys (${list.length})</b>\n\n${lines.join('\n')}`);
      return;
    }

    if (cmd === '/stats') {
      const st = keyStore.getStats();
      const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
      await sendTelegramMessage(
        msg.chat.id,
        [
          '📊 <b>CinePulse API Stats</b>',
          `• Active Keys: <b>${st.activeKeys}</b> / ${st.totalKeys}`,
          `• Expired: ${st.expiredKeys} · Paused: ${st.pausedOrRevokedKeys}`,
          `• Total API Hits: <b>${st.totalHits.toLocaleString()}</b>`,
          `• Key DB Size: <b>${(st.storageBytes / 1024).toFixed(2)} KB</b> (Zero video storage)`,
          `• Backend: ${escapeHtml(st.storageBackend)}`,
          `• Server RAM: ${memMb} MB`,
        ].join('\n')
      );
      return;
    }

    if (cmd === '/health') {
      const summary = await hooks.getLiveHealthSummary();
      await sendTelegramMessage(msg.chat.id, summary);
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

    const me = await callTelegramApi<{ username?: string; first_name?: string }>('getMe', undefined, 8000);
    if (!me.ok) {
      status.lastSyncOk = false;
      status.lastSyncAt = Date.now();
      status.lastError = `getMe failed: ${me.description || 'invalid token'}`;
      console.error(`[TelegramBot] ${status.lastError}`);
      return { ok: false, mode: status.mode, detail: status.lastError };
    }

    status.botUsername = me.result?.username || me.result?.first_name || 'unknown';

    if (externalUrl.startsWith('https://')) {
      const webhookUrl = `${externalUrl}/api/telegram/webhook`;
      status.mode = 'webhook';
      status.webhookUrl = webhookUrl;

      const setRes = await callTelegramApi(
        'setWebhook',
        {
          url: webhookUrl,
          ...(effectiveWebhookSecret ? { secret_token: effectiveWebhookSecret } : {}),
          allowed_updates: ['message'],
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
        let offset = 0;
        const poll = async () => {
          try {
            const resp = await callTelegramApi<TelegramUpdate[]>(
              `getUpdates?timeout=25&offset=${offset}`,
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

