ALTER TABLE vendor_products ADD COLUMN kind TEXT NOT NULL DEFAULT 'physical';
ALTER TABLE vendor_products ADD COLUMN details TEXT NOT NULL DEFAULT '';
ALTER TABLE vendor_products ADD COLUMN access_link TEXT NOT NULL DEFAULT '';
