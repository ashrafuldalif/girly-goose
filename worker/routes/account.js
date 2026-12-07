/* Customer account API — profile, addresses, orders, wishlist, reviews, notifications, transactions. */

import { Hono } from "hono";
import { ok, bad, notFound, conflict, str, int, email as emailOf, phoneBD } from "../utils/http.js";
import { assertCsrf, requireUser, logActivity } from "../utils/auth.js";
import { verifyPassword, hashPassword } from "../utils/crypto.js";
import { stockFor } from "../utils/cart.js";

export const account = new Hono();
account.use("*", async (c, next) => { assertCsrf(c); await next(); });
account.use("*", async (c, next) => { await requireUser(c); await next(); });

/* ---------- profile ---------- */
account.get("/profile", async (c) => {
  const user = c.get("user");
  const row = await c.env.DB.prepare(`SELECT id, email, phone, full_name, email_verified_at, created_at FROM users WHERE id = ?1`).bind(user.id).first();
  return ok(c, { user: { ...row, email_verified: !!row.email_verified_at } });
});

account.put("/profile", async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const full_name = str(body.full_name, { name: "Full name", min: 2, max: 80 });
  const phone = phoneBD(body.phone, { required: false });
  await c.env.DB.prepare(`UPDATE users SET full_name = ?1, phone = ?2, updated_at = ?3 WHERE id = ?4`)
    .bind(full_name, phone, new Date().toISOString(), user.id).run();
  await logActivity(c, user, "profile.update", { entityType: "user", entityId: user.id });
  return ok(c, { updated: true });
});

account.put("/password", async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const current = str(body.current_password, { name: "Current password", min: 1, max: 100 });
  const next = str(body.new_password, { name: "New password", min: 8, max: 100 });
  if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) throw bad("New password needs at least 8 characters with letters and numbers.", { new_password: "weak" });
  const row = await c.env.DB.prepare(`SELECT password_hash FROM users WHERE id = ?1`).bind(user.id).first();
  if (!(await verifyPassword(current, row.password_hash))) throw bad("Your current password is incorrect.", { current_password: "invalid" });
  await c.env.DB.prepare(`UPDATE users SET password_hash = ?1, updated_at = ?2 WHERE id = ?3`)
    .bind(await hashPassword(next), new Date().toISOString(), user.id).run();
  await logActivity(c, user, "profile.password", { entityType: "user", entityId: user.id });
  return ok(c, { changed: true });
});

/* ---------- addresses ---------- */
account.get("/addresses", async (c) => {
  const user = c.get("user");
  const { results } = await c.env.DB.prepare(`SELECT * FROM addresses WHERE user_id = ?1 ORDER BY is_default DESC, id DESC`).bind(user.id).all();
  return ok(c, { addresses: results });
});

account.post("/addresses", async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const a = validateAddress(body);
  const res = await c.env.DB.prepare(
    `INSERT INTO addresses (user_id, label, full_name, phone, district, city, area, address_line, postcode, is_default)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)`
  ).bind(user.id, a.label, a.full_name, a.phone, a.district, a.city, a.area, a.address_line, a.postcode, a.is_default).run();
  if (a.is_default) await setDefaultAddress(c.env.DB, user.id, res.meta.last_row_id);
  return ok(c, { id: res.meta.last_row_id });
});

account.put("/addresses/:id", async (c) => {
  const user = c.get("user");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const a = validateAddress(body);
  const owned = await c.env.DB.prepare(`SELECT id FROM addresses WHERE id = ?1 AND user_id = ?2`).bind(id, user.id).first();
  if (!owned) throw notFound("Address not found.");
  await c.env.DB.prepare(
    `UPDATE addresses SET label=?2, full_name=?3, phone=?4, district=?5, city=?6, area=?7, address_line=?8, postcode=?9, is_default=?10 WHERE id = ?1`
  ).bind(id, a.label, a.full_name, a.phone, a.district, a.city, a.area, a.address_line, a.postcode, a.is_default).run();
  if (a.is_default) await setDefaultAddress(c.env.DB, user.id, id);
  return ok(c, { updated: true });
});

account.delete("/addresses/:id", async (c) => {
  const user = c.get("user");
  await c.env.DB.prepare(`DELETE FROM addresses WHERE id = ?1 AND user_id = ?2`).bind(int(c.req.param("id"), { name: "id", min: 1 }), user.id).run();
  return ok(c, { deleted: true });
});

const setDefaultAddress = (db, userId, id) =>
  db.batch([
    db.prepare(`UPDATE addresses SET is_default = 0 WHERE user_id = ?1`).bind(userId),
    db.prepare(`UPDATE addresses SET is_default = 1 WHERE id = ?1 AND user_id = ?2`).bind(id, userId),
  ]);

function validateAddress(body) {
  return {
    label: str(body.label, { name: "Label", required: false, max: 40, def: "Home" }),
    full_name: str(body.full_name, { name: "Full name", min: 2, max: 80 }),
    phone: phoneBD(body.phone),
    district: str(body.district, { name: "District", min: 2, max: 60 }),
    city: str(body.city, { name: "City", min: 1, max: 60 }),
    area: str(body.area, { name: "Area", required: false, max: 80 }),
    address_line: str(body.address_line, { name: "Address", min: 6, max: 300 }),
    postcode: str(body.postcode, { name: "Postcode", required: false, max: 12 }),
    is_default: body.is_default === true || body.is_default === 1 ? 1 : 0,
  };
}

/* ---------- orders ---------- */
account.get("/orders", async (c) => {
  const user = c.get("user");
  const { results } = await c.env.DB.prepare(
    `SELECT o.*, (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_lines
       FROM orders o WHERE o.user_id = ?1 ORDER BY o.created_at DESC LIMIT 100`
  ).bind(user.id).all();
  const withItems = await Promise.all(results.map(async (o) => ({
    ...o,
    items: (await c.env.DB.prepare(`SELECT product_name, variant_name, image, quantity, line_total FROM order_items WHERE order_id = ?1`).bind(o.id).all()).results,
  })));
  return ok(c, { orders: withItems });
});

account.get("/orders/:number", async (c) => {
  const user = c.get("user");
  const order = await c.env.DB.prepare(
    `SELECT * FROM orders WHERE order_number = ?1 AND (user_id = ?2 OR (user_id IS NULL AND email = ?3))`
  ).bind(c.req.param("number"), user.id, user.email).first();
  if (!order) throw notFound("Order not found.");
  const [items, history, payments, shipments, returns] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM order_items WHERE order_id = ?1`).bind(order.id).all(),
    c.env.DB.prepare(`SELECT status, note, created_at FROM order_status_history WHERE order_id = ?1 ORDER BY created_at`).bind(order.id).all(),
    c.env.DB.prepare(`SELECT id, method, amount, status, transaction_id, created_at FROM payments WHERE order_id = ?1`).bind(order.id).all(),
    c.env.DB.prepare(`SELECT courier_name, tracking_number, status, shipped_at, delivered_at FROM shipments WHERE order_id = ?1`).bind(order.id).all(),
    c.env.DB.prepare(`SELECT id, reason, status, admin_note, created_at FROM returns WHERE order_id = ?1`).bind(order.id).all(),
  ]);
  return ok(c, { order, items: items.results, history: history.results, payments: payments.results, shipments: shipments.results, returns: returns.results });
});

account.post("/orders/:number/cancel", async (c) => {
  const user = c.get("user");
  const order = await c.env.DB.prepare(`SELECT * FROM orders WHERE order_number = ?1 AND user_id = ?2`)
    .bind(c.req.param("number"), user.id).first();
  if (!order) throw notFound("Order not found.");
  if (!["pending", "confirmed"].includes(order.status)) {
    throw conflict("This order has already entered preparation. Contact our concierge to request a cancellation.");
  }
  if (order.payment_status === "paid") throw conflict("Paid orders cannot be self-cancelled. Request a return instead.");
  await cancelOrder(c.env.DB, order, `Cancelled by ${user.email}`);
  await logActivity(c, user, "order.cancel", { entityType: "order", entityId: order.order_number });
  return ok(c, { cancelled: true });
});

export async function cancelOrder(db, order, note) {
  const items = await db.prepare(`SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?1`).bind(order.id).all();
  const stmts = [
    db.prepare(`UPDATE orders SET status = 'cancelled', updated_at = ?2 WHERE id = ?1`).bind(order.id, new Date().toISOString()),
    db.prepare(`INSERT INTO order_status_history (order_id, status, note, actor_email) VALUES (?1, 'cancelled', ?2, 'customer')`).bind(order.id, note),
  ];
  for (const it of items.results) {
    const guard = it.variant_id
      ? { w: `product_id = ?1 AND variant_id = ?2`, b: [it.product_id, it.variant_id] }
      : { w: `product_id = ?1 AND variant_id IS NULL`, b: [it.product_id] };
    stmts.push(db.prepare(`UPDATE inventory SET quantity = quantity + ${it.quantity} WHERE ${guard.w}`).bind(...guard.b));
    stmts.push(db.prepare(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference) VALUES (?1, ?2, ?3, 'cancellation', ?4)`)
      .bind(it.product_id, it.variant_id, it.quantity, order.order_number));
  }
  await db.batch(stmts);
}

account.post("/orders/:number/return", async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const order = await c.env.DB.prepare(`SELECT * FROM orders WHERE order_number = ?1 AND user_id = ?2`)
    .bind(c.req.param("number"), user.id).first();
  if (!order) throw notFound("Order not found.");
  if (!["delivered", "completed"].includes(order.status)) throw conflict("Returns open once the order is delivered.");
  const open = await c.env.DB.prepare(`SELECT id FROM returns WHERE order_id = ?1 AND status IN ('requested','approved','received')`).bind(order.id).first();
  if (open) throw conflict("There is already an open return request for this order.");
  const reason = str(body.reason, { name: "Reason", min: 3, max: 120 });
  const detail = str(body.detail, { name: "Detail", required: false, max: 1000 });
  await c.env.DB.prepare(`INSERT INTO returns (order_id, user_id, reason, detail, refund_method) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(order.id, user.id, reason, detail || null, str(body.refund_method, { name: "Refund method", required: false, max: 40 })).run();
  await c.env.DB.prepare(`INSERT INTO order_status_history (order_id, status, note, actor_email) VALUES (?1, ?2, 'Return requested', 'customer')`)
    .bind(order.id, order.status).run();
  return ok(c, { requested: true });
});

/* ---------- wishlist ---------- */
account.get("/wishlist", async (c) => {
  const user = c.get("user");
  const wl = await c.env.DB.prepare(`SELECT id FROM wishlists WHERE user_id = ?1`).bind(user.id).first();
  if (!wl) return ok(c, { items: [] });
  const { results } = await c.env.DB.prepare(
    `SELECT p.id, p.name, p.slug, p.material, p.price, p.sale_price, p.sale_starts_at, p.sale_ends_at,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY sort_order LIMIT 1) AS image
       FROM wishlist_items wi JOIN products p ON p.id = wi.product_id
      WHERE wi.wishlist_id = ?1 AND p.status = 'published' ORDER BY wi.created_at DESC`
  ).bind(wl.id).all();
  return ok(c, { items: results });
});

account.post("/wishlist/:productId", async (c) => {
  const user = c.get("user");
  const pid = int(c.req.param("productId"), { name: "product", min: 1 });
  const wl = await c.env.DB.prepare(`SELECT id FROM wishlists WHERE user_id = ?1`).bind(user.id).first();
  const wlId = wl?.id ?? (await c.env.DB.prepare(`INSERT INTO wishlists (user_id) VALUES (?1)`).bind(user.id).run()).meta.last_row_id;
  const product = await c.env.DB.prepare(`SELECT id FROM products WHERE id = ?1 AND status = 'published'`).bind(pid).first();
  if (!product) throw notFound("Product not found.");
  await c.env.DB.prepare(`INSERT INTO wishlist_items (wishlist_id, product_id) VALUES (?1, ?2) ON CONFLICT(wishlist_id, product_id) DO NOTHING`).bind(wlId, pid).run();
  return ok(c, { wishlisted: true });
});

account.delete("/wishlist/:productId", async (c) => {
  const user = c.get("user");
  const wl = await c.env.DB.prepare(`SELECT id FROM wishlists WHERE user_id = ?1`).bind(user.id).first();
  if (wl) await c.env.DB.prepare(`DELETE FROM wishlist_items WHERE wishlist_id = ?1 AND product_id = ?2`).bind(wl.id, int(c.req.param("productId"), { name: "product", min: 1 })).run();
  return ok(c, { wishlisted: false });
});

/* ---------- reviews ---------- */
account.post("/reviews", async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const product_id = int(body.product_id, { name: "product", min: 1 });
  const rating = int(body.rating, { name: "rating", min: 1, max: 5 });
  const title = str(body.title, { name: "Title", required: false, max: 120 });
  const bodyText = str(body.body, { name: "Review", min: 10, max: 2000 });

  const product = await c.env.DB.prepare(`SELECT id, name FROM products WHERE id = ?1 AND status = 'published'`).bind(product_id).first();
  if (!product) throw notFound("Product not found.");
  const dup = await c.env.DB.prepare(`SELECT id FROM reviews WHERE product_id = ?1 AND user_id = ?2 AND status != 'removed'`).bind(product_id, user.id).first();
  if (dup) throw conflict("You have already reviewed this piece.");
  const purchased = await c.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM orders o JOIN order_items oi ON oi.order_id = o.id
      WHERE o.user_id = ?1 AND oi.product_id = ?2 AND o.status IN ('delivered','completed')`
  ).bind(user.id, product_id).first();
  await c.env.DB.prepare(
    `INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, is_verified_purchase)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', ?7)`
  ).bind(product_id, user.id, user.full_name, rating, title || null, bodyText, purchased.n > 0 ? 1 : 0).run();
  return ok(c, { submitted: true, note: "Your review will appear once our team approves it." });
});

/* ---------- notifications ---------- */
account.get("/notifications", async (c) => {
  const user = c.get("user");
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM notifications WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 50`
  ).bind(user.id).all();
  const unread = results.filter((r) => !r.is_read).length;
  return ok(c, { notifications: results, unread });
});

account.put("/notifications/read", async (c) => {
  const user = c.get("user");
  await c.env.DB.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?1`).bind(user.id).run();
  return ok(c, { read: true });
});

/* ---------- transactions (payments visible to the customer) ---------- */
account.get("/transactions", async (c) => {
  const user = c.get("user");
  const { results } = await c.env.DB.prepare(
    `SELECT p.id, p.method, p.amount, p.status, p.created_at, o.order_number
       FROM payments p JOIN orders o ON o.id = p.order_id
      WHERE o.user_id = ?1 ORDER BY p.created_at DESC LIMIT 100`
  ).bind(user.id).all();
  return ok(c, { transactions: results });
});
