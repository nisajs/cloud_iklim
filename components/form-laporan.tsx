"use client";

import { useEffect, useRef, useState } from "react";

const MAKS_FOTO = 4 * 1024 * 1024; // sama dengan batas di backend

/** Mengecilkan foto HP (sisi terpanjang 1600 px) supaya tidak melebihi batas. */
async function kecilkanFoto(file: File): Promise<File> {
  try {
    const gambar = await createImageBitmap(file, { imageOrientation: "from-image" });
    const skala = Math.min(1, 1600 / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    const ctx = kanvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // latar putih untuk gambar transparan
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    gambar.close();
    const blob = await new Promise<Blob | null>((ok) =>
      kanvas.toBlob(ok, "image/jpeg", 0.8),
    );
    return blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // format tidak bisa dibaca browser: biar backend yang memeriksa
  }
}

export default function FormLaporan({ onTerkirim }: { onTerkirim: () => void }) {
  const [lokasi, setLokasi] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [sukses, setSukses] = useState("");
  const [error, setError] = useState("");
  const inputFoto = useRef<HTMLInputElement>(null);

  // Bersihkan memori pratinjau saat foto diganti
  useEffect(() => {
    return () => {
      if (pratinjau) URL.revokeObjectURL(pratinjau);
    };
  }, [pratinjau]);

  function pilihFoto(file: File | null) {
    setFoto(file);
    setPratinjau(file ? URL.createObjectURL(file) : "");
    setSukses("");
    setError("");
  }

  async function kirim() {
    setSukses("");
    setError("");
    if (!foto) return setError("Pilih foto genangan dulu.");
    if (!lokasi.trim()) return setError("Lokasi wajib diisi.");

    setMengirim(true);
    try {
      const siap = await kecilkanFoto(foto);
      if (siap.size > MAKS_FOTO) {
        setError("Foto terlalu besar. Maksimal 4 MB.");
        return;
      }
      const form = new FormData();
      form.set("foto", siap);
      form.set("lokasi", lokasi.trim());
      form.set("keterangan", keterangan.trim());

      const res = await fetch("/api/laporan", { method: "POST", body: form });
      const hasil = await res.json().catch(() => null);
      if (!res.ok || !hasil) {
        setError(hasil?.error ?? `Gagal mengirim (kode ${res.status}).`);
        return;
      }

      setSukses(
        hasil.genangan_terlihat === true
          ? "Laporan diterima. Pemeriksaan otomatis melihat genangan pada foto."
          : hasil.genangan_terlihat === false
            ? "Laporan diterima. Pemeriksaan otomatis tidak melihat genangan pada foto."
            : "Laporan diterima. Foto belum dinilai otomatis.",
      );
      setLokasi("");
      setKeterangan("");
      setFoto(null);
      setPratinjau("");
      if (inputFoto.current) inputFoto.current.value = "";
      onTerkirim();
    } catch {
      setError(
        "Koneksi bermasalah. Laporan mungkin belum terkirim, periksa sebelum mengirim ulang.",
      );
    } finally {
      setMengirim(false);
    }
  }

  return (
    <section aria-labelledby="form-laporan-title" className="flex flex-col gap-4 rounded-2xl bg-white p-5">
      <div>
        <h2 id="form-laporan-title" className="text-lg font-bold">Laporkan genangan</h2>
        <p className="mt-1 text-sm text-[#4A5F75]">
          Foto dan lokasi membantu petugas memeriksa kondisi di sekitarmu.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-semibold">1. Foto genangan</p>
        <label
          htmlFor="foto"
          className="flex h-44 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#6082A6] bg-white text-[#4A5F75] hover:bg-[#F4F6F8] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#16324F]"
        >
          {pratinjau ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pratinjau}
              alt="Pratinjau foto laporan"
              className="h-full w-full object-contain"
            />
          ) : (
            "Ambil atau unggah foto"
          )}
          <input
            ref={inputFoto}
            id="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => pilihFoto(e.target.files?.[0] ?? null)}
            disabled={mengirim}
            className="sr-only"
          />
        </label>
        <p className="text-sm text-[#4A5F75]">
          {foto ? "Ketuk kotak untuk mengganti foto." : "JPG, PNG, atau WEBP, maksimal 4 MB."}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="lok" className="text-sm font-semibold">2. Lokasi</label>
        <input
          id="lok"
          value={lokasi}
          onChange={(e) => setLokasi(e.target.value)}
          maxLength={100}
          disabled={mengirim}
          placeholder="Contoh: Jl. Mawar, RT 03"
          className="h-12 rounded-[10px] border border-[#9FB1C3] bg-white px-3 text-base"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="ket" className="text-sm font-semibold">3. Keterangan (boleh dikosongkan)</label>
        <input
          id="ket"
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          maxLength={500}
          disabled={mengirim}
          placeholder="Tinggi genangan, kondisi sekitar"
          className="h-12 rounded-[10px] border border-[#9FB1C3] bg-white px-3 text-base"
        />
      </div>

      <button
        type="button"
        onClick={kirim}
        disabled={mengirim}
        className="min-h-[52px] rounded-xl bg-[#16324F] text-[17px] font-bold text-white hover:bg-[#1f4468] active:bg-[#0f2236] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {mengirim ? "Mengirim..." : "Kirim Laporan"}
      </button>

      {error && (
        <p className="rounded-lg bg-[#FBE9E7] p-3 text-sm font-semibold text-[#8F1D17]" role="alert">
          {error}
        </p>
      )}
      {sukses && (
        <p className="rounded-lg bg-[#E3F2E9] p-3 text-sm font-semibold text-[#14532D]" role="status">
          {sukses} Laporan muncul di riwayat.
        </p>
      )}
    </section>
  );
}