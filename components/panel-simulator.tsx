"use client";

import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/navbar";

const PILIHAN_JEDA_DETIK = [1, 5, 10, 30, 60];

const WARNA = {
  Awas: "text-[#B3261E]",
  Waspada: "text-[#92400E]",
  Normal: "text-[#1B6B42]",
};

type Hasil = { tinggi_air: number; status: keyof typeof WARNA; alasan: string };

export default function Simulator() {
  const [level, setLevel] = useState(62);
  const [hujan, setHujan] = useState(true);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [simulasiAktif, setSimulasiAktif] = useState(false);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [jeda, setJeda] = useState(1);
  const aktif = useRef(true);
  const levelRef = useRef(level);
  const hujanRef = useRef(hujan);
  const simulasiRef = useRef(false);
  const kirimBerjalan = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Hentikan simulasi kalau halaman ditinggalkan
  useEffect(() => {
    aktif.current = true;
    return () => {
      aktif.current = false;
      simulasiRef.current = false;
      clearInterval(timerRef.current ?? undefined);
      timerRef.current = null;
    };
  }, []);

  async function panggil(isi: Record<string, unknown>) {
    const res = await fetch("/api/simulator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isi),
      signal: AbortSignal.timeout(20_000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      throw new Error(data?.error ?? `Gagal (kode ${res.status})`);
    }
    return data;
  }

  /** Menjalankan satu aksi sambil mengunci tombol dan menangkap error. */
  async function jalankan(aksi: () => Promise<void>) {
    if (simulasiRef.current) return setError("Hentikan simulasi sebelum aksi lain.");
    setSibuk(true);
    setError("");
    setInfo("");
    try {
      await aksi();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Koneksi bermasalah");
    } finally {
      setSibuk(false);
    }
  }

  async function kirimTinggi(cm: number) {
    const data: Hasil = await panggil({
      aksi: "kirim",
      tinggi_air: cm,
      status_hujan: hujan,
    });
    levelRef.current = cm;
    setLevel(cm);
    setHasil(data);
  }

  function hentikanSimulasi(pesan = "Simulasi dihentikan.") {
    simulasiRef.current = false;
    clearInterval(timerRef.current ?? undefined);
    timerRef.current = null;
    setSimulasiAktif(false);
    setInfo(pesan);
  }

  async function kirimBacaanLive() {
    // shortcut: skips a tick while the request is pending; queue samples if none may be dropped.
    if (!aktif.current || !simulasiRef.current || kirimBerjalan.current) return;
    kirimBerjalan.current = true;
    const tinggi = levelRef.current;
    try {
      const data: Hasil = await panggil({
        aksi: "kirim",
        tinggi_air: tinggi,
        status_hujan: hujanRef.current,
      });
      if (!aktif.current) return;
      setHasil(data);
      if (simulasiRef.current) setInfo(`Terkirim ${tinggi} cm.`);
    } catch (e) {
      if (aktif.current) {
        setError(e instanceof Error ? e.message : "Koneksi bermasalah");
        hentikanSimulasi("Simulasi dihentikan karena gagal mengirim.");
      }
    } finally {
      kirimBerjalan.current = false;
    }
  }

  function mulaiSimulasi() {
    if (sibuk || simulasiRef.current) return;
    setError("");
    setInfo(`Simulasi aktif. Bacaan dikirim tiap ${jeda} detik.`);
    simulasiRef.current = true;
    setSimulasiAktif(true);
    timerRef.current = setInterval(() => void kirimBacaanLive(), jeda * 1000);
    void kirimBacaanLive();
  }

  function ubahSimulasi() {
    if (simulasiRef.current) hentikanSimulasi();
    else mulaiSimulasi();
  }
  const kirimManual = () =>
    jalankan(async () => {
      await kirimTinggi(level);
      setInfo("Data terkirim.");
    });

  function reset() {
    if (simulasiRef.current) return;
    if (!window.confirm("Hapus SEMUA data sensor, status, dan laporan warga?")) return;
    jalankan(async () => {
      await panggil({ aksi: "reset" });
      setHasil(null);
      setLevel(62);
      levelRef.current = 62;
      setInfo("Data demo sudah dihapus.");
    });
  }

  // Status berasal dari backend, bukan dihitung di browser
  const sudahDikirim = hasil?.tinggi_air === level;

  return (
    <div className="mx-auto max-w-[1280px]">
      <Navbar />

      <main className="mx-auto flex max-w-[480px] flex-col gap-4 p-5">
        <h1 className="text-lg font-bold">Panel Simulator</h1>

        <div className="rounded-2xl bg-white p-5 text-center" role="status">
          <div className="text-sm text-[#4A5F75]">Tinggi air simulasi</div>
          <div className="text-[56px] font-extrabold">{level} cm</div>
          {sudahDikirim ? (
            <>
              <div className={`font-bold ${WARNA[hasil.status]}`}>
                {hasil.status.toUpperCase()}
              </div>
              <div className="text-sm text-[#4A5F75]">{hasil.alasan}</div>
            </>
          ) : (
            <div className="font-bold text-[#4A5F75]">Belum dikirim</div>
          )}
        </div>


        <label htmlFor="s" className="text-sm text-[#4A5F75]">
          Atur tinggi air manual
        </label>
        <input
          id="s"
          type="range"
          min={0}
          max={130}
          value={level}
          onChange={(e) => {
            const nilai = Number(e.target.value);
            levelRef.current = nilai;
            setLevel(nilai);
          }}
          disabled={sibuk}
          className="h-11"
        />

        <label className="flex min-h-11 items-center gap-2.5">
          <input
            type="checkbox"
            checked={hujan}
            onChange={(e) => {
              hujanRef.current = e.target.checked;
              setHujan(e.target.checked);
            }}
            disabled={sibuk}
            className="h-[22px] w-[22px]"
          />
          Hujan di hulu
        </label>

        <label htmlFor="jeda" className="text-sm text-[#4A5F75]">
          Jeda antar pengiriman
        </label>
        <select
          id="jeda"
          value={jeda}
          onChange={(e) => setJeda(Number(e.target.value))}
          disabled={simulasiAktif}
          className="h-11 rounded-[10px] border border-[#9FB1C3] bg-white px-3 text-base disabled:cursor-not-allowed disabled:opacity-60"
        >
          {PILIHAN_JEDA_DETIK.map((d) => (
            <option key={d} value={d}>
              {d === 60 ? "Tiap 1 menit" : `Tiap ${d} detik`}
            </option>
          ))}
        </select>
        <p className="text-sm text-[#4A5F75]">
          Saat simulasi aktif, nilai slider dikirim sesuai jeda. Geser bar untuk mengubah bacaan berikutnya.
        </p>

        <button
          type="button"
          onClick={kirimManual}
          disabled={sibuk || simulasiAktif}
          className="h-[52px] rounded-xl bg-[#16324F] text-[17px] font-bold text-white hover:bg-[#1f4468] active:bg-[#0f2236] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Kirim Nilai Manual
        </button>

        <button
          type="button"
          onClick={ubahSimulasi}
          disabled={sibuk}
          aria-pressed={simulasiAktif}
          className="h-[52px] rounded-xl bg-[#B3261E] text-[17px] font-bold text-white hover:bg-[#9a1f19] active:bg-[#851b16] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {simulasiAktif ? "Hentikan simulasi" : "Mulai simulasi"}
        </button>

        <button
          type="button"
          onClick={reset}
          disabled={sibuk || simulasiAktif}
          className="h-[52px] rounded-xl border-2 border-[#16324F] bg-white text-[17px] font-bold text-[#16324F] hover:bg-[#F4F6F8] active:bg-[#D7E0E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324F] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Reset
        </button>

        {info && <div className="text-sm text-[#1B6B42]">{info}</div>}
        {error && (
          <div className="text-sm text-[#B3261E]" role="alert">
            {error}
          </div>
        )}

        <p className="text-[13px] text-[#4A5F75]">
          Halaman khusus demo, tidak untuk warga.
        </p>
      </main>
    </div>
  );
}