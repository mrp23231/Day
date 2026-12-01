# Day task interaction polish — 2026-12-01

## Behavior

- Failed task Undo writes retain their action token. Explicitly retrying can restore the original task date/completion while preserving later edits. Successful Undo remains one-shot, and newer actions/account changes/resets invalidate old tokens.
- Failed notification actions offer a localized retry. Only one attempt can be pending, dismissed account actions remain invalid, and an older asynchronous callback cannot replace a newer notification.
- Task-action disclosure opens and closes with finite native CSS transitions. Closed actions become inert and disappear from the accessibility tree immediately. Escape returns focus to the disclosure control. Repeating tasks advertise the series dialog rather than a nonexistent disclosure.
- On layouts up to 760px, completion/reschedule/edit controls have separate 44px targets, task time is placed under the title, metadata/action labels can wrap. Reduced motion removes decorative transitions.

## Verification

- Focused task/notification tests: **26 passed**. Seven expected failures were observed before fixing durable retry, missing retry UI and dialog semantics.
- Full Vitest: **82 files, 677 tests passed**, no failures (102.96 seconds).
- Release checks: **10 passed**, no failures.
- ESLint: exit 0.
- Production build with installed Next.js 16.4.5: exit 0, including TypeScript and all routes. An earlier restricted compilation stalled without progress and was terminated; the reviewed rerun completed successfully.
- Whitespace check: passed; staged source is checked again before commit.
- Independent read-only review: no substantive findings in persistence/token guards, notification ownership, disclosure semantics, motion and mobile rules.

No application dependencies, authentication rules, database schema, photo data or secret settings changed.

## Limits and publication

The previously rejected browser action was not retried. Physical layout, native inert focus handling, touch gestures and animation smoothness have not been verified in the final browser build. Component tests establish the tested state transitions and semantics, not device performance.

This report is the pre-publication snapshot. Remote `main` matched the expected base `6b06dfa` before integration. The existing GitHub/Vercel production integration is used, and the final commit/deployment result is recorded in local release artifacts after the push. Vercel runtime logs were not inspected.
