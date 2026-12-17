CREATE TABLE admins(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE sessions(token_hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE categories(id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, collection TEXT NOT NULL);
CREATE TABLE products(id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL, quantity INTEGER NOT NULL DEFAULT 0,
  category_id INTEGER NOT NULL REFERENCES categories(id), image_key TEXT, status TEXT NOT NULL DEFAULT 'available',
  featured INTEGER NOT NULL DEFAULT 0, is_new INTEGER NOT NULL DEFAULT 0, best_seller INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE orders(id INTEGER PRIMARY KEY, customer_name TEXT NOT NULL, location TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
CREATE INDEX idx_products_cat ON products(category_id);
INSERT INTO categories(name,slug,collection) VALUES ('Necklaces','necklaces','jewels'),('Earrings','earrings','jewels'),('Bracelets','bracelets','jewels'),('Rings','rings','jewels'),('Jewellery Sets','jewellery-sets','jewels'),('Accessories','accessories','jewels'),('Plantain Chips','plantain-chips','bites'),('Potato Chips','potato-chips','bites');
INSERT INTO settings(key,value) VALUES ('whatsapp_number',''),('promo_text',''),('contact_email',''),('contact_phone',''),('instagram_url',''),('tiktok_url',''),('facebook_url','');
