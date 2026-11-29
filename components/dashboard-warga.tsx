"use client";

import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/navbar";
import FormLaporan from "@/components/form-laporan";
import KartuAirWarga from "@/components/kartu-air-warga";
import { useStatus } from "@/components/pakai-status";

type Laporan = {
  id: number;
  lokasi: string;
  keterangan: string | null;
  foto_url: string | null;
  genangan_terlihat: boolean | null;
  created_at: string;
};

const WARNA = { Awas: "#B3261E", Waspada: "#8A5A00", Normal: "#1B6B42" };
const BATAS_USANG_DETIK = 120;

function umur(detik: number) {
  if (detik < 5) return "baru saja";
  if (detik < 60) return `${detik} detik lalu`;
  if (detik < 3600) return `${Math.floor(detik / 60)} menit lalu`;
  return `${Math.floor(detik / 3600)} jam lalu`;
}

function HasilFoto({ nilai }: { nilai: boolean | null }) {
  const [teks, kelas] =
    nilai === null
      ? ["Foto belum diperiksa", "bg-[#E4EBF1] text-[#334155]"]
      : nilai
        ? ["Genangan terlihat di foto", "bg-[#FBE9E7] text-[#8F1D17]"]
        : ["Tidak ada genangan di foto", "bg-[#E3F2E9] text-[#14532D]"];
  return <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-semibold ${kelas}`}>{teks}</span>;
}

export default function DashboardWarga({ nama, userId }: { nama: string; userId: string }) {
  const [laporan, setLaporan] = useState<Laporan[] | null>(null);
  const [gagal, setGagal] = useState(false);
  const [versi, setVersi] = useState(0);
  const [notifikasi, setNotifikasi] = useState(false);
  const [pesanNotifikasi, setPesanNotifikasi] = useState("");
  const [sekarang, setSekarang] = useState<number | null>(null);
  const statusSebelumnya = useRef<string | null>(null);
  const { data: status, gagal: gagalStatus } = useStatus();

  // Memuat ulang segera setelah laporan terkirim (versi berubah), lalu berkala tiap 5 detik
  useEffect(() => {
    let aktif = true;
    async function muat() {
      try {
        const response = await fetch("/api/laporan", { cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        const result = await response.json();
        if (aktif) {
          setLaporan(result.laporan);
          setGagal(false);
        }
      } catch {
        if (aktif) setGagal(true);
      }
    }
    void muat();
    const timer = setInterval(muat, 5000);
    return () => {
      aktif = false;
      clearInterval(timer);
    };
  }, [versi]);

  useEffect(() => {
    const timer = setInterval(() => setSekarang(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!status?.diperbarui) return;
    const sebelumnya = statusSebelumnya.current;
    if (
      sebelumnya &&
      sebelumnya !== status.status &&
      notifikasi &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification(`Status banjir berubah: ${status.status}`, {
          body: status.pesan,
          tag: `siaga-${userId}`,
        });
      } catch (error) {
        console.error("Notifikasi status gagal ditampilkan:", error);
      }
    }
    statusSebelumnya.current = status.status;
  }, [status?.status, status?.diperbarui, status?.pesan, notifikasi, userId]);

  async function ubahNotifikasi() {
    if (notifikasi) {
      setNotifikasi(false);
      setPesanNotifikasi("Notifikasi dimatikan.");
      return;
    }
    if (!("Notification" in window)) {
      setPesanNotifikasi("Browser ini tidak mendukung notifikasi.");
      return;
    }
    if (Notification.permission === "denied") {
      setPesanNotifikasi("Izin notifikasi ditolak. Ubah izin situs di pengaturan browser.");
      return;
    }
    try {
      const izin = await Notification.requestPermission();
      if (izin !== "granted") {
        setPesanNotifikasi("Izin notifikasi belum diberikan.");
        return;
      }
      setNotifikasi(true);
      setPesanNotifikasi("Peringatan status aktif selama dashboard terbuka.");
    } catch {
      setPesanNotifikasi("Tidak dapat meminta izin notifikasi.");
    }
  }

  // Jangan tampilkan "Normal" kalau datanya memang belum ada
  const d = status?.diperbarui ? status : null;
  let judul = "Memuat status...";
  let pesan = "Mengambil status terbaru.";
  if (d) {
    judul = d.status.toUpperCase();
    pesan = d.pesan;
  } else if (status) {
    judul = "Belum ada data";
    pesan = "Menunggu data dari sensor.";
  } else if (gagalStatus) {
    judul = "Status tidak tersedia";
    pesan = "Gagal mengambil status. Ikuti informasi dari petugas.";
  }
  const detikLalu =
    d && sekarang !== null ? Math.max(0, Math.round((sekarang - new Date(d.diperbarui!).getTime()) / 1000)) : null;
  const usang = detikLalu !== null && detikLalu >= BATAS_USANG_DETIK;

  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar role="warga" />
      <main className="flex flex-col gap-5 px-5 py-6 sm:px-8">
        <header>
          <h1 className="text-2xl font-bold">Halo, {nama}</h1>
          <p className="mt-1 text-[#4A5F75]">Pantau status air di hulu dan laporkan genangan di sekitarmu.</p>
        </header>

        <div className="grid gap-5 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start">
          <section
            aria-labelledby="status-title"
            className="rounded-2xl p-6 text-white lg:col-start-1 lg:row-start-1"
            style={{ backgroundColor: d ? WARNA[d.status] : "#4A5F75" }}
          >
            <h2 id="status-title" className="text-sm font-semibold">Status air hulu</h2>
            <div role="status">
              <p className="mt-1 text-4xl font-extrabold sm:text-5xl">{judul}</p>
              <p className="mt-2 text-lg">{pesan}</p>
            </div>
            {d?.alasan && <p className="mt-3 text-sm">Alasan: {d.alasan}.</p>}
            {d && (
              <p className="mt-1 text-sm">
                Diperbarui {detikLalu === null ? "..." : umur(detikLalu)}
              </p>
            )}
            {status && gagalStatus && (
              <p className="mt-3 text-sm font-bold">Gagal memperbarui. Data di atas mungkin sudah lama.</p>
            )}
            {usang && (
              <p className="mt-3 text-sm font-bold">
                Sensor belum mengirim data baru. Tetap ikuti arahan petugas.
              </p>
            )}
          </section>

          <div className="grid lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <KartuAirWarga data={status} />
          </div>

          <section aria-labelledby="notif-title" className="rounded-2xl bg-white p-5 lg:col-start-1 lg:row-start-2">
            <h2 id="notif-title" className="text-lg font-bold">Peringatan di perangkatmu</h2>
            <p className="mt-1 text-sm text-[#4A5F75]">
              {pesanNotifikasi || "Notifikasi muncul saat status berubah, selama dashboard terbuka."}
            </p>
            <button
              type="button"
              aria-pressed={notifikasi}
              onClick={() => void ubahNotifikasi()}
              className="mt-3 min-h-11 rounded-lg border border-[#16324F] px-4 py-2 font-semibold text-[#16324F] hover:bg-[#E4EBF1] active:bg-[#D7E0E8]"
            >
              {notifikasi ? "Matikan notifikasi" : "Aktifkan notifikasi"}
            </button>
          </section>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <FormLaporan onTerkirim={() => setVersi((v) => v + 1)} />

          <section aria-labelledby="riwayat-title" className="rounded-2xl bg-white p-5">
            <h2 id="riwayat-title" className="text-lg font-bold">Riwayat laporanmu</h2>
            {gagal && (
              <p role="alert" className="mt-3 rounded-lg bg-[#FBE9E7] p-3 text-sm font-semibold text-[#8F1D17]">
                Riwayat gagal dimuat. Dicoba lagi otomatis tiap beberapa detik.
              </p>
            )}
            {laporan === null && !gagal && <p className="mt-3 text-sm text-[#4A5F75]">Memuat laporanmu...</p>}
            {laporan?.length === 0 && (
              <p className="mt-3 text-sm text-[#4A5F75]">
                Belum ada laporan. Kirim foto genangan di sekitarmu, laporannya akan muncul di sini.
              </p>
            )}
            <ul className="mt-4 flex flex-col gap-4">
              {laporan?.map((item) => (
                <li key={item.id} className="flex gap-3 border-t border-[#D7E0E8] pt-4">
                  {item.foto_url && (
                    <a href={item.foto_url} target="_blank" rel="noreferrer" className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.foto_url}
                        alt={`Foto laporan di ${item.lokasi}`}
                        width={80}
                        height={80}
                        loading="lazy"
                        className="h-20 w-20 rounded-[10px] bg-[#C3D0DD] object-cover"
                      />
                    </a>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-bold">{item.lokasi}</h3>
                    {item.keterangan && <p className="break-words text-sm">{item.keterangan}</p>}
                    <p className="mt-1 text-sm text-[#4A5F75]">
                      {new Date(item.created_at).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      WIB
                    </p>
                    <div className="mt-2">
                      <HasilFoto nilai={item.genangan_terlihat} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
