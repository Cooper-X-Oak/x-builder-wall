import { inferTrafficTag, isBotUserAgent, isValidHandle, makeVisitorHash, postMetricId } from "./utils.js";

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtNum(n) {
  if (!n || n <= 0) return "0";
  if (n >= 10000) return `${(n / 1000).toFixed(0)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

const ICO_X = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
const ICO_ARROW = `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"/></svg>`;
const ICO_HEART = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M10 16.5s-6-3.8-6-8.2A3.6 3.6 0 0 1 10 5.6a3.6 3.6 0 0 1 6 2.7c0 4.4-6 8.2-6 8.2z"/></svg>`;
const ICO_REPLY = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M3.5 4.5h13a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H8l-4 3v-3h-.5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z"/></svg>`;
const ICO_EYE = `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M2.2 10s2.8-5 7.8-5 7.8 5 7.8 5-2.8 5-7.8 5-7.8-5-7.8-5z"/><circle cx="10" cy="10" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
const ICO_COPY = `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;

async function recordPageView(request, env, row, tag) {
  try {
    const ua = request.headers.get("User-Agent") || "";
    if (isBotUserAgent(ua) || !row) return;
    const visitorHash = await makeVisitorHash(request);
    const now = new Date().toISOString();
    const tweetId = row.tweet_id || "";
    const ins = await env.DB.prepare(
      "INSERT OR IGNORE INTO traffic_events (handle, ship_id, tweet_id, event, tag, visitor_hash, created_at) VALUES (?, ?, ?, 'view', ?, ?, ?)"
    ).bind(row.handle, row.id, tweetId, tag, visitorHash, now).run();

    if (ins.meta && ins.meta.changes > 0) {
      const pmId = postMetricId(row.handle, tweetId);
      const targetUrl = row.tweet_url || `https://x.com/${row.handle}`;
      const bodyText = row.tweet_text || row.summary || "";
      await env.DB.batch([
        env.DB.prepare(`
          INSERT INTO post_metrics (id, handle, ship_id, tweet_id, tweet_url, tweet_text, wall_views, wall_clicks, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            wall_views = wall_views + 1,
            updated_at = excluded.updated_at
        `).bind(pmId, row.handle, row.id, tweetId, targetUrl, bodyText, now, now),
        env.DB.prepare(
          "UPDATE members SET total_views = total_views + 1 WHERE LOWER(handle) = LOWER(?)"
        ).bind(row.handle)
      ]);
    }
  } catch (_) {}
}

export async function renderSharePage({ request, env, handle: rawHandleInput, rawTag = "", waitUntil }) {
  const rawHandle = String(rawHandleInput || "").trim().replace(/^@/, "");
  if (!isValidHandle(rawHandle)) {
    return new Response("Not Found", { status: 404 });
  }

  const urlObj = new URL(request.url);
  const queryTag = urlObj.searchParams.get("tag") || urlObj.searchParams.get("from") || "";
  const resolvedTag = inferTrafficTag(request, rawTag || queryTag);

  const row = await env.DB.prepare(`
    SELECT
      s.id, s.handle, s.tweet_url, s.tweet_id, s.summary, s.tweet_text,
      s.click_count, s.wave_count,
      s.curr_likes, s.curr_replies, s.curr_views,
      s.init_likes, s.init_replies, s.init_views,
      m.display_name, m.bio, m.avatar_url
    FROM ships s
    JOIN members m ON LOWER(m.handle) = LOWER(s.handle)
    WHERE LOWER(s.handle) = LOWER(?) AND s.status = 'active'
    ORDER BY COALESCE(NULLIF(s.bumped_at, ''), s.created_at) DESC
    LIMIT 1
  `).bind(rawHandle).first();

  if (row) {
    const viewTask = recordPageView(request, env, row, resolvedTag);
    if (typeof waitUntil === "function") waitUntil(viewTask);
    else await viewTask;
  }

  const totalRow = await env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM ships WHERE status = 'active'"
  ).first();
  const totalCount = totalRow?.cnt || 0;

  const peerRows = await env.DB.prepare(`
    SELECT m.avatar_url
    FROM ships s
    JOIN members m ON LOWER(m.handle) = LOWER(s.handle)
    WHERE s.status = 'active' AND COALESCE(m.avatar_url, '') != ''
    ORDER BY COALESCE(NULLIF(s.bumped_at, ''), s.created_at) DESC
    LIMIT 5
  `).all();
  const peerAvatars = (peerRows.results || []).map((r) => r.avatar_url).filter(Boolean);

  const handle = row ? row.handle : rawHandle;
  const displayName = (row && row.display_name) || handle;
  const bio = (row && row.bio) || "";
  const isTweet = Boolean(row && row.tweet_id);
  const tweetId = (row && row.tweet_id) || "";
  const targetUrl = (row && row.tweet_url) || `https://x.com/${handle}`;
  const profileUrl = `https://x.com/${handle}`;
  const bodyText = (row && (row.tweet_text || row.summary)) || "";
  const shipId = row ? row.id : "";
  const avatarUrl = (row && row.avatar_url) || "";
  const initial = esc((displayName.replace(/^@/, "").replace(/[_~』｜|\s]/g, "").slice(0, 1) || "?").toUpperCase());

  const likes = row ? (row.curr_likes || row.init_likes || 0) : 0;
  const replies = row ? (row.curr_replies || row.init_replies || 0) : 0;
  const views = row ? (row.curr_views || row.init_views || 0) : 0;
  const ogDesc = bio || bodyText || `@${handle} on X`;

  const statItems = [];
  if (isTweet && likes > 0) statItems.push(`<span class="stat">${ICO_HEART}<span>${fmtNum(likes)}</span></span>`);
  if (isTweet && replies > 0) statItems.push(`<span class="stat">${ICO_REPLY}<span>${fmtNum(replies)}</span></span>`);
  if (isTweet && views > 0) statItems.push(`<span class="stat">${ICO_EYE}<span>${fmtNum(views)}</span></span>`);

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(displayName)} (@${esc(handle)}) · X</title>
  <meta name="description" content="${esc(ogDesc)}" />
  <meta property="og:title" content="${esc(displayName)} (@${esc(handle)})" />
  <meta property="og:description" content="${esc(ogDesc)}" />
  ${avatarUrl ? `<meta property="og:image" content="${esc(avatarUrl)}" />` : ""}
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23181715'/%3E%3Cpath d='M18.2 14.3L24.5 7h-1.5l-5.5 6.3L13.1 7H8l6.6 9.6L8 24.3h1.5l5.8-6.7 4.6 6.7H25l-6.8-10zm-2 2.4l-.7-1-5.3-7.6h2.3l4.3 6.1.7 1 5.6 8h-2.3l-4.6-6.5z' fill='%23ffffff'/%3E%3C/svg%3E" />
  <script>(function(){try{var m=localStorage.getItem('x_theme')||'system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';document.documentElement.dataset.themeMode=m;}catch(_){}})();</script>
  <style>
    :root {
      color-scheme:light;
      --canvas:#f4f3ef;
      --surface:rgba(255,255,255,0.88);
      --surface-soft:rgba(255,255,255,0.76);
      --ink:#141311;
      --ink-inv:#ffffff;
      --ink2:#57534e;
      --ink3:#9c958d;
      --line:rgba(20,19,17,0.08);
      --line-strong:rgba(20,19,17,0.16);
      --hover:rgba(20,19,17,0.06);
      --ok:#16a34a;
      --ok-soft:#f0fdf4;
      --shadow:0 2px 8px rgba(20,19,17,0.05), 0 18px 46px rgba(20,19,17,0.08);
      --font:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
      --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
    }
    :root[data-theme="dark"] {
      color-scheme:dark;
      --canvas:#0b0b0a;
      --surface:rgba(24,23,21,0.84);
      --surface-soft:rgba(24,23,21,0.78);
      --ink:#f5f4f0;
      --ink-inv:#0b0b0a;
      --ink2:#a8a29e;
      --ink3:#78716c;
      --line:rgba(245,244,240,0.09);
      --line-strong:rgba(245,244,240,0.18);
      --hover:rgba(245,244,240,0.08);
      --ok:#4ade80;
      --ok-soft:rgba(74,222,128,0.14);
      --shadow:0 4px 14px rgba(0,0,0,0.4), 0 22px 50px rgba(0,0,0,0.48);
    }
    * { box-sizing:border-box; }
    body {
      margin:0;
      min-height:100vh;
      background:var(--canvas);
      color:var(--ink);
      font-family:var(--font);
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      padding:24px 16px;
      -webkit-font-smoothing:antialiased;
    }
    .dot-field { position:fixed; inset:0; width:100%; height:100%; pointer-events:none; z-index:0; }
    .card, .wall-cta { position:relative; z-index:1; backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); }
    .card {
      width:100%;
      max-width:460px;
      background:var(--surface);
      border:1px solid var(--line);
      border-radius:22px;
      padding:24px;
      box-shadow:var(--shadow);
    }
    .head { display:flex; align-items:center; gap:14px; }
    .ava {
      width:52px; height:52px; border-radius:50%; overflow:hidden;
      background:var(--ink); color:var(--ink-inv);
      font-family:var(--mono); font-size:18px; font-weight:700;
      display:grid; place-items:center; flex-shrink:0; text-decoration:none;
      box-shadow:inset 0 0 0 1px var(--line);
    }
    .ava img { width:100%; height:100%; object-fit:cover; display:block; }
    .who { min-width:0; flex:1; }
    .name {
      margin:0; font-size:17px; font-weight:700; letter-spacing:-0.2px;
      color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    }
    .handle-link {
      display:inline-flex; align-items:center; gap:3px; margin-top:2px;
      font-family:var(--mono); font-size:12.5px; color:var(--ink3); text-decoration:none;
    }
    .handle-link:hover { color:var(--ink); }
    .bio { margin:14px 0 0; font-size:13.5px; color:var(--ink2); line-height:1.58; word-break:break-word; }
    .body-text {
      margin:16px 0 0; padding-top:16px; border-top:1px solid var(--line);
      font-size:15px; line-height:1.68; color:var(--ink); word-break:break-word;
    }
    .foot {
      margin-top:20px; padding-top:14px; border-top:1px solid var(--line);
      display:flex; align-items:center; justify-content:space-between; gap:12px;
    }
    .stats {
      display:flex; align-items:center; gap:12px;
      font-family:var(--mono); font-size:12px; color:var(--ink3); font-variant-numeric:tabular-nums;
    }
    .stat { display:inline-flex; align-items:center; gap:4px; }
    .cta-group { display:flex; align-items:center; gap:8px; margin-left:auto; }
    .btn-icon {
      width:38px; height:38px; border-radius:999px;
      border:1px solid var(--line-strong); background:var(--surface); color:var(--ink2);
      display:grid; place-items:center; cursor:pointer; transition:all .15s ease;
    }
    .btn-icon:hover { background:var(--hover); color:var(--ink); border-color:var(--line-strong); }
    .btn-icon.copied { color:var(--ok); border-color:rgba(22,163,74,0.35); background:var(--ok-soft); }
    .btn-go {
      height:38px; padding:0 18px; border-radius:999px;
      background:var(--ink); color:var(--ink-inv); font-size:13.5px; font-weight:600;
      text-decoration:none; display:inline-flex; align-items:center; gap:7px;
      box-shadow:0 3px 10px rgba(0,0,0,0.18); transition:transform .14s ease, opacity .14s ease;
    }
    .btn-go:hover { opacity:0.9; transform:translateY(-1px); }
    .wall-cta {
      width:100%; max-width:460px; margin-top:14px; padding:12px 14px 12px 16px;
      border-radius:16px; background:var(--surface-soft); border:1px solid var(--line);
      text-decoration:none; color:var(--ink);
      display:flex; align-items:center; justify-content:space-between; gap:12px;
      box-shadow:0 1px 3px rgba(0,0,0,0.04); transition:all .15s ease;
    }
    .wall-cta:hover { background:var(--surface); border-color:var(--line-strong); transform:translateY(-1px); box-shadow:var(--shadow); }
    .wall-cta-left { display:flex; align-items:center; gap:10px; min-width:0; }
    .peer-stack { display:inline-flex; align-items:center; flex-shrink:0; }
    .peer-ava {
      width:24px; height:24px; border-radius:50%; overflow:hidden;
      border:2px solid var(--surface); background:#2e2c29; margin-left:-7px;
      box-shadow:0 1px 2px rgba(0,0,0,0.12);
    }
    .peer-ava:first-child { margin-left:0; }
    .peer-ava img { width:100%; height:100%; object-fit:cover; display:block; }
    .wall-cta-copy { min-width:0; display:flex; flex-direction:column; gap:1px; }
    .wall-cta-title { font-size:13px; font-weight:600; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .wall-cta-sub { font-size:11.5px; color:var(--ink3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .wall-cta-btn {
      height:30px; padding:0 12px; border-radius:999px; background:var(--hover); color:var(--ink);
      font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:4px; flex-shrink:0;
      transition:background .15s ease, color .15s ease;
    }
    .wall-cta:hover .wall-cta-btn { background:var(--ink); color:var(--ink-inv); }
  </style>
</head>
<body>
  <canvas class="dot-field" id="dotField" aria-hidden="true"></canvas>
  <article class="card">
    <header class="head">
      <a class="ava" id="avaLink" href="${esc(profileUrl)}" rel="noopener noreferrer" data-initial="${initial}">
        ${avatarUrl ? `<img src="${esc(avatarUrl)}" alt="@${esc(handle)}" onerror="this.parentElement.textContent=this.parentElement.dataset.initial" />` : initial}
      </a>
      <div class="who">
        <h1 class="name">${esc(displayName)}</h1>
        <a class="handle-link" id="profileBtn" href="${esc(profileUrl)}" rel="noopener noreferrer">@${esc(handle)}</a>
      </div>
    </header>

    ${bio ? `<p class="bio">${esc(bio)}</p>` : ""}
    ${bodyText ? `<div class="body-text">${esc(bodyText)}</div>` : ""}

    <footer class="foot">
      <div class="stats">${statItems.join("")}</div>
      <div class="cta-group">
        <button type="button" class="btn-icon" id="copyBtn" aria-label="复制链接" title="复制链接">${ICO_COPY}</button>
        <a class="btn-go" id="goBtn" href="${esc(targetUrl)}" rel="noopener noreferrer">${ICO_X}${ICO_ARROW}</a>
      </div>
    </footer>
  </article>

  <a class="wall-cta" href="/">
    <div class="wall-cta-left">
      ${peerAvatars.length > 0 ? `<div class="peer-stack">${peerAvatars.map((u) => `<span class="peer-ava"><img src="${esc(u)}" alt="" /></span>`).join("")}</div>` : ""}
      <div class="wall-cta-copy">
        <span class="wall-cta-title">多冒泡，不沉底</span>
        <span class="wall-cta-sub">${totalCount} 位同行在墙上互推 · 免登录贴推文上顶</span>
      </div>
    </div>
    <span class="wall-cta-btn">去看看 ${ICO_ARROW}</span>
  </a>

  <script>
    (function(){
      var shipId = ${JSON.stringify(shipId)};
      var handle = ${JSON.stringify(handle)};
      var tweetId = ${JSON.stringify(tweetId)};
      var tag = ${JSON.stringify(resolvedTag)};
      var targetUrl = ${JSON.stringify(targetUrl)};
      var icoCopy = ${JSON.stringify(ICO_COPY)};
      var icoOk = '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M4.5 10.5 8.5 14.5 16 6.5"/></svg>';
      function ping(t){
        if(!shipId) return;
        var p = JSON.stringify({ shipId: shipId, handle: handle, tweetId: tweetId, target: t, tag: tag });
        if(navigator.sendBeacon) navigator.sendBeacon('/api/click', new Blob([p], {type:'text/plain'}));
      }
      document.getElementById('goBtn').addEventListener('click', function(){ ping('u-go'); });
      document.getElementById('avaLink').addEventListener('click', function(){ ping('u-profile'); });
      document.getElementById('profileBtn').addEventListener('click', function(){ ping('u-profile'); });
      var copyBtn = document.getElementById('copyBtn');
      copyBtn.addEventListener('click', function(){
        ping('u-copy');
        var done = function(){
          copyBtn.innerHTML = icoOk;
          copyBtn.classList.add('copied');
          setTimeout(function(){ copyBtn.innerHTML = icoCopy; copyBtn.classList.remove('copied'); }, 1500);
        };
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(targetUrl).then(done).catch(fallback);
        } else { fallback(); }
        function fallback(){
          try{
            var ta = document.createElement('textarea');
            ta.value = targetUrl; ta.style.position='fixed'; ta.style.opacity='0';
            document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done();
          }catch(_){}
        }
      });
      var cv = document.getElementById('dotField');
      if(cv && cv.getContext){
        var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
        var cx = cv.getContext('2d'), GAP = 26, W = 0, H = 0, dots = [];
        var m = {x:-9999,y:-9999,px:-9999,py:-9999,vx:0,vy:0};
        var setup = function(){
          var dpr = Math.min(window.devicePixelRatio||1, 2);
          W = window.innerWidth; H = window.innerHeight;
          cv.width = W*dpr; cv.height = H*dpr; cx.setTransform(dpr,0,0,dpr,0,0);
          dots = [];
          for(var y=GAP/2;y<H+GAP;y+=GAP) for(var x=GAP/2;x<W+GAP;x+=GAP) dots.push({hx:x,hy:y,x:x,y:y,vx:0,vy:0});
        };
        setup(); window.addEventListener('resize', setup);
        window.addEventListener('pointermove', function(e){ m.x=e.clientX; m.y=e.clientY; }, {passive:true});
        document.addEventListener('mouseleave', function(){ m.x=m.y=-9999; });
        var frame = function(){
          var dk = document.documentElement.dataset.theme === 'dark';
          var rgb = dk ? '245,244,240' : '24,23,21';
          var baseA = dk ? 0.13 : 0.11, maxA = dk ? 0.85 : 0.55;
          if(m.px>-9000){m.vx=m.x-m.px;m.vy=m.y-m.py;}else{m.vx=0;m.vy=0;}
          m.px=m.x;m.py=m.y; cx.clearRect(0,0,W,H);
          for(var i=0;i<dots.length;i++){
            var d=dots[i], dx=d.x-m.x, dy=d.y-m.y, dist=Math.hypot(dx,dy);
            if(dist<165 && dist>0.01){var f=1-dist/165, f2=f*f; d.vx+=dx/dist*f2*2.4+m.vx*f2*0.2; d.vy+=dy/dist*f2*2.4+m.vy*f2*0.2;}
            d.vx+=(d.hx-d.x)*0.045; d.vy+=(d.hy-d.y)*0.045; d.vx*=0.84; d.vy*=0.84; d.x+=d.vx; d.y+=d.vy;
            var off=Math.min(Math.hypot(d.x-d.hx,d.y-d.hy),28);
            cx.fillStyle='rgba('+rgb+','+Math.min(baseA+off*0.025,maxA).toFixed(3)+')';
            cx.beginPath(); cx.arc(d.x,d.y,1.05+off*0.08,0,6.283); cx.fill();
          }
          if(!rm) requestAnimationFrame(frame);
        };
        frame();
      }
    })();
  </script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
