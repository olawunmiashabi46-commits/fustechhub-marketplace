CREATE TABLE support_chats(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 token_hash TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'bot' CHECK(status IN ('bot','pending','open','closed')),
 visitor_name TEXT, contact TEXT, summary TEXT,
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE TABLE support_messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 chat_id INTEGER NOT NULL REFERENCES support_chats(id) ON DELETE CASCADE,
 sender TEXT NOT NULL CHECK(sender IN ('visitor','assistant','owner')),
 body TEXT NOT NULL, source_json TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX idx_support_messages_chat ON support_messages(chat_id,id);
CREATE INDEX idx_support_chats_status ON support_chats(status,updated_at);
CREATE TABLE support_knowledge(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 title TEXT NOT NULL, questions TEXT NOT NULL, answer TEXT NOT NULL,
 source_url TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 1,
 updated_at INTEGER NOT NULL
);
CREATE TABLE support_limits(key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL);
