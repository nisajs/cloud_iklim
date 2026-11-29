#!/usr/bin/env bash
# Membuat .env berisi rahasia unik untuk VM ini. Dijalankan systemd sebelum stack dinyalakan.
# Aman dijalankan berulang kali: kalau .env sudah ada, tidak melakukan apa pun.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] && exit 0

# PostgreSQL hanya membaca password saat volume masih kosong. Kalau volume lama masih ada
# tetapi .env hilang, password baru tidak akan cocok dan aplikasi gagal terhubung secara diam-diam.
if docker volume ls -q | grep -qx "siagaiklim_pgdata"; then
  echo "Volume siagaiklim_pgdata sudah ada tetapi .env tidak ada." >&2
  echo "Pulihkan .env dari cadangan, atau hapus data lama dengan: docker compose down -v" >&2
  exit 1
fi

rand() { openssl rand -hex "$1"; }

umask 077
cat > .env <<EOF
# Dibuat otomatis oleh deploy/first-boot.sh pada $(date -u +%Y-%m-%dT%H:%M:%SZ). Unik untuk VM ini.
APP_PORT=80
# false karena aplikasi dilayani lewat HTTP biasa. Ubah ke true jika sudah memakai HTTPS.
COOKIE_SECURE=false

PGUSER=siaga
PGPASSWORD=$(rand 24)
PGDATABASE=cloud_iklim

MINIO_ACCESS_KEY=$(rand 8)
MINIO_SECRET_KEY=$(rand 24)
MINIO_BUCKET=laporan-foto

SENSOR_API_KEY=$(rand 24)

# Opsional
GEMINI_API_KEY=
EOF

echo "File .env dibuat untuk VM ini."
