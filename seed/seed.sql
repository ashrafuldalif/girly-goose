-- 0 · cleanup (children first)
DELETE FROM coupon_usages;
DELETE FROM coupons;
DELETE FROM reviews;
DELETE FROM notifications;
DELETE FROM returns;
DELETE FROM refunds;
DELETE FROM shipments;
DELETE FROM payments;
DELETE FROM order_status_history;
DELETE FROM order_items;
DELETE FROM orders;
DELETE FROM cart_items;
DELETE FROM carts;
DELETE FROM wishlist_items;
DELETE FROM wishlists;
DELETE FROM stock_movements;
DELETE FROM inventory;
DELETE FROM product_variants;
DELETE FROM product_images;
DELETE FROM products;
DELETE FROM categories;
DELETE FROM brands;
DELETE FROM banners;
DELETE FROM homepage_sections;
DELETE FROM nav_items;
DELETE FROM pages;
DELETE FROM testimonials;
DELETE FROM settings;
DELETE FROM delivery_zones;
DELETE FROM delivery_methods;
DELETE FROM newsletter_subscribers;
DELETE FROM contact_messages;
DELETE FROM media;
DELETE FROM email_outbox;
DELETE FROM addresses;
DELETE FROM users;
-- 1 · settings
INSERT INTO settings (key, value, updated_at) VALUES ('brand.name', 'GIRLY GOOSE', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('brand.tagline', 'Singular jewelry.
Enduring expression.', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('brand.wordmark_size', '56', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('contact.email', 'concierge@girlygoose.com.bd', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('contact.phone', '+880 1710-000000', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('contact.whatsapp', '+880 1710-000000', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('contact.address', 'House 42, Road 11, Banani, Dhaka 1213, Bangladesh', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('contact.hours', 'Saturday–Thursday, 10:00–19:00 (GMT+6)', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('social.instagram', 'https://instagram.com/ramisa', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('social.facebook', 'https://facebook.com/ramisa', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('social.pinterest', 'https://pinterest.com/ramisa', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('seo.default_title', 'GIRLY GOOSE — Singular jewelry. Enduring expression.', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('seo.default_description', 'Exceptional stones. Singular expressions. Luxury jewelry crafted in Dhaka for the stories only you can tell.', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('currency.code', 'BDT', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('currency.symbol', '৳', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('vat.rate', '0', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('payments.cod_enabled', '1', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('payments.bkash_number', '01710-000000', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('payments.nagad_number', '01710-000000', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('payments.rocket_number', '01710-000000', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('payments.note', 'Send the exact amount, then enter the transaction ID at checkout. Verification happens before dispatch.', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('courier.default', 'Steadfast', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('products.new_days', '14', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('products.popular_min_sold', '5', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('shipping.announcement', 'Complimentary insured delivery inside Bangladesh  ·  Cash on Delivery available  ·  bKash, Nagad & Rocket accepted', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('courier.integrations', '[{"name":"Pathao Courier","status":"requires_credentials","note":"API access + commercial terms must be confirmed with the courier."},{"name":"Steadfast","status":"requires_credentials","note":"Manual tracking for now; API adapter slot ready."},{"name":"RedX","status":"requires_credentials"},{"name":"Sundarban Courier","status":"requires_credentials"}]', '2026-12-07T18:04:11Z');
INSERT INTO settings (key, value, updated_at) VALUES ('newsletter.privacy_note', 'By subscribing, you agree to the Privacy policy. Unsubscribe at any time.', '2026-12-07T18:04:11Z');
-- 2 · staff + demo customer (passwords: Ramisa#2025 / Client#2025)
INSERT INTO users (email, phone, password_hash, full_name, account_type, role_id, status, email_verified_at, created_at) VALUES
  ('admin@ramisa.com', '+8801710000001', 'pbkdf2$120000$aiEQCOymLVXIGbZYBWv6Jw$1FfsiFf44ENODlFxkF1LjR2pOwzPYnb757eLqmtOW28', 'Ramisa Atelier', 'staff', (SELECT id FROM roles WHERE name='super_admin'), 'active', '2026-12-07T18:04:11Z', '2026-09-08T18:04:11Z'),
  ('pm@ramisa.com', '+8801710000002', 'pbkdf2$120000$aiEQCOymLVXIGbZYBWv6Jw$1FfsiFf44ENODlFxkF1LjR2pOwzPYnb757eLqmtOW28', 'Product Manager', 'staff', (SELECT id FROM roles WHERE name='product_manager'), 'active', '2026-12-07T18:04:11Z', '2026-09-18T18:04:11Z'),
  ('support@ramisa.com', '+8801710000003', 'pbkdf2$120000$aiEQCOymLVXIGbZYBWv6Jw$1FfsiFf44ENODlFxkF1LjR2pOwzPYnb757eLqmtOW28', 'Client Care', 'staff', (SELECT id FROM roles WHERE name='customer_support'), 'active', '2026-12-07T18:04:11Z', '2026-09-18T18:04:11Z'),
  ('client@example.com', '+8801755500000', 'pbkdf2$120000$bbCz-kDrIDNVELsFHy_MVQ$gqzX-6FJe6VGiuUlWBQ_4XHohlzYfY9ctzlRBSUDMac', 'Ayesha Rahman', 'customer', NULL, 'active', '2026-12-07T18:04:11Z', '2026-10-23T18:04:11Z');
INSERT INTO addresses (user_id, label, full_name, phone, district, city, area, address_line, postcode, is_default) VALUES
  ((SELECT id FROM users WHERE email='client@example.com'), 'Home', 'Ayesha Rahman', '+8801755500000', 'Dhaka', 'Dhaka', 'Banani', 'House 42, Road 11, Banani', '1213', 1);
-- 3 · categories + brands
INSERT INTO categories (name, slug, description, image, sort_order) VALUES ('Rings', 'rings', 'Singular expressions in rings.', '/media/jewelry/ring-solitaire.jpg', 0);
INSERT INTO categories (name, slug, description, image, sort_order) VALUES ('Earrings', 'earrings', 'Singular expressions in earrings.', '/media/jewelry/earrings-gold-pearl.jpg', 1);
INSERT INTO categories (name, slug, description, image, sort_order) VALUES ('Necklaces', 'necklaces', 'Singular expressions in necklaces.', '/media/jewelry/necklace-model.jpg', 2);
INSERT INTO categories (name, slug, description, image, sort_order) VALUES ('Bangles & Bracelets', 'bangles-bracelets', 'Singular expressions in bangles & bracelets.', '/media/jewelry/cuff-turquoise.jpg', 3);
INSERT INTO brands (name, slug, description, is_active) VALUES ('GIRLY GOOSE Atelier', 'ramisa-atelier', 'The house collection. Designed and finished by hand.', 1);
INSERT INTO brands (name, slug, description, is_active) VALUES ('Maison Lumière', 'maison-lumiere', 'Light-first silhouettes in platinum.', 1);
INSERT INTO brands (name, slug, description, is_active) VALUES ('Atelier Nocturne', 'atelier-nocturne', 'Sculptural forms for after dark.', 1);
-- 4 · products
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Éclat Solitaire', 'eclat-solitaire', 'RM-RING-SOL-01',
    (SELECT id FROM categories WHERE slug='rings'),
    (SELECT id FROM brands WHERE slug='ramisa-atelier'),
    'The signature collection', 'A singular light. An emerald-cut diamond held in a sculptural platinum setting.', 'A singular light. An emerald-cut diamond, held in a sculptural platinum setting, hand-polished over fourteen days until the metal disappears and only the stone remains. Created to become part of your story — and to outlast it.', 'Platinum 950 · Emerald-cut diamond', '[{"label":"Metal","value":"Platinum 950"},{"label":"Stone","value":"Emerald-cut diamond, 1.0 ct"},{"label":"Setting","value":"Four-prong, sculptural"},{"label":"Finish","value":"Hand-polished mirror"},{"label":"Origin","value":"Designed in Dhaka"}]',
    24500000, null, NULL, NULL,
    'Ring sizes follow the EU standard. Between sizes? Take the larger one.',
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 1, 0, '0', 0,
    'Éclat Solitaire — platinum emerald-cut diamond ring | GIRLY GOOSE', 'A singular light. An emerald-cut diamond held in a sculptural platinum setting.', 0, '2026-10-08T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), '/media/jewelry/ring-solitaire.jpg', 'Éclat Solitaire — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), '/media/jewelry/ring-box.jpg', 'Éclat Solitaire — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), '/media/jewelry/ring-halo.jpg', 'Éclat Solitaire — view 3', 2);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), 'Size', '48', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='48'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='48'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), 'Size', '50', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='50'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='50'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), 'Size', '52', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='52'), 5, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='52'), 5, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), 'Size', '54', 0, 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='54'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='54'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), 'Size', '56', 0, 4);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='56'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-solitaire') AND value='56'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Éclat, Midnight Edition', 'eclat-midnight', 'RM-RING-SOL-02',
    (SELECT id FROM categories WHERE slug='rings'),
    (SELECT id FROM brands WHERE slug='ramisa-atelier'),
    'The signature collection', 'The solitaire, set against black rhodium. Made for after dark.', 'The signature solitaire, re-imagined against black rhodium. The same sculptural setting, the same fourteen days of hand-finishing — recast for evenings that ask for something rarer.', 'Platinum 950 · Emerald-cut diamond · Black rhodium', '[{"label":"Metal","value":"Platinum 950, black rhodium"},{"label":"Stone","value":"Emerald-cut diamond, 1.0 ct"},{"label":"Setting","value":"Four-prong, sculptural"},{"label":"Finish","value":"Hand-polished mirror"}]',
    28500000, null, NULL, NULL,
    'Ring sizes follow the EU standard. Between sizes? Take the larger one.',
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 1, 1, '0', 0,
    'Éclat, Midnight Edition | GIRLY GOOSE', 'The solitaire, set against black rhodium. Made for after dark.', 1, '2026-10-09T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), '/media/jewelry/ring-dark.jpg', 'Éclat, Midnight Edition — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), '/media/jewelry/ring-solitaire.jpg', 'Éclat, Midnight Edition — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), '/media/jewelry/stone-macro.jpg', 'Éclat, Midnight Edition — view 3', 2);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), 'Size', '48', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='48'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='48'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), 'Size', '50', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='50'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='50'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), 'Size', '52', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='52'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='52'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), 'Size', '54', 0, 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='54'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='54'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), 'Size', '56', 0, 4);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='56'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eclat-midnight'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eclat-midnight') AND value='56'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Aurora Halo Ring', 'aurora-halo-ring', 'RM-RING-HAL-03',
    (SELECT id FROM categories WHERE slug='rings'),
    (SELECT id FROM brands WHERE slug='maison-lumiere'),
    'Sculptures of light', 'A brilliant-cut heart encircled by twelve sisters of light.', 'A brilliant-cut diamond encircled by twelve sisters of light. The halo is set at dawn angles so the ring catches fire at every hour of the day.', '18k white gold · Brilliant-cut diamond halo', '[{"label":"Metal","value":"18k white gold"},{"label":"Centre stone","value":"Brilliant-cut diamond, 0.7 ct"},{"label":"Halo","value":"12 brilliant-cut diamonds"},{"label":"Finish","value":"Hand-polished"}]',
    16800000, 14500000, '2026-12-06T18:04:11Z', '2026-12-14T18:04:11Z',
    'Ring sizes follow the EU standard. Between sizes? Take the larger one.',
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 0, '0', 0,
    'Aurora Halo Ring | GIRLY GOOSE', 'A brilliant-cut heart encircled by twelve sisters of light.', 2, '2026-10-10T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), '/media/jewelry/ring-halo.jpg', 'Aurora Halo Ring — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), '/media/jewelry/ring-solitaire.jpg', 'Aurora Halo Ring — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), '/media/jewelry/stone-macro.jpg', 'Aurora Halo Ring — view 3', 2);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), 'Size', '48', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='48'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='48'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), 'Size', '50', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='50'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='50'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), 'Size', '52', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='52'), 4, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='52'), 4, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), 'Size', '54', 0, 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='54'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='54'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), 'Size', '56', 0, 4);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='56'), 0, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='aurora-halo-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='aurora-halo-ring') AND value='56'), 0, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Eternity Nocturne Band', 'eternity-nocturne-band', 'RM-RING-ETR-04',
    (SELECT id FROM categories WHERE slug='rings'),
    (SELECT id FROM brands WHERE slug='atelier-nocturne'),
    'Sculptures of light', 'Fourteen stones, one continuous orbit of light.', 'Fourteen stones set in one continuous orbit. Worn alone it is a whisper; stacked with the solitaire, a sentence.', '18k champagne gold · 14 diamonds', '[{"label":"Metal","value":"18k champagne gold"},{"label":"Stones","value":"14 brilliant-cut diamonds"},{"label":"Band width","value":"3.4 mm"}]',
    12200000, null, NULL, NULL,
    'Ring sizes follow the EU standard. Between sizes? Take the larger one.',
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 1, '0', 0,
    'Eternity Nocturne Band | GIRLY GOOSE', 'Fourteen stones, one continuous orbit of light.', 3, '2026-10-11T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), '/media/jewelry/ring-gold-stack.jpg', 'Eternity Nocturne Band — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), '/media/jewelry/ring-bands.jpg', 'Eternity Nocturne Band — view 2', 1);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), 'Size', '48', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='48'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='48'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), 'Size', '50', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='50'), 4, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='50'), 4, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), 'Size', '52', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='52'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='52'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), 'Size', '54', 0, 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='54'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='54'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), 'Size', '56', 0, 4);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='56'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='eternity-nocturne-band'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='eternity-nocturne-band') AND value='56'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Séverine Signet', 'severine-signet', 'RM-RING-SIG-05',
    (SELECT id FROM categories WHERE slug='rings'),
    (SELECT id FROM brands WHERE slug='atelier-nocturne'),
    'Sculptures of light', 'A signet for the third finger of memory. Engraving available on request.', 'A wide, flat-topped band crowned with a small emerald-cut stone. The face can be engraved with a date, a name, a coordinate — the things you keep.', '18k gold · Emerald-cut stone', '[{"label":"Metal","value":"18k gold"},{"label":"Stone","value":"Emerald-cut, 0.3 ct"},{"label":"Engraving","value":"Available on request"}]',
    8900000, null, NULL, NULL,
    'Ring sizes follow the EU standard. Between sizes? Take the larger one.',
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 0, '0', 0,
    'Séverine Signet | GIRLY GOOSE', 'A signet for the third finger of memory. Engraving available on request.', 4, '2026-10-12T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), '/media/jewelry/ring-signet.jpg', 'Séverine Signet — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), '/media/jewelry/ring-signet-stone.jpg', 'Séverine Signet — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), '/media/jewelry/ring-gold-stack.jpg', 'Séverine Signet — view 3', 2);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), 'Size', '48', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='48'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='48'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), 'Size', '50', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='50'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='50'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), 'Size', '52', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='52'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='52'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), 'Size', '54', 0, 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='54'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='54'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), 'Size', '56', 0, 4);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='56'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='severine-signet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='severine-signet') AND value='56'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Céleste Eternity Ring', 'celeste-eternity-ring', 'RM-RING-ETR-06',
    (SELECT id FROM categories WHERE slug='rings'),
    (SELECT id FROM brands WHERE slug='maison-lumiere'),
    'The signature collection', 'Sixteen stones in a half-eternity, quiet as moonlight.', 'Sixteen stones in a half-eternity line. Quiet as moonlight on water; engineered to sit flush against a solitaire.', 'Platinum · 16 diamonds', '[{"label":"Metal","value":"Platinum 950"},{"label":"Stones","value":"16 brilliant-cut diamonds"},{"label":"Band width","value":"2.6 mm"}]',
    9800000, 8400000, '2026-12-06T18:04:11Z', '2026-12-14T18:04:11Z',
    'Ring sizes follow the EU standard. Between sizes? Take the larger one.',
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 0, '0', 0,
    'Céleste Eternity Ring | GIRLY GOOSE', 'Sixteen stones in a half-eternity, quiet as moonlight.', 5, '2026-10-13T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), '/media/jewelry/ring-bands.jpg', 'Céleste Eternity Ring — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), '/media/jewelry/ring-glow.jpg', 'Céleste Eternity Ring — view 2', 1);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), 'Size', '48', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='48'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='48'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), 'Size', '50', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='50'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='50'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), 'Size', '52', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='52'), 4, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='52'), 4, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), 'Size', '54', 0, 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='54'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='54'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), 'Size', '56', 0, 4);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='56'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='celeste-eternity-ring'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='celeste-eternity-ring') AND value='56'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Ligne Drop Earrings', 'ligne-drop-earrings', 'RM-EAR-DRP-07',
    (SELECT id FROM categories WHERE slug='earrings'),
    (SELECT id FROM brands WHERE slug='ramisa-atelier'),
    'The signature collection', 'Two pear-cut halos of light on a single drawn line.', 'Pear-cut diamonds, each framed in a halo of brilliant sisters, suspended from a single drawn line of white gold. They move when you do — a small theatre, every evening.', '18k white gold · Pear-cut diamond halos', '[{"label":"Metal","value":"18k white gold"},{"label":"Stones","value":"Pear-cut diamond halos, 1.4 ct/pair"},{"label":"Drop","value":"38 mm"},{"label":"Backs","value":"Alpa butterfly"}]',
    16800000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 1, 0, '0', 0,
    'Ligne Drop Earrings | GIRLY GOOSE', 'Two pear-cut halos of light on a single drawn line.', 6, '2026-10-14T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='ligne-drop-earrings'), '/media/jewelry/earrings-pearl-drop.jpg', 'Ligne Drop Earrings — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='ligne-drop-earrings'), '/media/jewelry/earrings-gold-pearl.jpg', 'Ligne Drop Earrings — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='ligne-drop-earrings'), '/media/jewelry/earrings-gold.jpg', 'Ligne Drop Earrings — view 3', 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='ligne-drop-earrings'), NULL, 4, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='ligne-drop-earrings'), NULL, 4, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Stella Studs', 'stella-studs', 'RM-EAR-STD-08',
    (SELECT id FROM categories WHERE slug='earrings'),
    (SELECT id FROM brands WHERE slug='maison-lumiere'),
    'Everyday brilliance', 'The first pair of lights. A brilliant cut, six claws, nothing more.', 'The first pair of lights. A brilliant cut held by six claws and nothing more — the piece most of our clients never take off.', '18k white gold · Brilliant-cut diamonds', '[{"label":"Metal","value":"18k white gold"},{"label":"Stones","value":"Brilliant-cut diamonds, 0.5 ct/pair"},{"label":"Backs","value":"Screw"}]',
    6400000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 1, '0', 0,
    'Stella Studs | GIRLY GOOSE', 'The first pair of lights. A brilliant cut, six claws, nothing more.', 7, '2026-10-15T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='stella-studs'), '/media/jewelry/earrings-studs.jpg', 'Stella Studs — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='stella-studs'), '/media/jewelry/earrings-marquise.jpg', 'Stella Studs — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='stella-studs'), '/media/jewelry/earrings-emerald.jpg', 'Stella Studs — view 3', 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='stella-studs'), NULL, 8, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='stella-studs'), NULL, 8, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Minuet Hoops', 'minuet-hoops', 'RM-EAR-HOP-09',
    (SELECT id FROM categories WHERE slug='earrings'),
    (SELECT id FROM brands WHERE slug='atelier-nocturne'),
    'Everyday brilliance', 'High-polish gold hoops that turn on their own axis.', 'High-polish gold hoops, weighted to turn slowly on their own axis. Soundless choreography.', '18k gold', '[{"label":"Metal","value":"18k gold"},{"label":"Diameter","value":"22 mm / 16 mm pair"},{"label":"Weight","value":"4.1 g"}]',
    4200000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 1, '0', 0,
    'Minuet Hoops | GIRLY GOOSE', 'High-polish gold hoops that turn on their own axis.', 8, '2026-10-16T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='minuet-hoops'), '/media/jewelry/earrings-gold.jpg', 'Minuet Hoops — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='minuet-hoops'), '/media/jewelry/earrings-studs.jpg', 'Minuet Hoops — view 2', 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='minuet-hoops'), NULL, 6, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='minuet-hoops'), NULL, 6, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Rivière Pear Pendant', 'lumiere-pendant', 'RM-NCK-PEN-10',
    (SELECT id FROM categories WHERE slug='necklaces'),
    (SELECT id FROM brands WHERE slug='ramisa-atelier'),
    'The signature collection', 'A pear-cut diamond framed in brilliance. The house pendant.', 'A pear-cut diamond framed in a halo of brilliance, hung on a rivière of graduated stones. The pendant our founder sketched first and still wears every evening. Chain adjusts 40–45 cm.', '18k white gold · Pear-cut diamond halo', '[{"label":"Metal","value":"18k white gold"},{"label":"Centre stone","value":"Pear-cut diamond, 1.0 ct"},{"label":"Halo","value":"Brilliant-cut frame"},{"label":"Chain","value":"Adjustable 40–45 cm"}]',
    13500000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 1, 0, '0', 0,
    'Rivière Pear Pendant | GIRLY GOOSE', 'A pear-cut diamond framed in brilliance. The house pendant.', 9, '2026-10-17T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='lumiere-pendant'), '/media/jewelry/necklace-wood.jpg', 'Rivière Pear Pendant — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='lumiere-pendant'), '/media/jewelry/necklace-pendant.jpg', 'Rivière Pear Pendant — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='lumiere-pendant'), '/media/jewelry/necklace-pearls.jpg', 'Rivière Pear Pendant — view 3', 2);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='lumiere-pendant'), '/media/jewelry/necklace-model.jpg', 'Rivière Pear Pendant — view 4', 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='lumiere-pendant'), NULL, 5, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='lumiere-pendant'), NULL, 5, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Rivière Necklace', 'chaine-doree', 'RM-NCK-CHN-11',
    (SELECT id FROM categories WHERE slug='necklaces'),
    (SELECT id FROM brands WHERE slug='atelier-nocturne'),
    'The signature collection', 'A river of graduated brilliance, ending in a pear-shaped drop.', 'A rivière of graduated brilliant-cut stones flowing to a single pear-shaped drop. Worn at the collarbone it is restraint; against black it is a statement.', '18k white gold · Graduated brilliant rivière', '[{"label":"Metal","value":"18k white gold"},{"label":"Stones","value":"Graduated brilliants, 4.2 ct"},{"label":"Drop","value":"Pear-cut, 0.9 ct"},{"label":"Length","value":"42 cm"}]',
    15600000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 0, '0', 0,
    'Rivière Necklace | GIRLY GOOSE', 'A river of graduated brilliance, ending in a pear-shaped drop.', 10, '2026-10-18T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='chaine-doree'), '/media/jewelry/necklace-pearls.jpg', 'Rivière Necklace — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='chaine-doree'), '/media/jewelry/necklace-model.jpg', 'Rivière Necklace — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='chaine-doree'), '/media/jewelry/necklace-layered.jpg', 'Rivière Necklace — view 3', 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='chaine-doree'), NULL, 4, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='chaine-doree'), NULL, 4, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'The Bridal Parure', 'the-bridal-parure', 'RM-SET-PAR-12',
    (SELECT id FROM categories WHERE slug='necklaces'),
    (SELECT id FROM brands WHERE slug='ramisa-atelier'),
    'The signature collection', 'The necklace and the earrings, made for one another.', 'The complete parure — the graduated rivière with its pear-shaped drop, and the pear-halo earrings it was drawn alongside. Presented in one case, made for one day and every anniversary after.', '18k white gold · Necklace & earrings, 6.8 ct total', '[{"label":"Metal","value":"18k white gold"},{"label":"Necklace","value":"Graduated rivière + pear drop"},{"label":"Earrings","value":"Pear-cut halos, 1.4 ct/pair"},{"label":"Total","value":"6.8 ct"},{"label":"Case","value":"GIRLY GOOSE lacquered case included"}]',
    28500000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 1, 1, '0', 0,
    'The Bridal Parure | GIRLY GOOSE', 'The necklace and the earrings, made for one another.', 11, '2026-10-19T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='the-bridal-parure'), '/media/jewelry/necklace-pearls-silk.jpg', 'The Bridal Parure — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='the-bridal-parure'), '/media/jewelry/parure-bridal.jpg', 'The Bridal Parure — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='the-bridal-parure'), '/media/jewelry/earrings-pearl-drop.jpg', 'The Bridal Parure — view 3', 2);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='the-bridal-parure'), '/media/jewelry/necklace-pearls.jpg', 'The Bridal Parure — view 4', 3);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='the-bridal-parure'), NULL, 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='the-bridal-parure'), NULL, 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Ondine Cuff', 'ondine-cuff', 'RM-BGL-CUF-13',
    (SELECT id FROM categories WHERE slug='bangles-bracelets'),
    (SELECT id FROM brands WHERE slug='atelier-nocturne'),
    'Sculptures of light', 'A wide cuff of warm gold, curved to the wrist like a wave.', 'A wide cuff of warm gold, curved to the wrist like a wave. Forged from a single billet — there is no seam, and no wrong angle.', '18k gold, high polish', '[{"label":"Metal","value":"18k gold"},{"label":"Width","value":"14 mm"},{"label":"Interior","value":"Oval, 60 × 52 mm"}]',
    11200000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 0, '0', 0,
    'Ondine Cuff | GIRLY GOOSE', 'A wide cuff of warm gold, curved to the wrist like a wave.', 12, '2026-10-20T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), '/media/jewelry/cuff-turquoise.jpg', 'Ondine Cuff — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), '/media/jewelry/bangle-diamond.jpg', 'Ondine Cuff — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), '/media/jewelry/bangles-gold.jpg', 'Ondine Cuff — view 3', 2);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), 'Size', 'S', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='ondine-cuff') AND value='S'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='ondine-cuff') AND value='S'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), 'Size', 'M', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='ondine-cuff') AND value='M'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='ondine-cuff') AND value='M'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), 'Size', 'L', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='ondine-cuff') AND value='L'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='ondine-cuff'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='ondine-cuff') AND value='L'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Bangle Svelte', 'bangle-svelte', 'RM-BGL-SVL-14',
    (SELECT id FROM categories WHERE slug='bangles-bracelets'),
    (SELECT id FROM brands WHERE slug='ramisa-atelier'),
    'Everyday brilliance', 'The thinnest thing we make that still catches the whole room.', 'The thinnest thing we make that still catches the whole room. A 3 mm mirror-polished oval bangle, weighted to sit exactly where it should.', 'Platinum, mirror polish', '[{"label":"Metal","value":"Platinum 950"},{"label":"Width","value":"3 mm"},{"label":"Interior","value":"Oval, 62 × 54 mm"}]',
    6800000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 1, '0', 0,
    'Bangle Svelte | GIRLY GOOSE', 'The thinnest thing we make that still catches the whole room.', 13, '2026-10-21T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), '/media/jewelry/bangle-diamond.jpg', 'Bangle Svelte — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), '/media/jewelry/cuff-turquoise.jpg', 'Bangle Svelte — view 2', 1);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), 'Size', 'S', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='bangle-svelte') AND value='S'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='bangle-svelte') AND value='S'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), 'Size', 'M', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='bangle-svelte') AND value='M'), 4, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='bangle-svelte') AND value='M'), 4, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), 'Size', 'L', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='bangle-svelte') AND value='L'), 3, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='bangle-svelte'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='bangle-svelte') AND value='L'), 3, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Rivière Tennis Bracelet', 'riviere-tennis-bracelet', 'RM-BRC-TEN-15',
    (SELECT id FROM categories WHERE slug='bangles-bracelets'),
    (SELECT id FROM brands WHERE slug='maison-lumiere'),
    'The signature collection', 'Forty-one stones in one unbroken river of light.', 'Forty-one stones in one unbroken river of light, each set by hand so the line never breaks. The clasp is invisible — wear it and look for it, you will not find it.', 'Platinum · 41 brilliant-cut diamonds', '[{"label":"Metal","value":"Platinum 950"},{"label":"Stones","value":"41 brilliant-cut diamonds, 3.2 ct"},{"label":"Length","value":"17.5 cm"}]',
    18900000, 16200000, '2026-12-06T18:04:11Z', '2026-12-14T18:04:11Z',
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 1, 0, '0', 0,
    'Rivière Tennis Bracelet | GIRLY GOOSE', 'Forty-one stones in one unbroken river of light.', 14, '2026-10-22T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), '/media/jewelry/bracelet-tennis.jpg', 'Rivière Tennis Bracelet — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), '/media/jewelry/bracelet-gold.jpg', 'Rivière Tennis Bracelet — view 2', 1);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), '/media/jewelry/bangle-diamond.jpg', 'Rivière Tennis Bracelet — view 3', 2);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), 'Size', 'S', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-tennis-bracelet') AND value='S'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-tennis-bracelet') AND value='S'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), 'Size', 'M', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-tennis-bracelet') AND value='M'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-tennis-bracelet') AND value='M'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), 'Size', 'L', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-tennis-bracelet') AND value='L'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-tennis-bracelet') AND value='L'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    'Rivière, Gold', 'riviere-gold-tennis', 'RM-BRC-TEN-16',
    (SELECT id FROM categories WHERE slug='bangles-bracelets'),
    (SELECT id FROM brands WHERE slug='atelier-nocturne'),
    'Sculptures of light', 'The river of light, poured in champagne gold.', 'The river of light, poured in champagne gold. Darker, warmer, and made for candlelit rooms.', '18k champagne gold · 41 diamonds', '[{"label":"Metal","value":"18k champagne gold"},{"label":"Stones","value":"41 brilliant-cut diamonds, 3.2 ct"},{"label":"Length","value":"17.5 cm"}]',
    21500000, null, NULL, NULL,
    NULL,
    'Complimentary insured delivery inside Bangladesh. Signature on receipt.',
    'Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.',
    'published', 0, 0, '0', 0,
    'Rivière, Gold | GIRLY GOOSE', 'The river of light, poured in champagne gold.', 15, '2026-10-23T18:04:11Z');
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), '/media/jewelry/bracelet-gold.jpg', 'Rivière, Gold — view 1', 0);
INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), '/media/jewelry/bracelet-tennis.jpg', 'Rivière, Gold — view 2', 1);
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), 'Size', 'S', 0, 0);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-gold-tennis') AND value='S'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-gold-tennis') AND value='S'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), 'Size', 'M', 0, 1);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-gold-tennis') AND value='M'), 2, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-gold-tennis') AND value='M'), 2, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), 'Size', 'L', 0, 2);
INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-gold-tennis') AND value='L'), 1, 2);
INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug='riviere-gold-tennis'), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug='riviere-gold-tennis') AND value='L'), 1, 'restock', 'Opening stock', 'admin@ramisa.com', '2026-10-10T18:04:11Z');
-- blog cleanup (re-seedable)
DELETE FROM blog_posts;
-- popular overrides (Phase 11)
UPDATE products SET is_popular = 1 WHERE slug IN ('eclat-solitaire', 'ligne-drop-earrings');
-- 5 · coupons + delivery zones
INSERT INTO coupons (code, type, value, min_purchase, max_uses, max_uses_per_user, starts_at, expires_at, is_active) VALUES
  ('WELCOME10', 'percent', 10, 2000000, 1000, 1, '2026-11-07T18:04:11Z', '2027-06-05T18:04:11Z', 1),
  ('FIRSTLIGHT', 'fixed', 500000, 5000000, 500, 1, '2026-11-07T18:04:11Z', '2027-06-05T18:04:11Z', 1),
  ('PRIVATEVIEW', 'free_shipping', 0, 10000000, NULL, 2, '2026-11-07T18:04:11Z', '2027-12-07T18:04:11Z', 1);
INSERT INTO delivery_zones (name, districts, charge, eta_days, is_active, sort_order) VALUES
  ('Inside Dhaka', '["Dhaka"]', 7000, '1-2', 1, 0),
  ('Dhaka Sub-urban', '["Gazipur","Narayanganj","Narsingdi","Savar","Keraniganj"]', 12000, '2-3', 1, 1),
  ('Outside Dhaka', '[]', 15000, '3-5', 1, 2);
INSERT INTO delivery_methods (name, charge_delta, eta_days, is_active, sort_order) VALUES
  ('Standard courier', 0, NULL, 1, 0),
  ('Express (Dhaka same-day)', 8000, '0-1', 1, 1);
-- 6 · CMS content
INSERT INTO banners (title, eyebrow, image, image_mobile, link_label, link_href, placement, tone, sort_order, status) VALUES ('The signature collection', 'GIRLY GOOSE  /  New chapter', '/media/jewelry/necklace-pearls.jpg', '/media/jewelry/necklace-wood.jpg', 'Enter the collection', '/collections?collection=The%20signature%20collection', 'home_hero', 'dark', 0, 'published');
INSERT INTO banners (title, eyebrow, image, image_mobile, link_label, link_href, placement, tone, sort_order, status) VALUES ('The bridal parure', 'GIRLY GOOSE  /  High jewelry', '/media/jewelry/necklace-model.jpg', '/media/jewelry/parure-bridal.jpg', 'Discover', '/products/the-bridal-parure', 'home_hero', 'dark', 1, 'published');
INSERT INTO banners (title, eyebrow, image, image_mobile, link_label, link_href, placement, tone, sort_order, status) VALUES ('Everyday brilliance', 'GIRLY GOOSE  /  Essentials', '/media/jewelry/earrings-marquise.jpg', NULL, 'Explore essentials', '/collections?category=earrings', 'home_hero', 'dark', 2, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'hero', NULL, 'Where light becomes eternal.', 'Exceptional stones. Singular expressions. Jewelry for the stories only you can tell.', 'Enter the collection', '/collections',
    NULL, '{"eyebrow":"GIRLY GOOSE  /  The signature collection","timeline":[{"at":0,"headline":"Where light becomes eternal.","support":"Exceptional stones. Singular expressions.","foot":"01 — The encounter"},{"at":0.35,"headline":"Cut over fourteen days.","support":"Each facet placed by hand. Each angle argued over.","foot":"02 — The making"},{"at":0.72,"headline":"Made for the stories only you can tell.","support":"The signature collection, and everything after.","foot":"03 — The invitation"}],"images":["/media/jewelry/necklace-pearls.jpg","/media/jewelry/necklace-wood.jpg","/media/jewelry/necklace-model.jpg"],"video":"/media/campaign/hero.mp4","poster":"/media/jewelry/necklace-pearls.jpg"}', NULL, 'dark', 0, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'marquee', NULL, NULL, NULL, NULL, NULL,
    NULL, '{"message":"PRECIOUS BY NATURE.   /   PERSONAL BY DESIGN.   /   ","speed":40}', NULL, 'dark', 1, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'collection', 'The signature collection', 'Objects of desire.', NULL, 'View all jewelry', '/collections',
    NULL, '{"source":"featured","limit":3,"columns":3}', NULL, 'dark', 2, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'editorial', '01 / The art of the exceptional', 'Not simply worn.
Remembered.', 'A dialogue between light and form. Each piece is a quiet expression of individuality — made to hold a meaning that is entirely your own.', 'Explore our world', '/pages/about',
    'image-left', NULL, '/media/jewelry/necklace-pearls-silk.jpg', 'dark', 3, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'new_arrivals', 'Just arrived', 'New arrivals.', NULL, 'See everything new', '/collections?sort=newest',
    NULL, '{"source":"new","limit":4,"columns":4}', NULL, 'dark', 4, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'craft', 'The hand behind the light', 'A devotion
to detail.', 'From the first sketch to the final polish, our design language celebrates the meeting of human touch and extraordinary material.', 'Inside the atelier', '/pages/about',
    NULL, NULL, '/media/jewelry/craft-polish.jpg', 'dark', 5, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'flash_sale', 'A brief hour of light', 'The flash atelier.', 'Selected pieces at closing prices until the hour turns.', NULL, NULL,
    NULL, '{"source":"on_sale","limit":3,"columns":3}', NULL, 'dark', 6, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'editorial', '02 / Nocturne', 'Made
for after dark.', 'Black velvet, white gold, stones set at dawn angles. The Nocturne chapter begins when the city does.', 'Enter the chapter', '/collections?category=earrings',
    'image-right', NULL, '/media/jewelry/earrings-marquise.jpg', 'dark', 7, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'best_sellers', 'Most chosen', 'Best sellers.', NULL, NULL, NULL,
    NULL, '{"source":"best_sellers","limit":3,"columns":3}', NULL, 'dark', 8, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'editorial', '03 / The private view', 'Join something rare.', 'One email a month. New chapters first, and a closer look inside the atelier.', '', '',
    'full-bleed', NULL, '/media/jewelry/necklace-model.jpg', 'dark', 9, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'testimonials', NULL, NULL, NULL, NULL, NULL,
    NULL, '{}', NULL, 'dark', 10, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'brands', 'The houses of GIRLY GOOSE', 'Three houses, one standard.', NULL, NULL, NULL,
    NULL, NULL, NULL, 'dark', 11, 'published');
INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    'newsletter', 'The private view', 'Be part of
something rare.', 'New collections, intimate stories and a closer look at the world of GIRLY GOOSE.', NULL, NULL,
    NULL, NULL, NULL, 'dark', 12, 'published');
INSERT INTO nav_items (menu, label, href, sort_order) VALUES ('header', 'Collections', '/collections', 0),
  ('header', 'Rings', '/collections?category=rings', 1),
  ('header', 'Earrings', '/collections?category=earrings', 2),
  ('header', 'Necklaces', '/collections?category=necklaces', 3),
  ('header', 'Bangles & bracelets', '/collections?category=bangles-bracelets', 4),
  ('header', 'Our world', '/pages/about', 5),
  ('footer_col1', 'All jewelry', '/collections', 0),
  ('footer_col1', 'New arrivals', '/collections?sort=newest', 1),
  ('footer_col1', 'On sale', '/collections?on_sale=1', 2),
  ('footer_col1', 'Our world', '/pages/about', 3),
  ('footer_col2', 'Contact us', '/pages/contact', 0),
  ('footer_col2', 'FAQs', '/pages/faq', 1),
  ('footer_col2', 'Shipping & returns', '/pages/shipping-returns', 2),
  ('footer_col2', 'Care guide', '/pages/care-guide', 3),
  ('footer_col3', 'Instagram ↗', 'https://instagram.com/ramisa', 0),
  ('footer_col3', 'Facebook ↗', 'https://facebook.com/ramisa', 1),
  ('footer_col3', 'The private view', '/#newsletter', 2);
INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES ('about', 'Our world', '[{"type":"lede","text":"GIRLY GOOSE began with a single sketch and a conviction: jewelry should hold a meaning that is entirely your own."},{"type":"h2","text":"The house"},{"type":"p","text":"Founded in Dhaka, GIRLY GOOSE is a jewelry house built around one idea — exceptional stones, singular expressions. Every piece is designed here, prototyped here, and finished by hand in our Banani atelier."},{"type":"p","text":"We do not chase seasons. We cut over fourteen days, argue over every angle, and set stones at dawn angles so they catch fire at every hour."},{"type":"h2","text":"The making"},{"type":"p","text":"From the first sketch to the final polish, our design language celebrates the meeting of human touch and extraordinary material. A sculptural setting, hand-polished to reveal the natural brilliance of the stone — nothing louder than that."},{"type":"h2","text":"The promise"},{"type":"list","items":["Hand-finished in our own atelier","Certified stones, documented origin","Lifetime professional cleaning","Complimentary insured delivery inside Bangladesh"]},{"type":"image","src":"/media/jewelry/craft-bench.jpg","alt":"Inside the GIRLY GOOSE atelier"},{"type":"p","text":"Come and meet us in Banani, or write to concierge@girlygoose.com.bd — a person will answer."}]', 'Our world | GIRLY GOOSE', 'GIRLY GOOSE — Our world', 'published', '2026-12-07T18:04:11Z');
INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES ('contact', 'Contact us', '[{"type":"lede","text":"A person will answer — not a ticket queue."},{"type":"h2","text":"Client concierge"},{"type":"contact","email":"concierge@girlygoose.com.bd","phone":"+880 1710-000000","hours":"Saturday–Thursday, 10:00–19:00 (GMT+6)"},{"type":"h2","text":"The atelier"},{"type":"p","text":"House 42, Road 11, Banani, Dhaka 1213, Bangladesh. Private appointments are available outside opening hours on request."},{"type":"h2","text":"Write to us"},{"type":"form"}]', 'Contact us | GIRLY GOOSE', 'GIRLY GOOSE — Contact us', 'published', '2026-12-07T18:04:11Z');
INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES ('faq', 'Frequently asked questions', '[{"type":"qa","q":"Do you offer Cash on Delivery?","a":"Yes — COD is available everywhere we deliver inside Bangladesh. Online payments via bKash, Nagad and Rocket are verified server-side before dispatch."},{"type":"qa","q":"How long does delivery take?","a":"Inside Dhaka 1–2 days, Dhaka sub-urban 2–3 days, outside Dhaka 3–5 days. Every parcel is insured and requires a signature."},{"type":"qa","q":"Can I return a piece?","a":"Yes. Unworn pieces in original condition can be returned within 7 days of delivery. Engraved or resized pieces are final sale. See the full return policy."},{"type":"qa","q":"Are the diamonds certified?","a":"Every stone above 0.3 ct ships with its certificate and documented origin."},{"type":"qa","q":"Do you resize rings?","a":"The first resize is complimentary within 30 days of delivery."},{"type":"qa","q":"How do I care for my jewelry?","a":"Store pieces dry and apart, wipe with the enclosed cloth, and bring them to us twice a year for professional cleaning — on us."}]', 'Frequently asked questions | GIRLY GOOSE', 'GIRLY GOOSE — Frequently asked questions', 'published', '2026-12-07T18:04:11Z');
INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES ('privacy', 'Privacy policy', '[{"type":"lede","text":"We collect the minimum we need to deliver exceptional pieces, and we protect it accordingly."},{"type":"h2","text":"What we collect"},{"type":"list","items":["Account details you provide (name, email, phone, addresses)","Order and payment metadata (we never store card numbers or payment passwords)","Device and usage data needed to keep the site secure"]},{"type":"h2","text":"How we use it"},{"type":"p","text":"To fulfil orders, provide client care, prevent fraud, and — only with consent — to send The Private View newsletter. We do not sell personal data."},{"type":"h2","text":"Your rights"},{"type":"p","text":"You may request a copy, correction or deletion of your data at any time via concierge@girlygoose.com.bd. Review applicable Bangladesh e-commerce and privacy requirements before launch."},{"type":"p","text":"This template is provided for demonstration — have it reviewed by counsel before go-live."}]', 'Privacy policy | GIRLY GOOSE', 'GIRLY GOOSE — Privacy policy', 'published', '2026-12-07T18:04:11Z');
INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES ('terms', 'Terms & conditions', '[{"type":"lede","text":"The terms that govern your use of girlygoose.com.bd and your purchases from us."},{"type":"h2","text":"Orders"},{"type":"p","text":"All prices are in Bangladeshi Taka (৳). An order is accepted when we confirm it; we may decline an order if stock or payment verification fails. Prices and stock are re-validated on the server at the moment you place the order."},{"type":"h2","text":"Payments"},{"type":"p","text":"We accept Cash on Delivery, and bKash / Nagad / Rocket transfers verified by our team before dispatch. Manual transaction IDs are cross-checked against the merchant statement."},{"type":"h2","text":"Liability"},{"type":"p","text":"Nothing here excludes liability that cannot be excluded under Bangladeshi law. This template is provided for demonstration — have it reviewed by counsel before go-live."}]', 'Terms & conditions | GIRLY GOOSE', 'GIRLY GOOSE — Terms & conditions', 'published', '2026-12-07T18:04:11Z');
INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES ('shipping-returns', 'Shipping & returns', '[{"type":"lede","text":"Complimentary insured delivery inside Bangladesh. Returns handled like humans."},{"type":"h2","text":"Delivery"},{"type":"list","items":["Inside Dhaka: 1–2 days — ৳70","Dhaka sub-urban: 2–3 days — ৳120","Outside Dhaka: 3–5 days — ৳150","Signature on receipt; parcels are insured in full"]},{"type":"h2","text":"Returns"},{"type":"p","text":"Unworn pieces in original condition with certificates may be returned within 7 days of delivery. Engraved, resized or made-to-order pieces are final sale. Refunds are issued to the original payment method; COD refunds are settled by bKash/Nagad transfer."},{"type":"h2","text":"Failed delivery"},{"type":"p","text":"If a courier cannot deliver after three attempts, the parcel returns to us and we contact you to re-ship or refund."}]', 'Shipping & returns | GIRLY GOOSE', 'GIRLY GOOSE — Shipping & returns', 'published', '2026-12-07T18:04:11Z');
INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES ('care-guide', 'Care guide', '[{"type":"lede","text":"Exceptional material, treated properly, outlives us all."},{"type":"h2","text":"Everyday"},{"type":"list","items":["Put jewelry on last — after perfume, after dressing","Remove before swimming, gym, or sleep","Wipe with the enclosed cloth after wear"]},{"type":"h2","text":"Storage"},{"type":"p","text":"Store dry, away from other pieces — diamond touches diamond and both lose. The GIRLY GOOSE case is designed for exactly this."},{"type":"h2","text":"Service"},{"type":"p","text":"Professional cleaning twice a year, on us, forever. Prong checks and re-polishing at cost."}]', 'Care guide | GIRLY GOOSE', 'GIRLY GOOSE — Care guide', 'published', '2026-12-07T18:04:11Z');
INSERT INTO testimonials (quotation, name, is_verified_purchase, status, sort_order) VALUES ('The stone disappears into the setting — I looked at it for an hour the night it arrived.', 'Farhana K., Dhaka', 1, 'published', 0);
INSERT INTO testimonials (quotation, name, is_verified_purchase, status, sort_order) VALUES ('They argued with me about an angle for two weeks. They were right. It is the best thing I own.', 'Tanvir A., Chattogram', 1, 'published', 1);
INSERT INTO testimonials (quotation, name, is_verified_purchase, status, sort_order) VALUES ('Delivered insured, in that case, with a handwritten card. Nothing about it felt ordinary.', 'Nusrat J., Sylhet', 1, 'published', 2);
-- 7 · demo orders + reviews
INSERT INTO orders (order_number, user_id, email, phone, full_name, district, city, area, address_line, subtotal, shipping_total, grand_total, shipping_method, courier_name, tracking_number, status, payment_status, created_at, updated_at) VALUES (
    'RM-261111-1000', (SELECT id FROM users WHERE email='client@example.com'),
    'client@example.com', '+8801755500000', 'Ayesha Rahman', 'Dhaka', 'Dhaka', '—', 'Demo address — seeded',
    30900000, 7000, 30907000, 'Inside Dhaka', 'Steadfast', NULL,
    'delivered', 'paid', '2026-11-11T18:04:11Z', '2026-11-11T18:04:11Z');
INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261111-1000'), (SELECT id FROM products WHERE slug='eclat-solitaire'), 'Éclat Solitaire', 'Size 52', 'RM-RING-SOL-01', '/media/jewelry/ring-solitaire.jpg', 24500000, 1, 24500000);
INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261111-1000'), (SELECT id FROM products WHERE slug='stella-studs'), 'Stella Studs', 'Pair', 'RM-EAR-STD-08', '/media/jewelry/earrings-studs.jpg', 6400000, 1, 6400000);
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261111-1000'), 'pending', 'Order placed', 'admin@ramisa.com', '2026-11-09T18:04:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261111-1000'), 'confirmed', 'Payment verified', 'admin@ramisa.com', '2026-11-10T03:40:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261111-1000'), 'processing', 'In the atelier', 'admin@ramisa.com', '2026-11-10T13:16:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261111-1000'), 'shipped', 'Handed to Steadfast', 'admin@ramisa.com', '2026-11-10T22:52:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261111-1000'), 'delivered', 'Delivered & signed', 'admin@ramisa.com', '2026-11-11T08:28:11Z');
INSERT INTO payments (order_id, method, amount, status, transaction_id, sender_number, verified_at, verified_by, created_at) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261111-1000'), 'bkash', 30907000, 'verified', 'BK8H2K91LM', '+8801755500000', '2026-11-11T20:28:11Z', 'admin@ramisa.com', '2026-11-11T18:04:11Z');
INSERT INTO shipments (order_id, courier_name, tracking_number, status, delivery_fee, shipped_at, delivered_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261111-1000'), 'Steadfast', 'STF100599', 'delivered', 7000, '2026-11-12T18:04:11Z', '2026-11-13T18:04:11Z');
INSERT INTO orders (order_number, user_id, email, phone, full_name, district, city, area, address_line, subtotal, shipping_total, grand_total, shipping_method, courier_name, tracking_number, status, payment_status, created_at, updated_at) VALUES (
    'RM-261119-1001', NULL,
    'ishrat@example.com', '+8801811999001', 'Ishrat Sultana', 'Sylhet', 'Sylhet', '—', 'Demo address — seeded',
    16800000, 15000, 16815000, 'Outside Dhaka', 'Steadfast', NULL,
    'completed', 'paid', '2026-11-19T18:04:11Z', '2026-11-19T18:04:11Z');
INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261119-1001'), (SELECT id FROM products WHERE slug='ligne-drop-earrings'), 'Ligne Drop Earrings', 'Pair', 'RM-EAR-DRP-07', '/media/jewelry/earrings-pearl-drop.jpg', 16800000, 1, 16800000);
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261119-1001'), 'pending', 'Order placed', 'admin@ramisa.com', '2026-11-17T18:04:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261119-1001'), 'confirmed', 'Payment verified', 'admin@ramisa.com', '2026-11-18T03:40:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261119-1001'), 'processing', 'In the atelier', 'admin@ramisa.com', '2026-11-18T13:16:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261119-1001'), 'shipped', 'Handed to Steadfast', 'admin@ramisa.com', '2026-11-18T22:52:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261119-1001'), 'completed', 'Delivered & signed', 'admin@ramisa.com', '2026-11-19T08:28:11Z');
INSERT INTO payments (order_id, method, amount, status, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261119-1001'), 'cod', 16815000, 'verified', '2026-11-19T18:04:11Z');
INSERT INTO shipments (order_id, courier_name, tracking_number, status, delivery_fee, shipped_at, delivered_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261119-1001'), 'Steadfast', 'STF100599', 'delivered', 15000, '2026-11-20T18:04:11Z', '2026-11-21T18:04:11Z');
INSERT INTO orders (order_number, user_id, email, phone, full_name, district, city, area, address_line, subtotal, shipping_total, grand_total, shipping_method, courier_name, tracking_number, status, payment_status, created_at, updated_at) VALUES (
    'RM-261125-1002', NULL,
    'rezwan@example.com', '+8801913777002', 'Rezwan Chowdhury', 'Dhaka', 'Dhaka', '—', 'Demo address — seeded',
    21900000, 7000, 21907000, 'Inside Dhaka', 'Steadfast', 'STF2248119',
    'shipped', 'paid', '2026-11-25T18:04:11Z', '2026-11-25T18:04:11Z');
INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261125-1002'), (SELECT id FROM products WHERE slug='lumiere-pendant'), 'Rivière Pear Pendant', 'One size', 'RM-NCK-PEN-10', '/media/jewelry/necklace-wood.jpg', 13500000, 1, 13500000);
INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261125-1002'), (SELECT id FROM products WHERE slug='celeste-eternity-ring'), 'Céleste Eternity Ring', 'Size 50', 'RM-RING-ETR-06', '/media/jewelry/ring-bands.jpg', 8400000, 1, 8400000);
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261125-1002'), 'pending', 'Order placed', 'admin@ramisa.com', '2026-11-23T18:04:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261125-1002'), 'shipped', 'Status updated', 'admin@ramisa.com', '2026-11-24T03:40:11Z');
INSERT INTO payments (order_id, method, amount, status, transaction_id, sender_number, verified_at, verified_by, created_at) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261125-1002'), 'nagad', 21907000, 'verified', 'NG77QX0421', '+8801913777002', '2026-11-25T20:28:11Z', 'admin@ramisa.com', '2026-11-25T18:04:11Z');
INSERT INTO shipments (order_id, courier_name, tracking_number, status, delivery_fee, shipped_at, delivered_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261125-1002'), 'Steadfast', 'STF2248119', 'in_transit', 7000, '2026-11-26T18:04:11Z', NULL);
INSERT INTO orders (order_number, user_id, email, phone, full_name, district, city, area, address_line, subtotal, shipping_total, grand_total, shipping_method, courier_name, tracking_number, status, payment_status, created_at, updated_at) VALUES (
    'RM-261201-1003', NULL,
    'mahin@example.com', '+8801611555003', 'Mahin Karim', 'Gazipur', 'Sylhet', '—', 'Demo address — seeded',
    11200000, 12000, 11212000, 'Dhaka Sub-urban', NULL, NULL,
    'processing', 'pending_verification', '2026-12-01T18:04:11Z', '2026-12-01T18:04:11Z');
INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261201-1003'), (SELECT id FROM products WHERE slug='ondine-cuff'), 'Ondine Cuff', 'M', 'RM-BGL-CUF-13', '/media/jewelry/cuff-turquoise.jpg', 11200000, 1, 11200000);
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261201-1003'), 'pending', 'Order placed', 'admin@ramisa.com', '2026-11-29T18:04:11Z');
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261201-1003'), 'processing', 'Status updated', 'admin@ramisa.com', '2026-11-30T03:40:11Z');
INSERT INTO payments (order_id, method, amount, status, transaction_id, sender_number, verified_at, verified_by, created_at) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261201-1003'), 'bkash', 11212000, 'pending_verification', 'BK45ZP8830', '+8801611555003', NULL, NULL, '2026-12-01T18:04:11Z');
INSERT INTO orders (order_number, user_id, email, phone, full_name, district, city, area, address_line, subtotal, shipping_total, grand_total, shipping_method, courier_name, tracking_number, status, payment_status, created_at, updated_at) VALUES (
    'RM-261205-1004', NULL,
    'sadia@example.com', '+8801521444004', 'Sadia Noor', 'Sylhet', 'Sylhet', '—', 'Demo address — seeded',
    16200000, 15000, 16215000, 'Outside Dhaka', NULL, NULL,
    'pending', 'unpaid', '2026-12-05T18:04:11Z', '2026-12-05T18:04:11Z');
INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number='RM-261205-1004'), (SELECT id FROM products WHERE slug='riviere-tennis-bracelet'), 'Rivière Tennis Bracelet', 'M', 'RM-BRC-TEN-15', '/media/jewelry/bracelet-tennis.jpg', 16200000, 1, 16200000);
INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261205-1004'), 'pending', 'Order placed', 'admin@ramisa.com', '2026-12-03T18:04:11Z');
INSERT INTO payments (order_id, method, amount, status, created_at) VALUES ((SELECT id FROM orders WHERE order_number='RM-261205-1004'), 'cod', 16215000, 'pending', '2026-12-05T18:04:11Z');
INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, is_verified_purchase, created_at) VALUES (
    (SELECT id FROM products WHERE slug='eclat-solitaire'), (SELECT id FROM users WHERE email='client@example.com'), 'Ayesha Rahman', 5, 'The stone disappears into the setting', 'I looked at it for an hour the night it arrived. The emerald cut holds the whole room''s light.', 'approved', 1, '2026-11-11T18:04:11Z');
INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, is_verified_purchase, created_at) VALUES (
    (SELECT id FROM products WHERE slug='lumiere-pendant'), NULL, 'Ishrat Sultana', 5, 'Everyday, exactly as promised', 'I have not taken it off since delivery. The adjustable chain is perfect.', 'approved', 1, '2026-11-20T18:04:11Z');
INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, is_verified_purchase, created_at) VALUES (
    (SELECT id FROM products WHERE slug='minuet-hoops'), NULL, 'Sadia Noor', 4, 'Weighted beautifully', 'They turn slowly on their own — exactly as described. Wish they came half a size larger.', 'approved', 0, '2026-12-04T18:04:11Z');
INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, is_verified_purchase, created_at) VALUES (
    (SELECT id FROM products WHERE slug='bangle-svelte'), NULL, 'Rezwan Chowdhury', 5, 'Thinnest thing that catches the room', 'The mirror polish is unreal. Bought the second as a gift.', 'pending', 1, '2026-12-06T18:04:11Z');
UPDATE products SET
  rating_avg = COALESCE((SELECT ROUND(AVG(rating), 2) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved'), 0),
  rating_count = (SELECT COUNT(*) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved');
INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, author, category, tags, status, published_at) VALUES (
    'Fourteen days, one stone', 'fourteen-days-one-stone', 'Why we cut slowly — and what fourteen days of polishing actually looks like inside the atelier.', '[{"type":"p","text":"Every GIRLY GOOSE stone is cut over fourteen days. Not because the machinery demands it — because the eye does. A facet that is half a degree off will never catch the evening light correctly, and the evening light is the whole point."},{"type":"h2","text":"The first seven days"},{"type":"p","text":"The first week belongs to geometry. Angles are argued over, sketched, discarded and redrawn. Nothing is set until the whole stone agrees to be set."},{"type":"list","items":["Day 1–3: geometry and argument","Day 4–9: cutting, resting, cutting again","Day 10–14: the fourteen polishings"]},{"type":"image","src":"/media/jewelry/craft-polish.jpg","alt":"Inside the GIRLY GOOSE atelier"},{"type":"quote","text":"A stone that is finished quickly is merely finished. A stone that is finished properly is finished forever."},{"type":"p","text":"The last seven days are polish, rest and polish again — fourteen polishings, one for each day, until the metal disappears and only light remains."}]', '/media/jewelry/stone-macro.jpg', 'GIRLY GOOSE Atelier', 'Craft', '["craft","diamonds"]', 'published', '2026-11-30T18:04:11Z');
INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, author, category, tags, status, published_at) VALUES (
    'The care and keeping of gold', 'care-and-keeping-of-gold', 'Gold is nearly immortal — but nearly is doing a lot of work in that sentence. Our guide to keeping it perfect.', '[{"type":"p","text":"Gold does not tarnish the way silver does, but it accumulates the world: hand cream, salt, the inside of pockets. A five-minute ritual once a month keeps it factory-new."},{"type":"h2","text":"The monthly ritual"},{"type":"list","items":["Warm water, one drop of unscented soap, a soft brush","Rinse, then dry with the enclosed cloth — never paper","Store dry and apart, in the case we built for exactly this"]},{"type":"p","text":"Twice a year, bring your pieces to us for professional cleaning and a prong check. On us, forever."}]', '/media/jewelry/goldsmith-bench.jpg', 'GIRLY GOOSE Atelier', 'Care', '["care","gold"]', 'published', '2026-11-30T18:04:11Z');
INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, author, category, tags, status, published_at) VALUES (
    'How to read a setting', 'how-to-read-a-setting', 'Prong, bezel, halo, tension — what each setting does to a stone''s light, and how to choose between them.', '[{"type":"p","text":"The setting is the architecture of a piece — it decides how much light reaches the stone and how the piece sits on the hand."},{"type":"h2","text":"Prong"},{"type":"p","text":"The most open setting: maximum light, maximum sparkle, minimum metal. Our sculptural four-prong holds the Éclat."},{"type":"h2","text":"Halo"},{"type":"p","text":"A frame of brilliant sisters around the centre stone — the Aurora''s halo is set at dawn angles so the ring catches fire at every hour."},{"type":"p","text":"When in doubt, come and try both. Hands disagree with catalogues."}]', '/media/jewelry/workshop-hands.jpg', 'GIRLY GOOSE Atelier', 'Guides', '["guides","settings"]', 'published', '2026-11-30T18:04:11Z');
INSERT INTO nav_items (menu, label, href, sort_order) VALUES ('header', 'Journal', '/blog', 6), ('footer_col1', 'Journal', '/blog', 4);
INSERT INTO newsletter_subscribers (email, source, created_at) VALUES ('listener@example.com', 'home_footer', '2026-11-28T18:04:11Z');
