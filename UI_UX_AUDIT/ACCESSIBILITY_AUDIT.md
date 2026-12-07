# RAMISA — Accessibility Audit

**Audit date:** 2026-12-04  
**Method:** Manual keyboard walk (Tab/Shift+Tab/Escape), DOM and computed accessibility properties, focus-visible checks, heading and image audits, contrast calculations from rendered tokens, reduced-motion emulation, light/dark theme, and real overlays. Automated scans were used only as a supplement; every finding below was reproduced in the live UI.
**Themes:** dark (default) and light. **Viewports:** 1440 and 390 (plus 320 where layout changes).
**Limitation:** No native screen-reader session (VoiceOver/NVDA/TalkBack) was run; findings are DOM/keyboard verified. Authenticated states required the test-only Origin/CSRF bypass described in `VISUAL_AUDIT.md` §1. Mobile light theme was simulated via persisted `localStorage` because the toggle is hidden on phones (A11Y-05).

---

## 1. Baseline checks that passed

| Check | Result |
|---|---|
| Contrast, body text on dark obsidian | **6.66:1** — pass |
| Contrast, muted captions | **5.14:1** dark / **4.74:1** light — pass |
| Contrast, eyebrows/labels | **5.03:1** — pass |
| Contrast, footer legal | **5.14:1** — pass |
| Focus-visible ring | 2 px warm outline, clearly visible on dark and light surfaces |
| Touch targets | Header icons 44×44, search close 44×44, PDP size chips 64×48, cart qty 44×44, desktop theme toggle 44×44 |
| Reduced motion | Complete pass: hero image/title/marquee/reveal/route disabled; 3D static; no RAF loop |
| Light theme tokens | Genuine light palette; no verified token-level contrast failures (disabled CTA at 0.5 opacity is exempt) |
| Disabled states | PDP disabled ring size correctly `disabled`; contrast exemption applies |
| Keyboard reachability | All primary navigation, search, size chips, quantity, payment methods reachable by Tab |
| Escape | Closes search, quick view, mobile menu; **does not** close PDP zoom (INT-02) |

No automated report was treated as sufficient on its own.

---

## 2. Findings

### A11Y-01 — Skip link moves the hash but not focus; some route states lack a target
- **Routes:** all; observed on `/`
- **Severity:** Medium
- **Evidence:** `evidence/accessibility/skip-link.png`.
- **Observation:** The skip link is present and becomes visible on focus at `top:12px`. Activating it changes the URL hash to `#main`, but `document.activeElement` remains `BODY`; focus is not moved onto a focusable main landmark. Also, loading/empty states on some routes render `<main>` without `id="main"` (e.g. Checkout empty/loading, Product loading, Account loading, DesignLibrary, InfoPage fallback), so the skip link has no target there.
- **Why it matters:** Programmatic focus is not moved, so the skip link’s outcome depends on browser-specific sequential focus behaviour and is not reliably announced/reached; missing targets make it a no-op on those states.
- **Verified cause:** `.rm-skip-link` exists (`src/styles/global.css:29-30`; `src/App.jsx:106`), but `<main>` has no `tabindex="-1"` and no script moves focus. Heading target exists on most pages but not on the listed states.
- **Recommendation:** Add `tabindex="-1"` to the main landmark, move focus on skip activation (or rely on the browser after making it focusable), and ensure every route/state renders exactly one `main#main`. Verify `activeElement` after Enter.

### A11Y-02 — Search dialog does not trap focus or return it to the trigger
- **Route:** all (header search), 1440/390
- **Severity:** Medium
- **Evidence:** `evidence/interactions/search-open.png`, `search-results-ring.png`; keyboard walk log.
- **Observation:** Focus correctly starts in the search input. Tabbing past the suggestion chips moves into the page CTA (“View the collection”) behind the modal. Escape closes the dialog, but focus lands on that underlying CTA rather than the Search button that opened it. `role="dialog" aria-modal="true"` is declared without a focus trap.
- **Why it matters:** Keyboard/screen-reader users can interact with obscured content and lose their place after closing.
- **Verified cause:** `src/components/layout/Header.jsx:19-27` locks scroll, handles Escape and focuses the input, but has no Tab containment or trigger restoration; overlay markup at line 43.
- **Recommendation:** Extract a shared dialog utility (trap Tab/Shift+Tab, Escape, restore focus to the opener, `aria-modal`). Apply to Search, Quick view, mobile menu and zoom.

### A11Y-03 — Quick view modal does not contain focus
- **Routes:** product grids, 1440/390
- **Severity:** Medium
- **Evidence:** `evidence/interactions/quickview-modal.png`; Tab-walk log.
- **Observation:** Focus starts on the modal container (not the first control). After the three in-modal controls, Tab escapes to the product cards behind the modal. Escape closes and focus returns to the Quick view button (partial success), but background controls were reachable while open.
- **Why it matters:** Same class of failure as Search; users can activate hidden page elements.
- **Verified cause:** `src/components/ui/Ui.jsx:51-74` implements body lock, Escape and initial focus only; no trap and no explicit opener restoration.
- **Recommendation:** Use the same shared dialog utility described in A11Y-02; start focus on the heading or first action, cycle within the modal, return to the card’s Quick view button.

### A11Y-04 — Guest chat panel is not exposed as a dialog; signed-in controls are below target size
- **Routes:** all (chat), guest and signed-in
- **Severity:** Medium
- **Evidence:** `evidence/accessibility/chat-guest-semantics.png`, `evidence/interactions/chat-guest.png`, `chat-signed-in.png`.
- **Observation:** The guest panel is a plain div with no role, accessible name or focus management; the launcher opens content that a screen reader will not announce as a dialog. The signed-in panel declares `role="dialog" aria-label="Customer support chat"` but still lacks a focus trap/return. Its minimize/close buttons are **38×38 px** (`src/styles/global.css:643`), below the 44 px target used in the rest of the site, and its header structure differs from the guest panel.
- **Why it matters:** Inconsistent announcement and small hit areas make support harder for assistive-tech and motor-impaired users.
- **Cause:** `src/components/chat/ChatWidget.jsx:101-113` (guest markup), `125-133` (signed-in), control size CSS at `global.css:643`.
- **Recommendation:** One dialog shell for both states, labelled by “Client concierge”, focus on open, trap/restore, Escape to close, ≥44 px controls.

### A11Y-05 — Theme toggle is unavailable on phones and has no menu alternative
- **Routes:** all at ≤599 px
- **Severity:** Medium
- **Evidence:** `evidence/accessibility/light/mobile-login.png`, `mobile-home.png`; mobile menu at 390 shows **0** theme controls.
- **Observation:** The header’s theme button is `display:none` below 600 px, and the mobile menu exposes no theme option. A phone user cannot switch theme through the UI. A persisted `rm-theme=light` preference does render correctly (the screenshots were produced this way), and the desktop 44×44 toggle works and persists.
- **Why it matters:** Users who need a bright surface (outdoor use, low vision, migraine sensitivity) cannot reach it on the device where glare is most likely.
- **Verified cause:** `src/styles/cinematic.css:189` hides `[aria-label^="Switch to "]` at ≤599 px; `src/components/layout/Header.jsx:203-207` defines the control only in the header; mobile menu (Header.jsx:106-131) has no theme entry.
- **Recommendation:** Add a labelled theme control to the mobile menu or header actions; verify label changes and `localStorage` persistence at 320/390.

### A11Y-06 — Empty checkout has no `h1`; page hierarchy is inconsistent across states
- **Routes:** `/checkout` empty state
- **Severity:** Medium
- **Evidence:** Empty-checkout capture; headings audit (`h1: []`).
- **Observation:** With an empty bag, checkout renders a feedback block with `<h3>Your bag is empty.</h3>` and no `h1`; the URL remains checkout. The loaded checkout has `h1` “Almost yours.” and the empty cart has `h1` “Your bag”. Empty checkout also lacks `id="main"` (see A11Y-01).
- **Why it matters:** Screen-reader users lose the page title/landmark anchor; heading navigation starts at level 3.
- **Cause:** `src/pages/Checkout.jsx:79-84` renders `main` without `id` and only an `h3`.
- **Recommendation:** Give the empty checkout an `h1` (“Your bag is empty” / “Checkout”) and `id="main"`; keep feedback headings one level below.

### A11Y-07 — Auto-rotating announcement is not announced and cannot be paused
- **Routes:** all (announcement strip), phones rotate every 4.2 s
- **Severity:** Medium
- **Evidence:** Announcement samples in `probe-final.json`; mobile screenshots at 320/390; DOM audit.
- **Observation:** The strip exposes **all** segments in one `role="note"` with no separators in text content (sampled text: “Complimentary insured delivery inside BangladeshCash on Delivery availablebKash, Nagad & Rocket accepted”). On phones, one segment is cross-faded every 4200 ms. There is no `aria-live`, no pause/stop control, and no indication that content changes. Screen readers may read a concatenated run-on; sighted users cannot pause the rotation.
- **Why it matters:** WCAG 2.2.2 (moving/auto-updating content) and 1.3.1 (meaningful sequence); the concatenated text destroys meaning.
- **Cause:** `src/components/layout/Header.jsx:167-183` renders spans without separator text or live region; rotation interval at 170; cross-fade CSS at `src/styles/cinematic.css:213-217`.
- **Recommendation:** Render a single active message in the accessibility tree, include separators/punctuation, announce politely on change, and provide a pause control (or only rotate on hover/focus-capable devices). Verify with a screen reader.

### A11Y-08 — Marquee has no discoverable pause control
- **Routes:** `/` (brand statement marquee)
- **Severity:** Medium
- **Evidence:** `evidence/animations/marquee-0.png`, `marquee-1s.png`, `marquee-hover.png`.
- **Observation:** The 40 s infinite marquee pauses on hover and on `focus-within`; the wrapper is focusable (`tabIndex=0`, `role="group"`, label “Brand statement”), so keyboard focus happens to pause it. But there is no visible pause button, no state announcement, and no instruction; a user who does not know to focus it cannot stop the motion. The moving track is `aria-hidden`, so the text is not readable by screen readers at all.
- **Why it matters:** Moving content lasting >5 s requires a mechanism to pause; an undiscoverable side effect of focus is weak compliance, and the brand statement is unavailable to non-visual users.
- **Cause:** `src/components/ramisa/Story.jsx:89-93`; CSS animation and hover/focus pause at `src/styles/ramisa.css:471-475`.
- **Recommendation:** Add a visible pause/play button with `aria-pressed`, expose the statement text to assistive tech, and honor reduced motion (already disabled). Verify keyboard operation.

### A11Y-09 — Heading hierarchy skips levels
- **Routes:** `/collections`, `/blog`, product grids
- **Severity:** Low
- **Evidence:** Headings audit; `evidence/responsive/1440/collections-loaded.png`, `1440/blog-loaded.png`.
- **Observation:** Collections jumps `h1` → `h3` for filter group titles and card names; blog jumps `h1` → `h3` for post cards; empty states add `h3` feedback under an `h1`. Levels are skipped rather than nested.
- **Why it matters:** Screen-reader heading navigation misrepresents structure.
- **Cause:** `src/pages/Collections.jsx:95,107,118,128` use `h3`; `src/pages/Blog.jsx:81` uses `h3` for cards.
- **Recommendation:** Use `h2` for filter groups/section titles and `h3` for card titles beneath them, or keep cards as non-heading text if the grid has no section heading. Re-run a heading outline.

### A11Y-10 — Meaningful product imagery has empty alt text
- **Routes:** `/` (home), `/collections`, `/product`
- **Severity:** Medium
- **Evidence:** DOM image audit counts: **16/35** home images, **12/24** collections images, **10/17** product images have empty/missing `alt`. Screenshots `evidence/responsive/1440/home-top.png`, `collections-loaded.png`, `product-loaded.png`.
- **Observation:** Several product-card/gallery images render with `alt=""` even though they carry product identity; decorative editorial art is also empty (which is acceptable). The audit cannot distinguish intent, but sampled product cards with a visible product name had empty alt.
- **Why it matters:** Screen-reader users lose product identity and cannot distinguish cards in a grid; image search/SEO also suffers.
- **Cause:** `ProductCard`/`Commerce` media components do not consistently pass `product.name` to `alt`; some CMS image records lack alt. Example: the ramisa card component at `src/components/ramisa/Commerce.jsx:7-26` renders media without an explicit product-alt prop.
- **Recommendation:** Require alt text in the CMS for product imagery; default card alt to the product name; keep `alt=""` only for explicitly decorative art. Re-run the count with roles (product vs decorative).

### A11Y-11 — Account tabs expose no current state to assistive technology
- **Routes:** `/account`
- **Severity:** Low
- **Evidence:** `evidence/interactions/account-default.png`; DOM audit.
- **Observation:** Sidebar tabs are `<button>`s; the active one is styled only by an inline gold colour. There is no `aria-current`, `aria-selected`, tablist/tab roles or live announcement when the panel changes. CSS `.is-active` only targets links, not buttons.
- **Why it matters:** Screen-reader users cannot tell which account section is open; the colour-only cue is also a 1.4.1 concern.
- **Cause:** `src/pages/Account.jsx:338-343` (button + inline colour); `src/styles/global.css:249` (`.rm-account__nav a.is-active` only).
- **Recommendation:** Use `aria-current="page"` on the active button (or a proper tab pattern), move active styling to a class that applies to buttons, and announce panel changes if using tabs.

---

## 3. Cross-domain accessibility issues (canonical IDs elsewhere)

| Issue | Canonical ID | Accessibility impact |
|---|---|---|
| PDP zoom overlay has no close/Escape/scroll lock/focus trap | **INT-02** | Keyboard trap; background scroll; focus stays on trigger |
| Mobile menu Close is behind header and doesn’t close; no trap | **INT-03** | Touch/keyboard users cannot dismiss; focus escapes |
| Checkout errors not consistently marked/associated | **INT-06** | Errors not announced; “highlighted” fields not identifiable |
| Chat FAB covers controls | **VIS-06** | Obscures filter/checkout actions for all users |
| PDP sticky CTA never fixed | **RSP-01** | Primary action unreachable at thumb zone |
| Cart controls clipped at 320/375 | **RSP-02** | Remove/quantity unavailable |
| Info lede 640 px line-height | **RSP-03** | Content unreadable/displaced |

---

## 4. Light-theme visual note

Contrast passes, but the mobile login caption “CLIENT VAULT” overlaps the decorative gold ring in light theme (`evidence/accessibility/light/mobile-login.png`). This is a legibility/layout defect rather than a contrast failure; recorded as `VIS-09`. The light-theme mobile state is **not reachable via UI** because of A11Y-05; it was simulated via persisted preference and should be re-verified after the toggle is exposed.