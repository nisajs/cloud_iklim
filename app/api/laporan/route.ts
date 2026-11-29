import { connection } from "next/server";
import { query } from "@/lib/db";
import { apiUser } from "@/lib/session";
import { hapusFoto, simpanFoto } from "@/lib/foto";
import { jenisGambar } from "@/lib/input";
import { nilaiFoto } from "@/lib/gemini";
import { ambilValidasi } from "@/lib/validasi";
import type { Status } from "@/lib/status";

export const maxDuration = 30;

const MAKS_FOTO = 4 * 1024 * 1024; // 4 MB
const MAKS_PER_MENIT = 10; // rem sederhana agar kuota Gemini & penyimpanan tidak dihabiskan

const salah = (error: string, status = 400) => Response.json({ error }, { status });

// POST /api/laporan  (multipart/form-data: foto, lokasi, keterangan)
// POST membutuhkan sesi warga agar laporan terikat ke pemiliknya.
export async function POST(req: Request) {
  const user = await apiUser("warga");
  if (user instanceof Response) return user;
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return salah("Kirim sebagai multipart/form-data");
  }

  const teks = (nama: string) => {
    const v = form.get(nama);
    return typeof v === "string" ? v.trim() : "";
  };
  const lokasi = teks("lokasi");
  const keterangan = teks("keterangan");
  const foto = form.get("foto");

  if (!lokasi || lokasi.length > 100) return salah("lokasi wajib diisi (maks 100 huruf)");
  if (keterangan.length > 500) return salah("keterangan maksimal 500 huruf");
  if (!(foto instanceof File) || foto.size === 0) return salah("foto wajib diunggah");
  if (foto.size > MAKS_FOTO) return salah("Ukuran foto maksimal 4 MB", 413);

  const isi = Buffer.from(await foto.arrayBuffer());
  const jenis = jenisGambar(isi);
  if (!jenis) return salah("Foto harus JPG, PNG, atau WEBP", 415);

  try {
    const semenitLalu = new Date(Date.now() - 60_000);
    const [{ jumlah }] = await query<{ jumlah: number }>(
      "select count(*)::int as jumlah from laporan_warga where created_at >= $1",
      [semenitLalu],
    );
    if (jumlah >= MAKS_PER_MENIT) {
      return salah("Terlalu banyak laporan. Coba lagi sebentar.", 429);
    }

    // 1) Simpan foto
    const nama = `${crypto.randomUUID()}.${jenis.ext}`;
    await simpanFoto(nama, isi, jenis.mime);

    // 2) Simpan laporan lebih dulu, supaya tetap tercatat walau Gemini gagal
    let baris;
    try {
      [baris] = await query(
        `insert into laporan_warga (user_id, lokasi, keterangan, foto_url, foto_path)
         values ($1, $2, $3, $4, $5)
         returning id, lokasi, keterangan, foto_url, created_at`,
        [user.id, lokasi, keterangan || null, `/api/foto/${nama}`, nama],
      );
    } catch (err) {
      await hapusFoto(nama); // jangan tinggalkan foto yatim
      throw err;
    }

    // 3) Penilaian Gemini + validasi ganda. Kegagalan di sini tidak membatalkan laporan.
    const nilai = await nilaiFoto(isi.toString("base64"), jenis.mime);
    if (nilai) {
      try {
        await query(
          "update laporan_warga set genangan_terlihat = $1, hasil_gemini = $2 where id = $3",
          [nilai.genangan, nilai.penjelasan, baris.id],
        );
        await perbaruiValidasi();
      } catch (err) {
        console.error("Gagal menyimpan hasil penilaian:", err);
      }
    }

    return Response.json(
      {
        ...baris,
        genangan_terlihat: nilai?.genangan ?? null,
        hasil_gemini: nilai?.penjelasan ?? null,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/laporan gagal:", err);
    return salah("Gagal menyimpan laporan", 500);
  }
}

/** Memperbarui penanda validasi pada status terbaru. Status banjirnya tidak diubah. */
async function perbaruiValidasi() {
  const [terakhir] = await query<{ id: number; status: Status }>(
    "select id, status from status_log order by created_at desc, id desc limit 1",
  );
  if (!terakhir) return;
  const validasi = await ambilValidasi(terakhir.status);
  await query("update status_log set validasi_foto = $1 where id = $2", [
    validasi,
    terakhir.id,
  ]);
}

// GET /api/laporan : 20 laporan terbaru untuk dashboard
export async function GET() {
  const user = await apiUser();
  if (user instanceof Response) return user;
  await connection(); // selalu ambil data saat diminta, bukan saat build
  try {
    const laporan = user.role === "petugas"
      ? await query(
          `select id, lokasi, keterangan, foto_url, genangan_terlihat, hasil_gemini, created_at
           from laporan_warga order by created_at desc, id desc limit 20`,
        )
      : await query(
          `select id, lokasi, keterangan, foto_url, genangan_terlihat, hasil_gemini, created_at
           from laporan_warga where user_id = $1 order by created_at desc, id desc limit 20`,
          [user.id],
        );
    return Response.json({ laporan }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("GET /api/laporan gagal:", err);
    return salah("Gagal mengambil laporan", 500);
  }
}
