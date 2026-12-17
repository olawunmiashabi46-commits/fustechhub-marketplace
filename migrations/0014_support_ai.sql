-- Adds operational diagnostics only; existing chats and handovers are preserved.
CREATE TABLE IF NOT EXISTS support_ai_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 chat_id INTEGER REFERENCES support_chats(id) ON DELETE CASCADE,
 outcome TEXT NOT NULL,
 reason TEXT,
 model TEXT,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_support_ai_events_created ON support_ai_events(created_at);
