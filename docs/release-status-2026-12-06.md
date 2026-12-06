# Shared diary controls and progress accuracy — 6 December 2026

Scope: improve shared diary controls and the existing Progress screen without changing saved records, schemas, dependencies or the productivity colour scale.

## Changes

- Missing food and water logs are unknown values rather than zero consumption. Nutrition graphs keep gaps; isolated records remain visible as dots.
- A recorded nutrient value of zero remains a real zero. Tasks and habits retain their existing completion semantics, including snapshots from closed days.
- Accessible descriptions distinguish missing entries in Russian, English and Italian. Numeric values use the selected locale.
- Shared diary date controls have a conditional Today shortcut in nutrition, water, habits and progress. Returning keeps keyboard focus on the native date field. The shortcut refreshes across midnight and on returning to the app after sleep. On narrow layouts Today wraps below the arrows/input when necessary.
- Date fields and common form controls use 16px text and a 44px minimum height on narrow screens and coarse pointers. The productivity calendar date field follows the same size.

- Water volume heading now says “Total for the day” using the existing RU/EN/IT translation instead of “Today” when a historical date is selected.

## Verification

- Regression cycle: the original implementation failed eight relevant assertions; the corrected implementation passes all 13 focused chart tests. Tests render real Recharts paths, dots and bars; only layout dimensions are substituted because JSDOM has no layout engine.
- Independent chart-only read-only review: no actionable defects. Final shared-control review found one minor midnight visibility issue; two clock-controlled tests reproduced it before the fix and passed afterward. No other actionable defects were reported.
- Lint passed; release preflight tests passed (10/10).
- Two default-timeout full runs each passed 699/700 tests but timed out in different existing scenarios: appearance choice (132s reported wall time) and retrying completion Undo (17s). Both affected files passed independently (3/3 in 200ms; 16/16 in 1.44s). A full run with a command-line 30s test timeout passed 700/700 tests in 92.65s. The repository test configuration and assertions are unchanged. After the approved Today shortcut, 706/706 tests passed. Final verification, including the water-label correction, passed 708/708 tests across 85 files in 100.83s: `npm test -- --maxWorkers=1 --no-file-parallelism --testTimeout=30000`.
- Browser preview of the actual ActivityChart with synthetic in-memory records: correct gaps, isolated dots, two water bars, no console warnings/errors, no overflow at 320px. This preview does not mount DayProvider, use account data, persist records or contact Supabase.
- Progress-only production build passed (18 pages, TypeScript included), with disk caching disabled temporarily for this local build to limit disk use; next.config.ts was restored unchanged. Final production build after the shared controls passed (18 pages, TypeScript included), with the same temporary local cache flag and unchanged restored configuration. Actual-app browser checks passed on Progress (320px and 1280px), Water (390px), Nutrition (390px) and Habits (320px). Native date fields computed to 16px/44px on narrow screens, with no horizontal overflow. Today appeared on historical dates in Progress/Water; returning selected the current day and focused the native date input. No console errors/warnings were captured. Final copy-only label rebuild also passed; next.config.ts was restored unchanged. Publication verification is recorded separately in the local artifacts after the release commit.

Release readiness remains bounded by the external-account/device checks listed in the previous release report. These chart changes do not verify OAuth email delivery, cross-device privacy/sync, account deletion, hosted AI quota or physical Safari/PWA behavior.

## Publication target

Existing authorized Git integration: `mrp23231/Day`, production branch `main`, Vercel team `mrp23231s-projects`, project `day`, site `https://day-liard-phi.vercel.app/`. No migrations or environment changes. The connector previously returned 403 for this team, so deployment status is verified through the GitHub commit status and the public site; hosted server logs/environment are not reverified here.
