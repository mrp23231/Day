# Calendar and Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Track task completion below.

**Goal:** Integrate the supplied paper calendar with saved notes and improve useful motion without disrupting Day.

**Architecture:** Calendar notes join the validated preferences JSON. A reusable lazy dialog opens from Today and Planner. Adapt the supplied tear-off component to Day; motion updates are isolated from the route/session provider.

**Tech Stack:** Existing React19, Next16, TypeScript, Tailwind4, Motion, Lucide, Radix Dialog.

**Spec:** `docs/superpowers/specs/2026-11-29-calendar-motion-design.md`

## Global constraints

- Preserve existing views and dirty release docs/Next-generated file.
- RU/EN/IT, monochrome default, Monday first; no new package required.
- Notes: valid ISO date keys, max84characters, bounded3660entries, defaultempty map.
- No schema migration, credentials, permanent deletion or account tests on real user data.
- Finite decorative motion; immediate updates under reduced motion; no route provider remount.

## Review focus

- Old backups missing calendar notes must load with an empty map.
- Save/remove notes must survive local serialization and cloud roundtrip.
- Rapid delete/save/cancel must not resurrect notes or save discarded drafts.
- Month/year boundaries and keyboard/touch controls must remain navigable.
- Dialog closing restores focus; motion changes preserve accessible final values.

### Task1: Validated note storage

Files: `src/lib/domain.ts`, `src/lib/calendar-notes.ts`, focused tests.

Interface: `preferences.calendarNotes`; `setCalendarNote(data:AppData,date:string,note:{text:string;color?:"yellow"|"pink"|"mint"|"sky"}|null):AppData` updates only one day.

- [x] Test old-data default, validation limits, per-date changes and backup/cloud roundtrip; observe missing behavior first.
- [x] Implement minimal schema and helper using existing persistence.
- [x] Run targeted tests.

### Task2: Adapted paper calendar

Files: `src/components/ui/tear-off-calendar.tsx`, scoped stylesheet/tests, `src/lib/i18n/tear-calendar.ts`, locale registration.

Interface: preserve supplied notes/date API; add `selectedDate?:string`, `onSelectDate?:(date:string)=>void`, `onNoteChange?:(date:string,note:{text:string;color?:NoteColor}|null)=>void`. The single-day callback takes precedence over bulk callback in the app integration.

- [x] Implement supplied tear/calendar/note experience with localized controls, finite interaction motion and accessible editor semantics.
- [x] Test editing/cancel/delete, month travel, keyboard and reduced motion meaningfully.
- [x] Check no external font or new dependency and no idle frame loop.

### Task3: Entry points and useful motion

Files: `src/features/calendar/paper-calendar.tsx`, moduleCSS/tests; Today and Planner entry points; StatsBento, focusCSS, task/reviewCSS and a small animated-number UI helper.

- [x] Calendar opens from both screens; wrapper reads latest notes and writes one date with Task1 helper.
- [x] Dialog has selected-date plan action, loading state and focus restoration; lazy-mount calendar only when opened.
- [x] Add finite data-change number/bar, focus dock and completion feedback; preserve current provider/date/keyboard behavior.
- [x] Run relevant existing regressions and new behavioral tests.

### Task4: Verify and launch handoff

- [x] Typecheck (production build), lint, complete tests, release script tests and production build.
- [x] Browser-check desktop/mobile calendar saving/reopening, both themes and keyboard; save screenshots. Reduced-motion cancellation and month travel verified in component tests.
- [x] Independent review, fix substantive findings, record exact verification.
- [x] Update release notes with Google callback resolution, new calendar and remaining real-account/device/SMTP/AI checks. Provide feature suggestions separately from implemented scope.

### Task5: Explicitly approved local-advice and quota fix (30November)

- [x] Preserve current local-advice fallback, label it as ready-made advice without an AI model in RU/EN/IT.
- [x] Restore existing authenticated request quota and fail safely on quota errors; keep external-provider requests protected.
- [x] Verify changed API/client behavior and rerun final checks. Preserve unrelated user changes.

Final evidence: `docs/release-status-2026-12-01.md`.
