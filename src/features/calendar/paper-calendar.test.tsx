// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { emptyData, type AppData } from "@/lib/domain";
import { PaperCalendarButton } from "./paper-calendar";

const state = vi.hoisted(() => ({ data: null as AppData | null, date: "2026-11-29", setDate: vi.fn(), ready: true, user: null as { id: string } | null, resetVersion: 0, storageFails: false }));
vi.mock("@/components/day-provider", () => ({ useDay: () => ({
  data: state.data, date: state.date, ready: state.ready, setDate: state.setDate, user: state.user, resetVersion: state.resetVersion,
  update: (change: (data: AppData) => AppData) => { if (state.storageFails) throw new Error("Storage full"); state.data = change(state.data!); },
}) }));
vi.mock("@/components/ui/tear-off-calendar", () => ({ TearOffCalendar: ({ onSelectDate, onNoteChange }: {
  onSelectDate: (date: string) => void;
  onNoteChange: (date: string, note: { text: string } | null) => void;
}) => <div>
  <button onClick={() => onSelectDate("2026-12-02")}>Select December2</button>
  <button onClick={() => onNoteChange("2026-12-02", { text: "Bring the sketchbook" })}>Save December note</button>
  <button onClick={() => onNoteChange("2026-12-02", null)}>Remove December note</button>
</div> }));

beforeEach(() => { state.data = emptyData(); state.date = "2026-11-29"; state.setDate.mockClear(); state.ready = true; state.user = null; state.resetVersion = 0; state.storageFails = false; });
afterEach(cleanup);

it("opens a lazy calendar and opens the selected day only after the plan action", async () => {
  const onOpenPlan = vi.fn();
  render(<PaperCalendarButton onOpenPlan={onOpenPlan} />);
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Бумажный календарь" }));
  fireEvent.click(await screen.findByRole("button", { name: "Select December2" }));
  expect(state.setDate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /Открыть план на 2 декабря/ }));
  expect(state.setDate).toHaveBeenCalledWith("2026-12-02");
  expect(onOpenPlan).toHaveBeenCalledWith("2026-12-02");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("saves and removes one note against the latest space without losing another date", async () => {
  render(<PaperCalendarButton />);
  fireEvent.click(screen.getByRole("button", { name: "Бумажный календарь" }));
  await screen.findByRole("button", { name: "Save December note" });
  state.data!.preferences.calendarNotes["2026-11-30"] = { text: "Already saved", color: "sky" };
  fireEvent.click(screen.getByRole("button", { name: "Save December note" }));
  expect(state.data!.preferences.calendarNotes["2026-12-02"].text).toBe("Bring the sketchbook");
  expect(state.data!.preferences.calendarNotes["2026-11-30"].text).toBe("Already saved");
  fireEvent.click(screen.getByRole("button", { name: "Remove December note" }));
  expect(state.data!.preferences.calendarNotes["2026-12-02"]).toBeUndefined();
  expect(state.data!.preferences.calendarNotes["2026-11-30"].text).toBe("Already saved");
});

it("waits for the user's space before opening an editable calendar", () => {
  state.ready = false;
  render(<PaperCalendarButton />);
  expect((screen.getByRole("button", { name: "Бумажный календарь" }) as HTMLButtonElement).disabled).toBe(true);
});

it("reports a failed save without losing existing entries", async () => {
  render(<PaperCalendarButton />);
  fireEvent.click(screen.getByRole("button", { name: "Бумажный календарь" }));
  state.storageFails = true;
  fireEvent.click(await screen.findByRole("button", { name: "Save December note" }));
  expect(screen.getByRole("alert").textContent).toContain("Не удалось сохранить заметку");
  expect(state.data!.preferences.calendarNotes["2026-12-02"]).toBeUndefined();
});

it("starts a fresh calendar session when the account changes", async () => {
  const { rerender } = render(<PaperCalendarButton />);
  fireEvent.click(screen.getByRole("button", { name: "Бумажный календарь" }));
  fireEvent.click(await screen.findByRole("button", { name: "Select December2" }));
  state.user = { id: "account-b" };
  state.date = "2027-01-01";
  state.data = emptyData();
  rerender(<PaperCalendarButton />);
  expect(screen.getByRole("button", { name: /Открыть план на 1 января/ })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Открыть план на 2 декабря/ })).toBeNull();
});
