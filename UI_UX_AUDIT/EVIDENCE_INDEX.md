# RAMISA — Evidence Index

All evidence in this index was generated from the **running site** in Chromium (Playwright system Chrome) during the audit on 2026-12-04. No screenshots or videos were fabricated or edited. File paths are relative to `UI_UX_AUDIT/`.

---

## 1. Evidence directories

| Directory | Contents |
|---|---|
| `evidence/responsive/<width>/` | Loaded-state captures for 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920: home top/marquee, collections top/loaded/filters, product top/loaded/added/bottom/sticky-bottom, cart/cart-item, checkout top/item, contact top/loaded/lede, blog/blog-loaded, login, footer top/full, menu (where applicable). |
| `evidence/animations/` | Splash frame sequence (00–15), 3D idle/drag frames, parallax frames, reveal frames, marquee frames, icon/nav/CTA hover frames, route frames, skeleton vs final, reduced-motion static captures, `home-motion.webm`. |
| `evidence/interactions/` | Search, quick view, PDP zoom/size/toast/disclosure, cart states, checkout district/bKash/validation, login/register errors, account tabs, chat guest/signed-in, wishlist redirect, card hover. |
| `evidence/accessibility/` | Skip link, mobile menu, zoom Escape, guest chat semantics, reduced-motion home/diamond/reveal, light-theme desktop/mobile pages. |
| `evidence/desktop/` and `evidence/scroll/` | Desktop page top/full captures and scroll sequences for home, about, blog, collections, contact, FAQ. |
| `evidence/smoke-home.png` | Initial smoke capture. |

**Reports (measurements):** `responsive-states-report.json`, `probe-final.json`, `animation-report.json`, `accessibility-report.json`, `interaction-report.json`, `desktop-report.json`, `scroll-report.json`, `responsive-report.json`.
**Run logs:** `responsive-states.log`, `responsive.log`, `a11y-theme-motion.log`, `probe-final.err`.
**Harness scripts:** `responsive-states.mjs`, `a11y-theme-motion.mjs`, `interactions.mjs`, `animations.mjs`, `capture-pages.mjs`, `record-motion.mjs`, `scroll-capture.mjs`, `probe-*.mjs`, `smoke.mjs`.
**Test-only bypass:** `test-origin-fix.mjs`, `test-route-fetch.mjs` (Origin/CSRF workaround for authenticated inspection; not a production change).

---

## 2. Issue → evidence map

### Critical / High

| ID | Evidence |
|---|---|
| **RSP-01** | `evidence/responsive/320/product-sticky-bottom.png`, `375/product-sticky-bottom.png`, `390/product-sticky-bottom.png`, `430/product-sticky-bottom.png`, `768/product-sticky-bottom.png`, `768/product-loaded.png`; `responsive-states-report.json` (`sticky`, `product`); `probe-sticky.mjs`, `probe-sticky2.mjs` |
| **RSP-02** | `evidence/responsive/320/cart-item.png`, `375/cart-item.png`, `390/cart-item.png`; `probe-final.json` (`cart`, `cartRows`) |
| **RSP-03** | `evidence/responsive/320/contact-lede.png`, `375/contact-lede.png`, `390/contact-lede.png`, `430/contact-lede.png`, `768/contact-lede.png`, `1024/contact-lede.png`, `1440/contact-lede.png`; `320/contact-loaded.png`; `responsive-states-report.json` (`contactLede`) |
| **INT-05** | `evidence/interactions/account-addresses.png`, `account-wishlist.png`, `account-orders.png`, `account-notifications.png`, `account-transactions.png`, `account-default.png` |
| **INT-01** | `evidence/interactions/quickview-modal.png`; cart size after quick add (`Size · 50`) recorded by `probe-quickadd.mjs` |
| **INT-02** | `evidence/interactions/pdp-zoom.png`, `evidence/accessibility/zoom-escape.png` |
| **INT-03** | `evidence/accessibility/mobile-menu-390.png`, `evidence/responsive/390/menu-open.png`, `evidence/responsive/320/menu-open.png` |
| **INT-04** | `evidence/interactions/checkout-chattogram.png`, `checkout-bkash.png`, `checkout-validation-errors.png` |
| **VIS-01** | `evidence/animations/diamond-0.png` … `diamond-5.png`, `diamond-after-drag.png`, `diamond-drag-mid.png`, `home-motion.webm`; `evidence/responsive/320/home-top.png`, `768/home-top.png`, `1440/home-top.png` |
| **VIS-06** | `evidence/responsive/320/filters-open.png`, `evidence/responsive/1024/product-loaded.png`, `evidence/interactions/checkout-chattogram.png`, `evidence/accessibility/light/mobile-login.png`, `evidence/responsive/320/footer-full.png` |

### Medium

| ID | Evidence |
|---|---|
| **A11Y-01** | `evidence/accessibility/skip-link.png`; keyboard log in `accessibility-report.json` |
| **A11Y-02** | `evidence/interactions/search-open.png`, `search-results-ring.png`, `search-empty.png`; keyboard log |
| **A11Y-03** | `evidence/interactions/quickview-modal.png`; keyboard log |
| **A11Y-04** | `evidence/accessibility/chat-guest-semantics.png`, `evidence/interactions/chat-guest.png`, `chat-signed-in.png` |
| **A11Y-05** | `evidence/accessibility/light/mobile-login.png`, `mobile-home.png`, `mobile-collections.png`, `mobile-footer.png`; mobile menu audit (0 theme controls) |
| **A11Y-06** | `accessibility-report.json` heading audit (`h1: []` on empty checkout); empty checkout capture |
| **A11Y-07** | `probe-final.json` (`announce` samples at 0–4000 ms); mobile header captures at 320/390 |
| **A11Y-08** | `evidence/animations/marquee-0.png`, `marquee-1s.png`, `marquee-hover.png`; `animation-report.json` (`marquee`) |
| **A11Y-10** | Image-alt audit in `accessibility-report.json`; `evidence/responsive/1440/home-top.png`, `collections-loaded.png`, `product-loaded.png` |
| **ANM-01** | `evidence/animations/splash-00.png` … `splash-15.png`, `home-motion.webm`; `animation-report.json` (`splashFrames`, `heroState`) |
| **ANM-02** | `evidence/animations/collections-skeleton.png`, `collections-final.png`; CLS measurement from `probe-skeleton.mjs` |
| **ANM-03** | FOUT timing from `probe-fout.mjs`; font sources in `src/styles/global.css:1`, `src/styles/ramisa.css:1` |
| **INT-06** | `evidence/interactions/checkout-validation-errors.png`, `checkout-top.png` |
| **INT-07** | `evidence/interactions/chat-guest.png`, `chat-signed-in.png`, `evidence/accessibility/chat-guest-semantics.png` |
| **RSP-04** | `evidence/responsive/320/blog-loaded.png`, `320/blog.png` |
| **VIS-02** | `evidence/responsive/1440/home-top.png`, `evidence/scroll/home-03.png`, `home-04.png`, `home-05.png` |
| **VIS-04** | `evidence/responsive/320/collections-loaded.png`, `375/…`, `390/…`, `430/…` |
| **VIS-05** | `evidence/interactions/checkout-chattogram.png`, `checkout-bkash.png`, `evidence/responsive/320/checkout-item.png` |

### Low

| ID | Evidence |
|---|---|
| **A11Y-09** | `accessibility-report.json` heading audit; `evidence/responsive/1440/collections-loaded.png`, `1440/blog-loaded.png` |
| **A11Y-11** | `evidence/interactions/account-default.png`; `src/styles/global.css:249` |
| **INT-08** | `evidence/interactions/account-default.png`, `account-addresses.png` |
| **RSP-05** | `evidence/responsive/768/product-loaded.png`, `768/product-top.png` |
| **RSP-06** | `evidence/responsive/320/collections-loaded.png` |
| **VIS-03** | `evidence/responsive/1440/collections-loaded.png`, `1920/collections-loaded.png` |
| **VIS-07** | `evidence/responsive/320/cart-item.png`, `evidence/interactions/checkout-chattogram.png`, various PDP captures |
| **VIS-08** | `evidence/responsive/1440/footer-full.png`, `320/footer-full.png` |
| **VIS-09** | `evidence/accessibility/light/mobile-login.png`, `desktop-login.png` |

---

## 3. Evidence for positive findings (regression baselines)

| Area | Evidence |
|---|---|
| Reduced motion | `evidence/accessibility/reduced/home-reduced.png`, `diamond-static-0.png`, `diamond-static-1.png`, `reveal-reduced.png`; `evidence/animations/reveal2-before.png`, `reveal2-1200.png` |
| 3D frame health | `animation-report.json` (`frameTiming`: avg 16.6 ms, p95 17.1, max 18.3) |
| Marquee speed/pause | `animation-report.json` (`marquee`: 131.77 px/s; pause on hover); `marquee-hover.png` |
| Parallax | `evidence/animations/parallax-0.png`, `parallax-300.png`, `parallax-600.png`, `parallax-900.png` |
| Route transition | `evidence/animations/route-0.png` … `route-4.png`; `animation-report.json` (`routeTransition`: 420 ms) |
| Focus rings / touch targets | `accessibility-report.json`; `evidence/accessibility/light/*`, dark desktop captures |
| Light theme tokens | `evidence/accessibility/light/desktop-*.png`, `mobile-*.png` |
| Content pages | `evidence/desktop/contact-full.png`, `about-full.png`, `blog-full.png`, legal top captures |

---

## 4. How to reproduce

1. Start the app (`npm run dev`) and the Worker/DB as configured for the repo.
2. Run `node UI_UX_AUDIT/responsive-states.mjs` for the nine widths (loads pages, adds one PDP item, captures cart/checkout).
3. Run `node UI_UX_AUDIT/a11y-theme-motion.mjs` for keyboard, menus, reduced motion and themes.
4. Run `node UI_UX_AUDIT/interactions.mjs` for overlays, forms and account/chat states. Authenticated flows need the test-only Origin bypass; without it, mutations return 403 through the Vite dev proxy.
5. Run `node UI_UX_AUDIT/animations.mjs` and `record-motion.mjs` for frame captures.
6. Reports overwrite the JSON files listed above; screenshots overwrite `evidence/<area>/`.

**Do not treat the dev-proxy 403 or the test-only bypass as a site defect or a fix.** They are audit-environment constraints and are disclosed in every relevant deliverable.