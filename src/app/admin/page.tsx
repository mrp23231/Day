import { redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/admin-server";
import { AdminAccessProblem, AdminDashboard } from "@/features/admin/admin-dashboard";

export const metadata = { title: "Панель владельца", robots: { index: false, follow: false } };
export default async function AdminPage() {
  const access = await getAdminAccess({ readOnly: true });
  if (access.status === 503) return <AdminAccessProblem unavailable />;
  if (access.status !== 200 || !access.allowed) redirect("/settings#profile");
  return <AdminDashboard ownerId={access.userId} />;
}
