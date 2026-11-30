import { calendarNoteSchema, calendarNotesSchema, dateSchema, type AppData, type CalendarNote } from "./domain";

/** Apply inside the store's functional update so other dates keep their latest edits. */
export function setCalendarNote(
  data: AppData,
  date: string,
  note: { text: string; color?: CalendarNote["color"] } | null,
): AppData {
  const target = dateSchema.parse(date);
  const parsed = note === null ? null : calendarNoteSchema.parse(note);
  const notes = { ...data.preferences.calendarNotes };
  if (parsed?.text) notes[target] = parsed;
  else delete notes[target];
  const calendarNotes = calendarNotesSchema.parse(notes);
  return { ...data, preferences: { ...data.preferences, calendarNotes } };
}
