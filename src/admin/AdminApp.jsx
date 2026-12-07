/* GIRLY GOOSE Studio route table. Named exports are wrapped with the standard
   lazy named-export pattern — a lazy() wrapper is a component, not a module. */

import { Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";

const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const AdminProducts = lazy(() => import("./pages/AdminProducts.jsx"));

const AdminCategories = lazy(() => import("./pages/Catalog.jsx").then((m) => ({ default: m.AdminCategories })));
const AdminInventory = lazy(() => import("./pages/Catalog.jsx").then((m) => ({ default: m.AdminInventory })));

const AdminOrders = lazy(() => import("./pages/AdminOrders.jsx").then((m) => ({ default: m.AdminOrders })));

const AdminPayments = lazy(() => import("./pages/Commerce.jsx").then((m) => ({ default: m.AdminPayments })));
const AdminCoupons = lazy(() => import("./pages/Commerce.jsx").then((m) => ({ default: m.AdminCoupons })));
const AdminCustomers = lazy(() => import("./pages/Commerce.jsx").then((m) => ({ default: m.AdminCustomers })));
const AdminReviews = lazy(() => import("./pages/Commerce.jsx").then((m) => ({ default: m.AdminReviews })));

const AdminContent = lazy(() => import("./pages/Content.jsx").then((m) => ({ default: m.AdminContent })));
const AdminPages = lazy(() => import("./pages/Content.jsx").then((m) => ({ default: m.AdminPages })));
const AdminTestimonials = lazy(() => import("./pages/Content.jsx").then((m) => ({ default: m.AdminTestimonials })));

const AdminSettings = lazy(() => import("./pages/AdminOps.jsx").then((m) => ({ default: m.AdminSettings })));
const AdminStaff = lazy(() => import("./pages/AdminOps.jsx").then((m) => ({ default: m.AdminStaff })));
const AdminLogs = lazy(() => import("./pages/AdminOps.jsx").then((m) => ({ default: m.AdminLogs })));
const AdminInbox = lazy(() => import("./pages/AdminOps.jsx").then((m) => ({ default: m.AdminInbox })));
const AdminChat = lazy(() => import("./pages/AdminChat.jsx"));
const AdminBlog = lazy(() => import("./pages/AdminBlog.jsx"));
const AdminDiamond = lazy(() => import("./pages/AdminDiamond.jsx"));

const Fallback = () => <div className="rm-route-fallback" role="status" aria-label="Loading"><span>GIRLY GOOSE</span></div>;

export default function AdminApp() {
  const location = useLocation();
  return (
    <div data-theme="dark">
    <Suspense fallback={<Fallback />}>
      <div className="rm-route-anim" key={location.pathname}>
        <Routes>
          <Route path="/admin" element={<Dashboard />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/inventory" element={<AdminInventory />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/payments" element={<AdminPayments />} />
          <Route path="/admin/promotions" element={<AdminCoupons />} />
          <Route path="/admin/customers" element={<AdminCustomers />} />
          <Route path="/admin/reviews" element={<AdminReviews />} />
          <Route path="/admin/chat" element={<AdminChat />} />
          <Route path="/admin/blog" element={<AdminBlog />} />
          <Route path="/admin/inbox" element={<AdminInbox />} />
          <Route path="/admin/content" element={<AdminContent />} />
          <Route path="/admin/diamond" element={<AdminDiamond />} />
          <Route path="/admin/pages" element={<AdminPages />} />
          <Route path="/admin/testimonials" element={<AdminTestimonials />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/staff" element={<AdminStaff />} />
          <Route path="/admin/logs" element={<AdminLogs />} />
          <Route path="*" element={<div style={{ margin: "auto", textAlign: "center" }}><p className="adm-note">Unknown studio page.</p></div>} />
        </Routes>
      </div>
    </Suspense>
    </div>
  );
}
