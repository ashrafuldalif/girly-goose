# RAMISA — Visual UI/UX Audit

**Audit date:** 2026-12-04  
**Target:** Running site at `http://localhost:5173` (React 18 + Vite SPA, Worker API)
**Method:** Real Chromium (Playwright, system Chrome), DOM/computed-style correlation, screenshots and frame captures. No source was modified.
**Scope:** Home, Collections/PLP, Product/PDP, Cart, Checkout, Account, Login/Register/Password, Blog, Blog post, Contact, About, FAQ, legal pages, 404, navigation, footer, overlays, 3D hero, search, chat.
**Companion documents:** `COMPLETE_ISSUE_REGISTER.md`, `ANIMATION_AUDIT.md`, `INTERACTION_AUDIT.md`, `RESPONSIVE_VISUAL_AUDIT.md`, `ACCESSIBILITY_AUDIT.md`, `PRIORITY_FIX_ROADMAP.md`, `EVIDENCE_INDEX.md`.

---

## 1. Environment and constraints (read this before the findings)

- **Dev proxy and CSRF.** The Vite `/api` proxy rewrites `Origin`/`Host` in a way the Worker rejects with **403 “Cross-origin request blocked”** for any mutating request (POST/PUT/PATCH/DELETE). That is a development-proxy artifact, not necessarily user-facing production behavior.
- **Test-only bypass.** To inspect authenticated pages, cart, checkout and chat, the audit harness intercepted requests with Playwright and stripped `Origin`, `Referer` and `Host`, forwarded cookies and sent the request to `127.0.0.1:8787`. This bypass existed **only in the audit browser session**. It is not a suggested fix and must not be read as production behavior.
- **Mobile light theme is simulated.** The theme toggle is `display:none` below 600 px (`src/styles/cinematic.css:189`) and the mobile menu exposes no substitute. Mobile light-theme screenshots were produced by pre-setting `localStorage["rm-theme"]="light"`, i.e. a persisted-preference state, not a state reachable through the mobile UI. This is itself recorded as `A11Y-05`.
- **Not inspected:** admin console, real payment-gateway/card authorization, transactional email delivery, live agent chat replies, native screen-reader output (keyboard and automated accessibility checks were used), high-contrast/forced-colors mode, print styles. These are documented because they could not be inspected.
- **Masked overflow.** `body`/`html` use `overflow-x` clipping, so `document.scrollWidth` can equal the viewport even when children extend beyond it. Responsive overflow findings were confirmed by measuring child rectangles, not only `scrollWidth`.

---

## 2. Route-by-route visual assessment

| Route / area | Composition and hierarchy | Main visual observations | Issue IDs |
|---|---|---|---|
| `/` Home | Strong editorial rhythm, warm obsidian/silver palette, generous section spacing | Centerpiece 3D diamond reads as a flat grey faceted ball with visible edges; it overlaps photographed jewelry rather than sitting in a designed stage. Several CMS rows place 4 products into a 3-column grid, leaving a large orphan card. At ≥1600 px the grid switches to 4 columns and cards shrink abruptly. Mobile card quick-view buttons sit permanently over the artwork. | VIS-01, VIS-02, VIS-03, VIS-04 |
| `/collections` | Clear filter rail + grid, consistent card typography | Good desktop composition; cards hold a coherent 3:4-ish image rhythm. At 320 px section tags/heart collide on warm-light product art; quick-view overlay competes with product imagery on touch. Empty/loading states are handled, but skeleton height ≠ final card height. | VIS-04, RSP-06, ANM-02 |
| `/product/:slug` | Luxury PDP with gallery, sticky purchase intent, disclosures | Desktop reads well. At 768 px the single-column gallery is 710×1213 px and pushes the CTA far below the fold. The mobile bottom bar is styled as fixed but never appears fixed. Zoom overlay is visually bare (image on dimmer only, no close affordance). A short curved ৳ glyph renders noticeably raised above the price baseline. | RSP-01, RSP-05, INT-02, VIS-07 |
| `/cart` | Two-column lines + summary on desktop | Desktop hierarchy is sound. At 320/375 px the cart row exceeds the viewport: quantity stepper, price and remove control are clipped; the summary is also cut. Empty cart has a clear `h1`. | RSP-02 |
| `/checkout` | Three-step composition, address, delivery, payment, summary | Section numbering and whitespace are good. Delivery/payment labels and their descriptions are rendered inline in the same line box (“Outside Dhaka3–5 day(s)”, “Cash on DeliveryPay in cash…”), weakening scanability. Changing District leaves City/Area values from the previous district. Empty checkout has **no `h1`**. | VIS-05, INT-04, A11Y-06 |
| `/account` | Sidebar tabs + panel | On desktop the sidebar hierarchy is clear, but the active tab is signalled only by a subtle gold text colour on `<button>` (the `.is-active` style only targets links). Addresses panel hangs on “PLEASE WAIT…” while two raw “API route not found.” toasts appear; wishlist claims it is empty although its request failed. Email field rendered blank while signed in. | INT-05, INT-08, A11Y-11 |
| `/login`, `/register`, password pages | Centered forms, quiet luxury tone | Dark theme is coherent. In light theme the “CLIENT VAULT” caption overlaps the gold ring of the lock illustration, hurting legibility. Password-mismatch and login errors are readable. | VIS-09 |
| `/blog`, `/blog/:slug` | Editorial index and article | Comfortable line length and hierarchy; article media is well sized. At 320 px the search submit button is clipped off the right edge. Heading hierarchy skips from `h1` to `h3` in cards. | RSP-04, A11Y-09 |
| `/pages/contact`, `/pages/about` | Editorial text + forms | Broken typography: the lede sets `lineHeight: 32` on a 20 px font, producing **640 px** line boxes (paragraph measured 1280 px tall). Contact/about pages become mostly blank vertical space. | RSP-03 |
| FAQ / legal / 404 | Simple content pages | Visually clean and consistent. No critical visual defects found. | — |
| Header / nav / announcement / footer | Sticky header, announcement strip, mega nav, rich footer | Header layering is coherent on desktop. The announcement auto-rotates one segment at a time on phones; all segments remain in DOM without separators. Footer prints Instagram/Facebook twice. The chat FAB sits above footer legal text and payment line. | VIS-06, VIS-08, A11Y-07, A11Y-08 |
| Overlays (search, quick view, mobile menu, zoom, chat) | Modal surfaces | Search and quick view look refined but do not contain focus. Mobile menu’s own top bar (including Close) is painted **under** the sticky header; the visible header burger remains “Open menu”, so the menu cannot be closed with the control that appears clickable. Zoom has no close control. Guest chat panel has no dialog semantics. | INT-02, INT-03, A11Y-02, A11Y-03, A11Y-04 |
| 3D hero | Centerpiece | Large, smooth, monochrome faceted mesh; edge lines are visible; no sparkle/refraction environment. It overlaps the hero’s photographed jewelry and does not read as a diamond. | VIS-01 |

---

## 3. Detailed visual findings

### VIS-01 — Hero 3D diamond reads as a flat grey faceted mesh and collides with photography
- **Routes:** `/` (home hero, all widths inspected 320–1920)
- **Severity:** High
- **Verified:** Visual comparison of `evidence/animations/diamond-0.png` … `diamond-5.png`, `diamond-after-drag.png`, `evidence/responsive/*/home-top.png`, `evidence/animations/home-motion.webm`.
- **Observation:** The centerpiece is a uniformly light-grey faceted sphere with visible triangle edge lines. It has no bright dispersion, no sharp internal reflections, no caustic sparkle, and no visual relationship to the warm-lit jewelry photograph behind/below it. On mobile it covers the photographed product and reads as an opaque UI object rather than a gem.
- **Animation state:** Idle rotation and levitation run smoothly; drag rotates it. The defect is material/lighting, not motion.
- **Why it is a problem:** The hero is the brand’s main visual claim (“real 3D diamond”); a flat grey ball undermines perceived quality and obscures the product photography.
- **Verified cause:** `src/components/three/diamondRuntime.js` uses `MeshPhysicalMaterial` with transmission but **no environment map/PMREM** — the file comment claims PMREM and bloom, but line 233 explicitly says `// Simple single overhead light (no environment)`. `LineSegments(EdgesGeometry)` at line 294 intentionally adds visible wireframe edges. The imported `EffectComposer`/bloom path is not producing a visible sparkle.
- **Recommendation:** Add a generated or HDR studio environment (PMREM), tune roughness/transmission/thickness, add a subtle bloom or custom sparkle, and remove or greatly reduce edge lines. Recompose the hero so the 3D object occupies a dedicated stage and does not sit on top of the jewelry photo. Re-verify at 320 and 1440.

### VIS-02 — Home editorial rows leave an orphan fourth card in a 3-column grid
- **Routes:** `/` (home sections “Objects of desire”, “New arrivals”)
- **Severity:** Medium
- **Verified:** `evidence/responsive/1440/home-top.png`, `evidence/scroll/home-0*.png`.
- **Observation:** Rows containing 4 CMS products render in a 3-column grid, producing three cards plus one isolated card on a new row with a large empty area beside it. The section no longer reads as a balanced editorial row.
- **Why:** Visual rhythm and perceived curation quality; large dead space.
- **Cause:** CMS row count is not matched to grid capacity (3 columns until 1600 px, then 4). The grid is generic (`src/styles/ramisa.css:384-385`).
- **Recommendation:** Either author these rows with 3 or 6 items, or make the row component adapt (e.g. 4-up only when 4 items exist, or a deliberate 2+2 editorial split). Do not simply stretch the orphan.

### VIS-03 — Product cards shrink abruptly at ≥1600 px
- **Routes:** `/`, `/collections`
- **Severity:** Low
- **Verified:** Responsive measurements: 3-up card width ≈343 px at 1440; 4-up ≈251.5 px at 1920. Screenshots `evidence/responsive/1440/collections-loaded.png`, `evidence/responsive/1920/collections-loaded.png`.
- **Observation:** At the 1600 px breakpoint the grid gains a column while the container does not grow proportionally, so imagery and type shrink instead of the composition opening up.
- **Why:** The luxury grid looks tighter and less generous on large desktops; product art loses presence.
- **Cause:** `src/styles/ramisa.css:385` switches to 4 columns at `min-width:1600px`; content container caps at 1440 px (`src/styles/global.css:32`).
- **Recommendation:** Keep 4-up but raise the container max-width at very large screens, and/or increase the gap. Validate 1600/1920.

### VIS-04 — Mobile quick-view buttons permanently cover product artwork
- **Routes:** `/`, `/collections`, related product grids
- **Severity:** Medium
- **Verified:** `evidence/responsive/320/collections-loaded.png`, `375`, `390`, `430` collections; interaction captures of card grid.
- **Observation:** On touch devices (`@media (hover:none)`) the Quick view button is always opaque and positioned at the bottom centre of the product image, covering part of the jewelry on every card.
- **Why:** Product imagery is the primary sales asset; persistent CTAs obscure it and add visual noise to the grid.
- **Cause:** `src/styles/ramisa.css:358` sets `.rm-card__quick { opacity: 1; }` for `hover:none`. Product art behind it is not padded.
- **Recommendation:** Keep quick actions in a non-overlapping caption row on touch, or reserve bottom space in the media frame. Alternatively reveal on first tap without blocking the primary product link.

### VIS-05 — Checkout option labels and descriptions run together
- **Routes:** `/checkout` (Delivery and Payment sections)
- **Severity:** Medium
- **Verified:** `evidence/interactions/checkout-chattogram.png`, `checkout-bkash.png`, `evidence/responsive/320/checkout-item.png`.
- **Observation:** Labels and hints render on the same line: “Outside Dhaka3–5 day(s)”, “Express (Dhaka same-day)D-1 day(s)”, “Cash on DeliveryPay in cash when your piece arrives…”, and mobile-wallet labels collide with their descriptions. A stray “D” appears before “-1 day(s)”.
- **Why:** Delivery cost/time and payment instructions are hard to scan at the exact moment of purchase; it looks broken.
- **Cause:** `.rm-pay-method__label` and `.rm-pay-method__hint` are `<span>`s without `display:block` (`src/styles/global.css:230-231`); the wrapping `<span>` is also inline. The “D”/“D-1” string comes from zone/method data.
- **Recommendation:** Make label and hint block-level with a small vertical gap; sanitize the ETA string at the data boundary or display it as “1 day” without the stray prefix.

### VIS-06 — Chat launcher overlaps primary controls and content
- **Routes:** `/collections` (filter drawer at 320), `/login`, `/checkout`, `/product`, footer on all routes
- **Severity:** High
- **Verified:** `evidence/responsive/320/filters-open.png` (FAB over the filter drawer / “SHOW RESULTS”), `evidence/interactions/checkout-chattogram.png` (over City field/validation), `evidence/responsive/1024/product-loaded.png` (over price/size guide), light-theme login (`Forgot password`), footer legal line.
- **Observation:** The fixed 56 px concierge button sits at the bottom-right, on top of interactive or text content. On the 320 px filter drawer it covers the primary “Show results” action.
- **Animation state:** Static overlap; z-index remains above the filter drawer (250 vs 220).
- **Why:** Blocks taps and hides content; particularly harmful on checkout and filters.
- **Cause:** `.chat-launcher` fixed at bottom/right with `z-index:250` (`src/styles/global.css:614`); filter drawer `z-index:220` (`src/styles/global.css:175`); pages do not reserve safe-area padding for the launcher.
- **Recommendation:** Reserve bottom padding on pages with a primary bottom action, lower/hide the launcher inside drawers and checkout, and avoid overlapping form fields at ≤430 px. Re-verify tap targets.

### VIS-07 — Taka symbol renders raised above the price baseline
- **Routes:** `/product`, `/cart`, `/checkout`, order summary
- **Severity:** Low
- **Verified:** `evidence/responsive/320/cart-item.png`, `evidence/interactions/checkout-chattogram.png`, PDP price screenshots.
- **Observation:** `৳` appears as a superscript-like glyph, visually detached and higher than the numerals in every price.
- **Why:** Small but repeated typographic flaw in the most commercially important element.
- **Cause (suspected):** The display/body font stack lacks a matching `৳` glyph, so the browser falls back to a system font with a high baseline. Not yet verified by font inspection.
- **Recommendation:** Use a font subset that includes Bengali currency, or wrap the symbol in a dedicated price-currency span with corrected vertical alignment/size. Verify in Chrome/Safari/Firefox.

### VIS-08 — Footer prints Instagram and Facebook twice
- **Routes:** all (footer)
- **Severity:** Low
- **Verified:** `evidence/responsive/1440/footer-full.png`, `evidence/responsive/320/footer-full.png`.
- **Observation:** Under “Follow”, Instagram and Facebook each appear twice in a row with identical labels.
- **Why:** Looks like a CMS bug and weakens trust.
- **Cause:** `src/components/layout/Footer.jsx:30-32` builds `socials` and injects them under the CMS column titled “Follow” at lines 56-57, while that CMS column already contains the same links.
- **Recommendation:** De-duplicate by href/label or choose one source of truth (CMS column **or** settings-injected socials).

### VIS-09 — Light-theme login: “CLIENT VAULT” caption overlaps the gold ring
- **Routes:** `/login` (light theme, mobile)
- **Severity:** Low
- **Verified:** `evidence/accessibility/light/mobile-login.png`; desktop equivalent `desktop-login.png` is less severe.
- **Observation:** The small uppercase caption sits on top of the circular gold ring of the lock illustration, reducing legibility and looking accidental.
- **Why:** Light surfaces reveal the collision more strongly; it is the first screen of the account funnel.
- **Cause:** Absolute positioning of the decorative ring/caption without reserved space; specific to the auth illustration layout.
- **Recommendation:** Give the illustration a fixed box and place the caption outside it; test both themes at 320/390.

---

## 4. Visual strengths worth preserving

- Strong, coherent dark palette and restrained gold accent; typography pairing (Cormorant Garamond / Inter) gives a convincing editorial-luxury voice.
- Generous section spacing and consistent card typography on desktop; product grids are calm and readable.
- Focus-visible rings are warm and clearly visible on dark surfaces; primary CTAs have confident scale.
- Light theme is a genuine tonal redesign, not an inverted dark theme; content contrast remains good (see Accessibility doc).
- Empty states (cart, blog, wishlist) are written in-voice rather than generic system copy.
- The 3D canvas itself is technically stable: no jank, no long frames, drag and idle motion work (see Animation doc).