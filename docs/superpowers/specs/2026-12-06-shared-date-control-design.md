# Shared diary date control

Approved design: add a Today button beside the existing arrows and native calendar on all diary screens. Show it only when another day is selected; return to the current local day in one click. User chose “Да, добавить во всех дневниках” on 6 December 2026.

Approaches: keep arrows/calendar unchanged, or add the conditional Today shortcut. The user selected the shortcut. Reuse the shared DatePicker already mounted by nutrition, water, habits and progress. Keep the existing planner's own date navigation intact.

Implementation choices: keep keyboard focus on the date input when the shortcut disappears; keep arrows/input together, wrapping Today below them when necessary. Use the existing monochrome tokens and RU/EN/IT translations. Touch date fields use 16px text and controls at least 44px tall. No changes to records, account data, dependencies or persistence.
