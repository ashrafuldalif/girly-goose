/* Admin orders — list, detail, status transitions, courier assignment, payments, refunds, returns. */

import { Hono } from "hono";
import { ok, bad, notFound, str, int, oneOf, parsePaisa } from "../../utils/http.js";
import { requireStaff, requireAny, logActivity } from "../../utils/auth.js";

export const adminOrders = new Hono();

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "completed", "cancelled", "returned"];

/* ---------- list ---------- */
adminOrders.get("/orders", async (c) => {
  await requireStaff(c, "orders:manage");
  const q = c.req.query();
  const page = Math.max(1, int(q.page || "1", { name: "page", def: 1 }));
  const limit = Math.min(50, int(q.limit || "20", { name: "limit", def: 20 }));
  const conds = ["1=1"];
  const params = [];
  if (q.query) { conds.push(`(o.order_number LIKE ? OR o.full_name LIKE ? OR o.email LIKE ? OR o.phone LIKE ?)`); const like = `%${q.query}%`; params.push(like, like, like, like); }
  if (q.status) { conds.push(`o.status = ?`); params.push(q.status); }
  if (q.payment_status) { conds.push(`o.payment_status = ?`); params.push(q.payment_status); }
  if (q.from) { conds.push(`o.created_at >= ?`); params.push(`${q.from}T00:00:00Z`); }
  if (q.to) { conds.push(`o.created_at <= ?`); params.push(`${q.to}T23:59:59Z`); }
  const where = conds.join(" AND ");
  const total = (await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM orders o WHERE ${where}`).bind(...params).first()).n;
  const { results } = await c.env.DB.prepare(
    `SELECT o.id, o.order_number, o.full_name, o.email, o.phone, o.district, o.city, o.grand_total, o.status, o.payment_status,
            o.shipping_method, o.courier_name, o.tracking_number, o.created_at,
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_lines
       FROM orders o WHERE ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, (page - 1) * limit).all();
  return ok(c, { orders: results, total, page, pages: Math.max(1, Math.ceil(total / limit)), statuses: STATUSES });
});

/* ---------- detail (invoice source) ---------- */
adminOrders.get("/orders/:id", async (c) => {
  await requireStaff(c, "orders:manage");
  const db = c.env.DB;
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const order = await db.prepare(`SELECT * FROM orders WHERE id = ?1`).bind(id).first();
  if (!order) throw notFound("Order not found.");
  const [items, history, payments, shipments, returns] = await Promise.all([
    db.prepare(`SELECT * FROM order_items WHERE order_id = ?1`).bind(id).all(),
    db.prepare(`SELECT status, note, actor_email, created_at FROM order_status_history WHERE order_id = ?1 ORDER BY created_at`).bind(id).all(),
    db.prepare(`SELECT * FROM payments WHERE order_id = ?1`).bind(id).all(),
    db.prepare(`SELECT * FROM shipments WHERE order_id = ?1 ORDER BY id DESC`).bind(id).all(),
    db.prepare(`SELECT * FROM returns WHERE order_id = ?1`).bind(id).all(),
  ]);
  return ok(c, {
    order, items: items.results, history: history.results, payments: payments.results,
    shipments: shipments.results, returns: returns.results,
  });
});

/* ---------- status transitions ---------- */
adminOrders.put("/orders/:id/status", async (c) => {
  await requireAny(c, ["orders:manage", "orders:status"]);
  const db = c.env.DB;
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const status = oneOf(body.status, STATUSES, { name: "status" });
  const note = str(body.note, { name: "Note", required: false, max: 500 });
  const order = await db.prepare(`SELECT * FROM orders WHERE id = ?1`).bind(id).first();
  if (!order) throw notFound("Order not found.");
  if (order.status === status) throw bad("The order is already in this status.");

  // transition rules
  const ALLOWED = {
    pending: ["confirmed", "processing", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered", "returned"],
    delivered: ["completed", "returned"],
    completed: ["returned"],
    cancelled: [],
    returned: [],
  };
  if (!ALLOWED[order.status]?.includes(status)) {
    throw bad(`An order in "${order.status}" cannot move to "${status}".`);
  }
  const nowISO = new Date().toISOString();
  const stmts = [
    db.prepare(`UPDATE orders SET status = ?2, updated_at = ?3 WHERE id = ?1`).bind(id, status, nowISO),
    db.prepare(`INSERT INTO order_status_history (order_id, status, note, actor_email) VALUES (?1, ?2, ?3, ?4)`)
      .bind(id, status, note || null, c.get("user").email),
  ];
  if (status === "cancelled") {
    const items = await db.prepare(`SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?1`).bind(id).all();
    for (const it of items.results) {
      const guard = it.variant_id
        ? { w: `product_id = ?1 AND variant_id = ?2`, b: [it.product_id, it.variant_id] }
        : { w: `product_id = ?1 AND variant_id IS NULL`, b: [it.product_id] };
      stmts.push(db.prepare(`UPDATE inventory SET quantity = quantity + ${it.quantity} WHERE ${guard.w}`).bind(...guard.b));
      stmts.push(db.prepare(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email) VALUES (?1,?2,?3,'cancellation',?4,?5)`)
        .bind(it.product_id, it.variant_id, it.quantity, order.order_number, c.get("user").email));
    }
  }
  if (status === "delivered" && order.payment_status === "unpaid" && order.shipping_method) {
    // COD collected at the door → mark paid
    stmts.push(db.prepare(`UPDATE payments SET status = 'verified', verified_at = ?2, verified_by = ?3 WHERE order_id = ?1 AND method = 'cod' AND status = 'pending'`)
      .bind(id, nowISO, c.get("user").email));
    stmts.push(db.prepare(`UPDATE orders SET payment_status = 'paid' WHERE id = ?1`).bind(id));
  }
  if (status === "delivered" || status === "completed") {
    stmts.push(db.prepare(`UPDATE shipments SET status = 'delivered', delivered_at = ?2 WHERE order_id = ?1 AND status != 'delivered'`).bind(id, nowISO));
  }
  await db.batch(stmts);
  await logActivity(c, c.get("user"), "order.status", { entityType: "order", entityId: order.order_number, detail: { from: order.status, to: status } });
  return ok(c, { updated: true });
});

/* ---------- courier assignment ---------- */
adminOrders.put("/orders/:id/courier", async (c) => {
  await requireStaff(c, "orders:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const courier = str(body.courier_name, { name: "Courier", min: 2, max: 60 });
  const tracking = str(body.tracking_number, { name: "Tracking number", required: false, max: 60 });
  const order = await c.env.DB.prepare(`SELECT id, order_number FROM orders WHERE id = ?1`).bind(id).first();
  if (!order) throw notFound("Order not found.");
  const existing = await c.env.DB.prepare(`SELECT id FROM shipments WHERE order_id = ?1 ORDER BY id DESC LIMIT 1`).bind(id).first();
  const nowISO = new Date().toISOString();
  if (existing) {
    await c.env.DB.prepare(`UPDATE shipments SET courier_name = ?2, tracking_number = ?3, status = ?4, updated_at = ?5 WHERE id = ?1`)
      .bind(existing.id, courier, tracking || null, body.picked_up ? "picked_up" : "created", nowISO).run();
  } else {
    await c.env.DB.prepare(`INSERT INTO shipments (order_id, courier_name, tracking_number, delivery_fee, status, shipped_at) VALUES (?1,?2,?3,?4,?5,?6)`)
      .bind(id, courier, tracking || null, null, body.picked_up ? "picked_up" : "created", body.picked_up ? nowISO : null).run();
  }
  await c.env.DB.prepare(`UPDATE orders SET courier_name = ?2, tracking_number = ?3, updated_at = ?4 WHERE id = ?1`).bind(id, courier, tracking || null, nowISO).run();
  await logActivity(c, c.get("user"), "order.courier", { entityType: "order", entityId: order.order_number, detail: { courier, tracking } });
  return ok(c, { updated: true });
});

/* ---------- payments ---------- */
adminOrders.get("/payments", async (c) => {
  await requireStaff(c, "payments:manage");
  const q = c.req.query();
  const conds = ["1=1"];
  const params = [];
  if (q.status) { conds.push(`p.status = ?`); params.push(q.status); }
  if (q.method) { conds.push(`p.method = ?`); params.push(q.method); }
  const { results } = await c.env.DB.prepare(
    `SELECT p.*, o.order_number, o.full_name, o.email FROM payments p JOIN orders o ON o.id = p.order_id
      WHERE ${conds.join(" AND ")} ORDER BY p.created_at DESC LIMIT 200`
  ).bind(...params).all();
  return ok(c, { payments: results });
});

adminOrders.put("/payments/:id/verify", async (c) => {
  await requireStaff(c, "payments:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const result = oneOf(body.result, ["verified", "failed"], { name: "result" });
  const note = str(body.note, { name: "Note", required: false, max: 300 });
  const payment = await c.env.DB.prepare(`SELECT p.*, o.order_number FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.id = ?1`).bind(id).first();
  if (!payment) throw notFound("Payment not found.");
  if (payment.status === "verified" || payment.status === "refunded") throw bad("This payment is already settled.");
  const nowISO = new Date().toISOString();
  await c.env.DB.batch([
    c.env.DB.prepare(`UPDATE payments SET status = ?2, verified_at = ?3, verified_by = ?4, gateway_reference = ?5 WHERE id = ?1`)
      .bind(id, result, nowISO, c.get("user").email, note || null),
    c.env.DB.prepare(`UPDATE orders SET payment_status = ?2, status = ?3, updated_at = ?4 WHERE id = ?1 AND status = 'pending'`)
      .bind(payment.order_id, result === "verified" ? "paid" : "failed", result === "verified" ? "confirmed" : "pending", nowISO),
    c.env.DB.prepare(`INSERT INTO order_status_history (order_id, status, note, actor_email) VALUES (?1, ?2, ?3, ?4)`)
      .bind(payment.order_id, result === "verified" ? "confirmed" : "pending",
        result === "verified" ? `Payment ${payment.method.toUpperCase()} verified (${payment.transaction_id})` : `Payment verification failed: ${note || "no note"}`,
        c.get("user").email),
  ]);
  await logActivity(c, c.get("user"), "payment.verify", { entityType: "payment", entityId: id, detail: { result, order: payment.order_number } });
  return ok(c, { updated: true });
});

adminOrders.post("/refunds", async (c) => {
  await requireStaff(c, "payments:manage");
  const body = await c.req.json().catch(() => ({}));
  const order_id = int(body.order_id, { name: "order", min: 1 });
  const amount = parsePaisa(body.amount, { name: "Amount" });
  const reason = str(body.reason, { name: "Reason", min: 3, max: 300 });
  const order = await c.env.DB.prepare(`SELECT * FROM orders WHERE id = ?1`).bind(order_id).first();
  if (!order) throw notFound("Order not found.");
  if (order.payment_status !== "paid") throw bad("Only paid orders can be refunded.");
  const payment = await c.env.DB.prepare(`SELECT id FROM payments WHERE order_id = ?1 AND status = 'verified' ORDER BY id DESC LIMIT 1`).bind(order_id).first();
  await c.env.DB.batch([
    c.env.DB.prepare(`INSERT INTO refunds (order_id, payment_id, amount, reason, status, processed_by) VALUES (?1,?2,?3,?4,'processed',?5)`)
      .bind(order_id, payment?.id ?? null, amount, reason, c.get("user").email),
    c.env.DB.prepare(`UPDATE payments SET status = 'refunded' WHERE id = ?1`).bind(payment?.id ?? 0),
    c.env.DB.prepare(`UPDATE orders SET payment_status = 'refunded', updated_at = ?2 WHERE id = ?1`).bind(order_id, new Date().toISOString()),
    c.env.DB.prepare(`INSERT INTO order_status_history (order_id, status, note, actor_email) VALUES (?1, ?2, ?3, ?4)`)
      .bind(order_id, order.status, `Refund recorded: ৳${(amount / 100).toLocaleString("en-BD")} — ${reason}`, c.get("user").email),
  ]);
  await logActivity(c, c.get("user"), "payment.refund", { entityType: "order", entityId: order.order_number, detail: { amount, reason } });
  return ok(c, { recorded: true });
});

/* ---------- returns ---------- */
adminOrders.get("/returns", async (c) => {
  await requireStaff(c, "orders:manage");
  const { results } = await c.env.DB.prepare(
    `SELECT r.*, o.order_number, o.full_name, o.grand_total FROM returns r JOIN orders o ON o.id = r.order_id ORDER BY r.created_at DESC LIMIT 100`
  ).all();
  return ok(c, { returns: results });
});

adminOrders.put("/returns/:id", async (c) => {
  await requireStaff(c, "orders:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const status = oneOf(body.status, ["requested", "approved", "rejected", "received", "refunded"], { name: "status" });
  const admin_note = str(body.admin_note, { name: "Note", required: false, max: 500 });
  const ret = await c.env.DB.prepare(`SELECT r.*, o.order_number FROM returns r JOIN orders o ON o.id = r.order_id WHERE r.id = ?1`).bind(id).first();
  if (!ret) throw notFound("Return not found.");
  await c.env.DB.batch([
    c.env.DB.prepare(`UPDATE returns SET status = ?2, admin_note = ?3, updated_at = ?4 WHERE id = ?1`).bind(id, status, admin_note || null, new Date().toISOString()),
    c.env.DB.prepare(`INSERT INTO order_status_history (order_id, status, note, actor_email) VALUES (?1, ?2, ?3, ?4)`)
      .bind(ret.order_id, ret.status ?? "delivered", `Return ${status}: ${ret.reason}${admin_note ? ` — ${admin_note}` : ""}`, c.get("user").email),
  ]);
  if (status === "refunded") {
    // restock the order + mark refunded
    const items = await c.env.DB.prepare(`SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?1`).bind(ret.order_id).all();
    const stmts = [];
    for (const it of items.results) {
      const guard = it.variant_id
        ? { w: `product_id = ?1 AND variant_id = ?2`, b: [it.product_id, it.variant_id] }
        : { w: `product_id = ?1 AND variant_id IS NULL`, b: [it.product_id] };
      stmts.push(c.env.DB.prepare(`UPDATE inventory SET quantity = quantity + ${it.quantity} WHERE ${guard.w}`).bind(...guard.b));
      stmts.push(c.env.DB.prepare(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email) VALUES (?1,?2,?3,'return',?4,?5)`)
        .bind(it.product_id, it.variant_id, it.quantity, ret.order_number, c.get("user").email));
    }
    stmts.push(c.env.DB.prepare(`UPDATE orders SET status = 'returned', payment_status = 'refunded', updated_at = ?2 WHERE id = ?1`).bind(ret.order_id, new Date().toISOString()));
    await c.env.DB.batch(stmts);
  }
  await logActivity(c, c.get("user"), "return.update", { entityType: "return", entityId: id, detail: { status } });
  return ok(c, { updated: true });
});

/* ---------- couriers list (settings-driven) ---------- */
adminOrders.get("/couriers", async (c) => {
  await requireStaff(c, "orders:manage");
  const row = await c.env.DB.prepare(`SELECT value FROM settings WHERE key = 'courier.integrations'`).first();
  let list = [];
  try { list = JSON.parse(row?.value || "[]"); } catch { list = []; }
  return ok(c, { couriers: list });
});
