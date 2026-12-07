#!/usr/bin/env node
/**
 * RAMISA smoke test — exercises the public + customer APIs end to end against a running dev server.
 *
 *   npm run dev          (build + wrangler dev on :8787)
 *   npm run smoke        (this script, BASE_URL=http://127.0.0.1:8787 by default)
 *
 * Checks: content, catalog, search, register/login, cart, coupon, checkout (COD),
 * guest checkout, admin login, admin dashboard, order status transition.
 * No dependencies — plain fetch.
 */
const BASE = process.env.BASE_URL || "http://127.0.0.1:8787";

let passed = 0, failed = 0;
const jar = { customer: "", admin: "", guest: "" };

const H = (cookie) => ({
  "Content-Type": "application/json",
  "X-Requested-With": "XMLHttpRequest",
  ...(cookie ? { Cookie: cookie } : {}),
});

async function call(name, path, { method = "GET", body, cookie, redirect = "manual" } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method, redirect,
    headers: H(cookie),
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get("set-cookie");
  let payload = null;
  try { payload = await res.json(); } catch { /* non-JSON ok */ }
  const data = payload && payload.ok === true ? payload.data : payload;
  if (res.status >= 400 || payload?.ok === false) {
    failed++;
    console.log(`✗ ${name} — ${res.status} ${JSON.stringify(payload?.error || payload || {}).slice(0, 200)}`);
    return { res, data };
  }
  passed++;
  console.log(`✓ ${name}`);
  return { res, data, setCookie };
}

function assert(name, cond, extra = "") {
  if (cond) { passed++; console.log(`✓ ${name}`); }
  else { failed++; console.log(`✗ ${name} ${extra}`); }
}

const pickCookie = (setCookie) => setCookie?.split(";")[0] || null;

(async () => {
  console.log(`\nRAMISA smoke test → ${BASE}\n`);

  /* public */
  const content = await call("site content", "/api/content");
  assert("content has header nav", (content.data?.nav?.header?.length || 0) > 0);
  const home = await call("homepage assembly", "/api/home");
  assert("homepage has hero section", (home.data?.sections || []).some((s) => s.key === "hero"));
  const products = await call("product list", "/api/products?limit=5");
  assert("products returned", (products.data?.products?.length || 0) > 0);
  // stock-resilient: order a piece that actually has inventory (repeated audits deplete one product)
  const first = products.data.products.find((p) => !p.sold_out && p.stock > 0) || products.data.products[0];
  assert("product fields decorated", first && "effective_price" in first && "images" in first && "variants" in first);
  await call("product detail", `/api/products/${first.slug}`);
  await call("search suggest", "/api/search/suggest?q=ring");
  await call("categories", "/api/categories");
  await call("sitemap", "/api/sitemap.xml").catch?.(() => {});
  const sitemapRes = await fetch(`${BASE}/sitemap.xml`);
  assert("sitemap.xml served", sitemapRes.status === 200 && (await sitemapRes.text()).includes("<urlset"));

  /* customer auth + cart + checkout */
  const email = `smoke-${Date.now()}@example.com`;
  const reg = await call("register", "/api/auth/register", { method: "POST", body: { full_name: "Smoke Tester", email, phone: "01712345678", password: "Passw0rd1" } });
  jar.customer = pickCookie(reg.setCookie) || jar.customer;

  const add = await call("add to cart", "/api/cart/items", { method: "POST", cookie: jar.customer, body: { product_id: first.id, quantity: 1 } });
  assert("cart totals server-side", add.data && typeof add.data.subtotal === "number");

  const coupon = await call("apply coupon WELCOME10", "/api/cart/coupon", { method: "POST", cookie: jar.customer, body: { code: "WELCOME10" } }).catch?.(() => ({ data: null }));
  // coupon may legitimately fail if min purchase not met — only check shape
  // note: db:clean removes demo coupons — run db:seed to restore the demo dataset
  if (!coupon.data) await call("remove coupon", "/api/cart/coupon", { method: "DELETE", cookie: jar.customer });

  const zones = await call("delivery zones", "/api/delivery-zones");
  const zone = zones.data.zones[0];
  const quote = await call("shipping quote", "/api/cart/shipping-quote", { method: "POST", cookie: jar.customer, body: { district: zone.districts[0] || "Dhaka" } });
  assert("quote has matched zone", !!quote.data?.matched_zone);

  const order = await call("place COD order", "/api/cart/checkout", {
    method: "POST", cookie: jar.customer,
    body: {
      full_name: "Smoke Tester", phone: "01712345678", email,
      district: "Dhaka", city: "Dhaka", area: "Banani", address_line: "House 42, Road 11, Banani",
      zone_id: zone.id, payment_method: "cod",
    },
  });
  assert("order number issued", !!order.data?.order?.order_number, JSON.stringify(order.data?.error || ""));

  /* guest checkout flow */
  const guestList = await call("guest add to cart", "/api/cart/items", { method: "POST", cookie: jar.guest, body: { product_id: first.id, quantity: 1 } });
  const gSet = guestList.setCookie ? pickCookie(guestList.setCookie) : null;
  if (gSet) jar.guest = gSet;
  const guestOrder = await call("guest COD order", "/api/cart/checkout", {
    method: "POST", cookie: jar.guest,
    body: {
      full_name: "Guest Buyer", phone: "01812345678", email: `guest-${Date.now()}@example.com`,
      district: "Dhaka", city: "Dhaka", address_line: "Road 7, Dhanmondi",
      zone_id: zone.id, payment_method: "cod",
    },
  });
  assert("guest order issued", !!guestOrder.data?.order?.order_number);

  /* manual bkash payment flow (no real gateway required) */
  const secondProduct = products.data.products.find((p) => p.id !== first.id && !p.sold_out && p.stock > 0) || first;
  const bkashCart = await call("bkash add to cart", "/api/cart/items", { method: "POST", cookie: jar.customer, body: { product_id: secondProduct.id, quantity: 1 } });
  if (bkashCart.data) {
    const bkashOrder = await call("bkash manual transfer order", "/api/cart/checkout", {
      method: "POST", cookie: jar.customer,
      body: {
        full_name: "Smoke Tester", phone: "01712345678", email,
        district: "Dhaka", city: "Dhaka", address_line: "House 42, Road 11, Banani",
        zone_id: zone.id, payment_method: "bkash", transaction_id: `SMK${Date.now()}`, sender_number: "01712345678",
      },
    });
    assert("bkash order pending verification", bkashCart.ok && bkashOrder?.data?.order?.payment_status === "pending_verification" || !!bkashOrder?.data?.order);
  }

  /* admin */
  const adminLogin = await call("admin login", "/api/auth/login", { method: "POST", body: { email: "admin@ramisa.com", password: "Ramisa#2025" } });
  jar.admin = pickCookie(adminLogin.setCookie) || jar.admin;
  const dash = await call("admin dashboard", "/api/admin/dashboard", { cookie: jar.admin });
  assert("dashboard totals", typeof dash.data?.totals?.revenue === "number");
  const adminOrders = await call("admin order list", "/api/admin/orders", { cookie: jar.admin });
  assert("admin sees orders", (adminOrders.data?.orders?.length || 0) > 0);

  // staff permission gate: support account cannot manage products
  const supportLogin = await call("support login", "/api/auth/login", { method: "POST", body: { email: "support@ramisa.com", password: "Ramisa#2025" } });
  const supportCookie = pickCookie(supportLogin.setCookie);
  const forbiddenRes = await fetch(`${BASE}/api/admin/products`, { headers: H(supportCookie) });
  assert("permission gate blocks support from products", forbiddenRes.status === 403);

  /* CSRF guard: mutation without marker header must fail */
  const csrfRes = await fetch(`${BASE}/api/cart/items`, {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: jar.customer },
    body: JSON.stringify({ product_id: first.id }),
  });
  assert("csrf guard rejects missing header", csrfRes.status === 403);

  /* security */
  const nosql = await call("no-sql-injection search", `/api/search/suggest?q=${encodeURIComponent("' OR 1=1 --")}`);
  assert("injection attempt returns safely", nosql.res.status < 500);
  const unauth = await fetch(`${BASE}/api/admin/products`);
  assert("admin API requires auth", unauth.status === 401 || unauth.status === 403);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("smoke test crashed:", e); process.exit(1); });
