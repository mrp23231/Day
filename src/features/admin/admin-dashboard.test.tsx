// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminDashboard } from "./admin-dashboard";
import { AdminEntry } from "./admin-entry";

const mocks = vi.hoisted(() => ({ day: vi.fn(), fetch: vi.fn() }));
vi.mock("@/components/day-provider", () => ({ useDay: mocks.day }));
const body = { snapshot: { accounts: 12, newAccounts7d: 3, photos: 8, aiRequestsWindow: 4, generatedAt: "2026-12-01T00:00:00Z" }, configuration: { cloud: "connected", chat: "prepared-tips", food: "unavailable", foodProvider: "gemini" } };
const context = { user: { id: "owner" }, ready: true, authReady: true, resetVersion: 0 };
beforeEach(() => {
  mocks.day.mockReturnValue(context);
  mocks.fetch.mockResolvedValue(new Response(JSON.stringify(body)));
  vi.stubGlobal("fetch", mocks.fetch);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

describe("owner overview", () => {
  it("loads actual counters and distinguishes prepared tips from a connected model", async () => {
    render(<AdminDashboard ownerId="owner" />);
    expect((await screen.findByRole("article", { name: "Всего аккаунтов" })).textContent).toContain("12");
    expect(screen.getByText("Готовые советы")).toBeTruthy();
    expect(screen.getByText("Не настроено")).toBeTruthy();
    expect(mocks.fetch).toHaveBeenCalledWith("/api/admin/overview", expect.objectContaining({ cache: "no-store" }));
  });
  it("clears old counters when a refresh reports revoked membership", async () => {
    const user = userEvent.setup();
    render(<AdminDashboard ownerId="owner" />);
    await screen.findByRole("article", { name: "Всего аккаунтов" });
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ error: "forbidden" }), { status: 403 }));
    await user.click(screen.getByRole("button", { name: "Обновить обзор" }));
    await screen.findByText("Доступ только владельцу Day.");
    expect(screen.queryByText("12")).toBeNull();
  });
  it("does not reveal a late response after switching to a different account", async () => {
    let resolve!: (response: Response) => void;
    mocks.fetch.mockReturnValueOnce(new Promise<Response>(done => { resolve = done; }));
    const view = render(<AdminDashboard ownerId="owner" />);
    await waitFor(() => expect(mocks.fetch).toHaveBeenCalledTimes(1));
    mocks.day.mockReturnValue({ ...context, user: { id: "different" } });
    view.rerender(<AdminDashboard ownerId="owner" />);
    await act(async () => { resolve(new Response(JSON.stringify(body))); });
    expect(screen.queryByText("12")).toBeNull();
    expect(screen.getByText("Доступ только владельцу Day.")).toBeTruthy();
  });
  it("shows an error instead of invented zero counters on invalid data", async () => {
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ snapshot: { accounts: 0 } })));
    render(<AdminDashboard ownerId="owner" />);
    await screen.findByRole("alert");
    expect(screen.queryByText("Всего аккаунтов")).toBeNull();
  });
  it("reveals the entry only when the server confirms current membership", async () => {
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ allowed: false })));
    const view = render(<AdminEntry />);
    await waitFor(() => expect(mocks.fetch).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("link", { name: /Панель владельца/ })).toBeNull();
    mocks.day.mockReturnValue({ ...context, resetVersion: 1 });
    mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify({ allowed: true })));
    view.rerender(<AdminEntry />);
    expect(await screen.findByRole("link", { name: /Панель владельца/ })).toBeTruthy();
  });
});
