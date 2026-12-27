-- Apply only to the independent aml-garden-analytics D1 database.
CREATE TABLE IF NOT EXISTS analytics_daily (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('page','article')),
  views INTEGER NOT NULL DEFAULT 0 CHECK(views >= 0),
  PRIMARY KEY(day, path)
);
CREATE INDEX IF NOT EXISTS analytics_path_day ON analytics_daily(path, day);
CREATE TABLE IF NOT EXISTS analytics_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- Record the first successful production event (Taipei calendar date) on ingestion.
