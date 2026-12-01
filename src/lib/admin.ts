import { z } from "zod";

const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const adminSnapshotSchema = z.object({
  accounts: count, newAccounts7d: count, photos: count, aiRequestsWindow: count,
  generatedAt: z.iso.datetime({ offset: true }),
}).refine(value => value.newAccounts7d <= value.accounts);
export const adminOverviewSchema = z.object({
  snapshot: adminSnapshotSchema,
  configuration: z.object({
    cloud: z.literal("connected"), chat: z.enum(["configured", "prepared-tips"]),
    food: z.enum(["configured", "unavailable"]), foodProvider: z.enum(["gemini", "openai", "unsupported"]),
  }),
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;
export type AdminFailure = { status: 401 | 403 | 503; error: "unauthorized" | "forbidden" | "unavailable" };
