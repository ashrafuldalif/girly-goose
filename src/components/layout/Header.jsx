/* Site header — CMS-driven nav, transparent→solid scroll behavior, search overlay, bag with count. */

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Glyph, IconButton } from "../ramisa/Icons.jsx";
import { Wordmark } from "../ramisa/Brand.jsx";
import { useSite, useCart, useAuth, useTheme } from "../../context/AppProvider.jsx";
import { api, qs } from "../../utils/api.js";
import { money } from "../../utils/format.js";
import { cx } from "../ramisa/Primitives.jsx";

function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    setTimeout(() => inputRef.current?.focus(), 30);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  useEffect(() => {
    clearTimeout(timer.current);
    if (query.trim().length < 2) { setResults(null); return; }
    timer.current = setTimeout(async () => {
      try { setResults(await api.get(`/search/suggest${qs({ q: query.trim() })}`)); }
      catch { setResults(null); }
    }, 180);
    return () => clearTimeout(timer.current);
  }, [query]);

  if (!open) return null;
  const go = (href) => { onClose(); navigate(href); };

  return (
    <div className="rm-search-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} role="dialog" aria-modal="true" aria-label="Search">
      <div className="rm-search">
        <div className="rm-search__bar">
          <Glyph name="search" />
          <input ref={inputRef} type="search" placeholder="Search the collection…" value={query} aria-label="Search products"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && query.trim().length >= 2) go(`/collections?q=${encodeURIComponent(query.trim())}`); }} />
          <IconButton name="close" label="Close search" onClick={onClose} />
        </div>
        {results && (
          <div className="rm-search__results">
            {results.categories.length > 0 && <p className="rm-search__section">Categories</p>}
            {results.categories.map((c) => (
              <button key={c.slug} type="button" className="rm-search__result" onClick={() => go(`/collections?category=${c.slug}`)}>
                <p className="rm-label">{c.name}</p>
              </button>
            ))}
            {results.products.length > 0 && <p className="rm-search__section">Pieces</p>}
            {results.products.map((p) => (
              <button key={p.id} type="button" className="rm-search__result" onClick={() => go(`/products/${p.slug}`)}>
                <div className="rm-media" data-tone="light">{p.images[0] && <img src={p.images[0].url} alt="" loading="lazy" />}</div>
                <div><strong>{p.name}</strong><p>{p.material}</p></div>
                <span style={{ marginLeft: "auto" }}>{money(p.effective_price)}</span>
              </button>
            ))}
            {results.products.length === 0 && results.categories.length === 0 && query.trim().length >= 2 && (
              <p className="rm-body-sm" style={{ color: "var(--text-muted)" }}>Nothing found for “{query}”. Try a different word.</p>
            )}
            {query.trim().length >= 2 && (
              <button type="button" className="rm-search__result" onClick={() => go(`/collections?q=${encodeURIComponent(query.trim())}`)}>
                <p className="rm-label">See all results →</p>
              </button>
            )}
          </div>
        )}
        {!results && (
          <div className="rm-search__suggestions">
            {["Solitaire", "Eternity", "Earrings", "Pendant", "On sale"].map((s) => (
              <button key={s} type="button" className="rm-chip" style={{ minWidth: 0 }} onClick={() => go(s === "On sale" ? "/collections?on_sale=1" : `/collections?q=${encodeURIComponent(s)}`)}>{s}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MobileMenu({ open, onClose }) {
  const site = useSite();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [open, onClose]);
  if (!open) return null;
  const nav = site?.nav?.header || [];
  const go = (href) => { onClose(); navigate(href); };
  return (
    <div className="rm-mnav rm-mnav--overlay is-open" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="rm-mnav__bar">
        <IconButton name="close" label="Close menu" onClick={onClose} />
        <Wordmark size="sm" href="/" />
        <span style={{ width: 44 }} aria-hidden="true" />
      </div>
      <div className="rm-mnav__panel" style={{ display: "flex" }}>
        <nav className="rm-mnav__links" aria-label="Mobile">
          {nav.map((i) => <a key={i.label + i.href} href={i.href} onClick={(e) => { e.preventDefault(); go(i.href); }}>{i.label}</a>)}
        </nav>
        <p className="rm-label rm-eyebrow--muted" style={{ margin: 0 }}>Account</p>
        {user ? (
          <div className="rm-mnav__secondary rm-body-sm">
            <a href="/account" onClick={(e) => { e.preventDefault(); go("/account"); }}>My account</a>
            {user.account_type === "staff" && <a href="/admin" onClick={(e) => { e.preventDefault(); go("/admin"); }}>Studio (CMS)</a>}
            <button type="button" style={{ background: "none", border: 0, color: "inherit", cursor: "pointer", padding: 0, minHeight: 44, font: "inherit" }}
              onClick={async () => { await logout(); onClose(); navigate("/"); }}>Sign out</button>
          </div>
        ) : (
          <div className="rm-mnav__secondary rm-body-sm">
            <a href="/login" onClick={(e) => { e.preventDefault(); go("/login"); }}>Sign in</a>
            <a href="/register" onClick={(e) => { e.preventDefault(); go("/register"); }}>Create account</a>
          </div>
        )}
        <div className="rm-mnav__secondary rm-body-sm">
          <a href="/pages/contact" onClick={(e) => { e.preventDefault(); go("/pages/contact"); }}>Client services</a>
          <a href="/pages/shipping-returns" onClick={(e) => { e.preventDefault(); go("/pages/shipping-returns"); }}>Shipping & returns</a>
        </div>
      </div>
    </div>
  );
}

export function Header() {
  const site = useSite();
  const { count } = useCart();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const isHome = location.pathname === "/";
  const [overHero, setOverHero] = useState(isHome);

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 24);
      setOverHero(isHome && window.scrollY <= 24);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [isHome]);

  useEffect(() => { setOverHero(isHome && window.scrollY <= 24); }, [location.pathname, isHome]);

  const solid = scrolled || !overHero;
  const nav = site?.nav?.header || [];
  const announcement = site?.settings?.["shipping.announcement"] || "";
  // "a · b · c" → clean segments. Desktop shows all inline; phones cross-fade one at a time.
  const segments = useMemo(() => announcement.split("·").map((t) => t.trim()).filter(Boolean), [announcement]);
  const [announceIdx, setAnnounceIdx] = useState(0);
  useEffect(() => {
    if (segments.length < 2) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setInterval(() => setAnnounceIdx((i) => (i + 1) % segments.length), 4200);
    return () => clearInterval(id);
  }, [segments.length]);

  return (
    <>
      {segments.length > 0 && (
        <div className="rm-announce" role="note">
          {segments.map((t, i) => (
            <span key={t} className="rm-announce__item" data-active={i === announceIdx ? "" : undefined}>{t}</span>
          ))}
        </div>
      )}
      <header className={cx("rm-header", scrolled && "is-scrolled")} data-appearance={solid ? "solid" : "transparent"}
        style={{ position: "sticky", top: 0, zIndex: 120 }}>
        <div className="rm-header__left">
          <IconButton name="menu" label="Open menu" className="rm-header__burger" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} />
          <Wordmark href="/" />
        </div>
        <nav className="rm-nav rm-label" aria-label="Primary">
          {nav.map((i) => (
            // NavLink only for clean static paths — query-string links would all
            // match /collections and wrongly carry aria-current on every PLP view.
            i.href.startsWith("/") && !i.href.includes("?") && !i.href.startsWith("/pages/") && !i.href.startsWith("/#")
              ? <NavLink key={i.label + i.href} to={i.href}>{i.label}</NavLink>
              : <a key={i.label + i.href} href={i.href} aria-current={undefined} onClick={(e) => { if (i.href.startsWith("/")) { e.preventDefault(); navigate(i.href); } }}>{i.label}</a>
          ))}
        </nav>
        <div className="rm-header__actions">
          <IconButton name={theme === "dark" ? "sun" : "moon"}
            label={theme === "dark" ? "Switch to bright mode" : "Switch to dark mode"}
            data-tip={theme === "dark" ? "Bright mode — soft ivory surfaces" : "Dark mode — cinematic surfaces"}
            data-tip-down onClick={toggleTheme} />
          <IconButton name="search" label="Search" data-tip="Search pieces, categories and collections" data-tip-down onClick={() => setSearchOpen(true)} />
          <IconButton name="account" label={user ? "My account" : "Sign in"} data-tip={user ? "My account — orders, wishlist, settings" : "Sign in or create an account"} data-tip-down onClick={() => navigate(user ? "/account" : "/login")} />
          <span style={{ position: "relative", display: "inline-flex" }}>
            <IconButton name="bag" label={`Bag, ${count} item${count === 1 ? "" : "s"}`} onClick={() => navigate("/cart")} />
            {count > 0 && (
              <span key={count} className="rm-cart-count" aria-hidden="true" style={{ position: "absolute", top: 8, right: 6, minWidth: 16, height: 16, padding: "0 4px", background: "var(--accent-precious)", color: "var(--action-text)", font: "500 9px/16px var(--font-body)", borderRadius: "999px" }}>
                {count > 9 ? "9+" : count}
              </span>
            )}
          </span>
        </div>
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
