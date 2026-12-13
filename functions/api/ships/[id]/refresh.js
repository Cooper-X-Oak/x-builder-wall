import { fetchFxTwitter, jsonResponse, postMetricId } from "../../../_lib/utils.js";

const REFRESH_COOLDOWN_MS = 5 * 60 * 1000; // 5 min cooldown per tweet

export async function onRequestPost({ env, params }) {
  const shipId = String(params.id || "").trim();
  if (!shipId) return jsonResponse({ error: "missing id" }, 400);

  const ship = await env.DB.prepare(
    "SELECT id, handle, tweet_id, init_likes, init_replies, init_views, curr_likes, curr_replies, curr_views, last_refreshed_at FROM ships WHERE id = ? AND status = 'active'"
  ).bind(shipId).first();

  if (!ship || !ship.tweet_id) {
    return jsonResponse({ error: "no tweet to refresh" }, 400);
  }

  const lastMs = Date.parse(ship.last_refreshed_at || "") || 0;
  if (Date.now() - lastMs < REFRESH_COOLDOWN_MS && (ship.curr_views > 0 || ship.curr_likes > 0)) {
    return jsonResponse({
      ok: true,
      cached: true,
      likes: ship.curr_likes,
      replies: ship.curr_replies,
      views: ship.curr_views
    });
  }

  const fx = await fetchFxTwitter(ship.handle, ship.tweet_id);
  if (!fx.ok) {
    return jsonResponse({ ok: false, error: "fxtwitter unavailable" }, 502);
  }

  const now = new Date().toISOString();
  const isFirstSnapshot = (ship.init_likes === 0 && ship.init_replies === 0 && ship.init_views === 0);
  const initLikes = isFirstSnapshot ? fx.likes : ship.init_likes;
  const initReplies = isFirstSnapshot ? fx.replies : ship.init_replies;
  const initViews = isFirstSnapshot ? fx.views : ship.init_views;

  await env.DB.batch([
    env.DB.prepare(`
      UPDATE members
      SET display_name = CASE WHEN ? != '' THEN ? ELSE display_name END,
          bio = CASE WHEN ? != '' THEN ? ELSE bio END,
          avatar_url = CASE WHEN ? != '' THEN ? ELSE avatar_url END,
          followers = CASE WHEN ? > 0 THEN ? ELSE followers END
      WHERE LOWER(handle) = LOWER(?)
    `).bind(fx.authorName, fx.authorName, fx.bio, fx.bio, fx.avatarUrl, fx.avatarUrl, fx.followers, fx.followers, ship.handle),
    env.DB.prepare(`
      UPDATE ships
      SET tweet_text = CASE WHEN ? != '' THEN ? ELSE tweet_text END,
          init_likes = ?, init_replies = ?, init_views = ?,
          curr_likes = ?, curr_replies = ?, curr_views = ?,
          last_refreshed_at = ?
      WHERE id = ?
    `).bind(fx.tweetText, fx.tweetText, initLikes, initReplies, initViews, fx.likes, fx.replies, fx.views, now, ship.id),
    env.DB.prepare(`
      UPDATE post_metrics
      SET tweet_text = CASE WHEN ? != '' THEN ? ELSE tweet_text END,
          curr_likes = ?, curr_views = ?, updated_at = ?
      WHERE id = ?
    `).bind(fx.tweetText, fx.tweetText, fx.likes, fx.views, now, postMetricId(ship.handle, ship.tweet_id))
  ]);

  return jsonResponse({
    ok: true,
    likes: fx.likes,
    replies: fx.replies,
    views: fx.views,
    deltaLikes: Math.max(0, fx.likes - initLikes),
    deltaReplies: Math.max(0, fx.replies - initReplies),
    deltaViews: Math.max(0, fx.views - initViews)
  });
}
