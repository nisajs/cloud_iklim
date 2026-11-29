import "server-only";
import { Client } from "minio";

// Foto disimpan di bucket MinIO privat. Browser tidak pernah mengakses MinIO langsung;
// foto dibaca lewat /api/foto/<nama> setelah pemeriksaan sesi dan kepemilikan.
const POLA_NAMA = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

type Simpanan = { klienMinio?: Client; bucketSiap?: Promise<void> };
const simpan = globalThis as unknown as Simpanan;

function env(nama: string): string {
  const nilai = process.env[nama];
  if (!nilai) throw new Error(`${nama} belum diisi`);
  return nilai;
}

function klien(): Client {
  simpan.klienMinio ??= new Client({
    endPoint: env("MINIO_ENDPOINT"),
    port: Number(process.env.MINIO_PORT || 9000),
    useSSL: process.env.MINIO_USE_SSL === "true",
    accessKey: env("MINIO_ACCESS_KEY"),
    secretKey: env("MINIO_SECRET_KEY"),
  });
  return simpan.klienMinio;
}

/** Membuat bucket sekali per proses. Gagal tidak disimpan supaya percobaan berikutnya mengulang. */
function siapkanBucket(): Promise<void> {
  const bucket = env("MINIO_BUCKET");
  simpan.bucketSiap ??= (async () => {
    if (!(await klien().bucketExists(bucket))) await klien().makeBucket(bucket);
  })().catch((err) => {
    simpan.bucketSiap = undefined;
    throw err;
  });
  return simpan.bucketSiap;
}

/** Nama diperiksa ketat agar hanya nama buatan server yang bisa dibaca. */
export const namaFotoSah = (nama: string) => POLA_NAMA.test(nama);

export async function simpanFoto(nama: string, isi: Buffer, mime: string) {
  if (!namaFotoSah(nama)) throw new Error("Nama foto tidak sah");
  await siapkanBucket();
  await klien().putObject(env("MINIO_BUCKET"), nama, isi, isi.length, { "Content-Type": mime });
}

/** Mengembalikan isi foto, atau null kalau objeknya tidak ada. */
export async function bacaFoto(nama: string): Promise<Buffer | null> {
  if (!namaFotoSah(nama)) return null;
  await siapkanBucket();
  try {
    const aliran = await klien().getObject(env("MINIO_BUCKET"), nama);
    const potongan: Buffer[] = [];
    for await (const bagian of aliran) potongan.push(Buffer.from(bagian));
    return Buffer.concat(potongan);
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "NoSuchKey") return null;
    throw err;
  }
}

export async function hapusFoto(nama: string) {
  if (!namaFotoSah(nama)) return;
  await siapkanBucket();
  await klien().removeObject(env("MINIO_BUCKET"), nama); // objek yang sudah tidak ada tidak menimbulkan error
}
