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

export async function onRequestGet({ env, params }) {
  const rawHandle = String(params.handle || "").trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9_]{1,15}$/.test(rawHandle)) {
    return new Response("Not Found", { status: 404 });
  }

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

  const totalRow = await env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM ships WHERE status = 'active'"
  ).first();
  const totalCount = totalRow?.cnt || 0;

  const handle = row ? row.handle : rawHandle;
  const displayName = (row && row.display_name) || handle;
  const bio = (row && row.bio) || "";
  const isTweet = Boolean(row && row.tweet_id);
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

  const statsHtml = isTweet && (likes > 0 || replies > 0 || views > 0)
    ? `<div class="stats">
        ${likes > 0 ? `<span>♡ ${fmtNum(likes)}</span>` : ""}
        ${replies > 0 ? `<span>💬 ${fmtNum(replies)}</span>` : ""}
        ${views > 0 ? `<span>👁 ${fmtNum(views)}</span>` : ""}
      </div>`
    : "";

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
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230f1419'/%3E%3Cpath d='M18.2 14.3L24.5 7h-1.5l-5.5 6.3L13.1 7H8l6.6 9.6L8 24.3h1.5l5.8-6.7 4.6 6.7H25l-6.8-10zm-2 2.4l-.7-1-5.3-7.6h2.3l4.3 6.1.7 1 5.6 8h-2.3l-4.6-6.5z' fill='%23ffffff'/%3E%3C/svg%3E" />
  <style>
    :root { --ink:#181715; --ink2:#57534e; --ink3:#9c958d; --line:rgba(24,23,21,0.08); --bg:#f4f3ef; --tint:#f9f8f5; --font:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif; --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; }
    * { box-sizing:border-box; }
    body { margin:0; min-height:100vh; background:var(--bg); color:var(--ink); font-family:var(--font); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:28px 16px; -webkit-font-smoothing:antialiased; }
    .card { width:100%; max-width:440px; background:#fff; border:1px solid var(--line); border-radius:24px; padding:32px 26px 26px; box-shadow:0 2px 6px rgba(24,23,21,0.04), 0 18px 44px rgba(24,23,21,0.07); text-align:center; }
    .ava { width:76px; height:76px; border-radius:50%; margin:0 auto 16px; overflow:hidden; background:var(--ink); color:#fff; font-family:var(--mono); font-size:24px; font-weight:700; display:grid; place-items:center; box-shadow:0 4px 14px rgba(24,23,21,0.12), inset 0 0 0 1px var(--line); }
    .ava img { width:100%; height:100%; object-fit:cover; display:block; }
    .name { font-size:20px; font-weight:700; margin:0; letter-spacing:-0.3px; }
    .handle { font-family:var(--mono); font-size:13px; color:var(--ink3); margin:4px 0 0; }
    .bio { font-size:13.5px; color:var(--ink2); line-height:1.6; margin:12px 0 0; word-break:break-word; }
    .tweet { margin:18px 0 0; padding:14px 16px; background:var(--tint); border:1px solid rgba(24,23,21,0.06); border-radius:14px; text-align:left; font-size:14px; line-height:1.65; color:var(--ink); word-break:break-word; }
    .stats { margin-top:12px; display:flex; justify-content:center; gap:16px; font-family:var(--mono); font-size:12px; color:var(--ink3); }
    .actions { margin-top:22px; display:flex; flex-direction:column; gap:10px; }
    .btn-main { height:44px; border-radius:999px; background:var(--ink); color:#fff; font-size:14px; font-weight:600; text-decoration:none; display:flex; align-items:center; justify-content:center; gap:8px; cursor:pointer; border:none; box-shadow:0 4px 14px rgba(24,23,21,0.18); transition:transform .14s, opacity .14s; }
    .btn-main:hover { opacity:0.9; transform:translateY(-1px); }
    .btn-sub { height:40px; border-radius:999px; background:#fff; color:var(--ink); border:1px solid rgba(24,23,21,0.14); font-size:13px; font-weight:500; text-decoration:none; display:flex; align-items:center; justify-content:center; gap:6px; cursor:pointer; transition:background .14s; }
    .btn-sub:hover { background:var(--tint); }
    .wall-foot { margin-top:20px; display:inline-flex; align-items:center; gap:6px; font-family:var(--mono); font-size:12px; color:var(--ink2); text-decoration:none; padding:7px 14px; border-radius:999px; background:rgba(255,255,255,0.7); border:1px solid var(--line); }
    .wall-foot:hover { background:#fff; color:var(--ink); }
    .dot { width:6px; height:6px; border-radius:50%; background:#22c55e; }
    .toast { position:fixed; bottom:24px; left:50%; transform:translateX(-50%); background:var(--ink); color:#fff; padding:8px 16px; border-radius:999px; font-size:13px; opacity:0; transition:opacity .2s; pointer-events:none; }
    .toast.show { opacity:1; }
  </style>
</head>
<body>
  <div class="card">
    <div class="ava" data-initial="${initial}">
      ${avatarUrl ? `<img src="${esc(avatarUrl)}" alt="@${esc(handle)}" onerror="this.parentElement.textContent=this.parentElement.dataset.initial" />` : initial}
    </div>
    <h1 class="name">${esc(displayName)}</h1>
    <div class="handle">@${esc(handle)}</div>
    ${bio ? `<p class="bio">${esc(bio)}</p>` : ""}
    ${bodyText ? `<div class="tweet">${esc(bodyText)}</div>` : ""}
    ${statsHtml}

    <div class="actions">
      <a class="btn-main" id="goBtn" href="${esc(targetUrl)}" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
        <span>${isTweet ? "↗" : "↗"}</span>
      </a>
      ${isTweet ? `<a class="btn-sub" id="profileBtn" href="${esc(profileUrl)}" rel="noopener noreferrer">@${esc(handle)} ↗</a>` : ""}
      <button type="button" class="btn-sub" id="copyBtn">复制链接去 X App</button>
    </div>
  </div>

  <a class="wall-foot" href="/">
    <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
    <span class="dot"></span>
    <span>${totalCount} →</span>
  </a>

  <div class="toast" id="toast">已复制</div>

  <script>
    (function(){
      var shipId = ${JSON.stringify(shipId)};
      var targetUrl = ${JSON.stringify(targetUrl)};
      function ping(t){
        if(!shipId) return;
        var p = JSON.stringify({ shipId: shipId, target: t });
        if(navigator.sendBeacon) navigator.sendBeacon('/api/click', new Blob([p], {type:'text/plain'}));
      }
      document.getElementById('goBtn').addEventListener('click', function(){ ping('u-go'); });
      var pb = document.getElementById('profileBtn');
      if(pb) pb.addEventListener('click', function(){ ping('u-profile'); });
      document.getElementById('copyBtn').addEventListener('click', function(){
        ping('u-copy');
        var done = function(){
          var t = document.getElementById('toast');
          t.classList.add('show');
          setTimeout(function(){ t.classList.remove('show'); }, 1800);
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
    })();
  </script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60"
    }
  });
}
