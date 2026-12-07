/* Admin dashboard — totals, status counts, daily revenue series, low/out stock, recent activity. */

import { Hono } from "hono";
import { ok } from "../../utils/http.js";
import { requireStaff } from "../../utils/auth.js";

export const adminDashboard = new Hono();

adminDashboard.get("/dashboard", async (c) => {
  await requireStaff(c, "dashboard:view");
  const db = c.env.DB;
  const from = c.req.query("from") || null;
  const to = c.req.query("to") || null;
  const rangeConds = [];
  const params = [];
  if (from) { rangeConds.push(`o.created_at >= ?`); params.push(`${from}T00:00:00Z`); }
  if (to) { rangeConds.push(`o.created_at <= ?`); params.push(`${to}T23:59:59Z`); }
  const rangeSQL = rangeConds.length ? ` AND ${rangeConds.join(" AND ")}` : "";

  const [
    totals, statusCounts, series, recentOrders, recentCustomers, lowStock, outStock, counts,
  ] = await Promise.all([
    db.prepare(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status NOT IN ('cancelled') THEN grand_total END),0) AS revenue,
              COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN grand_total END),0) AS collected,
              COUNT(DISTINCT COALESCE(user_id, 0)) AS customers_orders
         FROM orders o WHERE 1=1 ${rangeSQL}`
    ).bind(...params).first(),
    db.prepare(
      `SELECT status, COUNT(*) AS n FROM orders o WHERE 1=1 ${rangeSQL} GROUP BY status`
    ).bind(...params).all(),
    db.prepare(
      `SELECT date(o.created_at) AS day, COUNT(*) AS orders, COALESCE(SUM(o.grand_total),0) AS revenue
         FROM orders o WHERE o.status NOT IN ('cancelled') ${rangeSQL}
        GROUP BY date(o.created_at) ORDER BY day ASC LIMIT 90`
    ).bind(...params).all(),
    db.prepare(`SELECT order_number, full_name, grand_total, status, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 8`).all(),
    db.prepare(`SELECT id, full_name, email, created_at FROM users WHERE account_type = 'customer' ORDER BY created_at DESC LIMIT 6`).all(),
    db.prepare(
      `SELECT p.id, p.name, p.sku, i.quantity, i.low_stock_threshold, pv.value AS variant
         FROM inventory i JOIN products p ON p.id = i.product_id LEFT JOIN product_variants pv ON pv.id = i.variant_id
        WHERE i.quantity > 0 AND i.quantity <= i.low_stock_threshold ORDER BY i.quantity ASC LIMIT 12`
    ).all(),
    db.prepare(
      `SELECT p.id, p.name, p.sku, pv.value AS variant
         FROM inventory i JOIN products p ON p.id = i.product_id LEFT JOIN product_variants pv ON pv.id = i.variant_id
        WHERE i.quantity = 0 ORDER BY p.name LIMIT 12`
    ).all(),
    db.prepare(
      `SELECT (SELECT COUNT(*) FROM products WHERE status='published') AS products,
              (SELECT COUNT(*) FROM users WHERE account_type='customer') AS customers,
              (SELECT COUNT(*) FROM reviews WHERE status='pending') AS pending_reviews,
              (SELECT COUNT(*) FROM returns WHERE status='requested') AS open_returns,
              (SELECT COUNT(*) FROM contact_messages WHERE status='new') AS new_messages,
              (SELECT COUNT(*) FROM payments WHERE status='pending_verification') AS pending_payments`
    ).first(),
  ]);

  const statuses = Object.fromEntries(statusCounts.results.map((r) => [r.status, r.n]));
  return ok(c, {
    totals: { ...totals, ...statuses, total_products: counts.products, total_customers: counts.customers },
    alerts: { pending_reviews: counts.pending_reviews, open_returns: counts.open_returns, new_messages: counts.new_messages, pending_payments: counts.pending_payments },
    series: series.results,
    recent_orders: recentOrders.results,
    recent_customers: recentCustomers.results,
    low_stock: lowStock.results,
    out_of_stock: outStock.results,
  });
});
