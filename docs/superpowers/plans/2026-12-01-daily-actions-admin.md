# Daily Actions and Owner Overview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Track completion below.

**Goal:** Reduce friction in daily task work and add a protected, useful owner overview.

**Architecture:** Task actions remain in the existing Day persistence flow. Administration uses current Supabase sessions, a private membership table and guarded aggregate RPCs; no privileged browser key.

**Tech Stack:** React19, installed Next16 guides, TypeScript, Motion, existing Radix Dialog, Supabase/Postgres.

**Spec:** `docs/superpowers/specs/2026-12-01-daily-actions-admin-design.md`.

## Global constraints

- Preserve existing dirty screenshot artifacts and all published calendar work.
- No new application dependency; RU/EN/IT; monochrome; reduced motion.
- Never seed an owner's email/ID in committed SQL or test fixtures.
- Do not read customer content or claim live AI availability from configured keys.
- Do not grant the new owner role to any account other than the confirmed account the user named.

## Review focus

- Horizontal gesture must not capture vertical scrolling or dashboard layout gestures.
- Undo cannot restore a whole old app snapshot or cross account/reset boundaries.
- Recurrence and completion history must not be silently moved as a series.
- Hidden navigation is not authorization: direct RPC/API/page calls must reject non-owners.
- Revocation, provider failure, malformed counts and stale client responses fail safely.

### Task 1 — Daily task actions

Own `src/features/tasks/*`, task-row integration in `src/components/shared.tsx`, relevant provider changes/tests and isolated task locale module. Do not touch admin files, Settings or locale registration owned by Task2.

- [x] Write and observe failing tests for actions, date validation, Undo, account/reset scope and recurrence.
- [x] Implement fast explicit actions and optional touch swipe, purposeful motion and accessible alternatives.
- [x] Run focused tests/lint; provide integration summary and locale registration import.

### Task 2 — Protected owner overview

Own `src/lib/admin*`, `src/app/admin/*`, `src/app/api/admin/*`, `src/features/admin/*`, admin locale, Settings entry and migration. Root coordinates locale registration.

Interfaces: `public.day_admin_access()` returns boolean. `public.day_admin_overview()` returns `{accounts,newAccounts7d,photos,aiRequestsWindow,generatedAt}`. Both require authenticated membership, except access returns false to an ordinary signed-in account. Aggregates expose no email/content.

- [x] Write and observe failing API/schema/component authorization tests.
- [x] Create migration with official CLI; implement private table and guarded functions; obtain focused security review before applying remotely.
- [x] Implement API no-store auth/deadline/validation handling, owner entry and responsive page with truthful service configuration statuses.
- [x] Apply reviewed non-destructive migration, provision the named confirmed owner, verify normal-user denial and owner aggregates; run Supabase advisors.

### Task 3 — Integrate and verify

- [x] Independent whole-change review; fix substantive findings.
- [x] Focused and full tests, lint, production build and diff check.
- [ ] Browser-check guest tasks and narrow layout; verify published non-owner denial, preserve real records. **Blocked:** browser security policy rejected opening the local Day tab; no alternate browser or indirect UI workaround attempted.
- [x] Record exact local/database evidence in `docs/release-status-2026-12-01-actions-admin.md`.
- [ ] Publish via existing Git/Vercel process and record deployment result. The verification report is a pre-publication snapshot; deployment evidence is recorded separately after the push.
