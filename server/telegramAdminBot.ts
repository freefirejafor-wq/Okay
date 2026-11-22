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

export function attachTelegramAdminBot(
  app: Express,
  keyStore: ZeroBloatApiKeyStore,
  hooks: TelegramBotHooks
) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const adminIds = new Set(
    (process.env.TELEGRAM_ADMIN_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s))
  );
  const webhookSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();

  async function sendTelegramMessage(chatId: number, text: string): Promise<void> {
    if (!token) return;
    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(8000),
      });
    } catch (err) {
      console.warn('Telegram sendMessage failed:', (err as Error)?.message);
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
    if (!msg || !msg.text || !msg.from) return;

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
        } else if (/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/i.test(lockRaw) && !/\.(com|net|org|io|app|xyz|co|in|bd|dev|pages\.dev|vercel\.app)$/i.test(lockRaw)) {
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
        const baseUrl = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'https://YOUR-API-DOMAIN').replace(/\/+$/, '');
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

  // Webhook endpoint (recommended for Cloud Run / Railway / Render / Cloudflare)
  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    if (!token) {
      res.status(503).json({ ok: false, error: 'Telegram bot token not configured.' });
      return;
    }
    if (webhookSecret) {
      const got = String(req.headers['x-telegram-bot-api-secret-token'] || '');
      const a = crypto.createHash('sha256').update(got).digest();
      const b = crypto.createHash('sha256').update(webhookSecret).digest();
      if (!crypto.timingSafeEqual(a, b)) {
        res.status(403).json({ ok: false, error: 'Invalid webhook secret.' });
        return;
      }
    }
    res.json({ ok: true });
    void handleUpdate(req.body as TelegramUpdate).catch(() => {});
  });

  // Optional Long Polling mode for VPS / always-on Node servers (when APP_URL webhook is not set)
  const externalUrl = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
  if (token && adminIds.size > 0) {
    if (externalUrl.startsWith('https://')) {
      const webhookUrl = `${externalUrl}/api/telegram/webhook`;
      void fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: webhookUrl,
          ...(webhookSecret ? { secret_token: webhookSecret } : {}),
          drop_pending_updates: true,
        }),
        signal: AbortSignal.timeout(8000),
      }).catch(() => {});
    } else {
      // Lightweight long polling loop for local/VPS without HTTPS webhook
      let offset = 0;
      const poll = async () => {
        try {
          const r = await fetch(
            `https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`,
            { signal: AbortSignal.timeout(32_000) }
          );
          if (r.ok) {
            const data = (await r.json()) as { ok?: boolean; result?: TelegramUpdate[] };
            if (data.ok && Array.isArray(data.result)) {
              for (const upd of data.result) {
                offset = Math.max(offset, upd.update_id + 1);
                await handleUpdate(upd);
              }
            }
          }
        } catch {
          // retry smoothly
        }
        setTimeout(() => void poll(), 1500).unref();
      };
      setTimeout(() => void poll(), 3000).unref();
    }
  }
}
