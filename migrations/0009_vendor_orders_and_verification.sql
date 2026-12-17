-- WUMI Marketplace Phase 2: Seller Order Management, Admin Order Verification & Fee Protection
ALTER TABLE vendors ADD COLUMN successful_orders INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vendors ADD COLUMN fee_due_at INTEGER;
ALTER TABLE vendors ADD COLUMN fee_paid_at INTEGER;
ALTER TABLE vendors ADD COLUMN fee_verified_by INTEGER REFERENCES admins(id);
ALTER TABLE vendors ADD COLUMN delivery_note TEXT NOT NULL DEFAULT '';

CREATE TABLE vendor_orders(
  id INTEGER PRIMARY KEY,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  zone TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  delivery_fee INTEGER,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  reject_reason TEXT,
  token TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  accepted_at INTEGER,
  paid_at INTEGER,
  delivered_at INTEGER,
  verification_status TEXT NOT NULL DEFAULT 'none',
  verified_by INTEGER REFERENCES admins(id),
  verified_at INTEGER,
  verification_reject_reason TEXT
);

CREATE INDEX idx_vo_vendor ON vendor_orders(vendor_id, id DESC);
CREATE INDEX idx_vo_verif ON vendor_orders(verification_status, delivered_at DESC);

-- Database-level integrity guard: an order can only be marked verified with a valid admin & timestamp,
-- and once verified ('verified'), its verification_status cannot be reverted or re-verified.
CREATE TRIGGER trg_vo_protect_verified
BEFORE UPDATE ON vendor_orders
WHEN OLD.verification_status = 'verified' AND NEW.verification_status != 'verified'
BEGIN
  SELECT RAISE(ABORT, 'Verified completed orders cannot be unverified or modified');
END;

CREATE TRIGGER trg_vo_require_admin_on_verify
BEFORE UPDATE ON vendor_orders
WHEN NEW.verification_status = 'verified' AND (NEW.verified_by IS NULL OR NEW.verified_at IS NULL OR NEW.status != 'done')
BEGIN
  SELECT RAISE(ABORT, 'Admin verification requires authorized admin ID, timestamp, and done status');
END;
