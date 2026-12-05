// @vitest-environment jsdom
import React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "./i18n-provider";
import { MobileNav } from "./mobile-nav";

let desktop: EventTarget & { matches: boolean; media: string };
beforeEach(() => {
  desktop = Object.assign(new EventTarget(), { matches: false, media: "(min-width: 761px)" });
  vi.stubGlobal("matchMedia", () => desktop);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function renderNav(pathname = "/nutrition", disabled = false, locale: "ru" | "en" | "it" = "ru") {
  let today = 0, added = 0;
  const content = (path: string) => <I18nProvider locale={locale}><div onClickCapture={event => {
    // Let the real link's component callback run; Next's actual navigation is
    // exercised in the browser, not JSDOM's unsupported location change.
    if ((event.target as Element).closest("a")) event.preventDefault();
  }}><main id="main-content" tabIndex={-1}>Day content</main><MobileNav pathname={path} disabled={disabled} onToday={() => today++} onAdd={() => added++}/></div></I18nProvider>;
  const view = render(content(pathname));
  return { reroute: (path: string) => view.rerender(content(path)), counts: () => ({ today, added }) };
}

describe("mobile section navigation", () => {
  it("opens all workspace routes with a truthful current section and closes with Escape", async () => {
    renderNav();
    const trigger = screen.getByRole("button", { name: "Открыть разделы" });
    await userEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Все разделы" });
    const expected = [["Сегодня", "/"], ["Планировщик", "/planner"], ["Питание", "/nutrition"], ["Вода", "/water"], ["Привычки", "/habits"], ["Мой прогресс", "/progress"], ["Day AI", "/assistant"], ["Настройки", "/settings"]];
    for (const [name, href] of expected) expect(within(dialog).getByRole("link", { name }).getAttribute("href")).toBe(href);
    expect(within(dialog).getByRole("link", { name: "Питание" }).getAttribute("aria-current")).toBe("page");
    expect(within(dialog).getAllByRole("link").filter(link => link.hasAttribute("aria-current"))).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("dismisses after a real section link is selected without creating a record", async () => {
    const view = renderNav();
    await userEvent.click(screen.getByRole("button", { name: "Открыть разделы" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Вода" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(view.counts()).toEqual({ today: 0, added: 0 });
  });

  it("resets the selected day from either Today link and preserves the primary Add action", async () => {
    const view = renderNav();
    await userEvent.click(screen.getByRole("link", { name: "Сегодня" }));
    await userEvent.click(screen.getByRole("button", { name: "Добавить задачу" }));
    await userEvent.click(screen.getByRole("button", { name: "Открыть разделы" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("link", { name: "Сегодня" }));
    expect(view.counts()).toEqual({ today: 2, added: 1 });
  });

  it("keeps Add disabled while the workspace is not ready", async () => {
    const view = renderNav("/", true);
    await userEvent.click(screen.getByRole("button", { name: "Добавить задачу" }));
    expect(view.counts().added).toBe(0);
  });

  it("discards an open sheet when the route changes independently", async () => {
    const view = renderNav();
    await userEvent.click(screen.getByRole("button", { name: "Открыть разделы" }));
    view.reroute("/water");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Открыть разделы" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("closes on a desktop transition and returns focus to the visible main content", async () => {
    renderNav();
    await userEvent.click(screen.getByRole("button", { name: "Открыть разделы" }));
    act(() => { desktop.matches = true; desktop.dispatchEvent(new Event("change")); });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("main")));
  });

  it.each([["en", "Open sections", "All sections", "Nutrition"], ["it", "Apri sezioni", "Tutte le sezioni", "Alimentazione"]] as const)("localizes the section dialog in %s", async (locale, trigger, title, food) => {
    renderNav("/nutrition", false, locale);
    fireEvent.click(screen.getByRole("button", { name: trigger }));
    const dialog = screen.getByRole("dialog", { name: title });
    expect(within(dialog).getByRole("link", { name: food }).getAttribute("href")).toBe("/nutrition");
  });
});
