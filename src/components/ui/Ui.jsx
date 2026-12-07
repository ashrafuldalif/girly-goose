/* Small shared UI pieces: head/meta manager, modal, pagination, spinner, JSON-LD, error boundary. */

import { Component } from "react";
import { useEffect, useRef } from "react";
import { IconButton } from "../ramisa/Icons.jsx";

/** Keeps a render crash from blanking the whole app; offers recovery instead. */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="rm-container rm-section" style={{ minHeight: "50vh", justifyContent: "center", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 24 }}>
          <p className="rm-eyebrow rm-label" style={{ margin: 0 }}>Something interrupted this view.</p>
          <h1 className="rm-heading-m">A brief interruption.</h1>
          <p className="rm-body" style={{ color: "var(--text-secondary)", maxWidth: 520 }}>
            The page hit an unexpected error. Your data is safe — reloading the view usually resolves it.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button type="button" className="rm-btn rm-btn--primary" onClick={() => this.setState({ error: null })}>Try again</button>
            <button type="button" className="rm-btn rm-btn--secondary" onClick={() => { window.location.href = "/"; }}>Go home</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Document title + meta description (SPA). */
export function Meta({ title, description }) {
  useEffect(() => {
    if (title) document.title = title;
    if (description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) { tag = document.createElement("meta"); tag.setAttribute("name", "description"); document.head.appendChild(tag); }
      tag.setAttribute("content", description);
    }
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }, [title, description]);
  return null;
}

/** Accessible modal — Escape to close, scroll lock, focus the dialog. */
export function Modal({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="rm-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className="rm-modal" style={wide ? { width: "min(960px, 100%)" } : undefined} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="rm-modal__head">
          <h2 className="rm-heading-s">{title}</h2>
          <IconButton name="close" label="Close" onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div role="status" aria-label={label} style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "center", padding: 48, color: "var(--text-muted)" }}>
      <span className="rm-label">Please wait…</span>
    </div>
  );
}

export function Pagination({ page, pages, onGo }) {
  if (pages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 2) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  return (
    <nav className="rm-pagination" aria-label="Pagination">
      <button type="button" disabled={page <= 1} onClick={() => onGo(page - 1)} aria-label="Previous page">←</button>
      {nums.map((n, i) => n === "…"
        ? <span key={`e${i}`} style={{ color: "var(--text-muted)" }}>…</span>
        : <button key={n} type="button" aria-current={n === page} onClick={() => onGo(n)}>{String(n).padStart(2, "0")}</button>)}
      <button type="button" disabled={page >= pages} onClick={() => onGo(page + 1)} aria-label="Next page">→</button>
    </nav>
  );
}

export function JsonLd({ data }) {
  return <script type="application/ld+json" className="rm-jsonld" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
