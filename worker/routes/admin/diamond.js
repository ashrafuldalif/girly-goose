/* Admin Diamond Settings — CMS controls for the hero 3D diamond */
import { Hono } from "hono";
import { ok, notFound, bad, str, int, oneOf } from "../../utils/http.js";
import { requireStaff, logActivity } from "../../utils/auth.js";

export const adminDiamond = new Hono();

/* ---------- diamond settings ---------- */
adminDiamond.get("/diamond", async (c) => {
  await requireStaff(c, "content:manage");
  const row = await c.env.DB.prepare(`SELECT * FROM diamond_settings WHERE id = 1`).first();
  if (!row) throw notFound("Diamond settings not found.");
  return ok(c, { settings: row });
});

function diamondSettingsInput(body) {
  return [
    oneOf(body.enabled, [0, 1], { name: "Enabled", required: false, def: 1 }),
    oneOf(body.auto_rotate, [0, 1], { name: "Auto rotate", required: false, def: 1 }),
    body.rotation_speed !== undefined ? Math.max(0, Math.min(3, Number(body.rotation_speed))) : 0.6,
    oneOf(body.rotation_direction, ["normal", "reverse"], { name: "Rotation direction", required: false, def: "normal" }),
    Math.max(0.5, Math.min(2, Number(body.size_scale || 1.0))),
    Math.max(-2, Math.min(2, Number(body.position_x || 0))),
    Math.max(-2, Math.min(2, Number(body.position_y || 0))),
    Math.max(-2, Math.min(2, Number(body.position_z || 0))),
    Math.max(0.5, Math.min(2, Number(body.lighting_intensity || 1.0))),
    oneOf(body.environment_preset, ["jewelry_box", "candlelight", "daylight", "prism"], { name: "Environment", required: false, def: "jewelry_box" }),
    Math.max(0.55, Math.min(1.0, Number(body.transmission || 1.0))),
    Math.max(0, Math.min(2.5, Number(body.dispersion || 1.2))),
    Math.max(0, Math.min(1.2, Number(body.bloom_strength || 0.48))),
    Math.max(0, Math.min(2, Number(body.hover_sensitivity || 1.0))),
    Math.max(0, Math.min(0.1, Number(body.levitation_amplitude || 0.035))),
  ];
}

adminDiamond.put("/diamond", async (c) => {
  await requireStaff(c, "settings:manage");
  const body = await c.req.json().catch(() => ({}));
  const b = diamondSettingsInput(body);

  await c.env.DB.prepare(
    `UPDATE diamond_settings SET
      enabled=?, auto_rotate=?, rotation_speed=?, rotation_direction=?, size_scale=?,
      position_x=?, position_y=?, position_z=?, lighting_intensity=?, environment_preset=?,
      transmission=?, dispersion=?, bloom_strength=?, hover_sensitivity=?, levitation_amplitude=?,
      updated_at=?, updated_by=?
    WHERE id=1`
  ).bind(...b, new Date().toISOString(), c.get("user").id).run();

  await logActivity(c, c.get("user"), "diamond.settings.update", { entityType: "diamond_settings", entityId: 1, detail: body });
  return ok(c, { updated: true });
});

/* ---------- reset to defaults ---------- */
adminDiamond.post("/diamond/reset", async (c) => {
  await requireStaff(c, "settings:manage");
  await c.env.DB.prepare(
    `UPDATE diamond_settings SET
      enabled=1, auto_rotate=1, rotation_speed=0.6, rotation_direction='normal', size_scale=1.0,
      position_x=0.0, position_y=0.0, position_z=0.0, lighting_intensity=1.0, environment_preset='jewelry_box',
      transmission=1.0, dispersion=1.2, bloom_strength=0.48, hover_sensitivity=1.0, levitation_amplitude=0.035,
      updated_at=?, updated_by=?
    WHERE id=1`
  ).bind(new Date().toISOString(), c.get("user").id).run();

  await logActivity(c, c.get("user"), "diamond.settings.reset", { entityType: "diamond_settings", entityId: 1 });
  return ok(c, { reset: true });
});