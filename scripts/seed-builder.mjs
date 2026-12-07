#!/usr/bin/env node
/**
 * GIRLY GOOSE seed builder — generates seed/seed.sql (idempotent: clears tables, then inserts).
 *
 *   node scripts/seed-builder.mjs
 *   npx wrangler d1 execute DB --local --file=seed/seed.sql
 *
 * Credentials created (CHANGE BEFORE PRODUCTION):
 *   Super Admin   admin@ramisa.com    / Ramisa#2025
 *   Prod Manager  pm@ramisa.com       / Ramisa#2025
 *   Support       support@ramisa.com  / Ramisa#2025
 *   Demo customer client@example.com  / Client#2025
 *
 * All money is stored as integer paisa (1 BDT = 100 paisa).
 */
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(path.join(ROOT, "seed"), { recursive: true });

/* ---------- helpers ---------- */
const ITER = 120000;
const hashPassword = (pw) => {
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(pw, salt, ITER, 32, "sha256");
  return `pbkdf2$${ITER}$${salt.toString("base64url")}$${hash.toString("base64url")}`;
};
const q = (s) => (s == null ? "NULL" : `'${String(s).replace(/'/g, "''")}'`);
const j = (o) => q(JSON.stringify(o));
const now = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().replace(/\.\d+Z$/, "Z");
const daysAhead = (n) => daysAgo(-n);
const M = (taka) => taka * 100; // taka -> paisa
const S = [];

/* =========================================================================
   0 · CLEANUP (idempotent re-seed; children first, FK-safe)
   ========================================================================= */
S.push(`-- 0 · cleanup (children first)`);
for (const t of [
  "coupon_usages", "coupons", "reviews", "notifications", "returns", "refunds", "shipments",
  "payments", "order_status_history", "order_items", "orders", "cart_items", "carts",
  "wishlist_items", "wishlists", "stock_movements", "inventory", "product_variants",
  "product_images", "products", "categories", "brands", "banners", "homepage_sections",
  "nav_items", "pages", "testimonials", "settings", "delivery_zones", "delivery_methods",
  "newsletter_subscribers", "contact_messages", "media", "email_outbox", "addresses", "users",
]) S.push(`DELETE FROM ${t};`);

/* =========================================================================
   1 · SETTINGS
   ========================================================================= */
const settings = {
  "brand.name": "GIRLY GOOSE",
  "brand.tagline": "Singular jewelry.\nEnduring expression.",
  "brand.wordmark_size": "56",
  "contact.email": "concierge@girlygoose.com.bd",
  "contact.phone": "+880 1710-000000",
  "contact.whatsapp": "+880 1710-000000",
  "contact.address": "House 42, Road 11, Banani, Dhaka 1213, Bangladesh",
  "contact.hours": "Saturday–Thursday, 10:00–19:00 (GMT+6)",
  "social.instagram": "https://instagram.com/ramisa",
  "social.facebook": "https://facebook.com/ramisa",
  "social.pinterest": "https://pinterest.com/ramisa",
  "seo.default_title": "GIRLY GOOSE — Singular jewelry. Enduring expression.",
  "seo.default_description": "Exceptional stones. Singular expressions. Luxury jewelry crafted in Dhaka for the stories only you can tell.",
  "currency.code": "BDT",
  "currency.symbol": "৳",
  "vat.rate": "0",
  "payments.cod_enabled": "1",
  "payments.bkash_number": "01710-000000",
  "payments.nagad_number": "01710-000000",
  "payments.rocket_number": "01710-000000",
  "payments.note": "Send the exact amount, then enter the transaction ID at checkout. Verification happens before dispatch.",
  "courier.default": "Steadfast",
  "products.new_days": "14",
  "products.popular_min_sold": 5,
  "shipping.announcement": "Complimentary insured delivery inside Bangladesh  ·  Cash on Delivery available  ·  bKash, Nagad & Rocket accepted",
  "courier.integrations": JSON.stringify([
    { name: "Pathao Courier", status: "requires_credentials", note: "API access + commercial terms must be confirmed with the courier." },
    { name: "Steadfast", status: "requires_credentials", note: "Manual tracking for now; API adapter slot ready." },
    { name: "RedX", status: "requires_credentials" },
    { name: "Sundarban Courier", status: "requires_credentials" },
  ]),
  "newsletter.privacy_note": "By subscribing, you agree to the Privacy policy. Unsubscribe at any time.",
};
S.push("-- 1 · settings");
for (const [k, v] of Object.entries(settings)) {
  S.push(`INSERT INTO settings (key, value, updated_at) VALUES (${q(k)}, ${q(v)}, ${q(now())});`);
}

/* =========================================================================
   2 · ROLES / ADMINS / DEMO USERS
   ========================================================================= */
const pw = hashPassword("Ramisa#2025");
const pwClient = hashPassword("Client#2025");
S.push(`-- 2 · staff + demo customer (passwords: Ramisa#2025 / Client#2025)`);
S.push(`INSERT INTO users (email, phone, password_hash, full_name, account_type, role_id, status, email_verified_at, created_at) VALUES
  ('admin@ramisa.com', '+8801710000001', ${q(pw)}, 'Ramisa Atelier', 'staff', (SELECT id FROM roles WHERE name='super_admin'), 'active', ${q(now())}, ${q(daysAgo(90))}),
  ('pm@ramisa.com', '+8801710000002', ${q(pw)}, 'Product Manager', 'staff', (SELECT id FROM roles WHERE name='product_manager'), 'active', ${q(now())}, ${q(daysAgo(80))}),
  ('support@ramisa.com', '+8801710000003', ${q(pw)}, 'Client Care', 'staff', (SELECT id FROM roles WHERE name='customer_support'), 'active', ${q(now())}, ${q(daysAgo(80))}),
  ('client@example.com', '+8801755500000', ${q(pwClient)}, 'Ayesha Rahman', 'customer', NULL, 'active', ${q(now())}, ${q(daysAgo(45))});`);
S.push(`INSERT INTO addresses (user_id, label, full_name, phone, district, city, area, address_line, postcode, is_default) VALUES
  ((SELECT id FROM users WHERE email='client@example.com'), 'Home', 'Ayesha Rahman', '+8801755500000', 'Dhaka', 'Dhaka', 'Banani', 'House 42, Road 11, Banani', '1213', 1);`);

/* =========================================================================
   3 · CATEGORIES + BRANDS
   ========================================================================= */
const cats = [
  { n: "Rings", slug: "rings", img: "/media/jewelry/ring-solitaire.jpg" },
  { n: "Earrings", slug: "earrings", img: "/media/jewelry/earrings-gold-pearl.jpg" },
  { n: "Necklaces", slug: "necklaces", img: "/media/jewelry/necklace-model.jpg" },
  { n: "Bangles & Bracelets", slug: "bangles-bracelets", img: "/media/jewelry/cuff-turquoise.jpg" },
];
S.push(`-- 3 · categories + brands`);
cats.forEach((c, i) => S.push(`INSERT INTO categories (name, slug, description, image, sort_order) VALUES (${q(c.n)}, ${q(c.slug)}, ${q(`Singular expressions in ${c.n.toLowerCase()}.`)}, ${q(c.img)}, ${i});`));
const brands = [
  { n: "GIRLY GOOSE Atelier", slug: "ramisa-atelier", d: "The house collection. Designed and finished by hand." },
  { n: "Maison Lumière", slug: "maison-lumiere", d: "Light-first silhouettes in platinum." },
  { n: "Atelier Nocturne", slug: "atelier-nocturne", d: "Sculptural forms for after dark." },
];
brands.forEach((b, i) => S.push(`INSERT INTO brands (name, slug, description, is_active) VALUES (${q(b.n)}, ${q(b.slug)}, ${q(b.d)}, 1);`));

/* =========================================================================
   4 · PRODUCTS (+ images, variants, inventory)
   ========================================================================= */
const RING_SIZES = ["48", "50", "52", "54", "56"];
const BRACE_SIZES = ["S", "M", "L"];

const products = [
  { name: "Éclat Solitaire", slug: "eclat-solitaire", sku: "RM-RING-SOL-01", cat: "rings", brand: "ramisa-atelier", collection: "The signature collection",
    material: "Platinum 950 · Emerald-cut diamond", price: M(245000), short: "A singular light. An emerald-cut diamond held in a sculptural platinum setting.",
    desc: "A singular light. An emerald-cut diamond, held in a sculptural platinum setting, hand-polished over fourteen days until the metal disappears and only the stone remains. Created to become part of your story — and to outlast it.",
    specs: [["Metal", "Platinum 950"], ["Stone", "Emerald-cut diamond, 1.0 ct"], ["Setting", "Four-prong, sculptural"], ["Finish", "Hand-polished mirror"], ["Origin", "Designed in Dhaka"]],
    images: ["/media/jewelry/ring-solitaire.jpg", "/media/jewelry/ring-box.jpg", "/media/jewelry/ring-halo.jpg"],
    sizes: RING_SIZES, stock: [2, 3, 5, 2, 1], featured: 1, is_new: 0, seo: "Éclat Solitaire — platinum emerald-cut diamond ring | GIRLY GOOSE" },
  { name: "Éclat, Midnight Edition", slug: "eclat-midnight", sku: "RM-RING-SOL-02", cat: "rings", brand: "ramisa-atelier", collection: "The signature collection",
    material: "Platinum 950 · Emerald-cut diamond · Black rhodium", price: M(285000), short: "The solitaire, set against black rhodium. Made for after dark.",
    desc: "The signature solitaire, re-imagined against black rhodium. The same sculptural setting, the same fourteen days of hand-finishing — recast for evenings that ask for something rarer.",
    specs: [["Metal", "Platinum 950, black rhodium"], ["Stone", "Emerald-cut diamond, 1.0 ct"], ["Setting", "Four-prong, sculptural"], ["Finish", "Hand-polished mirror"]],
    images: ["/media/jewelry/ring-dark.jpg", "/media/jewelry/ring-solitaire.jpg", "/media/jewelry/stone-macro.jpg"],
    sizes: RING_SIZES, stock: [1, 2, 3, 1, 1], featured: 1, is_new: 1 },
  { name: "Aurora Halo Ring", slug: "aurora-halo-ring", sku: "RM-RING-HAL-03", cat: "rings", brand: "maison-lumiere", collection: "Sculptures of light",
    material: "18k white gold · Brilliant-cut diamond halo", price: M(168000), sale: M(145000), saleEnds: 7, short: "A brilliant-cut heart encircled by twelve sisters of light.",
    desc: "A brilliant-cut diamond encircled by twelve sisters of light. The halo is set at dawn angles so the ring catches fire at every hour of the day.",
    specs: [["Metal", "18k white gold"], ["Centre stone", "Brilliant-cut diamond, 0.7 ct"], ["Halo", "12 brilliant-cut diamonds"], ["Finish", "Hand-polished"]],
    images: ["/media/jewelry/ring-halo.jpg", "/media/jewelry/ring-solitaire.jpg", "/media/jewelry/stone-macro.jpg"],
    sizes: RING_SIZES, stock: [2, 3, 4, 2, 0] },
  { name: "Eternity Nocturne Band", slug: "eternity-nocturne-band", sku: "RM-RING-ETR-04", cat: "rings", brand: "atelier-nocturne", collection: "Sculptures of light",
    material: "18k champagne gold · 14 diamonds", price: M(122000), short: "Fourteen stones, one continuous orbit of light.",
    desc: "Fourteen stones set in one continuous orbit. Worn alone it is a whisper; stacked with the solitaire, a sentence.",
    specs: [["Metal", "18k champagne gold"], ["Stones", "14 brilliant-cut diamonds"], ["Band width", "3.4 mm"]],
    images: ["/media/jewelry/ring-gold-stack.jpg", "/media/jewelry/ring-bands.jpg"],
    sizes: RING_SIZES, stock: [3, 4, 3, 2, 2], is_new: 1 },
  { name: "Séverine Signet", slug: "severine-signet", sku: "RM-RING-SIG-05", cat: "rings", brand: "atelier-nocturne", collection: "Sculptures of light",
    material: "18k gold · Emerald-cut stone", price: M(89000), short: "A signet for the third finger of memory. Engraving available on request.",
    desc: "A wide, flat-topped band crowned with a small emerald-cut stone. The face can be engraved with a date, a name, a coordinate — the things you keep.",
    specs: [["Metal", "18k gold"], ["Stone", "Emerald-cut, 0.3 ct"], ["Engraving", "Available on request"]],
    images: ["/media/jewelry/ring-signet.jpg", "/media/jewelry/ring-signet-stone.jpg", "/media/jewelry/ring-gold-stack.jpg"],
    sizes: RING_SIZES, stock: [2, 2, 3, 2, 1] },
  { name: "Céleste Eternity Ring", slug: "celeste-eternity-ring", sku: "RM-RING-ETR-06", cat: "rings", brand: "maison-lumiere", collection: "The signature collection",
    material: "Platinum · 16 diamonds", price: M(98000), sale: M(84000), saleEnds: 7, short: "Sixteen stones in a half-eternity, quiet as moonlight.",
    desc: "Sixteen stones in a half-eternity line. Quiet as moonlight on water; engineered to sit flush against a solitaire.",
    specs: [["Metal", "Platinum 950"], ["Stones", "16 brilliant-cut diamonds"], ["Band width", "2.6 mm"]],
    images: ["/media/jewelry/ring-bands.jpg", "/media/jewelry/ring-glow.jpg"],
    sizes: RING_SIZES, stock: [2, 3, 4, 2, 1] },
  { name: "Ligne Drop Earrings", slug: "ligne-drop-earrings", sku: "RM-EAR-DRP-07", cat: "earrings", brand: "ramisa-atelier", collection: "The signature collection",
    material: "18k white gold · Pear-cut diamond halos", price: M(168000), short: "Two pear-cut halos of light on a single drawn line.",
    desc: "Pear-cut diamonds, each framed in a halo of brilliant sisters, suspended from a single drawn line of white gold. They move when you do — a small theatre, every evening.",
    specs: [["Metal", "18k white gold"], ["Stones", "Pear-cut diamond halos, 1.4 ct/pair"], ["Drop", "38 mm"], ["Backs", "Alpa butterfly"]],
    images: ["/media/jewelry/earrings-pearl-drop.jpg", "/media/jewelry/earrings-gold-pearl.jpg", "/media/jewelry/earrings-gold.jpg"],
    sizes: ["Pair"], stock: [4], featured: 1 },
  { name: "Stella Studs", slug: "stella-studs", sku: "RM-EAR-STD-08", cat: "earrings", brand: "maison-lumiere", collection: "Everyday brilliance",
    material: "18k white gold · Brilliant-cut diamonds", price: M(64000), short: "The first pair of lights. A brilliant cut, six claws, nothing more.",
    desc: "The first pair of lights. A brilliant cut held by six claws and nothing more — the piece most of our clients never take off.",
    specs: [["Metal", "18k white gold"], ["Stones", "Brilliant-cut diamonds, 0.5 ct/pair"], ["Backs", "Screw"]],
    images: ["/media/jewelry/earrings-studs.jpg", "/media/jewelry/earrings-marquise.jpg", "/media/jewelry/earrings-emerald.jpg"],
    sizes: ["Pair"], stock: [8], is_new: 1 },
  { name: "Minuet Hoops", slug: "minuet-hoops", sku: "RM-EAR-HOP-09", cat: "earrings", brand: "atelier-nocturne", collection: "Everyday brilliance",
    material: "18k gold", price: M(42000), short: "High-polish gold hoops that turn on their own axis.",
    desc: "High-polish gold hoops, weighted to turn slowly on their own axis. Soundless choreography.",
    specs: [["Metal", "18k gold"], ["Diameter", "22 mm / 16 mm pair"], ["Weight", "4.1 g"]],
    images: ["/media/jewelry/earrings-gold.jpg", "/media/jewelry/earrings-studs.jpg"],
    sizes: ["Pair"], stock: [6], is_new: 1 },
  { name: "Rivière Pear Pendant", slug: "lumiere-pendant", sku: "RM-NCK-PEN-10", cat: "necklaces", brand: "ramisa-atelier", collection: "The signature collection",
    material: "18k white gold · Pear-cut diamond halo", price: M(135000), short: "A pear-cut diamond framed in brilliance. The house pendant.",
    desc: "A pear-cut diamond framed in a halo of brilliance, hung on a rivière of graduated stones. The pendant our founder sketched first and still wears every evening. Chain adjusts 40–45 cm.",
    specs: [["Metal", "18k white gold"], ["Centre stone", "Pear-cut diamond, 1.0 ct"], ["Halo", "Brilliant-cut frame"], ["Chain", "Adjustable 40–45 cm"]],
    images: ["/media/jewelry/necklace-wood.jpg", "/media/jewelry/necklace-pendant.jpg", "/media/jewelry/necklace-pearls.jpg", "/media/jewelry/necklace-model.jpg"],
    sizes: ["One size"], stock: [5], featured: 1 },
  { name: "Rivière Necklace", slug: "chaine-doree", sku: "RM-NCK-CHN-11", cat: "necklaces", brand: "atelier-nocturne", collection: "The signature collection",
    material: "18k white gold · Graduated brilliant rivière", price: M(156000), short: "A river of graduated brilliance, ending in a pear-shaped drop.",
    desc: "A rivière of graduated brilliant-cut stones flowing to a single pear-shaped drop. Worn at the collarbone it is restraint; against black it is a statement.",
    specs: [["Metal", "18k white gold"], ["Stones", "Graduated brilliants, 4.2 ct"], ["Drop", "Pear-cut, 0.9 ct"], ["Length", "42 cm"]],
    images: ["/media/jewelry/necklace-pearls.jpg", "/media/jewelry/necklace-model.jpg", "/media/jewelry/necklace-layered.jpg"],
    sizes: ["One size"], stock: [4] },
  { name: "The Bridal Parure", slug: "the-bridal-parure", sku: "RM-SET-PAR-12", cat: "necklaces", brand: "ramisa-atelier", collection: "The signature collection",
    material: "18k white gold · Necklace & earrings, 6.8 ct total", price: M(285000), short: "The necklace and the earrings, made for one another.",
    desc: "The complete parure — the graduated rivière with its pear-shaped drop, and the pear-halo earrings it was drawn alongside. Presented in one case, made for one day and every anniversary after.",
    specs: [["Metal", "18k white gold"], ["Necklace", "Graduated rivière + pear drop"], ["Earrings", "Pear-cut halos, 1.4 ct/pair"], ["Total", "6.8 ct"], ["Case", "GIRLY GOOSE lacquered case included"]],
    images: ["/media/jewelry/necklace-pearls-silk.jpg", "/media/jewelry/parure-bridal.jpg", "/media/jewelry/earrings-pearl-drop.jpg", "/media/jewelry/necklace-pearls.jpg"],
    sizes: ["One size"], stock: [2], featured: 1, is_new: 1 },
  { name: "Ondine Cuff", slug: "ondine-cuff", sku: "RM-BGL-CUF-13", cat: "bangles-bracelets", brand: "atelier-nocturne", collection: "Sculptures of light",
    material: "18k gold, high polish", price: M(112000), short: "A wide cuff of warm gold, curved to the wrist like a wave.",
    desc: "A wide cuff of warm gold, curved to the wrist like a wave. Forged from a single billet — there is no seam, and no wrong angle.",
    specs: [["Metal", "18k gold"], ["Width", "14 mm"], ["Interior", "Oval, 60 × 52 mm"]],
    images: ["/media/jewelry/cuff-turquoise.jpg", "/media/jewelry/bangle-diamond.jpg", "/media/jewelry/bangles-gold.jpg"],
    sizes: BRACE_SIZES, stock: [2, 3, 2] },
  { name: "Bangle Svelte", slug: "bangle-svelte", sku: "RM-BGL-SVL-14", cat: "bangles-bracelets", brand: "ramisa-atelier", collection: "Everyday brilliance",
    material: "Platinum, mirror polish", price: M(68000), short: "The thinnest thing we make that still catches the whole room.",
    desc: "The thinnest thing we make that still catches the whole room. A 3 mm mirror-polished oval bangle, weighted to sit exactly where it should.",
    specs: [["Metal", "Platinum 950"], ["Width", "3 mm"], ["Interior", "Oval, 62 × 54 mm"]],
    images: ["/media/jewelry/bangle-diamond.jpg", "/media/jewelry/cuff-turquoise.jpg"],
    sizes: BRACE_SIZES, stock: [3, 4, 3], is_new: 1 },
  { name: "Rivière Tennis Bracelet", slug: "riviere-tennis-bracelet", sku: "RM-BRC-TEN-15", cat: "bangles-bracelets", brand: "maison-lumiere", collection: "The signature collection",
    material: "Platinum · 41 brilliant-cut diamonds", price: M(189000), sale: M(162000), saleEnds: 7, short: "Forty-one stones in one unbroken river of light.",
    desc: "Forty-one stones in one unbroken river of light, each set by hand so the line never breaks. The clasp is invisible — wear it and look for it, you will not find it.",
    specs: [["Metal", "Platinum 950"], ["Stones", "41 brilliant-cut diamonds, 3.2 ct"], ["Length", "17.5 cm"]],
    images: ["/media/jewelry/bracelet-tennis.jpg", "/media/jewelry/bracelet-gold.jpg", "/media/jewelry/bangle-diamond.jpg"],
    sizes: BRACE_SIZES, stock: [1, 2, 1], featured: 1 },
  { name: "Rivière, Gold", slug: "riviere-gold-tennis", sku: "RM-BRC-TEN-16", cat: "bangles-bracelets", brand: "atelier-nocturne", collection: "Sculptures of light",
    material: "18k champagne gold · 41 diamonds", price: M(215000), short: "The river of light, poured in champagne gold.",
    desc: "The river of light, poured in champagne gold. Darker, warmer, and made for candlelit rooms.",
    specs: [["Metal", "18k champagne gold"], ["Stones", "41 brilliant-cut diamonds, 3.2 ct"], ["Length", "17.5 cm"]],
    images: ["/media/jewelry/bracelet-gold.jpg", "/media/jewelry/bracelet-tennis.jpg"],
    sizes: BRACE_SIZES, stock: [1, 2, 1] },
];

S.push(`-- 4 · products`);
const pid = {}; // slug -> id literal in SQL via subselect
products.forEach((p, i) => {
  const price = p.sale && p.saleEnds ? p.price : p.price;
  const salePrice = p.sale ?? null;
  const saleEnds = p.saleEnds ? daysAhead(p.saleEnds) : null;
  const saleStarts = p.saleEnds ? daysAgo(1) : null;
  const isOnSale = salePrice != null;
  const effPrice = isOnSale ? salePrice : price;
  const specsArr = p.specs.map(([label, value]) => ({ label, value }));
  S.push(`INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs, price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, rating_avg, rating_count, seo_title, seo_description, sort_order, created_at) VALUES (
    ${q(p.name)}, ${q(p.slug)}, ${q(p.sku)},
    (SELECT id FROM categories WHERE slug=${q(p.cat)}),
    (SELECT id FROM brands WHERE slug=${q(p.brand)}),
    ${q(p.collection)}, ${q(p.short)}, ${q(p.desc)}, ${q(p.material)}, ${j(specsArr)},
    ${price}, ${salePrice}, ${q(saleStarts)}, ${q(saleEnds)},
    ${q(p.cat === "rings" ? "Ring sizes follow the EU standard. Between sizes? Take the larger one." : null)},
    ${q("Complimentary insured delivery inside Bangladesh. Signature on receipt.")},
    ${q("Store dry, away from other pieces. Wipe with the enclosed cloth. Professional cleaning twice a year, on us.")},
    'published', ${p.featured ?? 0}, ${p.is_new ?? 0}, ${q(p.rating ?? 0)}, ${p.ratingCount ?? 0},
    ${q(p.seo || `${p.name} | GIRLY GOOSE`)}, ${q(p.short)}, ${i}, ${q(daysAgo(60 - i))});`);
  p.images.forEach((img, k) => {
    S.push(`INSERT INTO product_images (product_id, url, alt, sort_order) VALUES ((SELECT id FROM products WHERE slug=${q(p.slug)}), ${q(img)}, ${q(`${p.name} — view ${k + 1}`)}, ${k});`);
  });
  // variants + inventory
  const vname = p.sizes[0] === "Pair" || p.sizes[0] === "One size" ? null : (p.cat === "rings" ? "Size" : "Size");
  p.sizes.forEach((s, k) => {
    if (vname) {
      S.push(`INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES ((SELECT id FROM products WHERE slug=${q(p.slug)}), ${q(vname)}, ${q(s)}, 0, ${k});`);
      S.push(`INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug=${q(p.slug)}), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug=${q(p.slug)}) AND value=${q(s)}), ${p.stock[k] ?? 2}, 2);`);
      S.push(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug=${q(p.slug)}), (SELECT id FROM product_variants WHERE product_id=(SELECT id FROM products WHERE slug=${q(p.slug)}) AND value=${q(s)}), ${p.stock[k] ?? 2}, 'restock', 'Opening stock', 'admin@ramisa.com', ${q(daysAgo(58))});`);
    } else {
      S.push(`INSERT INTO inventory (product_id, variant_id, quantity, low_stock_threshold) VALUES ((SELECT id FROM products WHERE slug=${q(p.slug)}), NULL, ${p.stock[0] ?? 2}, 2);`);
      S.push(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email, created_at) VALUES ((SELECT id FROM products WHERE slug=${q(p.slug)}), NULL, ${p.stock[0] ?? 2}, 'restock', 'Opening stock', 'admin@ramisa.com', ${q(daysAgo(58))});`);
    }
  });
  pid[p.slug] = `(SELECT id FROM products WHERE slug=${q(p.slug)})`;
});

S.push("-- blog cleanup (re-seedable)");
S.push("DELETE FROM blog_posts;");
S.push("-- popular overrides (Phase 11)");
S.push(`UPDATE products SET is_popular = 1 WHERE slug IN ('eclat-solitaire', 'ligne-drop-earrings');`);

/* =========================================================================
   5 · COUPONS + DELIVERY ZONES
   ========================================================================= */
S.push(`-- 5 · coupons + delivery zones`);
S.push(`INSERT INTO coupons (code, type, value, min_purchase, max_uses, max_uses_per_user, starts_at, expires_at, is_active) VALUES
  ('WELCOME10', 'percent', 10, ${M(20000)}, 1000, 1, ${q(daysAgo(30))}, ${q(daysAhead(180))}, 1),
  ('FIRSTLIGHT', 'fixed', ${M(5000)}, ${M(50000)}, 500, 1, ${q(daysAgo(30))}, ${q(daysAhead(180))}, 1),
  ('PRIVATEVIEW', 'free_shipping', 0, ${M(100000)}, NULL, 2, ${q(daysAgo(30))}, ${q(daysAhead(365))}, 1);`);
const zones = [
  { n: "Inside Dhaka", d: ["Dhaka"], charge: M(70), eta: "1-2" },
  { n: "Dhaka Sub-urban", d: ["Gazipur", "Narayanganj", "Narsingdi", "Savar", "Keraniganj"], charge: M(120), eta: "2-3" },
  { n: "Outside Dhaka", d: [], charge: M(150), eta: "3-5" },
];
S.push(`INSERT INTO delivery_zones (name, districts, charge, eta_days, is_active, sort_order) VALUES
  ${zones.map((z) => `(${q(z.n)}, ${j(z.d)}, ${z.charge}, ${q(z.eta)}, 1, ${zones.indexOf(z)})`).join(",\n  ")};
INSERT INTO delivery_methods (name, charge_delta, eta_days, is_active, sort_order) VALUES
  ('Standard courier', 0, NULL, 1, 0),
  ('Express (Dhaka same-day)', ${M(80)}, '0-1', 1, 1);`);

/* =========================================================================
   6 · CMS CONTENT — banners, homepage sections, nav, pages, testimonials
   ========================================================================= */
S.push(`-- 6 · CMS content`);
const banners = [
  { t: "The signature collection", e: "GIRLY GOOSE  /  New chapter", img: "/media/jewelry/necklace-pearls.jpg", m: "/media/jewelry/necklace-wood.jpg", l: "Enter the collection", h: "/collections?collection=The%20signature%20collection", p: "home_hero", tone: "dark" },
  { t: "The bridal parure", e: "GIRLY GOOSE  /  High jewelry", img: "/media/jewelry/necklace-model.jpg", m: "/media/jewelry/parure-bridal.jpg", l: "Discover", h: "/products/the-bridal-parure", p: "home_hero", tone: "dark" },
  { t: "Everyday brilliance", e: "GIRLY GOOSE  /  Essentials", img: "/media/jewelry/earrings-marquise.jpg", m: null, l: "Explore essentials", h: "/collections?category=earrings", p: "home_hero", tone: "dark" },
];
banners.forEach((b, i) => S.push(`INSERT INTO banners (title, eyebrow, image, image_mobile, link_label, link_href, placement, tone, sort_order, status) VALUES (${q(b.t)}, ${q(b.e)}, ${q(b.img)}, ${q(b.m)}, ${q(b.l)}, ${q(b.h)}, ${q(b.p)}, ${q(b.tone)}, ${i}, 'published');`));

const sections = [
  { key: "hero", title: "Where light becomes eternal.", body: "Exceptional stones. Singular expressions. Jewelry for the stories only you can tell.", cta: "Enter the collection", ctaHref: "/collections", config: {
    eyebrow: "GIRLY GOOSE  /  The signature collection",
    timeline: [
      { at: 0, headline: "Where light becomes eternal.", support: "Exceptional stones. Singular expressions.", foot: "01 — The encounter" },
      { at: 0.35, headline: "Cut over fourteen days.", support: "Each facet placed by hand. Each angle argued over.", foot: "02 — The making" },
      { at: 0.72, headline: "Made for the stories only you can tell.", support: "The signature collection, and everything after.", foot: "03 — The invitation" },
    ],
    images: ["/media/jewelry/necklace-pearls.jpg", "/media/jewelry/necklace-wood.jpg", "/media/jewelry/necklace-model.jpg"],
    video: "/media/campaign/hero.mp4", // scroll-scrubbed when a desktop-classic device can play it
    poster: "/media/jewelry/necklace-pearls.jpg",
  }, sort: 0 },
  { key: "marquee", config: { message: "PRECIOUS BY NATURE.   /   PERSONAL BY DESIGN.   /   ", speed: 40 }, sort: 1 },
  { key: "collection", eyebrow: "The signature collection", title: "Objects of desire.", config: { source: "featured", limit: 3, columns: 3 }, cta: "View all jewelry", ctaHref: "/collections", sort: 2 },
  { key: "editorial", layout: "image-left", eyebrow: "01 / The art of the exceptional", title: "Not simply worn.\nRemembered.", body: "A dialogue between light and form. Each piece is a quiet expression of individuality — made to hold a meaning that is entirely your own.", cta: "Explore our world", ctaHref: "/pages/about", image: "/media/jewelry/necklace-pearls-silk.jpg", tone: "dark", sort: 3 },
  { key: "new_arrivals", eyebrow: "Just arrived", title: "New arrivals.", config: { source: "new", limit: 4, columns: 4 }, cta: "See everything new", ctaHref: "/collections?sort=newest", sort: 4 },
  { key: "craft", eyebrow: "The hand behind the light", title: "A devotion\nto detail.", body: "From the first sketch to the final polish, our design language celebrates the meeting of human touch and extraordinary material.", cta: "Inside the atelier", ctaHref: "/pages/about", image: "/media/jewelry/craft-polish.jpg", sort: 5 },
  { key: "flash_sale", eyebrow: "A brief hour of light", title: "The flash atelier.", body: "Selected pieces at closing prices until the hour turns.", config: { source: "on_sale", limit: 3, columns: 3 }, sort: 6 },
  { key: "editorial", layout: "image-right", eyebrow: "02 / Nocturne", title: "Made\nfor after dark.", body: "Black velvet, white gold, stones set at dawn angles. The Nocturne chapter begins when the city does.", cta: "Enter the chapter", ctaHref: "/collections?category=earrings", image: "/media/jewelry/earrings-marquise.jpg", tone: "dark", sort: 7 },
  { key: "best_sellers", eyebrow: "Most chosen", title: "Best sellers.", config: { source: "best_sellers", limit: 3, columns: 3 }, sort: 8 },
  { key: "editorial", layout: "full-bleed", eyebrow: "03 / The private view", title: "Join something rare.", body: "One email a month. New chapters first, and a closer look inside the atelier.", cta: "", ctaHref: "", image: "/media/jewelry/necklace-model.jpg", tone: "dark", sort: 9 },
  { key: "testimonials", config: {}, sort: 10 },
  { key: "brands", eyebrow: "The houses of GIRLY GOOSE", title: "Three houses, one standard.", sort: 11 },
  { key: "newsletter", eyebrow: "The private view", title: "Be part of\nsomething rare.", body: "New collections, intimate stories and a closer look at the world of GIRLY GOOSE.", sort: 12 },
];
sections.forEach((s) => {
  S.push(`INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status) VALUES (
    ${q(s.key)}, ${q(s.eyebrow ?? null)}, ${q(s.title ?? null)}, ${q(s.body ?? null)}, ${q(s.cta ?? null)}, ${q(s.ctaHref ?? null)},
    ${q(s.layout ?? null)}, ${s.config ? j(s.config) : "NULL"}, ${q(s.image ?? null)}, ${q(s.tone ?? "dark")}, ${s.sort}, 'published');`);
});

const nav = [
  ["header", "Collections", "/collections", 0], ["header", "Rings", "/collections?category=rings", 1], ["header", "Earrings", "/collections?category=earrings", 2],
  ["header", "Necklaces", "/collections?category=necklaces", 3], ["header", "Bangles & bracelets", "/collections?category=bangles-bracelets", 4],
  ["header", "Our world", "/pages/about", 5],
  ["footer_col1", "All jewelry", "/collections", 0], ["footer_col1", "New arrivals", "/collections?sort=newest", 1], ["footer_col1", "On sale", "/collections?on_sale=1", 2], ["footer_col1", "Our world", "/pages/about", 3],
  ["footer_col2", "Contact us", "/pages/contact", 0], ["footer_col2", "FAQs", "/pages/faq", 1], ["footer_col2", "Shipping & returns", "/pages/shipping-returns", 2], ["footer_col2", "Care guide", "/pages/care-guide", 3],
  ["footer_col3", "Instagram ↗", "https://instagram.com/ramisa", 0], ["footer_col3", "Facebook ↗", "https://facebook.com/ramisa", 1], ["footer_col3", "The private view", "/#newsletter", 2],
];
S.push(`INSERT INTO nav_items (menu, label, href, sort_order) VALUES ${nav.map((n) => `(${q(n[0])}, ${q(n[1])}, ${q(n[2])}, ${n[3]})`).join(",\n  ")};`);

const pages = {
  about: { t: "Our world", blocks: [
    { type: "lede", text: "GIRLY GOOSE began with a single sketch and a conviction: jewelry should hold a meaning that is entirely your own." },
    { type: "h2", text: "The house" },
    { type: "p", text: "Founded in Dhaka, GIRLY GOOSE is a jewelry house built around one idea — exceptional stones, singular expressions. Every piece is designed here, prototyped here, and finished by hand in our Banani atelier." },
    { type: "p", text: "We do not chase seasons. We cut over fourteen days, argue over every angle, and set stones at dawn angles so they catch fire at every hour." },
    { type: "h2", text: "The making" },
    { type: "p", text: "From the first sketch to the final polish, our design language celebrates the meeting of human touch and extraordinary material. A sculptural setting, hand-polished to reveal the natural brilliance of the stone — nothing louder than that." },
    { type: "h2", text: "The promise" },
    { type: "list", items: ["Hand-finished in our own atelier", "Certified stones, documented origin", "Lifetime professional cleaning", "Complimentary insured delivery inside Bangladesh"] },
    { type: "image", src: "/media/jewelry/craft-bench.jpg", alt: "Inside the GIRLY GOOSE atelier" },
    { type: "p", text: "Come and meet us in Banani, or write to concierge@girlygoose.com.bd — a person will answer." },
  ]},
  contact: { t: "Contact us", blocks: [
    { type: "lede", text: "A person will answer — not a ticket queue." },
    { type: "h2", text: "Client concierge" },
    { type: "contact", email: "concierge@girlygoose.com.bd", phone: "+880 1710-000000", hours: "Saturday–Thursday, 10:00–19:00 (GMT+6)" },
    { type: "h2", text: "The atelier" },
    { type: "p", text: "House 42, Road 11, Banani, Dhaka 1213, Bangladesh. Private appointments are available outside opening hours on request." },
    { type: "h2", text: "Write to us" },
    { type: "form" },
  ]},
  faq: { t: "Frequently asked questions", blocks: [
    { type: "qa", q: "Do you offer Cash on Delivery?", a: "Yes — COD is available everywhere we deliver inside Bangladesh. Online payments via bKash, Nagad and Rocket are verified server-side before dispatch." },
    { type: "qa", q: "How long does delivery take?", a: "Inside Dhaka 1–2 days, Dhaka sub-urban 2–3 days, outside Dhaka 3–5 days. Every parcel is insured and requires a signature." },
    { type: "qa", q: "Can I return a piece?", a: "Yes. Unworn pieces in original condition can be returned within 7 days of delivery. Engraved or resized pieces are final sale. See the full return policy." },
    { type: "qa", q: "Are the diamonds certified?", a: "Every stone above 0.3 ct ships with its certificate and documented origin." },
    { type: "qa", q: "Do you resize rings?", a: "The first resize is complimentary within 30 days of delivery." },
    { type: "qa", q: "How do I care for my jewelry?", a: "Store pieces dry and apart, wipe with the enclosed cloth, and bring them to us twice a year for professional cleaning — on us." },
  ]},
  privacy: { t: "Privacy policy", blocks: [
    { type: "lede", text: "We collect the minimum we need to deliver exceptional pieces, and we protect it accordingly." },
    { type: "h2", text: "What we collect" },
    { type: "list", items: ["Account details you provide (name, email, phone, addresses)", "Order and payment metadata (we never store card numbers or payment passwords)", "Device and usage data needed to keep the site secure"] },
    { type: "h2", text: "How we use it" },
    { type: "p", text: "To fulfil orders, provide client care, prevent fraud, and — only with consent — to send The Private View newsletter. We do not sell personal data." },
    { type: "h2", text: "Your rights" },
    { type: "p", text: "You may request a copy, correction or deletion of your data at any time via concierge@girlygoose.com.bd. Review applicable Bangladesh e-commerce and privacy requirements before launch." },
    { type: "p", text: "This template is provided for demonstration — have it reviewed by counsel before go-live." },
  ]},
  terms: { t: "Terms & conditions", blocks: [
    { type: "lede", text: "The terms that govern your use of girlygoose.com.bd and your purchases from us." },
    { type: "h2", text: "Orders" },
    { type: "p", text: "All prices are in Bangladeshi Taka (৳). An order is accepted when we confirm it; we may decline an order if stock or payment verification fails. Prices and stock are re-validated on the server at the moment you place the order." },
    { type: "h2", text: "Payments" },
    { type: "p", text: "We accept Cash on Delivery, and bKash / Nagad / Rocket transfers verified by our team before dispatch. Manual transaction IDs are cross-checked against the merchant statement." },
    { type: "h2", text: "Liability" },
    { type: "p", text: "Nothing here excludes liability that cannot be excluded under Bangladeshi law. This template is provided for demonstration — have it reviewed by counsel before go-live." },
  ]},
  "shipping-returns": { t: "Shipping & returns", blocks: [
    { type: "lede", text: "Complimentary insured delivery inside Bangladesh. Returns handled like humans." },
    { type: "h2", text: "Delivery" },
    { type: "list", items: ["Inside Dhaka: 1–2 days — ৳70", "Dhaka sub-urban: 2–3 days — ৳120", "Outside Dhaka: 3–5 days — ৳150", "Signature on receipt; parcels are insured in full"] },
    { type: "h2", text: "Returns" },
    { type: "p", text: "Unworn pieces in original condition with certificates may be returned within 7 days of delivery. Engraved, resized or made-to-order pieces are final sale. Refunds are issued to the original payment method; COD refunds are settled by bKash/Nagad transfer." },
    { type: "h2", text: "Failed delivery" },
    { type: "p", text: "If a courier cannot deliver after three attempts, the parcel returns to us and we contact you to re-ship or refund." },
  ]},
  "care-guide": { t: "Care guide", blocks: [
    { type: "lede", text: "Exceptional material, treated properly, outlives us all." },
    { type: "h2", text: "Everyday" },
    { type: "list", items: ["Put jewelry on last — after perfume, after dressing", "Remove before swimming, gym, or sleep", "Wipe with the enclosed cloth after wear"] },
    { type: "h2", text: "Storage" },
    { type: "p", text: "Store dry, away from other pieces — diamond touches diamond and both lose. The GIRLY GOOSE case is designed for exactly this." },
    { type: "h2", text: "Service" },
    { type: "p", text: "Professional cleaning twice a year, on us, forever. Prong checks and re-polishing at cost." },
  ]},
};
for (const [slug, p] of Object.entries(pages)) {
  S.push(`INSERT INTO pages (slug, title, content, seo_title, seo_description, status, updated_at) VALUES (${q(slug)}, ${q(p.t)}, ${j(p.blocks)}, ${q(`${p.t} | GIRLY GOOSE`)}, ${q("GIRLY GOOSE — " + p.t)}, 'published', ${q(now())});`);
}

const testimonials = [
  { q: "The stone disappears into the setting — I looked at it for an hour the night it arrived.", n: "Farhana K., Dhaka", v: 1 },
  { q: "They argued with me about an angle for two weeks. They were right. It is the best thing I own.", n: "Tanvir A., Chattogram", v: 1 },
  { q: "Delivered insured, in that case, with a handwritten card. Nothing about it felt ordinary.", n: "Nusrat J., Sylhet", v: 1 },
];
testimonials.forEach((t, i) => S.push(`INSERT INTO testimonials (quotation, name, is_verified_purchase, status, sort_order) VALUES (${q(t.q)}, ${q(t.n)}, ${t.v}, 'published', ${i});`));

/* =========================================================================
   7 · DEMO ORDERS (dashboard life) + REVIEWS
   ========================================================================= */
S.push(`-- 7 · demo orders + reviews`);
const demoOrders = [
  { d: 26, status: "delivered", pay: "paid", method: "bkash", txn: "BK8H2K91LM", zone: "Inside Dhaka", items: [["eclat-solitaire", "Size 52", 1], ["stella-studs", "Pair", 1]], who: "Ayesha Rahman", email: "client@example.com", phone: "+8801755500000" },
  { d: 18, status: "completed", pay: "paid", method: "cod", txn: null, zone: "Outside Dhaka", items: [["ligne-drop-earrings", "Pair", 1]], who: "Ishrat Sultana", email: "ishrat@example.com", phone: "+8801811999001" },
  { d: 12, status: "shipped", pay: "paid", method: "nagad", txn: "NG77QX0421", zone: "Inside Dhaka", items: [["lumiere-pendant", "One size", 1], ["celeste-eternity-ring", "Size 50", 1]], who: "Rezwan Chowdhury", email: "rezwan@example.com", phone: "+8801913777002", track: "STF2248119", courier: "Steadfast" },
  { d: 6, status: "processing", pay: "pending_verification", method: "bkash", txn: "BK45ZP8830", zone: "Dhaka Sub-urban", items: [["ondine-cuff", "M", 1]], who: "Mahin Karim", email: "mahin@example.com", phone: "+8801611555003" },
  { d: 2, status: "pending", pay: "unpaid", method: "cod", txn: null, zone: "Outside Dhaka", items: [["riviere-tennis-bracelet", "M", 1]], who: "Sadia Noor", email: "sadia@example.com", phone: "+8801521444004" },
];
let ordNo = 1000;
const orderRows = [];
for (const o of demoOrders) {
  const num = `RM-${new Date(Date.now() - o.d * 864e5).toISOString().slice(2, 10).replace(/-/g, "")}-${ordNo++}`;
  let sub = 0;
  const lines = o.items.map(([slug, variant, qty]) => {
    const p = products.find((x) => x.slug === slug);
    const eff = p.sale ?? p.price;
    sub += eff * qty;
    return { p, variant, qty, eff };
  });
  const ship = zones.find((z) => z.n === o.zone).charge;
  const grand = sub + ship;
  orderRows.push({ num, ...o, lines, sub, ship, grand, created: daysAgo(o.d) });
}
for (const o of orderRows) {
  S.push(`INSERT INTO orders (order_number, user_id, email, phone, full_name, district, city, area, address_line, subtotal, shipping_total, grand_total, shipping_method, courier_name, tracking_number, status, payment_status, created_at, updated_at) VALUES (
    ${q(o.num)}, ${o.email === "client@example.com" ? "(SELECT id FROM users WHERE email='client@example.com')" : "NULL"},
    ${q(o.email)}, ${q(o.phone)}, ${q(o.who)}, ${q(o.zone === "Inside Dhaka" ? "Dhaka" : o.zone === "Dhaka Sub-urban" ? "Gazipur" : "Sylhet")}, ${q(o.zone === "Inside Dhaka" ? "Dhaka" : "Sylhet")}, '—', 'Demo address — seeded',
    ${o.sub}, ${o.ship}, ${o.grand}, ${q(o.zone)}, ${q(o.courier ?? (o.status === "shipped" || o.status === "delivered" || o.status === "completed" ? "Steadfast" : null))}, ${q(o.track ?? null)},
    ${q(o.status)}, ${q(o.pay)}, ${q(o.created)}, ${q(o.created)});`);
  for (const l of o.lines) {
    S.push(`INSERT INTO order_items (order_id, product_id, product_name, variant_name, sku, image, unit_price, quantity, line_total) VALUES (
      (SELECT id FROM orders WHERE order_number=${q(o.num)}), ${pid[l.p.slug]}, ${q(l.p.name)}, ${q(l.variant)}, ${q(l.p.sku)}, ${q(l.p.images[0])}, ${l.eff}, ${l.qty}, ${l.eff * l.qty});`);
  }
  const statuses = o.status === "delivered" || o.status === "completed"
    ? [["pending", "Order placed"], ["confirmed", "Payment verified"], ["processing", "In the atelier"], ["shipped", "Handed to Steadfast"], [o.status, "Delivered & signed"]]
    : [["pending", "Order placed"], o.status !== "pending" ? [o.status, "Status updated"] : null].filter(Boolean);
  statuses.forEach(([st, note], k) => S.push(`INSERT INTO order_status_history (order_id, status, note, actor_email, created_at) VALUES ((SELECT id FROM orders WHERE order_number=${q(o.num)}), ${q(st)}, ${q(note)}, 'admin@ramisa.com', ${q(daysAgo(o.d + (2 - k * 0.4)))});`));
  if (o.method !== "cod") {
    S.push(`INSERT INTO payments (order_id, method, amount, status, transaction_id, sender_number, verified_at, verified_by, created_at) VALUES (
      (SELECT id FROM orders WHERE order_number=${q(o.num)}), ${q(o.method)}, ${o.grand}, ${o.pay === "paid" ? "'verified'" : "'pending_verification'"}, ${q(o.txn)}, ${q(o.phone)}, ${o.pay === "paid" ? q(daysAgo(o.d - 0.1)) : "NULL"}, ${o.pay === "paid" ? "'admin@ramisa.com'" : "NULL"}, ${q(o.created)});`);
  } else {
    S.push(`INSERT INTO payments (order_id, method, amount, status, created_at) VALUES ((SELECT id FROM orders WHERE order_number=${q(o.num)}), 'cod', ${o.grand}, ${o.pay === "paid" ? "'verified'" : "'pending'"}, ${q(o.created)});`);
  }
  if (o.status === "shipped" || o.status === "delivered" || o.status === "completed") {
    S.push(`INSERT INTO shipments (order_id, courier_name, tracking_number, status, delivery_fee, shipped_at, delivered_at) VALUES ((SELECT id FROM orders WHERE order_number=${q(o.num)}), 'Steadfast', ${q(o.track ?? "STF" + ordNo + "99")}, ${o.status === "shipped" ? "'in_transit'" : "'delivered'"}, ${o.ship}, ${q(daysAgo(o.d - 1))}, ${o.status === "shipped" ? "NULL" : q(daysAgo(o.d - 2))});`);
  }
}

const reviews = [
  ["eclat-solitaire", "Ayesha Rahman", "client@example.com", 5, "The stone disappears into the setting", "I looked at it for an hour the night it arrived. The emerald cut holds the whole room's light.", "approved", 1, 26],
  ["lumiere-pendant", "Ishrat Sultana", "ishrat@example.com", 5, "Everyday, exactly as promised", "I have not taken it off since delivery. The adjustable chain is perfect.", "approved", 1, 17],
  ["minuet-hoops", "Sadia Noor", "sadia@example.com", 4, "Weighted beautifully", "They turn slowly on their own — exactly as described. Wish they came half a size larger.", "approved", 0, 3],
  ["bangle-svelte", "Rezwan Chowdhury", "rezwan@example.com", 5, "Thinnest thing that catches the room", "The mirror polish is unreal. Bought the second as a gift.", "pending", 1, 1],
];
for (const [slug, name, email, rating, title, body, status, verified, d] of reviews) {
  S.push(`INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, is_verified_purchase, created_at) VALUES (
    ${pid[slug]}, ${email === "client@example.com" ? "(SELECT id FROM users WHERE email='client@example.com')" : "NULL"}, ${q(name)}, ${rating}, ${q(title)}, ${q(body)}, ${q(status)}, ${verified}, ${q(daysAgo(d))});`);
}
// keep product rating aggregates in sync with approved reviews
S.push(`UPDATE products SET
  rating_avg = COALESCE((SELECT ROUND(AVG(rating), 2) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved'), 0),
  rating_count = (SELECT COUNT(*) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved');`);

/* =========================================================================
   7b · BLOG DEMO (Phase 9)
   ========================================================================= */
const blogPosts = [
  { t: "Fourteen days, one stone", slug: "fourteen-days-one-stone", cat: "Craft", tags: ["craft", "diamonds"], img: "/media/jewelry/stone-macro.jpg",
    ex: "Why we cut slowly — and what fourteen days of polishing actually looks like inside the atelier.",
    blocks: [
      { type: "p", text: "Every GIRLY GOOSE stone is cut over fourteen days. Not because the machinery demands it — because the eye does. A facet that is half a degree off will never catch the evening light correctly, and the evening light is the whole point." },
      { type: "h2", text: "The first seven days" },
      { type: "p", text: "The first week belongs to geometry. Angles are argued over, sketched, discarded and redrawn. Nothing is set until the whole stone agrees to be set." },
      { type: "list", items: ["Day 1–3: geometry and argument", "Day 4–9: cutting, resting, cutting again", "Day 10–14: the fourteen polishings"] },
      { type: "image", src: "/media/jewelry/craft-polish.jpg", alt: "Inside the GIRLY GOOSE atelier" },
      { type: "quote", text: "A stone that is finished quickly is merely finished. A stone that is finished properly is finished forever." },
      { type: "p", text: "The last seven days are polish, rest and polish again — fourteen polishings, one for each day, until the metal disappears and only light remains." },
    ]},
  { t: "The care and keeping of gold", slug: "care-and-keeping-of-gold", cat: "Care", tags: ["care", "gold"], img: "/media/jewelry/goldsmith-bench.jpg",
    ex: "Gold is nearly immortal — but nearly is doing a lot of work in that sentence. Our guide to keeping it perfect.",
    blocks: [
      { type: "p", text: "Gold does not tarnish the way silver does, but it accumulates the world: hand cream, salt, the inside of pockets. A five-minute ritual once a month keeps it factory-new." },
      { type: "h2", text: "The monthly ritual" },
      { type: "list", items: ["Warm water, one drop of unscented soap, a soft brush", "Rinse, then dry with the enclosed cloth — never paper", "Store dry and apart, in the case we built for exactly this"] },
      { type: "p", text: "Twice a year, bring your pieces to us for professional cleaning and a prong check. On us, forever." },
    ]},
  { t: "How to read a setting", slug: "how-to-read-a-setting", cat: "Guides", tags: ["guides", "settings"], img: "/media/jewelry/workshop-hands.jpg",
    ex: "Prong, bezel, halo, tension — what each setting does to a stone's light, and how to choose between them.",
    blocks: [
      { type: "p", text: "The setting is the architecture of a piece — it decides how much light reaches the stone and how the piece sits on the hand." },
      { type: "h2", text: "Prong" },
      { type: "p", text: "The most open setting: maximum light, maximum sparkle, minimum metal. Our sculptural four-prong holds the Éclat." },
      { type: "h2", text: "Halo" },
      { type: "p", text: "A frame of brilliant sisters around the centre stone — the Aurora's halo is set at dawn angles so the ring catches fire at every hour." },
      { type: "p", text: "When in doubt, come and try both. Hands disagree with catalogues." },
    ]},
];
for (const b of blogPosts) {
  S.push(`INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, author, category, tags, status, published_at) VALUES (
    ${q(b.t)}, ${q(b.slug)}, ${q(b.ex)}, ${j(b.blocks)}, ${q(b.img)}, 'GIRLY GOOSE Atelier', ${q(b.cat)}, ${j(b.tags)}, 'published', ${q(daysAgo(7))});`);
}
/* nav: Journal link */
S.push(`INSERT INTO nav_items (menu, label, href, sort_order) VALUES ('header', 'Journal', '/blog', 6), ('footer_col1', 'Journal', '/blog', 4);`);

/* =========================================================================
   8 · NEWSLETTER SAMPLE
   ========================================================================= */
S.push(`INSERT INTO newsletter_subscribers (email, source, created_at) VALUES ('listener@example.com', 'home_footer', ${q(daysAgo(9))});`);

writeFileSync(path.join(ROOT, "seed", "seed.sql"), S.join("\n") + "\n");
console.log(`seed/seed.sql written — ${S.length} statements`);
console.log("Accounts: admin@ramisa.com / pm@ramisa.com / support@ramisa.com — password Ramisa#2025; client@example.com — Client#2025");
