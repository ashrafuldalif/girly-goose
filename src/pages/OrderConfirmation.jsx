/* Order confirmation — shown right after placement, also works when revisiting the number. */

import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../utils/api.js";
import { Meta, Spinner } from "../components/ui/Ui.jsx";
import { Eyebrow } from "../components/ramisa/Primitives.jsx";
import { money, statusLabel, METHOD_LABELS } from "../utils/format.js";
import { useAuth, useToast } from "../context/AppProvider.jsx";

export default function OrderConfirmation() {
  const toast = useToast();
  const { number } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (!location.state?.order && user) {
      api.get(`/account/orders/${number}`).then((d) => setOrder(d.order)).catch(() => {}).finally(() => setLoading(false));
    }
  }, [number, user, location.state]);

  if (loading) return <main className="rm-container rm-section"><Spinner /></main>;
  if (!order) {
    return (
      <main className="rm-container rm-section">
        <div className="rm-order-confirmation">
          <Eyebrow>Order {number}</Eyebrow>
          <h1 className="rm-display-l">Confirmation received.</h1>
          <p className="rm-body" style={{ color: "var(--text-secondary)" }}>
            {user ? "Sign in to view full details of this order in your account." : "Sign in with the email used at checkout to follow this order."}
          </p>
          <div style={{ display: "flex", gap: 12 }}>
            <Link className="rm-btn rm-btn--primary" to={user ? "/account/orders" : "/login"}>Continue</Link>
            <Link className="rm-btn rm-btn--secondary" to="/collections">Back to the collection</Link>
          </div>
        </div>
      </main>
    );
  }

  const instr = order.payment_instructions;
  const copyNumber = async () => {
    try { await navigator.clipboard.writeText(order.order_number); toast.success("Order number copied."); }
    catch { toast.info(order.order_number); }
  };
  return (
    <main className="rm-container" id="main">
      <Meta title={`Order ${order.order_number} | GIRLY GOOSE`} description="Your GIRLY GOOSE order confirmation." />
      <div className="rm-order-confirmation">
        <Eyebrow>{order.payment_status === "pending_verification" ? "Payment awaiting verification" : "Order received"}</Eyebrow>
        <p className="rm-order-number" aria-live="polite">{order.order_number}</p>
        <button type="button" className="rm-copy-btn" onClick={copyNumber}>Copy order number</button>
        <h1 className="rm-heading-s">Thank you.</h1>
        <p className="rm-body" style={{ color: "var(--text-secondary)" }}>
          A confirmation has been sent to {order.email}. Total {money(order.grand_total)} · {METHOD_LABELS[order.method] || order.method} · {order.shipping_method}
          {order.estimated_delivery ? ` · ${order.estimated_delivery}` : ""}
        </p>
        {instr && (
          <div className="rm-alert rm-alert--warn" style={{ textAlign: "left" }}>
            <div>
              <strong>Complete your payment.</strong> Send {money(order.grand_total)} to {instr.number} if you have not already. Your order enters preparation once the transaction ID (<strong style={{ color: "var(--text-primary)" }}>{order.transaction_id || "the one you entered"}</strong>) is verified — usually within one business day.
              <br /><span style={{ color: "var(--text-muted)" }}>{instr.note}</span>
            </div>
          </div>
        )}
        {order.payment_status === "unpaid" && order.method === "cod" && (
          <div className="rm-alert rm-alert--success" style={{ textAlign: "left" }}>
            <div><strong>Cash on Delivery.</strong> Keep {money(order.grand_total)} ready — the courier collects payment on arrival.</div>
          </div>
        )}
        <div className="rm-confirm-steps" aria-label="What happens next">
          <div className="rm-confirm-step">
            <span className="rm-label">01</span>
            <p>{order.method === "cod" ? "We confirm your order and prepare the piece in the atelier." : "We verify your payment — usually within one business day."}</p>
          </div>
          <div className="rm-confirm-step">
            <span className="rm-label">02</span>
            <p>Your piece is quality-checked, cased, and handed to the courier insured. Tracking arrives by email and in your account.</p>
          </div>
          <div className="rm-confirm-step">
            <span className="rm-label">03</span>
            <p>Delivery in {order.estimated_delivery || "1–5 day(s)"}. Signature on receipt. Returns open for 7 days after delivery.</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          {user && <Link className="rm-btn rm-btn--primary" to="/account/orders">Track this order</Link>}
          <Link className="rm-btn rm-btn--secondary" to="/collections">Continue browsing</Link>
        </div>
      </div>
    </main>
  );
}
