ALTER TABLE vendors ADD COLUMN approval_email_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE vendors ADD COLUMN approval_email_sent_at INTEGER;
ALTER TABLE vendors ADD COLUMN approval_email_error TEXT;
ALTER TABLE vendors ADD COLUMN approval_email_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vendors ADD COLUMN approval_email_message_id TEXT;

CREATE TABLE IF NOT EXISTS email_logs(
  id INTEGER PRIMARY KEY,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  email_type TEXT NOT NULL,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  provider TEXT NOT NULL,
  status TEXT NOT NULL,
  message_id TEXT,
  error TEXT,
  triggered_by INTEGER REFERENCES admins(id),
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_email_logs_vendor ON email_logs(vendor_id, id DESC);
