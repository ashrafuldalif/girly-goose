# RAMISA — Animation Audit

**Audit date:** 2026-12-04  
**Method:** Real Chromium frame capture at 100 ms (splash) and 60 fps sampling; 15 splash frames, 6 idle 3D frames, drag frames, scroll-linked parallax frames, reveal frames, marquee position sampling, hover states, route transitions, reduced-motion emulation. Videos: `evidence/animations/home-motion.webm`. Measured with `requestAnimationFrame` deltas and computed styles.
**Rule applied:** No animation was judged from CSS alone; every claim below corresponds to captured frames or computed state.

---

## 1. Measured animation inventory (all verified)

| Animation / transition | Trigger | Observed behaviour | Measured values | Status |
|---|---|---|---|---|
| Boot splash fade | load | Logo/line/tag draw, then 520 ms opacity fade; body locked until removed | Title appears ~419 ms; splash fade begins ~973 ms; still ~0.85 opacity at 1272 ms; gone ~1.5 s | Works, but masks hero entrance — see ANM-01 |
| Hero title rise | mount | Staged rises with delays | 1 s duration, delays 0.08–0.44 s; title opacity 0.60 at 823 ms, 0.77 at 973 ms | Runs while hidden by splash |
| Hero image Ken Burns | mount | Slow scale/pan | 28 s, linear, no end hitch | Pass |
| Parallax background | scroll | Background translates relative to scroll | Background transform 48 / 96 / 144 px at scroll 300 / 600 / 900; header switches to solid | Pass |
| 3D diamond idle | mount | Slow rotation + levitation, drag to orbit | Frame avg **16.6 ms**, p95 **17.1 ms**, max **18.3 ms**; no long frames; drag mid-state and after-drag stable | Smooth; visual quality issue is material, not motion (VIS-01) |
| 3D reduced motion | preference | RAF disabled; two captures identical | `diamond-static-0.png` ≡ `diamond-static-1.png` | Pass |
| Scroll reveal | in-view | Fade + 24 px rise | 900 ms; frames at 0/120/380/900 ms; reduced-motion version is opacity 1/transform none | Pass |
| Reveal re-entry test | scroll | Re-triggering verified with real 0/100/260/560/1000 ms frames | Completes; no flicker | Pass |
| Route transition | navigation | Page wrapper fade/14 px rise | 420 ms; class `.rm-route-anim`, animation `rm-page-in` | Runs, but see RSP-01 for a serious side effect |
| Product card stagger | grid load/hover | Cards reveal with 45 ms stagger | 480 ms base + 45 ms/index | Pass |
| Marquee | continuous | Track scrolls left, duplicates content | **131.77 px/s**, 40 s linear infinite; pauses on hover and focus-within | Pass visually; no discoverable pause control (A11Y-08) |
| Nav underline | hover/focus | Warm underline grows | 260 ms | Pass |
| Icon draw | hover | SVG path draw | 400–560 ms | Pass |
| Toast | action | Rise/fade in | 340 ms | Pass |
| Announcement rotation (phones) | timer | One segment cross-fades in a single grid cell | Every 4200 ms; 500 ms opacity cross-fade; no height jump observed | Visual pass; semantics fail (A11Y-07) |
| Card media hover | pointer | Alternate image cross-fade | 480 ms desktop; disabled/always-on under `hover:none` | Pass on desktop, overlay issue on touch (VIS-04) |
| Mega-menu / mobile menu | open | Fade + slide-up | Fade 260 ms, panel 380 ms | Runs, but Close is painted under header (INT-03) |
| Reduced motion (global) | preference | Animations/transitions disabled | Hero/img/title/marquee `animation:none`; reveal visible; route animation empty; skeleton shimmer off | Comprehensive pass |

**Frame health:** no dropped frames or stutter observed in the 3D scene or scroll-linked parallax; max frame 18.3 ms is within one 60 Hz refresh interval. The problems below are sequencing, layout-shift and layering, not performance jank.

---

## 2. Findings

### ANM-01 — Splash hides the staged hero entrance
- **Route:** `/` first load
- **Severity:** Medium
- **Evidence:** `evidence/animations/splash-00.png` … `splash-15.png`; `evidence/animations/home-motion.webm`.
- **Verified sequence:** Hero title is at opacity 0 at 419 ms, 0.60 at 823 ms and 0.77 at 973 ms, while the splash only begins its 520 ms fade at ~973 ms and remains ~0.85 opaque at 1272 ms. The hero’s 1 s staged text rise finishes **under** the splash. The user therefore sees a settled hero when the splash clears, not the choreographed entrance.
- **Animation state:** Both animations complete correctly in isolation; the defect is their overlap/order.
- **Why it matters:** The splash and hero entrance are the two most cinematic moments; running them simultaneously wastes the hero choreography and makes the transition feel like a cut rather than a reveal.
- **Verified cause:** Splash removal is gated by media readiness (`src/App.jsx:67-86, 93, 105`) while hero text animations start on mount, before the splash unmounts. The splash fade itself is 520 ms (`src/styles/motion.css:75`).
- **Recommendation:** Start hero entrance only after the splash fade completes (or delay hero animations by the splash duration), or shorten/hold the splash until media is ready and then trigger a single coordinated reveal. Re-record 0–2 s at 1440 and 390.

### ANM-02 — Loading skeleton to final grid causes measurable CLS
- **Routes:** `/collections` (and any grid using the shared skeleton), first load/hard refresh
- **Severity:** Medium
- **Evidence:** `evidence/animations/collections-skeleton.png`, `collections-final.png`; measured **CLS 0.0489**; skeleton card media 360 px vs final card ~540 px.
- **Verified sequence:** Six skeleton media blocks render (aspect ratio 410/430), then are replaced by cards that also contain text and a different total height. Content below the grid shifts down as the final cards expand.
- **Why it matters:** Layout shift during browsing reads as instability and hurts Core Web Vitals; the skeleton does not actually reserve the space it promises.
- **Verified cause:** Skeleton renders only `.rm-skeleton--media` blocks (`src/pages/Collections.jsx:172`) with `aspect-ratio:410/430` (`src/styles/global.css:148`); no text-line skeletons or card-height reservation, so final card height (image + caption + price) is taller.
- **Recommendation:** Render skeletons that mirror the full card (media + 2–3 text lines + price row) and/or reserve min-height per card using the same aspect ratio and typography metrics. Re-measure CLS in Chrome Performance panel.

### ANM-03 — Font swap causes a second layout shift and late CTA resize
- **Routes:** all first loads
- **Severity:** Medium
- **Evidence:** FOUT capture; measured **CLS 0.0524**; CTA height changed 120 → 52 px and title position 685 → 601 px at ~823 ms.
- **Verified sequence:** Fallback font renders first; when Cormorant/Inter swap in, the hero title/wrapping and a CTA reflow visibly. This occurs after first paint and is independent of the skeleton shift.
- **Why it matters:** Two visible shifts on the landing page weaken perceived polish and compound the performance score.
- **Verified cause:** Fonts are loaded via **two** Google Fonts `@import` chains with `display=swap` (`src/styles/global.css:1`, `src/styles/ramisa.css:1`), so the swap is guaranteed and render is not blocked/reserved.
- **Recommendation:** Self-host or preload the exact weights, drop the duplicate `@import`, use `font-display: optional`/size-adjust fallbacks (or `font-display: swap` with metric-matched fallback faces), and reserve CTA height. Re-measure CLS.

---

## 3. Cross-domain animation-origin defect

### Route animation permanently traps `position: fixed` descendants — see **RSP-01**
- **Verified:** `.rm-route-anim` runs `rm-page-in` with `animation-fill-mode: both` (`src/styles/motion.css:62`). At the end of the 420 ms animation the computed transform is an identity matrix (`matrix(1, 0, 0, 1, 0, 0)`), not `none`. Any non-`none` transform establishes a containing block for fixed-position descendants.
- **Consequence:** `.rm-pdp-sticky` computes `position: fixed` but is laid out against the full route wrapper, not the viewport; at 320/375/768 it sits at document y ≈2953/3629/4571 and scrolls away instead of sticking to the bottom.
- **This is not a probe artifact.** It was reproduced at every width with the route transform recorded as an identity matrix.
- **Canonical issue:** `RSP-01` in `RESPONSIVE_VISUAL_AUDIT.md`; the animation fill mode is the verified cause.

---

## 4. Reduced motion verification

- Emulated `prefers-reduced-motion: reduce` at desktop and mobile.
- Hero image, title, marquee animation and reveal transitions are disabled via media query; reveal content is opacity 1/transform none.
- 3D canvas is static and does not start an RAF loop; two captures 1 s apart are pixel-identical.
- Route animation declarations are disabled (empty animation), skeleton shimmer removed.
- **Result:** passes; no motion-related accessibility failure found under reduced motion. Evidence: `evidence/accessibility/reduced/*`, `evidence/animations/reveal2-*`. Reported as a strength, not an issue.