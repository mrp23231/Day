import { getAdminAccess } from "@/lib/admin-server";

export async function GET() {
  const result = await getAdminAccess();
  return Response.json(result.status === 200 ? { allowed: result.allowed } : { error: result.error }, {
    status: result.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
