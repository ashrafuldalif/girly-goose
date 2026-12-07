import { useEffect, useId, useRef, useState } from "react";
import { Glyph } from "./Icons.jsx";

export const cx = (...a) => a.filter(Boolean).join(" ");

/** Pointer-driven cloth bend: sets --bend-x/--bend-y (-0.5…0.5) on the media frame. */
export const bendProps = {
  onPointerMove(e) {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !r.height) return;
    e.currentTarget.style.setProperty("--bend-x", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    e.currentTarget.style.setProperty("--bend-y", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  },
  onPointerLeave(e) {
    e.currentTarget.style.setProperty("--bend-x", "0");
    e.currentTarget.style.setProperty("--bend-y", "0");
  },
};

export function Eyebrow({ children, tone = "precious", as: Tag = "p", className }) {
  return <Tag className={cx("rm-label", "rm-eyebrow", tone !== "precious" && `rm-eyebrow--${tone}`, className)}>{children}</Tag>;
}

/**
 * Button. `state` forces a visual state for documentation only
 * (hover | focus | disabled | loading); real :hover / :focus-visible work without it.
 */
export function Button({ emphasis = "primary", state, loading, disabled, loadingLabel = "Please wait…",
  className, children, type = "button", onClick, ...rest }) {
  const isLoading = loading || state === "loading";
  return (
    <button type={type} className={cx("rm-btn", `rm-btn--${emphasis}`, className)}
      data-state={state} disabled={disabled || state === "disabled"}
      aria-busy={isLoading || undefined}
      onClick={isLoading ? (e) => e.preventDefault() : onClick} {...rest}>
      {isLoading ? loadingLabel : children}
    </button>
  );
}

export function TextLink({ as: Tag = "a", state, arrow = true, className, children, ...rest }) {
  return (
    <Tag className={cx("rm-link", "rm-label", className)} data-state={state}
      {...(Tag === "button" ? { type: "button" } : {})} {...rest}>
      {children}{arrow && <Glyph name="arrow" className="rm-link__arrow" aria-hidden="true" style={{ width: 16, height: 16 }} />}
    </Tag>
  );
}

/**
 * Email field. status: default | focus | filled | error | disabled | confirmed.
 * `error` (string) and `confirmed` (bool) can be passed instead of `state`.
 * "Confirmed" must only be shown after a real service response.
 */
export function EmailField({ id, name = "email", label = "Email address", placeholder = "Your email address",
  helper = "Private by design. Unsubscribe at any time.", value, defaultValue, onChange,
  state, error, confirmed, disabled, className, ...rest }) {
  const auto = useId();
  const fid = id || auto;
  const status = state || (error ? "error" : confirmed ? "confirmed" : disabled ? "disabled" : "default");
  const message = status === "error" ? (typeof error === "string" ? error : "Please enter a valid email address.")
    : status === "confirmed" ? "✓ Subscription confirmed by service." : helper;
  const controlled = value !== undefined;
  return (
    <div className={cx("rm-field", className)} data-state={status}>
      <label className="rm-label rm-field__label" htmlFor={fid}>{label}</label>
      <input id={fid} name={name} type="email" autoComplete="email" className="rm-field__input"
        placeholder={placeholder} disabled={disabled || status === "disabled"}
        readOnly={status === "confirmed" || (controlled && !onChange)}
        aria-invalid={status === "error" || undefined} aria-describedby={`${fid}-help`}
        {...(controlled ? { value } : { defaultValue })} onChange={onChange} {...rest} />
      <p id={`${fid}-help`} className="rm-caption rm-field__help" role={status === "error" ? "alert" : undefined}>{message}</p>
    </div>
  );
}

export function SizeOption({ size, selected, unavailable, state, onClick }) {
  return (
    <button type="button" className="rm-size" aria-pressed={!!selected} disabled={unavailable}
      data-state={state} onClick={onClick} aria-label={unavailable ? `Size ${size}, unavailable` : `Size ${size}`}>
      {size}
    </button>
  );
}

export function FilterChip({ label, pressed, state, onToggle }) {
  return (
    <button type="button" className="rm-chip" aria-pressed={!!pressed} data-state={state} onClick={onToggle}>{label}</button>
  );
}

/** Disclosure: button + aria-expanded/aria-controls. Space/Enter toggle natively. */
export function Disclosure({ title, children, variant = "box", defaultOpen = false, open: openProp, onToggle }) {
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const id = useId();
  return (
    <div className={cx("rm-disclosure", `rm-disclosure--${variant}`)}>
      <button type="button" className="rm-disclosure__trigger" aria-expanded={open} aria-controls={id}
        onClick={() => { setInner(!open); onToggle?.(!open); }}>
        <span>{title}</span>
        <span className="rm-icon rm-icon--static"><Glyph name={open ? "minus" : "plus"} /></span>
      </button>
      <div id={id} role="region" hidden={!open} className="rm-disclosure__panel">{children}</div>
    </div>
  );
}

/** Image slot. Pass `src` for real photography; without it a tonal placeholder renders. */
export function Media({ src, alt = "", tone = "dark", className, children, ...rest }) {
  return (
    <div className={cx("rm-media", className)} data-tone={tone} {...(!src && alt ? { role: "img", "aria-label": alt } : {})} {...rest}>
      {src && <img src={src} alt={alt} loading="lazy" />}
      {children}
    </div>
  );
}

/** Reveals once with a 24px lift (CSS disables it for reduced motion). */
export function Reveal({ as: Tag = "div", className, children }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={cx("rm-reveal", seen && "is-visible", className)}>{children}</Tag>;
}
