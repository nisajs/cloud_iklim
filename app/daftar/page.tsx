export const instant = false;

import { redirect } from "next/navigation";
import FormDaftar from "@/components/form-daftar";
import { getCurrentUser } from "@/lib/session";

export default async function DaftarPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "petugas" ? "/" : "/warga");
  return <FormDaftar />;
}
