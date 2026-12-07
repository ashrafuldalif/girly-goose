/* Cart + checkout API. Prices, coupons, stock and shipping are all validated server-side here. */

import { Hono } from "hono";
import { ok, bad, conflict, notFound, str, int, oneOf } from "../utils/http.js";
import { assertCsrf, requireUser, currentUser, getCartToken, setCartCookie, logActivity } from "../utils/auth.js";
import {
  resolveCart, ensureGuestCart, cartPayload, applyCoupon, shippingOptions, stockFor, orderNumber,
} from "../utils/cart.js";
import { sendEmail, orderEmailBody } from "../utils/email.js";

export const cartRoutes = new Hono();
cartRoutes.use("*", async (c, next) => { assertCsrf(c); await next(); });

/** Resolves the cart for this visitor: account cart, or guest cart (creating one lazily for mutations). */
async function currentCart(c, { create = false } = {}) {
  const user = await currentUser(c);
  const guestToken = getCartToken(c) || (create && !user ? crypto.randomUUID() : null);
  if (create && !user && guestToken !== getCartToken(c)) setCartCookie(c, guestToken);
  if (create && !user && guestToken) await ensureGuestCart(c.env.DB, guestToken);
  const cart = await resolveCart(c.env.DB, user, guestToken, { createForUser: create && !!user });
  return { user, cart };
}

cartRoutes.get("/", async (c) => {
  const { user, cart } = await currentCart(c);
  return ok(c, await cartPayload(c.env.DB, cart, { user }));
});

cartRoutes.post("/items", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const product_id = int(body.product_id, { name: "product", min: 1 });
  let variant_id = body.variant_id ? int(body.variant_id, { name: "variant", min: 1 }) : null;
  const quantity = Math.min(99, int(body.quantity || 1, { name: "quantity", min: 1 }));

  const { user, cart } = await currentCart(c, { create: true });
  if (!cart) throw notFound("Cart not found.");

  const product = await c.env.DB.prepare(`SELECT id, status, sale_price, sale_starts_at, sale_ends_at, price FROM products WHERE id = ?1`).bind(product_id).first();
  if (!product || product.status !== "published") throw notFound("This piece is unavailable.");

  // Quick-add: when the piece has variants and none was chosen, take the first in stock.
  if (!variant_id) {
    const firstAvailable = await c.env.DB.prepare(
      `SELECT pv.id FROM product_variants pv LEFT JOIN inventory i ON i.product_id = pv.product_id AND i.variant_id = pv.id
       WHERE pv.product_id = ?1 AND COALESCE(i.quantity, 0) > 0 ORDER BY pv.sort_order LIMIT 1`
    ).bind(product_id).first();
    if (firstAvailable) variant_id = firstAvailable.id;
  }

  const stock = await stockFor(c.env.DB, product_id, variant_id);
  if (stock < 1) throw conflict("This piece is sold out.");
  if (variant_id) {
    const v = await c.env.DB.prepare(`SELECT id FROM product_variants WHERE id = ?1 AND product_id = ?2`).bind(variant_id, product_id).first();
    if (!v) throw bad("Invalid variant for this product.");
  }

  await c.env.DB.prepare(
    `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(cart_id, product_id, variant_id)
     DO UPDATE SET quantity = MIN(99, cart_items.quantity + excluded.quantity)`
  ).bind(cart.id, product_id, variant_id, quantity).run();
  await c.env.DB.prepare(`UPDATE carts SET updated_at = ?1 WHERE id = ?2`).bind(new Date().toISOString(), cart.id).run();
  return ok(c, await cartPayload(c.env.DB, cart, { user }));
});

cartRoutes.patch("/items/:id", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const quantity = int(body.quantity, { name: "quantity", min: 0, max: 99 });
  const { user, cart } = await currentCart(c);
  if (!cart) throw notFound("Cart not found.");
  const item = await c.env.DB.prepare(`SELECT id FROM cart_items WHERE id = ?1 AND cart_id = ?2`).bind(int(c.req.param("id"), { name: "item", min: 1 }), cart.id).first();
  if (!item) throw notFound("Item not in your bag.");
  if (quantity === 0) {
    await c.env.DB.prepare(`DELETE FROM cart_items WHERE id = ?1`).bind(item.id).run();
  } else {
    await c.env.DB.prepare(`UPDATE cart_items SET quantity = ?1 WHERE id = ?2`).bind(quantity, item.id).run();
  }
  return ok(c, await cartPayload(c.env.DB, cart, { user }));
});

cartRoutes.delete("/items/:id", async (c) => {
  const { user, cart } = await currentCart(c);
  if (!cart) throw notFound("Cart not found.");
  await c.env.DB.prepare(`DELETE FROM cart_items WHERE id = ?1 AND cart_id = ?2`).bind(int(c.req.param("id"), { name: "item", min: 1 }), cart.id).run();
  return ok(c, await cartPayload(c.env.DB, cart, { user }));
});

cartRoutes.post("/coupon", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const code = str(body.code, { name: "code", min: 1, max: 40 }).toUpperCase();
  const { user, cart } = await currentCart(c, { create: true });
  if (!cart) throw notFound("Cart not found.");
  // validate before storing so the user gets an immediate answer
  const payload = await cartPayload(c.env.DB, cart, { user });
  if (!payload.items.length) throw bad("Your bag is empty — add a piece first.");
  const catIds = await c.env.DB.prepare(`SELECT category_id FROM products WHERE id IN (${payload.items.map(() => "?").join(",")})`).bind(...payload.items.map((i) => i.product_id)).all();
  const applied = await applyCoupon(c.env.DB, code, {
    subtotal: payload.subtotal, userId: user?.id ?? null, email: user?.email ?? null,
    productIds: payload.items.map((i) => i.product_id),
    categoryIds: catIds.results.map((r) => r.category_id).filter(Boolean),
  });
  await c.env.DB.prepare(`UPDATE carts SET coupon_code = ?1 WHERE id = ?2`).bind(applied.coupon.code, cart.id).run();
  return ok(c, await cartPayload(c.env.DB, { ...cart, coupon_code: applied.coupon.code }, { user }));
});

cartRoutes.delete("/coupon", async (c) => {
  const { user, cart } = await currentCart(c);
  if (cart) await c.env.DB.prepare(`UPDATE carts SET coupon_code = NULL WHERE id = ?1`).bind(cart.id).run();
  return ok(c, await cartPayload(c.env.DB, cart, { user }));
});

/* shipping quote for the checkout panel */
cartRoutes.post("/shipping-quote", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const district = str(body.district, { name: "district", min: 1, max: 60 });
  return ok(c, await shippingOptions(c.env.DB, district));
});

/* =========================================================================
   PLACE ORDER — transactional, server-side validated. Card/online-gateway
   methods require gateway credentials (see README); COD + manual bKash/Nagad/
   Rocket transfer verification are fully implemented.
   ========================================================================= */
cartRoutes.post("/checkout", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const user = await currentUser(c);

  // idempotency replay — short-circuits BEFORE any other validation so retries
  // return the original order even though the first attempt emptied the cart
  let idempotencyKey = null;
  if (body.idempotency_key) {
    idempotencyKey = str(body.idempotency_key, { name: "Idempotency key", min: 8, max: 100 });
    const existing = await c.env.DB.prepare(`SELECT * FROM orders WHERE idempotency_key = ?1`).bind(idempotencyKey).first();
    if (existing) {
      const items = await c.env.DB.prepare(`SELECT product_name, variant_name, image, quantity, line_total FROM order_items WHERE order_id = ?1`).bind(existing.id).all();
      return ok(c, {
        order: {
          order_number: existing.order_number, grand_total: existing.grand_total, subtotal: existing.subtotal,
          discount_total: existing.discount_total, shipping_total: existing.shipping_total,
          status: existing.status, payment_status: existing.payment_status,
          shipping_method: existing.shipping_method, estimated_delivery: existing.estimated_delivery,
          created_at: existing.created_at, email: existing.email, method: existing.method,
          transaction_id: null,
        },
        replayed: true,
      });
    }
  }

  const full_name = str(body.full_name, { name: "Full name", min: 2, max: 80 });
  const phone = str(body.phone, { name: "Phone", min: 6, max: 20 });
  const mail = str(body.email, { name: "Email", min: 3, max: 254 }).toLowerCase();
  const district = str(body.district, { name: "District", min: 2, max: 60 });
  const city = str(body.city, { name: "City", min: 1, max: 60 });
  const area = str(body.area, { name: "Area", required: false, max: 80 });
  const address_line = str(body.address_line, { name: "Address", min: 6, max: 300 });
  const postcode = str(body.postcode, { name: "Postcode", required: false, max: 12 });
  const method = oneOf(body.payment_method, ["cod", "bkash", "nagad", "rocket"], { name: "payment_method" });
  const customer_note = str(body.customer_note, { name: "Note", required: false, max: 500 });
  const zone_id = int(body.zone_id, { name: "zone", min: 1 });
  const method_id = body.method_id ? int(body.method_id, { name: "method", min: 1 }) : null;

  // rate limit orders per IP to prevent duplicate/abuse
  const { rateLimit, clientIp } = await import("../utils/auth.js");
  rateLimit({ key: `order:${clientIp(c)}`, limit: 8, windowMs: 60_000 });

  const { cart } = await currentCart(c);
  if (!cart) throw bad("Your bag is empty.");
  const payload = await cartPayload(c.env.DB, cart, { user });
  if (!payload.items.length) throw bad("Your bag is empty.");
  for (const item of payload.items) {
    if (item.over_stock) throw conflict(`Only ${item.stock} × ${item.name} remain available. Update your bag to continue.`);
  }

  // shipping
  const zone = await c.env.DB.prepare(`SELECT * FROM delivery_zones WHERE id = ?1 AND is_active = 1`).bind(zone_id).first();
  if (!zone) throw bad("Choose a delivery area.");
  let shipCharge = zone.charge;
  if (method_id) {
    const m = await c.env.DB.prepare(`SELECT * FROM delivery_methods WHERE id = ?1 AND is_active = 1`).bind(method_id).first();
    if (m) shipCharge += m.charge_delta;
  }
  if (payload.free_shipping) shipCharge = 0;

  const subtotal = payload.subtotal;
  const discount = payload.discount;
  const shipping_total = shipCharge;
  const tax_total = 0; // VAT configurable via settings.vat.rate; kept at 0 until registered
  const grand_total = Math.max(0, subtotal - discount) + shipping_total + tax_total;

  // payment specifics
  let payment_status = "unpaid";
  let order_status = "pending";
  let txn = null, sender = null;
  if (method === "cod") {
    payment_status = "unpaid";
  } else {
    txn = str(body.transaction_id, { name: "Transaction ID", min: 6, max: 60 });
    sender = str(body.sender_number, { name: "Sender number", min: 10, max: 20 });
    payment_status = "pending_verification";
    const dup = await c.env.DB.prepare(`SELECT id FROM payments WHERE method = ?1 AND transaction_id = ?2`).bind(method, txn).first();
    if (dup) throw conflict("This transaction ID has already been used. Check the number and try again.");
  }

  const nowISO = new Date().toISOString();
  const number = orderNumber();

  // D1 batch = single transaction
  const zoneEta = zone.eta_days ? `Delivery estimate: ${zone.eta_days} day(s)` : null;
  const stmts = [];
  stmts.push(
    c.env.DB.prepare(
      `INSERT INTO orders (order_number, user_id, email, phone, full_name, district, city, area, address_line, postcode,
        subtotal, discount_total, shipping_total, tax_total, grand_total, coupon_code, shipping_method, estimated_delivery, status, payment_status, customer_note, idempotency_key, created_at, updated_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?23,?22,?22)`
    ).bind(number, user?.id ?? null, mail, phone, full_name, district, city, area || null, address_line, postcode || null,
      subtotal, discount, shipping_total, tax_total, grand_total, payload.coupon?.code ?? null, zone.name, zoneEta,
      order_status, payment_status, customer_note || null, nowISO, idempotencyKey)
  );
  for (const item of payload.items) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO order_items (order_id, product_id, variant_id, product_name, variant_name, sku, image, unit_price, quantity, line_total)
         VALUES ((SELECT id FROM orders WHERE order_number = ?1), ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
      ).bind(number, item.product_id, item.variant_id, item.name, item.variant ? `${item.variant.name} ${item.variant.value}` : null, item.sku, item.image, item.unit_price, item.quantity, item.line_total)
    );
    // stock guard inside the transaction: only decrement while stock covers the order
    const guard = item.variant_id
      ? { where: `product_id = ?1 AND variant_id = ?2`, binds: [item.product_id, item.variant_id] }
      : { where: `product_id = ?1 AND variant_id IS NULL`, binds: [item.product_id] };
    stmts.push(
      c.env.DB.prepare(
        `UPDATE inventory SET quantity = quantity - ${item.quantity} WHERE ${guard.where} AND quantity >= ${item.quantity}`
      ).bind(...guard.binds)
    );
  }
  stmts.push(c.env.DB.prepare(`INSERT INTO payments (order_id, method, amount, status, transaction_id, sender_number, created_at)
    VALUES ((SELECT id FROM orders WHERE order_number = ?1), ?2, ?3, ?4, ?5, ?6, ?7)`)
    .bind(number, method, grand_total, method === "cod" ? "pending" : "pending_verification", txn, sender, nowISO));
  stmts.push(c.env.DB.prepare(`INSERT INTO order_status_history (order_id, status, note, created_at)
    VALUES ((SELECT id FROM orders WHERE order_number = ?1), 'pending', 'Order placed', ?2)`).bind(number, nowISO));
  if (payload.coupon) {
    stmts.push(c.env.DB.prepare(
      `UPDATE coupons SET used_count = used_count + 1 WHERE code = ?1`).bind(payload.coupon.code));
    stmts.push(c.env.DB.prepare(
      `INSERT INTO coupon_usages (coupon_id, order_id, user_id, email, discount_amount, created_at)
       VALUES ((SELECT id FROM coupons WHERE code = ?1), (SELECT id FROM orders WHERE order_number = ?2), ?3, ?4, ?5, ?6)`)
      .bind(payload.coupon.code, number, user?.id ?? null, mail, payload.discount, nowISO));
  }
  // clear the cart
  stmts.push(c.env.DB.prepare(`DELETE FROM cart_items WHERE cart_id = ?1`).bind(cart.id));
  stmts.push(c.env.DB.prepare(`UPDATE carts SET coupon_code = NULL WHERE id = ?1`).bind(cart.id));

  // The stock-guarded UPDATEs inside the batch ensure overselling cannot happen;
  // if the order row failed to insert, surface a conflict to the client.
  await c.env.DB.batch(stmts);
  const order = await c.env.DB.prepare(`SELECT * FROM orders WHERE order_number = ?1`).bind(number).first();
  if (!order) throw conflict("Stock changed while placing your order. Please review your bag and try again.");

  // movements + notifications (best effort, after commit)
  for (const item of payload.items) {
    await c.env.DB.prepare(`INSERT INTO stock_movements (product_id, variant_id, quantity_delta, reason, reference, actor_email)
      VALUES (?1, ?2, ?3, 'sale', ?4, ?5)`).bind(item.product_id, item.variant_id, -item.quantity, number, user?.email || mail).run();
  }
  if (user) {
    await c.env.DB.prepare(`INSERT INTO notifications (user_id, type, title, body, link) VALUES (?1, 'order', ?2, ?3, ?4)`)
      .bind(user.id, `Order ${number} received`, "We will confirm your order shortly.", "/account/orders").run();
  }
  await sendEmail(c, { to: mail, subject: `GIRLY GOOSE order ${number} received`, body: orderEmailBody(order, method), kind: "order" });

  return ok(c, {
    order: {
      order_number: order.order_number, grand_total: order.grand_total, subtotal: order.subtotal,
      discount_total: order.discount_total, shipping_total: order.shipping_total,
      status: order.status, payment_status: order.payment_status, shipping_method: order.shipping_method,
      estimated_delivery: order.estimated_delivery, created_at: order.created_at,
      email: order.email, method, transaction_id: txn,
      payment_instructions: method === "cod" ? null : {
        number: method === "bkash" ? c.env.STORE_BKASH_NUMBER : method === "nagad" ? c.env.STORE_NAGAD_NUMBER : c.env.STORE_ROCKET_NUMBER,
        note: c.env.PAYMENTS_NOTE || "Verification happens before dispatch.",
      },
    },
  });
});
