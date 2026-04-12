-- StreamVault SQLite schema
-- All DDL lives in this single file; migrations/001_initial.sql is the first snapshot.

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- ─── User profiles ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id               TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  avatar           TEXT,
  is_kids_profile  INTEGER NOT NULL DEFAULT 0,
  language         TEXT NOT NULL DEFAULT 'en',
  preferences_json TEXT NOT NULL DEFAULT '{}',
  created_at       INTEGER NOT NULL DEFAULT (unixepoch())
);

-- ─── Installed add-ons registry ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS addons (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  version        TEXT NOT NULL,
  status         TEXT NOT NULL CHECK(status IN ('enabled','disabled','error')),
  install_path   TEXT NOT NULL,
  manifest_json  TEXT NOT NULL,
  config_json    TEXT NOT NULL DEFAULT '{}',
  installed_at   INTEGER NOT NULL DEFAULT (unixepoch()),
  error_message  TEXT
);

CREATE INDEX IF NOT EXISTS idx_addons_status ON addons(status);

-- ─── Metadata cache populated from add-ons + TMDB ───────────────────────────
CREATE TABLE IF NOT EXISTS catalog_cache (
  id            TEXT PRIMARY KEY,  -- add-on-namespaced ID, e.g. "youtube:abc"
  addon_id      TEXT NOT NULL,
  type          TEXT NOT NULL,
  title         TEXT NOT NULL,
  year          INTEGER,
  poster_url    TEXT,
  backdrop_url  TEXT,
  description   TEXT,
  genres        TEXT,              -- JSON array
  rating        REAL,
  duration      INTEGER,
  tmdb_id       TEXT,
  raw_json      TEXT NOT NULL,     -- full ContentItem JSON
  cached_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY(addon_id) REFERENCES addons(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_catalog_addon    ON catalog_cache(addon_id);
CREATE INDEX IF NOT EXISTS idx_catalog_type     ON catalog_cache(type);
CREATE INDEX IF NOT EXISTS idx_catalog_tmdb     ON catalog_cache(tmdb_id);

-- ─── Full-text search index mirroring catalog_cache ─────────────────────────
CREATE VIRTUAL TABLE IF NOT EXISTS catalog_fts USING fts5(
  id UNINDEXED,
  title,
  description,
  genres,
  tokenize = 'porter unicode61'
);

-- ─── Watch history (one row per profile+content) ───────────────────────────
CREATE TABLE IF NOT EXISTS watch_history (
  profile_id   TEXT NOT NULL,
  content_id   TEXT NOT NULL,
  addon_id     TEXT NOT NULL,
  position     INTEGER NOT NULL DEFAULT 0,
  duration     INTEGER,
  completed    INTEGER NOT NULL DEFAULT 0,
  watched_at   INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY(profile_id, content_id),
  FOREIGN KEY(profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_history_watched ON watch_history(watched_at DESC);

-- ─── My List (user watchlist) ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS watchlist (
  profile_id   TEXT NOT NULL,
  content_id   TEXT NOT NULL,
  added_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY(profile_id, content_id),
  FOREIGN KEY(profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);

-- ─── App-wide settings (key/value) ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
