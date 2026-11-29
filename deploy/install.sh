#!/usr/bin/env bash
# Menyiapkan VM Ubuntu Server sebagai TEMPLATE: memasang Docker, membangun semua image, dan
# mendaftarkan layanan systemd. Jalankan sekali dengan sudo dari folder hasil clone repo.
# Setelah itu jalankan deploy/prepare-clone.sh sebelum VM digandakan.
set -euo pipefail

[ "$(id -u)" = 0 ] || { echo "Jalankan dengan sudo: sudo deploy/install.sh" >&2; exit 1; }
. /etc/os-release
[ "${ID:-}" = ubuntu ] || { echo "Skrip ini hanya untuk Ubuntu (terdeteksi: ${ID:-?})." >&2; exit 1; }

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

if ! docker compose version >/dev/null 2>&1; then
  echo "==> Memasang Docker Engine"
  apt-get update
  apt-get install -y ca-certificates curl openssl
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${UBUNTU_CODENAME:-$VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

echo "==> Membangun image (butuh internet; hasilnya ikut tersalin ke semua clone)"
# .env sementara supaya compose tidak memberi peringatan; prepare-clone.sh menghapusnya
"$APP_DIR/deploy/first-boot.sh"
docker compose build
docker compose pull postgres

echo "==> Mendaftarkan layanan systemd"
sed "s|@APP_DIR@|$APP_DIR|g" deploy/siaga.service > /etc/systemd/system/siaga.service
install -D -m 0644 deploy/ssh-hostkeys.conf /etc/systemd/system/ssh.service.d/hostkeys.conf
systemctl daemon-reload
systemctl enable siaga.service

cat <<EOF

Template siap. Langkah berikutnya:
  1. (opsional) Uji: sudo systemctl start siaga && curl -I http://localhost
  2. Siapkan untuk digandakan: sudo $APP_DIR/deploy/prepare-clone.sh
  3. Matikan VM (sudo poweroff), lalu clone 3 kali dari hypervisor.
Lihat PANDUAN-VM.md untuk langkah per VM setelah clone.
EOF
