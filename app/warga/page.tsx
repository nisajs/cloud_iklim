export const instant = false;

import DashboardWarga from "@/components/dashboard-warga";
import { requireRole } from "@/lib/session";

export default async function WargaPage() {
  const user = await requireRole("warga");
  return <DashboardWarga nama={user.name} userId={user.id} />;
}
