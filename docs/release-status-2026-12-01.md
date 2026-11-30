# Day — calendar and motion verification, 1 December 2026

## Changes

- Separate lazy-loaded paper calendar from Today and Planner, adapted from the user-supplied MIT Tear-Off Calendar. Existing calendar views remain available.
- Per-date notes in validated preferences, explicit save/cancel, quota/storage errors retain the draft. Existing local, cloud-preferences and backup formats preserve notes; no migration is needed.
- RU/EN/IT controls, Monday-first grid, keyboard navigation, touch tear handle and finite tear animation. Reduced motion cancels active physics and skips decorative travel.
- Animated summary numbers/bars, focus-dock entry, task-completion feedback and review-step marker. Accessible values update immediately; timers and provider ownership are unchanged.
- Prepared Day AI tips explicitly identify that no AI model generated the reply. Existing authenticated limit of 10 requests per 10 minutes applies to both modes. Unknown quota results fail closed; configured model errors stay errors. Food recognition has no fabricated fallback.

## Verification

- Full Vitest: **78 files, 635 tests passed**, exit 0.
- ESLint: passed, exit 0.
- Release preflight tests: **10 passed**, exit 0.
- Production build with installed Next.js 16.4.5: passed, including TypeScript and all 15 static pages, exit 0.
- `git diff --check`: passed.
- `npm audit --omit=dev`: **0 known vulnerabilities** at the time of this check. This is a dependency advisory check, not a complete security audit.
- Independent code review: fixed Escape handling through Radix capture (including focus on the dialog header), month-selection/plan synchronization and excessive formatter creation. Final AI review found no substantive issue.

## Browser evidence

Local production build, guest space only, no account login:

- Opened calendar from Planner and Today.
- Saved the test note “Проверка календаря Day” on 30 November, reloaded and reopened; it remained visible on 1 December.
- Verified month travel and selected-date plan action.
- Entered an unsaved draft, focused header Close and pressed Escape: draft cancelled, calendar remained open.
- Inspected light/dark desktop at 1280×720 and dark mobile at 390×844; inspected and edited at 320×740. Small screens scroll the dialog vertically. Temporary viewport override was reset and original dark theme restored.
- Final screenshots are local artifacts in `artifacts/calendar-motion-2026-12-01/`; they are not published as source.

Reduced-motion interruption and year-boundary navigation were exercised by component tests, not by changing the user's operating-system setting. Backup and cloud serialization roundtrips passed automated tests; real two-device synchronization is still a launch check.

## Publication

Prepared on `codex/tear-calendar-motion`, based on `91d219042df085126703472dfcf94833c4585eb9`. Remote main matched that base before integration. Git/Vercel publication is recorded separately after its result is verified.

## Remaining launch checks

See `docs/launch-checklist-2026-11-29.md`. Priority: complete Google session/onboarding, external email delivery/recovery, two devices and two test accounts for records/photos, hosted food recognition and quota, disposable-account deletion and mobile PWA updates. The corrected Google callback was previously verified through Google's account chooser; that does not prove a completed sign-in. No production secrets, SMTP settings or database schema were changed in this update.
