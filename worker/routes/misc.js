/* Public engagement — newsletter, contact, product reviews listing + submission guard. */

import { Hono } from "hono";
import { ok, str, email as emailOf } from "../utils/http.js";
import { assertCsrf, rateLimit, clientIp, currentUser } from "../utils/auth.js";

export const misc = new Hono();
misc.use("*", async (c, next) => { assertCsrf(c); await next(); });

misc.post("/newsletter", async (c) => {
  rateLimit({ key: `news:${clientIp(c)}`, limit: 6, windowMs: 60_000 });
  const body = await c.req.json().catch(() => ({}));
  const mail = emailOf(body.email);
  await c.env.DB.prepare(`INSERT INTO newsletter_subscribers (email, source) VALUES (?1, ?2)
    ON CONFLICT(email) DO NOTHING`).bind(mail, str(body.source, { name: "source", required: false, max: 40, def: "site" })).run();
  // Success is real: the row exists (or already did). No fake confirmations.
  return ok(c, { subscribed: true });
});

misc.post("/contact", async (c) => {
  rateLimit({ key: `contact:${clientIp(c)}`, limit: 5, windowMs: 60_000 });
  const body = await c.req.json().catch(() => ({}));
  const name = str(body.name, { name: "Name", min: 2, max: 80 });
  const mail = emailOf(body.email);
  const phone = str(body.phone, { name: "Phone", required: false, max: 20 });
  const subject = str(body.subject, { name: "Subject", required: false, max: 120 });
  const message = str(body.message, { name: "Message", min: 10, max: 3000 });
  await c.env.DB.prepare(`INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?1,?2,?3,?4,?5)`)
    .bind(name, mail, phone || null, subject || null, message).run();
  return ok(c, { sent: true, note: "Our concierge replies within one business day." });
});
