import { bacaFoto, namaFotoSah } from "@/lib/foto";
import { apiUser } from "@/lib/session";
import { query } from "@/lib/db";

const TIPE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// GET /api/foto/<nama-file> : menampilkan foto laporan
export async function GET(_req: Request, ctx: { params: Promise<{ nama: string }> }) {
  const user = await apiUser();
  if (user instanceof Response) return user;
  const { nama } = await ctx.params;
  if (!namaFotoSah(nama)) return new Response("Tidak ditemukan", { status: 404 });
  if (user.role === "warga") {
    const [milikUser] = await query<{ id: number }>(
      "select id from laporan_warga where foto_path = $1 and user_id = $2",
      [nama, user.id],
    );
    if (!milikUser) return new Response("Tidak ditemukan", { status: 404 });
  }
  try {
    const isi = await bacaFoto(nama);
    if (!isi) return new Response("Tidak ditemukan", { status: 404 });
    return new Response(new Uint8Array(isi), {
      headers: {
        "Content-Type": TIPE[nama.split(".")[1]],
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/foto gagal:", err);
    return new Response("Penyimpanan foto tidak tersedia", { status: 503 });
  }
}
