/* GIRLY GOOSE Studio — shared admin components: schema-driven EntityForm, list scaffolding, SVG chart. */

import { useEffect, useMemo, useState } from "react";
import { api } from "../utils/api.js";
import { useToast } from "../context/AppProvider.jsx";
import { IconButton } from "../components/ramisa/Icons.jsx";
import { money, formatDateTime } from "../utils/format.js";

/* ---------- confirmable action button ---------- */
export function ConfirmButton({ label, confirmLabel = "Confirm?", onConfirm, className = "adm-btn adm-btn--sm", danger, tip }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" className={`${className} ${danger ? "adm-btn--danger" : ""}`} data-tip={tip} data-tip-down
      onClick={() => { if (armed) { setArmed(false); onConfirm(); } else setArmed(true); }}>
      {armed ? confirmLabel : label}
    </button>
  );
}

/* ---------- media picker: choose from library or paste URL ---------- */
export function MediaInput({ value, onChange }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [library, setLibrary] = useState(null);
  const pick = async () => {
    setOpen(true);
    try { const d = await api.get("/admin/media"); setLibrary(d); }
    catch (e) { toast.error(e.message); }
  };
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <input className="adm-input" style={{ flex: 1 }} value={value || ""} onChange={(e) => onChange(e.target.value)}
        placeholder="/media/… or https://…" />
      {value && <img src={value} alt="" style={{ width: 34, height: 34, objectFit: "cover", border: "1px solid var(--border-subtle)" }} />}
      <button type="button" className="adm-btn adm-btn--sm" onClick={pick}>Library</button>
      {open && (
        <div className="rm-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="rm-modal">
            <div className="rm-modal__head"><h2 className="rm-heading-s">Media library</h2><IconButton name="close" label="Close" onClick={() => setOpen(false)} /></div>
            {library && !library.r2 && (
              <p className="adm-note" style={{ marginBottom: 16 }}><strong>Note:</strong> R2 upload binding not configured — showing registered URLs. Uploads need an R2 bucket bound as MEDIA (see wrangler.jsonc).</p>
            )}
            <div className="adm-media-grid">
              {(library?.media || []).map((m) => (
                <button key={m.id} type="button" className="adm-media-item" onClick={() => { onChange(m.url); setOpen(false); }}>
                  <img src={m.url} alt={m.alt || m.filename} loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- generic schema-driven form ---------- */
export function EntityForm({ schema, initial, onDone, onCancel, refs = {}, submitLabel = "Save" }) {
  const toast = useToast();
  const [values, setValues] = useState(() => buildDefaults(schema, initial));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const set = (key, v) => setValues((f) => ({ ...f, [key]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const payload = serialize(schema, values);
      if (initial?.id) await api.put(`${schema.endpoint}/${initial.id}`, payload);
      else await api.post(schema.endpoint, payload);
      toast.success(`${schema.title} saved.`);
      onDone?.();
    } catch (error) { setErr(error.message); }
    finally { setBusy(false); }
  };

  return (
    <form className="adm-form" onSubmit={submit}>
      {schema.fields.map((f) => {
        const id = `${schema.endpoint}-${f.key}`;
        const val = values[f.key];
        let control;
        if (f.type === "checkbox") {
          control = <label className="adm-check"><input id={id} type="checkbox" checked={!!val} onChange={(e) => set(f.key, e.target.checked)} /> {f.label}</label>;
        } else if (f.type === "select") {
          control = (
            <select id={id} value={val ?? ""} onChange={(e) => set(f.key, e.target.value)}>
              {(f.options || []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          );
        } else if (f.type === "select-ref") {
          const list = refs[f.ref] || [];
          control = (
            <select id={id} value={val ?? ""} onChange={(e) => set(f.key, e.target.value ? Number(e.target.value) : null)}>
              <option value="">—</option>
              {list.map((r) => <option key={r.id} value={r.id}>{r.name || r.label || r.quotation?.slice(0, 40)}</option>)}
            </select>
          );
        } else if (f.type === "textarea") {
          control = <textarea id={id} value={val ?? ""} onChange={(e) => set(f.key, e.target.value)} />;
        } else if (f.type === "media") {
          control = <MediaInput value={val} onChange={(v) => set(f.key, v)} />;
        } else {
          control = (
            <input id={id} type={f.type === "number" || f.type === "money" ? "number" : f.type === "datetime-local" ? "datetime-local" : "text"}
              value={val ?? ""} onChange={(e) => set(f.key, e.target.value)} />
          );
        }
        return (
          <div className="adm-field" key={f.key} style={f.type === "checkbox" ? { justifyContent: "center" } : undefined}>
            {f.type !== "checkbox" && <label htmlFor={id}>{f.label}{f.required ? " *" : ""}</label>}
            {control}
            {f.hint && <p className="adm-field__hint">{f.hint}</p>}
          </div>
        );
      })}
      {err && <p className="adm-field__error" role="alert">{err}</p>}
      <div style={{ display: "flex", gap: 12 }}>
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" className="adm-btn" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export function buildDefaults(schema, initial = {}) {
  const v = {};
  for (const f of schema.fields) {
    let val = initial[f.key];
    if (f.key === "config_json" && initial.config != null) val = JSON.stringify(initial.config);
    if (val === undefined || val === null) val = f.default ?? (f.type === "checkbox" ? false : "");
    if (f.type === "money") val = val ? val / 100 : val;
    if (f.type === "money-percent") val = initial[f.key] ?? (schema.title === "Coupon" ? "" : val);
    if (f.type === "datetime-local" && val) val = val.slice(0, 16);
    v[f.key] = val;
  }
  return v;
}

export function serialize(schema, values) {
  const out = {};
  for (const f of schema.fields) {
    let v = values[f.key];
    if (f.type === "money") v = v === "" || v == null ? 0 : Math.round(Number(v) * 100);
    if (f.type === "datetime-local") v = v || null;
    if (f.key === "config_json") {
      try { out.config = v ? JSON.parse(v) : null; } catch { throw new Error("Config JSON is invalid."); }
      continue;
    }
    if (f.type === "number") v = v === "" ? null : Number(v);
    if (f.key === "value" && values.type === "percent") v = v === "" ? 0 : Number(v);
    if (f.key === "value" && values.type === "fixed") v = v === "" || v == null ? 0 : Math.round(Number(v) * 100);
    if (f.type === "checkbox") v = !!v;
    out[f.key] = v;
  }
  return out;
}

/* ---------- generic list page scaffold ---------- */
export function ListPage({ title, endpoint, columns, renderRow, searchPlaceholder = "Search…", rowKey = "id", actions, defaultSort }) {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useMemo(() => async (q = "", p = 1) => {
    try {
      const d = await api.get(`${endpoint}?query=${encodeURIComponent(q)}&page=${p}`);
      setRows(d[Object.keys(d).find((k) => Array.isArray(d[k]))] || []);
      setPages(d.pages || 1); setTotal(d.total ?? (d[Object.keys(d).find((k) => Array.isArray(d[k]))] || []).length); setPage(p);
    } catch (e) { toast.error(e.message); }
  }, [endpoint, toast]);

  useEffect(() => { load(query, page); }, [load, query, page]);

  return (
    <div className="adm-section-gap">
      <div className="adm-toolbar">
        <div className="adm-toolbar__search">
          <input placeholder={searchPlaceholder} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} aria-label={`Search ${title}`} />
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {actions}
          <span className="adm-note">{total} total</span>
        </div>
      </div>
      {rows === null ? <p className="adm-note">Loading…</p> : rows.length === 0 ? (
        <div className="adm-empty">Nothing here yet.</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r[rowKey]}>{renderRow(r)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="adm-pager">
          <button type="button" className="adm-btn adm-btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {page} of {pages}</span>
          <button type="button" className="adm-btn adm-btn--sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}

/* ---------- SVG line chart (no dependencies) ---------- */
export function RevenueChart({ series }) {
  const data = series || [];
  if (data.length === 0) return <div className="adm-empty">No orders in this range yet.</div>;
  const W = 900, H = 220, PAD = 30;
  const maxRev = Math.max(...data.map((d) => d.revenue), 1);
  const maxOrd = Math.max(...data.map((d) => d.orders), 1);
  const x = (i) => PAD + (i / Math.max(1, data.length - 1)) * (W - PAD * 2);
  const y = (v, max) => H - PAD - (v / max) * (H - PAD * 2);
  const path = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.revenue, maxRev).toFixed(1)}`).join(" ");
  const area = `${path} L${x(data.length - 1).toFixed(1)},${H - PAD} L${x(0).toFixed(1)},${H - PAD} Z`;
  return (
    <svg className="adm-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Revenue by day">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1={PAD} x2={W - PAD} y1={y(maxRev * f, maxRev)} y2={y(maxRev * f, maxRev)} />
      ))}
      <path className="rm-chart-area" d={area} />
      <path className="rm-chart-line" d={path} />
      {data.map((d, i) => (
        <g key={d.day}>
          <circle cx={x(i)} cy={y(d.revenue, maxRev)} r="2.5" fill="var(--accent-precious)" />
          {(i % Math.ceil(data.length / 8) === 0) && <text x={x(i)} y={H - 8} textAnchor="middle">{d.day.slice(5)}</text>}
        </g>
      ))}
      <text x={PAD} y={16}>Revenue peak {money(maxRev)} · up to {maxOrd} orders/day</text>
    </svg>
  );
}

/* ---------- generic modal ---------- */
export function AdminModal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="rm-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rm-modal" style={wide ? { width: "min(980px, 100%)" } : undefined} role="dialog" aria-modal="true" aria-label={title}>
        <div className="rm-modal__head">
          <h2 className="rm-heading-s">{title}</h2>
          <IconButton name="close" label="Close" onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
}

export const fmtDT = formatDateTime;
