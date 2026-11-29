import { POST as terimaSensor } from "@/app/api/sensor/route";
import { apiUser } from "@/lib/session";
import { POST as resetData } from "@/app/api/reset/route";

export const maxDuration = 30;

// POST /api/simulator
// Perantara untuk halaman /simulator. Hanya petugas yang sudah login;
// SENSOR_API_KEY tetap tersimpan di server.
// Body: { aksi: "kirim", tinggi_air, status_hujan } atau { aksi: "reset" }
export async function POST(req: Request) {
  const user = await apiUser("petugas");
  if (user instanceof Response) return user;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Body harus berupa JSON" }, { status: 400 });
  }

  if (body.aksi !== "kirim" && body.aksi !== "reset") {
    return Response.json({ error: "aksi tidak dikenal" }, { status: 400 });
  }

  const dalam = new Request(req.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.SENSOR_API_KEY ?? "",
    },
    body: JSON.stringify({
      tinggi_air: body.tinggi_air,
      status_hujan: body.status_hujan,
    }),
  });
  return body.aksi === "reset" ? resetData(dalam) : terimaSensor(dalam);
}
