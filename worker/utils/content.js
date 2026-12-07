/* CMS content aggregation — one place that assembles site chrome (settings, nav, footer),
   homepage sections, banners and pages. Components stay presentation-only; everything here is editable. */

const SETTINGS_KEYS = [
  "brand.name", "brand.tagline", "contact.email", "contact.phone", "contact.whatsapp", "contact.address", "contact.hours",
  "social.instagram", "social.facebook", "social.pinterest",
  "seo.default_title", "seo.default_description",
  "currency.symbol", "payments.bkash_number", "payments.nagad_number", "payments.rocket_number", "payments.note",
  "shipping.announcement",
];

export async function getSettings(db) {
  const { results } = await db.prepare(`SELECT key, value FROM settings`).all();
  const map = {};
  for (const r of results) map[r.key] = r.value;
  return map;
}

export async function getSettingsSubset(db) {
  const rows = await getSettings(db);
  const out = {};
  for (const k of SETTINGS_KEYS) if (k in rows) out[k] = rows[k];
  return out;
}

export async function getNav(db, menu) {
  const { results } = await db.prepare(
    `SELECT label, href, sort_order FROM nav_items WHERE menu = ?1 AND is_active = 1 ORDER BY sort_order`
  ).bind(menu).all();
  return results;
}

export async function getSiteContent(db) {
  const [settings, header, footer1, footer2, footer3] = await Promise.all([
    getSettingsSubset(db),
    getNav(db, "header"),
    getNav(db, "footer_col1"),
    getNav(db, "footer_col2"),
    getNav(db, "footer_col3"),
  ]);
  return {
    settings,
    nav: { header, footer: [
      { title: "Explore", links: footer1 },
      { title: "Client services", links: footer2 },
      { title: "Follow", links: footer3 },
    ] },
  };
}

export async function getHomeSections(db) {
  const { results } = await db.prepare(
    `SELECT key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone FROM homepage_sections WHERE status = 'published' ORDER BY sort_order`
  ).all();
  return results.map((r) => ({ ...r, config: safeJSON(r.config) }));
}

export async function getBanners(db, placement = "home_hero") {
  const nowISO = new Date().toISOString();
  const { results } = await db.prepare(
    `SELECT * FROM banners WHERE placement = ?1 AND status = 'published'
       AND (starts_at IS NULL OR starts_at <= ?2) AND (ends_at IS NULL OR ends_at >= ?2)
     ORDER BY sort_order`
  ).bind(placement, nowISO).all();
  return results;
}

export async function getPage(db, slug) {
  const row = await db.prepare(`SELECT slug, title, content, seo_title, seo_description, status FROM pages WHERE slug = ?1`)
    .bind(slug).first();
  if (!row || row.status !== "published") return null;
  return { ...row, blocks: safeJSON(row.content) || [] };
}

export async function getTestimonials(db) {
  const { results } = await db.prepare(
    `SELECT quotation, name, portrait, is_verified_purchase FROM testimonials WHERE status = 'published' ORDER BY sort_order`
  ).all();
  return results;
}

export const safeJSON = (s) => {
  try { return s ? JSON.parse(s) : null; } catch { return null; }
};

export const setSetting = (db, key, value) =>
  db.prepare(`INSERT INTO settings (key, value, updated_at) VALUES (?1, ?2, ?3)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
    .bind(key, String(value ?? ""), new Date().toISOString());
