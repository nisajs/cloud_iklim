"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/navbar";
import { useStatus, type DataStatus } from "@/components/pakai-status";

type Laporan = {
  id: number;
  lokasi: string;
  keterangan: string | null;
  foto_url: string | null;
  genangan_terlihat: boolean | null;
  hasil_gemini: string | null;
  created_at: string;
};

const WARNA = { Awas: "#B3261E", Waspada: "#8A5A00", Normal: "#1B6B42" };

const jamWIB = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }) + " WIB";

/** Mengambil daftar laporan warga berulang kali. */
function useLaporan(jedaMs = 3000) {
  const [laporan, setLaporan] = useState<Laporan[] | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let aktif = true;
    let timer: ReturnType<typeof setTimeout>;

    async function muat() {
      try {
        const res = await fetch("/api/laporan", {
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) throw new Error(String(res.status));
        const hasil = await res.json();
        if (aktif) {
          setLaporan(hasil.laporan);
          setGagal(false);
        }
      } catch {
        if (aktif) setGagal(true);
      }
      if (aktif) timer = setTimeout(muat, jedaMs);
    }

    muat();
    return () => {
      aktif = false;
      clearTimeout(timer);
    };
  }, [jedaMs]);

  return { laporan, gagal };
}

/** Grafik tinggi air dari data database, dengan garis batas 80 dan 105 cm. */
function Grafik({ titik }: { titik: DataStatus["grafik"] }) {
  // Skala minimal 140 cm, membesar sendiri jika air lebih tinggi
  const maks = Math.max(140, ...titik.map((t) => t.cm + 10));
  const y = (cm: number) => 200 - (cm / maks) * 196;
  const x = (i: number) =>
    titik.length === 1 ? 315 : 60 + (i * 510) / (titik.length - 1);
  // Paling banyak sekitar 5 label jam agar tidak bertumpuk
  const lompat = Math.max(1, Math.ceil((titik.length - 1) / 4));
  const berlabel = (i: number) => {
    const akhir = titik.length - 1;
    return i === akhir || (i % lompat === 0 && akhir - i >= lompat);
  };

  const label = titik.length
    ? `Grafik tinggi air, ${titik.length} data, terakhir ${titik[titik.length - 1].cm} cm`
    : "Grafik tinggi air, belum ada data";

  return (
    <svg viewBox="0 0 600 220" className="mt-2 w-full" role="img" aria-label={label}>
      <line x1="30" y1={y(80)} x2="590" y2={y(80)} stroke="#B45309" strokeDasharray="6" />
      <text x="34" y={y(80) - 6} fontSize="12" fill="#92400E">Waspada 80 cm</text>
      <line x1="30" y1={y(105)} x2="590" y2={y(105)} stroke="#B3261E" strokeDasharray="6" />
      <text x="34" y={y(105) - 6} fontSize="12" fill="#B3261E">Awas 105 cm</text>
      <polyline
        points={titik.map((t, i) => `${x(i)},${y(t.cm)}`).join(" ")}
        fill="none"
        stroke="#16324F"
        strokeWidth="3"
      />
      <g fill="#16324F">
        {titik.map((t, i) => (
          <circle key={i} cx={x(i)} cy={y(t.cm)} r={titik.length > 10 ? 3 : 5}>
            <title>{`${t.waktu}: ${t.cm} cm`}</title>
          </circle>
        ))}
      </g>
      <g fontSize="12" fill="#4A5F75" textAnchor="middle">
        {titik.map((t, i) =>
          berlabel(i) ? (
            <text key={i} x={x(i)} y="214">{t.waktu}</text>
          ) : null,
        )}
        {titik.length === 0 && <text x="315" y="150">Belum ada data sensor</text>}
      </g>
    </svg>
  );
}

export default function Dashboard() {
  const { data, gagal } = useStatus();
  const { laporan, gagal: gagalLaporan } = useLaporan();

  // Sebelum ada data sensor, tampilkan "-" (bukan angka 0 atau "Normal")
  const d = data?.diperbarui ? data : null;

  const stats = [
    { label: "Tinggi air", value: d ? `${d.tinggi_air} cm` : "-" },
    {
      label: "Laju kenaikan",
      value: d ? `${d.laju_kenaikan > 0 ? "+" : ""}${d.laju_kenaikan} cm/mnt` : "-",
    },
    { label: "Hujan hulu", value: d ? (d.hujan_hulu ? "Ya" : "Tidak") : "-" },
    { label: "Validasi foto warga", value: d ? d.validasi_foto : "-" },
  ];

  let judul = "MEMUAT...";
  let pesan = "Mengambil status terbaru.";
  if (d) {
    judul = d.status.toUpperCase();
    pesan = d.pesan;
  } else if (data) {
    judul = "BELUM ADA DATA";
    pesan = "Menunggu data dari sensor.";
  } else if (gagal) {
    judul = "TIDAK TERSEDIA";
    pesan = "Gagal mengambil status dari server.";
  }

  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar />

      <main className="flex flex-col gap-5 px-5 py-6 sm:px-8">
        {/* Status */}
        <section
          className="rounded-2xl px-7 py-6 text-white"
          style={{ backgroundColor: d ? WARNA[d.status] : "#4A5F75" }}
          role="status"
        >
          <div className="text-sm tracking-[2px]">STATUS SAAT INI</div>
          <div className="text-4xl font-extrabold sm:text-5xl">{judul}</div>
          <p className="text-lg">{pesan}</p>
          {d && (
            <div className="mt-2 text-sm opacity-90">
              {d.alasan ? `Alasan: ${d.alasan}. ` : ""}
              Data terakhir: {jamWIB(d.diperbarui!)}
            </div>
          )}
          {data && gagal && (
            <div className="mt-1 text-sm font-bold">
              Gagal memperbarui. Data di atas mungkin sudah lama.
            </div>
          )}
        </section>

        {/* Kartu statistik */}
        <section className="flex flex-wrap gap-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="min-w-[200px] flex-1 rounded-2xl bg-white p-5"
            >
              <div className="text-sm text-[#4A5F75]">{s.label}</div>
              <div className="text-4xl font-bold">{s.value}</div>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-5 sm:flex-row">
          {/* Grafik */}
          <div className="w-full min-w-0 rounded-2xl bg-white p-5 sm:flex-[2]">
            <b>Tinggi muka air hulu (cm)</b>
            <Grafik titik={data?.grafik ?? []} />
          </div>

          {/* Laporan warga */}
          <div className="flex max-h-[480px] w-full min-w-0 flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-5 sm:flex-1">
            <b>Laporan warga terbaru</b>
            {gagalLaporan && (
              <div className="text-sm text-[#B3261E]">Gagal memperbarui laporan.</div>
            )}
            {laporan === null && !gagalLaporan && (
              <div className="text-sm text-[#4A5F75]">Memuat laporan...</div>
            )}
            {laporan?.length === 0 && (
              <div className="text-sm text-[#4A5F75]">Belum ada laporan.</div>
            )}
            {laporan?.map((r) => (
              <div key={r.id} className="flex gap-3">
                {r.foto_url ? (
                  <a href={r.foto_url} target="_blank" rel="noreferrer" className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={r.foto_url}
                      alt={`Foto laporan di ${r.lokasi}`}
                      className="h-[72px] w-[72px] rounded-[10px] bg-[#C3D0DD] object-cover"
                    />
                  </a>
                ) : (
                  <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[10px] bg-[#C3D0DD] text-xs text-[#16324F]">
                    Foto
                  </div>
                )}
                <div className="min-w-0 break-words">
                  <b>{r.lokasi}</b>
                  <div className="text-sm text-[#4A5F75]">
                    {r.keterangan ? `${r.keterangan}, ` : ""}
                    {jamWIB(r.created_at)}
                  </div>
                  <div
                    className={`text-[13px] ${r.genangan_terlihat === true ? "text-[#1B6B42]" : "text-[#4A5F75]"}`}
                    title={r.hasil_gemini ?? undefined}
                  >
                    {r.genangan_terlihat === true
                      ? "AI: genangan terlihat"
                      : r.genangan_terlihat === false
                        ? "AI: genangan tidak terlihat"
                        : "AI: belum dinilai"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}