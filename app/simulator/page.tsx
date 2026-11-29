export const instant = false;

import PanelSimulator from "@/components/panel-simulator";
import { requireRole } from "@/lib/session";

export default async function SimulatorPage() {
  await requireRole("petugas");
  return <PanelSimulator />;
}
