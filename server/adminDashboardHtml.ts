export function renderAdminPortalHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CinePulse API Key Admin</title>
  <style>
    :root {
      --bg: #0b0e14;
      --card: #131823;
      --card2: #19202e;
      --border: rgba(255,255,255,0.08);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #00e68a;
      --danger: #ef4444;
      --warn: #f59e0b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: system-ui, -apple-system, sans-serif;
      background: var(--bg); color: var(--text); line-height: 1.5;
    }
    .wrap { max-width: 1080px; margin: 0 auto; padding: 20px 16px 64px; }
    h1, h2, h3 { margin: 0 0 10px; }
    .card {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 14px; padding: 18px; margin-bottom: 16px;
    }
    .grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
    .stat { background: var(--card2); border-radius: 10px; padding: 12px; border: 1px solid var(--border); }
    .stat .val { font-size: 22px; font-weight: 800; color: var(--accent); }
    .stat .lbl { font-size: 12px; color: var(--muted); }
    label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
    input, select {
      width: 100%; padding: 10px 12px; border-radius: 9px; border: 1px solid var(--border);
      background: #0d111a; color: var(--text); font-size: 14px;
    }
    button {
      padding: 10px 16px; border-radius: 9px; border: none; font-weight: 700; cursor: pointer;
      background: var(--accent); color: #04130c; font-size: 13px;
    }
    button.sec { background: #263146; color: var(--text); }
    button.danger { background: rgba(239,68,68,0.18); color: #fca5a5; border: 1px solid rgba(239,68,68,0.35); }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: end; }
    .pill {
      display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: rgba(0,230,138,0.15); color: var(--accent);
    }
    .pill.warn { background: rgba(245,158,11,0.18); color: var(--warn); }
    .pill.bad { background: rgba(239,68,68,0.18); color: #fca5a5; }
    .key-item {
      background: var(--card2); border: 1px solid var(--border); border-radius: 10px;
      padding: 12px; margin-bottom: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px;
    }
    pre {
      background: #080b10; border: 1px solid var(--border); border-radius: 10px;
      padding: 12px; overflow-x: auto; font-size: 12px; color: #cbd5e1; white-space: pre-wrap;
    }
    .hidden { display: none; }
    .err { color: #fca5a5; font-size: 13px; margin-top: 8px; }
    .okbox {
      background: rgba(0,230,138,0.1); border: 1px solid rgba(0,230,138,0.35);
      border-radius: 10px; padding: 12px; margin-top: 12px;
    }
  </style>
</head>
<body>
<div class="wrap">
  <div class="row" style="justify-content:space-between; align-items:center; margin-bottom:16px;">
    <div>
      <h1>CinePulse Unified API Admin</h1>
      <div style="color:var(--muted); font-size:13px;">MovieBox (19 APIs) + MovieLinkBD · Website &amp; Android APK Key Manager</div>
    </div>
    <button id="logoutBtn" class="sec hidden">Sign Out</button>
  </div>

  <div id="authCard" class="card" style="max-width:460px; margin:40px auto;">
    <h2 id="authTitle">Admin Login</h2>
    <p id="authSubtitle" style="color:var(--muted); font-size:13px; margin-top:0;"></p>
    <label for="pwInput">Admin Password</label>
    <input id="pwInput" type="password" placeholder="Enter password (min 8 chars for setup)" autocomplete="current-password" />
    <div style="margin-top:12px;">
      <button id="authSubmitBtn" style="width:100%;">Continue</button>
    </div>
    <div id="authErr" class="err"></div>
  </div>

  <div id="dash" class="hidden">
    <div class="grid" id="statsGrid" style="margin-bottom:16px;"></div>

    <div class="card">
      <h2>Create Client API Key (Website / Android APK)</h2>
      <div class="grid">
        <div>
          <label>Client Name</label>
          <input id="kLabel" placeholder="e.g. Rahim Movie Site / App" />
        </div>
        <div>
          <label>Subscription Plan</label>
          <select id="kPlan">
            <option value="trial1h">1-Hour Demo (300/day · 60/min)</option>
            <option value="trial6h">6-Hour Trial (600/day · 60/min)</option>
            <option value="trial12h">12-Hour Trial (1,000/day · 60/min)</option>
            <option value="trial24h">24-Hour Trial (2,000/day · 60/min)</option>
            <option value="trial3d">3-Day Trial (3,000/day · 80/min)</option>
            <option value="trial7d">7-Day Trial (5,000/day · 100/min)</option>
            <option value="15d">15 Days (Unlimited · 120/min)</option>
            <option value="1m" selected>1 Month (Unlimited · 180/min)</option>
            <option value="2m">2 Months (Unlimited · 240/min)</option>
            <option value="3m">3 Months (Unlimited · 300/min)</option>
            <option value="6m">6 Months (Unlimited · 400/min)</option>
            <option value="1y">1 Year (Unlimited · 500/min)</option>
            <option value="lifetime">Lifetime (Unlimited · 600/min)</option>
          </select>
        </div>
        <div>
          <label>Custom Daily Quota (0 = Unlimited)</label>
          <input id="kDailyLimit" type="number" min="0" placeholder="Blank = Default, 0 = Unlimited" />
        </div>
        <div>
          <label>Rate Limit req/min (0 = Unlimited)</label>
          <input id="kMinuteLimit" type="number" min="0" placeholder="Blank = Default (e.g. 180)" />
        </div>
        <div>
          <label>Website Domain Lock (optional)</label>
          <input id="kDomains" placeholder="example.com (blank = any)" />
        </div>
        <div>
          <label>Android Package Lock (optional)</label>
          <input id="kPackages" placeholder="com.client.app (blank = any)" />
        </div>
      </div>
      <div style="margin-top:12px; display:flex; flex-wrap:wrap; gap:8px;">
        <button id="createKeyBtn">Generate API Key</button>
        <button id="quick1hBtn" class="sec">Instant 1h Demo</button>
        <button id="quick24hBtn" class="sec">Instant 24h Trial</button>
        <button id="cleanExpBtn" class="danger">Clean Expired Keys</button>
        <button id="healthBtn" class="sec">Check Mirrors &amp; Bot</button>
        <button id="syncTgBtn" class="sec">Sync Telegram Bot</button>
      </div>
      <div id="newKeyBox" class="okbox hidden"></div>
      <div id="healthBox" class="okbox hidden"></div>
    </div>

    <div class="card">
      <h2>Active &amp; Issued API Keys</h2>
      <div id="keysList"></div>
    </div>

    <div class="card">
      <h3>Quick Integration Snippets (Zero Video Load on Your Server)</h3>
      <pre id="snippetBox"></pre>
    </div>
  </div>
</div>

<script>
(function() {
  let adminToken = '';
  let setupRequired = false;

  const $ = (id) => document.getElementById(id);

  async function api(path, opts) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, (opts && opts.headers) || {});
    if (adminToken) headers.Authorization = 'Bearer ' + adminToken;
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({ ok: false, error: 'Invalid response' }));
    return { status: res.status, data };
  }

  function renderSnippets(sampleKey) {
    const origin = window.location.origin;
    const k = sampleKey || 'YOUR_CLIENT_API_KEY';
    $('snippetBox').textContent =
      '=== BASE URL, TESTER & AUTH ===\\n' +
      'Base URL:      ' + origin + '\\n' +
      'Tester Portal: ' + origin + '/tester\\n' +
      'Header:        x-api-key: ' + k + '\\n' +
      'Or Query:      ?apiKey=' + k + '  (or ?api_key=' + k + ')\\n' +
      'Browser Test:  ' + origin + '/api/v1/home?source=all&apiKey=' + k + '\\n\\n' +
      '=== ALL 25 LIVE ENDPOINTS (MovieBox + MovieLinkBD) ===\\n' +
      '1.  GET ' + origin + '/api/v1/home?source=all&lang=en\\n' +
      '2.  GET ' + origin + '/api/v1/reels?type=all&page=1&perPage=20\\n' +
      '3.  GET ' + origin + '/api/v1/categories\\n' +
      '4.  GET ' + origin + '/api/v1/catalog?category=/ott/chorki&page=1&source=all\\n' +
      '5.  GET ' + origin + '/api/v1/search?q=Inception&page=1&source=all\\n' +
      '6.  GET ' + origin + '/api/v1/suggest?q=aven&source=all\\n' +
      '7.  GET ' + origin + '/api/v1/updates-24h?source=all\\n' +
      '8.  GET ' + origin + '/api/v1/details?title=Squid+Game  (or ?id={id}&slug={slug} / ?path=/movie/...)\\n' +
      '9.  GET ' + origin + '/api/v1/stream?title=Squid+Game&se=1&ep=1  (or ?subjectId={id}&detailPath={slug})\\n' +
      '10. GET ' + origin + '/api/v1/captions?subjectId={id}&streamId={streamId}\\n' +
      '11. GET ' + origin + '/api/v1/related?subjectId={id}&page=1\\n' +
      '12. GET ' + origin + '/api/v1/comments?subjectId={id}&page=0\\n' +
      '13. GET ' + origin + '/api/v1/staff?staffId={id}&page=1\\n' +
      '14. GET ' + origin + '/api/v1/trending?page=1&perPage=28\\n' +
      '15. GET ' + origin + '/api/v1/ranking?list=top&source=all&page=1\\n' +
      '16. GET ' + origin + '/api/v1/hot-search\\n' +
      '17. GET ' + origin + '/api/v1/filter?source=all&cat=movies&genre=action&year=2025&page=1\\n' +
      '18. GET ' + origin + '/api/v1/filter-options\\n' +
      '19. GET ' + origin + '/api/v1/platform?platform=chorki&source=all&page=1\\n' +
      '20. GET ' + origin + '/api/v1/upcoming?page=1\\n' +
      '21. GET ' + origin + '/api/v1/sports/matches\\n' +
      '22. GET ' + origin + '/api/v1/sports/leagues\\n' +
      '23. GET ' + origin + '/api/v1/bottom-tabs\\n' +
      '24. GET ' + origin + '/api/v1/app-info\\n' +
      '25. GET ' + origin + '/api/v1/status\\n\\n' +
      '=== 1) WEBSITE (JavaScript fetch) ===\\n' +
      'const home = await fetch("' + origin + '/api/v1/home?source=all", {\\n' +
      '  headers: { "x-api-key": "' + k + '" }\\n' +
      '}).then(r => r.json());\\n' +
      '// home.moviebox     -> MovieBox Slideshow & Shelves\\n' +
      '// home.movielinkbd  -> MovieLinkBD Latest Section\\n\\n' +
      '=== 2) ANDROID APK (Kotlin / OkHttp — Direct CDN MP4, 0% Server Load) ===\\n' +
      'val req = Request.Builder()\\n' +
      '  .url("' + origin + '/api/v1/stream?subjectId=2190807691784770592&detailPath=lucifer-UQASHYbVPB2&se=1&ep=1")\\n' +
      '  .header("x-api-key", "' + k + '")\\n' +
      '  .header("X-App-Package", BuildConfig.APPLICATION_ID)\\n' +
      '  .build()';
  }

  async function initStatus() {
    const { data } = await api('/api/admin/status');
    setupRequired = Boolean(data.setupRequired);
    $('authTitle').textContent = setupRequired ? 'First-Run Admin Setup' : 'Admin Login';
    $('authSubtitle').textContent = setupRequired
      ? 'No ADMIN_API_SECRET env variable is set yet. Create your first admin password now (stored securely with scrypt).'
      : 'Enter your admin password to manage Trial, Monthly, and Lifetime client API keys.';
    renderSnippets();
  }

  $('authSubmitBtn').addEventListener('click', async () => {
    $('authErr').textContent = '';
    const password = $('pwInput').value;
    const endpoint = setupRequired ? '/api/admin/setup' : '/api/admin/login';
    const { data } = await api(endpoint, { method: 'POST', body: JSON.stringify({ password }) });
    if (!data.ok) {
      $('authErr').textContent = data.error || 'Authentication failed';
      return;
    }
    adminToken = data.token;
    $('pwInput').value = '';
    $('authCard').classList.add('hidden');
    $('dash').classList.remove('hidden');
    $('logoutBtn').classList.remove('hidden');
    await loadKeys();
  });

  $('logoutBtn').addEventListener('click', () => {
    adminToken = '';
    $('dash').classList.add('hidden');
    $('logoutBtn').classList.add('hidden');
    $('authCard').classList.remove('hidden');
    initStatus();
  });

  async function loadKeys() {
    const { status, data } = await api('/api/admin/keys');
    if (status === 401) {
      $('logoutBtn').click();
      return;
    }
    if (!data.ok) return;

    const statsGrid = $('statsGrid');
    statsGrid.textContent = '';
    const cards = [
      ['Active Keys', String(data.stats.activeKeys) + ' / ' + String(data.stats.totalKeys)],
      ['Total API Hits', Number(data.stats.totalHits || 0).toLocaleString()],
      ['DB Storage Used', (Number(data.stats.storageBytes || 0) / 1024).toFixed(2) + ' KB'],
      ['RAM Cache Entries', String(data.cacheEntries || 0)],
      ['Active MLBD Mirror', String(data.mlbdActiveMirror || '').replace('https://', '')],
    ];
    for (const [lbl, val] of cards) {
      const box = document.createElement('div');
      box.className = 'stat';
      const vEl = document.createElement('div');
      vEl.className = 'val';
      vEl.textContent = val;
      const lEl = document.createElement('div');
      lEl.className = 'lbl';
      lEl.textContent = lbl;
      box.appendChild(vEl);
      box.appendChild(lEl);
      statsGrid.appendChild(box);
    }

    const listEl = $('keysList');
    listEl.textContent = '';
    if (!data.keys || data.keys.length === 0) {
      const empty = document.createElement('div');
      empty.style.color = 'var(--muted)';
      empty.textContent = 'No API keys issued yet. Create a Trial, Monthly, or Lifetime key above.';
      listEl.appendChild(empty);
      return;
    }

    for (const k of data.keys) {
      const row = document.createElement('div');
      row.className = 'key-item';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.textContent = k.label + ' (' + k.prefix + '...) ';
      const badge = document.createElement('span');
      badge.className = 'pill ' + (k.status !== 'active' ? 'bad' : k.isExpired ? 'warn' : '');
      badge.textContent = k.status !== 'active' ? k.status.toUpperCase() : k.isExpired ? 'EXPIRED' : k.plan.toUpperCase();
      title.appendChild(badge);
      info.appendChild(title);

      const meta = document.createElement('div');
      meta.style.fontSize = '12px';
      meta.style.color = 'var(--muted)';
      const expText = !k.expiresAt
        ? 'Lifetime'
        : (() => {
            const diffMs = k.expiresAt - Date.now();
            if (diffMs <= 0) return 'EXPIRED';
            const mins = Math.ceil(diffMs / 60000);
            if (mins < 60) return mins + 'm left';
            const hrs = Math.floor(mins / 60);
            if (hrs < 48) return hrs + 'h ' + (mins % 60) + 'm left';
            return new Date(k.expiresAt).toISOString().slice(0, 10) + ' (' + Math.ceil(diffMs / 86400000) + 'd left)';
          })();
      const locks = []
        .concat((k.allowedDomains || []).map((d) => 'Web:' + d))
        .concat((k.allowedPackages || []).map((p) => 'APK:' + p))
        .join(', ');
      const dailyStr = k.dailyLimit === 0 ? 'Unlimited' : String(k.dailyLimit);
      const minStr = k.minuteLimit === 0 ? 'Unlimited' : String(k.minuteLimit) + '/min';
      meta.textContent =
        'ID: ' + k.id +
        ' · Expires: ' + expText +
        ' · Today: ' + k.todayHits + '/' + dailyStr +
        ' · Rate: ' + minStr +
        ' · Total: ' + k.totalHits +
        (locks ? ' · Locks: ' + locks : '');
      info.appendChild(meta);
      row.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'row';

      const unlBtn = document.createElement('button');
      unlBtn.className = 'sec';
      unlBtn.textContent = 'Set Unlimited';
      unlBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/quota', {
          method: 'POST',
          body: JSON.stringify({ dailyLimit: 0, minuteLimit: Math.max(180, Number(k.minuteLimit || 0)) }),
        });
        loadKeys();
      };

      const resetBtn = document.createElement('button');
      resetBtn.className = 'sec';
      resetBtn.textContent = 'Reset Quota';
      resetBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/reset-quota', { method: 'POST' });
        loadKeys();
      };

      const renewBtn = document.createElement('button');
      renewBtn.className = 'sec';
      renewBtn.textContent = '+1M Renew';
      renewBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/renew', {
          method: 'POST',
          body: JSON.stringify({ plan: '1m' }),
        });
        loadKeys();
      };

      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'sec';
      toggleBtn.textContent = k.status === 'active' ? 'Pause' : 'Activate';
      toggleBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id) + '/status', {
          method: 'POST',
          body: JSON.stringify({ status: k.status === 'active' ? 'paused' : 'active' }),
        });
        loadKeys();
      };

      const delBtn = document.createElement('button');
      delBtn.className = 'danger';
      delBtn.textContent = 'Delete';
      delBtn.onclick = async () => {
        await api('/api/admin/keys/' + encodeURIComponent(k.id), { method: 'DELETE' });
        loadKeys();
      };

      actions.appendChild(unlBtn);
      actions.appendChild(resetBtn);
      actions.appendChild(renewBtn);
      actions.appendChild(toggleBtn);
      actions.appendChild(delBtn);
      row.appendChild(actions);
      listEl.appendChild(row);
    }
  }

  async function issueKey(planOverride, labelOverride) {
    const rawDailyStr = ($('kDailyLimit').value || '').trim();
    const rawMinStr = ($('kMinuteLimit').value || '').trim();
    const dailyVal = rawDailyStr !== '' ? parseInt(rawDailyStr, 10) : NaN;
    const minVal = rawMinStr !== '' ? parseInt(rawMinStr, 10) : NaN;
    const { data } = await api('/api/admin/keys', {
      method: 'POST',
      body: JSON.stringify({
        label: labelOverride || $('kLabel').value || 'Client Key',
        plan: planOverride || $('kPlan').value,
        allowedDomains: $('kDomains').value,
        allowedPackages: $('kPackages').value,
        ...(Number.isFinite(dailyVal) && (dailyVal === 0 || dailyVal >= 50) ? { dailyLimit: dailyVal } : {}),
        ...(Number.isFinite(minVal) && (minVal === 0 || minVal >= 10) ? { minuteLimit: minVal } : {}),
      }),
    });
    const box = $('newKeyBox');
    box.classList.remove('hidden');
    box.textContent = '';
    if (!data.ok) {
      box.textContent = 'Error: ' + (data.error || 'Failed');
      return;
    }
    const line1 = document.createElement('div');
    line1.style.fontWeight = '700';
    line1.textContent = 'Key created (' + (data.record && data.record.plan ? data.record.plan.toUpperCase() : '') + ') — copy now (shown once):';
    const pre = document.createElement('pre');
    pre.textContent = data.apiKey;
    box.appendChild(line1);
    box.appendChild(pre);
    renderSnippets(data.apiKey);
    $('kLabel').value = '';
    $('kDailyLimit').value = '';
    $('kMinuteLimit').value = '';
    await loadKeys();
  }

  $('createKeyBtn').addEventListener('click', () => issueKey());
  $('quick1hBtn').addEventListener('click', () => issueKey('trial1h', $('kLabel').value || 'Demo-1H'));
  $('quick24hBtn').addEventListener('click', () => issueKey('trial24h', $('kLabel').value || 'Trial-24H'));
  $('cleanExpBtn').addEventListener('click', async () => {
    const { data } = await api('/api/admin/keys/purge-expired', { method: 'POST' });
    const box = $('healthBox');
    box.classList.remove('hidden');
    box.textContent = data.ok
      ? 'Cleaned ' + String(data.removed || 0) + ' expired trial key(s).'
      : 'Cleanup failed: ' + (data.error || 'error');
    await loadKeys();
  });

  $('healthBtn').addEventListener('click', async () => {
    const box = $('healthBox');
    box.classList.remove('hidden');
    box.textContent = 'Checking MovieBox, MovieLinkBD & Telegram Bot status...';
    const { data } = await api('/api/admin/health');
    box.textContent = JSON.stringify(data, null, 2);
  });

  $('syncTgBtn').addEventListener('click', async () => {
    const box = $('healthBox');
    box.classList.remove('hidden');
    box.textContent = 'Syncing Telegram Bot webhook...';
    const { data } = await api('/api/admin/telegram/sync', { method: 'POST' });
    box.textContent = JSON.stringify(data, null, 2);
  });

  initStatus();
})();
</script>
</body>
</html>`;
}
