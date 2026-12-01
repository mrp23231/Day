import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as access } from "@/app/api/admin/access/route";
import { GET as overview } from "@/app/api/admin/overview/route";

const mocks = vi.hoisted(() => ({ server: vi.fn(), user: vi.fn(), rpc: vi.fn() }));
vi.mock("./supabase/server", () => ({ serverSupabase: mocks.server }));
const snapshot = { accounts: 12, newAccounts7d: 3, photos: 8, aiRequestsWindow: 4, generatedAt: "2026-12-01T00:00:00+00:00" };

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", ""); vi.stubEnv("GEMINI_API_KEY", ""); vi.stubEnv("FOOD_AI_PROVIDER", "gemini");
  vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "");
  mocks.server.mockResolvedValue({ auth: { getUser: mocks.user }, rpc: mocks.rpc });
  mocks.user.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.rpc.mockImplementation(async (name: string) => ({ data: name === "day_admin_access" ? true : snapshot, error: null }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.resetAllMocks(); });

describe("owner API", () => {
  it("rejects guests before querying protected data", async () => {
    mocks.user.mockResolvedValue({ data: { user: null }, error: null });
    for (const get of [access, overview]) {
      const response = await get();
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "unauthorized" });
      expect(response.headers.get("Cache-Control")).toContain("no-store");
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("does not trust profile metadata for owner membership", async () => {
    mocks.user.mockResolvedValue({ data: { user: { id: "ordinary", user_metadata: { admin: true } } }, error: null });
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    const response = await access();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ allowed: false });
    expect(mocks.rpc).toHaveBeenCalledWith("day_admin_access");
  });
  it("denies direct overview calls when membership is absent or revoked", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "private detail" } });
    const response = await overview();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden" });
  });
  it("returns only validated aggregates and truthful configuration flags", async () => {
    vi.stubEnv("OPENAI_API_KEY", "server-only-model-key");
    vi.stubEnv("GEMINI_API_KEY", "server-only-photo-key");
    mocks.rpc.mockResolvedValue({ data: { ...snapshot, email: "must-not-be-returned", notes: "private" }, error: null });
    const response = await overview();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ snapshot, configuration: { cloud: "connected", chat: "configured", food: "configured", foodProvider: "gemini" } });
    expect(mocks.rpc).toHaveBeenCalledWith("day_admin_overview");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(response.headers.get("Vary")).toContain("Cookie");
  });
  it("identifies prepared tips and unavailable photo recognition without pretending the providers were tested", async () => {
    const response = await overview();
    expect((await response.json()).configuration).toEqual({ cloud: "connected", chat: "prepared-tips", food: "unavailable", foodProvider: "gemini" });
  });
  it.each([null, { ...snapshot, accounts: -1 }, { ...snapshot, photos: "8" }, { ...snapshot, generatedAt: "yesterday" }])("rejects malformed or unavailable protected results: %j", async data => {
    mocks.rpc.mockResolvedValue({ data, error: null });
    const response = await overview();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "unavailable" });
  });
  it("fails closed when the membership result is not a boolean", async () => {
    mocks.rpc.mockResolvedValue({ data: "true", error: null });
    expect((await access()).status).toBe(503);
  });
  it("bounds stalled account lookups", async () => {
    vi.useFakeTimers(); mocks.user.mockReturnValue(new Promise(() => {}));
    const pending = overview();
    await vi.advanceTimersByTimeAsync(15001);
    const response = await pending;
    expect(response.status).toBe(503);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("returns an unavailable status when cloud configuration is missing", async () => {
    mocks.server.mockResolvedValue(null);
    expect((await access()).status).toBe(503);
    expect(mocks.user).not.toHaveBeenCalled();
  });
});
