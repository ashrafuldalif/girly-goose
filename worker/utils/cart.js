/* Cart engine — server-side prices, stock validation, coupons, shipping quote.
   The client never sends prices; everything is recomputed here from the catalog. */

import { bad, notFound, conflict } from "./http.js";
import { safeJSON } from "./content.js";

export async function resolveCart(db, user, guestToken, { createForUser = true } = {}) {
  if (user) {
    const row = await db.prepare(`SELECT * FROM carts WHERE user_id = ?1`).bind(user.id).first();
    if (row) return row;
    if (!createForUser) return null;
    if (guestToken) {
      const guest = await db.prepare(`SELECT id FROM carts WHERE token = ?1 AND user_id IS NULL`).bind(guestToken).first();
      if (guest) {
        await db.prepare(`UPDATE carts SET user_id = ?1, token = NULL WHERE id = ?2`).bind(user.id, guest.id).run();
        return { ...guest, user_id: user.id };
      }
    }
    const res = await db.prepare(`INSERT INTO carts (user_id) VALUES (?1)`).bind(user.id).run();
    return { id: res.meta.last_row_id, user_id: user.id, coupon_code: null };
  }
  if (!guestToken) return null;
  return db.prepare(`SELECT * FROM carts WHERE token = ?1 AND user_id IS NULL`).bind(guestToken).first();
}

export async function ensureGuestCart(db, token) {
  const existing = await db.prepare(`SELECT id FROM carts WHERE token = ?1`).bind(token).first();
  if (existing) return existing.id;
  const res = await db.prepare(`INSERT INTO carts (token) VALUES (?1)`).bind(token).run();
  return res.meta.last_row_id;
}

/** Effective sale price check (window-aware), mirroring SQL logic in catalog.js. */
function effectivePrice(p) {
  const now = new Date();
  const inWindow = (!p.sale_starts_at || new Date(p.sale_starts_at) <= now) && (!p.sale_ends_at || new Date(p.sale_ends_at) >= now);
  return p.sale_price != null && inWindow ? p.sale_price : p.price;
}

export async function stockFor(db, productId, variantId) {
  const row = variantId
    ? await db.prepare(`SELECT quantity FROM inventory WHERE product_id = ?1 AND variant_id = ?2`).bind(productId, variantId).first()
    : await db.prepare(`SELECT quantity FROM inventory WHERE product_id = ?1 AND variant_id IS NULL`).bind(productId).first();
  return row ? row.quantity : 0;
}

export async function couponFor(db, code) {
  if (!code) return null;
  const row = await db.prepare(`SELECT * FROM coupons WHERE UPPER(code) = UPPER(?1) AND is_active = 1`).bind(code).first();
  return row;
}

/** Validate a coupon against a subtotal. Returns { coupon, discount, free_shipping } — throws with a human reason otherwise. */
export async function applyCoupon(db, code, { subtotal, userId = null, email: mail = null, productIds = [], categoryIds = [] }) {
  const coupon = await couponFor(db, code);
  if (!coupon) throw bad("This code is not recognised.");
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) throw bad("This code has expired.");
  if (coupon.starts_at && new Date(coupon.starts_at) > new Date()) throw bad("This code is not active yet.");
  if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses) throw bad("This code has reached its usage limit.");
  if (subtotal < coupon.min_purchase) {
    throw bad(`This code requires a minimum purchase of ৳${(coupon.min_purchase / 100).toLocaleString("en-BD")}.`);
  }
  if (userId || mail) {
    const row = await db.prepare(
      `SELECT COUNT(*) AS n FROM coupon_usages WHERE coupon_id = ?1
         AND ((?2 IS NOT NULL AND user_id = ?2) OR (?3 IS NOT NULL AND email = ?3))`
    ).bind(coupon.id, userId, mail).first();
    if (row.n >= coupon.max_uses_per_user) throw bad("You have already used this code the maximum number of times.");
  }
  const productRestr = safeJSON(coupon.product_ids) || [];
  const categoryRestr = safeJSON(coupon.category_ids) || [];
  if ((productRestr.length || categoryRestr.length) && coupon.type !== "free_shipping") {
    const matched = productIds.length ? await db.prepare(
      `SELECT COUNT(*) AS n FROM products WHERE id IN (${productIds.map(() => "?").join(",")})
         AND (id IN (${productRestr.map(() => "?").join(",") || "NULL"}) OR category_id IN (${categoryRestr.map(() => "?").join(",") || "NULL"}))`
    ).bind(...productIds, ...productRestr, ...categoryRestr).first() : { n: 0 };
    if (!matched.n) throw bad("This code does not apply to the items in your bag.");
  }
  let discount = 0, free_shipping = false;
  if (coupon.type === "percent") discount = Math.round((subtotal * coupon.value) / 100);
  else if (coupon.type === "fixed") discount = Math.min(coupon.value, subtotal);
  else if (coupon.type === "free_shipping") free_shipping = true;
  return { coupon, discount, free_shipping };
}

/** Load cart with server-computed lines. */
export async function cartPayload(db, cart, { user = null } = {}) {
  if (!cart) return emptyCart();
  const { results: rawItems } = await db.prepare(
    `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
            p.name, p.slug, p.sku, p.price, p.sale_price, p.sale_starts_at, p.sale_ends_at, p.material
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
      WHERE ci.cart_id = ?1 ORDER BY ci.created_at`
  ).bind(cart.id).all();

  const items = [];
  let subtotal = 0;
  for (const it of rawItems) {
    const img = await db.prepare(`SELECT url, alt FROM product_images WHERE product_id = ?1 ORDER BY sort_order LIMIT 1`).bind(it.product_id).first();
    let variant = null, variantDelta = 0, stock;
    if (it.variant_id) {
      const v = await db.prepare(
        `SELECT pv.id, pv.name, pv.value, pv.price_delta, COALESCE(i.quantity, 0) AS stock
           FROM product_variants pv LEFT JOIN inventory i ON i.product_id = pv.product_id AND i.variant_id = pv.id
          WHERE pv.id = ?1`
      ).bind(it.variant_id).first();
      if (!v) continue; // variant vanished
      variant = { id: v.id, name: v.name, value: v.value };
      variantDelta = v.price_delta;
      stock = v.stock;
    } else {
      const inv = await db.prepare(`SELECT quantity FROM inventory WHERE product_id = ?1 AND variant_id IS NULL`).bind(it.product_id).first();
      stock = inv ? inv.quantity : 0;
    }
    const unit = effectivePrice(it) + variantDelta;
    const quantity = Math.min(it.quantity, Math.max(stock, 0));
    const line_total = unit * quantity;
    subtotal += line_total;
    items.push({
      id: it.id, product_id: it.product_id, variant_id: it.variant_id, quantity,
      name: it.name, slug: it.slug, sku: it.sku, material: it.material,
      image: img?.url ?? null, image_alt: img?.alt ?? it.name,
      variant, unit_price: unit, stock, line_total,
      over_stock: it.quantity > stock,
    });
  }

  // coupon (validated live; silently dropped if no longer valid)
  let discount = 0, free_shipping = false, coupon = null, coupon_error = null;
  if (cart.coupon_code && items.length) {
    try {
      const catIds = await db.prepare(`SELECT category_id FROM products WHERE id IN (${items.map(() => "?").join(",") || "NULL"})`).bind(...items.map((i) => i.product_id)).all();
      const applied = await applyCoupon(db, cart.coupon_code, {
        subtotal, userId: user?.id ?? null, email: user?.email ?? null,
        productIds: items.map((i) => i.product_id),
        categoryIds: catIds.results.map((r) => r.category_id).filter(Boolean),
      });
      discount = applied.discount; free_shipping = applied.free_shipping;
      coupon = { code: applied.coupon.code, type: applied.coupon.type, value: applied.coupon.value };
    } catch (e) { coupon_error = e.message; }
  }

  return {
    cart_id: cart.id, items,
    counts: { items: items.reduce((a, i) => a + i.quantity, 0), lines: items.length },
    subtotal, discount, free_shipping,
    coupon, coupon_error,
    grand_total: Math.max(0, subtotal - discount),
  };
}

export const emptyCart = () => ({
  cart_id: null, items: [], counts: { items: 0, lines: 0 },
  subtotal: 0, discount: 0, free_shipping: false, coupon: null, coupon_error: null, grand_total: 0,
});

/** Shipping options for a district. */
export async function shippingOptions(db, district) {
  const { results } = await db.prepare(`SELECT * FROM delivery_zones WHERE is_active = 1 ORDER BY sort_order`).all();
  const match = results.find((z) => (safeJSON(z.districts) || []).some((d) => d.toLowerCase() === String(district || "").toLowerCase()))
    ?? results.find((z) => z.name.toLowerCase().includes("outside"));
  const { results: methods } = await db.prepare(`SELECT * FROM delivery_methods WHERE is_active = 1 ORDER BY sort_order`).all();
  return {
    zones: results.map((z) => ({ id: z.id, name: z.name, charge: z.charge, eta_days: z.eta_days, districts: safeJSON(z.districts) || [] })),
    methods: methods.map((m) => ({ id: m.id, name: m.name, charge_delta: m.charge_delta, eta_days: m.eta_days })),
    matched_zone: match ? { id: match.id, name: match.name, charge: match.charge, eta_days: match.eta_days } : null,
  };
}

export const orderNumber = () => {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rnd = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  return `RM-${stamp}-${String(rnd).padStart(4, "0")}`;
};
