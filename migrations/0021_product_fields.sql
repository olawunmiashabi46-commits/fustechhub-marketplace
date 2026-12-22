ALTER TABLE vendor_products ADD COLUMN item_condition TEXT NOT NULL DEFAULT 'new';
ALTER TABLE vendor_products ADD COLUMN discount_price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vendor_products ADD COLUMN delivery INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vendor_products ADD COLUMN pickup INTEGER NOT NULL DEFAULT 1;
ALTER TABLE vendor_products ADD COLUMN pickup_location TEXT NOT NULL DEFAULT '';
ALTER TABLE vendor_products ADD COLUMN gallery TEXT NOT NULL DEFAULT '[]';
