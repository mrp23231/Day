// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileNav } from "@/components/mobile-nav";
import { emptyData } from "@/lib/domain";
import { GlobalSearch } from "./global-search";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/day-provider", () => ({ useDay: () => ({
  data: emptyData(), date: "2026-12-04", setDate: vi.fn(), modal: null,
  openModal: vi.fn(), ready: true,
}) }));
beforeEach(() => vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: false })));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("global search shortcut", () => {
  it("keeps focus in Sections instead of opening a second modal", async () => {
    render(<><GlobalSearch /><MobileNav pathname="/settings" disabled={false} onToday={() => {}} onAdd={() => {}} /></>);
    const trigger = screen.getByRole("button", { name: "Открыть разделы" });
    await userEvent.click(trigger);
    const sections = screen.getByRole("dialog", { name: "Все разделы" });
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(screen.queryByRole("dialog", { name: "Поиск в Day" })).toBeNull();
    expect(sections.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("still opens and closes its own palette with Ctrl/Cmd K", async () => {
    render(<GlobalSearch />);
    const trigger = screen.getByRole("button", { name: "Поиск в Day" });
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(screen.getByRole("dialog", { name: "Поиск в Day" })).toBeTruthy();
    await userEvent.keyboard("{Meta>}k{/Meta}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });
});
