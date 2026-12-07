/* Order management — list with filters, detail (status transitions, courier + tracking,
   payment verify, refunds, invoice print, status history). */

import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton, fmtDT } from "../components.jsx";
import { money, formatDate, statusLabel, ORDER_FLOW } from "../../utils/format.js";
import { useToast } from "../../context/AppProvider.jsx";

const TRANSITIONS = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["completed", "returned"],
  completed: ["returned"],
  cancelled: [],
  returned: [],
};

export function AdminOrders() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(() => {
    api.get(`/admin/orders?query=${encodeURIComponent(query)}&page=${page}${status ? `&status=${status}` : ""}`)
      .then((d) => { setRows(d.orders); setPages(d.pages); setTotal(d.total); })
      .catch((e) => toast.error(e.message));
  }, [query, page, status, toast]);
  useEffect(() => { load(); }, [load]);

  return (
    <AdminLayout title="Orders" permission="orders:manage">
      <div className="adm-toolbar">
        <div className="adm-toolbar__search">
          <input placeholder="Search number, name, email, phone…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} aria-label="Search orders" />
        </div>
        <div className="adm-filters">
          {["", "pending", "confirmed", "processing", "shipped", "delivered", "completed", "cancelled", "returned"].map((s) => (
            <button key={s || "all"} type="button" className={`adm-btn adm-btn--sm ${status === s ? "is-on" : ""}`} onClick={() => { setStatus(s); setPage(1); }}>
              {s || "All"}
            </button>
          ))}
        </div>
      </div>
      {rows === null ? <p className="adm-note">Loading…</p> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Payment</th><th>Courier</th><th>Placed</th><th></th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.order_number}</strong></td>
                  <td>{o.full_name}<br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{o.district} · {o.phone}</span></td>
                  <td>{money(o.grand_total)}</td>
                  <td><span className={`rm-badge rm-badge--${o.status}`}>{statusLabel(o.status)}</span></td>
                  <td><span className={`rm-badge rm-badge--${o.payment_status}`}>{statusLabel(o.payment_status)}</span></td>
                  <td style={{ fontSize: 12 }}>{o.courier_name || "—"}{o.tracking_number && <><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{o.tracking_number}</span></>}</td>
                  <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{fmtDT(o.created_at)}</td>
                  <td><button type="button" className="adm-btn adm-btn--sm" onClick={() => setOpenId(o.id)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="adm-pager">
        <button type="button" className="adm-btn adm-btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
        <span>Page {page} of {pages} · {total} orders</span>
        <button type="button" className="adm-btn adm-btn--sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next →</button>
      </div>
      {openId && <OrderDetailModal id={openId} onClose={() => { setOpenId(null); load(); }} />}
    </AdminLayout>
  );
}

function OrderDetailModal({ id, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [courierForm, setCourierForm] = useState({ courier_name: "", tracking_number: "" });
  const [couriers, setCouriers] = useState([]);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const load = useCallback(() => {
    api.get(`/admin/orders/${id}`).then((d) => {
      setData(d);
      setCourierForm({ courier_name: d.order.courier_name || "Steadfast", tracking_number: d.order.tracking_number || "" });
    }).catch((e) => toast.error(e.message));
    api.get("/admin/couriers").then((d) => setCouriers(d.couriers)).catch(() => {});
  }, [id, toast]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <AdminModal open onClose={onClose} title="Order"><p className="adm-note">Loading…</p></AdminModal>;
  const { order, items, history, payments, shipments, returns } = data;
  const nexts = TRANSITIONS[order.status] || [];

  const setStatus = async (s) => {
    try { await api.put(`/admin/orders/${id}/status`, { status: s }); toast.success(`Order ${s}.`); load(); }
    catch (e) { toast.error(e.message); }
  };
  const saveCourier = async (e) => {
    e.preventDefault();
    try { await api.put(`/admin/orders/${id}/courier`, { ...courierForm, picked_up: false }); toast.success("Courier updated."); load(); }
    catch (e) { toast.error(e.message); }
  };
  const verifyPayment = async (p, result) => {
    try { await api.put(`/admin/payments/${p.id}/verify`, { result, note: result === "failed" ? "Manual check failed" : "Verified from merchant statement" }); toast.success(`Payment ${result}.`); load(); }
    catch (e) { toast.error(e.message); }
  };
  const refund = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/refunds", { order_id: order.id, amount: Number(refundAmount), reason: refundReason });
      toast.success("Refund recorded."); setRefundAmount(""); setRefundReason(""); load();
    } catch (e) { toast.error(e.message); }
  };

  return (
    <AdminModal open onClose={onClose} title={`Order ${order.order_number}`} wide>
      <div className="adm-section-gap">
        <div className="rm-alert">
          <div>
            <strong>{order.full_name}</strong> · {order.phone} · {order.email}<br />
            {order.address_line}, {order.area ? `${order.area}, ` : ""}{order.city}, {order.district}{order.postcode ? ` ${order.postcode}` : ""}
            {order.customer_note && <><br /><span style={{ color: "var(--text-muted)" }}>Customer note: {order.customer_note}</span></>}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <span className={`rm-badge rm-badge--${order.status}`}>{statusLabel(order.status)}</span>
            <span className={`rm-badge rm-badge--${order.payment_status}`}>{statusLabel(order.payment_status)}</span>
          </div>
        </div>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Piece</th><th>Variant</th><th>SKU</th><th>Unit</th><th>Qty</th><th>Line</th></tr></thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td><div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    {i.image && <img src={i.image} alt="" style={{ width: 34, height: 34, objectFit: "cover" }} />}
                    <strong>{i.product_name}</strong>
                  </div></td>
                  <td>{i.variant_name || "—"}</td><td>{i.sku}</td>
                  <td>{money(i.unit_price)}</td><td>{i.quantity}</td><td><strong>{money(i.line_total)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="adm-grid-2">
          <dl className="adm-kv">
            <dt>Subtotal</dt><dd>{money(order.subtotal)}</dd>
            <dt>Discount</dt><dd>{money(order.discount_total)}{order.coupon_code ? ` (${order.coupon_code})` : ""}</dd>
            <dt>Delivery</dt><dd>{money(order.shipping_total)} · {order.shipping_method}</dd>
            <dt>Grand total</dt><dd><strong>{money(order.grand_total)}</strong></dd>
            <dt>Placed</dt><dd>{fmtDT(order.created_at)}</dd>
            {order.estimated_delivery && <><dt>Estimate</dt><dd>{order.estimated_delivery}</dd></>}
          </dl>
          <div className="adm-section-gap" style={{ gap: 16 }}>
            {payments.map((p) => (
              <div key={p.id} className="rm-alert">
                <div>
                  <strong>{p.method.toUpperCase()} · {money(p.amount)}</strong> · <span className={`rm-badge rm-badge--${p.status}`}>{statusLabel(p.status)}</span>
                  {p.transaction_id && <><br />Txn {p.transaction_id} from {p.sender_number || "—"}</>}
                  {p.verified_by && <><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>Verified by {p.verified_by}</span></>}
                </div>
                {p.status === "pending_verification" && (
                  <div className="adm-table__actions" style={{ marginLeft: "auto" }}>
                    <button type="button" className="adm-btn adm-btn--sm adm-btn--primary" onClick={() => verifyPayment(p, "verified")}>Verify</button>
                    <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => verifyPayment(p, "failed")}>Fail</button>
                  </div>
                )}
                {p.method === "cod" && p.status === "pending" && (
                  <span className="adm-note" style={{ marginLeft: "auto", textAlign: "right" }}>Collected on delivery — auto-marks paid when the order is delivered.</span>
                )}
              </div>
            ))}
            {order.payment_status === "paid" && (
              <form onSubmit={refund} className="rm-alert" style={{ flexDirection: "column", gap: 10 }}>
                <strong style={{ fontWeight: 400, color: "var(--text-primary)" }}>Record a refund (৳)</strong>
                <div style={{ display: "flex", gap: 8 }}>
                  <input className="adm-input" type="number" min="1" placeholder="Amount" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} required />
                  <input className="adm-input" style={{ flex: 1 }} placeholder="Reason" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} required />
                  <button type="submit" className="adm-btn adm-btn--sm adm-btn--danger">Record</button>
                </div>
              </form>
            )}
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card__head"><h2>Status</h2></div>
          <div className="adm-filters">
            {nexts.map((s) => (
              <ConfirmButton key={s} label={`Mark ${s}`} confirmLabel={`Confirm ${s}?`}
                className="adm-btn adm-btn--sm" danger={s === "cancelled"} onConfirm={() => setStatus(s)} />
            ))}
            {nexts.length === 0 && <span className="adm-note">No further transitions from “{order.status}”.</span>}
            <button type="button" className="adm-btn adm-btn--sm" onClick={() => window.print()}>Print invoice</button>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card__head"><h2>Courier & tracking</h2></div>
          <form className="adm-form" onSubmit={saveCourier} style={{ maxWidth: 560 }}>
            <div className="adm-form-row">
              <div className="adm-field">
                <label htmlFor="od-courier">Courier</label>
                <input id="od-courier" list="od-courier-list" value={courierForm.courier_name} onChange={(e) => setCourierForm((f) => ({ ...f, courier_name: e.target.value }))} />
                <datalist id="od-courier-list">
                  {["Steadfast", "Pathao Courier", "RedX", "Sundarban Courier", "In-house"].map((c) => <option key={c} value={c} />)}
                </datalist>
                {couriers.length > 0 && <p className="adm-field__hint">{couriers.map((c) => `${c.name}${c.status === "requires_credentials" ? " (API pending credentials)" : ""}`).join(" · ")}</p>}
              </div>
              <div className="adm-field">
                <label htmlFor="od-track">Tracking number</label>
                <input id="od-track" value={courierForm.tracking_number} onChange={(e) => setCourierForm((f) => ({ ...f, tracking_number: e.target.value }))} />
              </div>
            </div>
            <button type="submit" className="adm-btn adm-btn--primary">Save courier</button>
          </form>
          {shipments.length > 0 && (
            <div className="adm-feed" style={{ marginTop: 12 }}>
              {shipments.map((s) => (
                <div className="adm-feed__row" key={s.id}>
                  <p><strong>{s.courier_name}</strong> · {s.tracking_number || "no tracking"} · {statusLabel(s.status)}</p>
                  <time>{s.delivered_at ? `delivered ${formatDate(s.delivered_at)}` : s.shipped_at ? `shipped ${formatDate(s.shipped_at)}` : "created"}</time>
                </div>
              ))}
            </div>
          )}
        </div>

        {returns.length > 0 && (
          <div className="adm-card">
            <div className="adm-card__head"><h2>Returns</h2></div>
            <div className="adm-feed">
              {returns.map((r) => (
                <div className="adm-feed__row" key={r.id}>
                  <p><strong>{r.reason}</strong>{r.detail ? ` — ${r.detail}` : ""} · <span className={`rm-badge rm-badge--${r.status === "approved" || r.status === "refunded" ? "approved" : "pending"}`}>{statusLabel(r.status)}</span></p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="adm-card">
          <div className="adm-card__head"><h2>Status history</h2></div>
          <div className="adm-feed">
            {history.map((h, i) => (
              <div className="adm-feed__row" key={i}>
                <p><strong>{statusLabel(h.status)}</strong>{h.note ? ` — ${h.note}` : ""}{h.actor_email ? ` · ${h.actor_email}` : ""}</p>
                <time>{fmtDT(h.created_at)}</time>
              </div>
            ))}
          </div>
        </div>

        <div className="rm-invoice" style={{ display: "none" }}>
          {/* Print header for the invoice */}
          <h2>GIRLY GOOSE — Invoice {order.order_number}</h2>
          <p>{order.full_name}, {order.address_line}, {order.city}, {order.district}</p>
          <p>{items.map((i) => `${i.product_name} ${i.variant_name || ""} ×${i.quantity} — ৳${(i.line_total / 100).toFixed(2)}`).join(" · ")}</p>
          <p>Total ৳{(order.grand_total / 100).toFixed(2)} · {order.shipping_method}</p>
        </div>
      </div>
    </AdminModal>
  );
}
