/* Customer support chat — customer-side API.
   Real-time via polling (near real-time, robust on any host without DO infrastructure).
   Ownership is absolute: a customer can only ever touch their own conversation. */

import { Hono } from "hono";
import { ok, bad, notFound, str } from "../utils/http.js";
import { assertCsrf, requireUser, rateLimit, clientIp } from "../utils/auth.js";

export const chat = new Hono();
chat.use("*", async (c, next) => { assertCsrf(c); await next(); });

/** Every customer route requires a signed-in account (guests use the contact form). */
chat.use("*", async (c, next) => { await requireUser(c); await next(); });

const ensureConversation = async (db, userId) => {
  const row = await db.prepare(`SELECT * FROM conversations WHERE user_id = ?1`).bind(userId).first();
  if (row) return row;
  const res = await db.prepare(`INSERT INTO conversations (user_id) VALUES (?1)`).bind(userId).run();
  return { id: res.meta.last_row_id, user_id: userId, status: "open" };
};

/* ensure the conversation exists (creates on first use) */
chat.post("/init", async (c) => {
  const user = c.get("user");
  const conv = await ensureConversation(c.env.DB, user.id);
  return ok(c, { conversation: { id: conv.id, status: conv.status } });
});

/* messages — `after` enables lightweight polling */
chat.get("/messages", async (c) => {
  const user = c.get("user");
  const conv = await ensureConversation(c.env.DB, user.id);
  const after = Number(c.req.query("after") || 0);
  const { results } = await c.env.DB.prepare(
    `SELECT id, sender_type, sender_name, kind, body, meta, created_at FROM chat_messages
      WHERE conversation_id = ?1 AND id > ?2 ORDER BY id ASC LIMIT 200`
  ).bind(conv.id, after).all();
  await c.env.DB.prepare(`UPDATE chat_messages SET read_by_customer = 1 WHERE conversation_id = ?1`).bind(conv.id).run();
  return ok(c, {
    conversation: { id: conv.id, status: conv.status, assigned_to: conv.assigned_to },
    messages: results.map((m) => ({ ...m, meta: safeJSON(m.meta) })),
  });
});

/* unread badge count for the floating launcher */
chat.get("/unread", async (c) => {
  const user = c.get("user");
  const conv = await c.env.DB.prepare(`SELECT id FROM conversations WHERE user_id = ?1`).bind(user.id).first();
  if (!conv) return ok(c, { unread: 0 });
  const row = await c.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM chat_messages WHERE conversation_id = ?1 AND sender_type = 'staff' AND read_by_customer = 0`
  ).bind(conv.id).first();
  return ok(c, { unread: row.n });
});

/* customer sends a text message */
chat.post("/messages", async (c) => {
  const user = c.get("user");
  rateLimit({ key: `chat:${clientIp(c)}:${user.id}`, limit: 30, windowMs: 60_000 });
  const body = await c.req.json().catch(() => ({}));
  const text = str(body.body, { name: "Message", min: 1, max: 2000 });
  const conv = await ensureConversation(c.env.DB, user.id);
  const nowISO = new Date().toISOString();
  const res = await c.env.DB.prepare(
    `INSERT INTO chat_messages (conversation_id, sender_type, sender_id, sender_name, kind, body, read_by_staff, created_at)
     VALUES (?1, 'customer', ?2, ?3, 'text', ?4, 0, ?5)`
  ).bind(conv.id, user.id, user.full_name, text, nowISO).run();
  await c.env.DB.prepare(`UPDATE conversations SET last_message_at = ?2, updated_at = ?2, status = CASE WHEN status IN ('resolved','closed') THEN 'open' ELSE status END WHERE id = ?1`)
    .bind(conv.id, nowISO).run();
  return ok(c, { id: res.meta.last_row_id, created_at: nowISO });
});

const safeJSON = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
