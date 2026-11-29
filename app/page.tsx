export const instant = false;

import DashboardPetugas from "@/components/dashboard-petugas";
import { requireRole } from "@/lib/session";

export default async function PetugasPage() {
  await requireRole("petugas");
  return <DashboardPetugas />;
}
