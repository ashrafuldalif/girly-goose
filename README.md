# RAMISA — luxury jewelry e-commerce platform

A complete, CMS-driven e-commerce system for **RAMISA** — cinematic storefront, full order/inventory/commerce backend, and **RAMISA Studio** (the CMS). Built exactly on the project stack:

| Layer | Tech |
| --- | --- |
| Frontend | React 18 + react-router-dom v6 (SPA), plain hand-written CSS with design tokens (`data-theme` ready), zero UI libraries |
| Design system | `src/components/ramisa/*` + `src/styles/ramisa.css` — the component library from the Figma prompts (primitives, commerce, storytelling, brand) |
| Backend | Hono 4 on Cloudflare Workers (`worker/`) |
| Database | Cloudflare D1 (SQLite) — 10 migrations, integer-paisa money, transactional order placement |
| Assets | `index.html` shell + `dist/` SPA served via Workers assets binding; SVG artwork in `public/media/` |
| Scripts | Node `.mjs` — art builder, seed builder, smoke test |

---

## Quick start (local)

```bash
npm install
npm run db:migrate          # apply the 10 D1 migrations locally
npm run db:seed             # build + load seed data (products, CMS content, demo orders)
node scripts/art-builder.mjs # generate demo SVG artwork (already committed, re-run any time)
npm run dev                 # build SPA + wrangler dev → http://localhost:8787
```

Frontend iteration (two terminals — avoids restarting wrangler per build):

```bash
npm run dev:api             # wrangler dev (API on :8787)
npm run dev:web             # vite dev server on :5173, proxies /api → :8787
```

> After `vite build`, restart `wrangler dev` — the dev assets manifest is pinned at startup, so stale servers
> serve the SPA fallback for new hashed chunks (blank page). HTML is served `no-store` and hashed assets
> `immutable` (handled by the worker), so browsers always revalidate the shell.

Verify everything end-to-end:

```bash
npm run smoke               # 25+ API checks: auth, cart, coupons, COD + bkash checkout, admin, permissions, CSRF
```

### Seeded accounts (change before production!)

| Role | Email | Password |
| --- | --- | --- |
| Super Admin | `admin@ramisa.com` | `Ramisa#2025` |
| Product Manager | `pm@ramisa.com` | `Ramisa#2025` |
| Customer Support | `support@ramisa.com` | `Ramisa#2025` |
| Demo customer | `client@example.com` | `Client#2025` |

---

## Deploy to Cloudflare

1. `npx wrangler d1 create ramisa` → put the database id in `wrangler.jsonc`
2. `npm run db:migrate:remote && npm run db:seed:remote`
3. `npx wrangler secret put JWT_SECRET` (32+ random bytes) — **required**
4. Optional: `npx wrangler secret put RESEND_API_KEY` (real email delivery) and/or an R2 bucket binding named `MEDIA` (image uploads)
5. `npm run deploy` and set `SITE_URL` in `wrangler.jsonc` to your domain

---

## What's implemented (requirements coverage)

**Storefront** — CMS-driven homepage (scroll-scrubbed cinematic hero with reduced-motion/mobile fallback, editorial, marquee, flash-sale countdown, testimonials, brands, newsletter), search + suggestions overlay, PLP with category/brand/price/availability/sale filters + 6 sorts + pagination, PDP (gallery zoom, variants with live stock, sale pricing, specs, reviews, FBT + related, JSON-LD), cart (persistent for guests + users, server-computed totals), checkout (guest or account, district-aware delivery zones, COD / bKash / Nagad / Rocket), account (profile, password, addresses, orders w/ tracking + cancel + returns, wishlist, reviews, notifications, transactions), auth (register, verify email, forgot/reset), CMS-driven info pages, custom 404, sitemap.xml + robots.txt, SEO metas, lazy images.

**RAMISA Studio (CMS)** — dashboard (revenue chart, date range, stock alerts, queues), products (full editor: images, variants, specs, flash-sale window, SEO; bulk status; archive-aware delete), categories/brands, inventory (low/out filters, adjustments with movement history), orders (status transitions with rules, courier + tracking, invoice print, payment verification, refunds), customers (profiles, block/unblock), reviews moderation (with rating re-aggregation), coupons (percent/fixed/free-shipping, windows, usage limits), homepage section CMS (reorder/draft/publish, JSON config), banners, navigation, pages (JSON blocks), testimonials, site settings (brand/contact/social/SEO/payments), staff & roles (permission matrix), activity logs, email outbox, contact messages, newsletter list.

**Security** — PBKDF2-SHA256 (120k iterations) password hashing, HS256 JWT in HttpOnly SameSite cookies, CSRF marker-header + same-origin checks on every mutation, prepared statements everywhere, server-side price/stock/coupon/shipping re-validation, transactional stock decrement (no overselling), duplicate transaction-ID rejection, rate limiting on auth/contact/order endpoints, role/permission gate on every admin route, uniform auth errors, security headers, no card data stored, admin activity log.

## Integration slots (deliberately graceful without credentials)

| Integration | Status without credentials | Where to plug in |
| --- | --- | --- |
| Card payments / gateway (bKash PGW, SSLCOMMERZ…) | Card option shows clearly at checkout as unavailable | `worker/routes/cart.js` checkout (add gateway verify), `Checkout.jsx` |
| bKash/Nagad/Rocket online | **Works** as verified manual transfer (customer sends money, enters txn ID, admin verifies server-side) | admin → Payments |
| Email (SMTP/Resend) | Mails recorded in CMS **Email outbox** — flows fully testable | `worker/utils/email.js` (`RESEND_API_KEY`) |
| Image uploads (R2) | Media library accepts pasted URLs; upload returns a clear message | `wrangler.jsonc` `r2_buckets` binding `MEDIA` |
| Couriers (Pathao/Steadfast/RedX/Sundarban) | Manual tracking numbers; adapter slot ready | `worker/routes/admin/orders.js` courier endpoint |

## Notes

- **Money is integer paisa** end-to-end (1 ৳ = 100 paisa). Format with `src/utils/format.js#money`.
- Prices/stock/totals are recomputed on the server at cart read and order placement; the client never sends prices.
- `npm run smoke` is safe to re-run against seeded data (it creates uniquely-named accounts/orders).
- The `/design-library` route renders the full component showcase page (the design-system source of truth).
- **Product photography & hero video**: the real campaign photos (`public/media/products/*.webp`) and the scroll-scrubbed hero video (`public/media/campaign/hero.mp4`) are wired into the seed — necklaces, earrings and the Bridal Parure use real photography; pieces without photos (rings, bangles) use generated SVG art from `scripts/art-builder.mjs` until photography exists. Swap any image via the CMS (URLs are plain strings).
