CREATE TABLE market_categories(id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, reserved INTEGER NOT NULL DEFAULT 0);
INSERT INTO market_categories(name,slug,reserved) VALUES ('Food and Snacks','food-snacks',0),('Cereals and Groceries','cereals-groceries',0),('Fashion and Accessories','fashion-accessories',0),('Jewellery','jewellery',1),('Beauty and Personal Care','beauty-personal-care',0),('Home and Lifestyle','home-lifestyle',0),('Other approved products','other',0);
CREATE TABLE reserved_terms(id INTEGER PRIMARY KEY, term TEXT UNIQUE NOT NULL);
INSERT INTO reserved_terms(term) VALUES ('jewellery'),('jewelry'),('jewels'),('necklace'),('necklaces'),('earring'),('earrings'),('bracelet'),('bracelets'),('rings'),('anklet'),('pendant'),('plantain chip'),('plantain chips'),('plantain crisps'),('potato chip'),('potato chips'),('potato crisps');
CREATE TABLE vendors(id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, business_name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, phone TEXT NOT NULL, description TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES market_categories(id), location TEXT NOT NULL, whatsapp TEXT NOT NULL, bank_name TEXT NOT NULL, account_number TEXT NOT NULL, account_name TEXT NOT NULL,
  password_hash TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', founding INTEGER NOT NULL DEFAULT 0, founding_no INTEGER, flags TEXT, terms_version TEXT, terms_accepted_at INTEGER,
  reject_reason TEXT, created_at INTEGER NOT NULL, decided_at INTEGER);
CREATE TABLE vendor_sessions(token_hash TEXT PRIMARY KEY, vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE INDEX idx_vendors_status ON vendors(status);
