import { adminSnapshotSchema, type AdminFailure, type AdminOverview } from "./admin";
import { withNetworkDeadline } from "./network-deadline";
import { serverSupabase } from "./supabase/server";

const unavailable = (): AdminFailure => ({ status: 503, error: "unavailable" });
async function signedInClient(readOnly = false) {
  const client = await withNetworkDeadline(serverSupabase({ readOnly }));
  if (!client) return { failure: unavailable() };
  const { data, error } = await withNetworkDeadline(client.auth.getUser());
  if (error || !data.user) return { failure: { status: 401, error: "unauthorized" } as AdminFailure };
  return { client, userId: data.user.id };
}

export async function getAdminAccess(options: { readOnly?: boolean } = {}): Promise<AdminFailure | { status: 200; allowed: boolean; userId: string }> {
  try {
    const account = await signedInClient(options.readOnly);
    if (account.failure) return account.failure;
    const result = await withNetworkDeadline(account.client.rpc("day_admin_access"));
    if (result.error || typeof result.data !== "boolean") return unavailable();
    return { status: 200, allowed: result.data, userId: account.userId };
  } catch { return unavailable(); }
}

export async function getAdminOverview(): Promise<AdminFailure | { status: 200; overview: AdminOverview }> {
  try {
    const account = await signedInClient();
    if (account.failure) return account.failure;
    // The database checks current membership inside this RPC, including revocation.
    const result = await withNetworkDeadline(account.client.rpc("day_admin_overview"));
    if (result.error) return result.error.code === "42501" ? { status: 403, error: "forbidden" } : unavailable();
    const parsed = adminSnapshotSchema.safeParse(result.data);
    if (!parsed.success) return unavailable();
    const provider = process.env.FOOD_AI_PROVIDER?.trim() || "gemini";
    const foodProvider = provider === "gemini" || provider === "openai" ? provider : "unsupported";
    const model = process.env.GEMINI_FOOD_MODEL?.trim() || "gemini-3.1-flash-lite";
    const photoKey = foodProvider === "gemini" ? process.env.GEMINI_API_KEY?.trim() : foodProvider === "openai" ? process.env.OPENAI_API_KEY?.trim() : undefined;
    const foodConfigured = !!photoKey && (foodProvider !== "gemini" || /^[a-z0-9][a-z0-9.-]{0,99}$/i.test(model));
    return { status: 200, overview: { snapshot: parsed.data, configuration: {
      cloud: "connected", chat: process.env.OPENAI_API_KEY?.trim() ? "configured" : "prepared-tips",
      food: foodConfigured ? "configured" : "unavailable", foodProvider,
    } } };
  } catch { return unavailable(); }
}
