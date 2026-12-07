/* GIRLY GOOSE — Cloudflare Worker entrypoint.
   Hono 4 app: /api/* + /sitemap.xml handled here, everything else is the SPA (assets binding). */

import { Hono } from "hono";
import { fail, notFound, HttpError } from "./utils/http.js";
import { storefront } from "./routes/storefront.js";
import { auth } from "./routes/auth.js";
import { cartRoutes } from "./routes/cart.js";
import { account } from "./routes/account.js";
import { misc } from "./routes/misc.js";
import { adminDashboard } from "./routes/admin/dashboard.js";
import { adminCatalog } from "./routes/admin/catalog.js";
import { adminOrders } from "./routes/admin/orders.js";
import { adminCustomers } from "./routes/admin/customers.js";
import { adminContent } from "./routes/admin/content.js";
import { adminStaff } from "./routes/admin/staff.js";
import { adminDiamond } from "./routes/admin/diamond.js";
import { chat } from "./routes/chat.js";
import { blog, adminBlog } from "./routes/blog.js";
import { adminChat } from "./routes/admin/chat.js";
import { currentUser, staffPermissions, assertCsrf } from "./utils/auth.js";

const app = new Hono();

/* ---------- security headers ---------- */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

app.use("*", async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  c.header("Content-Security-Policy", CSP);
  c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
});

app.get("/", async (c) => {
  if (!c.env.ASSETS) return c.text("GIRLY GOOSE API online");
  return serveAsset(c);
});

/* ---------- API ---------- */
const api = app.basePath("/api");

api.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  // request-size guard (uploads use multipart and are validated in their handler)
  const ct = c.req.header("Content-Type") || "";
  const cl = Number(c.req.header("Content-Length") || 0);
  if (!ct.includes("multipart") && cl > 1_500_000) {
    return c.json({ ok: false, error: { code: "payload_too_large", message: "Request body too large." } }, { status: 413 });
  }
  await next();
});

// permission snapshot for the admin UI (role-gated navigation)
api.get("/me/permissions", async (c) => {
  const user = await currentUser(c);
  if (!user || user.account_type !== "staff") return c.json({ ok: true, data: { staff: false, permissions: [] } });
  return c.json({ ok: true, data: { staff: true, permissions: await staffPermissions(c, user), role: user.role_name, name: user.full_name } });
});

api.route("/", storefront);
api.route("/auth", auth);
api.route("/cart", cartRoutes);
api.route("/chat", chat);
api.route("/", blog);
api.route("/admin", adminBlog);
api.route("/account", account);
api.route("/", misc);
api.route("/admin", adminDashboard);
api.route("/admin", adminCatalog);
api.route("/admin", adminOrders);
api.route("/admin", adminCustomers);
api.route("/admin", adminContent);
api.route("/admin", adminStaff);
api.route("/admin", adminDiamond);
api.route("/admin", adminChat);

api.all("*", (c) => {
  throw notFound("API route not found.");
});

/* ---------- errors: never leak internals (dev mode surfaces the message to speed up debugging) ---------- */
app.onError((err, c) => {
  if (err instanceof HttpError) return fail(c, err);
  console.error(`[ramisa] ${c.req.method} ${c.req.path}:`, err && err.stack || err);
  const dev = !c.env.JWT_SECRET && c.env.JWT_SECRET_DEV;
  return fail(c, new HttpError(500, "internal",
    dev && err?.message ? `Something went wrong on our side. (dev detail: ${err.message})` : "Something went wrong on our side. Please try again."));
});

/* ---------- sitemap + SPA fallback (with correct cache headers) ----------
   HTML must never be cached (SPA deployments swap hashed chunks atomically);
   hashed /assets/* files are immutable and cache forever. */
async function serveAsset(c) {
  const res = await c.env.ASSETS.fetch(c.req.raw);
  const out = new Response(res.body, res);
  const ct = res.headers.get("Content-Type") || "";
  const path = new URL(c.req.url).pathname;
  if (ct.includes("text/html")) {
    out.headers.set("Cache-Control", "no-store, must-revalidate");
  } else if (path.startsWith("/assets/")) {
    out.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  } else if (path.startsWith("/media/")) {
    out.headers.set("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
  }
  return out;
}

app.all("*", async (c) => {
  if (c.req.path === "/sitemap.xml") return storefront.fetch(c.req.raw, c.env, c.executionCtx);
  if (!c.env.ASSETS) return c.text("GIRLY GOOSE");
  return serveAsset(c);
});

export default app;
