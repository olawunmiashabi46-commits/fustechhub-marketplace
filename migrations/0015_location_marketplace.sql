-- Run ONCE on the existing production database before deploying this update.
ALTER TABLE vendors ADD COLUMN store_state TEXT NOT NULL DEFAULT '';
ALTER TABLE vendors ADD COLUMN store_city TEXT NOT NULL DEFAULT '';
CREATE INDEX idx_vendors_location ON vendors(store_state,store_city,status);
UPDATE market_categories SET reserved=0;
DELETE FROM reserved_terms;
UPDATE vendors SET flags=NULL;
INSERT OR IGNORE INTO settings(key,value) VALUES('store_state','');
INSERT OR IGNORE INTO settings(key,value) VALUES('store_city','');
