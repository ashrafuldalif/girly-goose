/* Customers, reviews moderation, payments & returns, coupons, messages, subscribers. */

import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton, ListPage, EntityForm, fmtDT } from "../components.jsx";
import { COUPON_SCHEMA } from "../schemas.js";
import { money, statusLabel, METHOD_LABELS, formatDate } from "../../utils/format.js";
import { useToast } from "../../context/AppProvider.jsx";

/* =========================================================================
   CUSTOMERS
   ========================================================================= */
export function AdminCustomers() {
  const [openId, setOpenId] = useState(null);
  return (
    <AdminLayout title="Customers" permission="customers:manage">
      <ListPage
        title="Customers" endpoint="/admin/customers" searchPlaceholder="Search name, email, phone…"
        columns={["Customer", "Orders", "Lifetime value", "Status", "Joined", ""]}
        renderRow={(c) => (
          <>
            <td><strong>{c.full_name}</strong><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{c.email}</span></td>
            <td>{c.order_count}</td>
            <td>{money(c.lifetime_value)}</td>
            <td><span className={`rm-badge ${c.status === "active" ? "rm-badge--approved" : "rm-badge--blocked"}`}>{c.status === "active" ? "Active" : "Blocked"}</span></td>
            <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatDate(c.created_at)}</td>
            <td><div className="adm-table__actions"><button type="button" className="adm-btn adm-btn--sm" onClick={() => setOpenId(c.id)}>Open</button></div></td>
          </>
        )}
      />
      {openId && <CustomerDetail id={openId} onClose={() => setOpenId(null)} />}
    </AdminLayout>
  );
}

function CustomerDetail({ id, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const load = useCallback(() => api.get(`/admin/customers/${id}`).then(setData).catch((e) => toast.error(e.message)), [id, toast]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <AdminModal open onClose={onClose} title="Customer"><p className="adm-note">Loading…</p></AdminModal>;
  const c = data.customer;
  const toggleBlock = async () => {
    try {
      await api.put(`/admin/customers/${id}`, { status: c.status === "active" ? "blocked" : "active" });
      toast.success(c.status === "active" ? "Account blocked." : "Account unblocked.");
      load();
    } catch (e) { toast.error(e.message); }
  };
  return (
    <AdminModal open onClose={onClose} title={c.full_name} wide>
      <div className="adm-section-gap">
        <dl className="adm-kv">
          <dt>Email</dt><dd>{c.email}</dd>
          <dt>Phone</dt><dd>{c.phone || "—"}</dd>
          <dt>Joined</dt><dd>{formatDate(c.created_at)}</dd>
          <dt>Last login</dt><dd>{c.last_login_at ? fmtDT(c.last_login_at) : "—"}</dd>
          <dt>Email verified</dt><dd>{c.email_verified_at ? "Yes" : "No"}</dd>
        </dl>
        <div className="adm-filters">
          <ConfirmButton label={c.status === "active" ? "Block account" : "Unblock account"} confirmLabel="Confirm?"
            className="adm-btn adm-btn--sm" danger={c.status === "active"} onConfirm={toggleBlock} />
        </div>
        <div className="adm-card">
          <div className="adm-card__head"><h2>Orders</h2></div>
          <div className="adm-feed">
            {data.orders.map((o) => (
              <div className="adm-feed__row" key={o.order_number}>
                <p><strong>{o.order_number}</strong> · {money(o.grand_total)}</p>
                <span style={{ display: "flex", gap: 8 }}>
                  <span className={`rm-badge rm-badge--${o.status}`}>{statusLabel(o.status)}</span>
                  <time>{formatDate(o.created_at)}</time>
                </span>
              </div>
            ))}
            {data.orders.length === 0 && <p className="adm-note">No orders yet.</p>}
          </div>
        </div>
        {data.addresses.length > 0 && (
          <div className="adm-card">
            <div className="adm-card__head"><h2>Addresses</h2></div>
            <div className="adm-feed">
              {data.addresses.map((a) => (
                <div className="adm-feed__row" key={a.id}>
                  <p><strong>{a.label || "Address"}</strong> — {a.address_line}, {a.city}, {a.district}</p>
                  <time>{a.is_default ? "default" : ""}</time>
                </div>
              ))}
            </div>
          </div>
        )}
        {data.reviews.length > 0 && (
          <div className="adm-card">
            <div className="adm-card__head"><h2>Reviews</h2></div>
            <div className="adm-feed">
              {data.reviews.map((r) => (
                <div className="adm-feed__row" key={r.id}>
                  <p><strong>{r.product_name}</strong> — {r.rating}★ {r.status}</p>
                  <time>{formatDate(r.created_at)}</time>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminModal>
  );
}

/* =========================================================================
   REVIEWS
   ========================================================================= */
export function AdminReviews() {
  const toast = useToast();
  const [status, setStatus] = useState("pending");
  const [rows, setRows] = useState(null);

  const load = useCallback(() => {
    api.get(`/admin/reviews${status ? `?status=${status}` : ""}`).then((d) => setRows(d.reviews)).catch((e) => toast.error(e.message));
  }, [status, toast]);
  useEffect(() => { load(); }, [load]);

  const moderate = async (id, s) => {
    try { await api.put(`/admin/reviews/${id}`, { status: s }); toast.success(`Review ${s}.`); load(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <AdminLayout title="Reviews" permission="reviews:manage">
      <div className="adm-filters">
        {["pending", "approved", "rejected", "removed", ""].map((s) => (
          <button key={s || "all"} type="button" className={`adm-btn adm-btn--sm ${status === s ? "is-on" : ""}`} onClick={() => setStatus(s)}>
            {s || "All"}
          </button>
        ))}
      </div>
      {rows === null ? <p className="adm-note">Loading…</p> : rows.length === 0 ? <div className="adm-empty">Nothing in this queue.</div> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Review</th><th>Product</th><th>Rating</th><th>Status</th><th>Submitted</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ maxWidth: 380 }}><strong>{r.title || "—"}</strong><br />{r.body}</td>
                  <td>{r.product_name}</td>
                  <td>{r.rating}★{r.is_verified_purchase ? " · verified" : ""}</td>
                  <td><span className={`rm-badge rm-badge--${r.status === "approved" ? "approved" : r.status === "pending" ? "pending" : "cancelled"}`}>{statusLabel(r.status)}</span></td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{fmtDT(r.created_at)}</td>
                  <td><div className="adm-table__actions">
                    {r.status !== "approved" && <button type="button" className="adm-btn adm-btn--sm adm-btn--primary" onClick={() => moderate(r.id, "approved")}>Approve</button>}
                    {r.status !== "rejected" && <button type="button" className="adm-btn adm-btn--sm" onClick={() => moderate(r.id, "rejected")}>Reject</button>}
                    <ConfirmButton label="Delete" onConfirm={async () => {
                      try { await api.del(`/admin/reviews/${r.id}`); toast.success("Deleted."); load(); } catch (e) { toast.error(e.message); }
                    }} danger />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}

/* =========================================================================
   PAYMENTS & RETURNS
   ========================================================================= */
export function AdminPayments() {
  const toast = useToast();
  const [tab, setTab] = useState("payments");
  const [payments, setPayments] = useState(null);
  const [returns, setReturns] = useState(null);
  const [filter, setFilter] = useState("");

  const load = useCallback(() => {
    api.get(`/admin/payments${filter ? `?status=${filter}` : ""}`).then((d) => setPayments(d.payments)).catch((e) => toast.error(e.message));
    api.get("/admin/returns").then((d) => setReturns(d.returns)).catch(() => {});
  }, [filter, toast]);
  useEffect(() => { load(); }, [load]);

  const verify = async (p, result) => {
    try { await api.put(`/admin/payments/${p.id}/verify`, { result, note: "From payments console" }); toast.success(`Payment ${result}.`); load(); }
    catch (e) { toast.error(e.message); }
  };
  const setReturn = async (r, status) => {
    try { await api.put(`/admin/returns/${r.id}`, { status }); toast.success(`Return ${status}.`); load(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <AdminLayout title="Payments & returns" permission="payments:manage">
      <div className="adm-filters">
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "payments" ? "is-on" : ""}`} onClick={() => setTab("payments")}>Transactions</button>
        <button type="button" className={`adm-btn adm-btn--sm ${tab === "returns" ? "is-on" : ""}`} onClick={() => setTab("returns")}>Returns</button>
      </div>
      {tab === "payments" ? (
        <>
          <div className="adm-filters">
            {["", "pending_verification", "verified", "pending", "refunded", "failed"].map((s) => (
              <button key={s || "all"} type="button" className={`adm-btn adm-btn--sm ${filter === s ? "is-on" : ""}`} onClick={() => setFilter(s)}>{s || "All"}</button>
            ))}
          </div>
          {payments === null ? <p className="adm-note">Loading…</p> : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Order</th><th>Customer</th><th>Method</th><th>Amount</th><th>Transaction</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.order_number}</strong></td>
                      <td>{p.full_name}<br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{p.email}</span></td>
                      <td>{METHOD_LABELS[p.method]}</td>
                      <td>{money(p.amount)}</td>
                      <td style={{ fontSize: 12 }}>{p.transaction_id || "—"}{p.sender_number && <><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>from {p.sender_number}</span></>}</td>
                      <td><span className={`rm-badge rm-badge--${p.status}`}>{statusLabel(p.status)}</span></td>
                      <td><div className="adm-table__actions">
                        {p.status === "pending_verification" && <>
                          <button type="button" className="adm-btn adm-btn--sm adm-btn--primary" onClick={() => verify(p, "verified")}>Verify</button>
                          <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => verify(p, "failed")}>Fail</button>
                        </>}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Reason</th><th>Status</th><th>Requested</th><th></th></tr></thead>
            <tbody>
              {(returns || []).map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.order_number}</strong> · {money(r.grand_total)}</td>
                  <td>{r.full_name}</td>
                  <td style={{ maxWidth: 280 }}>{r.reason}{r.detail ? ` — ${r.detail}` : ""}</td>
                  <td><span className={`rm-badge rm-badge--${["approved", "refunded"].includes(r.status) ? "approved" : r.status === "rejected" ? "cancelled" : "pending"}`}>{statusLabel(r.status)}</span></td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{fmtDT(r.created_at)}</td>
                  <td><div className="adm-table__actions">
                    {r.status === "requested" && <>
                      <button type="button" className="adm-btn adm-btn--sm adm-btn--primary" onClick={() => setReturn(r, "approved")}>Approve</button>
                      <button type="button" className="adm-btn adm-btn--sm" onClick={() => setReturn(r, "rejected")}>Reject</button>
                    </>}
                    {r.status === "approved" && <button type="button" className="adm-btn adm-btn--sm" onClick={() => setReturn(r, "received")}>Mark received</button>}
                    {r.status === "received" && <button type="button" className="adm-btn adm-btn--sm adm-btn--primary" onClick={() => setReturn(r, "refunded")}>Mark refunded</button>}
                  </div></td>
                </tr>
              ))}
              {(returns || []).length === 0 && <tr><td colSpan={6}><span className="adm-note">No return requests.</span></td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}

/* =========================================================================
   COUPONS
   ========================================================================= */
export function AdminCoupons() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit

  const load = useCallback(() => api.get("/admin/coupons").then((d) => setRows(d.coupons)).catch((e) => toast.error(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  return (
    <AdminLayout title="Coupons" permission="promotions:manage">
      <button type="button" className="adm-btn adm-btn--primary" style={{ alignSelf: "flex-start" }} onClick={() => setEditing(null)}>+ New coupon</button>
      {rows === null ? <p className="adm-note">Loading…</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Code</th><th>Discount</th><th>Min purchase</th><th>Usage</th><th>Window</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.code}</strong></td>
                  <td>{c.type === "percent" ? `${c.value}%` : c.type === "fixed" ? money(c.value) : "Free shipping"}</td>
                  <td>{c.min_purchase ? money(c.min_purchase) : "—"}</td>
                  <td>{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : " / ∞"}</td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.starts_at ? formatDate(c.starts_at) : "now"} → {c.expires_at ? formatDate(c.expires_at) : "no end"}</td>
                  <td><span className={`rm-badge ${c.is_active ? "rm-badge--approved" : ""}`}>{c.is_active ? "Active" : "Off"}</span></td>
                  <td><div className="adm-table__actions">
                    <button type="button" className="adm-btn adm-btn--sm" onClick={() => setEditing(c)}>Edit</button>
                    <ConfirmButton label="Delete" onConfirm={async () => {
                      try { await api.del(`/admin/coupons/${c.id}`); toast.success("Deleted."); load(); } catch (e) { toast.error(e.message); }
                    }} danger />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminModal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? `Edit ${editing.code}` : "New coupon"}>
        <EntityForm schema={COUPON_SCHEMA} initial={editing} onDone={() => { setEditing(undefined); load(); }} onCancel={() => setEditing(undefined)} />
      </AdminModal>
    </AdminLayout>
  );
}
