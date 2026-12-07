/* Site footer — fully CMS-driven (identity, columns, legal, socials, payment note). */

import { Link } from "react-router-dom";
import { Wordmark } from "../ramisa/Brand.jsx";
import { Eyebrow } from "../ramisa/Primitives.jsx";
import { useSite } from "../../context/AppProvider.jsx";

const INTERNAL = /^\/(?!\/)/;

function FooterLink({ item }) {
  if (item.href.startsWith("#")) {
    return <a href={item.href} onClick={(e) => { e.preventDefault(); const el = document.querySelector(item.href); el?.scrollIntoView({ behavior: "smooth" }); }}>{item.label}</a>;
  }
  if (INTERNAL.test(item.href) && !item.href.startsWith("/pages/")) {
    return <Link to={item.href}>{item.label}</Link>;
  }
  if (INTERNAL.test(item.href)) {
    return <Link to={item.href}>{item.label}</Link>;
  }
  return <a href={item.href} target="_blank" rel="noreferrer noopener">{item.label}</a>;
}

export function Footer() {
  const site = useSite();
  const settings = site?.settings || {};
  const columns = site?.nav?.footer || [];
  const year = new Date().getFullYear();
  const identity = settings["brand.tagline"] || "Singular jewelry.\nEnduring expression.";
  const socials = [
    settings["social.instagram"] && { label: "Instagram ↗", href: settings["social.instagram"] },
    settings["social.facebook"] && { label: "Facebook ↗", href: settings["social.facebook"] },
    settings["social.pinterest"] && { label: "Pinterest ↗", href: settings["social.pinterest"] },
  ].filter(Boolean);

  return (
    <footer className="rm-footer" id="newsletter-footer">
      <div className="rm-footer__nav">
        <div className="rm-footer__brand">
          <Wordmark />
          <p className="rm-body rm-pre">{identity}</p>
          {(settings["contact.address"] || settings["contact.email"]) && (
            <p className="rm-body-sm rm-pre" style={{ color: "var(--text-muted)" }}>
              {[settings["contact.address"], settings["contact.email"], settings["contact.phone"]].filter(Boolean).join("\n")}
            </p>
          )}
        </div>
        {columns.map((c) => (
          <nav key={c.title} className="rm-footer__col rm-body-sm" aria-label={c.title}>
            <Eyebrow>{c.title}</Eyebrow>
            {c.links.map((l) => <FooterLink key={l.label + l.href} item={l} />)}
            {c.title === "Follow" && socials.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noreferrer noopener">{s.label}</a>)}
          </nav>
        ))}
      </div>
      <div className="rm-footer__legal rm-caption">
        <p className="rm-footer__legal-row">
          <span>© {year} GIRLY GOOSE{settings["brand.name"] && settings["brand.name"] !== "GIRLY GOOSE" ? ` — ${settings["brand.name"]}` : ""}</span>
          <Link to="/pages/privacy" className="rm-label" style={{ textTransform: "uppercase" }}>Privacy policy</Link>
          <Link to="/pages/terms" className="rm-label" style={{ textTransform: "uppercase" }}>Terms & conditions</Link>
          <Link to="/pages/shipping-returns" className="rm-label" style={{ textTransform: "uppercase" }}>Shipping & returns</Link>
        </p>
        <p>
          {settings["payments.note"]
            ? `PAYMENT METHODS / Cash on Delivery · bKash · Nagad · Rocket — verified server-side before dispatch.`
            : "PAYMENT METHODS / Cash on Delivery · bKash · Nagad · Rocket"}
        </p>
      </div>
    </footer>
  );
}
