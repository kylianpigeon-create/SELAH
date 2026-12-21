/**
 * Une entrée par version de user.db (PRAGMA user_version). On n'édite jamais une entrée publiée.
 * La première reprend docs/schema/user.sql, sans ses commentaires.
 */
export const USER_MIGRATIONS: readonly string[] = [
  `
CREATE TABLE settings (
  id                INTEGER PRIMARY KEY CHECK (id = 1),
  mode              TEXT NOT NULL DEFAULT 'stories'
                    CHECK (mode IN ('in_order', 'random', 'chapter', 'themes', 'stories')),
  support_level     TEXT NOT NULL DEFAULT 'guided'
                    CHECK (support_level IN ('essential', 'guided', 'deep')),
  app_lang          TEXT NOT NULL DEFAULT 'fr' CHECK (app_lang IN ('fr', 'en')),
  translation_id    TEXT NOT NULL DEFAULT 'lsg1910',
  slot_times        TEXT NOT NULL DEFAULT '["07:30"]' CHECK (json_valid(slot_times)),
  reminders_enabled INTEGER NOT NULL DEFAULT 0 CHECK (reminders_enabled IN (0, 1)),
  onboarded_at      TEXT,
  updated_at        TEXT NOT NULL
) STRICT;
CREATE TABLE mode_states (
  mode            TEXT PRIMARY KEY
                  CHECK (mode IN ('in_order', 'random', 'chapter', 'themes', 'stories')),
  cursor_verse_id INTEGER,
  path_id         TEXT,
  updated_at      TEXT NOT NULL
) STRICT, WITHOUT ROWID;
CREATE TABLE discoveries (
  id             TEXT PRIMARY KEY,
  local_date     TEXT NOT NULL,
  slot           INTEGER NOT NULL CHECK (slot >= 0),
  mode           TEXT NOT NULL,
  passage_id     TEXT,
  verse_start_id INTEGER NOT NULL,
  verse_end_id   INTEGER NOT NULL,
  created_at     TEXT NOT NULL,
  UNIQUE (local_date, slot),
  CHECK (verse_start_id <= verse_end_id)
) STRICT;
CREATE TABLE reading_events (
  id             TEXT PRIMARY KEY,
  passage_id     TEXT,
  verse_start_id INTEGER NOT NULL,
  verse_end_id   INTEGER NOT NULL,
  discovery_id   TEXT REFERENCES discoveries(id) ON DELETE SET NULL,
  read_at        TEXT NOT NULL,
  local_date     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  deleted_at     TEXT,
  CHECK (verse_start_id <= verse_end_id)
) STRICT;
CREATE INDEX idx_reading_recent ON reading_events (read_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_reading_range ON reading_events (verse_start_id, verse_end_id) WHERE deleted_at IS NULL;
CREATE TABLE favorites (
  id             TEXT PRIMARY KEY,
  passage_id     TEXT,
  verse_start_id INTEGER NOT NULL,
  verse_end_id   INTEGER NOT NULL,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  deleted_at     TEXT,
  CHECK (verse_start_id <= verse_end_id)
) STRICT;
CREATE UNIQUE INDEX idx_favorites_active
  ON favorites (verse_start_id, verse_end_id) WHERE deleted_at IS NULL;
CREATE TABLE passage_views (
  verse_start_id INTEGER NOT NULL,
  verse_end_id   INTEGER NOT NULL,
  passage_id     TEXT,
  viewed_at      TEXT NOT NULL,
  PRIMARY KEY (verse_start_id, verse_end_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE path_enrollments (
  path_id      TEXT PRIMARY KEY,
  started_at   TEXT NOT NULL,
  completed_at TEXT,
  updated_at   TEXT NOT NULL
) STRICT, WITHOUT ROWID;
`,
];
