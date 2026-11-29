#!/usr/bin/env bash
# Membersihkan template agar aman digandakan. Jalankan sebagai langkah terakhir sebelum poweroff.
# Yang dihapus: rahasia (.env), data PostgreSQL dan MinIO, kunci host SSH, dan machine-id.
# Yang dipertahankan: image Docker (clone langsung jalan tanpa unduh ulang) dan layanan systemd.
set -euo pipefail

[ "$(id -u)" = 0 ] || { echo "Jalankan dengan sudo." >&2; exit 1; }
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

if [ "${1:-}" != "--yes" ]; then
  echo "Ini akan MENGHAPUS .env, seluruh data database dan foto di VM ini, kunci SSH host, dan machine-id."
  read -r -p "Lanjutkan? [ketik 'ya']: " jawab
  [ "$jawab" = "ya" ] || { echo "Dibatalkan."; exit 1; }
fi

systemctl stop siaga.service 2>/dev/null || true
docker compose down -v --remove-orphans
rm -f .env

# Kunci host SSH dibuat ulang saat boot lewat ssh-keygen -A (lihat deploy/ssh-hostkeys.conf)
rm -f /etc/ssh/ssh_host_*

# machine-id kosong akan dibuat baru saat boot. Tanpa ini, clone memakai ID DHCP yang sama dan bisa mendapat IP yang sama.
truncate -s 0 /etc/machine-id

command -v cloud-init >/dev/null && cloud-init clean --logs || true
journalctl --rotate >/dev/null 2>&1 && journalctl --vacuum-time=1s >/dev/null 2>&1 || true

cat <<EOF

Template bersih. Matikan sekarang: sudo poweroff
Jangan boot template ini sebelum di-clone. Jika sudah terlanjur, jalankan skrip ini lagi.
Pastikan hypervisor membuat MAC address baru untuk tiap clone.
EOF
