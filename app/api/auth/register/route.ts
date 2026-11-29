import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { query } from "@/lib/db";

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Data pendaftaran tidak sah." }, { status: 400 });
  }
  const nama = "nama" in body ? body.nama : undefined;
  const email = "email" in body ? body.email : undefined;
  const password = "password" in body ? body.password : undefined;
  const name = typeof nama === "string" ? nama.trim() : "";
  const address = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (name.length < 2 || name.length > 80) {
    return Response.json({ error: "Nama harus berisi 2 sampai 80 karakter." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) {
    return Response.json({ error: "Alamat email tidak valid." }, { status: 400 });
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 200) {
    return Response.json({ error: "Kata sandi harus berisi minimal 12 karakter." }, { status: 400 });
  }

  try {
    const [user] = await query<{ id: string; name: string; email: string; role: "warga" }>(
      `insert into app_user (name, email, password_hash, role)
       values ($1, $2, $3, 'warga') returning id::text as id, name, email, role`,
      [name, address, await hashPassword(password)],
    );
    await createSession(user.id);
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    if (error !== null && typeof error === "object" && "code" in error && error.code === "23505") {
      return Response.json({ error: "Email sudah terdaftar." }, { status: 409 });
    }
    console.error("POST /api/auth/register gagal:", error);
    return Response.json({ error: "Pendaftaran gagal. Coba lagi." }, { status: 500 });
  }
}
