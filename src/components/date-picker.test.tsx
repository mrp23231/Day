// @vitest-environment jsdom
import React, { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { dayKey, shiftDay } from "@/lib/domain";
import { I18nProvider } from "./i18n-provider";
import { DatePicker } from "./shared";

const { Context } = await vi.hoisted(async () => {
  const { createContext } = await import("react");
  return { Context: createContext<Record<string, unknown>>({}) };
});
vi.mock("./day-provider", async () => {
  const { useContext } = await import("react");
  return { useDay: () => useContext(Context) };
});
vi.mock("next/navigation", () => ({ usePathname: () => "/water" }));

function Harness({ initial = dayKey() }: { initial?: string }) {
  const [date, setDate] = useState(initial);
  return <Context.Provider value={{ date, setDate }}><DatePicker /><output aria-label="Выбранный день">{date}</output></Context.Provider>;
}
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("only offers a return to today while another day is selected", async () => {
  render(<Harness />);
  expect(screen.queryByRole("button", { name: "Вернуться к сегодня" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Предыдущий день" }));
  expect(screen.getByLabelText("Выбранный день").textContent).toBe(shiftDay(dayKey(), -1));
  expect(screen.getByRole("button", { name: "Вернуться к сегодня" })).toBeTruthy();
});

it("returns from a past day to today and keeps keyboard focus on the date field", async () => {
  render(<Harness initial={shiftDay(dayKey(), -10)} />);
  await userEvent.click(screen.getByRole("button", { name: "Вернуться к сегодня" }));
  const input = screen.getByLabelText("Выбрать дату") as HTMLInputElement;
  expect(input.value).toBe(dayKey());
  expect(screen.getByLabelText("Выбранный день").textContent).toBe(dayKey());
  expect(document.activeElement).toBe(input);
  expect(screen.queryByRole("button", { name: "Вернуться к сегодня" })).toBeNull();
});

it("preserves day navigation across a year boundary", async () => {
  render(<Harness initial="2026-12-31" />);
  await userEvent.click(screen.getByRole("button", { name: "Следующий день" }));
  expect(screen.getByLabelText("Выбранный день").textContent).toBe("2027-01-01");
  await userEvent.click(screen.getByRole("button", { name: "Предыдущий день" }));
  expect(screen.getByLabelText("Выбранный день").textContent).toBe("2026-12-31");
});

it("offers today after manual date selection without replacing an empty date with invalid state", () => {
  render(<Harness />);
  const input = screen.getByLabelText("Выбрать дату");
  fireEvent.change(input, { target: { value: "2027-02-28" } });
  expect(screen.getByRole("button", { name: "Вернуться к сегодня" })).toBeTruthy();
  fireEvent.change(input, { target: { value: "" } });
  expect(screen.getByLabelText("Выбранный день").textContent).toBe("2027-02-28");
});

it("updates the Today shortcut when a selected future day becomes today overnight", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-06T23:59:30"));
  render(<Harness initial="2026-12-07" />);
  expect(screen.getByRole("button", { name: "Вернуться к сегодня" })).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
  expect(screen.queryByRole("button", { name: "Вернуться к сегодня" })).toBeNull();
  expect(screen.getByLabelText("Выбранный день").textContent).toBe("2026-12-07");
});

it("refreshes the shortcut after returning to an app whose background timers were paused", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-06T23:00:00"));
  render(<Harness initial="2026-12-07" />);
  vi.setSystemTime(new Date("2026-12-07T08:00:00"));
  fireEvent.focus(window);
  expect(screen.queryByRole("button", { name: "Вернуться к сегодня" })).toBeNull();
});

it.each([
  ["en", "Today", "Return to today"],
  ["it", "Oggi", "Torna a oggi"],
] as const)("localizes the return control in %s", (locale, text, label) => {
  render(<I18nProvider locale={locale}><Harness initial="2026-12-01" /></I18nProvider>);
  expect(screen.getByRole("button", { name: label }).textContent).toBe(text);
});
