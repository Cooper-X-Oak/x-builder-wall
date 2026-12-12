CREATE TABLE IF NOT EXISTS members (
  handle         TEXT PRIMARY KEY,
  display_name   TEXT NOT NULL,
  stage          TEXT NOT NULL DEFAULT '群友',
  tag            TEXT NOT NULL DEFAULT '出海增长',
  blue_v         INTEGER NOT NULL DEFAULT 0,
  x_url          TEXT NOT NULL,
  short_url      TEXT DEFAULT '',
  ship_count     INTEGER NOT NULL DEFAULT 0,
  helpful_count  INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ships (
  id           TEXT PRIMARY KEY,
  handle       TEXT NOT NULL REFERENCES members(handle),
  week         TEXT NOT NULL,
  tweet_url    TEXT NOT NULL,
  tweet_id     TEXT NOT NULL,
  product_url  TEXT DEFAULT '',
  summary      TEXT NOT NULL,
  ask_type     TEXT DEFAULT '',
  ask          TEXT DEFAULT '',
  reply_count  INTEGER NOT NULL DEFAULT 0,
  click_count  INTEGER NOT NULL DEFAULT 0,
  pinned       INTEGER NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'active',
  created_at   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ships_week_status
  ON ships(week, status, pinned DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS endorsements (
  id           TEXT PRIMARY KEY,
  ship_id      TEXT NOT NULL REFERENCES ships(id),
  from_handle  TEXT NOT NULL,
  note         TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  UNIQUE(ship_id, from_handle)
);

CREATE INDEX IF NOT EXISTS idx_endorsements_ship
  ON endorsements(ship_id, created_at DESC);

CREATE TABLE IF NOT EXISTS click_logs (
  ship_id      TEXT NOT NULL REFERENCES ships(id),
  visitor_hash TEXT NOT NULL,
  target       TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  PRIMARY KEY (ship_id, visitor_hash, target)
);
