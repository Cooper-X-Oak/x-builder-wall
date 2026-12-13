import { inferTrafficTag, isBotUserAgent, jsonResponse, makeVisitorHash, postMetricId } from "../_lib/utils.js";

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    const raw = await request.text();
    body = raw ? JSON.parse(raw) : {};
  } catch (_) {
    return jsonResponse({ ok: false }, 400);
  }

  const shipId = String(body.shipId || "").trim();
  const target = String(body.target || "go").trim().slice(0, 20);
  if (!shipId) {
    return jsonResponse({ ok: false }, 400);
  }

  const ua = request.headers.get("User-Agent") || "";
  if (isBotUserAgent(ua)) {
    return jsonResponse({ ok: true, counted: false });
  }

  try {
    const ship = await env.DB.prepare(
      "SELECT id, handle, tweet_id, tweet_url, tweet_text, summary FROM ships WHERE id = ? AND status = 'active'"
    ).bind(shipId).first();
    if (!ship) {
      return jsonResponse({ ok: false }, 404);
    }

    const handle = ship.handle;
    const tweetId = String(body.tweetId ?? ship.tweet_id ?? "").trim();
    const rawTag = body.tag || (target === "go" ? "wall" : "");
    const tag = inferTrafficTag(request, rawTag);
    const visitorHash = await makeVisitorHash(request);
    const now = new Date().toISOString();

    const ins = await env.DB.prepare(
      "INSERT OR IGNORE INTO traffic_events (handle, ship_id, tweet_id, event, tag, visitor_hash, created_at) VALUES (?, ?, ?, 'click', ?, ?, ?)"
    ).bind(handle, shipId, tweetId, tag, visitorHash, now).run();

    const counted = Boolean(ins.meta && ins.meta.changes > 0);
    if (counted) {
      const pmId = postMetricId(handle, tweetId);
      const targetUrl = ship.tweet_url || `https://x.com/${handle}`;
      const bodyText = ship.tweet_text || ship.summary || "";
      await env.DB.batch([
        env.DB.prepare(
          "INSERT OR IGNORE INTO click_logs (ship_id, visitor_hash, target, created_at) VALUES (?, ?, ?, ?)"
        ).bind(shipId, visitorHash, target, now),
        env.DB.prepare(
          "UPDATE ships SET click_count = click_count + 1 WHERE id = ? AND status = 'active'"
        ).bind(shipId),
        env.DB.prepare(`
          INSERT INTO post_metrics (id, handle, ship_id, tweet_id, tweet_url, tweet_text, wall_views, wall_clicks, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            wall_clicks = wall_clicks + 1,
            updated_at = excluded.updated_at
        `).bind(pmId, handle, shipId, tweetId, targetUrl, bodyText, now, now),
        env.DB.prepare(
          "UPDATE members SET total_clicks = total_clicks + 1 WHERE LOWER(handle) = LOWER(?)"
        ).bind(handle)
      ]);
    }
    return jsonResponse({ ok: true, counted, tag });
  } catch (_) {
    return jsonResponse({ ok: false }, 500);
  }
}
