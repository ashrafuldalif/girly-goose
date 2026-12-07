/* Categories & brands management, plus inventory. */

import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton, EntityForm } from "../components.jsx";
import { CATEGORY_SCHEMA, BRAND_SCHEMA } from "../schemas.js";
import { money } from "../../utils/format.js";
import { useToast } from "../../context/AppProvider.jsx";

export function AdminCategories() {
  const toast = useToast();
  const [tab, setTab] = useState("categories");
  const [rows, setRows] = useState(null);
  const [brands, setBrands] = useState([]);
  const [editing, setEditing] = useState(null);
  const [refs, setRefs] = useState({ categories: [] });

  const load = useCallback(() => {
    api.get("/admin/categories").then((d) => { setRows(d.categories); setRefs({ categories: d.categories.filter((c) => !c.parent_id) }); }).catch((e) => toast.error(e.message));
    api.get("/admin/brands").then((d) => setBrands(d.brands)).catch(() => {});
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const remove = async (endpoint, id) => {
    try { await api.del(`${endpoint}/${id}`); toast.success("Deleted."); load(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <AdminLayout title="Categories & brands" permission="categories:manage">
      <div className="adm-filters">
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "categories" ? "is-on" : ""}`} onClick={() => setTab("categories")}>Categories</button>
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "brands" ? "is-on" : ""}`} onClick={() => setTab("brands")}>Brands</button>
      </div>
      <button type="button" className="adm-btn adm-btn--primary" style={{ alignSelf: "flex-start" }}
        onClick={() => setEditing({ schema: tab === "categories" ? CATEGORY_SCHEMA : BRAND_SCHEMA, initial: null })}>
        + New {tab === "categories" ? "category" : "brand"}
      </button>

      {tab === "categories" ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Name</th><th>Slug</th><th>Parent</th><th>Active</th><th></th></tr></thead>
            <tbody>
              {(rows || []).map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong>{c.image && <><br /><img src={c.image} alt="" style={{ width: 32, height: 32, objectFit: "cover", marginTop: 6 }} /></>}</td>
                  <td>{c.slug}</td>
                  <td>{rows.find((p) => p.id === c.parent_id)?.name || "—"}</td>
                  <td><span className={`rm-badge ${c.is_active ? "rm-badge--approved" : ""}`}>{c.is_active ? "Active" : "Off"}</span></td>
                  <td><div className="adm-table__actions">
                    <button type="button" className="adm-btn adm-btn--sm" onClick={() => setEditing({ schema: CATEGORY_SCHEMA, initial: c })}>Edit</button>
                    <ConfirmButton label="Delete" onConfirm={() => remove("/admin/categories", c.id)} danger />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Name</th><th>Slug</th><th>Active</th><th></th></tr></thead>
            <tbody>
              {brands.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.name}</strong></td><td>{b.slug}</td>
                  <td><span className={`rm-badge ${b.is_active ? "rm-badge--approved" : ""}`}>{b.is_active ? "Active" : "Off"}</span></td>
                  <td><div className="adm-table__actions">
                    <button type="button" className="adm-btn adm-btn--sm" onClick={() => setEditing({ schema: BRAND_SCHEMA, initial: b })}>Edit</button>
                    <ConfirmButton label="Delete" onConfirm={() => remove("/admin/brands", b.id)} danger />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminModal open={editing !== null} onClose={() => setEditing(null)} title={`${editing?.initial ? "Edit" : "New"} ${editing?.schema.title.toLowerCase()}`}>
        {editing && (
          <EntityForm schema={editing.schema} initial={editing.initial} refs={refs}
            onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)}
            submitLabel={editing.initial ? "Save changes" : "Create"} />
        )}
      </AdminModal>
    </AdminLayout>
  );
}

/* =========================================================================
   Inventory — stock levels, adjustments, movement history
   ========================================================================= */
export function AdminInventory() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState("");
  const [movements, setMovements] = useState(null);
  const [adjusting, setAdjusting] = useState(null);
  const [form, setForm] = useState({ delta: "", reason: "restock", reference: "" });

  const load = useCallback(() => {
    api.get(`/admin/inventory${filter ? `?filter=${filter}` : ""}`).then((d) => setRows(d.inventory)).catch((e) => toast.error(e.message));
    api.get("/admin/inventory/movements").then((d) => setMovements(d.movements)).catch(() => {});
  }, [filter, toast]);
  useEffect(() => { load(); }, [load]);

  const adjust = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/admin/inventory/adjust", { ...adjusting, ...form, delta: Number(form.delta) });
      toast.success(`Stock is now ${res.quantity}.`);
      setAdjusting(null); setForm({ delta: "", reason: "restock", reference: "" });
      load();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <AdminLayout title="Inventory" permission="inventory:manage">
      <div className="adm-filters">
        {["", "low", "out"].map((f) => (
          <button key={f || "all"} type="button" className={`adm-btn adm-btn--sm ${filter === f ? "is-on" : ""}`} onClick={() => setFilter(f)}>
            {f === "" ? "All stock" : f === "low" ? "Low stock" : "Out of stock"}
          </button>
        ))}
      </div>
      {rows === null ? <p className="adm-note">Loading…</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Product</th><th>Variant</th><th>Stock</th><th>Low threshold</th><th></th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.product_id}-${r.variant_id ?? "base"}`}>
                  <td><strong>{r.name}</strong><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{r.sku}</span></td>
                  <td>{r.variant || "Base"}</td>
                  <td><span className={`rm-badge ${r.stock === 0 ? "rm-badge--cancelled" : r.stock <= r.low_stock_threshold ? "rm-badge--pending" : ""}`}>{r.stock}</span></td>
                  <td>{r.low_stock_threshold}</td>
                  <td><div className="adm-table__actions">
                    <button type="button" className="adm-btn adm-btn--sm" onClick={() => setAdjusting({ product_id: r.product_id, variant_id: r.variant_id })}>Adjust</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="adm-card">
        <div className="adm-card__head"><h2>Stock movement history</h2></div>
        <div className="adm-feed">
          {(movements || []).slice(0, 25).map((m) => (
            <div className="adm-feed__row" key={m.id}>
              <p><strong>{m.product_name}</strong>{m.variant ? ` · ${m.variant}` : ""} — {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta} ({m.reason}){m.reference ? ` · ${m.reference}` : ""}</p>
              <time>{m.actor_email || "system"}</time>
            </div>
          ))}
        </div>
      </div>

      <AdminModal open={adjusting !== null} onClose={() => setAdjusting(null)} title="Stock adjustment">
        <form className="adm-form" onSubmit={adjust}>
          <div className="adm-form-row">
            <div className="adm-field">
              <label htmlFor="adj-delta">Quantity change (+ in / − out) *</label>
              <input id="adj-delta" type="number" required value={form.delta} onChange={(e) => setForm((f) => ({ ...f, delta: e.target.value }))} placeholder="e.g. 10 or -2" />
            </div>
            <div className="adm-field">
              <label htmlFor="adj-reason">Reason</label>
              <select id="adj-reason" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}>
                <option value="restock">Restock</option><option value="adjustment">Adjustment</option><option value="return">Return to stock</option>
              </select>
            </div>
          </div>
          <div className="adm-field"><label htmlFor="adj-ref">Reference / note</label><input id="adj-ref" value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} placeholder="PO number or note" /></div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="submit" className="adm-btn adm-btn--primary">Apply adjustment</button>
            <button type="button" className="adm-btn" onClick={() => setAdjusting(null)}>Cancel</button>
          </div>
        </form>
      </AdminModal>
    </AdminLayout>
  );
}
