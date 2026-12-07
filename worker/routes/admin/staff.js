/* Admin staff, roles, activity logs, email outbox, coupons. */

import { Hono } from "hono";
import { ok, notFound, bad, conflict, forbidden, str, int, oneOf, parsePaisa } from "../../utils/http.js";
import { requireStaff, logActivity, staffPermissions } from "../../utils/auth.js";
import { hashPassword, randomToken } from "../../utils/crypto.js";

export const adminStaff = new Hono();

/* ---------- roles & permissions ---------- */
adminStaff.get("/roles", async (c) => {
  await requireStaff(c, "staff:manage");
  const { results: roles } = await c.env.DB.prepare(`SELECT * FROM roles ORDER BY id`).all();
  const { results: perms } = await c.env.DB.prepare(
    `SELECT rp.role_id, p.key, p.label FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id`
  ).all();
  return ok(c, {
    roles: roles.map((r) => ({ ...r, permissions: perms.filter((p) => p.role_id === r.id) })),
    all_permissions: await c.env.DB.prepare(`SELECT key, label FROM permissions ORDER BY key`).all().then((r) => r.results),
  });
});

/* ---------- staff accounts ---------- */
adminStaff.get("/staff", async (c) => {
  await requireStaff(c, "staff:manage");
  const { results } = await c.env.DB.prepare(
    `SELECT u.id, u.full_name, u.email, u.phone, u.status, u.role_id, r.name AS role_name, r.label AS role_label, u.created_at, u.last_login_at
       FROM users u LEFT JOIN roles r ON r.id = u.role_id WHERE u.account_type = 'staff' ORDER BY u.id`
  ).all();
  return ok(c, { staff: results });
});

adminStaff.post("/staff", async (c) => {
  await requireStaff(c, "staff:manage");
  const body = await c.req.json().catch(() => ({}));
  const email = str(body.email, { name: "Email", min: 3, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad("Enter a valid email address.");
  const full_name = str(body.full_name, { name: "Name", min: 2, max: 80 });
  const role_id = int(body.role_id, { name: "Role", min: 1 });
  const role = await c.env.DB.prepare(`SELECT id, name FROM roles WHERE id = ?1`).bind(role_id).first();
  if (!role || role.name === "super_admin") throw bad("Choose a non-super-admin role. Super admin cannot be created here.");
  const exists = await c.env.DB.prepare(`SELECT id FROM users WHERE email = ?1`).bind(email).first();
  if (exists) throw conflict("An account with this email already exists.");
  const tempPassword = `Rm-${randomToken(6)}`;
  const res = await c.env.DB.prepare(
    `INSERT INTO users (email, password_hash, full_name, account_type, role_id, status, email_verified_at) VALUES (?1,?2,?3,'staff',?4,'active',?5)`
  ).bind(email, await hashPassword(tempPassword), full_name, role_id, new Date().toISOString()).run();
  await logActivity(c, c.get("user"), "staff.create", { entityType: "user", entityId: res.meta.last_row_id, detail: { email, role: role.name } });
  return ok(c, { id: res.meta.last_row_id, temp_password: tempPassword });
});

adminStaff.put("/staff/:id", async (c) => {
  await requireStaff(c, "staff:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const staff = await c.env.DB.prepare(`SELECT * FROM users WHERE id = ?1 AND account_type = 'staff'`).bind(id).first();
  if (!staff) throw notFound("Staff account not found.");
  if (staff.role_name === "super_admin" || staff.email === c.get("user").email) {
    // super admins and the current account are protected from demotion/block via this endpoint
    if (body.role_id !== undefined || body.status !== undefined) {
      throw bad("The super admin (and your own account) cannot be edited here for safety.");
    }
  }
  const updates = [];
  const binds = [];
  if (body.full_name !== undefined) { updates.push(`full_name = ?`); binds.push(str(body.full_name, { name: "Name", min: 2, max: 80 })); }
  if (body.phone !== undefined) { updates.push(`phone = ?`); binds.push(str(body.phone, { name: "Phone", required: false, max: 20 })); }
  if (body.role_id !== undefined) {
    const role = await c.env.DB.prepare(`SELECT id, name FROM roles WHERE id = ?1`).bind(int(body.role_id, { name: "Role", min: 1 })).first();
    if (!role || role.name === "super_admin") throw bad("Cannot assign the super admin role here.");
    updates.push(`role_id = ?`); binds.push(role.id);
  }
  if (body.status !== undefined) {
    const status = oneOf(body.status, ["active", "blocked"], { name: "status" });
    updates.push(`status = ?`); binds.push(status);
    if (status === "blocked") { updates.push(`token_version = token_version + 1`); }
  }
  if (!updates.length) throw bad("Nothing to update.");
  await c.env.DB.prepare(`UPDATE users SET ${updates.join(", ")}, updated_at = ? WHERE id = ?`).bind(...binds, new Date().toISOString(), id).run();
  await logActivity(c, c.get("user"), "staff.update", { entityType: "user", entityId: id, detail: body });
  return ok(c, { updated: true });
});

/* ---------- role permission editor — Super Admin only ---------- */
adminStaff.put("/roles/:id/permissions", async (c) => {
  const user = await requireStaff(c, "staff:manage");
  if (user.role_name !== "super_admin") {
    throw forbidden("Only the Super Admin can grant or revoke permissions.");
  }
  const roleId = int(c.req.param("id"), { name: "role id", min: 1 });
  const role = await c.env.DB.prepare(`SELECT id, name, label FROM roles WHERE id = ?1`).bind(roleId).first();
  if (!role) throw notFound("Role not found.");
  if (role.name === "super_admin") throw bad("The Super Admin role always holds every permission and cannot be edited.");

  const body = await c.req.json().catch(() => ({}));
  const keys = Array.isArray(body.permissions) ? body.permissions.map((k) => String(k)) : null;
  if (!keys) throw bad("Provide a permissions array of permission keys.");
  const known = await c.env.DB.prepare(`SELECT key FROM permissions`).all();
  const validKeys = known.results.map((r) => r.key);
  const invalid = keys.filter((k) => !validKeys.includes(k));
  if (invalid.length) throw bad(`Unknown permissions: ${invalid.join(", ")}.`);

  const before = (await c.env.DB.prepare(
    `SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?1`
  ).bind(roleId).all()).results.map((r) => r.key);

  const stmts = [
    c.env.DB.prepare(`DELETE FROM role_permissions WHERE role_id = ?1`).bind(roleId),
    ...keys.map((k) => c.env.DB.prepare(
      `INSERT INTO role_permissions (role_id, permission_id) SELECT ?1, id FROM permissions WHERE key = ?2`
    ).bind(roleId, k)),
  ];
  await c.env.DB.batch(stmts);

  // revoked permissions take effect immediately: bump every member's token version
  await c.env.DB.prepare(`UPDATE users SET token_version = token_version + 1 WHERE role_id = ?1`).bind(roleId).run();

  await logActivity(c, user, "role.permissions", {
    entityType: "role",
    entityId: roleId,
    detail: { role: role.name, granted: keys.filter((k) => !before.includes(k)), revoked: before.filter((k) => !keys.includes(k)) },
  });
  return ok(c, { role: role.name, permissions: keys, note: "Changes take effect immediately — member sessions were re-validated." });
});

/* ---------- activity logs ---------- */
adminStaff.get("/logs", async (c) => {
  await requireStaff(c, "settings:manage");
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 200`
  ).all();
  return ok(c, { logs: results });
});

/* ---------- email outbox (dev mailbox — real delivery when RESEND_API_KEY is set) ---------- */
adminStaff.get("/emails", async (c) => {
  await requireStaff(c, "settings:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM email_outbox ORDER BY created_at DESC LIMIT 100`).all();
  return ok(c, { emails: results, resend_configured: !!c.env.RESEND_API_KEY });
});

/* =========================================================================
   COUPONS
   ========================================================================= */
adminStaff.get("/coupons", async (c) => {
  await requireStaff(c, "promotions:manage");
  const { results } = await c.env.DB.prepare(`SELECT * FROM coupons ORDER BY created_at DESC`).all();
  return ok(c, { coupons: results });
});

function couponInput(body) {
  const type = oneOf(body.type, ["percent", "fixed", "free_shipping"], { name: "type" });
  let value = 0;
  if (type === "percent") value = int(body.value, { name: "Percent", min: 1, max: 100 });
  else if (type === "fixed") value = parsePaisa(body.value, { name: "Amount" });
  return [
    str(body.code, { name: "Code", min: 3, max: 40 }).toUpperCase(),
    type, value,
    parsePaisa(body.min_purchase || 0, { name: "Minimum purchase" }),
    body.max_uses ? int(body.max_uses, { name: "Max uses", min: 1 }) : null,
    int(body.max_uses_per_user ?? 1, { name: "Per-customer limit", min: 1, max: 100 }),
    str(body.starts_at, { name: "Starts", required: false, max: 40 }),
    str(body.expires_at, { name: "Expires", required: false, max: 40 }),
    JSON.stringify(Array.isArray(body.product_ids) ? body.product_ids.map((x) => int(x, { name: "product" })) : []),
    JSON.stringify(Array.isArray(body.category_ids) ? body.category_ids.map((x) => int(x, { name: "category" })) : []),
    body.is_active === undefined ? 1 : (body.is_active ? 1 : 0),
  ];
}

adminStaff.post("/coupons", async (c) => {
  await requireStaff(c, "promotions:manage");
  const body = await c.req.json().catch(() => ({}));
  const b = couponInput(body);
  const exists = await c.env.DB.prepare(`SELECT id FROM coupons WHERE code = ?1`).bind(b[0]).first();
  if (exists) throw conflict(`Coupon "${b[0]}" already exists.`);
  const res = await c.env.DB.prepare(
    `INSERT INTO coupons (code, type, value, min_purchase, max_uses, max_uses_per_user, starts_at, expires_at, product_ids, category_ids, is_active)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)`
  ).bind(...b).run();
  await logActivity(c, c.get("user"), "coupon.create", { entityType: "coupon", entityId: b[0] });
  return ok(c, { id: res.meta.last_row_id });
});

adminStaff.put("/coupons/:id", async (c) => {
  await requireStaff(c, "promotions:manage");
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const body = await c.req.json().catch(() => ({}));
  const b = couponInput(body);
  await c.env.DB.prepare(
    `UPDATE coupons SET code=?2, type=?3, value=?4, min_purchase=?5, max_uses=?6, max_uses_per_user=?7, starts_at=?8, expires_at=?9, product_ids=?10, category_ids=?11, is_active=?12 WHERE id=?1`
  ).bind(id, ...b).run();
  await logActivity(c, c.get("user"), "coupon.update", { entityType: "coupon", entityId: id });
  return ok(c, { updated: true });
});

adminStaff.delete("/coupons/:id", async (c) => {
  await requireStaff(c, "promotions:manage");
  await c.env.DB.prepare(`DELETE FROM coupons WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).run();
  return ok(c, { deleted: true });
});
