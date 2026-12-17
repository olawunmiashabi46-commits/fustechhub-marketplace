CREATE TABLE IF NOT EXISTS login_attempts(
  key TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS vendor_resets(
  token_hash TEXT PRIMARY KEY,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vendor_resets_vendor ON vendor_resets(vendor_id);

ALTER TABLE email_logs ADD COLUMN order_id INTEGER;
ALTER TABLE email_logs ADD COLUMN event_key TEXT;
ALTER TABLE email_logs ADD COLUMN payload_json TEXT;
CREATE INDEX IF NOT EXISTS idx_email_logs_event ON email_logs(event_key, status);
CREATE INDEX IF NOT EXISTS idx_email_logs_created ON email_logs(id DESC);
