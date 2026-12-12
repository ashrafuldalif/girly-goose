/* App shell — router with storefront chrome; /admin uses its own studio layout.
   Every route change is animated; first paint shows the GIRLY GOOSE boot splash. */

import { Routes, Route, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import { Header } from "./components/layout/Header.jsx";
import { Footer } from "./components/layout/Footer.jsx";
import { ChatWidget } from "./components/chat/ChatWidget.jsx";
import { Login, Register, ForgotPassword, ResetPassword, VerifyEmail } from "./pages/Auth.jsx";
import { NotFound } from "./pages/InfoPage.jsx";
import { ErrorBoundary } from "./components/ui/Ui.jsx";
import { CustomCursor } from "./components/ui/CustomCursor.jsx";
import { DiamondCompanion } from "./components/ui/DiamondCompanion.jsx";
import { useSite, useAuth } from "./context/AppProvider.jsx";
import { preloadHeroMedia } from "./utils/preload.js";

const Home = lazy(() => import("./pages/Home.jsx"));
const Collections = lazy(() => import("./pages/Collections.jsx"));
const Product = lazy(() => import("./pages/Product.jsx"));
const Cart = lazy(() => import("./pages/Cart.jsx"));
const Checkout = lazy(() => import("./pages/Checkout.jsx"));
const OrderConfirmation = lazy(() => import("./pages/OrderConfirmation.jsx"));
const Account = lazy(() => import("./pages/Account.jsx"));
const InfoPage = lazy(() => import("./pages/InfoPage.jsx"));
const DesignLibrary = lazy(() => import("./pages/DesignLibrary.jsx"));
const Blog = lazy(() => import("./pages/Blog.jsx"));
const BlogPost = lazy(() => import("./pages/BlogPost.jsx"));
const AdminApp = lazy(() => import("./admin/AdminApp.jsx"));

/* Branded boot splash — covers the app while the hero media, content and session resolve. */
function Splash({ done, loading }) {
  return (
    <div className={`rm-splash ${done ? "is-done" : ""} ${loading ? "is-loading" : "is-ready"}`} aria-hidden={done ? "true" : undefined}>
      <div>
        <span className="rm-splash__mark">GIRLY GOOSE</span>
        <span className="rm-splash__line" aria-hidden="true"><i /></span>
        <span className="rm-splash__tag">Singular jewelry. Enduring expression.</span>
      </div>
    </div>
  );
}

const RouteFallback = () => (
  <div className="rm-route-fallback" role="status" aria-label="Loading">
    <span>GIRLY GOOSE</span>
  </div>
);

const Fallback = () => <RouteFallback />;

/** Re-mounts its children on every pathname change → the entrance animation replays per page. */
function RouteTransition({ children }) {
  const location = useLocation();
  return (
    <div className="rm-route-anim" key={location.pathname}>
      {children}
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const site = useSite();
  const auth = useAuth();

  /* boot splash: minimum elegant beat + real readiness — hero video & stills load FIRST */
  const [minBeat, setMinBeat] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [splashGone, setSplashGone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinBeat(true), 700);
    let alive = true;
    preloadHeroMedia().finally(() => { if (alive) setMediaReady(true); });
    return () => { clearTimeout(t); alive = false; };
  }, []);
  const appReady = minBeat && mediaReady && site?.__ready && !auth.loading;
  useEffect(() => {
    if (!appReady) return undefined;
    const t = setTimeout(() => setSplashDone(true), 120);
    const t2 = setTimeout(() => setSplashGone(true), 760);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [appReady]);
  useEffect(() => {
    document.body.style.overflow = splashGone ? "" : "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [splashGone]);

  const isAdmin = location.pathname.startsWith("/admin");

  if (isAdmin) {
    return (
      <>
        {!splashGone && <Splash done={splashDone} loading={!mediaReady} />}
        <ErrorBoundary>
          <Suspense fallback={<Fallback />}>
            <AdminApp />
          </Suspense>
        </ErrorBoundary>
      </>
    );
  }

  return (
    <>
      {!splashGone && <Splash done={splashDone} loading={!mediaReady} />}
      <a className="rm-skip-link" href="#main">Skip to content</a>
      <Header />
      <ErrorBoundary>
        <Suspense fallback={<Fallback />}>
          <RouteTransition>
            <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/products/:slug" element={<Product />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order/:number" element={<OrderConfirmation />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/account" element={<Account />} />
            <Route path="/pages/:slug" element={<InfoPage />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/design-library" element={<DesignLibrary />} />
            <Route path="*" element={<NotFound />} />
            </Routes>
          </RouteTransition>
        </Suspense>
      </ErrorBoundary>
      <Footer />
      <ChatWidget />
      <CustomCursor />
      <DiamondCompanion />
    </>
  );
}
