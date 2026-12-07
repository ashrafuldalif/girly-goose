/* Admin customers + support — customer management, reviews moderation, messages, subscribers. */

import { Hono } from "hono";
import { ok, notFound, bad, str, int, oneOf } from "../../utils/http.js";
import { requireStaff, requireAny, logActivity } from "../../utils/auth.js";

export const adminCustomers = new Hono();

/* ---------- customers ---------- */
adminCustomers.get("/customers", async (c) => {
  await requireAny(c, ["customers:manage", "customers:view"]);
  const q = c.req.query();
  const page = Math.max(1, int(q.page || "1", { name: "page", def: 1 }));
  const conds = [`account_type = 'customer'`];
  const params = [];
  if (q.query) { conds.push(`(full_name LIKE ? OR email LIKE ? OR phone LIKE ?)`); const like = `%${q.query}%`; params.push(like, like, like); }
  const where = conds.join(" AND ");
  const total = (await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM users WHERE ${where}`).bind(...params).first()).n;
  const { results } = await c.env.DB.prepare(
    `SELECT u.id, u.full_name, u.email, u.phone, u.status, u.email_verified_at, u.created_at, u.last_login_at,
            (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
            (SELECT COALESCE(SUM(o.grand_total),0) FROM orders o WHERE o.user_id = u.id AND o.status NOT IN ('cancelled')) AS lifetime_value
       FROM users u WHERE ${where} ORDER BY u.created_at DESC LIMIT 20 OFFSET ?`
  ).bind(...params, (page - 1) * 20).all();
  return ok(c, { customers: results, total, page, pages: Math.max(1, Math.ceil(total / 20)) });
});

adminCustomers.get("/customers/:id", async (c) => {
  await requireAny(c, ["customers:manage", "customers:view"]);
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const user = await c.env.DB.prepare(
    `SELECT id, full_name, email, phone, status, email_verified_at, created_at, last_login_at FROM users WHERE id = ?1 AND account_type = 'customer'`
  ).bind(id).first();
  if (!user) throw notFound("Customer not found.");
  const [{ results: orders }, { results: addresses }, { results: reviews }] = await Promise.all([
    c.env.DB.prepare(`SELECT order_number, grand_total, status, payment_status, created_at FROM orders WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 20`).bind(id).all(),
    c.env.DB.prepare(`SELECT * FROM addresses WHERE user_id = ?1`).bind(id).all(),
    c.env.DB.prepare(`SELECT r.*, p.name AS product_name FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.user_id = ?1 ORDER BY r.created_at DESC LIMIT 20`).bind(id).all(),
  ]);
  return ok(c, { customer: user, orders, addresses, reviews });
});

adminCustomers.put("/customers/:id", async (c) => {
  await requireStaff(c, "customers:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const customer = await c.env.DB.prepare(`SELECT * FROM users WHERE id = ?1 AND account_type = 'customer'`).bind(id).first();
  if (!customer) throw notFound("Customer not found.");
  const updates = [];
  const binds = [];
  if (body.full_name !== undefined) { updates.push(`full_name = ?`); binds.push(str(body.full_name, { name: "Name", min: 2, max: 80 })); }
  if (body.phone !== undefined) { updates.push(`phone = ?`); binds.push(str(body.phone, { name: "Phone", required: false, max: 20 })); }
  if (body.status !== undefined) {
    const status = oneOf(body.status, ["active", "blocked"], { name: "status" });
    updates.push(`status = ?`); binds.push(status);
    if (status === "blocked") { updates.push(`token_version = token_version + 1`); }
  }
  if (!updates.length) throw bad("Nothing to update.");
  await c.env.DB.prepare(`UPDATE users SET ${updates.map((u) => u.replace("?", "?")).join(", ")}, updated_at = ? WHERE id = ?`)
    .bind(...binds, new Date().toISOString(), id).run();
  await logActivity(c, c.get("user"), "customer.update", { entityType: "user", entityId: id, detail: body });
  return ok(c, { updated: true });
});

/* ---------- reviews moderation ---------- */
adminCustomers.get("/reviews", async (c) => {
  await requireStaff(c, "reviews:manage");
  const status = c.req.query("status");
  const { results } = await c.env.DB.prepare(
    `SELECT r.*, p.name AS product_name, p.slug FROM reviews r JOIN products p ON p.id = r.product_id
      ${status ? "WHERE r.status = ?1" : ""} ORDER BY r.created_at DESC LIMIT 100`
  ).bind(...(status ? [status] : [])).all();
  return ok(c, { reviews: results });
});

adminCustomers.put("/reviews/:id", async (c) => {
  await requireStaff(c, "reviews:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const review = await c.env.DB.prepare(`SELECT * FROM reviews WHERE id = ?1`).bind(id).first();
  if (!review) throw notFound("Review not found.");
  let status = review.status;
  if (body.status !== undefined) status = oneOf(body.status, ["pending", "approved", "rejected", "removed"], { name: "status" });
  const reply = body.admin_reply !== undefined ? str(body.admin_reply, { name: "Reply", required: false, max: 1000 }) : review.admin_reply;
  await c.env.DB.prepare(`UPDATE reviews SET status = ?2, admin_reply = ?3 WHERE id = ?1`).bind(id, status, reply || null).run();
  // recompute product rating aggregates
  await c.env.DB.prepare(
    `UPDATE products SET
       rating_avg = COALESCE((SELECT ROUND(AVG(rating), 2) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved'), 0),
       rating_count = (SELECT COUNT(*) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved')
     WHERE id = ?1`
  ).bind(review.product_id).run();
  await logActivity(c, c.get("user"), "review.moderate", { entityType: "review", entityId: id, detail: { status } });
  return ok(c, { updated: true });
});

adminCustomers.delete("/reviews/:id", async (c) => {
  await requireStaff(c, "reviews:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const review = await c.env.DB.prepare(`SELECT product_id FROM reviews WHERE id = ?1`).bind(id).first();
  if (!review) throw notFound("Review not found.");
  await c.env.DB.prepare(`DELETE FROM reviews WHERE id = ?1`).bind(id).run();
  await c.env.DB.prepare(
    `UPDATE products SET
       rating_avg = COALESCE((SELECT ROUND(AVG(rating), 2) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved'), 0),
       rating_count = (SELECT COUNT(*) FROM reviews WHERE reviews.product_id = products.id AND reviews.status = 'approved')
     WHERE id = ?1`
  ).bind(review.product_id).run();
  return ok(c, { deleted: true });
});

/* ---------- contact messages + newsletter subscribers ---------- */
adminCustomers.get("/messages", async (c) => {
  await requireAny(c, ["customers:manage", "customers:view"]);
  const { results } = await c.env.DB.prepare(`SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 100`).all();
  return ok(c, { messages: results });
});
adminCustomers.put("/messages/:id", async (c) => {
  await requireStaff(c, "customers:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const status = oneOf(body.status, ["new", "answered", "archived"], { name: "status" });
  await c.env.DB.prepare(`UPDATE contact_messages SET status = ?2 WHERE id = ?1`).bind(id, status).run();
  return ok(c, { updated: true });
});

adminCustomers.get("/subscribers", async (c) => {
  await requireStaff(c, "content:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 500`).all();
  return ok(c, { subscribers: results });
});
