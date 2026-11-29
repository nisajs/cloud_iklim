"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { role?: "petugas" | "warga" };

export default function Navbar({ role = "petugas" }: Props) {
  const pathname = usePathname();
  const links = role === "petugas"
    ? [{ href: "/", label: "Dashboard petugas" }, { href: "/simulator", label: "Simulator" }]
    : [{ href: "/warga", label: "Dashboard warga" }];

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 bg-[#16324F] px-5 py-4 text-white sm:px-8">
      <b className="text-xl">SiagaIklim Cloud</b>
      <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? "page" : undefined}
            className={`rounded-lg px-4 py-3 ${
              pathname === link.href ? "bg-[#3E5C7D]" : "hover:bg-white/10 active:bg-white/20"
            }`}
          >
            {link.label}
          </Link>
        ))}
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="min-h-11 rounded-lg border border-white/60 px-4 py-2 hover:bg-white/10 active:bg-white/20">
            Keluar
          </button>
        </form>
      </nav>
    </header>
  );
}