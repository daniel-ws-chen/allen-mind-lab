CREATE TABLE IF NOT EXISTS lounge_notes (
 id TEXT PRIMARY KEY, nickname TEXT NOT NULL, message TEXT NOT NULL,
 color TEXT NOT NULL CHECK(color IN ('gold','purple','green','pink','blue')),
 created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))
);
CREATE TABLE IF NOT EXISTS lounge_visitors (
 id TEXT PRIMARY KEY, nickname TEXT NOT NULL,
 planet TEXT NOT NULL CHECK(planet IN ('earth','mars','moon','other')),
 created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))
);
CREATE INDEX IF NOT EXISTS lounge_notes_status ON lounge_notes(status,created_at);
CREATE INDEX IF NOT EXISTS lounge_visitors_status ON lounge_visitors(status,created_at);
