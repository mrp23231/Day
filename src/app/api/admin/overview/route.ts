import { getAdminOverview } from "@/lib/admin-server";

export async function GET() {
  const result = await getAdminOverview();
  return Response.json(result.status === 200 ? result.overview : { error: result.error }, {
    status: result.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
