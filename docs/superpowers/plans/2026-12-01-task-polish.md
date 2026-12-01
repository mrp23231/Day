# Daily Task Interaction Polish Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for this single task. Track verification below.

**Goal:** Improve the already approved daily-task actions without expanding the product scope.

**Architecture:** Keep existing Day provider persistence and scoped Undo tokens. Consume an Undo token only after a successful durable write; allow a failed notification action to be retried explicitly. Use a CSS grid disclosure for finite open/close motion with immediate inert/ARIA state changes.

**Tech Stack:** Existing React19, Next16, TypeScript, Ding notifications, CSS; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-01-daily-actions-admin-design.md`. This is a refinement of the approved usability/animation work, not a new feature or authorization model.

## Global constraints

- Monochrome UI, RU/EN/IT, reduced motion and keyboard alternatives.
- Preserve unrelated edits, scope/reset guards and newer-action invalidation.
- No changes to account access, database schema, photo data or secrets.
- Preserve existing screenshot artifacts. Do not retry the browser action rejected by its security policy.

## Review focus

- A failed Undo write must leave data unchanged and permit an explicit retry.
- Pending/retried callbacks cannot run twice or survive an account/reset boundary.
- Closing disclosures must stop accepting focus immediately while decorative exit motion finishes.
- Mobile controls must have non-overlapping targets and wrap within narrow task cards.
- A repeating-task action must advertise a dialog, not a missing disclosure.

### Task 1 — Reliable, accessible task actions

**Files:** `src/components/day-provider.tsx`, `src/lib/notifications.ts`, `src/components/ui/ding-toast.test.tsx`, `src/features/tasks/task-row.tsx`, `src/features/tasks/task-actions.css`, `src/features/tasks/task-actions.test.tsx`, `src/lib/i18n/task-actions.ts`.

- [x] Reproduce failed Undo consumption and failed-notification retry behavior in tests before changing implementation.
- [x] Move token consumption after the durable update; offer an explicit retry for rejected notification actions while guarding in-flight and stale callbacks.
- [x] Replace abrupt disclosure removal with native finite grid/opacity motion. Keep closed controls inert and absent from the accessibility tree. Restore focus on Escape.
- [x] Restore at least 44px touch targets at small widths; allow action labels to wrap. Correct disclosure/dialog semantics for repeating tasks.
- [x] Run focused tests, independent review, full suite, lint, production build and whitespace checks.
- [ ] Publish through the existing GitHub/Vercel integration only after checks pass, and record exact deployment evidence separately.

Browser verification remains unavailable until the browser policy permits the previously rejected local Day action. Automated DOM tests do not establish physical-device gesture smoothness.

Pre-publication results: 26 focused tests, 677 full-suite tests, 10 release checks, lint and production build passed. Independent read-only review found no substantive issue. The publication checkbox records the state at this source commit; the final deployment result is saved separately after the push.
