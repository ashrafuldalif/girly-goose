# RAMISA — Interaction Audit

**Audit date:** 2026-12-04  
**Method:** Real Chromium interaction at 1440, 1024, 768, 390 and 320 px. Hover, focus, click, keyboard Tab/Shift+Tab/Escape, wheel/scroll, form submission, quantity changes, coupon attempts, payment-method switching, mobile menu, search, quick view, PDP zoom, chat panels.
**Constraint:** Mutating calls fail with 403 through the Vite dev proxy (CSRF Origin/Host check). Authenticated/cart/checkout/chat interactions were performed with a **test-only Playwright route bypass** (strip Origin/Referer/Host, forward cookies to `127.0.0.1:8787`). This is harness-only and not production behavior; see the disclosure in `VISUAL_AUDIT.md` §1.

---

## 1. Flows exercised

| Flow | Result |
|---|---|
| Search open → type → results → empty state → Escape | Search results render with a visible focus ring on the first result; Escape closes. Focus returns to the page CTA behind the dialog, not the Search button (`A11Y-02`). |
| Mobile menu open/close | Opens with fade/slide; **Close control is not clickable** because the sticky header paints above the overlay; Escape is the only working close (`INT-03`). |
| PDP size select → Add to bag → toast → cart | Sizes selectable; disabled size correctly non-interactive; toast confirms; cart shows correct size when added from PDP. |
| Quick view → Add to bag | Adds immediately with an unannounced auto-selected size (`INT-01`). |
| PDP image zoom → Escape/wheel/Tab | Backdrop click closes; Escape does nothing; page scrolls behind; Tab reaches thumbnails (`INT-02`). |
| Cart quantity +/−, remove, coupon | Quantity updates line and summary; invalid coupon shows an inline error; remove works. |
| Checkout: fill, change district, choose delivery/payment, submit empty | Payment method panels switch; changing district leaves stale city/area; shipping summary did not update to the selected district (`INT-04`); empty submit shows a toast but field states are inconsistent (`INT-06`). |
| Login / register / password errors | Inline errors and toasts render; redirects work; login via the bypass harness succeeded. |
| Wishlist (signed out) | Redirects to login. Signed-in wishlist fails because of the endpoint mismatch (`INT-05`). |
| Account tabs | Profile renders; addresses spinner never resolves; orders/notifications/transactions silently look empty; raw “API route not found.” toasts appear (`INT-05`). |
| Chat (guest and signed-in) | Launcher opens panels; guest panel has no dialog semantics; signed-in panel has dialog role but no focus move/trap; controls visually inconsistent (`INT-07`). |
| Filters at 320 | Drawer opens above content (`z-index:220`) but the chat FAB (`z-index:250`) covers the primary action (`VIS-06`). |
| Hover states | Nav underline, icons, cards, CTA hover all animate cleanly (see Animation doc). |

---

## 2. Detailed interaction findings

### INT-01 — Quick view silently chooses the first in-stock size
- **Route:** grid cards on `/`, `/collections`, related products
- **Severity:** High
- **Evidence:** `evidence/interactions/quickview-modal.png`; cart after quick add showed `Size · 50`; probe output from `probe-quickadd.mjs`.
- **Steps:** Open Quick view on a product with multiple sizes → click “Add to bag”. The modal simultaneously displays “Multiple sizes — choose on the product page.”
- **Actual:** Product is added with the first variant where `stock > 0` (observed Size 50). No size selector is shown and no toast names the chosen size.
- **Why it matters:** Jewelry sizing is a ring size; customers can purchase the wrong physical item without ever choosing. This is a commercial and trust failure, not just a UI nit.
- **Verified cause:** `src/components/shop/ProductCard.jsx:55-59`:
  `const v = product.variants?.length ? product.variants.find((x) => x.stock > 0) : null; await addItem(product.id, v?.id ?? null, 1);`
  The explanatory note is at line 90.
- **Recommendation:** Either add a size selector to Quick view (and block Add until selected) or make the button “View details” and remove Add to bag from Quick view. Never silently pick a size.

### INT-02 — PDP zoom overlay cannot be closed by keyboard and does not lock the page
- **Route:** `/product/:slug`
- **Severity:** High
- **Evidence:** `evidence/interactions/pdp-zoom.png`, `evidence/accessibility/zoom-escape.png`.
- **Steps:** Open the zoom button → press Escape → scroll wheel → Tab repeatedly.
- **Actual:** Escape does nothing (zoom still open); the page behind scrolls ~500 px; Tab moves to thumbnails/controls behind the overlay. There is no visible close button; only clicking the dim backdrop closes it.
- **Animation state:** Fade-in 250 ms; the overlay is a plain image surface with no close affordance.
- **Why it matters:** Keyboard and pointer users without a backdrop click (touch exploration, motor impairment) can become trapped; background scrolling disorients.
- **Verified cause:** The overlay is just a clickable div with no key handling, focus management or scroll lock: `src/pages/Product.jsx:174-178`.
- **Recommendation:** Use the shared modal/dialog pattern: close button, Escape, focus trap, focus return to the zoom trigger, `body` scroll lock, and an `aria-modal` dialog label. Verify Escape and Tab at 320/1440.

### INT-03 — Mobile menu’s Close control is painted under the sticky header and does not close the menu
- **Route:** all, ≤1023 px
- **Severity:** High
- **Evidence:** `evidence/accessibility/mobile-menu-390.png`, `evidence/responsive/390/menu-open.png`.
- **Steps:** Open the menu at 390 → inspect/click the visible Close control.
- **Actual:** The overlay uses `z-index:100`; the sticky header uses `z-index:120`. The overlay’s bar sits at the top of the screen, underneath the real header. A 44×44 “Close menu” control exists at (24,25), but `document.elementFromPoint` at its centre returns the header’s **“Open menu”** burger. Clicking it re-opens (already open) instead of closing. The menu can only be closed with Escape. The header burger still announces “Open menu” while the menu is open; duplicate wordmarks/controls are visible.
- **Why it matters:** Touch users see a close X that does nothing; the primary mobile navigation is effectively a one-way door.
- **Verified cause:** Overlay stacking: `src/styles/ramisa.css:515` (`z-index:100`) vs header inline `zIndex:120` in `src/components/layout/Header.jsx:187-188`. Menu markup/dialog at `Header.jsx:106-111`; no close control above the header.
- **Recommendation:** Render the menu above the header (or move the menu bar into the header layer), ensure only one logo/control set is interactive, set `aria-expanded`/label to “Close menu” when open, and trap focus. Verify `elementFromPoint` at the Close centre returns the close button.

### INT-04 — Changing District leaves the previous district’s City and Area
- **Route:** `/checkout`
- **Severity:** High
- **Evidence:** `evidence/interactions/checkout-chattogram.png` (District “Chattogram”, City “Dhaka”, Area “Banani”); `evidence/interactions/checkout-bkash.png`.
- **Steps:** Default address is Dhaka/Banani → change District to Chattogram.
- **Actual:** City and Area remain Dhaka/Banani. District, city and area become mutually contradictory in the same address block. The summary also continued to show the Dhaka delivery line in the captured state.
- **Why it matters:** Wrong delivery address/zone leads to mis-shipped orders and wrong charges.
- **Verified cause:** The district `<select>` updates only `form.district` (`src/pages/Checkout.jsx:173-177`); there is no dependent reset/reload of city/area (unlike saved-address selection, which copies a whole address at line 143). The shipping quote effect depends only on `form.district` (`Checkout.jsx:59-67`); whether the summary charge updated could not be conclusively verified because POSTs traverse the dev-proxy CSRF path — treat the stale **city/area** as verified and the stale **charge** as suspected.
- **Recommendation:** On district change, clear/validate city and area (or drive them from a district→city dataset), set the matching delivery zone explicitly, and show the chosen zone name in the summary. Re-test with a real origin in preview/production.

### INT-05 — Account sub-API calls omit the `/account` prefix; addresses lock up and other tabs falsely appear empty
- **Route:** `/account` (Addresses, Wishlist, Orders, Notifications, Transactions)
- **Severity:** High
- **Evidence:** `evidence/interactions/account-addresses.png` (infinite “PLEASE WAIT…” + two “API route not found.” toasts), `account-wishlist.png` (“Your wishlist is empty…”), `account-orders.png`, `account-notifications.png`, `account-transactions.png`.
- **Steps:** Sign in → open each tab.
- **Actual:** Addresses never leaves the spinner; each render fires the failing load and produces raw error toasts. Wishlist/orders/notifications/transactions swallow the same failure into empty arrays, so the UI tells the customer they have no data when the request actually failed.
- **Why it matters:** Customers cannot manage addresses or see orders; the false-empty states hide a systemic failure and the raw internal error text leaks into the UI.
- **Verified cause:** The Worker mounts the router at `/api/account` (`worker/index.js:82`), but the client calls `/addresses` (`src/pages/Account.jsx:181`), `/addresses/...` (192-199), `/wishlist` (262-265), `/orders` (298, 73), `/notifications` (299), `/transactions` (300) without the `/account` prefix. `AddressBook` also keeps `list === null` on error and therefore renders `<Spinner />` forever (`Account.jsx:181-183`). Wishlist explicitly converts errors to `[]` (`Account.jsx:262`).
- **Recommendation:** Correct the paths to `/account/addresses`, `/account/wishlist`, `/account/orders`, `/account/notifications`, `/account/transactions`, and add explicit error states (retry) instead of spinner-forever or false-empty. Route the raw `e.message` through a friendly error mapper. Re-test all tabs signed in.

### INT-06 — Checkout validation toast claims “highlighted fields” that are not clearly highlighted
- **Route:** `/checkout`
- **Severity:** Medium
- **Evidence:** `evidence/interactions/checkout-validation-errors.png`.
- **Steps:** Submit an empty checkout.
- **Actual:** Toast says “Please review the highlighted fields.” Full name/phone/email/address get `aria-invalid` and a gold border; District/City/Area errors are not expressed on the controls; the gold border is the same decorative accent used throughout, so it does not read as an error. Error text is present but not associated via `aria-describedby`; focus is not moved to the first invalid field.
- **Why it matters:** Users (especially keyboard/screen-reader users) cannot reliably locate what failed; the instruction is inaccurate.
- **Verified cause:** Only some inputs set `aria-invalid` (`src/pages/Checkout.jsx:157,162,169,196,264,269`); District (173-177), City and Area have no error state. Error styling is a subtle accent border (`src/styles/global.css:93`); error paragraphs have no ids/`aria-describedby`; toast text at `Checkout.jsx:102`.
- **Recommendation:** Introduce a consistent error style distinct from the decorative accent, mark every invalid control, connect messages with `aria-describedby`/`role="alert"`, move focus to the first error, and change the toast copy if not all fields are visually marked. Re-test with keyboard and a screen reader.

### INT-07 — Chat: guest panel has no dialog semantics or focus management; signed-in controls are undersized/inconsistent
- **Routes:** all (chat launcher), guest and signed-in
- **Severity:** Medium
- **Evidence:** `evidence/interactions/chat-guest.png`, `chat-signed-in.png`, `evidence/accessibility/chat-guest-semantics.png`.
- **Observation:** The guest panel is a plain `<div className="chat-panel chat-panel--guest">` with no `role`, no `aria-label`, no focus move, and no trap. The signed-in panel has `role="dialog" aria-label="Customer support chat"` but the same focus limitations. Signed-in minimize/close icons are 38×38 px (`src/styles/global.css:643`), below the 44 px target used elsewhere, and the panel header/identity structure differs from the guest panel.
- **Why it matters:** Screen readers do not announce the guest panel as a dialog; keyboard users must tab through the page behind it; small controls are harder to hit.
- **Cause:** `src/components/chat/ChatWidget.jsx:101-113` (guest) vs `125-133` (signed-in); button sizing CSS at `global.css:643`.
- **Recommendation:** Use one dialog component for both states with `role="dialog"`, `aria-modal` and a labelled heading, focus the panel on open, trap/restore focus, support Escape, and make header controls ≥44 px.

### INT-08 — Signed-in email field appeared blank (suspected)
- **Route:** `/account?tab=profile`
- **Severity:** Low — **Suspected**
- **Evidence:** `evidence/interactions/account-default.png`, `account-addresses.png`.
- **Observation:** The disabled Email field rendered empty for the signed-in test account. The profile endpoint hydrate only sets `full_name` and `phone` (`src/pages/Account.jsx:301`); the email input binds to `user.email` from auth context (`Account.jsx:363`). Since the test session used a harness-created account, the blank value may be test data rather than a product bug.
- **Why it matters (if real):** Customers cannot confirm which email receives order updates.
- **Recommendation:** Verify with a normally registered production-like account. If reproducible, hydrate email from `/account/profile` (or `/auth/me`) and render a placeholder when missing rather than an empty disabled field.

---

## 3. Interaction strengths

- PDP size selection correctly prevents disabled sizes; Add to bag feedback is immediate and the cart reflects the chosen size.
- Cart quantity controls are 44×44 px and update totals correctly; invalid coupons fail with a readable inline message.
- Payment method selection visibly switches the instruction panel (bKash/Nagad/Rocket numbers and transaction fields).
- Login/register/password forms show inline mismatch/credential errors and redirect correctly.
- Search surfaces results and a designed empty state; focus ring is clear.
- Desktop hover states (nav underline, icon draw, card image, CTA) are coherent and not overdone.
- Escape closes search and quick view; backdrop clicks work where a backdrop exists.
- Reduced motion removes motion without breaking interaction (see Animation doc).