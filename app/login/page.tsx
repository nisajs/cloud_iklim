export const instant = false;

import { redirect } from "next/navigation";
import FormMasuk from "@/components/form-masuk";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "petugas" ? "/" : "/warga");
  return <FormMasuk />;
}
