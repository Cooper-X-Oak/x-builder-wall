import { inferTrafficTag, isBotUserAgent, isValidHandle, makeVisitorHash, postMetricId } from "./utils.js";

function sanitizeTargetUrl(candidate, fallbackHandle) {
  const fallback = `https://x.com/${encodeURIComponent(fallbackHandle)}`;
  if (!candidate) return fallback;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    if (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      (host === "x.com" || host === "www.x.com" || host === "twitter.com" || host === "www.twitter.com")
    ) {
      return parsed.toString();
    }
  } catch (_) {}
  return fallback;
}

async function recordDirectClick(request, env, row, tag, targetUrl, forceProfile) {
  try {
    if (request.method !== "GET" || !row) return;
    const ua = request.headers.get("User-Agent") || "";
    if (isBotUserAgent(ua)) return;

    const visitorHash = await makeVisitorHash(request);
    const now = new Date().toISOString();
    const tweetId = forceProfile ? "" : (row.tweet_id || "");
    const clickTarget = forceProfile ? "go-profile" : "go-direct";

    const ins = await env.DB.prepare(
      "INSERT OR IGNORE INTO traffic_events (handle, ship_id, tweet_id, event, tag, visitor_hash, created_at) VALUES (?, ?, ?, 'click', ?, ?, ?)"
    ).bind(row.handle, row.id, tweetId, tag, visitorHash, now).run();

    if (ins.meta && ins.meta.changes > 0) {
      const pmId = postMetricId(row.handle, tweetId);
      const bodyText = forceProfile ? "" : (row.tweet_text || row.summary || "");
      await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO click_logs (ship_id, visitor_hash, target, created_at) VALUES (?, ?, ?, ?)"
        ).bind(row.id, visitorHash, clickTarget, now),
        env.DB.prepare(
          "UPDATE ships SET click_count = click_count + 1 WHERE id = ? AND status = 'active'"
        ).bind(row.id),
        env.DB.prepare(`
          INSERT INTO post_metrics (id, handle, ship_id, tweet_id, tweet_url, tweet_text, wall_views, wall_clicks, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            wall_clicks = wall_clicks + 1,
            updated_at = excluded.updated_at
        `).bind(pmId, row.handle, row.id, tweetId, targetUrl, bodyText, now, now),
        env.DB.prepare(
          "UPDATE members SET total_clicks = total_clicks + 1 WHERE LOWER(handle) = LOWER(?)"
        ).bind(row.handle)
      ]);
    }
  } catch (_) {}
}

export async function handleDirectRedirect({ request, env, handle: rawHandleInput, rawTag = "", waitUntil }) {
  const rawHandle = String(rawHandleInput || "").trim().replace(/^@/, "");
  if (!isValidHandle(rawHandle)) {
    return new Response("Not Found", { status: 404 });
  }

  const urlObj = new URL(request.url);
  const queryTag = urlObj.searchParams.get("tag") || urlObj.searchParams.get("from") || "";
  const forceProfile = (urlObj.searchParams.get("to") || "").toLowerCase() === "profile";
  const resolvedTag = inferTrafficTag(request, rawTag || queryTag);

  let row = null;
  try {
    row = await env.DB.prepare(`
      SELECT id, handle, tweet_url, tweet_id, summary, tweet_text
      FROM ships
      WHERE LOWER(handle) = LOWER(?) AND status = 'active'
      ORDER BY COALESCE(NULLIF(bumped_at, ''), created_at) DESC
      LIMIT 1
    `).bind(rawHandle).first();
  } catch (_) {
    return new Response("Service Unavailable", { status: 503 });
  }

  // Only allow redirects for active members already on the wall (prevents moderation bypass & open-redirector abuse)
  if (!row) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" }
    });
  }

  const handle = row.handle;
  const rawTarget = forceProfile
    ? `https://x.com/${encodeURIComponent(handle)}`
    : (row.tweet_url || `https://x.com/${encodeURIComponent(handle)}`);
  const targetUrl = sanitizeTargetUrl(rawTarget, handle);

  if (request.method === "GET") {
    const clickTask = recordDirectClick(request, env, row, resolvedTag, targetUrl, forceProfile);
    if (typeof waitUntil === "function") waitUntil(clickTask);
    else await clickTask;
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: targetUrl,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer"
    }
  });
}
