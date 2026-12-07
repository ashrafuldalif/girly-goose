/* Customer account — profile, addresses, orders (detail/track/cancel/return), wishlist,
   reviews, notifications, transactions. Tabbed via URL params. */

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../utils/api.js";
import { Meta, Spinner } from "../components/ui/Ui.jsx";
import { Eyebrow } from "../components/ramisa/Primitives.jsx";
import { useAuth, useToast } from "../context/AppProvider.jsx";
import { money, formatDate, formatDateTime, statusLabel, ORDER_FLOW, METHOD_LABELS, DISTRICTS } from "../utils/format.js";

const TABS = [
  ["profile", "Profile"],
  ["orders", "Orders"],
  ["addresses", "Addresses"],
  ["wishlist", "Wishlist"],
  ["notifications", "Notifications"],
  ["transactions", "Transactions"],
];

function OrderCard({ order, onOpen }) {
  const flowIndex = ORDER_FLOW.indexOf(order.status);
  const historyStages = ["pending", "confirmed", "processing", "shipped", "delivered"];
  return (
    <article className="rm-order-card">
      <div className="rm-order-card__head">
        <div>
          <strong style={{ letterSpacing: 1 }}>{order.order_number}</strong>
          <p>Placed {formatDate(order.created_at)}</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <span className={`rm-badge rm-badge--${order.status}`}>{statusLabel(order.status)}</span>
          <span className={`rm-badge rm-badge--${order.payment_status}`}>{statusLabel(order.payment_status)}</span>
        </div>
      </div>
      <div className="rm-order-card__body">
        <div className="rm-order-card__items">
          {order.items?.map((i, k) => (
            <div className="rm-order-item" key={k}>
              <div className="rm-media" data-tone="light">{i.image && <img src={i.image} alt="" loading="lazy" />}</div>
              <p style={{ flex: 1 }}><strong>{i.product_name}</strong>{i.variant_name ? ` · ${i.variant_name}` : ""} × {i.quantity}</p>
              <span>{money(i.line_total)}</span>
            </div>
          ))}
        </div>
        <div className="rm-order-track" aria-label="Order progress">
          {historyStages.map((s, i) => (
            <span key={s} className={`rm-track-step ${flowIndex >= 0 && flowIndex >= historyStages.indexOf(s) ? (flowIndex === historyStages.indexOf(s) ? "is-current" : "is-done") : ""}`}>{statusLabel(s)}</span>
          ))}
          {(order.status === "cancelled" || order.status === "returned") && (
            <span className="rm-track-step" style={{ color: "#E08A80" }}>{statusLabel(order.status)}</span>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <strong style={{ fontSize: 16 }}>Total {money(order.grand_total)}</strong>
          <button type="button" className="rm-link rm-label" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => onOpen(order.order_number)}>
            Details →
          </button>
        </div>
      </div>
    </article>
  );
}

function OrderDetail({ number, onBack }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [returnForm, setReturnForm] = useState(false);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");

  const load = useCallback(() => {
    api.get(`/account/orders/${number}`).then(setData).catch((e) => toast.error(e.message));
  }, [number, toast]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <Spinner />;
  const { order, items, history, payments, shipments } = data;
  const canCancel = ["pending", "confirmed"].includes(order.status) && order.payment_status !== "paid";
  const canReturn = ["delivered", "completed"].includes(order.status)
    && !data.returns?.some((r) => ["requested", "approved", "received"].includes(r.status));

  const cancel = async () => {
    try { await api.post(`/account/orders/${number}/cancel`); toast.success("Order cancelled — any stock has been returned."); load(); }
    catch (e) { toast.error(e.message); }
  };
  const requestReturn = async (e) => {
    e.preventDefault();
    try { await api.post(`/account/orders/${number}/return`, { reason, detail }); toast.success("Return request submitted."); setReturnForm(false); load(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <div className="rm-account__panel">
      <button type="button" className="rm-back" onClick={onBack}>← All orders</button>
      <div className="rm-card" style={{ background: "var(--surface-raised)", border: "1px solid var(--border-subtle)", padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <h2 className="rm-heading-s" style={{ margin: 0, letterSpacing: 2 }}>{order.order_number}</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <span className={`rm-badge rm-badge--${order.status}`}>{statusLabel(order.status)}</span>
            <span className={`rm-badge rm-badge--${order.payment_status}`}>{statusLabel(order.payment_status)}</span>
          </div>
        </div>
        <dl className="adm-kv">
          <dt>Placed</dt><dd>{formatDateTime(order.created_at)}</dd>
          <dt>Delivery</dt><dd>{order.shipping_method} · {order.district}, {order.city}{order.area ? `, ${order.area}` : ""} — {order.address_line}</dd>
          {order.estimated_delivery && <><dt>Estimate</dt><dd>{order.estimated_delivery}</dd></>}
          {order.courier_name && <><dt>Courier</dt><dd>{order.courier_name}{order.tracking_number ? ` · Tracking ${order.tracking_number}` : ""}</dd></>}
          <dt>Contact</dt><dd>{order.full_name} · {order.phone} · {order.email}</dd>
          {order.customer_note && <><dt>Note</dt><dd>{order.customer_note}</dd></>}
        </dl>
        <div className="rm-order-card__items">
          {items.map((i) => (
            <div className="rm-order-item" key={i.id}>
              <div className="rm-media" data-tone="light">{i.image && <img src={i.image} alt="" loading="lazy" />}</div>
              <p style={{ flex: 1 }}><strong>{i.product_name}</strong>{i.variant_name ? ` · ${i.variant_name}` : ""} · {i.sku} × {i.quantity}</p>
              <span>{money(i.line_total)}</span>
            </div>
          ))}
        </div>
        <div className="rm-summary-row"><span>Subtotal</span><strong>{money(order.subtotal)}</strong></div>
        {order.discount_total > 0 && <div className="rm-summary-row"><span>Discount{order.coupon_code ? ` · ${order.coupon_code}` : ""}</span><strong>−{money(order.discount_total)}</strong></div>}
        <div className="rm-summary-row"><span>Delivery</span><strong>{money(order.shipping_total)}</strong></div>
        <div className="rm-summary-row rm-summary-row--total"><span>Total</span><strong>{money(order.grand_total)}</strong></div>

        {payments.map((p) => (
          <p key={p.id} className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>
            {METHOD_LABELS[p.method]} · {money(p.amount)} · {statusLabel(p.status)}{p.transaction_id ? ` · Txn ${p.transaction_id}` : ""}
          </p>
        ))}
        {shipments.map((s) => (
          <p key={s.id} className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>
            Shipment via {s.courier_name} · {statusLabel(s.status)}{s.tracking_number ? ` · ${s.tracking_number}` : ""}
          </p>
        ))}

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {canCancel && <button type="button" className="rm-btn rm-btn--secondary" onClick={cancel}>Request cancellation</button>}
          {canReturn && <button type="button" className="rm-btn rm-btn--secondary" onClick={() => setReturnForm(!returnForm)}>Request return</button>}
        </div>
        {returnForm && (
          <form onSubmit={requestReturn} className="rm-auth__form" style={{ maxWidth: 480 }}>
            <div className="rm-field-block">
              <label htmlFor="ret-reason">Reason</label>
              <input id="ret-reason" className="rm-input" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Size doesn't fit" />
            </div>
            <div className="rm-field-block">
              <label htmlFor="ret-detail">Detail (optional)</label>
              <textarea id="ret-detail" className="rm-textarea" style={{ minHeight: 70 }} value={detail} onChange={(e) => setDetail(e.target.value)} />
            </div>
            <button type="submit" className="rm-btn rm-btn--primary">Submit request</button>
          </form>
        )}
        {data.returns?.length > 0 && (
          <div className="rm-alert" style={{ marginTop: 8 }}>
            <div><strong>Return:</strong> {data.returns.map((r) => `${r.reason} — ${statusLabel(r.status)}`).join(" · ")}</div>
          </div>
        )}
        <div>
          <Eyebrow tone="muted">History</Eyebrow>
          <div className="adm-feed" style={{ marginTop: 12 }}>
            {history.map((h, i) => (
              <div className="adm-feed__row" key={i}>
                <p><strong>{statusLabel(h.status)}</strong>{h.note ? ` — ${h.note}` : ""}</p>
                <time>{formatDateTime(h.created_at)}</time>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function AddressBook() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ label: "Home", full_name: "", phone: "", district: "Dhaka", city: "", area: "", address_line: "", postcode: "", is_default: false });

  const load = useCallback(() => api.get("/account/addresses")
    .then((d) => setList(d.addresses))
    .catch((e) => { toast.error(e.message); setList([]); }), [toast]);
  useEffect(() => { load(); }, [load]);
  if (!list) return <Spinner />;

  const edit = (a) => {
    setEditing(a?.id ?? "new");
    setForm(a ? { ...a } : { label: "Home", full_name: "", phone: "", district: "Dhaka", city: "", area: "", address_line: "", postcode: "", is_default: false });
  };
  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing === "new") await api.post("/account/addresses", form);
      else await api.put(`/account/addresses/${editing}`, form);
      toast.success("Address saved.");
      setEditing(null); load();
    } catch (err) { toast.error(err.message); }
  };
  const remove = async (id) => {
    try { await api.del(`/account/addresses/${id}`); load(); } catch (err) { toast.error(err.message); }
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <div className="rm-account__panel">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 className="rm-heading-s" style={{ margin: 0 }}>Saved addresses</h2>
        <button type="button" className="rm-btn rm-btn--secondary" style={{ minWidth: 0 }} onClick={() => edit(null)}>Add address</button>
      </div>
      {editing !== null && (
        <form onSubmit={save} className="rm-auth__form" style={{ maxWidth: 560 }}>
          <div className="rm-field-row">
            <div className="rm-field-block"><label htmlFor="ad-label">Label</label><input id="ad-label" className="rm-input" value={form.label} onChange={set("label")} /></div>
            <div className="rm-field-block"><label htmlFor="ad-name">Recipient</label><input id="ad-name" className="rm-input" required value={form.full_name} onChange={set("full_name")} /></div>
          </div>
          <div className="rm-field-row">
            <div className="rm-field-block"><label htmlFor="ad-phone">Phone</label><input id="ad-phone" className="rm-input" required value={form.phone} onChange={set("phone")} /></div>
            <div className="rm-field-block">
              <label htmlFor="ad-district">District</label>
              <select id="ad-district" className="rm-select" value={form.district} onChange={set("district")}>
                {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="rm-field-row rm-field-row--3">
            <div className="rm-field-block"><label htmlFor="ad-city">City</label><input id="ad-city" className="rm-input" required value={form.city} onChange={set("city")} /></div>
            <div className="rm-field-block"><label htmlFor="ad-area">Area</label><input id="ad-area" className="rm-input" value={form.area} onChange={set("area")} /></div>
            <div className="rm-field-block"><label htmlFor="ad-post">Postcode</label><input id="ad-post" className="rm-input" value={form.postcode} onChange={set("postcode")} /></div>
          </div>
          <div className="rm-field-block"><label htmlFor="ad-line">Address</label><textarea id="ad-line" className="rm-textarea" style={{ minHeight: 70 }} required value={form.address_line} onChange={set("address_line")} /></div>
          <label className="rm-check"><input type="checkbox" checked={!!form.is_default} onChange={set("is_default")} /> Use as default</label>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="submit" className="rm-btn rm-btn--primary">Save address</button>
            <button type="button" className="rm-btn rm-btn--secondary" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
      {list.length === 0 && editing === null && <p className="rm-body-sm" style={{ color: "var(--text-muted)" }}>No saved addresses yet.</p>}
      {list.map((a) => (
        <div className="rm-order-card" key={a.id}>
          <div className="rm-order-card__head">
            <div><strong>{a.label || "Address"}{a.is_default ? " · Default" : ""}</strong>
              <p>{a.full_name} · {a.phone}</p></div>
            <div style={{ display: "flex", gap: 12 }}>
              <button type="button" className="rm-link rm-label" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => edit(a)}>Edit</button>
              <button type="button" className="rm-cart-line__remove" onClick={() => remove(a.id)}>Remove</button>
            </div>
          </div>
          <div className="rm-order-card__body">
            <p className="rm-body-sm" style={{ color: "var(--text-secondary)", margin: 0 }}>
              {a.address_line}, {a.area ? `${a.area}, ` : ""}{a.city}, {a.district}{a.postcode ? ` ${a.postcode}` : ""}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Wishlist() {
  const [items, setItems] = useState(null);
  const toast = useToast();
  const load = useCallback(() => api.get("/account/wishlist").then((d) => setItems(d.items)).catch(() => setItems([])), []);
  useEffect(() => { load(); }, [load]);
  if (!items) return <Spinner />;
  const remove = async (id) => { try { await api.del(`/account/wishlist/${id}`); load(); } catch (e) { toast.error(e.message); } };
  if (items.length === 0) return <p className="rm-body-sm" style={{ color: "var(--text-muted)" }}>Your wishlist is empty — save pieces you love from any product page.</p>;
  return (
    <div className="rm-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
      {items.map((p) => (
        <article className="rm-card rm-card--compact" key={p.id} style={{ width: "auto" }}>
          <Link to={`/products/${p.slug}`} className="rm-media rm-card__media" data-tone="light">
            {p.image && <img src={p.image} alt={p.name} loading="lazy" />}
          </Link>
          <h3 className="rm-card__name" style={{ fontSize: 16, lineHeight: 22 }}><Link to={`/products/${p.slug}`} style={{ color: "inherit" }}>{p.name}</Link></h3>
          <p className="rm-body-sm">{money(p.sale_price ?? p.price)}</p>
          <button type="button" className="rm-cart-line__remove" onClick={() => remove(p.id)}>Remove</button>
        </article>
      ))}
    </div>
  );
}

export default function Account() {
  const { user, loading, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "profile";
  const [orders, setOrders] = useState(null);
  const [profile, setProfile] = useState({ full_name: user?.full_name || "", phone: user?.phone || "" });
  const [passwords, setPasswords] = useState({ current_password: "", new_password: "" });
  const [notifs, setNotifs] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [openOrder, setOpenOrder] = useState(null);

  useEffect(() => {
    if (!user) return;
    if (tab === "orders") api.get("/account/orders").then((d) => setOrders(d.orders)).catch(() => setOrders([]));
    if (tab === "notifications") api.get("/account/notifications").then((d) => setNotifs(d)).catch(() => setNotifs({ notifications: [], unread: 0 }));
    if (tab === "transactions") api.get("/account/transactions").then((d) => setTransactions(d.transactions)).catch(() => setTransactions([]));
    if (tab === "profile") api.get("/account/profile").then((d) => setProfile({ full_name: d.user.full_name, phone: d.user.phone || "" })).catch(() => {});
  }, [tab, user]);

  useEffect(() => { if (!loading && !user) navigate("/login?next=/account", { replace: true }); }, [loading, user, navigate]);

  if (loading || !user) return <main className="rm-container rm-section"><Spinner /></main>;

  const saveProfile = async (e) => {
    e.preventDefault();
    try { await api.put("/account/profile", profile); toast.success("Profile updated."); }
    catch (err) { toast.error(err.message); }
  };
  const changePassword = async (e) => {
    e.preventDefault();
    try { await api.put("/account/password", passwords); toast.success("Password changed."); setPasswords({ current_password: "", new_password: "" }); }
    catch (err) { toast.error(err.message); }
  };

  const unread = notifs?.unread;

  return (
    <main id="main" className="rm-container">
      <Meta title={`My account | GIRLY GOOSE`} description="Your GIRLY GOOSE account." />
      <div className="rm-page-head">
        <Eyebrow>{user.email_verified ? "Client" : "Client · email unverified"}</Eyebrow>
        <h1 className="rm-display-l">Good day, {user.full_name.split(" ")[0]}.</h1>
        {!user.email_verified && (
          <div className="rm-alert rm-alert--warn"><div>
            <strong>Verify your email.</strong> Confirm your address to receive order updates.
            <button type="button" className="rm-link rm-label" style={{ marginLeft: 12, background: "none", border: 0, cursor: "pointer", color: "var(--accent-precious)" }}
              onClick={async () => { try { await api.post("/auth/resend-verification", { email: user.email }); toast.success("Verification email sent."); } catch (e) { toast.error(e.message); } }}>
              Resend
            </button>
          </div></div>
        )}
      </div>

      <div className="rm-account">
        <nav className="rm-account__nav" aria-label="Account">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" className={tab === key && !openOrder ? "is-active" : ""} style={tab === key && !openOrder ? { color: "var(--accent-precious)" } : undefined}
              onClick={() => { setOpenOrder(null); setParams({ tab: key }, { replace: true }); }}>
              {label}{key === "notifications" && unread > 0 ? ` · ${unread}` : ""}
            </button>
          ))}
          {user.account_type === "staff" && <Link to="/admin">Studio (CMS)</Link>}
          <button type="button" onClick={async () => { await logout(); navigate("/"); }}>Sign out</button>
        </nav>

        {openOrder ? (
          <OrderDetail number={openOrder} onBack={() => setOpenOrder(null)} />
        ) : (
          <div className="rm-account__panel rm-anim" key={`${tab}-${openOrder ?? ""}`}>
            {tab === "profile" && (
              <>
                <h2 className="rm-heading-s" style={{ margin: 0 }}>Profile</h2>
                <form onSubmit={saveProfile} className="rm-auth__form" style={{ maxWidth: 460 }}>
                  <div className="rm-field-block"><label htmlFor="pf-name">Full name</label>
                    <input id="pf-name" className="rm-input" value={profile.full_name} onChange={(e) => setProfile((p) => ({ ...p, full_name: e.target.value }))} /></div>
                  <div className="rm-field-block"><label htmlFor="pf-phone">Phone</label>
                    <input id="pf-phone" className="rm-input" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} /></div>
                  <div className="rm-field-block"><label>Email</label>
                    <input className="rm-input" value={user.email} disabled style={{ color: "var(--text-muted)" }} /></div>
                  <button type="submit" className="rm-btn rm-btn--primary">Save profile</button>
                </form>
                <hr className="rm-divider" />
                <h3 className="rm-heading-s" style={{ margin: 0 }}>Change password</h3>
                <form onSubmit={changePassword} className="rm-auth__form" style={{ maxWidth: 460 }}>
                  <div className="rm-field-block"><label htmlFor="pw-cur">Current password</label>
                    <input id="pw-cur" type="password" className="rm-input" required value={passwords.current_password} onChange={(e) => setPasswords((p) => ({ ...p, current_password: e.target.value }))} /></div>
                  <div className="rm-field-block"><label htmlFor="pw-new">New password</label>
                    <input id="pw-new" type="password" className="rm-input" required value={passwords.new_password} onChange={(e) => setPasswords((p) => ({ ...p, new_password: e.target.value }))} /></div>
                  <button type="submit" className="rm-btn rm-btn--secondary">Update password</button>
                </form>
              </>
            )}
            {tab === "orders" && (orders === null ? <Spinner /> : orders.length === 0
              ? <p className="rm-body-sm" style={{ color: "var(--text-muted)" }}>No orders yet — <Link to="/collections" style={{ color: "var(--text-secondary)" }}>discover the collection</Link>.</p>
              : orders.map((o) => <OrderCard key={o.id} order={o} onOpen={setOpenOrder} />))}
            {tab === "addresses" && <AddressBook />}
            {tab === "wishlist" && <Wishlist />}
            {tab === "notifications" && (notifs === null ? <Spinner /> : notifs.notifications.length === 0
              ? <p className="rm-body-sm" style={{ color: "var(--text-muted)" }}>Nothing new.</p>
              : (
                <div className="adm-feed">
                  {notifs.notifications.map((n) => (
                    <div className="adm-feed__row" key={n.id} style={n.is_read ? {} : { borderLeft: "2px solid var(--accent-precious)" }}>
                      <p><strong>{n.title}</strong>{n.body ? ` — ${n.body}` : ""}</p>
                      <time>{formatDateTime(n.created_at)}</time>
                    </div>
                  ))}
                </div>
              ))}
            {tab === "transactions" && (transactions === null ? <Spinner /> : transactions.length === 0
              ? <p className="rm-body-sm" style={{ color: "var(--text-muted)" }}>No transactions yet.</p>
              : (
                <div className="adm-feed">
                  {transactions.map((t) => (
                    <div className="adm-feed__row" key={t.id}>
                      <p><strong>{t.order_number}</strong> · {METHOD_LABELS[t.method]} · {money(t.amount)} · {statusLabel(t.status)}</p>
                      <time>{formatDate(t.created_at)}</time>
                    </div>
                  ))}
                </div>
              ))}
          </div>
        )}
      </div>
    </main>
  );
}
