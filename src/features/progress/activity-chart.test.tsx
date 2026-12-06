// @vitest-environment jsdom
import React, { type ReactElement } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { emptyData, type AppData } from "@/lib/domain";
import { I18nProvider } from "@/components/i18n-provider";
import { ActivityChart, type Metric } from "./activity-chart";

let data: AppData;
vi.mock("@/components/day-provider", () => ({ useDay: () => ({ data, date: "2026-11-20" }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/progress" }));
// JSDOM has no layout. Keep the real chart, axes, paths and dots; only supply its dimensions.
vi.mock("recharts", async (importOriginal) => ({
  ...await importOriginal<typeof import("recharts")>(),
  ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
    React.cloneElement(children, { width: 600, height: 240 }),
}));

beforeEach(() => { data = emptyData(); });
afterEach(cleanup);

function addFood(date: string, calories = 120) {
  data.foods.push({ id: date, name: "Запись", date, meal: "lunch", grams: 100, calories, protein: 0, fat: 0, carbs: 0, favorite: false });
}

it("keeps closed-day completions when tasks have moved or disappeared", () => {
  data.reviews = [{ date: "2026-11-20", closedAt: "2026-11-20T20:00:00Z", updatedAt: "2026-11-20T20:00:00Z", mood: "steady", note: "", snapshot: { tasks: { completed: 2, total: 3 }, completedTasks: [{ id: "one", title: "One" }, { id: "two", title: "Two" }], habits: { completed: 0, total: 0 }, water: { amount: 0, goal: 2000 }, food: { calories: 0, entries: 0 } } }];
  render(<ActivityChart metric="tasks" days={1} />);
  expect(screen.getByRole("img", { name: "Выполнено задач. 20.11: 2" })).toBeTruthy();
  expect(screen.queryByText("Здесь появится ваш прогресс")).toBeNull();
});

it("distinguishes missing water logs from recorded amounts", () => {
  data.water.push({ id: "water", date: "2026-11-20", time: "12:00", amount: 250 });
  render(<ActivityChart metric="water" days={3} />);
  expect(screen.getByRole("img", { name: "Вода, мл. 18.11: Нет записей; 19.11: Нет записей; 20.11: 250" })).toBeTruthy();
  expect(document.querySelectorAll(".recharts-bar-rectangle")).toHaveLength(1);
});

it.each<Metric>(["calories", "protein", "fat", "carbs"])("keeps a recorded zero distinct from a missing %s entry", (metric) => {
  addFood("2026-11-20", 0);
  render(<ActivityChart metric={metric} days={2} />);
  expect(screen.getByRole("img").getAttribute("aria-label")).toContain("19.11: Нет записей; 20.11: 0");
});

it("shows isolated food entries as dots and leaves a visible gap between them", () => {
  addFood("2026-11-18", 120);
  addFood("2026-11-20", 180);
  const { container } = render(<ActivityChart metric="calories" days={3} />);
  expect(container.querySelectorAll("circle.recharts-area-dot")).toHaveLength(2);
  const curve = container.querySelector("path.recharts-area-curve");
  expect(curve?.getAttribute("d")?.match(/M/g)).toHaveLength(2);
});

it("keeps a single-day food entry visible", () => {
  addFood("2026-11-20");
  const { container } = render(<ActivityChart metric="calories" days={1} />);
  expect(container.querySelectorAll("circle.recharts-area-dot")).toHaveLength(1);
});

it.each(["water", "calories"] as const)("shows the empty state for a period with no %s records", (metric) => {
  addFood("2026-11-01");
  data.water.push({ id: "old-water", date: "2026-11-01", time: "12:00", amount: 250 });
  render(<ActivityChart metric={metric} days={7} />);
  expect(screen.getByText("Здесь появится ваш прогресс")).toBeTruthy();
  expect(screen.queryByRole("img")).toBeNull();
});

it("keeps unchecked habit days at zero", () => {
  data.habits.push({ id: "read", name: "Читать", icon: "book", days: [0, 1, 2, 3, 4, 5, 6], completions: ["2026-11-19"] });
  render(<ActivityChart metric="habits" days={2} />);
  expect(screen.getByRole("img", { name: "Отмечено привычек. 19.11: 1; 20.11: 0" })).toBeTruthy();
});

it.each([
  ["en", "No entries"],
  ["it", "Nessuna registrazione"],
] as const)("localizes missing entries in %s", (locale, missing) => {
  addFood("2026-11-20");
  render(<I18nProvider locale={locale}><ActivityChart metric="calories" days={2} /></I18nProvider>);
  expect(screen.getByRole("img").getAttribute("aria-label")).toContain(missing);
});
