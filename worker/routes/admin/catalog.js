/* Admin catalog — products CRUD, categories, brands, inventory adjustments, media library. */

import { Hono } from "hono";
import { ok, bad, notFound, conflict, str, int, bool, oneOf, parsePaisa, slugify } from "../../utils/http.js";
import { requireStaff, requireAny, logActivity } from "../../utils/auth.js";

export const adminCatalog = new Hono();

const ensurePerm = async (c, perm, anyOf) => (anyOf ? requireAny(c, anyOf) : requireStaff(c, perm));

/* =========================================================================
   PRODUCTS
   ========================================================================= */
adminCatalog.get("/products", async (c) => {
  await ensurePerm(c, "products:manage");
  const q = c.req.query();
  const page = Math.max(1, int(q.page || "1", { name: "page", def: 1 }));
  const limit = Math.min(50, int(q.limit || "20", { name: "limit", def: 20 }));
  const conds = ["1=1"];
  const params = [];
  if (q.query) { conds.push(`(p.name LIKE ? OR p.sku LIKE ?)`); params.push(`%${q.query}%`, `%${q.query}%`); }
  if (q.status) { conds.push(`p.status = ?`); params.push(q.status); }
  const { results } = await c.env.DB.prepare(
    `SELECT p.id, p.name, p.slug, p.sku, p.status, p.price, p.sale_price, p.sale_starts_at, p.sale_ends_at, p.is_featured, p.is_new,
            p.collection, c.name AS category, b.name AS brand,
            COALESCE((SELECT SUM(quantity) FROM inventory i WHERE i.product_id = p.id), 0) AS stock,
            (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status='pending') AS pending_reviews
       FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN brands b ON b.id = p.brand_id
      WHERE ${conds.join(" AND ")} ORDER BY p.updated_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, (page - 1) * limit).all();
  const total = (await c.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM products p LEFT JOIN categories c ON c.id = p.category_id LEFT JOIN brands b ON b.id = p.brand_id WHERE ${conds.join(" AND ")}`
  ).bind(...params).first()).n;
  return ok(c, { products: results, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

adminCatalog.get("/products/:id", async (c) => {
  await ensurePerm(c, "products:manage");
  const db = c.env.DB;
  const p = await db.prepare(`SELECT * FROM products WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).first();
  if (!p) throw notFound("Product not found.");
  const [{ results: images }, { results: variants }, { results: inventory }] = await Promise.all([
    db.prepare(`SELECT url, alt, sort_order FROM product_images WHERE product_id = ?1 ORDER BY sort_order`).bind(p.id).all(),
    db.prepare(`SELECT id, name, value, price_delta, sort_order FROM product_variants WHERE product_id = ?1 ORDER BY name, sort_order`).bind(p.id).all(),
    db.prepare(`SELECT variant_id, quantity, low_stock_threshold FROM inventory WHERE product_id = ?1`).bind(p.id).all(),
  ]);
  return ok(c, {
    product: { ...p, specs: safeJSONArr(p.specs) },
    images, variants,
    inventory: Object.fromEntries(inventory.map((r) => [r.variant_id ?? "base", r])),
  });
});

adminCatalog.post("/products", async (c) => {
  await ensurePerm(c, "products:create", ["products:create", "products:manage"]);
  const body = await c.req.json().catch(() => ({}));
  const p = await productInput(c.env.DB, body);
  const nowISO = new Date().toISOString();
  const res = await c.env.DB.prepare(
    `INSERT INTO products (name, slug, sku, category_id, brand_id, collection, short_description, description, material, specs,
       price, sale_price, sale_starts_at, sale_ends_at, size_guide, shipping_note, care_note, status, is_featured, is_new, seo_title, seo_description, sort_order, created_at, updated_at)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24,?24)`
  ).bind(...p.binds, nowISO).run();
  const pid = res.meta.last_row_id;
  await writeChildren(c.env.DB, pid, p, { actorEmail: c.get("user").email });
  await logActivity(c, c.get("user"), "product.create", { entityType: "product", entityId: pid, detail: { name: p.name } });
  return ok(c, { id: pid });
});

adminCatalog.put("/products/:id", async (c) => {
  await ensurePerm(c, "products:edit", ["products:edit", "products:manage"]);
  const pid = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const p = await productInput(c.env.DB, body);
  const nowISO = new Date().toISOString();
  await c.env.DB.prepare(
    `UPDATE products SET name=?2, slug=?3, sku=?4, category_id=?5, brand_id=?6, collection=?7, short_description=?8, description=?9,
       material=?10, specs=?11, price=?12, sale_price=?13, sale_starts_at=?14, sale_ends_at=?15, size_guide=?16, shipping_note=?17,
       care_note=?18, status=?19, is_featured=?20, is_new=?21, seo_title=?22, seo_description=?23, updated_at=?24 WHERE id = ?1`
  ).bind(pid, ...p.binds, nowISO).run();
  await writeChildren(c.env.DB, pid, p, { reconcileStock: true, actorEmail: c.get("user").email });
  await logActivity(c, c.get("user"), "product.update", { entityType: "product", entityId: pid, detail: { name: p.name } });
  return ok(c, { updated: true });
});

adminCatalog.delete("/products/:id", async (c) => {
  await ensurePerm(c, "products:delete", ["products:delete", "products:manage"]);
  const pid = int(c.req.param("id"), { name: "id", min: 1 });
  const orderRef = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM order_items WHERE product_id = ?1`).bind(pid).first();
  if (orderRef.n > 0) {
    await c.env.DB.prepare(`UPDATE products SET status = 'archived', updated_at = ?2 WHERE id = ?1`).bind(pid, new Date().toISOString()).run();
    return ok(c, { archived: true, note: "This piece appears in historical orders, so it was archived instead of deleted." });
  }
  await c.env.DB.prepare(`DELETE FROM products WHERE id = ?1`).bind(pid).run();
  await logActivity(c, c.get("user"), "product.delete", { entityType: "product", entityId: pid });
  return ok(c, { deleted: true });
});

/* bulk publish/unpublish/archive */
adminCatalog.post("/products/bulk", async (c) => {
  await ensurePerm(c, "products:manage");
  const body = await c.req.json().catch(() => ({}));
  const ids = Array.isArray(body.ids) ? body.ids.map((x) => int(x, { name: "ids" })).filter(Boolean) : [];
  const status = oneOf(body.status, ["published", "draft", "archived"], { name: "status" });
  if (!ids.length) throw bad("Select at least one product.");
  const qs = ids.map(() => "?").join(",");
  await c.env.DB.prepare(`UPDATE products SET status = ?1, updated_at = ?2 WHERE id IN (${qs})`).bind(status, new Date().toISOString(), ...ids).run();
  await logActivity(c, c.get("user"), "product.bulk", { detail: { ids, status } });
  return ok(c, { updated: ids.length });
});

async function productInput(db, body) {
  const name = str(body.name, { name: "Name", min: 2, max: 140 });
  const slug = slugify(str(body.slug, { name: "Slug", required: false, max: 140, def: name }));
  const sku = str(body.sku, { name: "SKU", min: 2, max: 60 }).toUpperCase();
  // uniqueness
  const clash = await db.prepare(`SELECT id, slug FROM products WHERE slug = ?1 AND id != ?2`).bind(slug, int(body.id, { name: "id", min: 0, def: 0 })).first();
  if (clash) throw conflict(`The slug "${slug}" is already in use.`);
  const skuClash = await db.prepare(`SELECT id FROM products WHERE sku = ?1 AND id != ?2`).bind(sku, int(body.id, { name: "id", min: 0, def: 0 })).first();
  if (skuClash) throw conflict(`SKU "${sku}" already exists.`);
  const specs = Array.isArray(body.specs) ? body.specs.filter((s) => s && s.label).map((s) => ({ label: String(s.label).slice(0, 80), value: String(s.value ?? "").slice(0, 200) })) : [];
  const price = parsePaisa(body.price, { name: "Price" });
  let sale = null;
  if (body.sale_price !== null && body.sale_price !== undefined && body.sale_price !== "") {
    sale = parsePaisa(body.sale_price, { name: "Sale price" });
    if (sale >= price) throw bad("Sale price must be below the regular price.", { sale_price: "invalid" });
  }
  return {
    name, slug, sku,
    binds: [
      name, slug, sku,
      body.category_id ? int(body.category_id, { name: "category", min: 1 }) : null,
      body.brand_id ? int(body.brand_id, { name: "brand", min: 1 }) : null,
      str(body.collection, { name: "Collection", required: false, max: 90, def: null }),
      str(body.short_description, { name: "Short description", required: false, max: 200, def: null }),
      str(body.description, { name: "Description", required: false, max: 8000, def: null }),
      str(body.material, { name: "Material", required: false, max: 200, def: null }),
      JSON.stringify(specs),
      price, sale,
      str(body.sale_starts_at, { name: "Sale start", required: false, max: 40, def: null }),
      str(body.sale_ends_at, { name: "Sale end", required: false, max: 40, def: null }),
      str(body.size_guide, { name: "Size guide", required: false, max: 1000, def: null }),
      str(body.shipping_note, { name: "Shipping note", required: false, max: 500, def: null }),
      str(body.care_note, { name: "Care note", required: false, max: 500, def: null }),
      oneOf(body.status, ["draft", "published", "archived"], { name: "Status", required: false, def: "draft" }),
      bool(body.is_featured) ? 1 : 0,
      bool(body.is_new) ? 1 : 0,
      str(body.seo_title, { name: "SEO title", required: false, max: 160, def: null }),
      str(body.seo_description, { name: "SEO description", required: false, max: 300, def: null }),
      int(body.sort_order, { name: "Sort order", required: false, def: 0 }),
    ],
    images: Array.isArray(body.images) ? body.images.filter((i) => i && i.url).map((i, k) => ({
      url: String(i.url).slice(0, 500), alt: str(i.alt, { name: "Image alt", required: false, max: 200, def: name }), sort: k,
    })) : [],
    variants: Array.isArray(body.variants) ? body.variants
      .filter((v) => v && v.value)
      .map((v) => ({
        name: str(v.name || "Size", { name: "Variant name", required: false, max: 40, def: "Size" }),
        value: str(v.value, { name: "Variant value", min: 1, max: 60 }),
        price_delta: parsePaisa(v.price_delta || 0, { name: "Variant price" }),
        stock: int(v.stock ?? 0, { name: "Variant stock", min: 0, max: 99999 }),
      })) : [],
    base_stock: int(body.base_stock ?? 0, { name: "Base stock", min: 0, max: 99999 }),
  };
}

async function writeChildren(db, pid, p, { reconcileStock = false, actorEmail = "system" } = {}) {
  // images: replace
  if (reconcileStock) await db.prepare(`DELETE FROM product_images WHERE product_id = ?1`).bind(pid).run();
  for (const img of p.images) {
    await db.prepare(`INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?1,?2,?3,?4)`).bind(pid, img.url, img.alt, img.sort).run();
  }
  // variants + inventory reconciliation
  if (reconcileStock) {
    await db.prepare(`DELETE FROM product_variants WHERE product_id = ?1`).bind(pid).run();
  }
  for (const v of p.variants) {
    let vid;
    if (reconcileStock) {
      vid = (await db.prepare(`INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES (?1,?2,?3,?4,?5)`)
        .bind(pid, v.name, v.value, v.price_delta, 0).run()).meta.last_row_id;
    } else {
      const existing = await db.prepare(`SELECT id FROM product_variants WHERE product_id = ?1 AND name = ?2 AND value = ?3`).bind(pid, v.name, v.value).first();
      vid = existing ? existing.id : (await db.prepare(`INSERT INTO product_variants (product_id, name, value, price_delta, sort_order) VALUES (?1,?2,?3,?4,0)`)
        .bind(pid, v.name, v.value, v.price_delta).run()).meta.last_row_id;
    }
    const cur = await db.prepare(`SELECT quantity FROM inventory WHERE product_id = ?1 AND variant_id = ?2`).bind(pid, vid).first();
    if (cur && cur.quantity !== v.stock) {
      await db.prepare(`UPDATE inventory SET quantity = ?3 WHERE product_id = ?1 AND variant_id = ?2`).bind(pid, vid, v.stock).run();
      await db.prepare(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email) VALUES (?1,?2,?3,'adjustment','Product edit',?4)`)
        .bind(pid, vid, v.stock - cur.quantity, actorEmail).run();
    } else if (!cur) {
      await db.prepare(`INSERT INTO inventory (product_id, variant_id, quantity) VALUES (?1,?2,?3)`).bind(pid, vid, v.stock).run();
    }
  }
  // base stock (products without variants)
  if (!p.variants.length) {
    const cur = await db.prepare(`SELECT quantity FROM inventory WHERE product_id = ?1 AND variant_id IS NULL`).bind(pid).first();
    if (cur && cur.quantity !== p.base_stock) {
      await db.prepare(`UPDATE inventory SET quantity = ?2 WHERE product_id = ?1 AND variant_id IS NULL`).bind(pid, p.base_stock).run();
      await db.prepare(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email) VALUES (?1, NULL, ?2, 'adjustment', 'Product edit', ?3)`)
        .bind(pid, p.base_stock - cur.quantity, actorEmail).run();
    } else if (!cur) {
      await db.prepare(`INSERT INTO inventory (product_id, variant_id, quantity) VALUES (?1, NULL, ?2)`).bind(pid, p.base_stock).run();
    }
  }
}

const safeJSONArr = (s) => { try { return JSON.parse(s) || []; } catch { return []; } };

/* =========================================================================
   CATEGORIES + BRANDS
   ========================================================================= */
adminCatalog.get("/categories", async (c) => {
  await ensurePerm(c, "categories:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM categories ORDER BY sort_order`).all();
  return ok(c, { categories: results });
});
adminCatalog.post("/categories", async (c) => {
  await ensurePerm(c, "categories:manage");
  const body = await c.req.json().catch(() => ({}));
  const name = str(body.name, { name: "Name", min: 2, max: 80 });
  const slug = slugify(str(body.slug, { name: "Slug", required: false, def: name, max: 90 }));
  const res = await c.env.DB.prepare(
    `INSERT INTO categories (parent_id, name, slug, description, image, sort_order, is_active) VALUES (?1,?2,?3,?4,?5,?6,?7)`
  ).bind(body.parent_id ? int(body.parent_id, { name: "parent", min: 1 }) : null, name, slug,
    str(body.description, { name: "Description", required: false, max: 500, def: null }),
    str(body.image, { name: "Image", required: false, max: 400, def: null }),
    int(body.sort_order, { name: "Sort order", required: false, def: 0 }), bool(body.is_active, true) ? 1 : 0).run();
  return ok(c, { id: res.meta.last_row_id });
});
adminCatalog.put("/categories/:id", async (c) => {
  await ensurePerm(c, "categories:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const name = str(body.name, { name: "Name", min: 2, max: 80 });
  const slug = slugify(str(body.slug, { name: "Slug", required: false, def: name, max: 90 }));
  await c.env.DB.prepare(
    `UPDATE categories SET parent_id=?2, name=?3, slug=?4, description=?5, image=?6, sort_order=?7, is_active=?8, updated_at=?9 WHERE id=?1`
  ).bind(id, body.parent_id ? int(body.parent_id, { name: "parent", min: 1 }) : null, name, slug,
    str(body.description, { name: "Description", required: false, max: 500, def: null }),
    str(body.image, { name: "Image", required: false, max: 400, def: null }),
    int(body.sort_order, { name: "Sort order", required: false, def: 0 }), bool(body.is_active, true) ? 1 : 0, new Date().toISOString()).run();
  return ok(c, { updated: true });
});
adminCatalog.delete("/categories/:id", async (c) => {
  await ensurePerm(c, "categories:manage");
  await c.env.DB.prepare(`DELETE FROM categories WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).run();
  return ok(c, { deleted: true });
});

adminCatalog.get("/brands", async (c) => {
  await ensurePerm(c, "categories:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM brands ORDER BY name`).all();
  return ok(c, { brands: results });
});
adminCatalog.post("/brands", async (c) => {
  await ensurePerm(c, "categories:manage");
  const body = await c.req.json().catch(() => ({}));
  const name = str(body.name, { name: "Name", min: 2, max: 80 });
  const res = await c.env.DB.prepare(`INSERT INTO brands (name, slug, description, logo, is_active) VALUES (?1,?2,?3,?4,?5)`)
    .bind(name, slugify(name), str(body.description, { name: "Description", required: false, max: 500, def: null }),
      str(body.logo, { name: "Logo", required: false, max: 400, def: null }), bool(body.is_active, true) ? 1 : 0).run();
  return ok(c, { id: res.meta.last_row_id });
});
adminCatalog.put("/brands/:id", async (c) => {
  await ensurePerm(c, "categories:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const name = str(body.name, { name: "Name", min: 2, max: 80 });
  await c.env.DB.prepare(`UPDATE brands SET name=?2, slug=?3, description=?4, logo=?5, is_active=?6 WHERE id=?1`)
    .bind(id, name, slugify(name), str(body.description, { name: "Description", required: false, max: 500, def: null }),
      str(body.logo, { name: "Logo", required: false, max: 400, def: null }), bool(body.is_active, true) ? 1 : 0).run();
  return ok(c, { updated: true });
});
adminCatalog.delete("/brands/:id", async (c) => {
  await ensurePerm(c, "categories:manage");
  await c.env.DB.prepare(`DELETE FROM brands WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).run();
  return ok(c, { deleted: true });
});

/* =========================================================================
   INVENTORY
   ========================================================================= */
adminCatalog.get("/inventory", async (c) => {
  await ensurePerm(c, "inventory:manage");
  const q = c.req.query();
  const filter = q.filter || "";
  const having = filter === "low" ? `HAVING stock > 0 AND stock <= low_threshold` : filter === "out" ? `HAVING stock = 0` : "";
  const { results } = await c.env.DB.prepare(
    `SELECT p.id AS product_id, p.name, p.sku, p.status, pv.id AS variant_id, pv.value AS variant,
            i.quantity AS stock, i.low_stock_threshold
       FROM products p
       LEFT JOIN product_variants pv ON pv.product_id = p.id
       LEFT JOIN inventory i ON i.product_id = p.id AND (i.variant_id = pv.id OR (pv.id IS NULL AND i.variant_id IS NULL))
      WHERE p.status != 'archived'
      ORDER BY p.name, pv.sort_order LIMIT 500`
  ).all();
  let rows = results;
  if (filter === "low") rows = results.filter((r) => r.stock > 0 && r.stock <= r.low_stock_threshold);
  if (filter === "out") rows = results.filter((r) => r.stock === 0);
  return ok(c, { inventory: rows });
});

adminCatalog.post("/inventory/adjust", async (c) => {
  await ensurePerm(c, "inventory:manage");
  const body = await c.req.json().catch(() => ({}));
  const product_id = int(body.product_id, { name: "product", min: 1 });
  const variant_id = body.variant_id ? int(body.variant_id, { name: "variant", min: 1 }) : null;
  const delta = int(body.delta, { name: "delta", min: -99999, max: 99999 });
  const reason = oneOf(body.reason, ["restock", "adjustment", "return"], { name: "reason" });
  const reference = str(body.reference, { name: "Reference", required: false, max: 200 });
  const user = c.get("user");
  if (delta === 0) throw bad("Adjustment must be a non-zero quantity.");

  const guard = variant_id
    ? { w: `product_id = ?1 AND variant_id = ?2`, b: [product_id, variant_id] }
    : { w: `product_id = ?1 AND variant_id IS NULL`, b: [product_id] };
  const cur = await c.env.DB.prepare(`SELECT quantity FROM inventory WHERE ${guard.w}`).bind(...guard.b).first();
  if (!cur) throw notFound("No inventory row for this selection.");
  const next = cur.quantity + delta;
  if (next < 0) throw bad(`Adjustment would take stock below zero (current: ${cur.quantity}).`);
  await c.env.DB.prepare(`UPDATE inventory SET quantity = ?2 WHERE ${guard.w}`).bind(...guard.b, next).run();
  await c.env.DB.prepare(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email) VALUES (?1,?2,?3,?4,?5,?6)`)
    .bind(product_id, variant_id, delta, reason, reference || "Manual adjustment", user.email).run();
  await logActivity(c, user, "inventory.adjust", { entityType: "product", entityId: product_id, detail: { delta, reason } });
  return ok(c, { quantity: next });
});

adminCatalog.get("/inventory/movements", async (c) => {
  await ensurePerm(c, "inventory:manage");
  const pid = c.req.query("product_id");
  const { results } = await c.env.DB.prepare(
    `SELECT sm.*, p.name AS product_name, pv.value AS variant FROM stock_movements sm
       JOIN products p ON p.id = sm.product_id LEFT JOIN product_variants pv ON pv.id = sm.variant_id
      ${pid ? "WHERE sm.product_id = ?1" : ""} ORDER BY sm.created_at DESC LIMIT 100`
  ).bind(...(pid ? [int(pid, { name: "product_id", min: 1 })] : [])).all();
  return ok(c, { movements: results });
});

/* =========================================================================
   MEDIA LIBRARY (R2 upload when configured; URL registration otherwise)
   ========================================================================= */
adminCatalog.get("/media", async (c) => {
  await ensurePerm(c, "products:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM media ORDER BY created_at DESC LIMIT 200`).all();
  return ok(c, { media: results, r2: !!c.env.MEDIA });
});

adminCatalog.post("/media", async (c) => {
  await ensurePerm(c, "products:manage");
  if (!c.env.MEDIA) {
    throw bad("Image upload needs an R2 bucket binding named MEDIA in wrangler.jsonc. Until then, paste image URLs directly.");
  }
  const form = await c.req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw bad("Attach a file in the 'file' field.");
  const ALLOWED = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif" };
  const ext = ALLOWED[file.type];
  if (!ext) throw bad("Only PNG, JPEG, WebP or GIF images are accepted.");
  if (file.size > 5 * 1024 * 1024) throw bad("Images must be 5 MB or smaller.");
  const safeName = `${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, "")).slice(0, 60)}${ext}`;
  await c.env.MEDIA.put(safeName, file.stream ? file.stream() : await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  const base = c.env.MEDIA_PUBLIC_BASE || "";
  const url = `${base}/media/${safeName}`;
  await c.env.DB.prepare(`INSERT INTO media (url, filename, mime, size, alt, uploaded_by) VALUES (?1,?2,?3,?4,?5,?6)`)
    .bind(url, safeName, file.type, file.size, str(form.get("alt"), { name: "Alt", required: false, max: 200 }) || null, c.get("user").email).run();
  return ok(c, { url });
});
