import { beforeEach, expect, it, vi } from "vitest";
import AdminPage from "./page";
import { AdminAccessProblem, AdminDashboard } from "@/features/admin/admin-dashboard";

const mocks = vi.hoisted(() => ({ access: vi.fn() }));
vi.mock("@/lib/admin-server", () => ({ getAdminAccess: mocks.access }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));
beforeEach(() => mocks.access.mockReset());

it.each([{ status: 401 }, { status: 403 }, { status: 200, allowed: false }])("redirects a non-owner before rendering the dashboard: %j", async result => {
  mocks.access.mockResolvedValue(result);
  await expect(AdminPage()).rejects.toThrow("redirect:/settings#profile");
});
it("keeps database/auth outages distinct from denied owner access", async () => {
  mocks.access.mockResolvedValue({ status: 503, error: "unavailable" });
  const result = await AdminPage();
  expect(result.type).toBe(AdminAccessProblem);
  expect(result.props.unavailable).toBe(true);
});
it("renders only for the verified owner and uses read-only server cookies", async () => {
  mocks.access.mockResolvedValue({ status: 200, allowed: true, userId: "owner" });
  const result = await AdminPage();
  expect(result.type).toBe(AdminDashboard);
  expect(result.props.ownerId).toBe("owner");
  expect(mocks.access).toHaveBeenCalledWith({ readOnly: true });
});
