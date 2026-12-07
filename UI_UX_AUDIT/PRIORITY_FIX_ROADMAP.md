# RAMISA — Priority Fix Roadmap

**Audit date:** 2026-12-04  
**Rule:** This is a proposed sequence only. **No source code has been changed.** Work should begin only after approval. Estimates are engineering judgement (S ≤ half day, M 1–2 days, L 3–5 days), not measured velocities.

---

## 0. Release gate

Do not expose the affected commerce flows to customers until **P0** is complete:
- mobile product CTA exists and docks to the viewport;
- mobile cart controls are reachable;
- contact/about copy is readable.

---

## P0 — Critical (before any customer traffic)

| Order | ID | Fix intent | Effort | Dependencies |
|---|---|---|---|---|
| 1 | **RSP-03** | Correct the unitless lede `lineHeight` on InfoPage so computed line-height is ~32 px, then verify contact/about at 320 and 1440. | S | none |
| 2 | **RSP-02** | Give the mobile cart line a layout that fits 320: stack price/qty/remove under the info (or truncate title and shrink controls), reserve summary space, and prove every child right edge ≤ viewport padding at 320/375. | M | none |
| 3 | **RSP-01** | Ensure `.rm-pdp-sticky` is positioned against the viewport. Preferred root-cause approach: stop the route entrance from leaving a transform on the ancestor (e.g. animate an inner content wrapper or clear the transform after the 420 ms entrance) **or** portal the bar to `document.body`. Preserve the existing route fade/rise. | M–L | Route transition component (`src/App.jsx:51-56`, `src/styles/motion.css:62`) |

**P0 acceptance**
- PDP bar `getBoundingClientRect().bottom ≈ innerHeight` at 320/375/390/430/768 while scrolling; visible over content; clears safe-area inset and chat launcher.
- Cart: no clipped controls; no child extends beyond viewport; summary fully visible at 320/375.
- Contact/about: computed line-height 26–34 px; form/CTA reachable without blank-screen scrolling.

---

## P1 — High (first week)

| Order | ID | Fix intent | Effort | Dependencies |
|---|---|---|---|---|
| 4 | **INT-05** | Correct account API paths to `/account/*`, replace spinner-forever with error/retry states, and stop converting failures to “empty” data. | S–M | API contract confirmation |
| 5 | **INT-03** | Put the mobile menu above the header (or merge its bar into the header layer), make Close functional, hide duplicate controls, and add aria-expanded/label + focus trap. | M | Shared dialog primitive (step 8) |
| 6 | **INT-01** | Remove “Add to bag” from Quick view or add a required size selector; never auto-select a physical size. | S–M | Product variant data |
| 7 | **INT-02** | Rebuild PDP zoom on the shared dialog pattern: close button, Escape, focus trap/return, body scroll lock. | S–M | Shared dialog primitive (step 8) |
| 8 | **A11Y-02 + A11Y-03 + INT-07 + A11Y-04** | Build **one** accessible dialog primitive (trap, Escape, return focus, labelled by heading) and adopt it for Search, Quick view, mobile menu, zoom and both chat panels. This is the architectural fix behind four findings. | M | Design alignment on visuals |
| 9 | **INT-04** | District change clears/validates dependent city/area and explicitly selects the matching zone; show the chosen zone in the summary. Re-verify charges against a real origin. | M | Delivery-zone data/API |
| 10 | **VIS-06** | Reserve space for / relocate the chat launcher on checkout, filters, PDP and auth; do not let it overlay primary actions at ≤430 px. | S–M | Design decision on launcher placement |
| 11 | **VIS-01** | Give the diamond a real studio environment and remove/soften edge lines; recompose so it does not cover photography. Check GPU cost on mobile. | L | Art direction approval; 3D asset/env |

**P1 acceptance**
- Account tabs load real data; no raw error strings; addresses/orders/wishlist show explicit failures.
- Menu opens/closes with both pointer and keyboard; no duplicate controls.
- Quick view cannot add a size that was not chosen.
- Search/quick view/menu/zoom/chat contain Tab and return focus to their opener.
- District/city/area are internally consistent; summary zone matches.
- Chat launcher does not cover “Show results”, checkout fields, footer legal text or auth links.
- Diamond reads as a bright gem with sparkle/refraction; hero composition protects the photographed jewelry.

---

## P2 — Medium (weeks 2–3)

| Order | ID | Fix intent | Effort |
|---|---|---|---|
| 12 | **A11Y-01** | Make `main` focusable/move focus on skip; ensure every route state renders one `main#main`. | S |
| 13 | **A11Y-05** | Add a theme control to the mobile menu/header; verify persistence and labels. Re-verify the simulated mobile light states. | S–M |
| 14 | **A11Y-06** | Add an `h1` and `#main` to empty checkout; align empty-state heading levels. | S |
| 15 | **INT-06** | Distinct error styling for all invalid fields, `aria-describedby`/live errors, focus first error, correct toast copy. | M |
| 16 | **VIS-05** | Make delivery/payment label and hint block-level; clean stray ETA prefix. | S |
| 17 | **ANM-02** | Skeleton mirrors the full card (media + text + price) and reserves final height; re-measure CLS. | S–M |
| 18 | **ANM-03** | Remove duplicate Google Fonts import; self-host/preload; use metric-matched fallback and reserve CTA height; re-measure CLS. | M |
| 19 | **ANM-01** | Coordinate splash exit with hero entrance (start hero after splash fade or shorten splash); re-record 0–2 s. | S–M |
| 20 | **RSP-04** | Let the blog toolbar wrap or flex the search field at 320; verify right edge. | S |
| 21 | **A11Y-07** | Announcement: single active message in the a11y tree, separators, polite live region, pause control. | M |
| 22 | **A11Y-08** | Marquee: visible pause/play button with state; expose statement text. | S–M |
| 23 | **A11Y-10** | Require CMS alt text; default card alt to product name; distinguish decorative art; re-run counts. | M |

---

## P3 — Low / polish (after the above)

| ID | Fix intent | Effort |
|---|---|---|
| **VIS-02** | Author home rows to grid capacity or make the row component adapt; remove orphan card. | S |
| **VIS-03** | Widen layout/gap at ≥1600 so 4-up cards don’t shrink below 1440 size. | S |
| **VIS-04** | Move touch quick actions into a caption row/reserved area so they don’t cover art. | S–M |
| **RSP-05** | Cap tablet PDP media height so price/size/CTA stay within the first viewport. | S |
| **RSP-06** | Resolve tag/heart collision at 320. | S |
| **VIS-07** | Fix `৳` glyph fallback/alignment. | S |
| **VIS-08** | De-duplicate footer social links. | S |
| **VIS-09** | Give auth illustration a fixed box; separate caption from ring in light theme. | S |
| **A11Y-09** | Normalize heading levels (h2 sections, h3 cards). | S |
| **A11Y-11** | Add `aria-current` and button active styling to account tabs. | S |
| **INT-08** | Verify email hydration with a normal account; add placeholder/error if missing. | S |

---

## 2. Root-cause batches (recommended work units)

1. **Route-shell layout batch** — RSP-01, RSP-02, RSP-03 (and later RSP-04/05, VIS-02/03). One owner, one visual regression pass across nine widths.
2. **Commerce integrity batch** — INT-05, INT-01, INT-04, INT-06, INT-08. Requires API contract review and real-origin testing; do not rely on the dev-proxy bypass for server behavior.
3. **Dialog architecture batch** — A11Y-02, A11Y-03, INT-02, INT-03, INT-07, A11Y-04. Build once, adopt everywhere. This is the highest-leverage accessibility work.
4. **Brand surface batch** — VIS-01, VIS-05, VIS-06, VIS-07, VIS-08, VIS-09, A11Y-10. Needs art-direction sign-off, especially the 3D environment.
5. **Loading/perception batch** — ANM-01, ANM-02, ANM-03. Measure CLS before/after with the same device/network profile.
6. **Accessibility polish batch** — A11Y-01, A11Y-05, A11Y-06, A11Y-07, A11Y-08, A11Y-09, A11Y-11.

---

## 3. Verification protocol for every batch

- **Widths:** 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920. Measure child right edges, not only `scrollWidth`.
- **Keyboard:** Tab through header → page; open/close every overlay with Enter, Escape, Shift+Tab; confirm focus returns to the opener and never reaches obscured content.
- **States:** default, hover, focus-visible, active/selected, disabled, loading, empty, error, long content, one item vs many.
- **Themes:** dark and light, including mobile once A11Y-05 is fixed.
- **Motion:** normal and `prefers-reduced-motion: reduce`; verify the 3D is static and no RAF runs.
- **Data:** re-run account, cart and checkout against a real origin. The audit bypass is not a substitute for server verification.
- **Evidence:** update `UI_UX_AUDIT/evidence/` with before/after captures and a short diff note per issue.
- **Performance:** CLS/LCP for home and collections on a throttled profile; no new long frames in the 3D scene.

---

## 4. Deliberate non-actions

- No CSS band-aids that merely hide overflow (e.g. `overflow-x:hidden`) for RSP-02; that would preserve lost controls.
- No removing the route entrance animation; only its **containing-block side effect** needs to be solved.
- No silencing account errors with empty states; failures must be visible and retryable.
- No auto-selecting sizes in Quick view under any label.
- No source modifications until this roadmap is approved.

**Awaiting approval to begin with P0.**