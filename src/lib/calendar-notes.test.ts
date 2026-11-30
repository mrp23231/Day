import { describe, expect, it } from "vitest";
import { emptyData, preferencesSchema, readSavedData, shiftDay } from "./domain";
import { setCalendarNote } from "./calendar-notes";

describe("calendar note persistence", () => {
  it("loads older local records with an empty note map", () => {
    const legacy = JSON.parse(JSON.stringify(emptyData()));
    delete legacy.preferences.calendarNotes;
    expect(readSavedData(JSON.stringify(legacy)).preferences.calendarNotes).toEqual({});
  });

  it("gives each new space its own empty note map", () => {
    const first = emptyData();
    const second = emptyData();
    expect(first.preferences.calendarNotes).toEqual({});
    expect(second.preferences.calendarNotes).toEqual({});
    expect(first.preferences.calendarNotes).not.toBe(second.preferences.calendarNotes);
  });

  it("normalizes saved text and defaults the note color", () => {
    const parsed = preferencesSchema.parse({
      ...emptyData().preferences,
      calendarNotes: { "2026-11-29": { text: "  Встреча после обеда  " } },
    });
    expect(parsed.calendarNotes).toEqual({ "2026-11-29": { text: "Встреча после обеда", color: "yellow" } });
  });

  it.each(["2026-02-30", "2026-2-01", "tomorrow"])("rejects an invalid note date %s", date => {
    expect(preferencesSchema.safeParse({
      ...emptyData().preferences,
      calendarNotes: { [date]: { text: "План" } },
    }).success).toBe(false);
  });

  it("accepts 84 trimmed characters and rejects a longer saved note", () => {
    const preferences = { ...emptyData().preferences, calendarNotes: { "2026-11-29": { text: ` ${"я".repeat(84)} ` } } };
    expect(preferencesSchema.parse(preferences).calendarNotes["2026-11-29"].text).toHaveLength(84);
    expect(preferencesSchema.safeParse({
      ...preferences,
      calendarNotes: { "2026-11-29": { text: "я".repeat(85) } },
    }).success).toBe(false);
  });

  it("preserves the four supported colors and rejects an unknown color", () => {
    for (const color of ["yellow", "pink", "mint", "sky"]) {
      expect(preferencesSchema.parse({
        ...emptyData().preferences,
        calendarNotes: { "2026-11-29": { text: "План", color } },
      }).calendarNotes["2026-11-29"].color).toBe(color);
    }
    expect(preferencesSchema.safeParse({
      ...emptyData().preferences,
      calendarNotes: { "2026-11-29": { text: "План", color: "purple" } },
    }).success).toBe(false);
  });

  it("bounds the stored map without rejecting a full 3660-day calendar", () => {
    const notes = Object.fromEntries(Array.from({ length: 3660 }, (_, index) => [shiftDay("2020-01-01", index), { text: "План" }]));
    expect(Object.keys(preferencesSchema.parse({ ...emptyData().preferences, calendarNotes: notes }).calendarNotes)).toHaveLength(3660);
    expect(preferencesSchema.safeParse({
      ...emptyData().preferences,
      calendarNotes: { ...notes, "2040-01-01": { text: "Ещё одна заметка" } },
    }).success).toBe(false);
  });
});

describe("setCalendarNote", () => {
  it("patches one date against the latest data without reverting other edits", () => {
    const latest = emptyData();
    latest.preferences.name = "Новое имя";
    latest.preferences.language = "it";
    latest.preferences.calendarNotes = {
      "2026-11-29": { text: "Прежний текст", color: "pink" },
      "2026-12-01": { text: "Сохранено в другом окне", color: "sky" },
    };
    latest.water = [{ id: "water-new", date: "2026-11-29", time: "12:00", amount: 250 }];
    const before = JSON.stringify(latest);
    const result = setCalendarNote(latest, "2026-11-29", { text: "  Новый текст  ", color: "mint" });

    expect(result.preferences.calendarNotes).toEqual({
      "2026-11-29": { text: "Новый текст", color: "mint" },
      "2026-12-01": { text: "Сохранено в другом окне", color: "sky" },
    });
    expect(result.preferences.name).toBe("Новое имя");
    expect(result.preferences.language).toBe("it");
    expect(result.water).toBe(latest.water);
    expect(JSON.stringify(latest)).toBe(before);
  });

  it("keeps sequential saves to different dates and serializes their default color", () => {
    const first = setCalendarNote(emptyData(), "2026-11-29", { text: "Первый день" });
    const second = setCalendarNote(first, "2026-11-30", { text: "  Второй день  ", color: "pink" });
    expect(readSavedData(JSON.stringify(second)).preferences.calendarNotes).toEqual({
      "2026-11-29": { text: "Первый день", color: "yellow" },
      "2026-11-30": { text: "Второй день", color: "pink" },
    });
    expect(first.preferences.calendarNotes).toEqual({ "2026-11-29": { text: "Первый день", color: "yellow" } });
  });

  it.each([null, { text: "" }, { text: " \n\t " }])("removes only the selected date for %j", note => {
    const data = emptyData();
    data.preferences.calendarNotes = {
      "2026-11-29": { text: "Удалить", color: "mint" },
      "2026-11-30": { text: "Оставить", color: "sky" },
    };
    const result = setCalendarNote(data, "2026-11-29", note);
    expect(result.preferences.calendarNotes).toEqual({ "2026-11-30": { text: "Оставить", color: "sky" } });
    expect(data.preferences.calendarNotes["2026-11-29"].text).toBe("Удалить");
  });

  it("rejects invalid dates even for deletion and leaves the source unchanged", () => {
    const data = emptyData();
    expect(() => setCalendarNote(data, "2026-02-30", null)).toThrow();
    expect(() => setCalendarNote(data, "tomorrow", { text: "План" })).toThrow();
    expect(data.preferences.calendarNotes).toEqual({});
  });

  it("does not replace a valid note with an overlong edit", () => {
    const data = emptyData();
    data.preferences.calendarNotes = { "2026-11-29": { text: "Оставить", color: "yellow" } };
    expect(() => setCalendarNote(data, "2026-11-29", { text: "я".repeat(85) })).toThrow();
    expect(data.preferences.calendarNotes).toEqual({ "2026-11-29": { text: "Оставить", color: "yellow" } });
  });

  it("can edit or remove a full map but cannot append beyond its limit", () => {
    const data = emptyData();
    data.preferences.calendarNotes = Object.fromEntries(Array.from({ length: 3660 }, (_, index) => [shiftDay("2020-01-01", index), { text: "План", color: "yellow" as const }]));
    expect(() => setCalendarNote(data, "2040-01-01", { text: "Ещё одна заметка" })).toThrow();
    const edited = setCalendarNote(data, "2020-01-01", { text: "Изменено", color: "pink" });
    expect(edited.preferences.calendarNotes["2020-01-01"]).toEqual({ text: "Изменено", color: "pink" });
    expect(Object.keys(edited.preferences.calendarNotes)).toHaveLength(3660);
    expect(Object.keys(setCalendarNote(edited, "2020-01-01", null).preferences.calendarNotes)).toHaveLength(3659);
  });
});
