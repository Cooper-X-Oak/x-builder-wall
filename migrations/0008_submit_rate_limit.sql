-- 0008: Lightweight IP-hash submission rate limiting (replaces invite code gate)

CREATE TABLE IF NOT EXISTS submit_rate_limits (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_hash TEXT NOT NULL,
  handle       TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_submit_rl_visitor_time
  ON submit_rate_limits(visitor_hash, created_at);
