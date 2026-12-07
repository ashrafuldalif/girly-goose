/* Auth middleware — session cookie, staff roles/permissions, CSRF guard, rate limiting.
   Secrets come from env.JWT_SECRET; wrangler.jsonc ships a dev default only for local dev. */

import { verifyJWT } from "./crypto.js";
import { unauthorized, forbidden, tooMany, HttpError } from "./http.js";

export const SESSION_COOKIE = "rm_session";
export const CART_COOKIE = "rm_cart";

export const getSecret = (env) => env.JWT_SECRET || env.JWT_SECRET_DEV || "dev-only-insecure-secret-change-me";

export function getCookie(c, name) {
  const header = c.req.header("Cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export function setSessionCookie(c, token, { maxAge = 60 * 60 * 24 * 7 } = {}) {
  const secure = c.req.url.startsWith("https") || c.req.header("X-Forwarded-Proto") === "https";
  c.header("Set-Cookie",
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`, { append: true });
}
export function clearSessionCookie(c) {
  c.header("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`, { append: true });
}

/* Guest cart token (readable by JS-free flows; not sensitive). */
export function getCartToken(c) {
  return getCookie(c, CART_COOKIE);
}
export function setCartCookie(c, token) {
  const secure = c.req.url.startsWith("https") || c.req.header("X-Forwarded-Proto") === "https";
  c.header("Set-Cookie", `${CART_COOKIE}=${encodeURIComponent(token)}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${secure ? "; Secure" : ""}`, { append: true });
}

/* ---------- CSRF: mutating requests must carry the SPA marker header AND a same-origin Origin (when present). */
export function assertCsrf(c) {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(c.req.method)) {
    if (c.req.header("X-Requested-With") !== "XMLHttpRequest") {
      throw new HttpError(403, "csrf", "Missing anti-CSRF header.");
    }
    const origin = c.req.header("Origin");
    if (origin) {
      try {
        const o = new URL(origin);
        const host = c.req.header("Host") || new URL(c.req.url).host;
        if (o.host !== host && !isAllowedOrigin(o.host, c.env)) throw new HttpError(403, "csrf", "Cross-origin request blocked.");
      } catch (e) {
        if (e instanceof HttpError) throw e;
        throw new HttpError(403, "csrf", "Invalid Origin.");
      }
    }
  }
}
function isAllowedOrigin(host, env) {
  const extra = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return extra.includes(host);
}

/* ---------- current user ---------- */
export async function currentUser(c) {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return null;
  const payload = await verifyJWT(token, getSecret(c.env));
  if (!payload || !payload.uid) return null;
  const row = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.phone, u.full_name, u.account_type, u.role_id, u.status, u.token_version, r.name AS role_name
     FROM users u LEFT JOIN roles r ON r.id = u.role_id WHERE u.id = ?1`
  ).bind(payload.uid).first();
  if (!row || row.status !== "active") return null;
  if ((row.token_version || 0) !== (payload.ver ?? 0)) return null; // revoked (logout / block)
  return row;
}

export async function requireUser(c) {
  const user = await currentUser(c);
  if (!user) throw unauthorized();
  c.set("user", user);
  return user;
}

export async function staffPermissions(c, user) {
  if (!user || user.account_type !== "staff") return [];
  if (user.role_name === "super_admin") return ["*"];
  const { results } = await c.env.DB.prepare(
    `SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?1`
  ).bind(user.role_id).all();
  return results.map((r) => r.key);
}

/** Passes when the staff member holds ANY of the listed permissions (or "*"). */
export async function requireAny(c, permissions) {
  const user = await requireUser(c);
  if (user.account_type !== "staff") throw forbidden("This area is for GIRLY GOOSE staff only.");
  const perms = await staffPermissions(c, user);
  if (!perms.includes("*") && !permissions.some((p) => perms.includes(p))) {
    throw forbidden(`Your role is missing one of: ${permissions.join(", ")}.`);
  }
  c.set("user", user);
  c.set("perms", perms);
  return { user, perms };
}

export async function requireStaff(c, permission) {
  const user = await requireUser(c);
  if (user.account_type !== "staff") throw forbidden("This area is for GIRLY GOOSE staff only.");
  const perms = await staffPermissions(c, user);
  if (!perms.includes("*") && !perms.includes(permission)) {
    throw forbidden(`Your role is missing the "${permission}" permission.`);
  }
  c.set("user", user);
  c.set("perms", perms);
  return { user, perms };
}

export async function logActivity(c, user, action, { entityType, entityId, detail } = {}) {
  try {
    await c.env.DB.prepare(
      `INSERT INTO activity_logs (actor_user_id, actor_email, action, entity_type, entity_id, detail, ip) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
    ).bind(user?.id ?? null, user?.email ?? null, action, entityType ?? null, entityId != null ? String(entityId) : null,
      detail ? JSON.stringify(detail) : null, c.req.header("CF-Connecting-IP") || null).run();
  } catch { /* logging must never break the request */ }
}

/* ---------- rate limiting (per-isolate, best-effort; document for production scale-out) ---------- */
const buckets = new Map();
export function rateLimit({ key, limit, windowMs }) {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) throw tooMany();
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) { // crude memory guard
    for (const [k, v] of buckets) if (v.every((t) => now - t > windowMs)) buckets.delete(k);
  }
}
export const clientIp = (c) => c.req.header("CF-Connecting-IP") || c.req.header("X-Forwarded-For") || "local";
