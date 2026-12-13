-- 0007: Per-post independent metrics, account-level cumulative totals, and custom /u/<handle>/<tag> attribution

ALTER TABLE members ADD COLUMN total_views INTEGER NOT NULL DEFAULT 0;
ALTER TABLE members ADD COLUMN total_clicks INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS post_metrics (
  id           TEXT PRIMARY KEY,
  handle       TEXT NOT NULL,
  ship_id      TEXT NOT NULL,
  tweet_id     TEXT NOT NULL DEFAULT '',
  tweet_url    TEXT NOT NULL,
  tweet_text   TEXT NOT NULL DEFAULT '',
  wall_views   INTEGER NOT NULL DEFAULT 0,
  wall_clicks  INTEGER NOT NULL DEFAULT 0,
  init_views   INTEGER NOT NULL DEFAULT 0,
  curr_views   INTEGER NOT NULL DEFAULT 0,
  init_likes   INTEGER NOT NULL DEFAULT 0,
  curr_likes   INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_post_metrics_handle
  ON post_metrics(handle, updated_at DESC);

CREATE TABLE IF NOT EXISTS traffic_events (
  handle       TEXT NOT NULL,
  ship_id      TEXT NOT NULL,
  tweet_id     TEXT NOT NULL DEFAULT '',
  event        TEXT NOT NULL,
  tag          TEXT NOT NULL DEFAULT 'direct',
  visitor_hash TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  PRIMARY KEY (handle, tweet_id, event, tag, visitor_hash)
);

CREATE INDEX IF NOT EXISTS idx_traffic_handle_tag
  ON traffic_events(handle, tag, event);

-- Backfill existing ships into post_metrics and account-level totals without losing existing clicks
INSERT OR IGNORE INTO post_metrics (
  id, handle, ship_id, tweet_id, tweet_url, tweet_text,
  wall_views, wall_clicks, init_views, curr_views, init_likes, curr_likes,
  created_at, updated_at
)
SELECT
  LOWER(handle) || ':' || CASE WHEN COALESCE(tweet_id, '') != '' THEN tweet_id ELSE 'profile' END,
  handle,
  id,
  COALESCE(tweet_id, ''),
  tweet_url,
  CASE WHEN COALESCE(tweet_text, '') != '' THEN tweet_text ELSE COALESCE(summary, '') END,
  0,
  COALESCE(click_count, 0),
  COALESCE(init_views, 0),
  COALESCE(curr_views, 0),
  COALESCE(init_likes, 0),
  COALESCE(curr_likes, 0),
  created_at,
  COALESCE(NULLIF(bumped_at, ''), created_at)
FROM ships
WHERE status = 'active';

UPDATE members
SET total_clicks = COALESCE((
  SELECT SUM(click_count) FROM ships WHERE LOWER(ships.handle) = LOWER(members.handle) AND status = 'active'
), 0);
