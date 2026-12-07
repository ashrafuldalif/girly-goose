/* CMS content — homepage sections (reorder, draft/publish), banners, navigation, pages, testimonials. */

import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton, EntityForm, fmtDT } from "../components.jsx";
import { BANNER_SCHEMA, TESTIMONIAL_SCHEMA, NAV_SCHEMA, SECTION_SCHEMA, SECTION_KEYS } from "../schemas.js";
import { useToast } from "../../context/AppProvider.jsx";

export function AdminContent() {
  const toast = useToast();
  const [sections, setSections] = useState(null);
  const [editing, setEditing] = useState(null); // {schema, initial}

  const load = useCallback(() => {
    api.get("/admin/sections").then((d) => setSections(d.sections)).catch((e) => toast.error(e.message));
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const move = async (s, dir) => {
    const idx = sections.findIndex((x) => x.id === s.id);
    const swap = sections[idx + dir];
    if (!swap) return;
    try {
      await api.put(`/admin/sections/${s.id}`, { sort_order: swap.sort_order });
      await api.put(`/admin/sections/${swap.id}`, { sort_order: s.sort_order });
      load();
    } catch (e) { toast.error(e.message); }
  };
  const toggle = async (s) => {
    try {
      await api.put(`/admin/sections/${s.id}`, { status: s.status === "published" ? "draft" : "published" });
      load();
    } catch (e) { toast.error(e.message); }
  };

  return (
    <AdminLayout title="Homepage & banners" permission="content:manage">
      <p className="adm-note"><strong>The CMS controls content, not design.</strong> Reorder, hide or edit homepage sections; the design system renders whatever is published.</p>
      <div className="adm-toolbar">
        <span className="adm-note">{sections?.length || 0} sections</span>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setEditing({ schema: SECTION_SCHEMA, initial: null })}>+ New section</button>
      </div>
      {sections === null ? <p className="adm-note">Loading…</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Order</th><th>Section</th><th>Title</th><th>Config</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {sections.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button type="button" className="adm-btn adm-btn--sm" disabled={i === 0} onClick={() => move(s, -1)} aria-label="Move up">↑</button>
                    <button type="button" className="adm-btn adm-btn--sm" disabled={i === sections.length - 1} onClick={() => move(s, 1)} aria-label="Move down">↓</button>
                  </td>
                  <td><strong>{SECTION_KEYS.find(([k]) => k === s.key)?.[1] || s.key}</strong></td>
                  <td style={{ maxWidth: 280 }}>{s.title || "—"}<br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{s.eyebrow || ""}</span></td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis" }}>{s.config ? JSON.stringify(s.config).slice(0, 80) : "—"}</td>
                  <td>
                    <button type="button" className={`rm-badge ${s.status === "published" ? "rm-badge--approved" : ""}`}
                      onClick={() => toggle(s)} title="Toggle draft / published">
                      {s.status}
                    </button>
                  </td>
                  <td><div className="adm-table__actions">
                    <button type="button" className="adm-btn adm-btn--sm" onClick={() => setEditing({ schema: SECTION_SCHEMA, initial: s })}>Edit</button>
                    <ConfirmButton label="Delete" onConfirm={async () => {
                      try { await api.del(`/admin/sections/${s.id}`); toast.success("Section removed."); load(); } catch (e) { toast.error(e.message); }
                    }} danger />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminModal open={editing !== null} onClose={() => setEditing(null)} title={editing?.initial ? "Edit section" : "New section"} wide>
        {editing && <EntityForm schema={editing.schema} initial={editing.initial} onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />}
      </AdminModal>
    </AdminLayout>
  );
}

/* =========================================================================
   PAGES & NAVIGATION (CMS-driven policy/info pages + menus)
   ========================================================================= */
const PAGE_BLOCKS_HELP = `Blocks are JSON: [{"type":"p","text":"…"}, {"type":"h2","text":"…"}, {"type":"list","items":["…"]}, {"type":"qa","q":"…","a":"…"}, {"type":"image","src":"/media/…","alt":"…"}, {"type":"form"}]`;

export function AdminPages() {
  const toast = useToast();
  const [tab, setTab] = useState("pages");
  const [pages, setPages] = useState(null);
  const [nav, setNav] = useState(null);
  const [editingPage, setEditingPage] = useState(null); // {slug, title, content(JSON string), seo, status}
  const [navEditing, setNavEditing] = useState(null);

  const load = useCallback(() => {
    api.get("/admin/pages").then((d) => setPages(d.pages)).catch((e) => toast.error(e.message));
    api.get("/admin/nav").then((d) => setNav(d.items)).catch(() => {});
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const openPage = async (slug) => {
    try {
      const d = await api.get(`/admin/pages/${slug}`);
      setEditingPage({ ...d.page, content_str: JSON.stringify(d.page.content, null, 2) });
    } catch (e) { toast.error(e.message); }
  };
  const savePage = async (e) => {
    e.preventDefault();
    try {
      const content = JSON.parse(editingPage.content_str);
      await api.put(`/admin/pages/${editingPage.slug}`, {
        title: editingPage.title, content,
        seo_title: editingPage.seo_title, seo_description: editingPage.seo_description, status: editingPage.status,
      });
      toast.success("Page saved.");
      setEditingPage(null); load();
    } catch (err) { toast.error(err.message.includes("JSON") ? "Blocks must be valid JSON." : err.message); }
  };

  return (
    <AdminLayout title="Pages & navigation" permission="content:manage">
      <div className="adm-filters">
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "pages" ? "is-on" : ""}`} onClick={() => setTab("pages")}>Pages</button>
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "nav" ? "is-on" : ""}`} onClick={() => setTab("nav")}>Navigation</button>
      </div>

      {tab === "pages" ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Page</th><th>Slug</th><th>Status</th><th>Updated</th><th></th></tr></thead>
            <tbody>
              {(pages || []).map((p) => (
                <tr key={p.slug}>
                  <td><strong>{p.title}</strong></td><td>{p.slug}</td>
                  <td><span className={`rm-badge ${p.status === "published" ? "rm-badge--approved" : ""}`}>{p.status}</span></td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{fmtDT(p.updated_at)}</td>
                  <td><button type="button" className="adm-btn adm-btn--sm" onClick={() => openPage(p.slug)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <button type="button" className="adm-btn adm-btn--primary" style={{ alignSelf: "flex-start" }} onClick={() => setNavEditing(null)}>+ New menu item</button>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Menu</th><th>Label</th><th>Link</th><th>Order</th><th>Active</th><th></th></tr></thead>
              <tbody>
                {(nav || []).map((n) => (
                  <tr key={n.id}>
                    <td>{n.menu}</td><td><strong>{n.label}</strong></td><td>{n.href}</td><td>{n.sort_order}</td>
                    <td><span className={`rm-badge ${n.is_active ? "rm-badge--approved" : ""}`}>{n.is_active ? "Active" : "Off"}</span></td>
                    <td><div className="adm-table__actions">
                      <button type="button" className="adm-btn adm-btn--sm" onClick={() => setNavEditing(n)}>Edit</button>
                      <ConfirmButton label="Delete" onConfirm={async () => {
                        try { await api.del(`/admin/nav/${n.id}`); load(); } catch (e) { toast.error(e.message); }
                      }} danger />
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <AdminModal open={editingPage !== null} onClose={() => setEditingPage(null)} title={`Edit ${editingPage?.title || "page"}`} wide>
        {editingPage && (
          <form className="adm-form" onSubmit={savePage} style={{ maxWidth: "none" }}>
            <div className="adm-form-row">
              <div className="adm-field"><label htmlFor="pg-title">Title</label><input id="pg-title" value={editingPage.title} onChange={(e) => setEditingPage((p) => ({ ...p, title: e.target.value }))} /></div>
              <div className="adm-field">
                <label htmlFor="pg-status">Status</label>
                <select id="pg-status" value={editingPage.status} onChange={(e) => setEditingPage((p) => ({ ...p, status: e.target.value }))}>
                  <option value="published">Published</option><option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <div className="adm-field"><label htmlFor="pg-content">Content blocks (JSON)</label>
              <textarea id="pg-content" value={editingPage.content_str} onChange={(e) => setEditingPage((p) => ({ ...p, content_str: e.target.value }))}
                style={{ minHeight: 260, fontFamily: "ui-monospace, monospace", fontSize: 12 }} />
              <p className="adm-field__hint">{PAGE_BLOCKS_HELP}</p>
            </div>
            <div className="adm-form-row">
              <div className="adm-field"><label htmlFor="pg-seot">SEO title</label><input id="pg-seot" value={editingPage.seo_title || ""} onChange={(e) => setEditingPage((p) => ({ ...p, seo_title: e.target.value }))} /></div>
              <div className="adm-field"><label htmlFor="pg-seod">SEO description</label><input id="pg-seod" value={editingPage.seo_description || ""} onChange={(e) => setEditingPage((p) => ({ ...p, seo_description: e.target.value }))} /></div>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button type="submit" className="adm-btn adm-btn--primary">Save page</button>
              <button type="button" className="adm-btn" onClick={() => setEditingPage(null)}>Cancel</button>
            </div>
          </form>
        )}
      </AdminModal>

      <AdminModal open={navEditing !== null} onClose={() => setNavEditing(null)} title={navEditing ? "Edit menu item" : "New menu item"}>
        {navEditing !== null && <EntityForm schema={NAV_SCHEMA} initial={navEditing} onDone={() => { setNavEditing(null); load(); }} onCancel={() => setNavEditing(null)} />}
      </AdminModal>
    </AdminLayout>
  );
}

/* =========================================================================
   TESTIMONIALS
   ========================================================================= */
export function AdminTestimonials() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(undefined);

  const load = useCallback(() => api.get("/admin/testimonials").then((d) => setRows(d.testimonials)).catch((e) => toast.error(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  return (
    <AdminLayout title="Testimonials" permission="content:manage">
      <p className="adm-note"><strong>Publish only authentic, approved customer feedback.</strong> The storefront labels verified purchases.</p>
      <button type="button" className="adm-btn adm-btn--primary" style={{ alignSelf: "flex-start" }} onClick={() => setEditing(null)}>+ New testimonial</button>
      {rows === null ? <p className="adm-note">Loading…</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Quotation</th><th>Customer</th><th>Verified</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td style={{ maxWidth: 420 }}>{t.quotation}</td>
                  <td><strong>{t.name}</strong></td>
                  <td>{t.is_verified_purchase ? "Yes" : "No"}</td>
                  <td><span className={`rm-badge ${t.status === "published" ? "rm-badge--approved" : ""}`}>{t.status}</span></td>
                  <td><div className="adm-table__actions">
                    <button type="button" className="adm-btn adm-btn--sm" onClick={() => setEditing(t)}>Edit</button>
                    <ConfirmButton label="Delete" onConfirm={async () => {
                      try { await api.del(`/admin/testimonials/${t.id}`); load(); } catch (e) { toast.error(e.message); }
                    }} danger />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminModal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? "Edit testimonial" : "New testimonial"} wide>
        {editing !== undefined && <EntityForm schema={TESTIMONIAL_SCHEMA} initial={editing} onDone={() => { setEditing(undefined); load(); }} onCancel={() => setEditing(undefined)} />}
      </AdminModal>
    </AdminLayout>
  );
}
