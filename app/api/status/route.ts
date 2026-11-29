import { connection } from "next/server";
import { apiUser } from "@/lib/session";
import { query } from "@/lib/db";
import { formatWaktu } from "@/lib/status";

type Bacaan = { tinggi_air: number | string; created_at: string };

// GET /api/status
// Status terbaru + data grafik (30 bacaan terakhir) untuk dashboard.
export async function GET() {
  const user = await apiUser();
  if (user instanceof Response) return user;
  await connection(); // selalu ambil data saat diminta, bukan saat build

  try {
    const [terakhir] = await query(
      "select * from status_log order by created_at desc, id desc limit 1",
    );

    const bacaan = await query<Bacaan>(
      "select tinggi_air, created_at from sensor_log order by created_at desc, id desc limit 30",
    );

    const grafik = bacaan
      .reverse()
      .map((b) => ({ waktu: formatWaktu(b.created_at), cm: Number(b.tinggi_air) }));

    if (!terakhir) {
      return Response.json(
        {
          status: "Normal",
          tinggi_air: 0,
          laju_kenaikan: 0,
          hujan_hulu: false,
          validasi_foto: "Belum ada",
          alasan: null,
          pesan: "Belum ada data sensor.",
          diperbarui: null,
          grafik,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return Response.json(
      {
        status: terakhir.status,
        tinggi_air: Number(terakhir.tinggi_air),
        laju_kenaikan: Number(terakhir.laju_kenaikan),
        hujan_hulu: terakhir.status_hujan,
        validasi_foto: terakhir.validasi_foto,
        alasan: terakhir.alasan,
        pesan: terakhir.pesan,
        diperbarui: terakhir.created_at,
        grafik,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err) {
    console.error("GET /api/status gagal:", err);
    return Response.json({ error: "Gagal mengambil status" }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
