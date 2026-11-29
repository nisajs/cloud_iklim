import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession, type User } from "@/lib/session";

const DUMMY_HASH = `scrypt$32768$${"0".repeat(32)}$${"0".repeat(128)}`;

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Data masuk tidak sah." }, { status: 400 });
  }
  const email = "email" in body ? body.email : undefined;
  const password = "password" in body ? body.password : undefined;
  const address = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!address || typeof password !== "string" || password.length > 200) {
    return Response.json({ error: "Email atau kata sandi tidak cocok." }, { status: 401 });
  }

  try {
    const [record] = await query<User & { password_hash: string }>(
      `select id::text as id, name, email, role, password_hash
       from app_user where email = $1`,
      [address],
    );
    const validPassword = await verifyPassword(password, record?.password_hash ?? DUMMY_HASH);
    if (!record || !validPassword) {
      return Response.json({ error: "Email atau kata sandi tidak cocok." }, { status: 401 });
    }
    await createSession(record.id);
    const user: User = {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
    };
    return Response.json({ user });
  } catch (error) {
    console.error("POST /api/auth/login gagal:", error);
    return Response.json({ error: "Masuk gagal. Coba lagi." }, { status: 500 });
  }
}
