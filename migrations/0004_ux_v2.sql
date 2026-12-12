-- UX v2: 防篡改 edit_token_hash + 冒泡冷却 bumped_at + 轻量 wave 打招呼
ALTER TABLE members ADD COLUMN edit_token_hash TEXT DEFAULT '';
ALTER TABLE ships ADD COLUMN bumped_at TEXT DEFAULT '';
ALTER TABLE ships ADD COLUMN wave_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE ships ADD COLUMN latest_wavers TEXT DEFAULT '[]';

UPDATE ships SET bumped_at = created_at WHERE bumped_at = '' OR bumped_at IS NULL;
UPDATE ships SET pinned = 0;

CREATE INDEX IF NOT EXISTS idx_ships_status_bumped
  ON ships(status, pinned DESC, bumped_at DESC);

CREATE TABLE IF NOT EXISTS waves (
  ship_id      TEXT NOT NULL REFERENCES ships(id),
  visitor_hash TEXT NOT NULL,
  from_handle  TEXT DEFAULT '',
  created_at   TEXT NOT NULL,
  PRIMARY KEY (ship_id, visitor_hash)
);
