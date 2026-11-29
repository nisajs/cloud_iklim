# Backend dengan PostgreSQL

| Sebelumnya (Supabase) | Sekarang |
|---|---|
| lib/supabase.ts | lib/db.ts (library `pg`) |
| Supabase Storage | MinIO (bucket privat), ditampilkan lewat `/api/foto/<nama>` setelah cek sesi dan pemilik |
| supabase/schema.sql | postgres/schema.sql |

Aplikasi memisahkan dashboard petugas dan warga. Warga mendaftar sendiri; petugas dibuat dari terminal.

## Pemasangan
1. Buat database `cloud_iklim` pada PostgreSQL.
2. Jalankan `postgres/schema.sql` pada database tersebut. Jalankan ulang setelah memperbarui skema agar tabel akun dan kepemilikan laporan ikut dibuat.
3. Isi koneksi database, kunci MinIO, dan `SENSOR_API_KEY` di `.env.local`, lalu jalankan MinIO dengan `docker compose --env-file .env.local up -d --build minio`.
4. Jalankan `npm install`.
5. Buat akun petugas dengan `npm run buat:petugas`.
6. Jalankan `npm run dev`, lalu buka `http://localhost:3000`.

Warga membuat akun di `/daftar`, lalu masuk ke dashboard `/warga`. Mereka dapat mengaktifkan notifikasi status browser yang aktif selama dashboard terbuka. Dashboard petugas ada di `/`; simulator mengirim bacaan slider per detik saat aktif. Laporan lama tanpa pemilik tetap terlihat oleh petugas, bukan akun warga.

## Batasan versi lokal
- Database dan foto hanya ada di komputer yang menjalankan server, bukan cloud.
- Tiap anggota tim yang memasang PostgreSQL dan MinIO sendiri punya data sendiri.
- Foto lama di folder `uploads/` tidak dibaca lagi. Pindahkan ke bucket MinIO jika masih dibutuhkan.
- Data lama di Supabase tidak ikut dipindahkan.
- Dokumen `PANDUAN-BACKEND.md` menjelaskan versi Supabase.
