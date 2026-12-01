# Day — daily task actions and owner overview

## Agreed intent

The user chose both daily convenience/animation and a small admin panel. They supplied the account email privately for owner access; account identifiers must not be committed. Keep Day monochrome, responsive and RU/EN/IT.

## Daily actions

Task rows should offer fast completion, rescheduling and editing. Touch users may reveal actions with a horizontal swipe; vertical scrolling must keep working, and the same actions must be available as explicit keyboard/pointer buttons. Do not mix task gestures with the dashboard's long-press layout editor. Animate only the manipulated row/action surface, respect reduced motion, keep existing focus and celebration behavior.

Rescheduling offers tomorrow and a chosen date with an explicit save. Operate on the latest data, validate dates, keep unrelated records and provide one-shot Undo. Repeating tasks must preserve their recurrence/history; either safely move a single occurrence using existing excluded-date semantics or explicitly route series edits through the existing editor. Never silently shift the whole series. Notifications from a previous account/reset cannot mutate the next space.

## Owner overview

A read-only `/admin` page, discoverable in Settings only for an authorized owner. Show real aggregate account/new-account/photo/request-window counters, snapshot time and configuration statuses for cloud/chat/food recognition. Distinguish configured from live-provider-tested; do not claim model uptime or costs from a configuration flag. Include manual refresh and clear loading/error/denied states. No customer-content browser, user list or modification controls in this version.

Authorization is checked on the server and again in the database on every protected RPC. Use a private, RLS-enabled owner-membership table keyed by auth user ID; no client inserts or updates. Public invoker wrappers call narrowly scoped private definer functions with empty search paths and an auth.uid membership check. Only explicitly named confirmed owner accounts are provisioned by a separate administrative operation, never seeded in a public migration. No service-role key or Vercel environment change is necessary.

## Approaches and implementation calls

- The user selected a combined update over choosing only UX or only administration. Implement as two independent units so access work does not delay task convenience.
- Owner authorization alternatives: server environment allowlist vs database membership. Choose private database membership: it avoids the currently inaccessible Vercel configuration connection, supports immediate revocation, and uses the existing Supabase session.
- Use existing React19/Next16/Motion/Radix stack; no new application dependency. CLI is used only to create a timestamped migration file.

## Verification

Behavioral tests for task actions/Undo, scroll-vs-swipe and recurrence; API tests for guest/ordinary user/owner, malformed RPC results, deadlines and no-store responses; database transactions verify authenticated denial and owner aggregates without persisting test mutations. Browser checks use disposable guest tasks; owner role is granted only to the user's named account. Full tests/lint/build and independent review precede publication.
