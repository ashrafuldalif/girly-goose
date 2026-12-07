/* Staff chat console — triage, reply, product sharing, cart modification, offers, checkout links. */

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal } from "../components.jsx";
import { IconButton } from "../../components/ramisa/Icons.jsx";
import { money, formatDateTime } from "../../utils/format.js";
import { useToast } from "../../context/AppProvider.jsx";

const STATUSES = ["", "open", "pending", "resolved", "closed"];

export default function AdminChat() {
  const toast = useToast();
  const [chats, setChats] = useState(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(null);
  const [thread, setThread] = useState(null);
  const [draft, setDraft] = useState("");
  const [staff, setStaff] = useState([]);
  const listRef = useRef(null);
  const lastIdRef = useRef(0);

  const loadList = useCallback(() => {
    api.get(`/admin/chats?status=${status}&query=${encodeURIComponent(query)}`).then((d) => setChats(d.conversations)).catch((e) => toast.error(e.message));
  }, [status, query, toast]);
  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => {
    api.get("/admin/chats-staff").then((d) => setStaff(d.staff)).catch(() => {});
  }, []);

  const openThread = useCallback((id) => {
    setActive(id);
    lastIdRef.current = 0;
    setThread(null);
  }, []);

  const loadThread = useCallback(() => {
    if (!active) return;
    api.get(`/admin/chats/${active}?after=${lastIdRef.current}`).then((d) => {
      setThread((t) => {
        const msgs = d.messages || [];
        if (msgs.length) lastIdRef.current = Math.max(lastIdRef.current, msgs[msgs.length - 1].id);
        const prev = t?.messages || [];
        const seen = new Set(prev.map((x) => x.id));
        return { ...d, messages: [...prev, ...msgs.filter((x) => !seen.has(x.id))] };
      });
    }).catch((e) => toast.error(e.message));
  }, [active, toast]);
  useEffect(() => { loadThread(); }, [loadThread]);
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(loadThread, 4000);
    return () => clearInterval(t);
  }, [active, loadThread]);

  const reply = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !active) return;
    try {
      await api.post(`/admin/chats/${active}/reply`, { body: text });
      setDraft("");
      loadThread();
      loadList();
    } catch (err) { toast.error(err.message); }
  };

  const setStatusFor = async (id, s) => {
    try { await api.put(`/admin/chats/${id}/status`, { status: s }); loadList(); loadThread(); }
    catch (e) { toast.error(e.message); }
  };
  const assign = async (id, staffId) => {
    try { await api.put(`/admin/chats/${id}/assign`, { staff_id: staffId || null }); loadList(); loadThread(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <AdminLayout title="Customer chat" permission="chat:access">
      <div className="adm-console">
        {/* triage list */}
        <aside className="adm-chat-list">
          <div className="adm-filters" style={{ marginBottom: 12 }}>
            {STATUSES.map((s) => (
              <button key={s || "all"} type="button" className={`adm-btn adm-btn--sm ${status === s ? "is-on" : ""}`} onClick={() => setStatus(s)}>
                {s || "All"}
              </button>
            ))}
          </div>
          <div className="adm-toolbar__search" style={{ marginBottom: 12 }}>
            <input placeholder="Search customer…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search conversations" />
          </div>
          {chats === null ? <p className="adm-note">Loading…</p> : chats.length === 0 ? (
            <div className="adm-empty">No conversations{status ? ` in ${status}` : ""}.</div>
          ) : (
            <div className="adm-chat-items">
              {chats.map((c) => (
                <button key={c.id} type="button" className={`adm-chat-item ${active === c.id ? "is-active" : ""}`} onClick={() => openThread(c.id)}>
                  <div className="adm-chat-item__top">
                    <strong>{c.customer_name}</strong>
                    {c.unread > 0 && <span className="rm-badge rm-badge--pending">{c.unread} new</span>}
                  </div>
                  <p className="adm-note">{(c.last_message || "—").slice(0, 60)}</p>
                  <div className="adm-chat-item__meta">
                    <span className={`rm-badge rm-badge--${c.status === "open" ? "pending" : c.status === "closed" || c.status === "rejected" ? "cancelled" : "approved"}`}>{c.status}</span>
                    <span className="adm-note">{c.assignee_name || "Unassigned"}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* thread */}
        <section className="adm-chat-thread">
          {!active || !thread ? (
            <div className="adm-empty">Select a conversation to respond.</div>
          ) : (
            <>
              <div className="adm-chat-head">
                <div>
                  <strong>{thread.conversation.customer_name}</strong>
                  <p className="adm-note">{thread.conversation.customer_email}{thread.conversation.customer_phone ? ` · ${thread.conversation.customer_phone}` : ""}</p>
                </div>
                <div className="adm-chat-head__controls">
                  <select className="adm-select" value={thread.conversation.assigned_to || ""} aria-label="Assign to staff"
                    onChange={(e) => assign(active, e.target.value || null)}>
                    <option value="">Unassigned</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                  </select>
                  <select className="adm-select" value={thread.conversation.status} aria-label="Conversation status"
                    onChange={(e) => setStatusFor(active, e.target.value)}>
                    {["open", "pending", "resolved", "closed"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="adm-chat-msgs">
                {thread.messages.map((m) => <ThreadMessage key={m.id} m={m} />)}
              </div>

              <div className="adm-chat-actions">
                <ProductPicker onShare={async (payload) => {
                  try {
                    await api.post(`/admin/chats/${active}/product`, payload);
                    toast.success("Added to the customer's bag and shared in chat.");
                    loadThread(); loadList();
                  } catch (e) { toast.error(e.message); }
                }} onShareOnly={async (payload) => {
                  try {
                    await api.post(`/admin/chats/${active}/share`, { product_id: payload.product_id });
                    toast.success("Product card shared.");
                    loadThread();
                  } catch (e) { toast.error(e.message); }
                }} />
                <OfferCreator onCreate={async (payload) => {
                  try {
                    const d = await api.post(`/admin/chats/${active}/offer`, payload);
                    toast.success(`Offer ${d.code} created and sent.`);
                    loadThread(); loadList();
                  } catch (e) { toast.error(e.message); }
                }} />
                <button type="button" className="adm-btn adm-btn--sm" data-tip="Send the customer a secure link to their own checkout"
                  onClick={async () => {
                    try { await api.post(`/admin/chats/${active}/checkout`); toast.success("Checkout link sent."); loadThread(); }
                    catch (e) { toast.error(e.message); }
                  }}>Send checkout link</button>
              </div>

              <form className="adm-chat-composer" onSubmit={reply}>
                <input placeholder="Reply to the customer…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Reply" />
                <button type="submit" className="adm-btn adm-btn--primary" disabled={!draft.trim()}>Send</button>
              </form>
            </>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

function ThreadMessage({ m }) {
  const meta = m.meta || {};
  if (m.kind === "system") return <p className="chat-sys rm-caption">{m.body}</p>;
  return (
    <div className={`chat-row ${m.sender_type === "staff" ? "chat-row--me" : ""}`}>
      <div className="chat-bubble">
        <span className="chat-who rm-caption">{m.sender_name} · {formatDateTime(m.created_at)}</span>
        {m.kind === "product" && (
          <div className="chat-product">
            <span className="rm-media" data-tone="light">{meta.image && <img src={meta.image} alt="" loading="lazy" />}</span>
            <span className="chat-product__info">
              <strong>{meta.name}</strong>
              <span>{money(meta.price)}</span>
              {meta.quantity ? <span className="rm-caption">Qty {meta.quantity}{meta.addedToCart ? " · added to customer bag" : " · shared"}</span> : null}
            </span>
          </div>
        )}
        {m.kind === "offer" && (
          <div className="chat-offer">
            <span className="chat-offer__flag rm-label">Special offer · {meta.code}</span>
            <p className="rm-caption">{meta.type === "percent" ? `${meta.value}% off` : `${money(meta.value)} off`} on {(meta.products || []).length} piece(s) · until {meta.expiresAt?.slice(0, 10)}</p>
          </div>
        )}
        {m.kind === "checkout" && <p className="rm-caption">Checkout link sent.</p>}
        {m.kind === "text" && <p className="rm-body-sm chat-text">{m.body}</p>}
      </div>
    </div>
  );
}

function ProductPicker({ onShare, onShareOnly }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [list, setList] = useState([]);
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const search = useCallback(() => {
    api.get(`/admin/products?query=${encodeURIComponent(query)}&status=published&limit=10`).then((d) => setList(d.products)).catch((e) => toast.error(e.message));
  }, [query, toast]);
  useEffect(() => { if (open) search(); }, [open, search]);

  return (
    <>
      <button type="button" className="adm-btn adm-btn--sm" onClick={() => setOpen(true)}>Add product</button>
      <AdminModal open={open} onClose={() => setOpen(false)} title="Share a product" wide>
        <div className="adm-toolbar__search" style={{ marginBottom: 12 }}>
          <input placeholder="Search published pieces…" value={query} onChange={(e) => { setQuery(e.target.value); search(); }} aria-label="Search products" />
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Piece</th><th>Price</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} data-selected={product?.id === p.id} onClick={() => setProduct(p)} style={{ cursor: "pointer" }}>
                  <td><strong>{p.name}</strong><br /><span style={{ color: "var(--text-muted)", fontSize: 11 }}>{p.sku}</span></td>
                  <td>{money(p.effective ?? p.price)}</td>
                  <td>{p.stock}</td>
                  <td><span className="rm-badge">{product?.id === p.id ? "selected" : ""}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {product && (
          <div className="adm-form-row" style={{ marginTop: 16 }}>
            <div className="adm-field">
              <label htmlFor="pp-qty">Quantity</label>
              <input id="pp-qty" type="number" min="1" max="10" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
            </div>
          </div>
        )}
        <p className="adm-note" style={{ marginTop: 12 }}><strong>Add to bag</strong> places the piece in this customer's real cart and posts a card in chat. <strong>Share only</strong> posts the card.</p>
        <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
          <button type="button" className="adm-btn adm-btn--primary" disabled={!product}
            onClick={() => { onShare({ product_id: product.id, quantity: qty }); setOpen(false); setProduct(null); }}>Add to customer's bag</button>
          <button type="button" className="adm-btn" disabled={!product}
            onClick={() => { onShareOnly({ product_id: product.id }); setOpen(false); setProduct(null); }}>Share card only</button>
        </div>
      </AdminModal>
    </>
  );
}

function OfferCreator({ onCreate }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [list, setList] = useState([]);
  const [picked, setPicked] = useState([]);
  const [type, setType] = useState("percent");
  const [value, setValue] = useState(10);
  const [expires, setExpires] = useState(() => new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));
  const search = useCallback(() => {
    api.get(`/admin/products?query=${encodeURIComponent(query)}&status=published&limit=10`).then((d) => setList(d.products)).catch((e) => toast.error(e.message));
  }, [query, toast]);
  useEffect(() => { if (open) search(); }, [open, search]);
  const toggle = (p) => setPicked((s) => (s.find((x) => x.id === p.id) ? s.filter((x) => x.id !== p.id) : [...s, p]));

  return (
    <>
      <button type="button" className="adm-btn adm-btn--sm" data-tip="Create a server-validated discount and post it as an offer card" onClick={() => setOpen(true)}>Create offer</button>
      <AdminModal open={open} onClose={() => setOpen(false)} title="Create a special offer" wide>
        <div className="adm-toolbar__search" style={{ marginBottom: 12 }}>
          <input placeholder="Search pieces to include…" value={query} onChange={(e) => { setQuery(e.target.value); search(); }} aria-label="Search products for offer" />
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Piece</th><th>Price</th><th></th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td>{money(p.effective ?? p.price)}</td>
                  <td><button type="button" className={`adm-btn adm-btn--sm ${picked.find((x) => x.id === p.id) ? "is-on" : ""}`} onClick={() => toggle(p)}>
                    {picked.find((x) => x.id === p.id) ? "Included" : "Include"}
                  </button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="adm-form-row" style={{ marginTop: 16 }}>
          <div className="adm-field">
            <label htmlFor="of-type">Discount type</label>
            <select id="of-type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed amount (৳)</option>
            </select>
          </div>
          <div className="adm-field">
            <label htmlFor="of-value">{type === "percent" ? "Percent off (1–70)" : "Amount off (৳)"}</label>
            <input id="of-value" type="number" min="1" value={value} onChange={(e) => setValue(Number(e.target.value))} />
          </div>
          <div className="adm-field">
            <label htmlFor="of-exp">Expires</label>
            <input id="of-exp" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          </div>
        </div>
        <p className="adm-note" style={{ marginTop: 12 }}><strong>The offer becomes a real, expiring coupon</strong> scoped to the selected pieces — the server re-validates it at checkout. Customers cannot alter its value.</p>
        <button type="button" className="adm-btn adm-btn--primary" style={{ marginTop: 16 }} disabled={!picked.length}
          onClick={() => { onCreate({ type, value, product_ids: picked.map((p) => p.id), expires_at: `${expires}T23:59:59Z` }); setOpen(false); setPicked([]); }}>
          Create & send offer
        </button>
      </AdminModal>
    </>
  );
}
