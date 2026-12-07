/* Admin dashboard — totals, revenue chart, status counts, alerts, low/out stock, recent activity. */

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { RevenueChart } from "../components.jsx";
import { money, formatDate, statusLabel } from "../../utils/format.js";
import { useToast } from "../../context/AppProvider.jsx";

export default function Dashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [range, setRange] = useState({ from: "", to: "" });

  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries(range).filter(([, v]) => v)).toString();
    api.get(`/admin/dashboard${qs ? `?${qs}` : ""}`).then(setData).catch((e) => toast.error(e.message));
  }, [range, toast]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <AdminLayout title="Dashboard" permission="dashboard:view"><p className="adm-note">Loading…</p></AdminLayout>;

  const t = data.totals;
  const stats = [
    ["Revenue", money(t.revenue), "excl. cancelled"],
    ["Collected", money(t.collected), "verified payments"],
    ["Orders", t.orders, "in range"],
    ["Customers", t.total_customers, "registered"],
    ["Products", t.total_products, "published"],
    ["Pending", t.pending || 0, "orders"],
    ["Processing", t.processing || 0, "orders"],
    ["Shipped", t.shipped || 0, "orders"],
    ["Delivered", t.delivered || 0, "orders"],
    ["Completed", t.completed || 0, "orders"],
    ["Cancelled", t.cancelled || 0, "orders"],
  ];
  const badges = {
    "Reviews": data.alerts.pending_reviews || undefined,
    "Payments & returns": data.alerts.pending_payments || undefined,
    "Messages": data.alerts.new_messages || undefined,
  };

  return (
    <AdminLayout title="Dashboard" permission="dashboard:view" badge={badges}>
      <div className="adm-card__head">
        <div className="adm-toolbar__search">
          <input type="date" className="adm-select" aria-label="From" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
          <span className="adm-note">to</span>
          <input type="date" className="adm-select" aria-label="To" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
          {(range.from || range.to) && <button type="button" className="adm-btn adm-btn--sm" onClick={() => setRange({ from: "", to: "" })}>Clear</button>}
        </div>
      </div>

      <div className="adm-stat-grid">
        {stats.map(([label, value, hint]) => (
          <div className="adm-stat" key={label}><strong>{value}</strong><span>{label}</span><em>{hint}</em></div>
        ))}
      </div>

      <div className="adm-card">
        <div className="adm-card__head"><h2>Sales & revenue</h2><span className="adm-note">daily · last 90 days max</span></div>
        <RevenueChart series={data.series} />
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card__head"><h2>Recent orders</h2><Link className="adm-link-btn" to="/admin/orders">All orders →</Link></div>
          <div className="adm-feed">
            {data.recent_orders.map((o) => (
              <div className="adm-feed__row" key={o.order_number}>
                <p><strong>{o.order_number}</strong> · {o.full_name} · {money(o.grand_total)}</p>
                <span className={`rm-badge rm-badge--${o.status}`}>{statusLabel(o.status)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="adm-card">
          <div className="adm-card__head"><h2>Stock alerts</h2></div>
          {data.low_stock.length === 0 && data.out_of_stock.length === 0 && <p className="adm-note">All stock levels healthy.</p>}
          {data.out_of_stock.length > 0 && (
            <div className="adm-feed">
              {data.out_of_stock.map((p) => (
                <div className="adm-feed__row" key={`o${p.product_id}${p.variant || ""}`}>
                  <p><strong>{p.name}</strong>{p.variant ? ` · ${p.variant}` : ""} — {p.sku}</p>
                  <span className="rm-badge rm-badge--cancelled">Out of stock</span>
                </div>
              ))}
            </div>
          )}
          {data.low_stock.length > 0 && (
            <div className="adm-feed" style={{ marginTop: 12 }}>
              {data.low_stock.map((p) => (
                <div className="adm-feed__row" key={`l${p.product_id}${p.variant || ""}`}>
                  <p><strong>{p.name}</strong>{p.variant ? ` · ${p.variant}` : ""} — {p.sku}</p>
                  <span className="rm-badge rm-badge--pending">{p.quantity} left</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card__head"><h2>Recent customers</h2><Link className="adm-link-btn" to="/admin/customers">All customers →</Link></div>
          <div className="adm-feed">
            {data.recent_customers.map((c) => (
              <div className="adm-feed__row" key={c.id}>
                <p><strong>{c.full_name}</strong> · {c.email}</p>
                <time>{formatDate(c.created_at)}</time>
              </div>
            ))}
          </div>
        </div>
        <div className="adm-card">
          <div className="adm-card__head"><h2>Needs attention</h2></div>
          <div className="adm-feed">
            <div className="adm-feed__row"><p><strong>{data.alerts.pending_payments}</strong> payments awaiting verification</p><Link className="adm-link-btn" to="/admin/payments">Open →</Link></div>
            <div className="adm-feed__row"><p><strong>{data.alerts.pending_reviews}</strong> reviews awaiting moderation</p><Link className="adm-link-btn" to="/admin/reviews">Open →</Link></div>
            <div className="adm-feed__row"><p><strong>{data.alerts.open_returns}</strong> open return requests</p><Link className="adm-link-btn" to="/admin/payments">Open →</Link></div>
            <div className="adm-feed__row"><p><strong>{data.alerts.new_messages}</strong> new client messages</p><Link className="adm-link-btn" to="/admin/inbox">Open →</Link></div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
