// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/components/i18n-provider";
import { TearOffCalendar, type CalendarNotes, type TearOffCalendarProps } from "./tear-off-calendar";

const today = new Date(2026, 10, 15, 12);
function Calendar(props: Partial<TearOffCalendarProps> = {}) {
  return <TearOffCalendar today={today} defaultMonth={today} {...props} />;
}
const dayButton = (name: RegExp) => within(screen.getByRole("grid")).getByRole("button", { name });
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("paper calendar", () => {
  it("keeps the note editor open when its selected date is controlled by the parent", () => {
    function ControlledCalendar() {
      const [selectedDate, onSelectDate] = useState("2026-11-15");
      return Calendar({ selectedDate, onSelectDate });
    }
    render(<ControlledCalendar />);
    fireEvent.click(dayButton(/16 ноября 2026/));
    expect(screen.getByRole("textbox", { name: "Заметка" })).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Заметка" }), { target: { value: "Remember this" } });
    fireEvent.click(screen.getByRole("button", { name: "Сохранить заметку" }));
    expect(dayButton(/16 ноября 2026.*Remember this/)).toBeTruthy();
  });

  it("retains the draft when persistence rejects a save", () => {
    const change = vi.fn(() => false);
    render(Calendar({ onNoteChange: change }));
    fireEvent.click(dayButton(/15 ноября 2026/));
    fireEvent.change(screen.getByRole("textbox", { name: "Заметка" }), { target: { value: "Keep my draft" } });
    fireEvent.click(screen.getByRole("button", { name: "Сохранить заметку" }));
    expect((screen.getByRole("textbox", { name: "Заметка" }) as HTMLTextAreaElement).value).toBe("Keep my draft");
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
    expect(dayButton(/15 ноября 2026/).getAttribute("aria-label")).not.toContain("Keep my draft");
  });

  it("saves a trimmed note to one date, without replacing the bulk map", () => {
    const bulk = vi.fn();
    const change = vi.fn();
    function SavedCalendar() {
      const [notes, setNotes] = useState<CalendarNotes>({ "2026-11-16": { text: "Other day" } });
      return Calendar({ notes, onNotesChange: bulk, onNoteChange: (date, note) => {
        change(date, note);
        setNotes(current => ({ ...current, ...(note ? { [date]: note } : {}) }));
      } });
    }
    render(<SavedCalendar />);
    fireEvent.click(dayButton(/15 ноября 2026/));
    fireEvent.change(screen.getByRole("textbox", { name: "Заметка" }), { target: { value: "  Call home  " } });
    fireEvent.click(screen.getByRole("button", { name: "Сохранить заметку" }));
    expect(change).toHaveBeenCalledWith("2026-11-15", { text: "Call home", color: "yellow" });
    expect(bulk).not.toHaveBeenCalled();
    expect(dayButton(/15 ноября 2026.*Call home/)).toBeTruthy();
    expect(dayButton(/16 ноября 2026.*Other day/)).toBeTruthy();
  });

  it("cancels an edit and removes an existing note when Delete and Save are pressed rapidly", () => {
    const change = vi.fn();
    render(Calendar({ defaultNotes: { "2026-11-15": { text: "Keep me", color: "sky" } }, onNoteChange: change }));
    fireEvent.click(dayButton(/15 ноября 2026/));
    fireEvent.change(screen.getByRole("textbox", { name: "Заметка" }), { target: { value: "Discard me" } });
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(dayButton(/15 ноября 2026.*Keep me/));
    fireEvent.click(screen.getByRole("button", { name: "Удалить заметку" }));
    fireEvent.click(screen.getByRole("button", { name: "Сохранить заметку" }));
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith("2026-11-15", null);
    expect(dayButton(/15 ноября 2026/).getAttribute("aria-label")).not.toContain("Keep me");
  });

  it("changes months immediately with reduced motion across the year boundary", () => {
    const month = vi.fn();
    const tear = vi.fn();
    render(Calendar({ defaultMonth: new Date(2026, 11, 1), onMonthChange: month, onTear: tear }));
    fireEvent.click(screen.getByRole("button", { name: "Оторвать лист месяца" }));
    expect(screen.getByRole("grid", { name: "январь 2027 г." })).toBeTruthy();
    expect(month).toHaveBeenLastCalledWith(new Date(2027, 0, 1));
    expect(tear).toHaveBeenCalledWith(new Date(2026, 11, 1));
    fireEvent.click(screen.getByRole("button", { name: "Предыдущий месяц" }));
    expect(screen.getByRole("grid", { name: "декабрь 2026 г." })).toBeTruthy();
  });

  it("stops an active tear when reduced motion is enabled and stays idle before interaction", () => {
    const listeners = new Set<() => void>();
    const query = { matches: false, addEventListener: (_event: string, listener: () => void) => listeners.add(listener), removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener) };
    vi.stubGlobal("matchMedia", vi.fn(() => query));
    const frame = vi.fn(() => 1);
    const cancel = vi.fn();
    vi.stubGlobal("requestAnimationFrame", frame);
    vi.stubGlobal("cancelAnimationFrame", cancel);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(450);
    render(Calendar());
    expect(frame).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Оторвать лист месяца" }));
    expect(frame).toHaveBeenCalled();
    expect(screen.getByRole("grid", { name: "ноябрь 2026 г." })).toBeTruthy();
    act(() => { query.matches = true; listeners.forEach(listener => listener()); });
    expect(screen.getByRole("grid", { name: "декабрь 2026 г." })).toBeTruthy();
    expect(cancel).toHaveBeenCalledWith(1);
  });

  it("supports keyboard selection across months and responds to changed today props", () => {
    const select = vi.fn();
    const { rerender } = render(Calendar({ onSelectDate: select }));
    const last = screen.getByRole("button", { name: /30 ноября 2026/ });
    last.focus();
    fireEvent.keyDown(last, { key: "ArrowRight" });
    const december = screen.getByRole("button", { name: /, 1 декабря 2026/ });
    expect(document.activeElement).toBe(december);
    fireEvent.keyDown(december, { key: "End" });
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/6 декабря 2026/);
    fireEvent.click(december);
    expect(select).toHaveBeenCalledWith("2026-12-01");
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Заметка" }), { key: "Escape" });
    rerender(Calendar({ today: new Date(2026, 11, 2), onSelectDate: select }));
    expect(screen.getByRole("button", { name: /, 2 декабря 2026/ }).getAttribute("aria-current")).toBe("date");
  });

  it.each([
    ["en", "Note", "Save note", "Tear off this month", "Pin a note"],
    ["it", "Nota", "Salva nota", "Strappa il foglio del mese", "Aggiungi una nota"],
  ] as const)("localizes the editor in %s and limits pasted notes", (locale, label, save, next, pin) => {
    const change = vi.fn();
    render(<I18nProvider locale={locale}>{Calendar({ onNoteChange: change })}</I18nProvider>);
    expect(screen.getByRole("button", { name: next })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: pin }));
    fireEvent.change(screen.getByRole("textbox", { name: label }), { target: { value: "a".repeat(100) } });
    fireEvent.click(screen.getByRole("button", { name: save }));
    expect(change).toHaveBeenCalledWith("2026-11-15", { text: "a".repeat(84), color: "yellow" });
  });
});
