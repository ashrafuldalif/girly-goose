/* Email delivery. Every mail is recorded in email_outbox (visible in the CMS).
   When RESEND_API_KEY is configured it is ALSO delivered via Resend; without it,
   flows remain fully testable from the CMS outbox — no fake success states. */

export async function sendEmail(c, { to, subject, body, kind = "generic" }) {
  let delivered = 0;
  const key = c.env.RESEND_API_KEY;
  if (key) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: c.env.EMAIL_FROM || "GIRLY GOOSE <noreply@ramisa.com.bd>",
          to: [to],
          subject,
          text: body,
        }),
      });
      delivered = res.ok ? 1 : 0;
    } catch { delivered = 0; }
  }
  await c.env.DB.prepare(`INSERT INTO email_outbox (to_email, subject, body, kind, delivered) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(to, subject, body, kind, delivered).run();
}

export const verifyEmailBody = (c, user, token) => {
  const base = c.env.SITE_URL || "http://localhost:8787";
  return [
    `Welcome to GIRLY GOOSE, ${user.full_name}.`,
    ``,
    `Confirm your email address to activate your account:`,
    `${base}/verify-email?token=${token}`,
    ``,
    `This link is valid for 72 hours.`,
  ].join("\n");
};

export const resetEmailBody = (c, user, token) => {
  const base = c.env.SITE_URL || "http://localhost:8787";
  return [
    `Hello ${user.full_name},`,
    ``,
    `Reset your GIRLY GOOSE password:`,
    `${base}/reset-password?token=${token}`,
    ``,
    `If you did not request this, ignore this email — your password is unchanged.`,
    `The link is valid for 1 hour.`,
  ].join("\n");
};

export const orderEmailBody = (order, method = "cod") => [
  `Thank you for your order, ${order.full_name}.`,
  ``,
  `Order ${order.order_number} — total ৳${(order.grand_total / 100).toLocaleString("en-BD")}`,
  `Payment: ${method === "cod" ? "Cash on Delivery" : String(method).toUpperCase()}`,
  ``,
  `Track and manage this order in your GIRLY GOOSE account.`,
].join("\n");
