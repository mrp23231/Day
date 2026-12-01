// @vitest-environment jsdom
import React, { useLayoutEffect } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DayProvider, useDay } from "@/components/day-provider";
import { TaskRow } from "@/components/shared";
import { dayKey, emptyData, type AppData, type Task } from "@/lib/domain";
import type { NotifyOptions } from "@/lib/notifications";
import { Overview } from "@/features/today/overview";
import { Planner } from "@/features/planner/planner";

const external = vi.hoisted(() => ({
  listener: undefined as ((event: AuthChangeEvent, session: Session | null) => void) | undefined,
  notifications: [] as { message: string; options?: NotifyOptions }[],
}));
vi.mock("@/lib/supabase/client", () => ({ getSupabase: () => ({
  auth: { onAuthStateChange: (listener: typeof external.listener) => { external.listener = listener; return { data: { subscription: { unsubscribe() {} } } }; } },
  rpc: async () => ({ data: null, error: null }),
}) }));
vi.mock("@/features/appearance/use-appearance", () => ({ useAppearance: () => ({ resolvedTheme: "light", setTheme() {} }) }));
vi.mock("@/components/ui/balloons", () => ({ Balloons: () => null }));
vi.mock("@/components/ui/ding-toast", () => ({ default: () => null }));
vi.mock("@/features/focus/focus-provider", () => ({ FocusLauncher: () => <button>Фокус</button> }));
// Retain the callback even after dismissal: scope guards must protect it independently.
vi.mock("@/lib/notifications", () => ({ dismissNotifications() {}, showNotification: (message: string, options?: NotifyOptions) => external.notifications.push({ message, options }) }));

const original: Task = { id: "errand", title: "Забрать заказ", date: "2026-10-12", time: "12:00", description: "Номер заказа 42", category: "Личное", priority: "normal", repeat: "none", completedDates: ["2026-10-10"] };
let current: ReturnType<typeof useDay>;
type Surface = "today" | "planner";
function Probe({ surface }: { surface?: Surface }) {
  const day = useDay();
  useLayoutEffect(() => { current = day; }, [day]);
  const task = day.data.tasks.find(item => item.id === original.id);
  if (surface === "today") return <Overview />;
  if (surface === "planner") return <Planner />;
  return task ? <TaskRow task={task} occurrenceDate={task.date} /> : null;
}
function start(task: Task = original, surface?: Surface) {
  const data = { ...emptyData(), tasks: [task] };
  localStorage.setItem("day-data-v1", JSON.stringify(data));
  render(<DayProvider><Probe surface={surface} /></DayProvider>);
}
const stored = () => JSON.parse(localStorage.getItem("day-data-v1")!) as AppData;
const undo = () => external.notifications.findLast(item => item.options?.action)?.options?.action?.onClick;
beforeEach(() => { localStorage.clear(); external.notifications = []; external.listener = undefined; });
afterEach(cleanup);

describe("daily task actions", () => {
  it.each(["move", "completion"] as const)("can retry %s Undo after a durable write fails without losing later edits", async action => {
    start();
    if (action === "move") act(() => { current.rescheduleTask(original.id, original.date, "2027-02-28"); });
    else await userEvent.click(screen.getByRole("checkbox"));
    const revert = undo()!;
    act(() => current.update(data => ({ ...data, tasks: data.tasks.map(task => ({ ...task, title: "Уточнённая задача" })) })));
    const before = current.data;
    const saved = stored();
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    try {
      act(() => { expect(() => revert()).toThrow("Не хватает места"); });
      expect(current.data).toEqual(before);
      expect(stored()).toEqual(saved);
    } finally { write.mockRestore(); }
    act(() => { void revert(); });
    expect(stored().tasks[0]).toEqual({ ...original, title: "Уточнённая задача" });
    act(() => current.update(data => ({ ...data, tasks: data.tasks.map(task => ({ ...task, date: "2027-03-04" })) })));
    const newer = current.data;
    act(() => { void revert(); });
    expect(current.data).toEqual(newer);
  });

  it("closes task actions with Escape and keeps keyboard focus on their control", async () => {
    start();
    const opener = screen.getByRole("button", { name: "Перенести: Забрать заказ" });
    await userEvent.click(opener);
    expect(screen.getByRole("group", { name: "Перенос задачи" })).toBeTruthy();
    await userEvent.tab();
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe("На завтра");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Перенос задачи" })).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(opener.getAttribute("aria-expanded")).toBe("false");
  });
  it.each(["today", "planner"] as const)("keeps keyboard focus in the %s plan after the rescheduled row disappears", async surface => {
    start({ ...original, date: dayKey() }, surface);
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "На завтра" }));
    expect(screen.queryByRole("checkbox", { name: "Выполнить: Забрать заказ" })).toBeNull();
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    expect(document.activeElement?.textContent).toContain(surface === "today" ? "План на день" : "выполнено");
  });

  it("returns focus to the plan after its date dialog and opener both unmount", async () => {
    start({ ...original, date: dayKey() }, "today");
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "Выбрать дату" }));
    fireEvent.change(screen.getByLabelText("Новая дата задачи"), { target: { value: "2027-02-28" } });
    await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "План на день" })));
  });
  it("moves to tomorrow and one-shot Undo preserves later task edits and unrelated records", async () => {
    start();
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "На завтра" }));
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    expect(stored().tasks[0]).toEqual({ ...original, date: dayKey(tomorrow) });
    const revert = undo(); expect(revert).toBeTypeOf("function");
    act(() => current.update(data => ({ ...data, tasks: [...data.tasks.map(task => ({ ...task, title: "Новое название" })), { ...original, id: "new", title: "Новое дело" }], preferences: { ...data.preferences, name: "Новое имя" } })));
    act(() => { void revert!(); });
    expect(stored().tasks[0]).toEqual({ ...original, title: "Новое название" });
    expect(stored().tasks[1].title).toBe("Новое дело");
    expect(stored().preferences.name).toBe("Новое имя");
    act(() => current.update(data => ({ ...data, tasks: data.tasks.map(task => task.id === original.id ? { ...task, date: "2027-01-03" } : task) })));
    act(() => { void revert!(); });
    expect(stored().tasks[0].date).toBe("2027-01-03");
  });

  it("validates a chosen date and saves only after explicit confirmation", async () => {
    start();
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "Выбрать дату" }));
    const input = screen.getByLabelText("Новая дата задачи");
    fireEvent.change(input, { target: { value: "2027-02-30" } });
    await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
    expect(screen.getByRole("alert").textContent).toContain("Выберите корректную дату");
    expect(stored().tasks[0].date).toBe("2026-10-12");
    fireEvent.change(input, { target: { value: "2027-02-28" } });
    expect(stored().tasks[0].date).toBe("2026-10-12");
    await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
    expect(stored().tasks[0].date).toBe("2027-02-28");
  });

  it("retains the chosen date and editor when persistence rejects the move", async () => {
    start();
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "Выбрать дату" }));
    fireEvent.change(screen.getByLabelText("Новая дата задачи"), { target: { value: "2027-02-28" } });
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
    try {
      await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
      expect(screen.queryByRole("dialog")).not.toBeNull();
      expect((screen.getByLabelText("Новая дата задачи") as HTMLInputElement).value).toBe("2027-02-28");
      expect(screen.getByRole("alert").textContent).toContain("Не удалось перенести задачу");
      expect(stored().tasks[0].date).toBe(original.date);
    } finally { write.mockRestore(); }
  });

  it("keeps completion history when the chosen date was already completed", async () => {
    start();
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "Выбрать дату" }));
    fireEvent.change(screen.getByLabelText("Новая дата задачи"), { target: { value: "2026-10-10" } });
    await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
    expect(stored().tasks[0]).toEqual(original);
    expect(screen.queryByRole("dialog")).not.toBeNull();
    expect(external.notifications.at(-1)?.options?.description).toContain("уже отмечена выполненной");
  });

  it("does not overwrite a newer schedule or use old Undo after the task is completed", async () => {
    start();
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "Выбрать дату" }));
    fireEvent.change(screen.getByLabelText("Новая дата задачи"), { target: { value: "2027-02-28" } });
    act(() => current.update(data => ({ ...data, tasks: data.tasks.map(task => ({ ...task, date: "2027-03-04" })) })));
    await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
    expect(stored().tasks[0].date).toBe("2027-03-04");
    await userEvent.click(screen.getByRole("button", { name: "Отмена" }));
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "На завтра" }));
    const revert = undo()!;
    await userEvent.click(screen.getByRole("checkbox"));
    const before = stored().tasks[0];
    act(() => { void revert(); });
    expect(stored().tasks[0]).toEqual(before);
  });

  it("routes repeating task schedule changes to the series editor without moving history", async () => {
    start({ ...original, repeat: "weekly", excludedDates: ["2026-10-19"] });
    const before = stored();
    const opener = screen.getByRole("button", { name: "Перенести: Забрать заказ" });
    expect(opener.getAttribute("aria-haspopup")).toBe("dialog");
    expect(opener.getAttribute("aria-controls")).toBeNull();
    await userEvent.click(opener);
    expect(screen.getByRole("dialog").textContent).toContain("всю серию");
    await userEvent.click(screen.getByRole("button", { name: "Изменить серию" }));
    expect(current.modal).toEqual({ type: "task", item: before.tasks[0] });
    expect(stored()).toEqual(before);
  });

  it.each(["account", "reset"])("keeps a retained Undo from the previous %s out of the next space", async boundary => {
    start();
    await userEvent.click(screen.getByRole("button", { name: "Перенести: Забрать заказ" }));
    await userEvent.click(screen.getByRole("button", { name: "На завтра" }));
    const revert = undo()!;
    if (boundary === "account") {
      localStorage.setItem("day-user-other", JSON.stringify({ ...emptyData(), tasks: [{ ...original, date: "2027-06-01" }] }));
      act(() => external.listener!("SIGNED_IN", { user: { id: "other" } } as Session));
    } else {
      act(() => current.resetData());
      act(() => current.update(data => ({ ...data, tasks: [{ ...original, date: "2027-06-01" }] })));
    }
    const before = current.data;
    act(() => { void revert(); });
    expect(current.data).toEqual(before);
  });

  it("offers scoped completion Undo without losing subsequent data or reviving an obsolete toggle", async () => {
    start();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(stored().tasks[0].completedDates).toEqual(["2026-10-10", "2026-10-12"]);
    const firstUndo = undo(); expect(firstUndo).toBeTypeOf("function");
    act(() => current.update(data => ({ ...data, tasks: data.tasks.map(task => ({ ...task, title: "Новое название" })) })));
    act(() => { void firstUndo!(); });
    expect(stored().tasks[0]).toEqual({ ...original, title: "Новое название" });
    await userEvent.click(screen.getByRole("checkbox"));
    const oldUndo = undo()!;
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("checkbox"));
    const before = stored();
    act(() => { void oldUndo(); });
    expect(stored()).toEqual(before);
  });

  it("keeps vertical scroll and long holds separate from a short horizontal touch reveal", () => {
    start();
    const title = screen.getByRole("button", { name: /Забрать заказЛичное/ });
    const touch = (x: number, y: number) => ({ touches: [{ clientX: x, clientY: y, identifier: 1 }] });
    fireEvent.touchStart(title, touch(160, 60));
    const vertical = new TouchEvent("touchmove", { bubbles: true, cancelable: true, touches: [{ clientX: 120, clientY: 110 }] as unknown as Touch[] });
    fireEvent(title, vertical);
    fireEvent.touchEnd(title);
    expect(vertical.defaultPrevented).toBe(false);
    expect(screen.queryByRole("button", { name: "На завтра" })).toBeNull();
    const clock = vi.spyOn(performance, "now").mockReturnValue(0);
    try {
      fireEvent.touchStart(title, touch(160, 60));
      clock.mockReturnValue(500);
      fireEvent.touchMove(title, touch(105, 62));
      fireEvent.touchEnd(title);
      expect(screen.queryByRole("button", { name: "На завтра" })).toBeNull();
    } finally { clock.mockRestore(); }
    fireEvent.touchStart(title, touch(160, 60));
    fireEvent.touchMove(title, touch(105, 62));
    fireEvent.touchEnd(title);
    expect(screen.getByRole("button", { name: "На завтра" })).toBeTruthy();
    fireEvent.click(title);
    expect(current.modal).toBeNull();
  });
});
