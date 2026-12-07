/* App-wide providers: toasts, site content (CMS chrome), auth session, cart.
   Composed in a single AppProvider so pages use one wrapper. */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../utils/api.js";

/* ---------------------------------------------------------------- toasts */
const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);
  const push = useCallback((message, kind = "info") => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  const value = useMemo(() => ({
    success: (m) => push(m, "success"),
    error: (m) => push(m, "error"),
    info: (m) => push(m, "info"),
  }), [push]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="rm-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rm-toast ${t.kind === "error" ? "rm-toast--error" : t.kind === "success" ? "rm-toast--success" : ""}`} role="status">
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------------------------------------------------------------- site content (CMS) */
const SiteContext = createContext(null);
export const useSite = () => useContext(SiteContext);

function SiteProvider({ children }) {
  const [site, setSite] = useState(null);
  useEffect(() => {
    api.get("/content").then(setSite).catch(() => setSite({ settings: {}, nav: { header: [], footer: [] } }));
  }, []);
  const value = useMemo(() => ({ ...(site || { settings: {}, nav: { header: [], footer: [] } }), __ready: !!site }), [site]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

/* ---------------------------------------------------------------- auth */
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.get("/auth/me").then((d) => setUser(d.user)).catch(() => {}).finally(() => setLoading(false)); }, []);

  const login = useCallback(async (email, password) => {
    const d = await api.post("/auth/login", { email, password });
    setUser(d.user);
    return d.user;
  }, []);
  const register = useCallback(async (payload) => {
    const d = await api.post("/auth/register", payload);
    setUser(d.user);
    return d.user;
  }, []);
  const logout = useCallback(async () => {
    await api.post("/auth/logout");
    setUser(null);
  }, []);
  const value = useMemo(() => ({ user, loading, login, register, logout, isStaff: user?.account_type === "staff" }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* ---------------------------------------------------------------- cart */
const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

function CartProvider({ children }) {
  const [cart, setCart] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get("/cart").then(setCart).catch(() => {}); }, []);

  const update = useCallback(async (fn) => {
    setBusy(true);
    try { const d = await fn(); setCart(d); return d; }
    finally { setBusy(false); }
  }, []);

  const addItem = useCallback((product_id, variant_id, quantity = 1) =>
    update(() => api.post("/cart/items", { product_id, variant_id, quantity })), [update]);
  const setQty = useCallback((itemId, quantity) =>
    update(() => api.patch(`/cart/items/${itemId}`, { quantity })), [update]);
  const removeItem = useCallback((itemId) =>
    update(() => api.del(`/cart/items/${itemId}`)), [update]);
  const applyCoupon = useCallback((code) => update(() => api.post("/cart/coupon", { code })), [update]);
  const removeCoupon = useCallback(() => update(() => api.del("/cart/coupon")), [update]);
  const refresh = useCallback(() => api.get("/cart").then(setCart).catch(() => {}), []);

  const value = useMemo(() => ({
    cart, busy, addItem, setQty, removeItem, applyCoupon, removeCoupon, refresh,
    count: cart?.counts?.items || 0,
  }), [cart, busy, addItem, setQty, removeItem, applyCoupon, removeCoupon, refresh]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/* ---------------------------------------------------------------- theme */
const ThemeContext = createContext(null);
export const useTheme = () => useContext(ThemeContext);

function ThemeProvider({ children }) {
  // v2 key: the storefront now opens in the light editorial theme by default.
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("rm-theme-v2") === "dark" ? "dark" : "light"; } catch { return "light"; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("rm-theme-v2", theme); } catch { /* private mode */ }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#ffffff" : "#0f0f0e");
  }, [theme]);
  const toggleTheme = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/* ---------------------------------------------------------------- compose */
export function AppProvider({ children }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <SiteProvider>
          <AuthProvider>
            <CartProvider>{children}</CartProvider>
          </AuthProvider>
        </SiteProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
