/* Blog management — create, edit, publish, delete. */

import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton } from "../components.jsx";
import { MediaInput } from "../components.jsx";
import { fmtDT } from "../components.jsx";
import { useToast } from "../../context/AppProvider.jsx";

const EMPTY = { title: "", slug: "", excerpt: "", content: [{ type: "p", text: "" }], featured_image: "", author: "GIRLY GOOSE Atelier", category: "", tags: [], status: "draft", seo_title: "", seo_description: "" };

function BlogForm({ initial, onDone, onCancel }) {
  const toast = useToast();
  const [p, setP] = useState(() => initial ? hydrate(initial) : { ...EMPTY, contentStr: JSON.stringify(EMPTY.content, null, 2) });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setP((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      let content;
      try { content = JSON.parse(p.contentStr); } catch { throw new Error("Content blocks must be valid JSON."); }
      const payload = { ...p, content, tags: p.tagsStr.split(",").map((t) => t.trim()).filter(Boolean) };
      if (initial?.id) await api.put(`/admin/blog/${initial.id}`, payload);
      else await api.post("/admin/blog", payload);
      toast.success("Journal entry saved.");
      onDone();
    } catch (error) { setErr(error.message); }
    finally { setBusy(false); }
  };

  return (
    <form className="adm-form" onSubmit={submit} style={{ maxWidth: "none" }}>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="bl-title">Title *</label><input id="bl-title" required value={p.title} onChange={set("title")} /></div>
        <div className="adm-field"><label htmlFor="bl-slug">Slug</label><input id="bl-slug" value={p.slug} onChange={set("slug")} placeholder="auto from title" /></div>
      </div>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="bl-cat">Category</label><input id="bl-cat" value={p.category || ""} onChange={set("category")} placeholder="Craft" /></div>
        <div className="adm-field"><label htmlFor="bl-tags">Tags (comma-separated)</label><input id="bl-tags" value={(p.tags || []).join(", ")} onChange={(e) => setP((f) => ({ ...f, tagsStr: e.target.value }))} placeholder="gold, atelier" /></div>
      </div>
      <div className="adm-field"><label htmlFor="bl-excerpt">Excerpt</label><input id="bl-excerpt" value={p.excerpt || ""} onChange={set("excerpt")} /></div>
      <div className="adm-field">
        <label htmlFor="bl-content">Content blocks (JSON)</label>
        <textarea id="bl-content" value={p.contentStr} onChange={(e) => setP((f) => ({ ...f, contentStr: e.target.value }))}
          style={{ minHeight: 240, fontFamily: "ui-monospace, monospace", fontSize: 12 }} />
        <p className="adm-field__hint">Blocks: {"[{\"type\":\"p\",\"text\":\"…\"}, {\"type\":\"h2\",\"text\":\"…\"}, {\"type\":\"image\",\"src\":\"/media/jewelry/craft-bench.jpg\",\"alt\":\"…\"}, {\"type\":\"list\",\"items\":[\"…\"]}, {\"type\":\"quote\",\"text\":\"…\"}]"}</p>
      </div>
      <div className="adm-field">
        <label htmlFor="bl-img">Featured image URL</label>
        <MediaInput value={p.featured_image || ""} onChange={(v) => setP((f) => ({ ...f, featured_image: v }))} />
      </div>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="bl-author">Author</label><input id="bl-author" value={p.author || ""} onChange={set("author")} /></div>
        <div className="adm-field">
          <label htmlFor="bl-status">Status</label>
          <select id="bl-status" value={p.status} onChange={set("status")}>
            <option value="draft">Draft</option><option value="published">Published</option>
          </select>
        </div>
      </div>
      <div className="adm-form-row">
        <div className="adm-field"><label htmlFor="bl-seot">SEO title</label><input id="bl-seot" value={p.seo_title || ""} onChange={set("seo_title")} /></div>
        <div className="adm-field"><label htmlFor="bl-seod">SEO description</label><input id="bl-seod" value={p.seo_description || ""} onChange={set("seo_description")} /></div>
      </div>
      {err && <p className="adm-field__error" role="alert">{err}</p>}
      <div style={{ display: "flex", gap: 12 }}>
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Saving…" : "Save entry"}</button>
        {onCancel && <button type="button" className="adm-btn" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

function hydrate(row) {
  return {
    ...EMPTY, ...row,
    contentStr: JSON.stringify(row.content || [], null, 2),
    tagsStr: (row.tags || []).join(", "),
  };
}

export default function AdminBlog() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // null=closed, "new", or post object

  const load = useCallback(() => {
    api.get(`/admin/blog?status=${status}&query=${encodeURIComponent(query)}`).then((d) => setRows(d.posts)).catch((e) => toast.error(e.message));
  }, [status, query, toast]);
  useEffect(() => { load(); }, [load]);

  return (
    <AdminLayout title="Blog" permission="blog:manage">
      <div className="adm-toolbar">
        <div className="adm-toolbar__search">
          <input placeholder="Search posts…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search posts" />
        </div>
        <div className="adm-filters">
          {["", "draft", "published"].map((s) => (
            <button key={s || "all"} type="button" className={`adm-btn adm-btn--sm ${status === s ? "is-on" : ""}`} onClick={() => setStatus(s)}>
              {s || "All"}
            </button>
          ))}
        </div>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setEditing("new")}>+ New entry</button>
      </div>

      {rows === null ? <p className="adm-note">Loading…</p> : rows.length === 0 ? (
        <div className="adm-empty">No journal entries yet — write the first chapter.</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Entry</th><th>Category</th><th>Author</th><th>Status</th><th>Published</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.title}</strong><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>/{r.slug}</span></td>
                  <td>{r.category || "—"}</td>
                  <td>{r.author}</td>
                  <td><span className={`rm-badge ${r.status === "published" ? "rm-badge--approved" : ""}`}>{r.status}</span></td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.published_at ? fmtDT(r.published_at) : "—"}</td>
                  <td><div className="adm-table__actions">
                    <button type="button" className="adm-btn adm-btn--sm" onClick={async () => {
                      try {
                        const full = await api.get(`/admin/blog/${r.id}`);
                        await api.put(`/admin/blog/${r.id}`, { ...full.post, status: r.status === "published" ? "draft" : "published" });
                        toast.success(r.status === "published" ? "Entry unpublished." : "Entry published.");
                        load();
                      } catch (e) { toast.error(e.message); }
                    }}>{r.status === "published" ? "Unpublish" : "Publish"}</button>
                    <button type="button" className="adm-btn adm-btn--sm" onClick={async () => {
                      try { const d = await api.get(`/admin/blog/${r.id}`); setEditing(d.post); } catch (e) { toast.error(e.message); }
                    }}>Edit</button>
                    <ConfirmButton label="Delete" onConfirm={async () => {
                      try { await api.del(`/admin/blog/${r.id}`); toast.success("Entry deleted."); load(); }
                      catch (e) { toast.error(e.message); }
                    }} danger />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminModal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "New journal entry" : editing?.title || "Edit entry"} wide>
        {editing === "new"
          ? <BlogForm onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />
          : editing && <BlogForm initial={editing} onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />}
      </AdminModal>
    </AdminLayout>
  );
}
