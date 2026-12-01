# Day daily actions and owner dashboard — 2026-12-01

## Changes

- Task rows on Today and Planner provide explicit tomorrow/custom-date actions and an optional horizontal touch reveal. Vertical scrolling remains native. Repeating tasks open a clearly labeled series editor.
- Completion and rescheduling have scoped Undo actions that preserve unrelated edits and are invalidated by newer actions, account changes and resets.
- Failed date saves retain the draft. A date already recorded as completed is rejected. Focus moves to the surviving list heading when a rescheduled row disappears.
- The read-only owner dashboard shows aggregate account/photo/request-limit counters and provider configuration. RU/EN/IT and reduced-motion behavior are included; no new dependencies.

## Local verification

- `npm test -- --maxWorkers=1 --no-file-parallelism`: **82 files, 670 tests passed**, no failures (118.38 seconds).
- `npm run test:release`: **10 passed**, no failures.
- `npm run lint`: exit 0.
- `npm run build`: exit 0, including TypeScript and dynamic `/admin`, `/api/admin/access`, `/api/admin/overview` routes.
- `git diff --check`: passed before staging. Staged changes are checked again before commit.
- Independent implementation/security reviews completed. Two findings (completed destination date and focus after row removal) were fixed with failing-then-passing regression tests.

An earlier full run overlapped a production build and hit an existing calendar test timeout; a Settings test also assumed its deletion request was the first fetch. The calendar passed without changing its timeout, and Settings now isolates the independently tested optional owner entry. The final full run above passed without build contention.

## Live database verification

Migration `20261201000242_day_admin_overview.sql` was applied to the existing Day project. The confirmed account explicitly named by the owner was provisioned separately; its email and UUID are absent from committed SQL.

- One owner membership; clients cannot list or insert memberships.
- Guests cannot execute the overview; public wrappers are invoker functions.
- An authenticated non-member receives false from the access function and SQLSTATE 42501 from the overview.
- The provisioned owner receives true and a validated aggregate snapshot from the real database.
- Only aggregate counters are returned; no customer content or images were read for verification.

Supabase advisors were reviewed. The new private membership table intentionally has RLS with no client policy or table grants. Existing findings on the request-limiter function and disabled leaked-password protection were not changed by this migration. This report does not claim that every existing project advisor is clear.

## Verification limits and publication

The browser security policy rejected opening the local Day tab. No alternative host, browser, raw browser protocol or UI bypass was attempted. Guest gestures, responsive visual appearance and the authenticated owner page have therefore **not received final browser verification**. Automated integration tests cover the task actions, owner page, API authorization, stale responses, revocation and failures.

The existing GitHub-to-Vercel production integration is the publication path. The remote main was verified at the expected base commit before preparing this release. Deployment status and the released commit must be checked after pushing; a local build is not evidence that production has updated. Vercel team logs remain unavailable through the currently connected integration, so no production error-log or monitoring claim is made.
