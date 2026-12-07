/* Staff-side chat console API — conversation triage, replies, product sharing,
   add-to-customer-cart, special offers, checkout links. Every route is permission-gated. */

import { Hono } from "hono";
import { ok, bad, notFound, str, int, oneOf, conflict } from "../../utils/http.js";
import { requireStaff, logActivity, rateLimit } from "../../utils/auth.js";

export const adminChat = new Hono();
adminChat.use("*", async (c, next) => { await requireStaff(c, "chat:access"); await next(); });

const convWithCustomer = async (db, id) => {
  const conv = await db.prepare(
    `SELECT c.*, u.id AS customer_id, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
            a.full_name AS assignee_name
       FROM conversations c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN users a ON a.id = c.assigned_to
      WHERE c.id = ?1`
  ).bind(id).first();
  return conv;
};

/* conversation list — triage view */
adminChat.get("/chats", async (c) => {
  const q = c.req.query();
  const conds = ["1=1"];
  const params = [];
  if (q.status) { conds.push(`c.status = ?`); params.push(q.status); }
  if (q.query) { conds.push(`(u.full_name LIKE ? OR u.email LIKE ?)`); const like = `%${q.query}%`; params.push(like, like); }
  const { results } = await c.env.DB.prepare(
    `SELECT c.id, c.status, c.assigned_to, a.full_name AS assignee_name, c.updated_at, c.last_message_at,
            u.id AS customer_id, u.full_name AS customer_name, u.email AS customer_email,
            (SELECT body FROM chat_messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
            (SELECT COUNT(*) FROM chat_messages m WHERE m.conversation_id = c.id AND m.sender_type = 'customer' AND m.read_by_staff = 0) AS unread
       FROM conversations c JOIN users u ON u.id = c.user_id
       LEFT JOIN users a ON a.id = c.assigned_to
      WHERE ${conds.join(" AND ")}
      ORDER BY COALESCE(c.last_message_at, c.updated_at) DESC LIMIT 100`
  ).bind(...params).all();
  return ok(c, { conversations: results });
});

/* thread view — marks staff read */
adminChat.get("/chats/:id", async (c) => {
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  const after = Number(c.req.query("after") || 0);
  const { results } = await c.env.DB.prepare(
    `SELECT id, sender_type, sender_id, sender_name, kind, body, meta, created_at FROM chat_messages
      WHERE conversation_id = ?1 AND id > ?2 ORDER BY id ASC LIMIT 300`
  ).bind(id, after).all();
  await c.env.DB.prepare(`UPDATE chat_messages SET read_by_staff = 1 WHERE conversation_id = ?1`).bind(id).run();
  return ok(c, { conversation: conv, messages: results.map((m) => ({ ...m, meta: safeJSON(m.meta) })) });
});

/* reply */
adminChat.post("/chats/:id/reply", async (c) => {
  const user = c.get("user");
  rateLimit({ key: `chatreply:${user.id}`, limit: 60, windowMs: 60_000 });
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  const body = await c.req.json().catch(() => ({}));
  const text = str(body.body, { name: "Message", min: 1, max: 2000 });
  const nowISO = new Date().toISOString();
  const res = await c.env.DB.prepare(
    `INSERT INTO chat_messages (conversation_id, sender_type, sender_id, sender_name, kind, body, read_by_customer, created_at)
     VALUES (?1, 'staff', ?2, ?3, 'text', ?4, 0, ?5)`
  ).bind(id, user.id, `${user.full_name} · Support`, text, nowISO).run();
  await c.env.DB.prepare(`UPDATE conversations SET last_message_at = ?2, updated_at = ?2, status = CASE WHEN status = 'closed' THEN 'open' ELSE 'pending' END WHERE id = ?1`)
    .bind(id, nowISO).run();
  return ok(c, { id: res.meta.last_row_id, created_at: nowISO });
});

/* status */
adminChat.put("/chats/:id/status", async (c) => {
  const user = c.get("user");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const status = oneOf(body.status, ["open", "pending", "resolved", "closed"], { name: "status" });
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  await c.env.DB.prepare(`UPDATE conversations SET status = ?2, updated_at = ?3 WHERE id = ?1`).bind(id, status, new Date().toISOString()).run();
  await c.env.DB.prepare(
    `INSERT INTO chat_messages (conversation_id, sender_type, sender_name, kind, body, created_at)
     VALUES (?1, 'system', 'System', 'system', ?2, ?3)`
  ).bind(id, `Conversation marked ${status} by ${user.full_name}.`, new Date().toISOString()).run();
  await logActivity(c, user, "chat.status", { entityType: "conversation", entityId: id, detail: { status } });
  return ok(c, { updated: true });
});

/* assignment */
adminChat.put("/chats/:id/assign", async (c) => {
  const user = c.get("user");
  await requireStaff(c, "chat:assign");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const staffId = body.staff_id ? int(body.staff_id, { name: "staff_id", min: 1 }) : null;
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  let name = "Unassigned";
  if (staffId) {
    const staff = await c.env.DB.prepare(`SELECT id, full_name FROM users WHERE id = ?1 AND account_type = 'staff' AND status = 'active'`).bind(staffId).first();
    if (!staff) throw bad("That staff member is not available.");
    name = staff.full_name;
  }
  await c.env.DB.prepare(`UPDATE conversations SET assigned_to = ?2, updated_at = ?3 WHERE id = ?1`).bind(id, staffId, new Date().toISOString()).run();
  await c.env.DB.prepare(
    `INSERT INTO chat_messages (conversation_id, sender_type, sender_name, kind, body, created_at)
     VALUES (?1, 'system', 'System', 'system', ?2, ?3)`
  ).bind(id, staffId ? `Conversation assigned to ${name}.` : `Conversation unassigned.`, new Date().toISOString()).run();
  await logActivity(c, user, "chat.assign", { entityType: "conversation", entityId: id, detail: { staffId, name } });
  return ok(c, { assigned: name });
});

/* staff picker for the assignment dropdown (lighter than the full staff:manage list) */
adminChat.get("/chats-staff", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, full_name FROM users WHERE account_type = 'staff' AND status = 'active' ORDER BY full_name`
  ).all();
  return ok(c, { staff: results });
});

/* share a product card AND optionally add it to the customer's real cart */
adminChat.post("/chats/:id/product", async (c) => {
  const user = c.get("user");
  await requireStaff(c, "chat:cart");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  if (!conv.customer_id) throw bad("This conversation has no customer account.");
  const body = await c.req.json().catch(() => ({}));
  const product_id = int(body.product_id, { name: "Product", min: 1 });
  const quantity = Math.min(10, Math.max(1, int(body.quantity || 1, { name: "Quantity", min: 1 })));
  let variant_id = body.variant_id ? int(body.variant_id, { name: "Variant", min: 1 }) : null;

  const product = await c.env.DB.prepare(`SELECT id, name, price, sale_price, sale_starts_at, sale_ends_at FROM products WHERE id = ?1 AND status = 'published'`).bind(product_id).first();
  if (!product) throw notFound("Product not found.");
  if (variant_id) {
    const v = await c.env.DB.prepare(`SELECT id FROM product_variants WHERE id = ?1 AND product_id = ?2`).bind(variant_id, product_id).first();
    if (!v) throw bad("Invalid variant for this product.");
  }
  // same stock discipline as the public cart
  const stockRow = variant_id
    ? await c.env.DB.prepare(`SELECT quantity FROM inventory WHERE product_id = ?1 AND variant_id = ?2`).bind(product_id, variant_id).first()
    : await c.env.DB.prepare(`SELECT quantity FROM inventory WHERE product_id = ?1 AND variant_id IS NULL`).bind(product_id).first();
  if (!stockRow || stockRow.quantity < 1) {
    // auto-select the first variant with stock so staff never add a dead line
    const alt = await c.env.DB.prepare(
      `SELECT pv.id FROM product_variants pv LEFT JOIN inventory i ON i.product_id = pv.product_id AND i.variant_id = pv.id
       WHERE pv.product_id = ?1 AND COALESCE(i.quantity, 0) > 0 ORDER BY pv.sort_order LIMIT 1`
    ).bind(product_id).first();
    if (!alt) throw conflict("This piece is sold out — it cannot be added to the bag.");
    variant_id = alt.id;
  }

  // add to the customer's actual cart (server-resolved ownership)
  let cart = await c.env.DB.prepare(`SELECT id FROM carts WHERE user_id = ?1`).bind(conv.customer_id).first();
  if (!cart) {
    const res = await c.env.DB.prepare(`INSERT INTO carts (user_id) VALUES (?1)`).bind(conv.customer_id).run();
    cart = { id: res.meta.last_row_id };
  }
  await c.env.DB.prepare(
    `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(cart_id, product_id, variant_id) DO UPDATE SET quantity = MIN(99, cart_items.quantity + excluded.quantity)`
  ).bind(cart.id, product_id, variant_id, quantity).run();

  const meta = { productId: product.id, variantId: variant_id, quantity, addedToCart: true };
  await insertProductMessage(c, id, product.id, meta, user);
  await logActivity(c, user, "chat.cart", { entityType: "conversation", entityId: id, detail: { productId: product.id, variantId: variant_id, quantity } });
  return ok(c, { added: true });
});

/* share a product card without touching the cart */
adminChat.post("/chats/:id/share", async (c) => {
  const user = c.get("user");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  const body = await c.req.json().catch(() => ({}));
  const product_id = int(body.product_id, { name: "Product", min: 1 });
  const product = await c.env.DB.prepare(`SELECT id FROM products WHERE id = ?1 AND status = 'published'`).bind(product_id).first();
  if (!product) throw notFound("Product not found.");
  await insertProductMessage(c, id, product.id, { productId: product.id, addedToCart: false }, user);
  return ok(c, { shared: true });
});

/* special offer — creates a real, server-validated coupon and posts the offer card */
adminChat.post("/chats/:id/offer", async (c) => {
  const user = c.get("user");
  await requireStaff(c, "offers:create");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  const body = await c.req.json().catch(() => ({}));
  const type = oneOf(body.type, ["percent", "fixed"], { name: "Discount type" });
  const productIds = Array.isArray(body.product_ids) ? body.product_ids.map((x) => int(x, { name: "product" })).filter(Boolean) : [];
  if (!productIds.length) throw bad("Select at least one product for the offer.");
  let value = 0;
  if (type === "percent") value = int(body.value, { name: "Percent", min: 1, max: 70 });
  else value = parseTaka(body.value, "Amount");
  if (type === "fixed" && value <= 0) throw bad("Fixed amount must be greater than zero.");
  const expiresAt = str(body.expires_at, { name: "Expiry", required: false, max: 40 }) || new Date(Date.now() + 7 * 864e5).toISOString();

  const products = await c.env.DB.prepare(
    `SELECT id, name, price FROM products WHERE id IN (${productIds.map(() => "?").join(",")}) AND status = 'published'`
  ).bind(...productIds).all();
  if (!products.results.length) throw bad("No valid products selected.");

  // real coupon — validated server-side at checkout like any other discount
  const code = `OFFER-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  await c.env.DB.prepare(
    `INSERT INTO coupons (code, type, value, min_purchase, max_uses, max_uses_per_user, starts_at, expires_at, product_ids, category_ids, is_active)
     VALUES (?1, ?2, ?3, 0, 1, 1, ?4, ?5, ?6, '[]', 1)`
  ).bind(code, type, value, new Date().toISOString(), expiresAt, JSON.stringify(products.results.map((p) => p.id))).run();

  const cards = products.results.map((p) => ({
    productId: p.id, name: p.name,
    original: p.sale_price ?? p.price,
    discounted: type === "percent" ? Math.round(p.price * (100 - value) / 100) : Math.max(0, p.price - value),
  }));
  const meta = { code, type, value, expiresAt, products: cards, createdBy: user.email };
  await c.env.DB.prepare(
    `INSERT INTO chat_messages (conversation_id, sender_type, sender_id, sender_name, kind, body, meta, created_at)
     VALUES (?1, 'staff', ?2, ?3, 'offer', ?4, ?5, ?6)`
  ).bind(id, user.id, `${user.full_name} · Support`, "A special offer just for you.", JSON.stringify(meta), new Date().toISOString()).run();
  await logActivity(c, user, "offer.create", { entityType: "conversation", entityId: id, detail: { code, type, value, productIds, expiresAt } });
  return ok(c, { code, meta });
});

/* checkout link — points the customer at their own secure checkout */
adminChat.post("/chats/:id/checkout", async (c) => {
  const user = c.get("user");
  await requireStaff(c, "chat:checkout");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const conv = await convWithCustomer(c.env.DB, id);
  if (!conv) throw notFound("Conversation not found.");
  // no customer data in the URL: checkout always operates on the signed-in customer's own cart,
  // re-validated server-side (prices, stock, discounts) at order time
  const meta = { href: "/checkout", note: "Your bag is ready whenever you are." };
  await c.env.DB.prepare(
    `INSERT INTO chat_messages (conversation_id, sender_type, sender_id, sender_name, kind, body, meta, created_at)
     VALUES (?1, 'staff', ?2, ?3, 'checkout', ?4, ?5, ?6)`
  ).bind(id, user.id, `${user.full_name} · Support`, "Proceed to your checkout whenever you're ready.", JSON.stringify(meta), new Date().toISOString()).run();
  await logActivity(c, user, "chat.checkout", { entityType: "conversation", entityId: id });
  return ok(c, { sent: true });
});

async function insertProductMessage(c, convId, productId, extra, user) {
  const product = await c.env.DB.prepare(
    `SELECT p.id, p.name, p.price, p.sale_price, p.sale_starts_at, p.sale_ends_at,
            (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY sort_order LIMIT 1) AS image
       FROM products p WHERE p.id = ?1`
  ).bind(productId).first();
  const meta = {
    productId: product.id, name: product.name, image: product.image,
    price: product.sale_price ?? product.price, original: product.price,
    ...extra,
  };
  await c.env.DB.prepare(
    `INSERT INTO chat_messages (conversation_id, sender_type, sender_id, sender_name, kind, body, meta, created_at)
     VALUES (?1, 'staff', ?2, ?3, 'product', ?4, ?5, ?6)`
  ).bind(convId, user.id, `${user.full_name} · Support`, extra.addedToCart ? "I've added this piece to your bag for you." : "A piece you may love.", JSON.stringify(meta), new Date().toISOString()).run();
}

const safeJSON = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
function parseTaka(v, name) {
  const n = Number(v);
  if (!Number.isFinite(n)) throw bad(`${name} must be a number.`);
  const paisa = Math.round(n * 100);
  if (paisa < 0 || paisa > 99_999_999) throw bad(`${name} is out of range.`);
  return paisa;
}
