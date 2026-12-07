/* Checkout — address, district-aware shipping quote, payment method (COD / manual bKash / Nagad /
   Rocket transfer with server-verified transaction IDs; card gateway pending credentials),
   order summary, place order. Guest checkout supported. */

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../utils/api.js";
import { Meta, Spinner } from "../components/ui/Ui.jsx";
import { Eyebrow } from "../components/ramisa/Primitives.jsx";
import { useCart, useToast, useAuth } from "../context/AppProvider.jsx";
import { money, DISTRICTS, METHOD_LABELS } from "../utils/format.js";
import { useSite } from "../context/AppProvider.jsx";

export default function Checkout() {
  const { cart, refresh } = useCart();
  const toast = useToast();
  const { user } = useAuth();
  const site = useSite();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [form, setForm] = useState({
    full_name: user?.full_name || "", phone: user?.phone || "", email: user?.email || "",
    district: "Dhaka", city: "Dhaka", area: "", address_line: "", postcode: "", customer_note: "",
  });
  const [zones, setZones] = useState([]);
  const [methods, setMethods] = useState([]);
  const [zoneId, setZoneId] = useState(null);
  const [methodId, setMethodId] = useState(null);
  const [payment, setPayment] = useState("cod");
  const [txn, setTxn] = useState("");
  const [sender, setSender] = useState("");
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);
  // one key per checkout attempt: network retries / double submits replay the
  // original order instead of charging twice (server-side idempotency)
  const idemKey = useRef(`chk-${crypto.randomUUID()}`);
  const newAttemptKey = () => { idemKey.current = `chk-${crypto.randomUUID()}`; };

  const settings = site?.settings || {};
  const bkash = settings["payments.bkash_number"], nagad = settings["payments.nagad_number"], rocket = settings["payments.rocket_number"];
  const payNote = settings["payments.note"];

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (!user) return;
    api.get("/account/addresses").then((d) => {
      setSavedAddresses(d.addresses);
      const def = d.addresses.find((a) => a.is_default) || d.addresses[0];
      if (def && !params.get("guest")) {
        setForm((f) => ({ ...f, full_name: f.full_name || def.full_name, phone: f.phone || def.phone, email: f.email || user.email, district: def.district, city: def.city, area: def.area || "", address_line: def.address_line, postcode: def.postcode || "" }));
      }
    }).catch(() => {});
    api.get("/auth/me").then((d) => { if (d.user) setForm((f) => ({ ...f, email: f.email || d.user.email })); }).catch(() => {});
  }, [user, params]);

  // district-aware shipping quote
  useEffect(() => {
    if (!form.district) return;
    api.post("/cart/shipping-quote", { district: form.district }).then((d) => {
      setZones(d.zones); setMethods(d.methods);
      const matched = d.matched_zone || d.zones[0];
      setZoneId((cur) => (d.zones.find((z) => z.id === cur) ? cur : matched?.id ?? null));
    }).catch(() => {});
  }, [form.district]);

  const zone = zones.find((z) => z.id === zoneId);
  const method = methods.find((m) => m.id === methodId);
  const shippingTotal = useMemo(() => {
    if (cart?.free_shipping) return 0;
    return (zone?.charge || 0) + (method?.charge_delta || 0);
  }, [zone, method, cart]);
  const grand = Math.max(0, (cart?.subtotal || 0) - (cart?.discount || 0)) + shippingTotal;

  if (!cart) return <main className="rm-container rm-section"><Spinner /></main>;
  if (cart.items.length === 0) {
    return (
      <main className="rm-container rm-section">
        <div className="rm-feedback"><h3 className="rm-feedback__title">Your bag is empty.</h3>
          <Link className="rm-btn rm-btn--primary" to="/collections" style={{ display: "inline-flex", alignItems: "center", width: "fit-content" }}>Enter the collection</Link></div>
      </main>
    );
  }

  const validate = () => {
    const errs = {};
    if (form.full_name.trim().length < 2) errs.full_name = "Full name is required.";
    if (!/^(?:\+?880|0)1[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, ""))) errs.phone = "Valid Bangladesh mobile required (e.g. 01712345678).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "A valid email is required for your order confirmation.";
    if (!zoneId) errs.district = "Choose a delivery zone.";
    if (form.address_line.trim().length < 6) errs.address_line = "Detailed address is required.";
    if (payment !== "cod" && txn.trim().length < 6) errs.txn = "Enter the transaction ID from your payment app.";
    if (payment !== "cod" && sender.trim().length < 10) errs.sender = "Enter the sending mobile number.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!validate()) { toast.error("Please review the highlighted fields."); return; }
    setPlacing(true);
    try {
      const d = await api.post("/cart/checkout", {
        ...form,
        zone_id: zoneId,
        method_id: methodId ?? undefined,
        payment_method: payment,
        transaction_id: payment === "cod" ? undefined : txn.trim(),
        sender_number: payment === "cod" ? undefined : sender.trim(),
        idempotency_key: idemKey.current,
      });
      await refresh();
      navigate(`/order/${d.order.order_number}`, { state: { order: d.order } });
    } catch (err) {
      newAttemptKey(); // a failed attempt may consume its key
      setErrors(err.fields || {});
      toast.error(err.message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <main className="rm-container" id="main">
      <Meta title="Checkout | GIRLY GOOSE" description="Complete your GIRLY GOOSE order." />
      <div className="rm-page-head">
        <Eyebrow>Checkout</Eyebrow>
        <h1 className="rm-display-l">Almost yours.</h1>
        {!user && <p className="rm-body-sm" style={{ color: "var(--text-secondary)" }}>Checking out as a guest. <Link to="/login" style={{ color: "var(--text-primary)" }}>Sign in</Link> to use saved addresses.</p>}
      </div>

      <form className="rm-checkout" onSubmit={placeOrder} noValidate>
        <div className="rm-checkout__panel">
          {/* addresses */}
          {savedAddresses.length > 0 && (
            <section aria-label="Saved addresses">
              <Eyebrow tone="muted">Saved addresses</Eyebrow>
              <div className="rm-filters" style={{ marginTop: 12 }}>
                {savedAddresses.map((a) => (
                  <button key={a.id} type="button" className="rm-chip" style={{ minWidth: 0 }}
                    onClick={() => setForm((f) => ({ ...f, full_name: a.full_name, phone: a.phone, district: a.district, city: a.city, area: a.area || "", address_line: a.address_line, postcode: a.postcode || "" }))}>
                    {a.label || "Address"} · {a.area || a.city}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section aria-label="Delivery details">
            <h2 className="rm-heading-s"><span className="rm-checkout__step-no">01</span>Delivery details</h2>
            <p className="rm-checkout__hint">Where should the courier bring your piece?</p>
            <div className="rm-field-row">
              <div className="rm-field-block">
                <label htmlFor="co-name">Full name</label>
                <input id="co-name" className="rm-input" value={form.full_name} onChange={set("full_name")} autoComplete="name" aria-invalid={!!errors.full_name} />
                {errors.full_name && <p className="rm-field-error">{errors.full_name}</p>}
              </div>
              <div className="rm-field-block">
                <label htmlFor="co-phone">Phone</label>
                <input id="co-phone" className="rm-input" value={form.phone} onChange={set("phone")} autoComplete="tel" placeholder="01712345678" aria-invalid={!!errors.phone} />
                {errors.phone && <p className="rm-field-error">{errors.phone}</p>}
              </div>
            </div>
            <div className="rm-field-row">
              <div className="rm-field-block">
                <label htmlFor="co-email">Email</label>
                <input id="co-email" type="email" className="rm-input" value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} />
                {errors.email && <p className="rm-field-error">{errors.email}</p>}
              </div>
              <div className="rm-field-block">
                <label htmlFor="co-district">District</label>
                <select id="co-district" className="rm-select" value={form.district} onChange={set("district")}>
                  {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                {errors.district && <p className="rm-field-error">{errors.district}</p>}
              </div>
            </div>
            <div className="rm-field-row rm-field-row--3">
              <div className="rm-field-block">
                <label htmlFor="co-city">City</label>
                <input id="co-city" className="rm-input" value={form.city} onChange={set("city")} />
              </div>
              <div className="rm-field-block">
                <label htmlFor="co-area">Area</label>
                <input id="co-area" className="rm-input" value={form.area} onChange={set("area")} placeholder="Banani" />
              </div>
              <div className="rm-field-block">
                <label htmlFor="co-post">Postcode (optional)</label>
                <input id="co-post" className="rm-input" value={form.postcode} onChange={set("postcode")} />
              </div>
            </div>
            <div className="rm-field-block">
              <label htmlFor="co-addr">Detailed address</label>
              <textarea id="co-addr" className="rm-textarea" style={{ minHeight: 80 }} value={form.address_line} onChange={set("address_line")} placeholder="House, road, landmarks" aria-invalid={!!errors.address_line} />
              {errors.address_line && <p className="rm-field-error">{errors.address_line}</p>}
            </div>
            <div className="rm-field-block">
              <label htmlFor="co-note">Note for the courier (optional)</label>
              <input id="co-note" className="rm-input" value={form.customer_note} onChange={set("customer_note")} />
            </div>
          </section>

          {/* shipping */}
          <section aria-label="Delivery method">
            <h2 className="rm-heading-s"><span className="rm-checkout__step-no">02</span>Delivery</h2>
            <p className="rm-checkout__hint">Charges are set by zone — the exact figure shows in your summary.</p>
            <div className="rm-pay-methods">
              {zones.map((z) => (
                <label key={z.id} className="rm-pay-method" data-selected={zoneId === z.id}>
                  <input type="radio" name="zone" checked={zoneId === z.id} onChange={() => setZoneId(z.id)} />
                  <span>
                    <span className="rm-pay-method__label">{z.name}</span>
                    <span className="rm-pay-method__hint">{z.eta_days ? `${z.eta_days} day(s)` : ""} · {money(z.charge)}</span>
                  </span>
                </label>
              ))}
              {methods.map((m) => (
                <label key={m.id} className="rm-pay-method" data-selected={methodId === m.id}>
                  <input type="radio" name="dmethod" checked={methodId === m.id} onChange={() => setMethodId(methodId === m.id ? null : m.id)} />
                  <span>
                    <span className="rm-pay-method__label">{m.name}</span>
                    <span className="rm-pay-method__hint">{m.eta_days ? `${m.eta_days} day(s)` : ""} · +{money(m.charge_delta)}</span>
                  </span>
                </label>
              ))}
              {cart.free_shipping && <p className="rm-caption" style={{ color: "var(--accent-precious)", margin: 0 }}>Free shipping coupon applied.</p>}
            </div>
          </section>

          {/* payment */}
          <section aria-label="Payment">
            <h2 className="rm-heading-s"><span className="rm-checkout__step-no">03</span>Payment</h2>
            <p className="rm-checkout__hint">Cash on Delivery everywhere we deliver; mobile-wallet transfers are verified before dispatch.</p>
            <div className="rm-pay-methods">
              <label className="rm-pay-method" data-selected={payment === "cod"}>
                <input type="radio" name="pay" checked={payment === "cod"} onChange={() => setPayment("cod")} />
                <span>
                  <span className="rm-pay-method__label">Cash on Delivery</span>
                  <span className="rm-pay-method__hint">Pay in cash when your piece arrives. Signature required.</span>
                </span>
              </label>
              {["bkash", "nagad", "rocket"].map((m) => (
                <label key={m} className="rm-pay-method" data-selected={payment === m}>
                  <input type="radio" name="pay" checked={payment === m} onChange={() => setPayment(m)} />
                  <span>
                    <span className="rm-pay-method__label">{METHOD_LABELS[m]} — send money</span>
                    <span className="rm-pay-method__hint">Send {money(grand)} to <strong style={{ color: "var(--text-primary)" }}>{m === "bkash" ? bkash : m === "nagad" ? nagad : rocket}</strong>, then enter your transaction ID below. {payNote}</span>
                  </span>
                </label>
              ))}
              <div className="rm-pay-method" style={{ cursor: "default", opacity: 0.75 }}>
                <span>
                  <span className="rm-pay-method__label">Debit / credit cards</span>
                  <span className="rm-pay-method__hint">Online card payments require a payment gateway account (e.g. bKash PGW, SSLCOMMERZ). Connect credentials to enable — until then, card checkout is unavailable.</span>
                </span>
              </div>
            </div>
            {payment !== "cod" && (
              <div className="rm-field-row" style={{ marginTop: 16 }}>
                <div className="rm-field-block">
                  <label htmlFor="co-txn">Transaction ID</label>
                  <input id="co-txn" className="rm-input" value={txn} onChange={(e) => setTxn(e.target.value)} aria-invalid={!!errors.txn} />
                  {errors.txn && <p className="rm-field-error">{errors.txn}</p>}
                </div>
                <div className="rm-field-block">
                  <label htmlFor="co-sender">Sender number</label>
                  <input id="co-sender" className="rm-input" value={sender} onChange={(e) => setSender(e.target.value)} aria-invalid={!!errors.sender} />
                  {errors.sender && <p className="rm-field-error">{errors.sender}</p>}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* summary */}
        <aside className="rm-cart__summary" aria-label="Order summary">
          <h2 className="rm-heading-s">Your order</h2>
          <div className="rm-confirm-lines">
            {cart.items.map((i) => (
              <div className="rm-confirm-line" key={i.id}>
                <div className="rm-media" data-tone="light">{i.image && <img src={i.image} alt={i.image_alt} loading="lazy" />}</div>
                <p style={{ flex: 1 }}><strong>{i.name}</strong>{i.variant ? ` · ${i.variant.value}` : ""} × {i.quantity}</p>
                <span>{money(i.line_total)}</span>
              </div>
            ))}
          </div>
          <hr className="rm-divider" />
          <div className="rm-summary-row"><span>Subtotal</span><strong>{money(cart.subtotal)}</strong></div>
          {cart.discount > 0 && <div className="rm-summary-row"><span>Discount{cart.coupon ? ` · ${cart.coupon.code}` : ""}</span><strong>−{money(cart.discount)}</strong></div>}
          <div className="rm-summary-row"><span>Delivery</span><strong>{cart.free_shipping ? "Complimentary" : money(shippingTotal)}</strong></div>
          <div className="rm-summary-row rm-summary-row--total"><span>Total</span><strong>{money(grand)}</strong></div>
          {cart.items.some((i) => i.over_stock)
            ? <p className="rm-field-error" style={{ margin: 0 }}>Adjust over-stock items in your bag before ordering.</p>
            : (
              <button type="submit" className="rm-btn rm-btn--primary" disabled={placing}
                aria-busy={placing || undefined}>
                {placing ? "Placing your order…" : "Place order"}
              </button>
            )}
          <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>
            Prices, stock and totals are re-validated on the server when you place the order. By ordering you agree to the <Link to="/pages/terms" style={{ color: "inherit" }}>Terms</Link>.
          </p>
        </aside>
      </form>
    </main>
  );
}
