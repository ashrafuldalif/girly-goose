/* Storefront API — content, catalog browsing, search, categories/brands, product detail, approved reviews. */

import { Hono } from "hono";
import { ok, notFound, bad, str, int, oneOf } from "../utils/http.js";
import { getSiteContent, getHomeSections, getBanners, getPage, getTestimonials, safeJSON, getSettings } from "../utils/content.js";
import {
  PRODUCT_CARD_FIELDS, activeSaleSQL, effectivePriceSQL, productImages, productVariants, baseStock,
  decorateProducts, getProductBySlug,
} from "../utils/catalog.js";

export const storefront = new Hono();

/* ---------- site content (chrome) ---------- */
storefront.get("/content", async (c) => {
  const content = await getSiteContent(c.env.DB);
  return ok(c, content);
});

/* ---------- diamond settings ---------- */
storefront.get("/diamond/settings", async (c) => {
  const row = await c.env.DB.prepare(`SELECT * FROM diamond_settings WHERE id = 1`).first();
  return ok(c, { settings: row || getDefaultDiamondSettings() });
});

function getDefaultDiamondSettings() {
  return {
    enabled: 1,
    auto_rotate: 1,
    rotation_speed: 0.6,
    rotation_direction: 'normal',
    size_scale: 1.0,
    position_x: 0.0,
    position_y: 0.0,
    position_z: 0.0,
    lighting_intensity: 1.0,
    environment_preset: 'jewelry_box',
    transmission: 1.0,
    dispersion: 1.2,
    bloom_strength: 0.48,
    hover_sensitivity: 1.0,
    levitation_amplitude: 0.035,
  };
}

/* ---------- homepage assembly ---------- */
storefront.get("/home", async (c) => {
  const [sections, heroBanners] = await Promise.all([
    getHomeSections(c.env.DB),
    getBanners(c.env.DB, "home_hero"),
  ]);
  // Resolve collection-type sections to their products (server decides what is featured)
  const wanted = sections
    .filter((s) => ["collection", "new_arrivals", "best_sellers", "flash_sale"].includes(s.key))
    .map((s) => s.config?.source || ({ collection: "featured", new_arrivals: "new", best_sellers: "best_sellers", flash_sale: "on_sale" }[s.key]));
  const sets = {};
  await Promise.all([...new Set(wanted)].map(async (source) => {
    sets[source] = await fetchCollection(c.env.DB, { source, limit: 4 });
  }));
  return ok(c, {
    sections,
    hero_banners: heroBanners,
    product_sets: sets,
    testimonials: await getTestimonials(c.env.DB),
    brands: (await c.env.DB.prepare(`SELECT name, slug, description FROM brands WHERE is_active = 1 ORDER BY id`).all()).results,
  });
});

/** Badge rules (Phase 11): NEW = created within products.new_days · POPULAR = manual flag or sold ≥ min · DISCOUNT = active sale window */
async function tagSettings(db) {
  const rows = await db.prepare(`SELECT key, value FROM settings WHERE key IN ('products.new_days','products.popular_min_sold')`).all();
  const map = {};
  for (const r of rows.results) map[r.key] = Number(r.value);
  return { newDays: map["products.new_days"] ?? 14, popularMinSold: map["products.popular_min_sold"] ?? 5 };
}

const TAG_SELECT = (off) => `,
  CASE WHEN p.created_at >= datetime('now', ?${off}) THEN 1 ELSE 0 END AS badge_new,
  CASE WHEN p.is_popular = 1 OR COALESCE((SELECT SUM(oi.quantity) FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE oi.product_id = p.id AND o.status IN ('delivered','completed')), 0)
       >= ?${off + 1} THEN 1 ELSE 0 END AS badge_popular
`;
const TAG_BINDS = (t) => [`-${t.newDays || 14} days`, t.popularMinSold ?? 5];

export async function fetchCollection(db, { source = "featured", limit = 12, where = "", params = [], order = "" }) {
  const conds = [`p.status = 'published'`];
  if (source === "featured") conds.push(`p.is_featured = 1`);
  if (source === "new") conds.push(`p.is_new = 1`);
  if (source === "on_sale") conds.push(activeSaleSQL);
  const orderBy = order || (source === "best_sellers" ? `p.rating_count DESC, p.rating_avg DESC` : `p.sort_order, p.id`);
  const tags = await tagSettings(db);
  const off = params.length + 1;
  const { results } = await db.prepare(
    `SELECT ${PRODUCT_CARD_FIELDS}${TAG_SELECT(off)} FROM products p WHERE ${conds.join(" AND ")}${where ? ` AND (${where})` : ""} ORDER BY ${orderBy} LIMIT ?${off + 2}`
  ).bind(...params, ...TAG_BINDS(tags), limit).all();
  const ids = results.map((r) => r.id);
  return decorateProducts(results, await productImages(db, ids), await productVariants(db, ids), await baseStock(db, ids));
}

/* ---------- catalog list (PLP) ---------- */
storefront.get("/products", async (c) => {
  const q = c.req.query();
  const page = Math.max(1, int(q.page || "1", { name: "page", min: 1, def: 1 }));
  const limit = Math.min(48, Math.max(1, int(q.limit || "12", { name: "limit", min: 1, def: 12 })));

  const conds = [`p.status = 'published'`];
  const params = [];
  if (q.category) { conds.push(`c.slug = ?`); params.push(q.category); }
  if (q.brand) { conds.push(`b.slug = ?`); params.push(q.brand); }
  if (q.collection) { conds.push(`p.collection = ?`); params.push(q.collection); }
  if (q.q) { conds.push(`(p.name LIKE ? OR p.short_description LIKE ? OR p.material LIKE ? OR p.collection LIKE ?)`); const like = `%${q.q}%`; params.push(like, like, like, like); }
  if (q.min_price) { conds.push(`${effectivePriceSQL} >= ?`); params.push(int(q.min_price, { name: "min_price" }) * 100); }
  if (q.max_price) { conds.push(`${effectivePriceSQL} <= ?`); params.push(int(q.max_price, { name: "max_price" }) * 100); }
  if (q.on_sale === "1") conds.push(activeSaleSQL);
  if (q.in_stock === "1") conds.push(`(COALESCE((SELECT SUM(quantity) FROM inventory i WHERE i.product_id = p.id), 0)) > 0`);

  const sortMap = {
    newest: `p.is_new DESC, p.created_at DESC`,
    price_asc: `${effectivePriceSQL} ASC`,
    price_desc: `${effectivePriceSQL} DESC`,
    rating: `p.rating_avg DESC, p.rating_count DESC`,
    popular: `p.rating_count DESC, p.is_featured DESC`,
    featured: `p.sort_order, p.id`,
  };
  const orderBy = sortMap[oneOf(q.sort || "featured", Object.keys(sortMap), { name: "sort", required: false })];
  const tags = await tagSettings(c.env.DB);

  const where = `p.status = 'published' OR 1=1`; // category join handled below
  const base = `FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN brands b ON b.id = p.brand_id`;
  const countRow = await c.env.DB.prepare(
    `SELECT COUNT(*) AS n ${base} WHERE ${conds.join(" AND ")}`
  ).bind(...params).first();
  const total = countRow.n;

  const off = params.length + 1;
  const { results } = await c.env.DB.prepare(
    `SELECT ${PRODUCT_CARD_FIELDS}, c.slug AS category_slug, c.name AS category_name, b.slug AS brand_slug, b.name AS brand_name${TAG_SELECT(off)}
     ${base} WHERE ${conds.join(" AND ")} ORDER BY ${orderBy} LIMIT ?${off + 2} OFFSET ?${off + 3}`
  ).bind(...params, ...TAG_BINDS(tags), limit, (page - 1) * limit).all();

  const ids = results.map((r) => r.id);
  const products = decorateProducts(results, await productImages(c.env.DB, ids), await productVariants(c.env.DB, ids), await baseStock(c.env.DB, ids));
  return ok(c, { products, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
});

/* ---------- search suggestions ---------- */
storefront.get("/search/suggest", async (c) => {
  const q = str(c.req.query("q"), { name: "q", min: 2, max: 80 });
  const like = `%${q}%`;
  const [{ results: products }, { results: categories }, { results: collections }] = await Promise.all([
    c.env.DB.prepare(
      `SELECT ${PRODUCT_CARD_FIELDS} FROM products p WHERE p.status = 'published' AND p.name LIKE ?1 ORDER BY p.rating_count DESC LIMIT 6`
    ).bind(like).all(),
    c.env.DB.prepare(`SELECT name, slug FROM categories WHERE is_active = 1 AND name LIKE ?1 LIMIT 4`).bind(like).all(),
    c.env.DB.prepare(`SELECT DISTINCT collection AS name FROM products WHERE status = 'published' AND collection LIKE ?1 LIMIT 3`).bind(like).all(),
  ]);
  const ids = products.map((r) => r.id);
  return ok(c, {
    products: decorateProducts(products, await productImages(c.env.DB, ids), await productVariants(c.env.DB, ids), await baseStock(c.env.DB, ids)),
    categories, collections,
  });
});

/* ---------- categories + brands (public) ---------- */
storefront.get("/categories", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT c.id, c.name, c.slug, c.description, c.image, c.parent_id FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order`
  ).all();
  return ok(c, { categories: results });
});

storefront.get("/brands", async (c) => {
  const { results } = await c.env.DB.prepare(`SELECT name, slug, description FROM brands WHERE is_active = 1 ORDER BY name`).all();
  return ok(c, { brands: results });
});

/* ---------- product detail ---------- */
storefront.get("/products/:slug", async (c) => {
  const p = await getProductBySlug(c.env.DB, c.req.param("slug"));
  if (!p || p.status !== "published") throw notFound("This piece could not be found.");

  const ids = [p.id];
  const [images, variants, stockMap] = await Promise.all([
    productImages(c.env.DB, ids), productVariants(c.env.DB, ids), baseStock(c.env.DB, ids),
  ]);
  const specRows = c.env.DB.prepare(`SELECT url, alt FROM product_images WHERE product_id = ?1 ORDER BY sort_order`);
  const reviews = c.env.DB.prepare(
    `SELECT id, author_name, rating, title, body, is_verified_purchase, admin_reply, created_at
       FROM reviews WHERE product_id = ?1 AND status = 'approved' ORDER BY created_at DESC LIMIT 20`
  );
  const [{ results: imgs }, { results: revs }] = await Promise.all([specRows.bind(p.id).all(), reviews.bind(p.id).all()]);

  // related + frequently bought together: same category first, then same collection
  const [{ results: relatedRaw }, { results: fbtRaw }] = await Promise.all([
    c.env.DB.prepare(
      `SELECT ${PRODUCT_CARD_FIELDS} FROM products p WHERE p.status = 'published' AND p.id != ?1 AND p.category_id = ?2 ORDER BY p.rating_count DESC LIMIT 4`
    ).bind(p.id, p.category_id).all(),
    c.env.DB.prepare(
      `SELECT ${PRODUCT_CARD_FIELDS} FROM products p WHERE p.status = 'published' AND p.id != ?1 AND p.collection = ?2 ORDER BY ${effectivePriceSQL} DESC LIMIT 2`
    ).bind(p.id, p.collection).all(),
  ]);
  const rIds = [...relatedRaw, ...fbtRaw].map((r) => r.id);

  const product = decorateProducts([p], images, variants, stockMap)[0];
  delete product.status; // internal
  return ok(c, {
    product: { ...product, specs: safeSpecs(p.specs), size_guide: p.size_guide, shipping_note: p.shipping_note, care_note: p.care_note, seo_title: p.seo_title, seo_description: p.seo_description, weight_grams: p.weight_grams },
    images: imgs,
    reviews: revs,
    related: decorateProducts(relatedRaw, await productImages(c.env.DB, relatedRaw.map((r) => r.id)), await productVariants(c.env.DB, relatedRaw.map((r) => r.id)), await baseStock(c.env.DB, relatedRaw.map((r) => r.id))),
    frequently_bought: decorateProducts(fbtRaw, await productImages(c.env.DB, fbtRaw.map((r) => r.id)), await productVariants(c.env.DB, fbtRaw.map((r) => r.id)), await baseStock(c.env.DB, fbtRaw.map((r) => r.id))),
  });
});

const safeSpecs = (s) => { try { return JSON.parse(s) || []; } catch { return []; } };

/* ---------- CMS-driven info page ---------- */
storefront.get("/pages/:slug", async (c) => {
  const page = await getPage(c.env.DB, c.req.param("slug"));
  if (!page) throw notFound("This page could not be found.");
  return ok(c, { page });
});

/* ---------- delivery zones (checkout quotes) ---------- */
storefront.get("/delivery-zones", async (c) => {
  const { results } = await c.env.DB.prepare(`SELECT id, name, districts, charge, eta_days FROM delivery_zones WHERE is_active = 1 ORDER BY sort_order`).all();
  return ok(c, { zones: results.map((z) => ({ ...z, districts: safeJSON(z.districts) || [] })) });
});

/* ---------- approved reviews are read on the PDP; POST lives in account routes ---------- */
storefront.get("/products/:slug/reviews", async (c) => {
  const p = await getProductBySlug(c.env.DB, c.req.param("slug"));
  if (!p) throw notFound();
  const { results } = await c.env.DB.prepare(
    `SELECT id, author_name, rating, title, body, is_verified_purchase, admin_reply, created_at
       FROM reviews WHERE product_id = ?1 AND status = 'approved' ORDER BY created_at DESC`
  ).bind(p.id).all();
  return ok(c, { reviews: results });
});

/* ---------- sitemap ---------- */
storefront.get("/sitemap.xml", async (c) => {
  const base = c.env.SITE_URL || "http://localhost:8787";
  const [{ results: products }, { results: categories }, { results: pages }] = await Promise.all([
    c.env.DB.prepare(`SELECT slug, updated_at FROM products WHERE status = 'published'`).all(),
    c.env.DB.prepare(`SELECT slug FROM categories WHERE is_active = 1`).all(),
    c.env.DB.prepare(`SELECT slug, updated_at FROM pages WHERE status = 'published'`).all(),
  ]);
  const urls = [
    ...["", "/collections", "/pages/about", "/pages/contact", "/pages/faq", "/pages/privacy", "/pages/terms", "/pages/shipping-returns", "/pages/care-guide"].map((p) => ({ loc: p, prio: p ? "0.7" : "1.0" })),
    ...categories.map((x) => ({ loc: `/collections?category=${x.slug}`, prio: "0.8" })),
    ...products.map((x) => ({ loc: `/products/${x.slug}`, prio: "0.9", mod: x.updated_at })),
    ...pages.map((x) => ({ loc: `/pages/${x.slug}`, prio: "0.5", mod: x.updated_at })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${base}${u.loc}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ""}<priority>${u.prio}</priority></url>`).join("\n")}
</urlset>`;
  return c.text(xml, 200, { "Content-Type": "application/xml" });
});

export { bad };
