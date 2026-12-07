# RAMISA — Responsive Visual Audit

**Audit date:** 2026-12-04  
**Widths inspected:** 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px, each with loaded home, collections, product, cart (1 item), checkout (1 item), contact, blog, login, footer and (where applicable) mobile menu/filters. Reduced motion at 390/1440. Light theme at 390/1440.
**Method:** Playwright system Chrome, real navigation, real add-to-bag, screenshots at each width, DOM rect measurements. For every "clipped" claim the child rectangle was measured because `html { overflow-x: … }` masks document overflow.
**Reports:** `responsive-states-report.json`, `probe-final.json`. **Evidence:** `evidence/responsive/<width>/*.png`.

---

## 1. Width matrix (loaded-state measurements)

| Width | Cart line | PDP gallery | Contact lede | PDP sticky bar | Collections |
|---|---|---|---|---|---|
| 320 | row **358 px**, starts x20, right edge **378** (58 px past viewport); qty/price/remove clipped | 278×451 | line-height **640 px**, block height **1280 px** | `position:fixed`, display flex, y **2953** (vh 800) | 12 cards, 2 cols, 16 objects |
| 375 | row **358 px**, right edge **378** (3 px past); remove edge clipped | 333×512 | 640 px line, 1280 px tall | y **2775** (vh 812) | 2 cols 159.5 px |
| 390 | row width 358, right edge 378 — fits inside 390 | 348×529 | 640 px line, 1280 px tall | y **2757** (vh 844) | 2 cols 167 px |
| 430 | fits | 388×513 | 640 px line, 1280 px tall | y **2787** (vh 932) | 2 cols 187 px |
| 768 | fits | **710×1213** (single column) | 640 px line, **640 px** tall | y **3182** (vh 1024) | 2 cols 348 px |
| 1024 | fits | desktop 2-col PDP | 640 px line, 640 px tall | `display:none` | 3 cols |
| 1280 | fits | desktop 2-col PDP | 640 px line, 640 px tall | `display:none` | 3 cols |
| 1440 | fits | desktop 2-col PDP | 640 px line, 640 px tall | `display:none` | 3 cols, ~343 px cards |
| 1920 | fits | desktop 2-col PDP | 640 px line, 640 px tall | `display:none` | 4 cols, ~251.5 px cards |

Every width recorded `.rm-route-anim` computed transform `matrix(1, 0, 0, 1, 0, 0)` — the animation’s final identity transform (see RSP-01).

---

## 2. Findings

### RSP-01 — PDP mobile purchase bar is never actually fixed (Critical)
- **Routes:** `/product/:slug` at **≤899 px** (320, 375, 390, 430, 768)
- **Severity:** Critical
- **Evidence:** `evidence/responsive/320/product-sticky-bottom.png`, `375`, `390`, `430`, `768`; `evidence/responsive/768/product-loaded.png`; `probe-sticky.mjs`, `probe-sticky2.mjs`, `responsive-states-report.json`.
- **Observation:** The intended bottom “Add to bag” bar computes `position: fixed` and `display: flex`, but its viewport-relative y is **2953 px at 320 (viewport 800)**, **2775 at 375 (812)**, **2757 at 390 (844)**, **2787 at 430 (932)** and **3182 at 768 (1024)**. It is therefore far below the viewport at page load and scrolls with the document; at page bottom it still does not dock to the bottom edges. Screenshots at the bottom of the PDP show no bar. The 768 px case is worst: the gallery is 710×1213 and the CTA is far below the fold, so the promised thumb-reachable action is not actually delivered.
- **Animation state:** After the 420 ms route entrance, the computed transform is an identity matrix, not `none`.
- **Why it matters:** The primary purchase action for phones/tablets is not reliably available as a fixed control; users must find Add to bag in the flow. This defeats the stated “thumb-reachable” design.
- **Verified cause:** `.rm-pdp-sticky` is `position:fixed` (`src/styles/global.css:73`) and enabled under 899 px (`:78`), but it is rendered inside `.rm-route-anim` (`src/App.jsx:53`), which runs `rm-page-in` with `animation-fill-mode: both` (`src/styles/motion.css:62`). A transformed (even identity) ancestor becomes the containing block for fixed descendants, so the bar is positioned relative to the full route wrapper. This was reproduced with computed styles at every width; it is not a screenshot artifact.
- **Recommendation:** Remove the persistent transform from the route wrapper after the entrance (e.g. animate opacity only, or clear `transform`/`animation` with `fill-mode` handling once complete), or portal the sticky bar to `document.body`. Then verify with `getBoundingClientRect().bottom ≈ innerHeight` while scrolling at 320/375/768. Ensure it clears the chat FAB and safe-area inset.

### RSP-02 — Cart line overflows the viewport at 320/375; controls are clipped (Critical)
- **Route:** `/cart` with one item, 320/375 (390 fits with 12 px to spare)
- **Severity:** Critical
- **Evidence:** `evidence/responsive/320/cart-item.png`, `375/cart-item.png`; measurements in `probe-final.json`.
- **Observation:** The cart line is **358 px wide starting at x20**, so its right edge is **378 px** — 58 px beyond a 320 viewport and 3 px beyond 375. The quantity stepper, price and Remove control extend past the clip; the summary below shares the same overflow. On the 320 screenshot “Price”, the stepper and the remove action are visibly cut off. `document.scrollWidth` stays 320/375 because overflow is clipped, but `body.scrollWidth` measures **378**, confirming real overflow.
- **Why it matters:** Customers cannot see or press quantity/remove controls at the small widths that matter most for phones; horizontal scroll is unavailable, so the content is simply lost.
- **Verified cause:** At ≤599 px the grid is `88px minmax(0,1fr) auto` with 16 px gaps (`src/styles/global.css:218`). The end column is 130 px (qty buttons 44+40+44 plus remove), media 88, gaps 32 → 250 px before the title column, and the title column’s content forces the row to 358 px. `.rm-cart__lines` is a flex column and the grid item lacks `min-width: 0` constraints for the row’s content (`global.css:195, 199-203`).
- **Recommendation:** On ≤430 px, stack the price/stepper/remove under the info (two-row card), or allow the title to truncate/wrap with an explicit min-width and make the stepper 36–40 px. Verify no child’s right edge exceeds `innerWidth - padding` at 320/375 and that the summary is fully visible.

### RSP-03 — Info pages use a 640 px line-height (Critical)
- **Routes:** `/pages/contact`, `/pages/about` (any `InfoPage` with a lede)
- **Severity:** Critical
- **Evidence:** `evidence/responsive/320/contact-lede.png`, `375/contact-lede.png`, `contact-loaded.png`; `responsive-states-report.json` `contactLede`.
- **Observation:** The lede is rendered at `font-size: 20px` with computed `line-height: 640px`. The paragraph block measures **1280 px tall on mobile** (two lines) and **640 px tall on desktop** (one line). Contact/about pages are dominated by blank vertical space; the copy is stranded far from its heading and the form.
- **Why it matters:** The pages look broken at every width; usable content is pushed off-screen and the luxury layout collapses.
- **Verified cause:** `src/pages/InfoPage.jsx:48` passes `style={{ fontSize: 20, lineHeight: 32, … }}`. A unitless `lineHeight` in React is a multiplier, so `32 × 20px = 640px`.
- **Recommendation:** Use `lineHeight: "32px"` or a unitless `1.6`, and add a regression check that computed line-height stays in the 26–34 px range. Re-capture contact/about at 320 and 1440.

### RSP-04 — Blog search control is clipped at 320
- **Route:** `/blog` at 320
- **Severity:** Medium
- **Evidence:** `evidence/responsive/320/blog-loaded.png`, `blog.png`.
- **Observation:** The search button extends to x=349 (right edge 349) in a 320 viewport, so its right portion is cut off. At 375 it fits. The surrounding toolbar does not wrap the control below the input.
- **Why it matters:** The primary blog discovery control is partially unreachable at the narrowest supported width.
- **Cause:** Toolbar grid/flex does not wrap or shrink at the smallest breakpoint; the button keeps its intrinsic width. (CSS rule identified visually; the exact component is the Blog toolbar.)
- **Recommendation:** Allow the toolbar to wrap to a full-width search field at ≤359/430 px, or reduce padding and let the input flex. Verify the button’s right edge ≤ viewport − 20.

### RSP-05 — PDP gallery is disproportionately tall on tablet (768)
- **Route:** `/product/:slug` at 768
- **Severity:** Low
- **Evidence:** `evidence/responsive/768/product-loaded.png`, `product-top.png`.
- **Observation:** The single-column gallery measures **710×1213 px** (portrait), so the product name, price, size selector and Add to bag are more than a viewport below the image. At 320–430 the image is roughly 278×451 to 388×513, which is proportionate.
- **Why it matters:** Tablet users must scroll a full screen before they can evaluate price/size; combined with RSP-01 there is no visible purchase action.
- **Cause:** PDP switches to one column at ≤? (`src/styles/ramisa.css:424`) and the media keeps an aspect ratio driven by the source image; the 710 px width produces 1213 px height.
- **Recommendation:** Cap the mobile/tablet media height (e.g. `max-height: 60vh`, object-fit contain, or a 4:5 crop) and keep the CTA within the first viewport. Re-test at 768 and 1024.

### RSP-06 — “Popular” tag collides with the wishlist heart at 320
- **Route:** `/collections` at 320
- **Severity:** Low
- **Evidence:** `evidence/responsive/320/collections-loaded.png`.
- **Observation:** On the narrow two-column cards, the POPULAR tag (top-left) and heart button (top-right) overlap, partially covering each other on warm product art.
- **Why it matters:** Both controls/labels lose legibility; the card looks broken at the smallest width.
- **Cause:** Absolute tag and wish button with fixed 12/16 px offsets and no reserved header area on very narrow cards.
- **Recommendation:** Hide one affordance at ≤359 px (e.g. tag becomes a dot/inline caption) or move the wishlist heart to the caption row. Verify at 320.

---

## 3. Responsive strengths

- No unintended horizontal scrolling on home, collections, product, checkout or blog at 430–1920; the masked cart/blog overflow is the exception and is documented above.
- Header collapses correctly: primary nav hidden, burger and icon actions remain 44 px; 359 px breakpoint further protects icon sizing.
- Collection grid adapts 2 → 3 → 4 columns with consistent gutters; card typography tracks width.
- Checkout address fields collapse from 3 to 1 column at ≤599 px and remain usable.
- Footer reorganises to 2 columns at 1024 and 1 column at 599 without overflow.
- Modals (quick view, search, mobile menu) cover the viewport without horizontal overflow; their defects are focus/layering, not width.
- Touch targets measured: filter/sort, size chips 64×48, qty 44×44, header icons 44×44, theme toggle 44×44 on desktop.