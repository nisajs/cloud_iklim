# Menjalankan di VM Ubuntu Server (3 VM hasil clone)

Setiap VM menjalankan satu stack mandiri: aplikasi, PostgreSQL, dan MinIO (foto laporan), semuanya di Docker Compose.
Data tiap VM terpisah. Akun, sesi, laporan, dan foto di VM 1 tidak terlihat di VM 2.

## Pengembangan lokal

```sh
cp .env.example .env.local    # isi MINIO_ACCESS_KEY dan MINIO_SECRET_KEY (kunci rahasia minimal 8 karakter)
docker compose --env-file .env.local up -d --build minio
npm run dev
```

Build MinIO pertama kali mengompilasi dari source dan memakan 10 sampai 20 menit (terukur 19 menit di WSL2). Build berikutnya memakai cache.
Konsol MinIO ada di http://127.0.0.1:9001.
PostgreSQL tetap memakai yang sudah kamu pasang (isi `PG*` di `.env.local`).

## Menyiapkan template (sekali saja)

1. Pasang Ubuntu Server 22.04 atau 24.04 dengan akses internet.
2. Clone repo:
   ```sh
   sudo git clone -b postgresql https://github.com/nisajs/cloud_iklim.git /opt/siagaiklim
   ```
3. Pasang Docker dan bangun semua image (10 sampai 20 menit, hampir semuanya kompilasi MinIO):
   ```sh
   sudo /opt/siagaiklim/deploy/install.sh
   ```
4. Opsional, uji dulu: `sudo systemctl start siaga`, lalu `curl -I http://localhost`.
5. Bersihkan template agar aman digandakan, lalu matikan:
   ```sh
   sudo /opt/siagaiklim/deploy/prepare-clone.sh
   sudo poweroff
   ```

Image Docker ikut tersalin ke semua clone, jadi clone langsung jalan tanpa mengunduh ulang.
Jangan menyalakan template lagi sebelum di-clone. Jika sudah terlanjur, jalankan `prepare-clone.sh` lagi.

## Setelah clone (lakukan di tiap VM)

1. Buat 3 clone dari template. Pastikan hypervisor membuat MAC address baru untuk tiap clone.
2. Nyalakan. Saat boot pertama, VM otomatis membuat `.env` berisi rahasia unik serta database dan bucket baru.
   Cek dengan `sudo systemctl status siaga` (sekitar 1 menit).
3. Beri nama unik: `sudo hostnamectl set-hostname siaga-1` (siaga-2, siaga-3 untuk yang lain).
4. Buat akun petugas:
   ```sh
   cd /opt/siagaiklim && sudo docker compose exec app node scripts/buat-petugas.mjs
   ```
5. Ambil kunci sensor milik VM ini (untuk skrip pengirim data):
   ```sh
   sudo grep '^SENSOR_API_KEY=' /opt/siagaiklim/.env
   ```
6. Buka `http://IP-VM`. Warga mendaftar sendiri di `/daftar`.

## Apa yang berbeda di tiap VM

| Bagian | Cara dibuat unik | Alasan |
|---|---|---|
| `.env` (password database, kunci MinIO, `SENSOR_API_KEY`) | `deploy/first-boot.sh` saat boot pertama | Rahasia yang sama di 3 VM berarti satu kebocoran membuka semuanya |
| Data PostgreSQL dan MinIO | `prepare-clone.sh` menghapus volume; dibuat baru saat boot pertama | PostgreSQL hanya membaca password saat volume kosong. Volume lama dengan `.env` baru membuat aplikasi gagal terhubung |
| Kunci host SSH | dihapus lalu dibuat ulang oleh `ssh-keygen -A` sebelum sshd jalan | Kunci yang sama di 3 VM membuat peringatan "host key changed" dan mengaburkan identitas VM |
| `machine-id` | dikosongkan, dibuat baru saat boot | `machine-id` yang sama membuat DHCP memberi IP yang sama |

Jika `.env` hilang tetapi data lama masih ada, `first-boot.sh` berhenti dengan pesan jelas, bukan membuat password baru yang tidak cocok.

## Perawatan

- Status layanan: `sudo systemctl status siaga`. Log aplikasi: `cd /opt/siagaiklim && sudo docker compose logs -f app`.
- Memperbarui kode: `cd /opt/siagaiklim && sudo git pull && sudo docker compose build app && sudo systemctl restart siaga`.
- Memperbarui skema pada VM yang sudah berjalan (skema hanya otomatis diterapkan saat volume masih kosong):
  ```sh
  sudo docker compose exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < postgres/schema.sql
  ```
- Konsol MinIO hanya di loopback. Dari komputermu: `ssh -L 9001:127.0.0.1:9001 user@IP-VM`, lalu buka http://127.0.0.1:9001.
- Data ada di volume Docker `siagaiklim_pgdata` dan `siagaiklim_miniodata`. Belum ada cadangan otomatis.

## Batasan

- **HTTP saja.** Aplikasi dilayani di port 80 tanpa HTTPS, jadi `COOKIE_SECURE=false` di `.env`. Notifikasi browser di dashboard warga
  hanya berjalan di HTTPS atau `localhost`; lewat `http://IP-VM` tombolnya akan menolak. Pasang reverse proxy dengan sertifikat,
  lalu ubah `COOKIE_SECURE=true`.
- **MinIO tidak lagi mendapat pembaruan keamanan.** Image resminya dihapus dari Docker Hub dan Quay, dan repo upstream sudah diarsipkan.
  Stack ini membangun rilis terakhir (RELEASE.2025-10-15T17-29-55Z) dari source. Karena itu port MinIO hanya dibuka di loopback dan foto
  hanya bisa dibaca lewat aplikasi setelah cek sesi dan kepemilikan.
- Build MinIO butuh akses ke GitHub. Ini hanya terjadi di template; clone memakai image yang sudah jadi.
- Aplikasi memakai akun root MinIO. Cukup untuk satu bucket; buat service account jika bucket lain ditambahkan.
