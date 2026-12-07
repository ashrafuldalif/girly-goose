/* Staff & roles, site settings, activity logs + email outbox, client messages + subscribers. */

import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton, EntityForm, fmtDT } from "../components.jsx";
import { STAFF_SCHEMA, SETTINGS_GROUPS } from "../schemas.js";
import { formatDate } from "../../utils/format.js";
import { useToast } from "../../context/AppProvider.jsx";

/* =========================================================================
   STAFF & ROLES
   ========================================================================= */
export function AdminStaff() {
  const toast = useToast();
  const [staff, setStaff] = useState(null);
  const [roles, setRoles] = useState([]);
  const [allPerms, setAllPerms] = useState([]);
  const [editing, setEditing] = useState(undefined);
  const [permRole, setPermRole] = useState(null); // {id, label, keys}
  const [tempPass, setTempPass] = useState(null);

  const load = useCallback(() => {
    api.get("/admin/staff").then((d) => setStaff(d.staff)).catch((e) => toast.error(e.message));
    api.get("/admin/roles").then((d) => { setRoles(d.roles); setAllPerms(d.all_permissions); }).catch(() => {});
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  return (
    <AdminLayout title="Staff & roles" permission="staff:manage">
      <p className="adm-note"><strong>Role-based access.</strong> Super Admin has every permission; the super admin account itself is protected from edit or demotion. New staff receive a temporary password — share it securely.</p>
      <button type="button" className="adm-btn adm-btn--primary" style={{ alignSelf: "flex-start" }} onClick={() => setEditing(null)}>+ New staff account</button>

      {tempPass && (
        <div className="rm-alert rm-alert--warn">
          <div><strong>Temporary password created: <code>{tempPass}</code></strong> — copy it now and share it securely. It is not shown again.</div>
          <button type="button" className="adm-btn adm-btn--sm" onClick={() => setTempPass(null)}>Dismiss</button>
        </div>
      )}

      {staff === null ? <p className="adm-note">Loading…</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Account</th><th>Role</th><th>Status</th><th>Last login</th><th></th></tr></thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.full_name}</strong><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{s.email}</span></td>
                  <td>{s.role_label || "—"}</td>
                  <td><span className={`rm-badge ${s.status === "active" ? "rm-badge--approved" : "rm-badge--blocked"}`}>{s.status}</span></td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{s.last_login_at ? fmtDT(s.last_login_at) : "never"}</td>
                  <td><div className="adm-table__actions">
                    {s.role_name !== "super_admin" && <button type="button" className="adm-btn adm-btn--sm" onClick={() => setEditing(s)}>Edit</button>}
                    {s.role_name !== "super_admin" && (
                      <ConfirmButton label={s.status === "active" ? "Block" : "Unblock"} confirmLabel="Confirm?"
                        className="adm-btn adm-btn--sm" danger={s.status === "active"}
                        onConfirm={async () => {
                          try { await api.put(`/admin/staff/${s.id}`, { status: s.status === "active" ? "blocked" : "active" }); load(); }
                          catch (e) { toast.error(e.message); }
                        }} />
                    )}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="adm-grid-2">
        {roles.map((r) => (
          <div className="adm-card" key={r.id}>
            <div className="adm-card__head">
              <h2>{r.label}</h2>
              <span className="adm-note">{r.name}{r.name === "super_admin" ? " · full authority" : ""}</span>
            </div>
            <div className="adm-filters">
              {allPerms.map((p) => {
                const on = r.permissions?.some((x) => x.key === p.key);
                return <span key={p.key} className={`rm-badge ${on ? "rm-badge--approved" : ""}`}>{p.key}</span>;
              })}
            </div>
            {r.name !== "super_admin" && (
              <div>
                <button type="button" className="adm-btn adm-btn--sm" data-tip="Grant or revoke this role's permissions — takes effect immediately"
                  onClick={() => setPermRole({ id: r.id, label: r.label, keys: (r.permissions || []).map((x) => x.key) })}>
                  Edit permissions
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <AdminModal open={permRole !== null} onClose={() => setPermRole(null)} title={`Permissions — ${permRole?.label || ""}`} wide>
        {permRole && (
          <>
            <p className="adm-note" style={{ marginBottom: 16 }}>
              <strong>Only the Super Admin grants or revokes permissions.</strong> Changes are recorded in the audit log and take effect immediately — member sessions are re-validated, so revoked staff are locked out without waiting.
            </p>
            <div className="adm-perm-grid">
              {allPerms.map((p) => (
                <label key={p.key} className="adm-check">
                  <input type="checkbox"
                    checked={permRole.keys.includes(p.key)}
                    onChange={(e) => setPermRole((pr) => ({
                      ...pr,
                      keys: e.target.checked ? [...pr.keys, p.key] : pr.keys.filter((k) => k !== p.key),
                    }))} />
                  <span><strong>{p.label}</strong><br /><span className="adm-note">{p.key}</span></span>
                </label>
              ))}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
              <button type="button" className="adm-btn adm-btn--primary" onClick={async () => {
                try {
                  const d = await api.put(`/admin/roles/${permRole.id}/permissions`, { permissions: permRole.keys });
                  toast.success(d.note || "Permissions updated — changes are live.");
                  setPermRole(null); load();
                } catch (e) { toast.error(e.message); }
              }}>Save permissions</button>
              <button type="button" className="adm-btn" onClick={() => setPermRole(null)}>Cancel</button>
            </div>
          </>
        )}
      </AdminModal>

      <AdminModal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? `Edit ${editing.full_name}` : "New staff account"}>
        {editing !== undefined && (
          <>
            <EntityForm schema={STAFF_SCHEMA} initial={editing} refs={{ roles }}
              onDone={(d) => { setEditing(undefined); load(); }}
              onCancel={() => setEditing(undefined)}
              submitLabel={editing ? "Save changes" : "Create account"} />
            {!editing && <p className="adm-note" style={{ marginTop: 8 }}>A temporary password is generated on creation.</p>}
          </>
        )}
      </AdminModal>
    </AdminLayout>
  );
}

/* =========================================================================
   SITE SETTINGS
   ========================================================================= */
export function AdminSettings() {
  const toast = useToast();
  const [values, setValues] = useState(null);

  const load = useCallback(() => api.get("/admin/settings").then((d) => setValues(d.settings)).catch((e) => toast.error(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put("/admin/settings", { settings: values });
      toast.success("Settings saved.");
    } catch (err) { toast.error(err.message); }
  };

  if (!values) return <AdminLayout title="Site settings" permission="settings:manage"><p className="adm-note">Loading…</p></AdminLayout>;

  return (
    <AdminLayout title="Site settings" permission="settings:manage">
      <p className="adm-note"><strong>Everything here drives the storefront</strong> — brand, contact block, socials, SEO defaults, payment numbers, couriers. Courier API integrations (Pathao, Steadfast, RedX, Sundarban) require credentials from each courier; tracking is manual until then.</p>
      <form className="adm-section-gap" onSubmit={save}>
        {SETTINGS_GROUPS.map((g) => (
          <div className="adm-card" key={g.title}>
            <div className="adm-card__head"><h2>{g.title}</h2></div>
            <div className="adm-form-row" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
              {g.keys.map(([key, label]) => (
                <div className="adm-field" key={key}>
                  <label htmlFor={`set-${key}`}>{label}</label>
                  <input id={`set-${key}`} value={values[key] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
                  <p className="adm-field__hint">{key}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
        <button type="submit" className="adm-btn adm-btn--primary" style={{ alignSelf: "flex-start" }}>Save settings</button>
      </form>
    </AdminLayout>
  );
}

/* =========================================================================
   LOGS & EMAIL OUTBOX
   ========================================================================= */
export function AdminLogs() {
  const toast = useToast();
  const [tab, setTab] = useState("activity");
  const [logs, setLogs] = useState(null);
  const [emails, setEmails] = useState(null);

  const load = useCallback(() => {
    api.get("/admin/logs").then((d) => setLogs(d.logs)).catch((e) => toast.error(e.message));
    api.get("/admin/emails").then((d) => setEmails(d)).catch(() => {});
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  return (
    <AdminLayout title="Logs & outbox" permission="settings:manage">
      <div className="adm-filters">
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "activity" ? "is-on" : ""}`} onClick={() => setTab("activity")}>Activity log</button>
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "emails" ? "is-on" : ""}`} onClick={() => setTab("emails")}>Email outbox</button>
      </div>
      {tab === "activity" ? (
        <div className="adm-feed">
          {(logs || []).map((l) => (
            <div className="adm-feed__row" key={l.id}>
              <p><strong>{l.action}</strong>{l.entity_type ? ` · ${l.entity_type} ${l.entity_id || ""}` : ""}{l.actor_email ? ` · ${l.actor_email}` : ""}</p>
              <time>{fmtDT(l.created_at)}</time>
            </div>
          ))}
        </div>
      ) : (
        <>
          <p className="adm-note">{emails?.resend_configured
            ? "RESEND_API_KEY configured — mails are delivered AND recorded here."
            : "No email provider configured — verification/reset/order mails are recorded here so flows can be tested end-to-end. Set RESEND_API_KEY to deliver for real."}</p>
          <div className="adm-feed">
            {(emails?.emails || []).map((m) => (
              <div className="adm-feed__row" key={m.id} style={{ alignItems: "flex-start" }}>
                <p><strong>{m.subject}</strong><br />to {m.to_email}<br /><span style={{ color: "var(--text-muted)", whiteSpace: "pre-line" }}>{m.body}</span></p>
                <time>{fmtDT(m.created_at)}</time>
              </div>
            ))}
            {(emails?.emails || []).length === 0 && <div className="adm-feed__row"><p>No emails yet.</p></div>}
          </div>
        </>
      )}
    </AdminLayout>
  );
}

/* =========================================================================
   INBOX — contact messages + newsletter subscribers
   ========================================================================= */
export function AdminInbox() {
  const toast = useToast();
  const [tab, setTab] = useState("messages");
  const [messages, setMessages] = useState(null);
  const [subscribers, setSubscribers] = useState(null);

  const load = useCallback(() => {
    api.get("/admin/messages").then((d) => setMessages(d.messages)).catch((e) => toast.error(e.message));
    api.get("/admin/subscribers").then((d) => setSubscribers(d.subscribers)).catch(() => {});
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, status) => {
    try { await api.put(`/admin/messages/${id}`, { status }); load(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <AdminLayout title="Messages" permission="customers:manage">
      <div className="adm-filters">
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "messages" ? "is-on" : ""}`} onClick={() => setTab("messages")}>Contact messages</button>
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "subscribers" ? "is-on" : ""}`} onClick={() => setTab("subscribers")}>Newsletter</button>
      </div>
      {tab === "messages" ? (
        <div className="adm-section-gap">
          {(messages || []).map((m) => (
            <div className="adm-card" key={m.id}>
              <div className="adm-card__head">
                <div><strong>{m.name}</strong> · {m.email}{m.phone ? ` · ${m.phone}` : ""}<br /><span className="adm-note">{fmtDT(m.created_at)}</span></div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className={`rm-badge ${m.status === "new" ? "rm-badge--pending" : "rm-badge--approved"}`}>{m.status}</span>
                  {m.status === "new" && <button type="button" className="adm-btn adm-btn--sm" onClick={() => setStatus(m.id, "answered")}>Mark answered</button>}
                  {m.status !== "archived" && <ConfirmButton label="Archive" className="adm-btn adm-btn--sm" onConfirm={() => setStatus(m.id, "archived")} />}
                </div>
              </div>
              <p className="adm-note" style={{ whiteSpace: "pre-line" }}>{m.subject ? <strong>{m.subject}</strong> : null}{m.message}</p>
            </div>
          ))}
          {(messages || []).length === 0 && <div className="adm-empty">No messages yet.</div>}
        </div>
      ) : (
        <div className="adm-feed">
          {(subscribers || []).map((s) => (
            <div className="adm-feed__row" key={s.id}>
              <p><strong>{s.email}</strong> · {s.source || "site"}</p>
              <time>{formatDate(s.created_at)}</time>
            </div>
          ))}
          {(subscribers || []).length === 0 && <div className="adm-feed__row"><p>No subscribers yet.</p></div>}
        </div>
      )}
    </AdminLayout>
  );
}
