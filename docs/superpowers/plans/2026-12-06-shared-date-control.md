# Shared Date Control Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Return to today in one action throughout the diaries, with readable touch inputs.

**Architecture:** Extend the existing shared DatePicker with a conditional button and an input ref for focus restoration. Keep common responsive controls in the last-loaded responsive stylesheet.

**Tech Stack:** React, TypeScript, existing CSS and Vitest.

**Spec:** `docs/superpowers/specs/2026-12-06-shared-date-control-design.md`.

## Global Constraints

- Preserve existing data, locale support and monochrome design. No dependencies.
- Button appears only away from today. Returning uses the current local day.
- Use 16px text and 44px minimum control height on narrow or coarse-pointer screens.

## Review Focus

- A disappearing Today button must leave focus on the date input (component test).
- Year-boundary arrows must retain their behavior (component test).
- Manual date selection and clearing must not introduce empty global dates (component test).
- Existing RU/EN/IT labels must remain translated (component test).
- At 320px the arrows/input stay together and Today wraps without horizontal overflow (browser check).

### Task 1: Shared shortcut and touch controls

**Files:** `src/components/shared.tsx`, `src/components/date-picker.test.tsx`, `src/design-system/responsive.css`.

**Interfaces:** consumes `useDay(): {date, setDate}`, `useI18n()` and `dayKey()`; preserves `DatePicker(): JSX.Element`.

- [x] Add eight tests for visibility, return/focus, year-boundary navigation, manual selection, EN/IT labels and clock rollover/resume.
- [x] Run focused tests before implementation: five failed because the shortcut was absent, one existing navigation test passed.
- [x] Add conditional Today button, retain native date control, and restore input focus after return.
- [x] Final review found a midnight visibility edge; two failing clock regressions were added, then fixed by refreshing the local day each minute and on focus/visibility change.
- [x] Run focused tests and the whole suite, lint, release tests and build. Final suite: 708/708 across 85 files; 10/10 release preflight tests; lint and production build passed. Local build cache was temporarily disabled due to limited disk space; original configuration restored.
- [x] Verify 320px, 390px and desktop layouts in the real app without saving test records. Tested all four shared-control consumers, plus focus restoration and absence of overflow.
- [ ] Review, commit and publish through the previously authorized existing GitHub/Vercel project.
