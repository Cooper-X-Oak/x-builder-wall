import { HANDLE_RE, jsonResponse } from "../_lib/utils.js";

const TOP_TAG_LIMIT = 12;
const POST_LIST_LIMIT = 50;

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

  const [postsRes, postCountRes, tagsRes] = await Promise.all([
    env.DB.prepare(`
      SELECT id, tweet_id, tweet_url, tweet_text, wall_views, wall_clicks, created_at, updated_at
      FROM post_metrics
      WHERE LOWER(handle) = LOWER(?)
      ORDER BY updated_at DESC
      LIMIT ?
    `).bind(member.handle, POST_LIST_LIMIT).all(),
    env.DB.prepare(`
      SELECT COUNT(*) AS total_posts
      FROM post_metrics
      WHERE LOWER(handle) = LOWER(?)
    `).bind(member.handle).first(),
    env.DB.prepare(`
      SELECT
        LOWER(tag) AS tag,
        SUM(CASE WHEN event = 'view' THEN 1 ELSE 0 END) AS views,
        SUM(CASE WHEN event = 'click' THEN 1 ELSE 0 END) AS clicks,
        MAX(created_at) AS last_at
      FROM traffic_events
      WHERE LOWER(handle) = LOWER(?)
      GROUP BY LOWER(tag)
      ORDER BY (views + clicks) DESC, last_at DESC
    `).bind(member.handle).all()
  ]);

  const posts = (postsRes.results || []).map((p) => ({
    id: p.id,
    tweetId: p.tweet_id || "",
    tweetUrl: p.tweet_url,
    tweetText: p.tweet_text || "",
    views: Number(p.wall_views || 0),
    clicks: Number(p.wall_clicks || 0),
    updatedAt: p.updated_at
  }));

  const allTags = (tagsRes.results || []).map((t) => ({
    tag: String(t.tag || "direct").toLowerCase(),
    views: Number(t.views || 0),
    clicks: Number(t.clicks || 0)
  }));

  const byTag = allTags.slice(0, TOP_TAG_LIMIT);
  const restTags = allTags.slice(TOP_TAG_LIMIT);
  const overflow = restTags.length > 0
    ? {
        count: restTags.length,
        views: restTags.reduce((sum, t) => sum + t.views, 0),
        clicks: restTags.reduce((sum, t) => sum + t.clicks, 0)
      }
    : { count: 0, views: 0, clicks: 0 };

  const totalViews = Number(member.total_views || 0);
  const totalClicks = Number(member.total_clicks || 0);
  const trackedViews = allTags.reduce((sum, t) => sum + t.views, 0);
  const trackedClicks = allTags.reduce((sum, t) => sum + t.clicks, 0);
  const unattributed = {
    views: Math.max(0, totalViews - trackedViews),
    clicks: Math.max(0, totalClicks - trackedClicks)
  };
  const totalPosts = Number(postCountRes?.total_posts ?? posts.length);

  return jsonResponse({
    ok: true,
    handle: member.handle,
    displayName: member.display_name || member.handle,
    avatarUrl: member.avatar_url || "",
    summary: {
      totalViews,
      totalClicks,
      postCount: posts.length,
      totalPosts
    },
    byTag,
    overflow,
    unattributed,
    posts
  });
}
