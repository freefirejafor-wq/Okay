export function renderClientTesterHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CinePulse API — Live Client Tester Portal</title>
  <style>
    :root {
      --bg: #0a0d13;
      --surface: #121722;
      --surface2: #181f2e;
      --border: rgba(255,255,255,0.09);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #00e68a;
      --accent-dim: rgba(0,230,138,0.14);
      --blue: #38bdf8;
      --danger: #f87171;
      --warn: #fbbf24;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .wrap { max-width: 1120px; margin: 0 auto; padding: 20px 16px 64px; }
    .header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid var(--border);
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .logo {
      width: 38px; height: 38px; border-radius: 10px; background: var(--accent);
      color: #04130c; font-weight: 900; font-size: 18px;
      display: flex; align-items: center; justify-content: center;
    }
    h1 { margin: 0; font-size: 20px; letter-spacing: -0.02em; }
    .sub { color: var(--muted); font-size: 13px; }
    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 14px; padding: 16px; margin-bottom: 16px;
    }
    .card-title { font-size: 14px; font-weight: 700; margin: 0 0 12px; color: #e2e8f0; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .grid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
    label { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin-bottom: 5px; font-weight: 600; }
    input, select {
      width: 100%; padding: 10px 12px; border-radius: 9px;
      border: 1px solid var(--border); background: #0c1018; color: var(--text);
      font-size: 13px; outline: none;
    }
    input:focus, select:focus { border-color: var(--accent); }
    .btn-row { display: flex; flex-wrap: wrap; gap: 8px; }
    button {
      padding: 9px 14px; border-radius: 9px; border: 1px solid transparent;
      font-weight: 700; font-size: 12.5px; cursor: pointer;
      background: var(--accent); color: #04130c; transition: opacity 0.15s;
    }
    button:hover { opacity: 0.9; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    button.sec { background: var(--surface2); color: var(--text); border-color: var(--border); }
    button.blue { background: rgba(56,189,248,0.16); color: #7dd3fc; border-color: rgba(56,189,248,0.35); }
    button.red { background: rgba(248,113,113,0.14); color: #fca5a5; border-color: rgba(248,113,113,0.35); }
    .status-bar {
      display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
      margin-top: 10px; padding: 10px 12px; border-radius: 10px;
      background: var(--surface2); border: 1px solid var(--border); font-size: 12.5px;
    }
    .badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 9px; border-radius: 6px; font-weight: 700; font-size: 11.5px;
      background: var(--accent-dim); color: var(--accent);
    }
    .badge.err { background: rgba(248,113,113,0.15); color: var(--danger); }
    .badge.blue { background: rgba(56,189,248,0.15); color: var(--blue); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    pre {
      margin: 0; background: #070a0f; border: 1px solid var(--border);
      border-radius: 10px; padding: 12px; overflow: auto; max-height: 460px;
      font-size: 12px; color: #cbd5e1; white-space: pre-wrap; word-break: break-word;
    }
    .url-bar {
      display: flex; gap: 8px; align-items: center; margin-bottom: 10px; flex-wrap: wrap;
    }
    .url-bar input { flex: 1; min-width: 240px; }
    .video-box {
      margin-top: 12px; background: #000; border-radius: 10px; overflow: hidden;
      border: 1px solid var(--border);
    }
    .video-box video { width: 100%; max-height: 360px; display: block; background: #000; }
    .hidden { display: none; }
    .hint { font-size: 12px; color: var(--muted); margin-top: 6px; }
  </style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="brand">
      <div class="logo">CP</div>
      <div>
        <h1>CinePulse Unified API — Live Client Tester</h1>
        <div class="sub">MovieBox + MovieLinkBD Dual-Source API · 25 Endpoints · Website &amp; Android APK Ready</div>
      </div>
    </div>
    <span class="badge blue" id="originBadge"></span>
  </div>

  <!-- 1. API Key & Plan Status -->
  <div class="card">
    <div class="card-title">
      <span>1. API Key Authentication</span>
      <span class="sub">Supports Header <code>x-api-key</code>, <code>?api_key=</code> or <code>?apiKey=</code></span>
    </div>
    <div class="url-bar">
      <input id="apiKeyInput" type="text" class="mono" placeholder="Paste your cp_live_... API key here" autocomplete="off" />
      <button id="checkKeyBtn">Verify Key &amp; Quota</button>
    </div>
    <div class="btn-row" style="margin-top: 8px;">
      <button id="demoPlayMbBtn" class="blue">&#9654; Demo Play: MovieBox HD</button>
      <button id="demoPlayMlbdBtn" class="blue">&#9654; Demo Play: MovieLinkBD</button>
      <button id="demoReelsBtn" class="sec">&#9654; Demo Play: Reels</button>
    </div>
    <div class="hint">Tip: Paste your trial API key above and tap any <strong>Demo Play</strong> button to watch live playback immediately.</div>
    <div id="keyStatusBar" class="status-bar hidden"></div>
  </div>

  <!-- Live Video Stream Preview (auto-appears right under Step 1 when Demo Play or /stream returns playable MP4) -->
  <div id="playerCard" class="card hidden">
    <div class="card-title">
      <span>Live Stream Preview (Web + APK Ready)</span>
      <div class="btn-row" id="qualityBtns"></div>
    </div>
    <div class="video-box">
      <video id="previewVideo" controls playsinline preload="metadata"></video>
      <iframe
        id="previewIframe"
        class="hidden"
        sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
        referrerpolicy="no-referrer"
        allowfullscreen
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        style="width:100%;height:360px;border:0;display:block;background:#000;"
      ></iframe>
    </div>
    <div class="hint" id="playerHint"></div>
  </div>

  <!-- 2. Parameters & Quick Endpoint Actions -->
  <div class="card">
    <div class="card-title">
      <span>2. Live Endpoint Explorer (25 Endpoints)</span>
      <span class="sub">Click any button to fetch live JSON immediately</span>
    </div>
    <div class="grid" style="margin-bottom: 12px;">
      <div>
        <label for="sourceSelect">Source Filter</label>
        <select id="sourceSelect">
          <option value="all" selected>All (MovieBox + MovieLinkBD)</option>
          <option value="moviebox">MovieBox Only</option>
          <option value="movielinkbd">MovieLinkBD Only</option>
        </select>
      </div>
      <div>
        <label for="langSelect">Language (?lang=)</label>
        <select id="langSelect">
          <option value="en" selected>English (en)</option>
          <option value="hi">Hindi (hi)</option>
          <option value="bn">Bangla (bn)</option>
          <option value="ar">Arabic (ar)</option>
          <option value="fr">French (fr)</option>
          <option value="id">Indonesian (id)</option>
          <option value="ur">Urdu (ur)</option>
          <option value="fil">Filipino (fil)</option>
        </select>
      </div>
      <div>
        <label for="queryInput">Title / Search Keyword</label>
        <input id="queryInput" type="text" value="Squid Game" placeholder="e.g. Squid Game, Inception, Pushpa" />
      </div>
      <div>
        <label for="seasonInput">Season (se)</label>
        <input id="seasonInput" type="number" min="0" value="1" />
      </div>
      <div>
        <label for="episodeInput">Episode (ep)</label>
        <input id="episodeInput" type="number" min="0" value="1" />
      </div>
      <div>
        <label for="endpointSelect">All 25 Endpoints</label>
        <select id="endpointSelect">
          <option value="/api/v1/home?source={source}&lang={lang}">1. Home (Both Sites)</option>
          <option value="/api/v1/reels?type=all&page=1&perPage=15&lang={lang}">2. Movie Reels &amp; ShortTV Feed</option>
          <option value="/api/v1/categories">3. Categories, 17 OTTs &amp; Collections</option>
          <option value="/api/v1/catalog?category=/&page=1&source={source}">4. Catalog List</option>
          <option value="/api/v1/catalog?category=/ott/chorki&page=1&source=movielinkbd">4b. OTT: Chorki (MovieLinkBD)</option>
          <option value="/api/v1/catalog?category=/adult18plus&page=1&source=movielinkbd">4c. 18+ Adult (MovieLinkBD)</option>
          <option value="/api/v1/catalog?category=/collection/mcu-marvel-cinematic-universe&source=movielinkbd">4d. Collection: Marvel MCU</option>
          <option value="/api/v1/catalog?category=/web/midnight&page=1&source=moviebox">4e. Midnight / Short Drama</option>
          <option value="/api/v1/search?q={q}&page=1&source={source}&lang={lang}">5. Dual-Site Search</option>
          <option value="/api/v1/suggest?q={q}&source={source}&lang={lang}">6. Live Suggest</option>
          <option value="/api/v1/updates-24h?source={source}">7. Last 24h Uploads</option>
          <option value="/api/v1/details?title={q}">8. Details by Title</option>
          <option value="/api/v1/stream?title={q}&se={se}&ep={ep}">9. Direct Stream by Title</option>
          <option value="/api/v1/trending?page=1&perPage=20&lang={lang}">10. Trending Now</option>
          <option value="/api/v1/ranking?list=top&source={source}&page=1&lang={lang}">11. Top Rankings (Both Sites)</option>
          <option value="/api/v1/hot-search?lang={lang}">12. Hot Search Keywords</option>
          <option value="/api/v1/filter?source={source}&channelId=1&cat=movies&genre=action&year=2025&page=1&lang={lang}">13. Dual-Site Filter</option>
          <option value="/api/v1/filter-options?lang={lang}">14. Filter Options (Both Sites)</option>
          <option value="/api/v1/platform?platform=chorki&source=all&page=1">15. OTT Platform Hub (Chorki/Netflix)</option>
          <option value="/api/v1/upcoming?page=1&lang={lang}">16. Upcoming / Coming Soon</option>
          <option value="/api/v1/sports/matches">17. Live Sports Matches</option>
          <option value="/api/v1/sports/leagues">18. Sports Leagues</option>
          <option value="/api/v1/bottom-tabs">19. Bottom Tabs</option>
          <option value="/api/v1/app-info">20. App Info</option>
          <option value="/api/v1/status">21. Key Status &amp; Docs</option>
        </select>
      </div>
    </div>

    <div class="btn-row" style="margin-bottom: 12px;">
      <button data-ep="/api/v1/home?source={source}&lang={lang}">Home (2 Sites)</button>
      <button data-ep="/api/v1/reels?type=all&page=1&perPage=15&lang={lang}" class="blue">Reels Feed (MP4)</button>
      <button data-ep="/api/v1/categories" class="sec">All Categories &amp; OTTs</button>
      <button data-ep="/api/v1/search?q={q}&page=1&source={source}&lang={lang}">Search</button>
      <button data-ep="/api/v1/details?title={q}" class="blue">Details (by Title)</button>
      <button data-ep="/api/v1/stream?title={q}&se={se}&ep={ep}" class="blue">Stream (by Title)</button>
      <button data-ep="/api/v1/platform?platform=chorki&source=movielinkbd" class="sec">Chorki OTT</button>
      <button data-ep="/api/v1/catalog?category=/adult18plus&page=1&source=movielinkbd" class="sec">18+ Adult</button>
      <button data-ep="/api/v1/catalog?category=/language/bangla-dubbed&page=1&source={source}" class="sec">Bangla Dubbed</button>
      <button data-ep="/api/v1/catalog?category=/web/midnight&page=1&source=moviebox" class="sec">Midnight Drama</button>
      <button data-ep="/api/v1/filter?source=movielinkbd&cat=movies&genre=action&lang=bangla" class="sec">MLBD Filter</button>
      <button data-ep="/api/v1/sports/matches" class="sec">Live Sports</button>
      <button id="runSelectedBtn" class="sec">Run Selected</button>
    </div>

    <label for="customPathInput">Request Path (Editable)</label>
    <div class="url-bar">
      <input id="customPathInput" type="text" class="mono" value="/api/v1/home?source=all" />
      <button id="sendCustomBtn">Send Request</button>
      <button id="copyUrlBtn" class="sec">Copy Full URL</button>
      <button id="copyFetchBtn" class="sec">Copy JS Code</button>
    </div>
    <div id="copyFeedback" class="hint"></div>
  </div>

  <!-- 3. Live JSON Response -->
  <div class="card">
    <div class="card-title">
      <span>3. Live JSON Response</span>
      <div class="btn-row" style="align-items:center;">
        <span id="respMeta" class="sub"></span>
        <button id="copyJsonBtn" class="sec">Copy JSON</button>
      </div>
    </div>
    <pre id="jsonOut" class="mono">Paste your API key above and tap any endpoint button to see live MovieBox + MovieLinkBD JSON output.</pre>
  </div>
</div>

<script>
(function() {
  const $ = (id) => document.getElementById(id);
  const origin = window.location.origin;
  $('originBadge').textContent = origin;

  // Auto-fill key if passed via ?apiKey= or ?api_key= (held in memory/input only, never localStorage)
  const params = new URLSearchParams(window.location.search);
  const urlKey = (params.get('apiKey') || params.get('api_key') || '').trim();
  if (urlKey) {
    $('apiKeyInput').value = urlKey;
  }

  let lastJsonText = '';

  function buildPath(template) {
    const src = encodeURIComponent($('sourceSelect').value || 'all');
    const lang = encodeURIComponent($('langSelect').value || 'en');
    const q = encodeURIComponent(($('queryInput').value || 'Squid Game').trim());
    const se = encodeURIComponent($('seasonInput').value || '0');
    const ep = encodeURIComponent($('episodeInput').value || '0');
    return template
      .replace(/\\{source\\}/g, src)
      .replace(/\\{lang\\}/g, lang)
      .replace(/\\{q\\}/g, q)
      .replace(/\\{se\\}/g, se)
      .replace(/\\{ep\\}/g, ep);
  }

  function showCopyMsg(msg) {
    $('copyFeedback').textContent = msg;
    setTimeout(() => {
      if ($('copyFeedback').textContent === msg) $('copyFeedback').textContent = '';
    }, 2500);
  }

  function renderPlayerIfAvailable(data) {
    const card = $('playerCard');
    const video = $('previewVideo');
    const iframe = $('previewIframe');
    const qBox = $('qualityBtns');
    qBox.textContent = '';

    const rawSources = Array.isArray(data && data.sources)
      ? data.sources
      : (data && data.detail && Array.isArray(data.detail.episodes) && data.detail.episodes[0] && Array.isArray(data.detail.episodes[0].sources))
        ? data.detail.episodes[0].sources
        : Array.isArray(data && data.items)
          ? data.items
              .filter((it) => it && typeof it.videoUrl === 'string' && /^https?:\\/\\//i.test(it.videoUrl))
              .map((it) => ({
                url: it.videoUrl,
                name: it.title || 'Reel',
                qualityLabel: (it.title || 'Reel').slice(0, 18),
                type: 'mp4',
              }))
          : [];

    const embeds = Array.isArray(data && data.embeds)
      ? data.embeds.filter((e) => e && typeof e.url === 'string' && /^https?:\\/\\//i.test(e.url))
      : [];
    const browserPlayableVideo = rawSources.filter((s) => s && s.type !== 'embed' && s.type !== 'iframe' && (s.proxyUrl || (s.url && !s.url.includes('hakunaymatata.com'))));
    const apkDirectVideo = rawSources.filter((s) => s && s.type !== 'embed' && s.type !== 'iframe' && s.url);

    if (browserPlayableVideo.length === 0 && embeds.length === 0) {
      card.classList.add('hidden');
      video.removeAttribute('src');
      iframe.classList.add('hidden');
      iframe.removeAttribute('src');
      return;
    }

    card.classList.remove('hidden');

    const loadVideoSource = (srcObj) => {
      const target = srcObj.proxyUrl || srcObj.url || '';
      if (!/^https?:\\/\\//i.test(target)) return;
      iframe.classList.add('hidden');
      iframe.removeAttribute('src');
      video.classList.remove('hidden');
      const muteSec = Number(
        srcObj.muteIntroSeconds ||
        data.muteIntroSeconds ||
        (data.source === 'movielinkbd' ? 7 : 0)
      ) || 0;
      let introUnmuted = false;
      video.ontimeupdate = null;
      if (muteSec > 0) {
        video.muted = true;
        video.ontimeupdate = () => {
          if (video.currentTime < muteSec) {
            if (!video.muted) video.muted = true;
          } else if (!introUnmuted) {
            introUnmuted = true;
            video.muted = false;
          }
        };
      } else {
        video.muted = false;
      }
      video.src = target;
      video.play().catch(() => {});
      const isEdge = target.includes('workers.dev');
      $('playerHint').textContent =
        'Playing MP4: ' + (srcObj.qualityLabel || srcObj.name || 'Direct Stream') +
        (isEdge ? ' · Cloudflare Edge (0 Server Load)' : ' · Direct/Proxy Ready') +
        (muteSec > 0 ? ' · Auto-Mute Intro: 0-' + muteSec + 's' : '') +
        ' · APK Direct CDN URL: ' + (srcObj.url || '').slice(0, 80);
    };

    const loadEmbedSource = (embObj) => {
      video.pause();
      video.removeAttribute('src');
      video.classList.add('hidden');
      if (embObj.sandbox) {
        iframe.setAttribute('sandbox', embObj.sandbox);
      } else {
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation');
      }
      iframe.classList.remove('hidden');
      iframe.src = embObj.url;
      $('playerHint').textContent =
        'Playing Ad-Free Sandboxed Embed: ' + (embObj.name || 'HD Embed') +
        ' · Popup/Redirect Ads Blocked (0 Vercel Load)' +
        (apkDirectVideo[0] ? ' · APK Direct MP4 also ready in sources[]' : '');
    };

    browserPlayableVideo.slice(0, 4).forEach((srcObj, idx) => {
      const btn = document.createElement('button');
      btn.className = idx === 0 && embeds.length === 0 ? '' : 'sec';
      btn.textContent = (srcObj.quality ? srcObj.quality + 'p' : srcObj.qualityLabel || 'HD') + ' MP4';
      btn.addEventListener('click', () => loadVideoSource(srcObj));
      qBox.appendChild(btn);
    });

    embeds.slice(0, 3).forEach((embObj, idx) => {
      const btn = document.createElement('button');
      btn.className = browserPlayableVideo.length === 0 && idx === 0 ? '' : 'blue';
      btn.textContent = (embObj.name || ('Embed ' + (idx + 1))).replace(/\\s*·\\s*/g, ' ');
      btn.addEventListener('click', () => loadEmbedSource(embObj));
      qBox.appendChild(btn);
    });

    if (browserPlayableVideo.length > 0) {
      loadVideoSource(browserPlayableVideo[0]);
    } else if (embeds.length > 0) {
      loadEmbedSource(embeds[0]);
    }
    try {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch {}
  }

  async function executeRequest(pathStr) {
    const key = ($('apiKeyInput').value || '').trim();
    const cleanPath = pathStr.startsWith('/') ? pathStr : '/' + pathStr;
    $('customPathInput').value = cleanPath;

    if (!key) {
      $('jsonOut').textContent = 'Please paste your API key in Step 1 first.';
      $('respMeta').textContent = 'Missing API key';
      return;
    }

    $('jsonOut').textContent = 'Loading ' + cleanPath + ' ...';
    $('respMeta').textContent = 'Fetching...';
    const t0 = performance.now();

    try {
      const res = await fetch(cleanPath, {
        headers: { 'x-api-key': key },
      });
      const elapsed = Math.round(performance.now() - t0);
      const quotaLeft = res.headers.get('x-quota-remaining');
      const planHdr = res.headers.get('x-plan');
      const text = await res.text();

      let parsed = null;
      try {
        parsed = JSON.parse(text);
        lastJsonText = JSON.stringify(parsed, null, 2);
      } catch {
        lastJsonText = text;
      }

      $('jsonOut').textContent = lastJsonText;
      const metaParts = ['HTTP ' + res.status, elapsed + ' ms'];
      if (planHdr) metaParts.push('Plan: ' + planHdr);
      if (quotaLeft !== null) metaParts.push('Quota left today: ' + quotaLeft);
      $('respMeta').textContent = metaParts.join(' · ');

      if (parsed && parsed.ok) {
        renderPlayerIfAvailable(parsed);
      } else {
        $('playerCard').classList.add('hidden');
      }

      if (cleanPath.startsWith('/api/v1/status') && parsed) {
        updateKeyStatusBar(res.ok, parsed, quotaLeft);
      }
    } catch (err) {
      $('respMeta').textContent = 'Network Error';
      $('jsonOut').textContent = String(err && err.message ? err.message : err);
    }
  }

  function updateKeyStatusBar(ok, data, quotaLeft) {
    const bar = $('keyStatusBar');
    bar.classList.remove('hidden');
    bar.textContent = '';

    const badge = document.createElement('span');
    badge.className = ok && data && data.ok ? 'badge' : 'badge err';
    badge.textContent = ok && data && data.ok ? 'ACTIVE KEY' : 'INVALID / EXPIRED';
    bar.appendChild(badge);

    const info = document.createElement('span');
    if (ok && data && data.clientPlan) {
      const cp = data.clientPlan;
      let expText = 'Lifetime';
      if (cp.expiresAt) {
        const expMs = new Date(cp.expiresAt).getTime();
        const remMs = expMs - Date.now();
        if (remMs <= 0) {
          expText = 'Expired';
        } else if (remMs < 3600000) {
          expText = Math.max(1, Math.ceil(remMs / 60000)) + 'm left';
        } else if (remMs < 86400000) {
          const hrs = Math.floor(remMs / 3600000);
          const mins = Math.floor((remMs % 3600000) / 60000);
          expText = hrs + 'h ' + mins + 'm left';
        } else {
          const days = Math.floor(remMs / 86400000);
          const hrs = Math.floor((remMs % 86400000) / 3600000);
          expText = days + 'd ' + hrs + 'h left (' + new Date(expMs).toISOString().slice(0, 10) + ')';
        }
      }
      const dailyNum = Number(cp.dailyLimit || 0);
      const dailyText = dailyNum === 0
        ? 'Unlimited'
        : dailyNum.toLocaleString() + (quotaLeft !== null && quotaLeft !== 'unlimited' ? ' (Left: ' + quotaLeft + ')' : '');
      info.textContent =
        'Client: ' + cp.label +
        ' · Plan: ' + cp.plan +
        ' · Expires: ' + expText +
        ' · Daily Limit: ' + dailyText;
    } else {
      info.textContent = (data && data.error) || 'Could not verify API key.';
    }
    bar.appendChild(info);
  }

  $('checkKeyBtn').addEventListener('click', () => executeRequest('/api/v1/status'));
  $('demoPlayMbBtn').addEventListener('click', () => {
    const q = encodeURIComponent(($('queryInput').value || 'Squid Game').trim());
    const se = encodeURIComponent($('seasonInput').value || '1');
    const ep = encodeURIComponent($('episodeInput').value || '1');
    executeRequest('/api/v1/stream?title=' + q + '&se=' + se + '&ep=' + ep);
  });
  $('demoPlayMlbdBtn').addEventListener('click', async () => {
    const key = ($('apiKeyInput').value || '').trim();
    if (!key) {
      $('jsonOut').textContent = 'Please paste your API key in Step 1 first.';
      $('respMeta').textContent = 'Missing API key';
      return;
    }
    $('respMeta').textContent = 'Finding playable MovieLinkBD title...';
    $('jsonOut').textContent = 'Loading MovieLinkBD catalog to launch instant demo video...';
    try {
      const catRes = await fetch('/api/v1/catalog?category=/&page=1&source=movielinkbd', {
        headers: { 'x-api-key': key },
      });
      const catData = await catRes.json();
      const catItems = (catData && catData.movielinkbd && Array.isArray(catData.movielinkbd.items))
        ? catData.movielinkbd.items
        : Array.isArray(catData && catData.items)
          ? catData.items
          : [];
      const firstMovie = catItems.find((it) => it && it.path && String(it.path).startsWith('/movie/')) || catItems[0] || null;
      if (firstMovie && firstMovie.path) {
        await executeRequest('/api/v1/stream?path=' + encodeURIComponent(firstMovie.path));
      } else {
        await executeRequest('/api/v1/catalog?category=/&page=1&source=movielinkbd');
      }
    } catch (err) {
      $('respMeta').textContent = 'Demo Error';
      $('jsonOut').textContent = String(err && err.message ? err.message : err);
    }
  });
  $('demoReelsBtn').addEventListener('click', () => {
    const lang = encodeURIComponent($('langSelect').value || 'en');
    executeRequest('/api/v1/reels?type=all&page=1&perPage=10&lang=' + lang);
  });
  $('sendCustomBtn').addEventListener('click', () => executeRequest($('customPathInput').value));
  $('runSelectedBtn').addEventListener('click', () => {
    executeRequest(buildPath($('endpointSelect').value));
  });
  $('endpointSelect').addEventListener('change', () => {
    $('customPathInput').value = buildPath($('endpointSelect').value);
  });

  document.querySelectorAll('button[data-ep]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = btn.getAttribute('data-ep') || '/api/v1/home?source=all';
      executeRequest(buildPath(tpl));
    });
  });

  $('copyUrlBtn').addEventListener('click', async () => {
    const key = ($('apiKeyInput').value || 'YOUR_API_KEY').trim();
    const p = $('customPathInput').value.trim();
    const sep = p.includes('?') ? '&' : '?';
    const full = origin + (p.startsWith('/') ? p : '/' + p) + sep + 'apiKey=' + encodeURIComponent(key);
    try {
      await navigator.clipboard.writeText(full);
      showCopyMsg('Copied full browser-ready URL!');
    } catch {
      showCopyMsg(full);
    }
  });

  $('copyFetchBtn').addEventListener('click', async () => {
    const key = ($('apiKeyInput').value || 'YOUR_API_KEY').trim();
    const p = $('customPathInput').value.trim();
    const code =
      'const res = await fetch("' + origin + (p.startsWith('/') ? p : '/' + p) + '", {\\n' +
      '  headers: { "x-api-key": "' + key + '" }\\n' +
      '});\\nconst data = await res.json();\\nconsole.log(data);';
    try {
      await navigator.clipboard.writeText(code);
      showCopyMsg('Copied JavaScript fetch snippet!');
    } catch {
      showCopyMsg('Copy failed — select from response panel.');
    }
  });

  $('copyJsonBtn').addEventListener('click', async () => {
    if (!lastJsonText) return;
    try {
      await navigator.clipboard.writeText(lastJsonText);
      showCopyMsg('Copied JSON response!');
    } catch {
      showCopyMsg('Could not copy automatically.');
    }
  });

  if (urlKey) {
    executeRequest('/api/v1/status');
  }
})();
</script>
</body>
</html>`;
}
