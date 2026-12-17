UPDATE categories SET name='Chains', slug='chains' WHERE slug='necklaces';
UPDATE categories SET name='Other Jewellery', slug='other-jewellery' WHERE slug='accessories';
INSERT OR IGNORE INTO categories(name,slug,collection) VALUES ('Bruised Juice','bruised-juice','bites');
