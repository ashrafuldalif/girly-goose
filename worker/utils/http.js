/* HTTP helpers — consistent JSON envelope, typed errors, input validation. */

export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}
export const bad = (message, fields) => new HttpError(400, "bad_request", message, fields);
export const unauthorized = (message = "Please sign in to continue.") => new HttpError(401, "unauthorized", message);
export const forbidden = (message = "You do not have access to this area.") => new HttpError(403, "forbidden", message);
export const notFound = (message = "Not found.") => new HttpError(404, "not_found", message);
export const conflict = (message, fields) => new HttpError(409, "conflict", message, fields);
export const tooMany = (message = "Too many attempts. Please wait a moment.") => new HttpError(429, "rate_limited", message);

export const ok = (c, data, init) => c.json({ ok: true, data }, init);
export const fail = (c, error) =>
  c.json({ ok: false, error: { code: error.code || "error", message: error.message || "Something went wrong.", fields: error.fields } }, { status: error.status || 500 });

/* ---------- validation ---------- */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const BD_PHONE_RE = /^(?:\+?880|0)1[3-9]\d{8}$/; // Bangladesh mobile (+880 / 01 prefixes)

export function str(v, { name, min = 0, max = 5000, required = true, def = "" } = {}) {
  const s = (v ?? "").toString().trim();
  if (!s) {
    if (required) throw bad(`${name} is required.`, { [name]: "required" });
    return def;
  }
  if (s.length < min) throw bad(`${name} must be at least ${min} characters.`, { [name]: "too_short" });
  if (s.length > max) throw bad(`${name} must be at most ${max} characters.`, { [name]: "too_long" });
  return s;
}

export function email(v, { name = "email", required = true } = {}) {
  const s = str(v, { name, max: 254, required });
  if (!required && !s) return s;
  if (!EMAIL_RE.test(s)) throw bad("Please enter a valid email address.", { [name]: "invalid" });
  return s.toLowerCase();
}

export function phoneBD(v, { name = "phone", required = true } = {}) {
  const s = str(v, { name, max: 20, required });
  if (!required && !s) return s;
  const norm = s.replace(/[\s-]/g, "");
  if (!BD_PHONE_RE.test(norm)) throw bad("Please enter a valid Bangladesh mobile number (e.g. +8801XXXXXXXXX).", { [name]: "invalid" });
  return norm.startsWith("880") ? `+${norm}` : norm.startsWith("0") ? `+88${norm}` : norm;
}

/** Integer in [min, max]; undefined/null allowed unless required. */
export function int(v, { name, min = 0, max = 2_000_000_000, required = true, def = 0 } = {}) {
  if (v === undefined || v === null || v === "") {
    if (required) throw bad(`${name} is required.`, { [name]: "required" });
    return def;
  }
  const n = Number(v);
  if (!Number.isInteger(n)) throw bad(`${name} must be a whole number.`, { [name]: "invalid" });
  if (n < min || n > max) throw bad(`${name} must be between ${min} and ${max}.`, { [name]: "out_of_range" });
  return n;
}

export function bool(v, def = false) {
  if (v === undefined || v === null || v === "") return def;
  return v === true || v === 1 || v === "1" || v === "true";
}

export function oneOf(v, allowed, { name, required = true, def } = {}) {
  if (v === undefined || v === null || v === "") {
    if (required) throw bad(`${name} is required.`, { [name]: "required" });
    return def;
  }
  const s = String(v);
  if (!allowed.includes(s)) throw bad(`${name} must be one of: ${allowed.join(", ")}.`, { [name]: "invalid" });
  return s;
}

/** Minimal HTML-escape for any user text we store & re-render. Renderers must not use dangerouslySetInnerHTML with raw values. */
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

export const slugify = (s) =>
  s.toString().toLowerCase().normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 96) || "item";

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const parsePaisa = (taka, { name }) => {
  const n = Number(taka);
  if (!Number.isFinite(n)) throw bad(`${name} must be a number.`, { [name]: "invalid" });
  const paisa = Math.round(n * 100);
  if (paisa < 0 || paisa > 99_999_999_99) throw bad(`${name} is out of range.`, { [name]: "out_of_range" });
  return paisa;
};
