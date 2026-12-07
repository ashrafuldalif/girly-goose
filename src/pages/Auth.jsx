/* Auth pages — register, login, forgot/reset, email verify. Shared elegant shell. */

import { useState } from "react";
import { Link, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { api } from "../utils/api.js";
import { Meta } from "../components/ui/Ui.jsx";
import { Eyebrow, EmailField } from "../components/ramisa/Primitives.jsx";
import { Glyph } from "../components/ramisa/Icons.jsx";
import { useAuth, useToast, useCart } from "../context/AppProvider.jsx";

function AuthShell({ eyebrow, title, children, foot, wide = false }) {
  return (
    <main id="main" className="rm-auth-page">
      <Meta title={`${title} | GIRLY GOOSE`} description="GIRLY GOOSE — client accounts." />
      <div className={`rm-auth ${wide ? "rm-auth--wide" : ""}`}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="rm-display-l">{title}</h1>
        {children}
        {foot}
      </div>
    </main>
  );
}

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const { refresh } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const user = await login(email, password);
      refresh();
      toast.success(`Welcome back, ${user.full_name.split(" ")[0]}.`);
      const next = new URLSearchParams(location.search).get("next");
      navigate(next || (user.account_type === "staff" ? "/admin" : "/account"));
    } catch (error) {
      setErr(error.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell eyebrow="Client access" title="Welcome back." foot={
      <div className="rm-auth__foot">
        <span>First time? <Link to="/register" style={{ color: "var(--text-primary)" }}>Create an account</Link></span>
        <Link to="/forgot-password">Forgot password</Link>
      </div>
    }>
      <form className="rm-auth__form" onSubmit={submit} noValidate>
        <div className="rm-field-block">
          <label htmlFor="li-email">Email</label>
          <input id="li-email" type="email" className="rm-input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
        <div className="rm-field-block">
          <label htmlFor="li-pass">Password</label>
          <input id="li-pass" type="password" className="rm-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </div>
        {err && <p className="rm-field-error" role="alert">{err}</p>}
        <button type="submit" className="rm-btn rm-btn--primary" disabled={busy} aria-busy={busy || undefined}>{busy ? "Please wait…" : "Sign in"}</button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const { refresh } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "", confirm: "" });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErrs({});
    if (form.password !== form.confirm) {
      setErrs({ confirm: "Passwords do not match. Please re-enter both fields." });
      return;
    }
    setBusy(true);
    try {
      await register({ full_name: form.full_name, email: form.email, phone: form.phone, password: form.password });
      refresh();
      toast.success("Your account is ready. A verification email is on its way.");
      navigate("/account?welcome=1");
    } catch (error) {
      setErrs(error.fields && Object.keys(error.fields).length ? Object.fromEntries(Object.keys(error.fields).map((k) => [k, error.message])) : { _form: error.message });
      setBusy(false);
    }
  };

  const eyeBtn = (show, setShow, target) => (
    <button type="button" className="rm-eye" aria-label={show ? `Hide ${target}` : `Show ${target}`}
      aria-pressed={show} onClick={() => setShow(!show)}
      data-tip={show ? "Hide the password" : "Show the password"} data-tip-down>
      <Glyph name={show ? "eyeoff" : "eye"} />
    </button>
  );

  return (
    <AuthShell eyebrow="Join the house" title="Create your account." foot={
      <div className="rm-auth__foot"><span>Already with us? <Link to="/login" style={{ color: "var(--text-primary)" }}>Sign in</Link></span></div>
    }>
      <form className="rm-auth__form" onSubmit={submit} noValidate>
        <div className="rm-field-block">
          <label htmlFor="rg-name">Full name</label>
          <input id="rg-name" className="rm-input" value={form.full_name} onChange={set("full_name")} autoComplete="name" required />
        </div>
        <div className="rm-field-row">
          <div className="rm-field-block">
            <label htmlFor="rg-email">Email</label>
            <input id="rg-email" type="email" className="rm-input" value={form.email} onChange={set("email")} autoComplete="email" required />
            {errs.email && <p className="rm-field-error">{errs.email}</p>}
          </div>
          <div className="rm-field-block">
            <label htmlFor="rg-phone">Phone (optional)</label>
            <input id="rg-phone" className="rm-input" value={form.phone} onChange={set("phone")} placeholder="01712345678" />
            {errs.phone && <p className="rm-field-error">{errs.phone}</p>}
          </div>
        </div>
        <div className="rm-field-block">
          <label htmlFor="rg-pass">Password</label>
          <div className="rm-pass-wrap">
            <input id="rg-pass" type={showPass ? "text" : "password"} className="rm-input" value={form.password} onChange={set("password")} autoComplete="new-password" required />
            {eyeBtn(showPass, setShowPass, "password")}
          </div>
          {errs.password && <p className="rm-field-error">{errs.password}</p>}
          <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>At least 8 characters with letters and numbers.</p>
        </div>
        <div className="rm-field-block">
          <label htmlFor="rg-confirm">Confirm password</label>
          <div className="rm-pass-wrap">
            <input id="rg-confirm" type={showConfirm ? "text" : "password"} className="rm-input" value={form.confirm}
              onChange={set("confirm")} autoComplete="new-password" required
              aria-describedby={errs.confirm ? "rg-confirm-err" : undefined}
              onPaste={(e) => { e.preventDefault(); toast.info("Please type the confirmation by hand — it must match exactly."); }} />
            {eyeBtn(showConfirm, setShowConfirm, "confirmation")}
          </div>
          {errs.confirm && <p className="rm-field-error" id="rg-confirm-err" role="alert">{errs.confirm}</p>}
        </div>
        {errs._form && <p className="rm-field-error" role="alert">{errs._form}</p>}
        <button type="submit" className="rm-btn rm-btn--primary" disabled={busy} aria-busy={busy || undefined}>{busy ? "Please wait…" : "Create account"}</button>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post("/auth/forgot-password", { email }); } catch { /* uniform response anyway */ }
    setSent(true); setBusy(false); toast.info("If that address exists, a reset link is on its way.");
  };
  return (
    <AuthShell eyebrow="Account recovery" title="Reset your password." foot={
      <div className="rm-auth__foot"><Link to="/login">Back to sign in</Link></div>
    }>
      {sent ? (
        <div className="rm-alert rm-alert--success"><div><strong>Check your inbox.</strong> If the address is registered, a reset link has been sent (dev deployments: see the CMS email outbox).</div></div>
      ) : (
        <form className="rm-auth__form" onSubmit={submit} noValidate>
          <EmailField label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} helper="We will send a reset link valid for one hour." />
          <button type="submit" className="rm-btn rm-btn--primary" disabled={busy} aria-busy={busy || undefined}>{busy ? "Please wait…" : "Send reset link"}</button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await api.post("/auth/reset-password", { token, password });
      toast.success("Password updated. Please sign in.");
      navigate("/login");
    } catch (error) { setErr(error.message); setBusy(false); }
  };
  if (!token) {
    return (
      <AuthShell eyebrow="Account recovery" title="Invalid link.">
        <p className="rm-body" style={{ color: "var(--text-secondary)" }}>This reset link is missing its token. Request a new one.</p>
        <Link className="rm-btn rm-btn--secondary" to="/forgot-password" style={{ width: "fit-content" }}>Request reset</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell eyebrow="Account recovery" title="Choose a new password.">
      <form className="rm-auth__form" onSubmit={submit} noValidate>
        <div className="rm-field-block">
          <label htmlFor="rp-pass">New password</label>
          <input id="rp-pass" type="password" className="rm-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
          <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>At least 8 characters with letters and numbers.</p>
        </div>
        {err && <p className="rm-field-error" role="alert">{err}</p>}
        <button type="submit" className="rm-btn rm-btn--primary" disabled={busy} aria-busy={busy || undefined}>{busy ? "Please wait…" : "Update password"}</button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [state, setState] = useState(token ? "verifying" : "missing");
  useEffect(() => {
    if (!token) return;
    api.post("/auth/verify-email", { token }).then(() => setState("done")).catch(() => setState("failed"));
  }, [token]);
  return (
    <AuthShell eyebrow="Email verification" title={
      state === "done" ? "Your email is confirmed." : state === "failed" ? "This link has expired." : "Verifying…"
    }>
      <p className="rm-body" style={{ color: "var(--text-secondary)" }}>
        {state === "done" && "Thank you — your account is fully active."}
        {state === "failed" && "Request a new verification email from your account page."}
        {state === "missing" && "Open the verification link from your email, or request a new one in your account."}
        {state === "verifying" && "A moment…"}
      </p>
      <Link className="rm-btn rm-btn--secondary" to="/account" style={{ width: "fit-content" }}>My account</Link>
    </AuthShell>
  );
}
