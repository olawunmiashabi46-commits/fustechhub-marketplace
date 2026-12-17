CREATE TABLE vendor_products(
  id INTEGER PRIMARY KEY, vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT -1,            -- -1 = unlimited
  available INTEGER NOT NULL DEFAULT 1,            -- vendor's in-stock / out-of-stock switch
  active INTEGER NOT NULL DEFAULT 1,               -- vendor's on / off switch
  image_key TEXT NOT NULL, category_id INTEGER NOT NULL REFERENCES market_categories(id),
  status TEXT NOT NULL DEFAULT 'pending',          -- pending (awaiting WUMI review) | approved | rejected | removed
  reject_reason TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX idx_vp_vendor ON vendor_products(vendor_id);
CREATE INDEX idx_vp_status ON vendor_products(status);
