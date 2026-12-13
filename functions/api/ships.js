import {
  fetchFxTwitter,
  fetchOembedMeta,
  fetchXProfileMeta,
  getIsoWeek,
  isBotUserAgent,
  isSameOriginRequest,
  jsonResponse,
  makeRateLimitKey,
  parseXSubmission,
  postMetricId
} from "../_lib/utils.js";

const RATE_WINDOW_SEC = 10 * 60;
const RATE_MAX_PER_WINDOW = 3;

async function checkAndPrepareRateLimit(env, rlKey) {
  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS submit_rate_limits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        visitor_hash TEXT NOT NULL,
        handle TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      )
    `).run();
    const nowSec = Math.floor(Date.now() / 1000);
    const cutoff = nowSec - RATE_WINDOW_SEC;
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM submit_rate_limits WHERE visitor_hash = ? AND created_at >= ?"
    ).bind(rlKey, cutoff).first();
    return { limited: (row?.cnt || 0) >= RATE_MAX_PER_WINDOW, nowSec };
  } catch (_) {
    return { limited: false, nowSec: Math.floor(Date.now() / 1000) };
  }
}

export async function onRequestGet({ env }) {
  // Visual Loop 1 & 2: tweets rank above bare profiles; helpful_count gives up to +2.5h gentle boost
  const sql = `
    SELECT
      s.id, s.handle, s.tweet_url, s.tweet_id, s.summary, s.tweet_text,
      s.click_count, s.wave_count, s.latest_wavers,
      s.init_likes, s.init_replies, s.init_views,
      s.curr_likes, s.curr_replies, s.curr_views,
      COALESCE(NULLIF(s.bumped_at, ''), s.created_at) AS bumped_at,
      m.display_name, m.bio, m.avatar_url, m.followers, m.helpful_count,
      COALESCE(m.total_views, 0) AS total_views,
      COALESCE(m.total_clicks, 0) AS total_clicks,
      COALESCE(pm.wall_views, 0) AS post_views,
      COALESCE(pm.wall_clicks, 0) AS post_clicks
    FROM ships s
    JOIN members m ON LOWER(m.handle) = LOWER(s.handle)
    LEFT JOIN post_metrics pm
      ON pm.id = LOWER(s.handle) || ':' || CASE WHEN COALESCE(s.tweet_id, '') != '' THEN s.tweet_id ELSE 'profile' END
    WHERE s.status = 'active'
    ORDER BY
      CASE WHEN COALESCE(s.tweet_id, '') != '' THEN 1 ELSE 0 END DESC,
      (CAST(strftime('%s', COALESCE(NULLIF(s.bumped_at, ''), s.created_at)) AS INTEGER) + MIN(COALESCE(m.helpful_count, 0), 5) * 1800) DESC
    LIMIT 200
  `;
  const res = await env.DB.prepare(sql).all();
  const rows = res.results || [];

  const items = rows.map((s) => {
    let latestWavers = [];
    try {
      latestWavers = JSON.parse(s.latest_wavers || "[]");
      if (!Array.isArray(latestWavers)) latestWavers = [];
    } catch (_) {
      latestWavers = [];
    }
    const likes = s.curr_likes || s.init_likes || 0;
    const replies = s.curr_replies || s.init_replies || 0;
    const views = s.curr_views || s.init_views || 0;

    return {
      id: s.id,
      handle: s.handle,
      displayName: s.display_name || s.handle,
      bio: s.bio || "",
      avatarUrl: s.avatar_url || "",
      followers: s.followers || 0,
      helpfulCount: s.helpful_count || 0,
      xUrl: s.tweet_url || `https://x.com/${s.handle}`,
      isTweet: Boolean(s.tweet_id),
      tweetId: s.tweet_id || "",
      summary: s.summary || "",
      tweetText: s.tweet_text || "",
      likes,
      replies,
      views,
      deltaLikes: Math.max(0, likes - (s.init_likes || 0)),
      deltaReplies: Math.max(0, replies - (s.init_replies || 0)),
      deltaViews: Math.max(0, views - (s.init_views || 0)),
      clickCount: s.click_count || 0,
      totalViews: s.total_views || 0,
      totalClicks: s.total_clicks || 0,
      postViews: s.post_views || 0,
      postClicks: s.post_clicks || 0,
      waveCount: s.wave_count || 0,
      latestWavers,
      bumpedAt: s.bumped_at
    };
  });

  return jsonResponse({ mode: "live-d1", items });
}

export async function onRequestPost({ request, env }) {
  const ua = request.headers.get("User-Agent") || "";
  if (isBotUserAgent(ua)) {
    return jsonResponse({ error: "请使用浏览器提交" }, 403);
  }
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: "跨站请求被拒绝" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "参数错误" }, 400);
  }

  // Honeypot field: silently swallow automated form-filling bots
  if (String(body.website || body.hp || "").trim()) {
    return jsonResponse({ ok: true, id: "noop", handle: "ok" }, 200);
  }

  const parsed = parseXSubmission(body.xUrl, body.summary);
  if (!parsed.ok) {
    return jsonResponse({ error: parsed.error }, 400);
  }

  const rlKey = await makeRateLimitKey(request);
  const { limited, nowSec } = await checkAndPrepareRateLimit(env, rlKey);
  if (limited) {
    return jsonResponse({ error: "提交太频繁，请 10 分钟后再试" }, 429);
  }

  let handle = parsed.handle;
  const tweetId = parsed.tweetId;
  const summary = parsed.summary;

  // Pull real author handle, bio, avatar, tweet text & initial metrics snapshot.
  // For tweet URLs, fxtwitter also authenticates the real author handle so nobody can spoof another handle's card.
  let fx = { ok: false };
  if (tweetId) {
    fx = await fetchFxTwitter(handle || "i", tweetId);
    if (fx.ok && fx.authorHandle) {
      handle = fx.authorHandle;
    } else if (!handle) {
      return jsonResponse({ error: "未能识别该推文作者，请粘贴带用户名的完整 X 链接" }, 400);
    } else if (!fx.ok) {
      const oembed = await fetchOembedMeta(`https://x.com/${handle}/status/${tweetId}`);
      if (!oembed.ok) {
        return jsonResponse({ error: oembed.reason || "该推文不存在或已设私密，请检查链接" }, 400);
      }
    }
  }

  if (!handle) {
    return jsonResponse({ error: "请输入有效的 X 推文链接或 @handle" }, 400);
  }

  const xUrl = tweetId ? `https://x.com/${handle}/status/${tweetId}` : `https://x.com/${handle}`;

  const existing = await env.DB.prepare(
    "SELECT id, handle, tweet_id, COALESCE(NULLIF(bumped_at, ''), created_at) AS bumped_at FROM ships WHERE LOWER(handle) = LOWER(?) AND status = 'active' ORDER BY COALESCE(NULLIF(bumped_at, ''), created_at) DESC LIMIT 1"
  ).bind(handle).first();

  // Guard against accidental or malicious downgrade: never wipe an existing tweet card with a bare profile/@handle submission
  if (existing && existing.tweet_id && !tweetId) {
    return jsonResponse({
      ok: true,
      id: existing.id,
      handle: existing.handle || handle,
      preserved: true,
      bumped: false,
      message: "该账号已在墙上，贴新推文链接可顶到最前"
    }, 200);
  }

  if (!fx.ok) {
    const prof = await fetchXProfileMeta(handle);
    if (prof.ok) {
      fx = {
        ok: true,
        authorName: prof.authorName,
        bio: prof.bio,
        avatarUrl: prof.avatarUrl,
        followers: 0,
        tweetText: "",
        likes: 0,
        replies: 0,
        views: 0
      };
    }
  }

  const now = new Date().toISOString();
  const week = getIsoWeek();
  const displayName = fx.ok && fx.authorName ? fx.authorName : handle;
  const bio = fx.ok ? fx.bio : "";
  const avatarUrl = fx.ok ? fx.avatarUrl : "";
  const followers = fx.ok ? fx.followers : 0;
  const tweetText = fx.ok ? fx.tweetText : "";
  const likes = fx.ok ? fx.likes : 0;
  const replies = fx.ok ? fx.replies : 0;
  const views = fx.ok ? fx.views : 0;

  const shipId = existing ? existing.id : `ship-${handle.toLowerCase()}-intro`;
  const isNewTweet = !existing || (Boolean(tweetId) && tweetId !== (existing.tweet_id || ""));
  const nextBumpedAt = isNewTweet ? now : existing.bumped_at;

  const stmts = [
    env.DB.prepare(`
      INSERT INTO members (handle, display_name, stage, tag, blue_v, x_url, short_url, ship_count, helpful_count, bio, avatar_url, followers, created_at)
      VALUES (?, ?, '', '', 0, ?, '', 1, 0, ?, ?, ?, ?)
      ON CONFLICT(handle) DO UPDATE SET
        display_name = CASE WHEN excluded.display_name != excluded.handle THEN excluded.display_name ELSE members.display_name END,
        x_url = excluded.x_url,
        bio = CASE WHEN excluded.bio != '' THEN excluded.bio ELSE members.bio END,
        avatar_url = CASE WHEN excluded.avatar_url != '' THEN excluded.avatar_url ELSE members.avatar_url END,
        followers = CASE WHEN excluded.followers > 0 THEN excluded.followers ELSE members.followers END
    `).bind(handle, displayName, `https://x.com/${handle}`, bio, avatarUrl, followers, now)
  ];

  if (existing) {
    stmts.push(
      env.DB.prepare(`
        UPDATE ships
        SET week = ?, tweet_url = ?, tweet_id = ?, summary = ?, tweet_text = ?,
            init_likes = CASE WHEN ? THEN ? ELSE init_likes END,
            init_replies = CASE WHEN ? THEN ? ELSE init_replies END,
            init_views = CASE WHEN ? THEN ? ELSE init_views END,
            curr_likes = ?, curr_replies = ?, curr_views = ?,
            last_refreshed_at = ?, bumped_at = ?
        WHERE id = ?
      `).bind(week, xUrl, tweetId, summary, tweetText, isNewTweet ? 1 : 0, likes, isNewTweet ? 1 : 0, replies, isNewTweet ? 1 : 0, views, likes, replies, views, now, nextBumpedAt, shipId)
    );
  } else {
    stmts.push(
      env.DB.prepare(`
        INSERT INTO ships (id, handle, week, tweet_url, tweet_id, product_url, summary, tweet_text, ask_type, ask, reply_count, click_count, wave_count, latest_wavers, init_likes, init_replies, init_views, curr_likes, curr_replies, curr_views, last_refreshed_at, pinned, status, created_at, bumped_at)
        VALUES (?, ?, ?, ?, ?, '', ?, ?, '', '', 0, 0, 0, '[]', ?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?)
      `).bind(shipId, handle, week, xUrl, tweetId, summary, tweetText, likes, replies, views, likes, replies, views, now, now, now)
    );
  }

  const pmId = postMetricId(handle, tweetId);
  stmts.push(
    env.DB.prepare(`
      INSERT INTO post_metrics (id, handle, ship_id, tweet_id, tweet_url, tweet_text, wall_views, wall_clicks, init_views, curr_views, init_likes, curr_likes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        tweet_url = excluded.tweet_url,
        tweet_text = CASE WHEN excluded.tweet_text != '' THEN excluded.tweet_text ELSE post_metrics.tweet_text END,
        curr_views = CASE WHEN excluded.curr_views > post_metrics.curr_views THEN excluded.curr_views ELSE post_metrics.curr_views END,
        curr_likes = CASE WHEN excluded.curr_likes > post_metrics.curr_likes THEN excluded.curr_likes ELSE post_metrics.curr_likes END,
        updated_at = excluded.updated_at
    `).bind(pmId, handle, shipId, tweetId, xUrl, tweetText || summary, views, views, likes, likes, now, now)
  );

  await env.DB.batch(stmts);
  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO submit_rate_limits (visitor_hash, handle, created_at) VALUES (?, ?, ?)"
      ).bind(rlKey, handle, nowSec),
      env.DB.prepare(
        "DELETE FROM submit_rate_limits WHERE created_at < ?"
      ).bind(nowSec - 3600)
    ]);
  } catch (_) {}

  return jsonResponse({ ok: true, id: shipId, handle, enriched: fx.ok, bumped: isNewTweet }, existing ? 200 : 201);
}
