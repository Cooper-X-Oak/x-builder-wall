import { HANDLE_RE, jsonResponse } from "../_lib/utils.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const raw = String(url.searchParams.get("handle") || "").trim().replace(/^@/, "");
  if (!HANDLE_RE.test(raw)) {
    return jsonResponse({ error: "invalid handle" }, 400);
  }

  const member = await env.DB.prepare(
    "SELECT handle, display_name, avatar_url, COALESCE(total_views, 0) AS total_views, COALESCE(total_clicks, 0) AS total_clicks FROM members WHERE LOWER(handle) = LOWER(?)"
  ).bind(raw).first();

  if (!member) {
    return jsonResponse({ error: "not found" }, 404);
  }

  const postsRes = await env.DB.prepare(`
    SELECT id, tweet_id, tweet_url, tweet_text, wall_views, wall_clicks, created_at, updated_at
    FROM post_metrics
    WHERE LOWER(handle) = LOWER(?)
    ORDER BY updated_at DESC
    LIMIT 30
  `).bind(member.handle).all();

  const tagsRes = await env.DB.prepare(`
    SELECT
      tag,
      SUM(CASE WHEN event = 'view' THEN 1 ELSE 0 END) AS views,
      SUM(CASE WHEN event = 'click' THEN 1 ELSE 0 END) AS clicks,
      MAX(created_at) AS last_at
    FROM traffic_events
    WHERE LOWER(handle) = LOWER(?)
    GROUP BY tag
    ORDER BY (views + clicks) DESC, last_at DESC
    LIMIT 12
  `).bind(member.handle).all();

  const posts = (postsRes.results || []).map((p) => ({
    id: p.id,
    tweetId: p.tweet_id || "",
    tweetUrl: p.tweet_url,
    tweetText: p.tweet_text || "",
    views: p.wall_views || 0,
    clicks: p.wall_clicks || 0,
    updatedAt: p.updated_at
  }));

  const byTag = (tagsRes.results || []).map((t) => ({
    tag: t.tag,
    views: t.views || 0,
    clicks: t.clicks || 0
  }));

  return jsonResponse({
    ok: true,
    handle: member.handle,
    displayName: member.display_name || member.handle,
    avatarUrl: member.avatar_url || "",
    summary: {
      totalViews: member.total_views || 0,
      totalClicks: member.total_clicks || 0,
      postCount: posts.length
    },
    byTag,
    posts
  });
}
