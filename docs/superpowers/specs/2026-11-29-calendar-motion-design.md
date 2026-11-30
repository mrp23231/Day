# Day — paper calendar and purposeful motion

The user supplied the 21st.dev Tear-Off Calendar source and selected a separate window, accessible from Today and Planner. Preserve the existing day/week/month/year calendar views. The user also requests several polished React animations, feature suggestions and concrete launch checks.

## Agreed experience

- A paper calendar dialog with tear-off month navigation, date selection, sticky notes, and a clear action to open the selected day's plan.
- Notes are distinct from end-of-day reviews, limited to84characters, and saved through existing account-local persistence, cloud preferences and JSON backups.
- Match Day's monochrome surfaces, use existing Lucide icons and app fonts, Monday week start, RU/EN/IT localization. No stock imagery or external handwriting-font request is needed.
- Preserve all existing calendar views and photo controls. The calendar is loaded only when opened.
- Add finite number/progress updates, focus-dock entry, task-completion feedback and a lighter review-step indicator. Keep first-render values correct and avoid background animation work.
- Keyboard, touch, reduced-motion settings and existing task/editor state remain usable.

## Approaches

The user chose a separate paper-calendar window over replacing the month view. Use the existing React19/Next16/shadcn/Tailwind4/Motion/Radix stack; adapt the provided source instead of adding a second animation library. Source reference: https://docs.21st.dev/%40emiralbayrak038/components/tear-off-calendar (MIT; source supplied by the user).

## Boundaries and implementation calls

Persist `preferences.calendarNotes` with a default empty map; existing Supabase RPC stores preferences JSON verbatim, so no database migration. Update an individual date against the latest state to avoid replacing unrelated changes. A component-local draft is saved explicitly; cancelling leaves storage unchanged. Semantic deletion must happen before decorative exit animation. Opening a plan applies the selected day and closes the window. Reduced motion skips tear physics and timed editor delays. Coarse-pointer users have explicit month controls and a dedicated tear handle.

Scope is application polish; no new OAuth scopes, provider credentials, AI actions or real push delivery are added. Google callback rejection was resolved: fresh production initiation reached Google's account chooser; completed Day sign-in remains a real-account launch check.

## Authorized addition on30November

The user approved preserving the independently edited local-advice fallback, clearly identifying it as a ready-made tip without an AI model, and restoring request limits. Restore the existing authenticated10requests/10minutes RPC guard, keep local advice distinct from generated responses in RU/EN/IT, and preserve private-context consent. This adds no credentials, scopes or paid fallback. The user also explicitly authorized the local browser check after its automatic approval rejection.
