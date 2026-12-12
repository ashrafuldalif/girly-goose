/* Customer support chat — floating concierge window with the goose companion.
   Desktop: draggable, minimizable, closable; the goose perches on the panel.
   Mobile: bottom sheet with the goose perched above. Near real-time via polling;
   guests are invited to sign in. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconButton, Glyph } from "../ramisa/Icons.jsx";
import { useAuth, useTheme, useToast } from "../../context/AppProvider.jsx";
import { api } from "../../utils/api.js";
import { money } from "../../utils/format.js";
import "./goose.css";

const REDUCED = "(prefers-reduced-motion: reduce)";

export function ChatWidget() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [unread, setUnread] = useState(0);
  const [messages, setMessages] = useState([]);
  const [conv, setConv] = useState(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [pos, setPos] = useState(null); // dragged launcher position {x, y}
  const [dragging, setDragging] = useState(false);
  const [hintOn, setHintOn] = useState(false);
  const [gooseReady, setGooseReady] = useState(false);
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia(REDUCED).matches);

  const listRef = useRef(null);
  const lastIdRef = useRef(0);
  const lastCountRef = useRef(0);
  const launcherRef = useRef(null);
  const stageRef = useRef(null);
  const engineRef = useRef(null);
  const themeRef = useRef(theme);
  const openRef = useRef(open);
  const minimizedRef = useRef(minimized);
  const reducedRef = useRef(reduced);

  themeRef.current = theme;
  openRef.current = open;
  minimizedRef.current = minimized;
  reducedRef.current = reduced;

  const panelVisible = open && !minimized;
  const showLauncher = !panelVisible;

  /* ---------------------------------------------------------------- motion */
  useEffect(() => {
    const mq = window.matchMedia(REDUCED);
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  /* ---------------------------------------------------------------- engine */
  useEffect(() => {
    let cancelled = false;
    let engine = null;
    (async () => {
      try {
        const { createGoose } = await import("./gooseEngine.js");
        if (cancelled || !stageRef.current) return;
        engine = createGoose({
          host: stageRef.current,
          theme: themeRef.current,
          reducedMotion: reducedRef.current,
        });
        engineRef.current = engine;
        engine.setOpen(openRef.current && !minimizedRef.current);
        setGooseReady(true);
      } catch (err) {
        stageRef.current?.querySelector("canvas")?.remove();
        console.warn("Goose companion unavailable:", err);
      }
    })();
    return () => {
      cancelled = true;
      engine?.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, []);

  useEffect(() => { engineRef.current?.setTheme(theme); }, [theme, gooseReady]);
  useEffect(() => { engineRef.current?.setReducedMotion(reduced); }, [reduced, gooseReady]);

  /* wave when the panel appears; settle when it folds back to the launcher */
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setOpen(panelVisible);
    engine.react("wave", panelVisible ? 2100 : 1200);
  }, [panelVisible, gooseReady]);

  /* the nudge — occasional, never while the panel is open */
  useEffect(() => {
    if (!gooseReady || !showLauncher || reduced) {
      setHintOn(false);
      return undefined;
    }
    let hideTimer;
    const show = () => {
      setHintOn(true);
      const engine = engineRef.current;
      if (engine && (engine.mode === "idle" || engine.mode === "sleepy")) engine.react("attention", 3200);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setHintOn(false), 5600);
    };
    const first = setTimeout(show, 4400);
    return () => { clearTimeout(first); clearTimeout(hideTimer); };
  }, [gooseReady, showLauncher, reduced]);

  /* a different account starts clean */
  useEffect(() => {
    setUnread(0);
    setMessages([]);
    setConv(null);
    lastIdRef.current = 0;
    lastCountRef.current = 0;
  }, [user?.id]);

  /* ---------------------------------------------------------------- unread badge */
  useEffect(() => {
    if (!user || panelVisible) return undefined;
    let alive = true;
    const tick = () => { api.get("/chat/unread").then((d) => { if (alive) setUnread(d.unread || 0); }).catch(() => {}); };
    tick();
    const t = setInterval(tick, 15000);
    return () => { alive = false; clearInterval(t); };
  }, [user, panelVisible]);

  const scrollDown = () => { requestAnimationFrame(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }); };

  /* ---------------------------------------------------------------- message polling */
  useEffect(() => {
    if (!panelVisible || !user) return undefined;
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
  }, [panelVisible, user]);

  /* inbound messages animate the goose */
  useEffect(() => {
    if (messages.length > lastCountRef.current) {
      const last = messages[messages.length - 1];
      if (last && last.sender_type !== "customer") engineRef.current?.react("talking", 2600);
    }
    lastCountRef.current = messages.length;
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    engineRef.current?.setBusy(true);
    engineRef.current?.react("thinking");
    try {
      const d = await api.post("/chat/messages", { body: text });
      setDraft("");
      lastIdRef.current = Math.max(lastIdRef.current, d.id);
      setMessages((m) => [...m, { id: d.id, sender_type: "customer", sender_name: "You", kind: "text", body: text, created_at: d.created_at }]);
      engineRef.current?.react("happy", 1800);
      scrollDown();
    } catch (err) {
      engineRef.current?.react("oops", 2400);
      toast.error(err.message);
    } finally {
      setSending(false);
      engineRef.current?.setBusy(false);
    }
  };

  /* ---------------------------------------------------------------- open / close */
  const openChat = useCallback(() => {
    setHintOn(false);
    setOpen(true);
    setMinimized(false);
    engineRef.current?.wake();
  }, []);

  const closeChat = useCallback(() => {
    setOpen(false);
    setMinimized(false);
    setPos(null);
  }, []);

  const minimizeChat = useCallback(() => {
    setMinimized(true);
    engineRef.current?.react("wave", 1200);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (ev) => { if (ev.key === "Escape") closeChat(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeChat]);

  /* ---------------------------------------------------------------- drag */
  const onDragStart = (e) => {
    if (e.target.closest("button, a")) return;
    if (window.matchMedia("(max-width: 899px)").matches) return;
    const launcher = launcherRef.current;
    if (!launcher) return;
    const rect = launcher.getBoundingClientRect();
    const offset = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    const width = rect.width;
    const maxY = Math.max(8, window.innerHeight - 80);
    const minY = Math.min(260, maxY);
    setDragging(true);
    const move = (ev) => {
      const x = Math.max(8, Math.min(window.innerWidth - width - 8, ev.clientX - offset.x));
      const y = Math.max(minY, Math.min(maxY, ev.clientY - offset.y));
      setPos({ x, y });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragging(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    e.preventDefault();
  };

  /* keep the pane in view if the viewport changes after a drag */
  useLayoutEffect(() => {
    if (!pos) return undefined;
    const onResize = () => {
      if (window.innerWidth < 900) { setPos(null); return; }
      setPos((p) => {
        if (!p) return p;
        const el = launcherRef.current;
        const width = el ? el.offsetWidth : 360;
        return { x: Math.min(p.x, Math.max(8, window.innerWidth - width - 8)), y: Math.min(p.y, Math.max(8, window.innerHeight - 80)) };
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [pos]);

  /* ---------------------------------------------------------------- markup */
  const panel = user ? (
    <div className="chat-panel" role="dialog" aria-label="Customer support chat">
      <div className="chat-head" onPointerDown={onDragStart}>
        <div className="chat-head__id">
          <strong>Client concierge</strong>
          <span>{conv?.status === "closed" ? "Closed" : conv?.assigned_to ? "With our team" : "Typically replies within the hour"}</span>
        </div>
        <div className="chat-head__btns">
          <IconButton name="minus" label="Minimize chat" onClick={minimizeChat} />
          <IconButton name="close" label="Close chat" onClick={closeChat} />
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
          onChange={(e) => {
            setDraft(e.target.value);
            const engine = engineRef.current;
            if (!sending && engine && (engine.mode === "idle" || engine.mode === "sleepy")) engine.react("listening", 1800);
          }} autoComplete="off" />
        <button type="submit" className="chat-send" disabled={sending || !draft.trim()} aria-label="Send message">
          <Glyph name="arrow" />
        </button>
      </form>
    </div>
  ) : (
    <div className="chat-panel chat-panel--guest" role="dialog" aria-label="Client concierge">
      <div className="chat-head" onPointerDown={onDragStart}>
        <span className="rm-label">Client concierge</span>
        <IconButton name="close" label="Close chat" onClick={closeChat} />
      </div>
      <div className="chat-guest">
        <Glyph name="chat" />
        <p className="rm-body-sm">Sign in to chat with our client concierge about pieces, offers and your orders.</p>
        <Link className="rm-btn rm-btn--primary" to="/login" onClick={closeChat}>Sign in</Link>
        <Link className="rm-link rm-label" to="/pages/contact" onClick={closeChat}>Or use the contact form</Link>
      </div>
    </div>
  );

  return (
    <div
      ref={launcherRef}
      className={`chat-launcher ${panelVisible ? "is-open" : ""} ${user ? "" : "is-guest"} ${gooseReady ? "is-ready" : ""} ${dragging ? "is-dragging" : ""}`}
      style={pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : undefined}
    >
      <div ref={stageRef} className={`goose-stage ${gooseReady ? "is-ready" : ""}`}>
        {showLauncher && gooseReady && (
          <>
            <button
              type="button"
              className="goose-hit"
              aria-label={`Chat with the client concierge${unread ? `, ${unread} unread` : ""}`}
              aria-expanded={false}
              onClick={openChat}
              onPointerEnter={() => setHintOn(true)}
              onPointerLeave={() => setHintOn(false)}
            />
            <div className={`chat-hint ${hintOn ? "is-on" : ""}`} aria-hidden="true">
              <i /> Concierge
            </div>
          </>
        )}
      </div>

      {showLauncher && unread > 0 && (
        <span className="chat-unread" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>
      )}

      {showLauncher && !gooseReady && (
        <span className="chat-fallback">
          <IconButton
            name="chat"
            label={`Customer support chat${unread ? `, ${unread} unread` : ""}`}
            onClick={openChat}
          />
        </span>
      )}

      {panelVisible && panel}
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
