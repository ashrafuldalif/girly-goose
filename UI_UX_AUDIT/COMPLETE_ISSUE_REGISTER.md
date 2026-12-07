# RAMISA — Complete Issue Register

**Audit date:** 2026-12-04  
**Status:** Audit complete. **No source files were modified.** Awaiting approval before any fix.
**Total unique issues:** 37 — **3 Critical, 7 High, 18 Medium, 9 Low.**
**Verification key:** ✅ = reproduced in the live rendered site and backed by measurements/screenshots. ◐ = visual state verified, specific cause suspected (stated in the domain document). All issues are also described in their domain document with full detail.

---

## 1. Register

| ID | Severity | Route / area | Finding | Verified | Evidence |
|---|---|---|---|---|---|
| **RSP-01** | **Critical** | `/product/:slug` ≤899 px | Mobile purchase bar computes `fixed` but is laid out against the route wrapper and sits thousands of px below the viewport; never docks, scrolls away. At 768 the CTA is far below a 710×1213 gallery. | ✅ | `evidence/responsive/{320,375,390,430,768}/product-sticky-bottom.png`, `768/product-loaded.png` |
| **RSP-02** | **Critical** | `/cart` 320/375 | Cart line is 358 px starting at x20, right edge 378 (58 px past 320); qty/price/remove clipped. Document overflow is masked by clipping. | ✅ | `evidence/responsive/320/cart-item.png`, `375/cart-item.png`, `probe-final.json` |
| **RSP-03** | **Critical** | `/pages/contact`, `/pages/about` | Lede computes line-height **640 px** at 20 px font; paragraph is 1280 px tall on mobile, 640 px on desktop. Pages are mostly blank. | ✅ | `evidence/responsive/*/contact-lede.png`, `responsive-states-report.json` |
| **INT-05** | High | `/account` tabs | Addresses call `/api/addresses` instead of `/api/account/addresses`; infinite spinner + raw toasts; wishlist/orders/notifications/transactions falsely appear empty. | ✅ | `evidence/interactions/account-addresses.png`, `account-wishlist.png`, `account-orders.png` |
| **INT-01** | High | Grid quick view | “Add to bag” silently selects the first in-stock size (observed 50) while the modal says choose on the product page. | ✅ | `evidence/interactions/quickview-modal.png`; cart line `Size · 50` |
| **INT-02** | High | `/product/:slug` zoom | Zoom overlay has no close button; Escape does nothing; body scrolls behind; Tab reaches thumbnails. | ✅ | `evidence/interactions/pdp-zoom.png`, `evidence/accessibility/zoom-escape.png` |
| **INT-03** | High | Mobile menu ≤1023 px | Overlay z100 sits under sticky header z120; visible Close is covered by the header burger and clicking it doesn’t close; keyboard focus not trapped. | ✅ | `evidence/accessibility/mobile-menu-390.png`, `evidence/responsive/390/menu-open.png` |
| **INT-04** | High | `/checkout` | Changing District to Chattogram leaves City “Dhaka” and Area “Banani”; contradictory address. Summary charge update unconfirmed. | ✅ state / ◐ charge | `evidence/interactions/checkout-chattogram.png`, `checkout-bkash.png` |
| **VIS-01** | High | `/` hero | 3D diamond is a flat grey faceted mesh with visible edge lines, no environment/refraction/sparkle; overlaps photographed jewelry. | ✅ | `evidence/animations/diamond-{0..5}.png`, `home-motion.webm`, `responsive/*/home-top.png` |
| **VIS-06** | High | collections/login/checkout/product/footer | Chat FAB overlaps “Show results” in the 320 filter drawer, checkout City field, PDP price/size guide, login links and footer legal text. | ✅ | `evidence/responsive/320/filters-open.png`, `evidence/interactions/checkout-chattogram.png`, `1024/product-loaded.png` |
| **A11Y-01** | Medium | all | Skip link is visible and changes hash, but focus stays on `BODY`; some loading/empty states lack `main#main`. | ✅ | `evidence/accessibility/skip-link.png` |
| **A11Y-02** | Medium | header search | Search dialog starts focus in input but Tab escapes to page CTA; Escape returns focus to underlying CTA, not Search button. | ✅ | `evidence/interactions/search-open.png`, `search-results-ring.png` |
| **A11Y-03** | Medium | quick view | Focus starts on modal, escapes to background after 3 controls; Escape partly returns to Quick view. | ✅ | `evidence/interactions/quickview-modal.png` |
| **A11Y-04** | Medium | chat panels | Guest panel has no dialog role/name/focus management; signed-in controls are 38×38 px and header differs. | ✅ | `evidence/accessibility/chat-guest-semantics.png`, `interactions/chat-*.png` |
| **A11Y-05** | Medium | all ≤599 px | Theme toggle `display:none`; no theme control in mobile menu; phone users cannot switch light/dark. | ✅ | `evidence/accessibility/light/mobile-login.png`; menu audit (0 controls) |
| **A11Y-06** | Medium | `/checkout` empty | Empty state has no `h1` (only `h3`) and no `main#main`. | ✅ | Headings audit; checkout empty capture |
| **A11Y-07** | Medium | announcement | All segments concatenated without separators; rotation every 4.2 s has no live region or pause control. | ✅ | `probe-final.json` announce samples; mobile header captures |
| **A11Y-08** | Medium | home marquee | No discoverable pause control; focus pauses but is not communicated; moving statement is `aria-hidden` from screen readers. | ✅ | `evidence/animations/marquee-0.png`, `marquee-hover.png` |
| **A11Y-10** | Medium | home/collections/product | 16/35, 12/24, 10/17 images have empty alt; sampled product cards with visible names use `alt=""`. | ✅ count / ◐ intent | DOM image audit; `responsive/1440/*-loaded.png` |
| **ANM-01** | Medium | `/` first load | Splash overlaps and hides the staged hero entrance; hero finishes under the splash and appears already settled. | ✅ | `evidence/animations/splash-00..15.png`, `home-motion.webm` |
| **ANM-02** | Medium | `/collections` load | Skeleton media 360 px vs final card ~540 px; measured CLS 0.0489. | ✅ | `evidence/animations/collections-skeleton.png`, `collections-final.png` |
| **ANM-03** | Medium | all first load | Font swap causes second CLS 0.0524; CTA 120→52 px, title 685→601 px at ~823 ms. Two Google Fonts `@import`s. | ✅ | FOUT captures; font source |
| **INT-06** | Medium | `/checkout` | Toast says “highlighted fields”; only some inputs have `aria-invalid`, error border matches decorative gold, no `aria-describedby`, focus not moved. | ✅ | `evidence/interactions/checkout-validation-errors.png` |
| **INT-07** | Medium | chat guest/signed-in | No unified dialog semantics/focus; 38 px controls; header composition inconsistent between states. | ✅ | `evidence/interactions/chat-guest.png`, `chat-signed-in.png` |
| **RSP-04** | Medium | `/blog` 320 | Search button right edge 349 px in a 320 viewport; clipped. | ✅ | `evidence/responsive/320/blog-loaded.png` |
| **VIS-02** | Medium | `/` home rows | 4 CMS products in a 3-column grid leave an orphan card and large dead space. | ✅ | `evidence/responsive/1440/home-top.png`, `scroll/home-0*.png` |
| **VIS-04** | Medium | touch grids | Quick view buttons are permanently opaque over product art under `hover:none`. | ✅ | `evidence/responsive/320/collections-loaded.png` … `430` |
| **VIS-05** | Medium | `/checkout` | Delivery/payment label and hint spans render inline (“Outside Dhaka3–5 day(s)”, “Cash on DeliveryPay…”), plus stray “D”. | ✅ | `evidence/interactions/checkout-chattogram.png`, `checkout-bkash.png` |
| **INT-08** | Low | `/account` profile | Email field rendered blank while signed in; email not hydrated by profile endpoint. Test-account data may explain it. | ◐ | `evidence/interactions/account-default.png` |
| **RSP-05** | Low | `/product` 768 | Single-column gallery 710×1213 pushes CTA below a full viewport. | ✅ | `evidence/responsive/768/product-loaded.png` |
| **RSP-06** | Low | `/collections` 320 | POPULAR tag and wishlist heart overlap on narrow cards. | ✅ | `evidence/responsive/320/collections-loaded.png` |
| **VIS-03** | Low | ≥1600 px grids | 4-column switch shrinks cards to ~251.5 px at 1920 vs ~343 px at 1440; container caps at 1440. | ✅ | `evidence/responsive/1440/collections-loaded.png`, `1920/…` |
| **VIS-07** | Low | prices | `৳` renders raised/superscript above numerals in PDP, cart, checkout. | ✅ state / ◐ font cause | `evidence/responsive/320/cart-item.png`, checkout captures |
| **VIS-08** | Low | footer | Instagram and Facebook each appear twice under “Follow”. | ✅ | `evidence/responsive/1440/footer-full.png` |
| **VIS-09** | Low | `/login` light mobile | “CLIENT VAULT” caption overlaps the gold ring illustration. | ✅ | `evidence/accessibility/light/mobile-login.png` |
| **A11Y-09** | Low | collections/blog | Heading levels jump `h1`→`h3`; no `h2` section level. | ✅ | Heading audit; loaded screenshots |
| **A11Y-11** | Low | `/account` sidebar | Active tab only inline colour; no `aria-current`/selected state; `.is-active` CSS targets links only. | ✅ | `evidence/interactions/account-default.png`; DOM audit |

---

## 2. Severity summary

| Severity | Count | IDs |
|---|---|---|
| **Critical** | 3 | RSP-01, RSP-02, RSP-03 |
| **High** | 7 | INT-01, INT-02, INT-03, INT-04, INT-05, VIS-01, VIS-06 |
| **Medium** | 18 | A11Y-01..08, A11Y-10, ANM-01..03, INT-06, INT-07, RSP-04, VIS-02, VIS-04, VIS-05 |
| **Low** | 9 | A11Y-09, A11Y-11, INT-08, RSP-05, RSP-06, VIS-03, VIS-07, VIS-08, VIS-09 |

*(A11Y-09 and A11Y-11 are Low; the medium count includes A11Y-01 through A11Y-08 and A11Y-10.)*

---

## 3. Systems affected

| System | Issues |
|---|---|
| Route/layout shell | RSP-01, RSP-02, RSP-03, RSP-04, RSP-05, VIS-02, VIS-03 |
| Commerce integrity | INT-01, INT-04, INT-05, INT-06, INT-08 |
| Modal/navigation architecture | INT-02, INT-03, A11Y-02, A11Y-03, A11Y-04, INT-07 |
| Mobile commerce | RSP-01, RSP-02, VIS-04, VIS-06, RSP-06 |
| Brand visual identity | VIS-01, VIS-05, VIS-07, VIS-08, VIS-09 |
| Accessibility | A11Y-01..11, INT-02, INT-03, INT-06, VIS-06 |
| Loading/performance | ANM-01, ANM-02, ANM-03 |

---

## 4. Evidence and verification notes

- Every full-page and state screenshot is under `UI_UX_AUDIT/evidence/`; see `EVIDENCE_INDEX.md` for the ID→file map.
- Measurements come from `responsive-states-report.json`, `probe-final.json`, `animation-report.json`, `accessibility-report.json`, and the probe scripts in `UI_UX_AUDIT/`.
- **Dev-proxy disclosure:** mutations through the Vite proxy return 403 (CSRF Origin/Host mismatch). Authenticated/checkout/chat states were inspected with a test-only Playwright route bypass. This does not change the product code and must not be presented as production behavior. Cart/checkout UI findings are still valid for state rendering, but any server-side mutation behavior should be re-verified against a real origin.
- **Simulated state:** mobile light theme (A11Y-05). It is a persisted-preference render, not a UI-reachable state.
- **Not inspected:** admin console, real payment gateway, email delivery, live agent chat replies, native screen reader, forced-colors/high-contrast, print. Documented as out of scope rather than assumed.