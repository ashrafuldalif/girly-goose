import { useEffect, useRef, useState } from "react";
import { IconButton } from "./Icons.jsx";
import { EmailField, Eyebrow, Media, TextLink, cx } from "./Primitives.jsx";

export function Wordmark({ size, href, className }) {
  const Tag = href ? "a" : "p";
  return (
    <Tag className={cx("rm-wordmark", size === "sm" && "rm-wordmark--sm", className)} {...(href ? { href, "aria-label": "GIRLY GOOSE home" } : {})}>
      <img className="rm-wordmark__logo rm-wordmark__logo--light" src="/media/brand/girly-goose-light.png" alt="GIRLY GOOSE" />
      <img className="rm-wordmark__logo rm-wordmark__logo--dark" src="/media/brand/girly-goose-dark.png" alt="GIRLY GOOSE" />
    </Tag>
  );
}

const NAV = [{ label: "Collections", href: "#" }, { label: "High jewelry", href: "#" }, { label: "Our world", href: "#" }];

/** appearance: "transparent" | "solid" | "auto" (transparent over media, solid after scroll). */
export function DesktopHeader({ appearance = "auto", items = NAV, onSearch, onAccount, onBag, className }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (appearance !== "auto") return undefined;
    const on = () => setScrolled(window.scrollY > 24);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [appearance]);
  const solid = appearance === "solid" || (appearance === "auto" && scrolled);
  return (
    <header className={cx("rm-header", className)} data-appearance={solid ? "solid" : "transparent"}>
      <nav className="rm-nav rm-label" aria-label="Primary">
        {items.map((i) => <a key={i.label} href={i.href}>{i.label}</a>)}
      </nav>
      <Wordmark href="/" />
      <div className="rm-header__actions">
        <IconButton name="search" label="Search" onClick={onSearch} />
        <IconButton name="account" label="Account" onClick={onAccount} />
        <IconButton name="bag" label="Bag" onClick={onBag} />
      </div>
    </header>
  );
}

const MEGA = {
  groups: [
    { title: "By category", links: ["Rings", "Earrings", "Necklaces", "Bracelets"] },
    { title: "By collection", links: ["The signature collection", "Sculptures of light", "Explore all jewelry"] },
  ],
  featured: { label: "The signature collection", href: "#" },
};

/** Anchor below the header. Close on Escape, outside click or navigation (handle in the parent). */
export function MegaMenu({ groups = MEGA.groups, featured = MEGA.featured, image, id }) {
  return (
    <div className="rm-mega" id={id}>
      {groups.map((g) => (
        <nav key={g.title} className="rm-mega__col" aria-label={g.title}>
          <Eyebrow>{g.title}</Eyebrow>
          {g.links.map((l) => <a key={l} href="#">{l}</a>)}
        </nav>
      ))}
      <a className="rm-mega__featured" href={featured.href}>
        <Media src={image} alt="" tone="dark" />
        <span className="rm-label">{featured.label} →</span>
      </a>
    </div>
  );
}

/**
 * Mobile navigation. Dialog with Escape-to-close, scroll lock, and focus return.
 * `inline` renders in-flow (for docs); otherwise the open panel is a full-screen overlay.
 */
export function MobileNavigation({ open: openProp, onOpenChange, links = ["Collections", "High jewelry", "Our world", "The atelier"],
  secondary = ["Client services", "Shipping & returns", "Contact"], inline = false }) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const trigger = useRef(null);
  const closeBtn = useRef(null);
  const set = (v) => { setInner(v); onOpenChange?.(v); };

  useEffect(() => {
    if (!open || inline) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") { set(false); trigger.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    closeBtn.current?.focus();
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, inline]);

  return (
    <div className={cx("rm-mnav", !inline && "rm-mnav--overlay", open && "is-open")} {...(open && !inline ? { role: "dialog", "aria-modal": "true", "aria-label": "Menu" } : {})}>
      <div className="rm-mnav__bar">
        {open
          ? <IconButton ref={closeBtn} name="close" label="Close menu" onClick={() => { set(false); trigger.current?.focus(); }} />
          : <button ref={trigger} type="button" className="rm-icon" aria-label="Open menu" aria-expanded="false" aria-controls="rm-mnav-panel" onClick={() => set(true)}><svg className="rm-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" aria-hidden="true"><path d="M3 8h18M3 16h18" /></svg></button>}
        <Wordmark size="sm" />
        <IconButton name="bag" label="Bag" />
      </div>
      <div className="rm-mnav__panel" id="rm-mnav-panel" hidden={!open}>
        <nav className="rm-mnav__links" aria-label="Mobile">
          {links.map((l) => <a key={l} href="#">{l}</a>)}
        </nav>
        <Eyebrow tone="muted">Search  /  Account</Eyebrow>
        <div className="rm-mnav__secondary rm-body-sm">{secondary.map((l) => <a key={l} href="#">{l}</a>)}</div>
      </div>
    </div>
  );
}

/**
 * Testimonial template. NOT a review: render only authentic, approved content.
 * Set `template` to show the placeholder note; show `verified` only for real purchases.
 */
export function Testimonial({ quotation = "[Approved customer quotation]", name = "[Customer name]", verified = false,
  template = true, index = 1, total = 3, onPrev, onNext }) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    <figure className="rm-testimonial">
      <Eyebrow>Real stories / Editorial review module</Eyebrow>
      <blockquote className="rm-display-l" style={{ margin: 0 }}>{quotation}</blockquote>
      <figcaption className="rm-body">{name}</figcaption>
      {verified && <Eyebrow tone="secondary">Verified purchase</Eyebrow>}
      {template && <p className="rm-caption" style={{ color: "var(--text-muted)" }}>TEMPLATE ONLY · Not customer feedback. Publish only with an authentic, approved review.</p>}
      <div className="rm-testimonial__nav">
        <p className="rm-body-sm" aria-live="polite">{pad(index)} / {pad(total)}</p>
        <IconButton className="rm-testimonial__prev" name="arrow" label="Previous review" onClick={onPrev} />
        <IconButton name="arrow" label="Next review" onClick={onNext} />
      </div>
    </figure>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Newsletter. `status` ("idle" | "error" | "confirmed") can be forced for docs.
 * Otherwise `onSubscribe(email)` must resolve truthy for "confirmed" — success is never faked.
 */
export function Newsletter({ status: forced, defaultValue, onSubscribe, privacyHref = "#",
  eyebrow = "The private view", headline = "Be part of\nsomething rare.",
  supportingText = "New collections, intimate stories and a closer look at the world of GIRLY GOOSE." }) {
  const [status, setStatus] = useState("idle");
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState(defaultValue ?? "");
  const current = forced ?? status;

  async function submit(e) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) { setStatus("error"); return; }
    if (!onSubscribe) return;
    setPending(true);
    try { setStatus((await onSubscribe(email)) ? "confirmed" : "error"); } catch { setStatus("error"); }
    setPending(false);
  }

  return (
    <section className="rm-newsletter" aria-label="Newsletter">
      <div className="rm-newsletter__invite">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="rm-display-l rm-pre">{headline}</h2>
        <p className="rm-body">{supportingText}</p>
      </div>
      <form className="rm-newsletter__form" onSubmit={submit} noValidate>
        <EmailField value={email} onChange={(e) => { setEmail(e.target.value); if (status === "error") setStatus("idle"); }}
          state={current === "error" ? "error" : current === "confirmed" ? "confirmed" : undefined} />
        {current === "confirmed"
          ? <TextLink href="#">Preferences</TextLink>
          : <TextLink as="button" type="submit" aria-busy={pending || undefined}>Join the private view</TextLink>}
        <p className="rm-caption rm-newsletter__legal">
          {current === "confirmed" ? "REFERENCE STATE / Display only after service confirms subscription."
            : <>By subscribing, you agree to the <a href={privacyHref} style={{ color: "inherit" }}>Privacy policy</a>.</>}
        </p>
      </form>
    </section>
  );
}

const FOOT = {
  identity: "Singular jewelry.\nEnduring expression.",
  columns: [
    { title: "Explore", links: ["All jewelry", "Collections", "Our world", "The atelier"] },
    { title: "Client services", links: ["Contact us", "FAQs", "Shipping & returns", "Care guide"] },
    { title: "Follow", links: ["Instagram ↗", "Pinterest ↗", "The private view"] },
  ],
  legal: ["Privacy policy", "Terms & conditions", "Cookie preferences"],
};

export function Footer({ identity = FOOT.identity, columns = FOOT.columns, legal = FOOT.legal, year = new Date().getFullYear(), payments }) {
  return (
    <footer className="rm-footer">
      <div className="rm-footer__nav">
        <div className="rm-footer__brand">
          <Wordmark />
          <p className="rm-body rm-pre">{identity}</p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} className="rm-footer__col rm-body-sm" aria-label={c.title}>
            <Eyebrow>{c.title}</Eyebrow>
            {c.links.map((l) => <a key={l} href="#">{l}</a>)}
          </nav>
        ))}
      </div>
      <div className="rm-footer__legal rm-caption">
        <p className="rm-footer__legal-row">
          <span>© {year} GIRLY GOOSE</span>
          {legal.map((l) => <a key={l} href="#" className="rm-label" style={{ textTransform: "uppercase" }}>{l}</a>)}
        </p>
        <p>{payments || "PAYMENT METHODS / Display approved methods from the configured commerce provider."}</p>
      </div>
    </footer>
  );
}
