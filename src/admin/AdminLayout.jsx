/* GIRLY GOOSE Studio — admin shell: role-gated sidebar, topbar, login gate. */

import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { api } from "../utils/api.js";
import { useAuth, useToast } from "../context/AppProvider.jsx";
import { Meta, Spinner } from "../components/ui/Ui.jsx";
import { Glyph } from "../components/ramisa/Icons.jsx";
import { Wordmark } from "../components/ramisa/Brand.jsx";

/* permission -> sidebar visibility. "*" (super admin) sees everything. */
const NAV_GROUPS = [
  { title: "Overview", group: "overview", items: [
    ["/admin", "Dashboard", "dashboard:view"],
  ] },
  { title: "Catalog", group: "catalog", items: [
    ["/admin/products", "Products", "products:manage"],
    ["/admin/categories", "Categories & brands", "categories:manage"],
    ["/admin/inventory", "Inventory", "inventory:manage"],
  ] },
  { title: "Commerce", group: "commerce", items: [
    ["/admin/orders", "Orders", "orders:manage"],
    ["/admin/payments", "Payments & returns", "payments:manage"],
    ["/admin/promotions", "Coupons & offers", "promotions:manage"],
  ] },
  { title: "Support", group: "people", items: [
    ["/admin/chat", "Customer chat", "chat:access"],
    ["/admin/customers", "Customers", "customers:manage"],
    ["/admin/reviews", "Reviews", "reviews:manage"],
    ["/admin/inbox", "Messages", "customers:manage"],
  ] },
  { title: "Content", group: "cms", items: [
    ["/admin/blog", "Blog", "blog:manage"],
    ["/admin/content", "Homepage & banners", "content:manage"],
    ["/admin/diamond", "Hero diamond", "content:manage"],
    ["/admin/pages", "Pages & navigation", "content:manage"],
    ["/admin/testimonials", "Testimonials", "content:manage"],
  ] },
  { title: "Administration", group: "admin", items: [
    ["/admin/settings", "Site settings", "settings:manage"],
    ["/admin/staff", "Staff & roles", "staff:manage"],
    ["/admin/logs", "Logs & outbox", "settings:manage"],
  ] },
];

const ALL_PERMS = NAV_GROUPS.flatMap((g) => g.items.map(([, , perm]) => perm));
const has = (perms, needed) => perms.includes("*") || perms.includes(needed) || perms.includes(needed.split(":")[0] + ":*");

export function AdminLayout({ title, permission, children, badge }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [perms, setPerms] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api.get("/me/permissions").then((d) => {
      if (!d.staff) { toast.error("This area is for GIRLY GOOSE staff."); navigate("/", { replace: true }); return; }
      setPerms(d.permissions);
    }).catch((e) => {
      if (e.status === 401) navigate("/login?next=" + encodeURIComponent(window.location.pathname), { replace: true });
      else toast.error(e.message);
    });
  }, [navigate, toast, user]);

  if (!perms) {
    return (
      <main className="adm">
        <div className="rm-route-fallback" role="status" aria-label="Loading studio"><span>GIRLY GOOSE</span></div>
      </main>
    );
  }
  if (permission && !has(perms, permission)) {
    return (
      <main className="adm">
        <div style={{ margin: "auto", textAlign: "center", display: "grid", gap: 16, justifyItems: "center" }}>
          <h1 className="rm-heading-m">Not permitted.</h1>
          <p className="adm-note">Your role is missing the “{permission}” permission.</p>
          <Link className="adm-btn" to="/admin">Back to dashboard</Link>
        </div>
      </main>
    );
  }

  return (
    <div className="adm">
      <Meta title={`${title} · GIRLY GOOSE Studio`} description="GIRLY GOOSE Studio CMS" />
      <aside className={`adm__sidebar ${menuOpen ? "is-open" : ""}`}>
        <Link to="/admin" className="adm__brand" onClick={() => setMenuOpen(false)}>
          <strong>GIRLY GOOSE</strong>
          <span>Studio · CMS</span>
        </Link>
        {NAV_GROUPS.map((g) => {
          const items = g.items.filter(([, , perm]) => has(perms, perm));
          if (!items.length) return null;
          return (
            <div className="adm__group" key={g.title} data-group={g.group}>
              <h3>{g.title}</h3>
              {items.map(([href, label, perm]) => (
                <NavLink key={href} to={href} end={href === "/admin"} className={({ isActive }) => `adm__link ${isActive ? "is-active" : ""}`}
                  onClick={() => setMenuOpen(false)}>
                  {label}
                  {badge?.[label] ? <span className="rm-badge">{badge[label]}</span> : null}
                </NavLink>
              ))}
            </div>
          );
        })}
        <div className="adm__foot">
          <Link to="/" target="_blank">View storefront ↗</Link>
          <button type="button" onClick={async () => { await logout(); navigate("/"); }}>
            <Glyph name="account" /> Sign out
          </button>
        </div>
      </aside>

      {menuOpen && <button type="button" className="adm__backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <div className="adm__main">
        <div className="adm__topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button type="button" className="adm-btn adm-btn--sm adm__burger" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
              <Glyph name="menu" />
            </button>
            <h1>{title}</h1>
          </div>
          <div className="adm__topbar__actions">
            <div className="adm__user">
              <strong>{user?.full_name}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
        </div>
        <div className="adm__content">{children}</div>
      </div>
    </div>
  );
}

export { has, ALL_PERMS };
