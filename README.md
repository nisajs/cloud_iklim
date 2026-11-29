# SiagaIklim Cloud

Web peringatan banjir untuk memantau tinggi air dan menerima laporan warga.

## Halaman

- `/` : dashboard petugas, status banjir, grafik, dan laporan warga
- `/warga` : dashboard warga, status terkini, notifikasi opsional, laporan, dan riwayat pribadi
- `/login` : masuk ke dashboard sesuai peran
- `/daftar` : pendaftaran akun warga
- `/simulator` : petugas mengirim bacaan slider tiap detik selama simulasi aktif

Warga dapat mengaktifkan notifikasi status setelah memberi izin browser. Notifikasi hanya berjalan saat dashboard terbuka. Saat simulasi aktif, petugas mengirim bacaan slider setiap detik; menggeser slider mengubah bacaan berikutnya.

## Teknologi
- Next.js (tampilan dan API Routes)
- PostgreSQL (database)
- MinIO (penyimpanan foto laporan, di Docker)
- Docker Compose (menjalankan aplikasi, PostgreSQL, dan MinIO dalam satu stack)
- Gemini API (penilaian foto dan pesan peringatan)
- MQTT (jalur data sensor melalui skrip bridge)

## Aturan Status
- Tinggi air 105 cm atau lebih: **Awas**
- Tinggi air 80 cm atau lebih: **Waspada**
- Selain itu: **Normal**
- Kenaikan lebih dari 20 cm per menit menaikkan satu level, jika air sudah 60 cm atau lebih.

## Cara Menjalankan

Gunakan Node.js 20.9 atau lebih baru.

```sh
npm install
cp .env.example .env.local
```

Isi koneksi PostgreSQL, kunci MinIO (`MINIO_ACCESS_KEY` dan `MINIO_SECRET_KEY`), serta `SENSOR_API_KEY` di `.env.local`. Buat database `cloud_iklim`, lalu jalankan `postgres/schema.sql`. Skrip skema aman dijalankan ulang dan menambahkan tabel akun serta kepemilikan laporan.

Jalankan MinIO untuk foto laporan (build pertama 10 sampai 20 menit karena dikompilasi dari source):

```sh
docker compose --env-file .env.local up -d --build minio
```

Buat akun petugas dari terminal:

```sh
npm run buat:petugas
```

Skrip meminta nama, email, dan kata sandi tanpa menampilkan kata sandi saat diketik. Warga mendaftar sendiri melalui `/daftar`. Buka aplikasi dengan:

```sh
npm run dev
```

Kunjungi http://localhost:3000. Pengunjung akan diarahkan ke halaman masuk.

**Jangan pernah meng-upload `.env.local` ke GitHub.**

## Status Pengembangan
- Dashboard sudah menampilkan data sensor dan laporan berfoto di lingkungan lokal.
- Pembaruan dashboard masih mengambil data berkala (sekitar tiap 3 detik).
- Gemini dan MQTT: kode sudah ada, belum diuji dengan layanan asli.
- Menjalankan di 3 VM Ubuntu hasil clone: lihat [PANDUAN-VM.md](PANDUAN-VM.md).

Panduan database: lihat [PANDUAN-POSTGRESQL.md](PANDUAN-POSTGRESQL.md)
