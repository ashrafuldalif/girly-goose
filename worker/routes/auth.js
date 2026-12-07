/* Auth API — register, login, logout, session, email verification, password reset.
   Guests get a cart token; logging in merges the guest cart into the account cart. */

import { Hono } from "hono";
import {
  ok, bad, conflict, unauthorized, str, email, phoneBD,
} from "../utils/http.js";
import {
  hashPassword, verifyPassword, randomToken, signJWT,
} from "../utils/crypto.js";
import {
  assertCsrf, rateLimit, clientIp, setSessionCookie, clearSessionCookie, getCookie, getCartToken, setCartCookie,
} from "../utils/auth.js";
import { sendEmail, verifyEmailBody, resetEmailBody } from "../utils/email.js";
import { getCartToken as _g } from "../utils/auth.js";

export const auth = new Hono();
auth.use("*", async (c, next) => { assertCsrf(c); await next(); });

async function ensureUserCart(db, userId) {
  await db.prepare(`INSERT INTO wishlists (user_id) SELECT ?1 WHERE NOT EXISTS (SELECT 1 FROM wishlists WHERE user_id = ?1)`).bind(userId).run();
  const row = await db.prepare(`SELECT id FROM carts WHERE user_id = ?1`).bind(userId).first();
  if (row) return row.id;
  const res = await db.prepare(`INSERT INTO carts (user_id) VALUES (?1)`).bind(userId).run();
  return res.meta.last_row_id;
}

/** Merge guest cart (cookie token) into the user cart, then drop the guest cart. */
async function mergeGuestCart(db, userId, guestToken) {
  if (!guestToken) return;
  const guest = await db.prepare(`SELECT id FROM carts WHERE token = ?1`).bind(guestToken).first();
  if (!guest) return;
  const userIdCart = await ensureUserCart(db, userId);
  const items = await db.prepare(`SELECT product_id, variant_id, quantity FROM cart_items WHERE cart_id = ?1`).bind(guest.id).all();
  for (const it of items.results) {
    await db.prepare(
      `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(cart_id, product_id, variant_id) DO UPDATE SET quantity = MIN(99, cart_items.quantity + excluded.quantity)`
    ).bind(userIdCart, it.product_id, it.variant_id, it.quantity).run();
  }
  await db.prepare(`DELETE FROM carts WHERE id = ?1`).bind(guest.id).run();
}

/* ---------- register ---------- */
auth.post("/register", async (c) => {
  rateLimit({ key: `reg:${clientIp(c)}`, limit: 8, windowMs: 60_000 });
  const body = await c.req.json().catch(() => ({}));
  const full_name = str(body.full_name, { name: "Full name", min: 2, max: 80 });
  const mail = email(body.email);
  const phone = phoneBD(body.phone, { required: false });
  const password = str(body.password, { name: "Password", min: 8, max: 100 });
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) throw bad("Password needs at least 8 characters with letters and numbers.", { password: "weak" });

  const existing = await c.env.DB.prepare(`SELECT id FROM users WHERE email = ?1`).bind(mail).first();
  if (existing) throw conflict("An account with this email already exists. Try signing in, or reset your password.");

  const token = randomToken();
  const res = await c.env.DB.prepare(
    `INSERT INTO users (email, phone, password_hash, full_name, status, email_verify_token, email_verify_sent_at)
     VALUES (?1, ?2, ?3, ?4, 'active', ?5, ?6)`
  ).bind(mail, phone, await hashPassword(password), full_name, token, new Date().toISOString()).run();

  await ensureUserCart(c.env.DB, res.meta.last_row_id);
  await sendEmail(c, { to: mail, subject: "Confirm your GIRLY GOOSE account", body: verifyEmailBody(c, { full_name }, token), kind: "verify" });

  const jwt = await signJWT({ uid: res.meta.last_row_id, email: mail, type: "customer", ver: 0 }, c.env.JWT_SECRET || c.env.JWT_SECRET_DEV);
  setSessionCookie(c, jwt);
  const guestToken = getCookie(c, "rm_cart");
  await mergeGuestCart(c.env.DB, res.meta.last_row_id, guestToken);
  return ok(c, { user: { id: res.meta.last_row_id, email: mail, full_name, email_verified: false } });
});

/* ---------- login ---------- */
auth.post("/login", async (c) => {
  rateLimit({ key: `login:${clientIp(c)}`, limit: 10, windowMs: 60_000 });
  const body = await c.req.json().catch(() => ({}));
  const mail = email(body.email);
  const password = str(body.password, { name: "Password", min: 1, max: 100 });

  const user = await c.env.DB.prepare(`SELECT * FROM users WHERE email = ?1`).bind(mail).first();
  // uniform error regardless of which half failed
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw unauthorized("Incorrect email or password.");
  }
  if (user.status === "blocked") throw unauthorized("This account is blocked. Contact our concierge.");

  const jwt = await signJWT({ uid: user.id, email: user.email, type: user.account_type, ver: user.token_version || 0 }, c.env.JWT_SECRET || c.env.JWT_SECRET_DEV);
  setSessionCookie(c, jwt);
  await c.env.DB.prepare(`UPDATE users SET last_login_at = ?1 WHERE id = ?2`).bind(new Date().toISOString(), user.id).run();

  const guestToken = getCartToken(c);
  await mergeGuestCart(c.env.DB, user.id, guestToken);
  return ok(c, {
    user: {
      id: user.id, email: user.email, full_name: user.full_name, phone: user.phone,
      account_type: user.account_type, email_verified: !!user.email_verified_at,
    },
  });
});

/* ---------- session ---------- */
auth.get("/me", async (c) => {
  const token = getCookie(c, "rm_session");
  if (!token) return ok(c, { user: null });
  const { verifyJWT } = await import("../utils/crypto.js");
  const payload = await verifyJWT(token, c.env.JWT_SECRET || c.env.JWT_SECRET_DEV);
  if (!payload) return ok(c, { user: null });
  const user = await c.env.DB.prepare(
    `SELECT id, email, phone, full_name, account_type, email_verified_at, created_at, token_version FROM users WHERE id = ?1 AND status = 'active'`
  ).bind(payload.uid).first();
  if (!user || (user.token_version || 0) !== (payload.ver ?? 0)) return ok(c, { user: null });
  return ok(c, { user: { ...user, email_verified: !!user.email_verified_at, email_verified_at: undefined } });
});

auth.post("/logout", async (c) => {
  const { currentUser } = await import("../utils/auth.js");
  const user = await currentUser(c);
  if (user) {
    // stateless JWTs get revocation via token version: bump kills all outstanding sessions
    await c.env.DB.prepare(`UPDATE users SET token_version = token_version + 1 WHERE id = ?1`).bind(user.id).run();
  }
  clearSessionCookie(c);
  return ok(c, { logged_out: true });
});

/* ---------- email verification ---------- */
auth.post("/verify-email", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const token = str(body.token, { name: "token", min: 10, max: 200 });
  const user = await c.env.DB.prepare(`SELECT id, email_verify_token FROM users WHERE email_verify_token = ?1`).bind(token).first();
  if (!user) throw bad("This verification link is invalid or already used.");
  await c.env.DB.prepare(`UPDATE users SET email_verified_at = ?1, email_verify_token = NULL WHERE id = ?2`)
    .bind(new Date().toISOString(), user.id).run();
  return ok(c, { verified: true });
});

auth.post("/resend-verification", async (c) => {
  rateLimit({ key: `verify:${clientIp(c)}`, limit: 5, windowMs: 60_000 });
  const { currentUser } = await import("../utils/auth.js");
  const user = await currentUser(c);
  const target = user ?? await c.env.DB.prepare(`SELECT * FROM users WHERE email = ?1`).bind(email((await c.req.json().catch(() => ({}))).email)).first();
  if (!target) return ok(c, { sent: true }); // do not leak existence
  if (target.email_verified_at) return ok(c, { sent: true });
  const token = target.email_verify_token || randomToken();
  await c.env.DB.prepare(`UPDATE users SET email_verify_token = ?1, email_verify_sent_at = ?2 WHERE id = ?3`).bind(token, new Date().toISOString(), target.id).run();
  await sendEmail(c, { to: target.email, subject: "Confirm your GIRLY GOOSE account", body: verifyEmailBody(c, target, token), kind: "verify" });
  return ok(c, { sent: true });
});

/* ---------- forgot / reset password ---------- */
auth.post("/forgot-password", async (c) => {
  rateLimit({ key: `forgot:${clientIp(c)}`, limit: 5, windowMs: 60_000 });
  const body = await c.req.json().catch(() => ({}));
  const mail = email(body.email);
  const user = await c.env.DB.prepare(`SELECT * FROM users WHERE email = ?1`).bind(mail).first();
  if (user) {
    const token = randomToken();
    await c.env.DB.prepare(`UPDATE users SET password_reset_token = ?1, password_reset_sent_at = ?2 WHERE id = ?3`)
      .bind(token, new Date().toISOString(), user.id).run();
    await sendEmail(c, { to: mail, subject: "Reset your GIRLY GOOSE password", body: resetEmailBody(c, user, token), kind: "reset" });
  }
  return ok(c, { sent: true }); // always true — never reveal whether the account exists
});

auth.post("/reset-password", async (c) => {
  rateLimit({ key: `reset:${clientIp(c)}`, limit: 5, windowMs: 60_000 });
  const body = await c.req.json().catch(() => ({}));
  const token = str(body.token, { name: "token", min: 10, max: 200 });
  const password = str(body.password, { name: "Password", min: 8, max: 100 });
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) throw bad("Password needs at least 8 characters with letters and numbers.", { password: "weak" });

  const user = await c.env.DB.prepare(`SELECT * FROM users WHERE password_reset_token = ?1`).bind(token).first();
  const sentAt = user?.password_reset_sent_at ? Date.parse(user.password_reset_sent_at) : 0;
  if (!user || Date.now() - sentAt > 60 * 60 * 1000) throw bad("This reset link is invalid or has expired. Request a new one.");
  await c.env.DB.prepare(`UPDATE users SET password_hash = ?1, password_reset_token = NULL WHERE id = ?2`)
    .bind(await hashPassword(password), user.id).run();
  return ok(c, { reset: true });
});
