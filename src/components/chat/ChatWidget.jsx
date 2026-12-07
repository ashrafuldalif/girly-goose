/* Customer support chat — floating concierge window.
   Desktop: draggable, minimizable, closable. Mobile: full screen.
   Near real-time via polling; guests are invited to sign in. */

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconButton, Glyph } from "../ramisa/Icons.jsx";
import { useAuth, useToast } from "../../context/AppProvider.jsx";
import { api } from "../../utils/api.js";
import { money } from "../../utils/format.js";

export function ChatWidget() {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [unread, setUnread] = useState(0);
  const [messages, setMessages] = useState([]);
  const [conv, setConv] = useState(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [pos, setPos] = useState(null); // dragged position {x, y}
  const listRef = useRef(null);
  const lastIdRef = useRef(0);

  /* unread badge poll while closed (signed-in users only) */
  useEffect(() => {
    if (!user || open) return undefined;
    let alive = true;
    const tick = () => { api.get("/chat/unread").then((d) => { if (alive) setUnread(d.unread || 0); }).catch(() => {}); };
    tick();
    const t = setInterval(tick, 15000);
    return () => { alive = false; clearInterval(t); };
  }, [user, open]);

  const scrollDown = () => { requestAnimationFrame(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }); };

  /* open → init + full fetch + poll */
  useEffect(() => {
    if (!open || !user) return undefined;
    let alive = true;
    const poll = async () => {
      try {
        const d = await api.get(`/chat/messages${lastIdRef.current ? `?after=${lastIdRef.current}` : ""}`);
        if (!alive) return;
        setConv(d.conversation);
        if (d.messages.length) {
          lastIdRef.current = d.messages[d.messages.length - 1].id;
          setMessages((m) => {
            const seen = new Set(m.map((x) => x.id));
            return [...m, ...d.messages.filter((x) => !seen.has(x.id))];
          });
        }
        setUnread(0);
        scrollDown();
      } catch { /* transient */ }
    };
    poll();
    const t = setInterval(poll, 3500);
    return () => { alive = false; clearInterval(t); };
  }, [open, user]);

  const send = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const d = await api.post("/chat/messages", { body: text });
      setDraft("");
      lastIdRef.current = Math.max(lastIdRef.current, d.id);
      setMessages((m) => [...m, { id: d.id, sender_type: "customer", sender_name: "You", kind: "text", body: text, created_at: d.created_at }]);
      scrollDown();
    } catch (err) { toast.error(err.message); }
    finally { setSending(false); }
  };

  /* desktop drag (pointer events on the header grip) */
  const dragRef = useRef(null);
  const onDragStart = (e) => {
    if (window.innerWidth < 640) return;
    const start = { mx: e.clientX, my: e.clientY };
    const rect = e.currentTarget.closest(".chat-panel").getBoundingClientRect();
    dragRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    const move = (ev) => {
      const x = Math.max(8, Math.min(window.innerWidth - rect.width - 8, ev.clientX - dragRef.current.dx));
      const y = Math.max(8, Math.min(window.innerHeight - 80, ev.clientY - dragRef.current.dy));
      setPos({ x, y });
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    e.preventDefault();
  };

  if (!user) {
    return (
      <div className="chat-launcher" data-open={open}>
        <IconButton name="chat" label="Customer support chat" onClick={() => setOpen(!open)} />
        {open && (
          <div className="chat-panel chat-panel--guest" style={pos ? { left: pos.x, top: pos.y } : undefined}>
            <div className="chat-head" onPointerDown={onDragStart}>
              <span className="rm-label">Client concierge</span>
              <IconButton name="close" label="Close chat" onClick={() => setOpen(false)} />
            </div>
            <div className="chat-guest">
              <Glyph name="chat" />
              <p className="rm-body-sm">Sign in to chat with our client concierge about pieces, offers and your orders.</p>
              <Link className="rm-btn rm-btn--primary" to="/login" onClick={() => setOpen(false)}>Sign in</Link>
              <Link className="rm-link rm-label" to="/pages/contact" onClick={() => setOpen(false)}>Or use the contact form</Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="chat-launcher" data-open={open}>
      {!open && (
        <IconButton name="chat" label={`Customer support chat${unread ? `, ${unread} unread` : ""}`} onClick={() => setOpen(true)} />
      )}
      {unread > 0 && !open && <span className="chat-unread" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      {open && !minimized && (
        <div className="chat-panel" style={pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : undefined} role="dialog" aria-label="Customer support chat">
          <div className="chat-head" onPointerDown={onDragStart}>
            <div className="chat-head__id">
              <strong>Client concierge</strong>
              <span>{conv?.status === "closed" ? "Closed" : conv?.assigned_to ? "With our team" : "Typically replies within the hour"}</span>
            </div>
            <div className="chat-head__btns">
              <IconButton name="minus" label="Minimize chat" onClick={() => setMinimized(true)} />
              <IconButton name="close" label="Close chat" onClick={() => { setOpen(false); setMinimized(false); }} />
            </div>
          </div>
          <div className="chat-msgs" ref={listRef} aria-live="polite">
            {messages.length === 0 && (
              <p className="chat-hello rm-body-sm">Good day — how may we help? Ask about pieces, sizing, orders or anything at all.</p>
            )}
            {messages.map((m) => <ChatMessage key={m.id} m={m} />)}
          </div>
          <form className="chat-composer" onSubmit={send}>
            <label className="rm-sr" htmlFor="chat-input">Message</label>
            <input id="chat-input" placeholder="Write a message…" value={draft} maxLength={2000}
              onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
            <button type="submit" className="chat-send" disabled={sending || !draft.trim()} aria-label="Send message">
              <Glyph name="arrow" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function ChatMessage({ m }) {
  const meta = m.meta || {};
  if (m.kind === "system") {
    return <p className="chat-sys rm-caption">{m.body}</p>;
  }
  if (m.kind === "product") {
    return (
      <div className={`chat-row ${m.sender_type === "customer" ? "chat-row--me" : ""}`}>
        <div className="chat-bubble chat-bubble--card">
          <span className="chat-who rm-caption">{m.sender_name}</span>
          <Link className="chat-product" to={`/products/${meta.slug || ""}`} onClick={(e) => { if (!meta.slug) e.preventDefault(); }}>
            <span className="rm-media" data-tone="light">{meta.image && <img src={meta.image} alt={meta.name} loading="lazy" />}</span>
            <span className="chat-product__info">
              <strong>{meta.name}</strong>
              <span>{money(meta.price)}{meta.original && meta.original !== meta.price ? <> <s className="rm-price__was">{money(meta.original)}</s></> : ""}</span>
              {meta.variant && <span className="rm-caption">{meta.variant}</span>}
              {meta.quantity ? <span className="rm-caption">Qty {meta.quantity}</span> : null}
              {meta.addedToCart && <span className="chat-added">Added to your bag ✓</span>}
            </span>
          </Link>
          <p className="rm-body-sm chat-text">{m.body}</p>
          <time className="rm-caption">{fmt(m.created_at)}</time>
        </div>
      </div>
    );
  }
  if (m.kind === "offer") {
    return (
      <div className={`chat-row ${m.sender_type === "customer" ? "chat-row--me" : ""}`}>
        <div className="chat-bubble chat-bubble--offer">
          <span className="chat-who rm-caption">{m.sender_name}</span>
          <span className="chat-offer__flag rm-label">Special offer · Owner's deal</span>
          <p className="rm-body-sm chat-text">{m.body}</p>
          <div className="chat-offer__list">
            {(meta.products || []).map((p) => (
              <div className="chat-offer__item" key={p.productId}>
                <strong>{p.name}</strong>
                <span className="rm-price"><span className="rm-price__current">{money(p.discounted)}</span>
                  {p.original !== p.discounted && <span className="rm-price__was">{money(p.original)}</span>}</span>
              </div>
            ))}
          </div>
          <p className="rm-caption">Code <strong>{meta.code}</strong> · {meta.type === "percent" ? `${meta.value}% off` : `${money(meta.value)} off`} · applies to these pieces at checkout{meta.expiresAt ? ` · until ${new Date(meta.expiresAt).toLocaleDateString("en-GB")}` : ""}</p>
          <time className="rm-caption">{fmt(m.created_at)}</time>
        </div>
      </div>
    );
  }
  if (m.kind === "checkout") {
    return (
      <div className={`chat-row ${m.sender_type === "customer" ? "chat-row--me" : ""}`}>
        <div className="chat-bubble chat-bubble--card">
          <span className="chat-who rm-caption">{m.sender_name}</span>
          <p className="rm-body-sm chat-text">{m.body}</p>
          <Link className="rm-btn rm-btn--primary" to={meta.href || "/checkout"}>Go to checkout</Link>
          <time className="rm-caption">{fmt(m.created_at)}</time>
        </div>
      </div>
    );
  }
  return (
    <div className={`chat-row ${m.sender_type === "customer" ? "chat-row--me" : ""}`}>
      <div className="chat-bubble">
        {m.sender_type !== "customer" && <span className="chat-who rm-caption">{m.sender_name}</span>}
        <p className="rm-body-sm chat-text">{m.body}</p>
        <time className="rm-caption">{fmt(m.created_at)}</time>
      </div>
    </div>
  );
}

const fmt = (iso) => { try { return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };
