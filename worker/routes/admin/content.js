/* Admin CMS — banners, homepage sections (reorder/enable/disable), navigation, pages, testimonials, settings. */

import { Hono } from "hono";
import { ok, notFound, bad, str, int, bool, oneOf } from "../../utils/http.js";
import { requireStaff, logActivity } from "../../utils/auth.js";
import { getSettings, setSetting } from "../../utils/content.js";

export const adminContent = new Hono();

/* ---------- settings ---------- */
adminContent.get("/settings", async (c) => {
  await requireStaff(c, "content:manage");
  return ok(c, { settings: await getSettings(c.env.DB) });
});

adminContent.put("/settings", async (c) => {
  await requireStaff(c, "settings:manage");
  const body = await c.req.json().catch(() => ({}));
  if (!body.settings || typeof body.settings !== "object") throw bad("Provide a settings object.");
  for (const [key, value] of Object.entries(body.settings)) {
    if (!/^[a-z0-9_.]+$/i.test(key)) throw bad(`Invalid setting key "${key}".`);
    await setSetting(c.env.DB, key, value);
  }
  await logActivity(c, c.get("user"), "settings.update", { detail: { keys: Object.keys(body.settings) } });
  return ok(c, { updated: true });
});

/* ---------- banners ---------- */
adminContent.get("/banners", async (c) => {
  await requireStaff(c, "content:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM banners ORDER BY placement, sort_order`).all();
  return ok(c, { banners: results });
});

function bannerInput(body) {
  return [
    str(body.title, { name: "Title", min: 2, max: 120 }),
    str(body.eyebrow, { name: "Eyebrow", required: false, max: 120 }),
    str(body.image, { name: "Image", min: 1, max: 500 }),
    str(body.image_mobile, { name: "Mobile image", required: false, max: 500 }),
    str(body.link_label, { name: "Link label", required: false, max: 80 }),
    str(body.link_href, { name: "Link href", required: false, max: 300 }),
    oneOf(body.placement, ["home_hero", "home_strip", "category"], { name: "Placement", required: false, def: "home_hero" }),
    oneOf(body.tone, ["dark", "light", "warm"], { name: "Tone", required: false, def: "dark" }),
    int(body.sort_order, { name: "Sort order", required: false, def: 0 }),
    oneOf(body.status, ["draft", "published"], { name: "Status", required: false, def: "published" }),
  ];
}

adminContent.post("/banners", async (c) => {
  await requireStaff(c, "content:manage");
  const body = await c.req.json().catch(() => ({}));
  const b = bannerInput(body);
  const res = await c.env.DB.prepare(
    `INSERT INTO banners (title, eyebrow, image, image_mobile, link_label, link_href, placement, tone, sort_order, status) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)`
  ).bind(...b).run();
  return ok(c, { id: res.meta.last_row_id });
});

adminContent.put("/banners/:id", async (c) => {
  await requireStaff(c, "content:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const b = bannerInput(body);
  await c.env.DB.prepare(
    `UPDATE banners SET title=?2, eyebrow=?3, image=?4, image_mobile=?5, link_label=?6, link_href=?7, placement=?8, tone=?9, sort_order=?10, status=?11, updated_at=?12 WHERE id=?1`
  ).bind(id, ...b, new Date().toISOString()).run();
  return ok(c, { updated: true });
});

adminContent.delete("/banners/:id", async (c) => {
  await requireStaff(c, "content:manage");
  await c.env.DB.prepare(`DELETE FROM banners WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).run();
  return ok(c, { deleted: true });
});

/* ---------- homepage sections (the CMS controls content, not design) ---------- */
adminContent.get("/sections", async (c) => {
  await requireStaff(c, "content:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM homepage_sections ORDER BY sort_order`).all();
  return ok(c, { sections: results });
});

adminContent.put("/sections/:id", async (c) => {
  await requireStaff(c, "content:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const section = await c.env.DB.prepare(`SELECT * FROM homepage_sections WHERE id = ?1`).bind(id).first();
  if (!section) throw notFound("Section not found.");
  const config = body.config !== undefined ? JSON.stringify(body.config) : section.config;
  if (body.config !== undefined) { try { JSON.parse(config); } catch { throw bad("Section config must be valid JSON."); } }
  await c.env.DB.prepare(
    `UPDATE homepage_sections SET eyebrow=?2, title=?3, body=?4, cta_label=?5, cta_href=?6, layout=?7, config=?8, image=?9, tone=?10, sort_order=?11, status=?12, updated_at=?13 WHERE id=?1`
  ).bind(id,
    str(body.eyebrow ?? section.eyebrow, { name: "Eyebrow", required: false, max: 150 }),
    str(body.title ?? section.title, { name: "Title", required: false, max: 200 }),
    str(body.body ?? section.body, { name: "Body", required: false, max: 2000 }),
    str(body.cta_label ?? section.cta_label, { name: "CTA label", required: false, max: 80 }),
    str(body.cta_href ?? section.cta_href, { name: "CTA href", required: false, max: 300 }),
    str(body.layout ?? section.layout, { name: "Layout", required: false, max: 40 }),
    config,
    str(body.image ?? section.image, { name: "Image", required: false, max: 500 }),
    oneOf(body.tone ?? section.tone, ["dark", "light", "warm"], { name: "Tone", required: false, def: "dark" }),
    int(body.sort_order ?? section.sort_order, { name: "Sort order", required: false, def: 0 }),
    oneOf(body.status ?? section.status, ["draft", "published"], { name: "Status", required: false, def: "published" }),
    new Date().toISOString()).run();
  await logActivity(c, c.get("user"), "section.update", { entityType: "section", entityId: id });
  return ok(c, { updated: true });
});

adminContent.post("/sections", async (c) => {
  await requireStaff(c, "content:manage");
  const body = await c.req.json().catch(() => ({}));
  const res = await c.env.DB.prepare(
    `INSERT INTO homepage_sections (key, eyebrow, title, body, cta_label, cta_href, layout, config, image, tone, sort_order, status)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)`
  ).bind(
    oneOf(body.key, ["hero", "editorial", "collection", "marquee", "flash_sale", "best_sellers", "new_arrivals", "featured", "brands", "testimonials", "newsletter", "craft", "banner"], { name: "key" }),
    str(body.eyebrow, { name: "Eyebrow", required: false, max: 150 }),
    str(body.title, { name: "Title", required: false, max: 200 }),
    str(body.body, { name: "Body", required: false, max: 2000 }),
    str(body.cta_label, { name: "CTA label", required: false, max: 80 }),
    str(body.cta_href, { name: "CTA href", required: false, max: 300 }),
    str(body.layout, { name: "Layout", required: false, max: 40 }),
    body.config ? JSON.stringify(body.config) : null,
    str(body.image, { name: "Image", required: false, max: 500 }),
    oneOf(body.tone, ["dark", "light", "warm"], { name: "Tone", required: false, def: "dark" }),
    int(body.sort_order, { name: "Sort order", required: false, def: 0 }),
    oneOf(body.status, ["draft", "published"], { name: "Status", required: false, def: "draft" }),
  ).run();
  return ok(c, { id: res.meta.last_row_id });
});

adminContent.delete("/sections/:id", async (c) => {
  await requireStaff(c, "content:manage");
  await c.env.DB.prepare(`DELETE FROM homepage_sections WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).run();
  return ok(c, { deleted: true });
});

/* ---------- navigation ---------- */
adminContent.get("/nav", async (c) => {
  await requireStaff(c, "content:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM nav_items ORDER BY menu, sort_order`).all();
  return ok(c, { items: results });
});
adminContent.post("/nav", async (c) => {
  await requireStaff(c, "content:manage");
  const body = await c.req.json().catch(() => ({}));
  const res = await c.env.DB.prepare(`INSERT INTO nav_items (menu, label, href, sort_order, is_active) VALUES (?1,?2,?3,?4,?5)`)
    .bind(oneOf(body.menu, ["header", "footer_col1", "footer_col2", "footer_col3"], { name: "menu" }),
      str(body.label, { name: "Label", min: 1, max: 60 }),
      str(body.href, { name: "Href", min: 1, max: 300 }),
      int(body.sort_order, { name: "Sort order", required: false, def: 0 }),
      bool(body.is_active, true) ? 1 : 0).run();
  return ok(c, { id: res.meta.last_row_id });
});
adminContent.put("/nav/:id", async (c) => {
  await requireStaff(c, "content:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare(`UPDATE nav_items SET label=?2, href=?3, sort_order=?4, is_active=?5 WHERE id=?1`)
    .bind(id, str(body.label, { name: "Label", min: 1, max: 60 }), str(body.href, { name: "Href", min: 1, max: 300 }),
      int(body.sort_order, { name: "Sort order", required: false, def: 0 }), bool(body.is_active, true) ? 1 : 0).run();
  return ok(c, { updated: true });
});
adminContent.delete("/nav/:id", async (c) => {
  await requireStaff(c, "content:manage");
  await c.env.DB.prepare(`DELETE FROM nav_items WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).run();
  return ok(c, { deleted: true });
});

/* ---------- pages ---------- */
adminContent.get("/pages", async (c) => {
  await requireStaff(c, "content:manage");
  const { results } = await c.env.DB.prepare(`SELECT id, slug, title, seo_title, seo_description, status, updated_at FROM pages ORDER BY slug`).all();
  return ok(c, { pages: results });
});
adminContent.get("/pages/:slug", async (c) => {
  await requireStaff(c, "content:manage");
  const page = await c.env.DB.prepare(`SELECT * FROM pages WHERE slug = ?1`).bind(c.req.param("slug")).first();
  if (!page) throw notFound("Page not found.");
  return ok(c, { page: { ...page, content: safeJSON(page.content) } });
});
adminContent.put("/pages/:slug", async (c) => {
  await requireStaff(c, "content:manage");
  const slug = c.req.param("slug");
  const body = await c.req.json().catch(() => ({}));
  const page = await c.env.DB.prepare(`SELECT id FROM pages WHERE slug = ?1`).bind(slug).first();
  if (!page) throw notFound("Page not found.");
  const blocks = Array.isArray(body.content) ? body.content : null;
  if (!blocks) throw bad("Page content must be an array of blocks.");
  await c.env.DB.prepare(
    `UPDATE pages SET title=?2, content=?3, seo_title=?4, seo_description=?5, status=?6, updated_at=?7 WHERE id=?1`
  ).bind(page.id,
    str(body.title, { name: "Title", min: 2, max: 120 }),
    JSON.stringify(blocks),
    str(body.seo_title, { name: "SEO title", required: false, max: 160 }),
    str(body.seo_description, { name: "SEO description", required: false, max: 300 }),
    oneOf(body.status, ["draft", "published"], { name: "Status", required: false, def: "published" }),
    new Date().toISOString()).run();
  await logActivity(c, c.get("user"), "page.update", { entityType: "page", entityId: slug });
  return ok(c, { updated: true });
});

/* ---------- testimonials ---------- */
adminContent.get("/testimonials", async (c) => {
  await requireStaff(c, "content:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM testimonials ORDER BY sort_order`).all();
  return ok(c, { testimonials: results });
});
adminContent.post("/testimonials", async (c) => {
  await requireStaff(c, "content:manage");
  const body = await c.req.json().catch(() => ({}));
  const res = await c.env.DB.prepare(
    `INSERT INTO testimonials (quotation, name, portrait, is_verified_purchase, status, sort_order) VALUES (?1,?2,?3,?4,?5,?6)`
  ).bind(
    str(body.quotation, { name: "Quotation", min: 10, max: 600 }),
    str(body.name, { name: "Name", min: 2, max: 80 }),
    str(body.portrait, { name: "Portrait", required: false, max: 400 }),
    bool(body.is_verified_purchase, false) ? 1 : 0,
    oneOf(body.status, ["draft", "published"], { name: "Status", required: false, def: "published" }),
    int(body.sort_order, { name: "Sort order", required: false, def: 0 }),
  ).run();
  return ok(c, { id: res.meta.last_row_id });
});
adminContent.put("/testimonials/:id", async (c) => {
  await requireStaff(c, "content:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare(
    `UPDATE testimonials SET quotation=?2, name=?3, portrait=?4, is_verified_purchase=?5, status=?6, sort_order=?7 WHERE id=?1`
  ).bind(id,
    str(body.quotation, { name: "Quotation", min: 10, max: 600 }),
    str(body.name, { name: "Name", min: 2, max: 80 }),
    str(body.portrait, { name: "Portrait", required: false, max: 400 }),
    bool(body.is_verified_purchase, false) ? 1 : 0,
    oneOf(body.status, ["draft", "published"], { name: "Status", required: false, def: "published" }),
    int(body.sort_order, { name: "Sort order", required: false, def: 0 })).run();
  return ok(c, { updated: true });
});
adminContent.delete("/testimonials/:id", async (c) => {
  await requireStaff(c, "content:manage");
  await c.env.DB.prepare(`DELETE FROM testimonials WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).run();
  return ok(c, { deleted: true });
});

const safeJSON = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
