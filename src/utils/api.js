/* API client — every mutating call carries the anti-CSRF marker header the worker requires. */

const BASE = "/api";

async function request(path, { method = "GET", body, formData, signal } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    signal,
    credentials: "same-origin",
    headers: {
      ...(formData ? {} : body !== undefined ? { "Content-Type": "application/json" } : {}),
      "X-Requested-With": "XMLHttpRequest",
    },
    body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  let payload = null;
  try { payload = await res.json(); } catch { payload = null; }
  if (!res.ok || !payload?.ok) {
    const err = new Error(payload?.error?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = payload?.error?.code;
    err.fields = payload?.error?.fields || {};
    throw err;
  }
  return payload.data;
}

export const api = {
  get: (path, signal) => request(path, { signal }),
  post: (path, body) => request(path, { method: "POST", body }),
  put: (path, body) => request(path, { method: "PUT", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  del: (path, body) => request(path, { method: "DELETE", body }),
  upload: (path, formData) => request(path, { method: "POST", formData }),
};

/** Build a query string from an object (skips empty values). */
export const qs = (params) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") s.set(k, String(v));
  }
  const str = s.toString();
  return str ? `?${str}` : "";
};
