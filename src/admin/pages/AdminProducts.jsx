/* Product management — list, bulk actions, and the full product editor
   (images, variants, specs, pricing, flash-sale window, SEO). */

import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton, MediaInput, fmtDT } from "../components.jsx";
import { money, statusLabel } from "../../utils/format.js";
import { useToast } from "../../context/AppProvider.jsx";

const EMPTY = {
  name: "", slug: "", sku: "", category_id: null, brand_id: null, collection: "",
  short_description: "", description: "", material: "", specs: [], price: 0,
  sale_price: "", sale_starts_at: "", sale_ends_at: "", size_guide: "", shipping_note: "", care_note: "",
  status: "draft", is_featured: false, is_new: false, seo_title: "", seo_description: "",
  images: [], variants: [], base_stock: 0,
};

function ListEditor({ label, items, setItems, fields, blank }) {
  return (
    <div className="adm-field">
      <label>{label}</label>
      <div className="adm-section-gap" style={{ gap: 8 }}>
        {items.map((row, i) => (
          <div key={i} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {fields.map((f) => (
              <input key={f.key} className="adm-input" style={{ width: f.width || 120, flex: f.flex ? "1 1 120px" : undefined }}
                placeholder={f.placeholder || ""} value={row[f.key] ?? ""}
                onChange={(e) => {
                  const next = [...items];
                  next[i] = { ...next[i], [f.key]: e.target.value };
                  setItems(next);
                }} />
            ))}
            <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => setItems(items.filter((_, k) => k !== i))}>Remove</button>
          </div>
        ))}
        <button type="button" className="adm-btn adm-btn--sm" onClick={() => setItems([...items, { ...blank }])}>+ Add</button>
      </div>
    </div>
  );
}

function ProductForm({ initial, categories, brands, onDone, onCancel }) {
  const toast = useToast();
  const [p, setP] = useState(() => initial ? hydrate(initial) : EMPTY);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setP((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    const payload = {
      ...p,
      price: Math.round(Number(p.price || 0) * 100),
      sale_price: p.sale_price === "" || p.sale_price == null ? null : Math.round(Number(p.sale_price) * 100),
      variants: p.variants.map((v) => ({ ...v, price_delta: Math.round(Number(v.price_delta || 0) * 100), stock: Number(v.stock || 0) })),
      base_stock: Number(p.base_stock || 0),
      specs: p.specs.filter((s) => s.label && s.value),
      images: p.images.filter((i) => i.url),
      category_id: p.category_id || null, brand_id: p.brand_id || null,
    };
    try {
      if (initial?.id) await api.put(`/admin/products/${initial.id}`, payload);
      else await api.post("/admin/products", payload);
      toast.success("Product saved.");
      onDone();
    } catch (error) { setErr(error.message); }
    finally { setBusy(false); }
  };

  return (
    <form className="adm-form" onSubmit={submit} style={{ maxWidth: "none" }}>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="pf-name">Name *</label><input id="pf-name" required value={p.name} onChange={set("name")} /></div>
        <div className="adm-field"><label htmlFor="pf-sku">SKU *</label><input id="pf-sku" required value={p.sku} onChange={set("sku")} /></div>
      </div>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="pf-slug">Slug</label><input id="pf-slug" value={p.slug} onChange={set("slug")} placeholder="auto from name" /></div>
        <div className="adm-field"><label htmlFor="pf-col">Collection</label><input id="pf-col" value={p.collection || ""} onChange={set("collection")} placeholder="The signature collection" /></div>
      </div>
      <div className="adm-form-row">
        <div className="adm-field">
          <label htmlFor="pf-cat">Category</label>
          <select id="pf-cat" value={p.category_id || ""} onChange={(e) => setP((f) => ({ ...f, category_id: e.target.value ? Number(e.target.value) : null }))}>
            <option value="">—</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="adm-field">
          <label htmlFor="pf-brand">Brand</label>
          <select id="pf-brand" value={p.brand_id || ""} onChange={(e) => setP((f) => ({ ...f, brand_id: e.target.value ? Number(e.target.value) : null }))}>
            <option value="">—</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
      </div>
      <div className="adm-field"><label htmlFor="pf-short">Short description (card line)</label><input id="pf-short" value={p.short_description || ""} onChange={set("short_description")} /></div>
      <div className="adm-field"><label htmlFor="pf-desc">Full description</label><textarea id="pf-desc" value={p.description || ""} onChange={set("description")} /></div>
      <div className="adm-field"><label htmlFor="pf-mat">Material line</label><input id="pf-mat" value={p.material || ""} onChange={set("material")} placeholder="Platinum 950 · Emerald-cut diamond" /></div>

      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="pf-price">Price (৳) *</label><input id="pf-price" type="number" min="0" required value={p.price ?? ""} onChange={set("price")} /></div>
        <div className="adm-field"><label htmlFor="pf-sale">Sale price (৳)</label><input id="pf-sale" type="number" min="0" value={p.sale_price ?? ""} onChange={set("sale_price")} placeholder="empty = no sale" /></div>
      </div>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="pf-sstart">Sale starts</label><input id="pf-sstart" type="datetime-local" value={(p.sale_starts_at || "").slice(0, 16)} onChange={set("sale_starts_at")} /></div>
        <div className="adm-field"><label htmlFor="pf-send">Sale ends</label><input id="pf-send" type="datetime-local" value={(p.sale_ends_at || "").slice(0, 16)} onChange={set("sale_ends_at")} /></div>
      </div>

      <ListEditor label="Images (first is primary, second is the hover image)" items={p.images} setItems={(images) => setP((f) => ({ ...f, images }))}
        blank={{ url: "", alt: "" }} fields={[
          { key: "url", placeholder: "Image URL", flex: true },
          { key: "alt", placeholder: "Alt text", flex: true },
        ]} />
      <ListEditor label="Specifications" items={p.specs} setItems={(specs) => setP((f) => ({ ...f, specs }))}
        blank={{ label: "", value: "" }} fields={[
          { key: "label", placeholder: "Label (e.g. Metal)", flex: true },
          { key: "value", placeholder: "Value (e.g. Platinum 950)", flex: true },
        ]} />
      <ListEditor label="Variants (size / color). Empty = single base stock" items={p.variants} setItems={(variants) => setP((f) => ({ ...f, variants }))}
        blank={{ name: "Size", value: "", price_delta: 0, stock: 0 }} fields={[
          { key: "name", placeholder: "Name", width: 110 },
          { key: "value", placeholder: "Value", width: 90 },
          { key: "price_delta", placeholder: "+৳", width: 80 },
          { key: "stock", placeholder: "Stock", width: 80 },
        ]} />
      {p.variants.length === 0 && (
        <div className="adm-field"><label htmlFor="pf-stock">Base stock</label><input id="pf-stock" type="number" min="0" value={p.base_stock} onChange={set("base_stock")} /></div>
      )}

      <div className="adm-form-row">
        <div className="adm-field">
          <label htmlFor="pf-status">Status</label>
          <select id="pf-status" value={p.status} onChange={set("status")}>
            <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
          </select>
        </div>
        <div className="adm-field">
          <label>Flags</label>
          <div className="adm-check-row">
            <label className="adm-check"><input type="checkbox" checked={!!p.is_featured} onChange={(e) => setP((f) => ({ ...f, is_featured: e.target.checked }))} /> Featured</label>
            <label className="adm-check"><input type="checkbox" checked={!!p.is_new} onChange={(e) => setP((f) => ({ ...f, is_new: e.target.checked }))} /> New arrival</label>
          </div>
        </div>
      </div>

      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="pf-seot">SEO title</label><input id="pf-seot" value={p.seo_title || ""} onChange={set("seo_title")} /></div>
        <div className="adm-field"><label htmlFor="pf-seod">SEO description</label><input id="pf-seod" value={p.seo_description || ""} onChange={set("seo_description")} /></div>
      </div>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="pf-sizeguide">Size guide note</label><input id="pf-sizeguide" value={p.size_guide || ""} onChange={set("size_guide")} /></div>
        <div className="adm-field"><label htmlFor="pf-ship">Shipping note</label><input id="pf-ship" value={p.shipping_note || ""} onChange={set("shipping_note")} /></div>
      </div>
      <div className="adm-field"><label htmlFor="pf-care">Care note</label><input id="pf-care" value={p.care_note || ""} onChange={set("care_note")} /></div>

      {err && <p className="adm-field__error" role="alert">{err}</p>}
      <div style={{ display: "flex", gap: 12 }}>
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
        {onCancel && <button type="button" className="adm-btn" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

function hydrate(row) {
  const { product, images, variants, inventory } = row;
  const base = inventory?.base;
  return {
    ...EMPTY,
    ...product,
    price: product.price / 100,
    sale_price: product.sale_price != null ? product.sale_price / 100 : "",
    images: images.map((i) => ({ url: i.url, alt: i.alt || "" })),
    variants: variants.map((v) => ({
      name: v.name, value: v.value,
      price_delta: v.price_delta ? v.price_delta / 100 : 0,
      stock: inventory?.[v.id]?.quantity ?? 0,
    })),
    base_stock: base?.quantity ?? 0,
  };
}

export default function AdminProducts() {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | product detail object
  const [refs, setRefs] = useState({ categories: [], brands: [] });

  const loadRefs = useCallback(() => {
    api.get("/admin/categories").then((d) => setRefs((r) => ({ ...r, categories: d.categories }))).catch(() => {});
    api.get("/admin/brands").then((d) => setRefs((r) => ({ ...r, brands: d.brands }))).catch(() => {});
  }, []);
  useEffect(() => { loadRefs(); }, [loadRefs]);

  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(() => {
    api.get(`/admin/products?query=${encodeURIComponent(query)}&page=${page}${status ? `&status=${status}` : ""}`)
      .then((d) => { setRows(d.products); setPages(d.pages); setTotal(d.total); })
      .catch((e) => toast.error(e.message));
  }, [query, page, status, toast]);
  useEffect(() => { load(); }, [load]);

  const open = async (id) => {
    try {
      const d = await api.get(`/admin/products/${id}`);
      setEditing(d);
    } catch (e) { toast.error(e.message); }
  };
  const bulk = async (ids, s) => {
    try { await api.post("/admin/products/bulk", { ids, status: s }); toast.success("Products updated."); load(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <AdminLayout title="Products" permission="products:manage">
      <div className="adm-toolbar">
        <div className="adm-toolbar__search">
          <input placeholder="Search name or SKU…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} aria-label="Search products" />
        </div>
        <div className="adm-filters">
          {["", "published", "draft", "archived"].map((s) => (
            <button key={s || "all"} type="button" className={`adm-btn adm-btn--sm ${status === s ? "is-on" : ""}`} onClick={() => { setStatus(s); setPage(1); }}>
              {s || "All"}
            </button>
          ))}
        </div>
        <button type="button" className="adm-btn adm-btn--primary" data-tip="Create a piece with images, variants, pricing and SEO" onClick={() => setEditing("new")}>+ New product</button>
      </div>

      {rows === null ? <p className="adm-note">Loading…</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Updated</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.name}</strong><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{r.sku}</span></td>
                  <td>{r.category || "—"}<br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{r.brand || ""}</span></td>
                  <td>
                    {money(r.effective ?? r.price)}
                    {r.sale_price != null && <><br /><span style={{ textDecoration: "line-through", fontSize: 11, color: "var(--text-muted)" }}>{money(r.price)}</span></>}
                  </td>
                  <td><span className={`rm-badge ${r.stock === 0 ? "rm-badge--cancelled" : r.stock <= 3 ? "rm-badge--pending" : ""}`}>{r.stock}</span></td>
                  <td><span className={`rm-badge ${r.status === "published" ? "rm-badge--approved" : ""}`}>{statusLabel(r.status === "published" ? "approved" : "pending")}</span><br /><span style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.status}</span></td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{fmtDT(r.updated_at)}</td>
                  <td>
                    <div className="adm-table__actions">
                      <button type="button" className="adm-btn adm-btn--sm" data-tip="Open the full product editor" onClick={() => open(r.id)}>Edit</button>
                      <ConfirmButton label="Delete" confirmLabel="Remove permanently?" data-tip="Deletes the piece — archived automatically if it appears in past orders" danger onConfirm={async () => {
                        try { const res = await api.del(`/admin/products/${r.id}`); toast.success(res.note || "Deleted."); load(); }
                        catch (e) { toast.error(e.message); }
                      }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="adm-pager">
        <button type="button" className="adm-btn adm-btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
        <span>Page {page} of {pages} · {total} products</span>
        <button type="button" className="adm-btn adm-btn--sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next →</button>
      </div>

      <AdminModal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "New product" : editing?.product?.name || "Edit product"} wide>
        {editing === "new"
          ? <ProductForm categories={refs.categories} brands={refs.brands} onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />
          : editing && <ProductForm initial={editing} categories={refs.categories} brands={refs.brands} onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />}
      </AdminModal>
    </AdminLayout>
  );
}
