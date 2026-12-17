-- Apply only to the NEW, isolated FUSTECHHub database after 0001–0015.
ALTER TABLE vendors ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE vendor_products ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vendor_products ADD COLUMN featured_priority INTEGER NOT NULL DEFAULT 0;
ALTER TABLE market_categories ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
ALTER TABLE market_categories ADD COLUMN image_key TEXT;
CREATE TABLE buyers(id INTEGER PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE TABLE buyer_sessions(token_hash TEXT PRIMARY KEY,buyer_id INTEGER NOT NULL REFERENCES buyers(id),expires_at INTEGER NOT NULL);
CREATE TABLE saved_products(buyer_id INTEGER NOT NULL REFERENCES buyers(id),product_key TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(buyer_id,product_key));
CREATE TABLE viewed_products(buyer_id INTEGER NOT NULL REFERENCES buyers(id),product_key TEXT NOT NULL,viewed_at INTEGER NOT NULL,PRIMARY KEY(buyer_id,product_key));
CREATE TABLE marketplace_reports(id INTEGER PRIMARY KEY,buyer_id INTEGER NOT NULL REFERENCES buyers(id),target_type TEXT NOT NULL,target_id TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',decision TEXT,created_at INTEGER NOT NULL,resolved_at INTEGER);
CREATE TABLE pickup_locations(id INTEGER PRIMARY KEY,name TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',campus_area TEXT NOT NULL DEFAULT '',opening_hours TEXT NOT NULL DEFAULT '',contact TEXT NOT NULL DEFAULT '',active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE marketplace_updates(id INTEGER PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,published INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL);
CREATE TABLE marketplace_audit(id INTEGER PRIMARY KEY,admin_id INTEGER REFERENCES admins(id),action TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT,description TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL);
CREATE TABLE admin_activity_hidden(admin_id INTEGER NOT NULL REFERENCES admins(id),audit_id INTEGER NOT NULL REFERENCES marketplace_audit(id),PRIMARY KEY(admin_id,audit_id));
CREATE TABLE marketplace_notifications(id INTEGER PRIMARY KEY,title TEXT NOT NULL,record_type TEXT NOT NULL,record_id TEXT,created_at INTEGER NOT NULL);
CREATE TABLE notification_reads(admin_id INTEGER NOT NULL REFERENCES admins(id),notification_id INTEGER NOT NULL REFERENCES marketplace_notifications(id),PRIMARY KEY(admin_id,notification_id));
CREATE TABLE seller_notifications(id INTEGER PRIMARY KEY,vendor_id INTEGER NOT NULL REFERENCES vendors(id),message TEXT NOT NULL,created_at INTEGER NOT NULL,read_at INTEGER);
CREATE INDEX idx_reports_status ON marketplace_reports(status,created_at);
CREATE INDEX idx_audit_date ON marketplace_audit(created_at);
CREATE INDEX idx_viewed_date ON viewed_products(buyer_id,viewed_at);
UPDATE settings SET value='' WHERE key IN ('whatsapp_number','contact_email','contact_phone','instagram_url','tiktok_url','facebook_url','bank_name','account_number','account_name');
UPDATE settings SET value='Your campus. Your marketplace.' WHERE key='hero_title';
DELETE FROM reserved_terms;
UPDATE market_categories SET reserved=0;
INSERT INTO settings(key,value) VALUES('platform_name','FUSTECHHub Marketplace'),('support_name','Campusly AI'),('campus_name','FUSTECH'),('marketplace_notice','Confirm price, condition and pickup arrangements with the seller before paying.');
CREATE TRIGGER market_new_seller AFTER INSERT ON vendors BEGIN INSERT INTO marketplace_notifications(title,record_type,record_id,created_at) VALUES('New seller registered','sellers',NEW.id,NEW.created_at); END;
CREATE TRIGGER market_new_listing AFTER INSERT ON vendor_products BEGIN INSERT INTO marketplace_notifications(title,record_type,record_id,created_at) VALUES('New product awaiting approval','products',NEW.id,NEW.created_at); END;
CREATE TRIGGER market_new_report AFTER INSERT ON marketplace_reports BEGIN INSERT INTO marketplace_notifications(title,record_type,record_id,created_at) VALUES('New marketplace report','reports',NEW.id,NEW.created_at); END;
CREATE TRIGGER market_audit_seller_registration AFTER INSERT ON vendors BEGIN INSERT INTO marketplace_audit(action,target_type,target_id,description,created_at) VALUES('registered','sellers',NEW.id,NEW.business_name,NEW.created_at); END;
CREATE TRIGGER market_audit_product_submission AFTER INSERT ON vendor_products BEGIN INSERT INTO marketplace_audit(action,target_type,target_id,description,created_at) VALUES('submitted','products',NEW.id,NEW.name,NEW.created_at); END;
CREATE TRIGGER market_audit_report AFTER INSERT ON marketplace_reports BEGIN INSERT INTO marketplace_audit(action,target_type,target_id,description,created_at) VALUES('reported',NEW.target_type,NEW.target_id,NEW.reason,NEW.created_at); END;
INSERT INTO support_knowledge(title,questions,answer,source_url,enabled,updated_at) VALUES
('Saved products','save bookmark favourite products','Open the Student Marketplace and sign in or create a marketplace account. Tap the heart on a product to save or unsave it. Your saved products are linked to your account and remain after signing out.','/marketplace.html#saved',1,0),
('Recently viewed','recently viewed history products','When signed in, opening a product records it in your private Recently Viewed list. Each product appears once, with the latest viewed first. This is not a public browsing history.','/marketplace.html#viewed',1,0),
('Pickup locations','pickup location campus handover','Open Pickup Locations in the Student Marketplace. Only active administrator-added locations are listed. If none are listed, agree a suitable handover with the seller. Do not assume a location is officially approved by the university.','/marketplace.html#pickups',1,0),
('Report a listing or seller','report suspicious fraudulent seller product','Sign in to the Student Marketplace and select Report listing or Report seller on the product card. Explain the concern without including passwords or payment credentials. An administrator reviews the report. For urgent order help, contact marketplace support using the published contact details.','/marketplace.html',1,0),
('Campusly marketplace scope','school admission accommodation HOD student directory','Campusly AI on this marketplace helps with buying, selling, orders, pickup arrangements and marketplace support only. Main FUSTECHHub academic, student-directory and accommodation services are separate.','/marketplace.html',1,0);
