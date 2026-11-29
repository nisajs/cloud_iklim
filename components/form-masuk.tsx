"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function FormMasuk() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function masuk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.user) {
        setError(result?.error ?? "Gagal masuk. Coba lagi.");
        return;
      }
      router.replace(result.user.role === "petugas" ? "/" : "/warga");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center px-5 py-10">
      <div className="mb-7 border-b-4 border-[#16324F] pb-4">
        <p className="text-sm font-semibold text-[#4A5F75]">SiagaIklim</p>
        <h1 className="mt-2 text-3xl font-bold">Masuk</h1>
        <p className="mt-2 text-[#4A5F75]">Masuk untuk membuka dashboard petugas atau warga.</p>
      </div>
      <form onSubmit={masuk} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-semibold">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-12 rounded-[10px] border border-[#9FB1C3] bg-white px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324F]"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-sm font-semibold">Kata sandi</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-12 rounded-[10px] border border-[#9FB1C3] bg-white px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324F]"
          />
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-[#B3261E]">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="min-h-12 rounded-xl bg-[#16324F] px-4 font-bold text-white hover:bg-[#1f4468] active:bg-[#0f2236] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324F] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Memeriksa akun..." : "Masuk"}
        </button>
      </form>
      <p className="mt-6 text-sm text-[#4A5F75]">
        Warga belum punya akun? <Link href="/daftar" className="font-bold text-[#16324F] underline hover:text-[#4A5F75] active:text-[#16324F]">Daftar warga</Link>
      </p>
    </main>
  );
}
