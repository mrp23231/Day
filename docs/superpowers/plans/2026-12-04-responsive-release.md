# Responsive Day Release Pass

> **For agentic workers:** Use superpowers:executing-plans for the scoped refinements below.

**Goal:** Make existing Day sections discoverable on phones and keep forms usable at narrow widths and short viewport heights.

**Architecture:** Share the existing eight workspace routes across desktop, mobile sections and Settings. Keep the primary phone bar at five controls, replacing the habits-only slot with an all-sections dialog. Keep standard dialog headings outside their scrollable body. Use the existing Next viewport configuration and CSS; no new dependencies or data format.

**Tech stack:** Installed Next16/React19, Radix Dialog, TypeScript, existing CSS and RU/EN/IT translations.

**Grounding:** User requested PC/phone usability and release readiness. Captured current guest Settings at 320×740 and 1280×800 and the task form at 320×740. Current bottom navigation and Settings omit routes; narrow native date/time fields are crowded. Preserve the existing monochrome design.

## Constraints and review focus

- Do not change auth, database permissions, photos or saved records. Do not invent support contacts or mark external service tests complete without evidence.
- All eight routes remain reachable. Today still resets the selected day; Add still opens the task editor. Menu links use real routes and close their dialog.
- Menu state cannot survive a route change. Switching to desktop closes the mobile sheet and leaves usable keyboard focus.
- Desktop/sidebar layout and existing dialog focus restoration remain intact. Search and full-screen recap keep their own layouts.
- Closed background UI remains inaccessible under Radix modal behavior; reduced motion and safe areas stay supported.
- Browser checks are read-only: do not submit forms or change the user's preferences.

## Task 1 — Shared navigation and mobile sections

- [x] Write failing tests for route completeness, active section, link dismissal, route/desktop changes, focus, primary controls and localization; add a Settings route completeness regression.
- [x] Add `src/components/navigation-links.ts`, consume it in AppShell/Settings, and implement the phone sections dialog in MobileNav with scoped CSS and existing icon primitives.
- [x] Run focused tests and check the new menu at phone widths.

## Task 2 — Responsive forms and verification

- [x] Keep shared dialog header outside the scrollable form body; preserve open/close/focus behavior and existing special dialog classes.
- [x] Stack crowded fields at <=400px, use readable phone field sizes/touch targets, support short viewport heights and sidebar scrolling. Opt into content resize for the virtual keyboard in supporting browsers without disabling zoom.
- [x] Run full tests, lint, production build, release checks, dependency advisory check and safe configuration preflight.
- [x] Independently review changes; verify 320/390px and desktop navigation/forms in the browser, cancel all drafts, save accepted screenshots, and reset viewport override.
- [x] Record precise release evidence and remaining live-service/physical-device gates; verify the existing GitHub/Vercel publication target.

## Review and verification outcome

Independent review found a CSS specificity conflict for navigation photos and a global-search shortcut that could open over a local dialog. Both were corrected; the latter has a failing-then-passing regression test. The browser check also found a cramped current-section label at 320px; its redundant check icon is hidden at that width while the current border and `aria-current` remain.

Full suite: 688 passing tests across 84 files; release preflight tests: 10 passing; lint and final production build passed. Local filesystem cache was temporarily disabled for the December 4 build after ENOSPC, with the original Next configuration restored. The standalone artifact was started and the 320px menu checked again. After the user freed disk space on December 5, a normal production build with the original cache configuration also passed and its standalone server was started.

Detailed evidence and unresolved public-beta gates: `docs/release-status-2026-12-04.md`. Publication uses the existing normal GitHub main → Vercel integration; the resulting commit/deployment status is recorded separately in the local release artifacts.

Reference: [Chrome viewport/keyboard behavior](https://developer.chrome.com/blog/viewport-resize-behavior). The metadata option does not establish Safari keyboard behavior; physical-device checks remain separate.
