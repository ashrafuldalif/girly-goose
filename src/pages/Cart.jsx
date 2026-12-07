/* Shopping bag — quantities, coupons, totals. All figures come from the server. */

import { Link, useNavigate } from "react-router-dom";
import { useCart, useToast, useAuth } from "../context/AppProvider.jsx";
import { Meta, Spinner } from "../components/ui/Ui.jsx";
import { Eyebrow, TextLink } from "../components/ramisa/Primitives.jsx";
import { money, discountPct } from "../utils/format.js";
import { useState } from "react";

export default function Cart() {
  const { cart, busy, setQty, removeItem, applyCoupon, removeCoupon } = useCart();
  const toast = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  if (!cart) return <main className="rm-container rm-section"><Spinner /></main>;

  const applyCode = async (e) => {
    e.preventDefault();
    try { await applyCoupon(code.trim()); toast.success("Coupon applied."); setCode(""); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <main className="rm-container" id="main">
      <Meta title={`Your bag | GIRLY GOOSE`} description="Review the pieces in your bag." />
      <div className="rm-page-head">
        <Eyebrow>Your bag</Eyebrow>
        <h1 className="rm-display-l">{cart.counts.items > 0 ? `${cart.counts.items} object${cart.counts.items === 1 ? "" : "s"}` : "Your bag"}</h1>
      </div>
      {cart.items.length === 0 ? (
        <div className="rm-feedback" style={{ marginBottom: 96 }}>
          <h3 className="rm-feedback__title">Nothing here, just yet.</h3>
          <p className="rm-body-sm rm-feedback__text">Exceptional pieces are waiting.</p>
          <Link className="rm-btn rm-btn--primary" to="/collections" style={{ display: "inline-flex", alignItems: "center" }}>Enter the collection</Link>
        </div>
      ) : (
        <div className="rm-cart">
          <div className="rm-cart__lines">
            {cart.items.map((item) => {
              const pct = discountPct(item.unit_price, item.unit_price);
              return (
                <div className="rm-cart-line" key={item.id}>
                  <Link to={`/products/${item.slug}`} className="rm-media" data-tone="light" aria-label={item.name}>
                    {item.image && <img src={item.image} alt={item.image_alt || item.name} loading="lazy" />}
                  </Link>
                  <div className="rm-cart-line__info">
                    <h3><Link to={`/products/${item.slug}`}>{item.name}</Link></h3>
                    {item.variant && <p className="rm-cart-line__meta">{item.variant.name} · {item.variant.value}</p>}
                    <p className="rm-cart-line__meta">{item.sku}{item.material ? ` · ${item.material}` : ""}</p>
                    {item.over_stock && <p className="rm-field-error">Only {item.stock} available — reduce the quantity.</p>}
                    <p className="rm-cart-line__meta">{money(item.unit_price)} each</p>
                  </div>
                  <div className="rm-cart-line__end">
                    <div className="rm-qty" role="group" aria-label={`Quantity for ${item.name}`}>
                      <button type="button" disabled={busy} aria-label="Decrease quantity" onClick={() => setQty(item.id, item.quantity - 1)}>−</button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button type="button" disabled={busy || item.quantity >= item.stock} aria-label="Increase quantity" onClick={() => setQty(item.id, item.quantity + 1)}>+</button>
                    </div>
                    <strong>{money(item.line_total)}</strong>
                    <button type="button" className="rm-cart-line__remove" disabled={busy} onClick={() => removeItem(item.id)}>Remove</button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="rm-cart__summary" aria-label="Order summary">
            <h2 className="rm-heading-s">Summary</h2>
            <div className="rm-summary-row"><span>Subtotal</span><strong>{money(cart.subtotal)}</strong></div>
            {cart.discount > 0 && (
              <div className="rm-summary-row"><span>Discount{cart.coupon ? ` · ${cart.coupon.code}` : ""}</span><strong>−{money(cart.discount)}</strong></div>
            )}
            {cart.coupon_error && <p className="rm-field-error" style={{ margin: 0 }}>{cart.coupon_error}</p>}
            <div className="rm-summary-row"><span>Delivery</span><strong>{cart.free_shipping ? "Complimentary" : "Calculated at checkout"}</strong></div>
            <div className="rm-summary-row rm-summary-row--total"><span>Total</span><strong>{money(cart.grand_total)}</strong></div>

            {!cart.coupon ? (
              <form className="rm-coupon-form" onSubmit={applyCode}>
                <label className="rm-sr" htmlFor="coupon">Coupon code</label>
                <input id="coupon" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
                <button type="submit" className="rm-btn rm-btn--secondary" style={{ minWidth: 0, height: 48, padding: "0 18px" }}>Apply</button>
              </form>
            ) : (
              <button type="button" className="rm-cart-line__remove" onClick={removeCoupon}>Remove coupon</button>
            )}

            <button type="button" className="rm-btn rm-btn--primary" disabled={busy || cart.items.some((i) => i.over_stock)}
              onClick={() => navigate(user ? "/checkout" : "/checkout?guest=1")}>
              Proceed to checkout
            </button>
            {!user && <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>Guest checkout is available — you can also <Link to="/login" style={{ color: "var(--text-secondary)" }}>sign in</Link> to save your bag.</p>}
            <TextLink as={Link} to="/collections" arrow={false}>Continue browsing</TextLink>
          </aside>
        </div>
      )}
    </main>
  );
}
