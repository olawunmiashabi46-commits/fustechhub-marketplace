-- Private per-buyer read state. Existing report decisions and published updates are sources.
CREATE TABLE buyer_notification_reads(buyer_id INTEGER NOT NULL REFERENCES buyers(id),notification_key TEXT NOT NULL,read_at INTEGER NOT NULL,PRIMARY KEY(buyer_id,notification_key));
