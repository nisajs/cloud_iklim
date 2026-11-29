"use client";

import { useEffect, useState } from "react";

export type DataStatus = {
  status: "Normal" | "Waspada" | "Awas";
  tinggi_air: number;
  laju_kenaikan: number;
  hujan_hulu: boolean;
  validasi_foto: string;
  alasan: string | null;
  pesan: string;
  diperbarui: string | null;
  grafik: { waktu: string; cm: number }[];
};

/** Mengambil /api/status berulang kali untuk dashboard warga dan petugas. */
export function useStatus(jedaMs = 3000) {
  const [data, setData] = useState<DataStatus | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    let aktif = true;
    let timer: ReturnType<typeof setTimeout>;

    async function muat() {
      try {
        const res = await fetch("/api/status", {
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) throw new Error(String(res.status));
        const hasil: DataStatus = await res.json();
        if (aktif) {
          setData(hasil);
          setGagal(false);
        }
      } catch {
        if (aktif) setGagal(true);
      }
      // Jadwalkan berikutnya setelah yang ini selesai, agar request tidak menumpuk
      if (aktif) timer = setTimeout(muat, jedaMs);
    }

    muat();
    return () => {
      aktif = false;
      clearTimeout(timer);
    };
  }, [jedaMs]);

  return { data, gagal };
}
