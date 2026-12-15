CREATE TABLE IF NOT EXISTS lounge_notes (
 id TEXT PRIMARY KEY, nickname TEXT NOT NULL, message TEXT NOT NULL,
 color TEXT NOT NULL CHECK(color IN ('gold','purple','green','pink','blue')),
 planet TEXT CHECK(planet IS NULL OR planet IN ('earth','mars','moon','other')),
 created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))
);
CREATE INDEX IF NOT EXISTS lounge_notes_status ON lounge_notes(status,created_at);
