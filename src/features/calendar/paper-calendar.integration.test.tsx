// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { emptyData } from "@/lib/domain";
import { PaperCalendarButton } from "./paper-calendar";

const setDate = vi.fn();
vi.mock("@/components/day-provider", () => ({ useDay: () => ({ data: emptyData(), date: "2026-11-29", ready: true, user: null, resetVersion: 0, setDate, update: vi.fn() }) }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-04T12:00:00"));
  setDate.mockClear();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it("cancels a note with Escape before allowing the calendar dialog to close", async () => {
  render(<PaperCalendarButton />);
  fireEvent.click(screen.getByRole("button", { name: "Бумажный календарь" }));
  const grid = await screen.findByRole("grid");
  fireEvent.click(within(grid).getByRole("button", { name: /, 29 ноября 2026/ }));
  const input = screen.getByRole("textbox", { name: "Заметка" });
  fireEvent.change(input, { target: { value: "Draft to cancel" } });
  expect((screen.getByRole("button", { name: /Открыть план на/ }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(input, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeNull();
  expect(screen.queryByRole("textbox", { name: "Заметка" })).toBeNull();
  const day = within(screen.getByRole("grid")).getByRole("button", { name: /, 29 ноября 2026/ });
  expect(document.activeElement).toBe(day);
  fireEvent.keyDown(day, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("opens the same date that is selected after turning the month", async () => {
  render(<PaperCalendarButton />);
  fireEvent.click(screen.getByRole("button", { name: "Бумажный календарь" }));
  await screen.findByRole("grid");
  fireEvent.click(screen.getByRole("button", { name: "Оторвать лист месяца" }));
  expect(screen.getByRole("grid", { name: "декабрь 2026 г." })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Открыть план на 4 декабря" }));
  expect(setDate).toHaveBeenCalledWith("2026-12-04");
});

it("cancels the active note even when Escape is pressed on the dialog header", async () => {
  render(<PaperCalendarButton />);
  fireEvent.click(screen.getByRole("button", { name: "Бумажный календарь" }));
  const grid = await screen.findByRole("grid");
  fireEvent.click(within(grid).getByRole("button", { name: /, 29 ноября 2026/ }));
  const close = screen.getByRole("button", { name: "Закрыть" });
  close.focus();
  fireEvent.keyDown(close, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeNull();
  expect(screen.queryByRole("textbox", { name: "Заметка" })).toBeNull();
});
