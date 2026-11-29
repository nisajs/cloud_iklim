import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";

export type Role = "petugas" | "warga";
export type User = { id: string; name: string; email: string; role: Role };

const COOKIE = "siaga_session";
const UMUR_SESI_MS = 7 * 24 * 60 * 60 * 1000;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + UMUR_SESI_MS);
  await query("delete from auth_session where expires_at <= now()");
  await query(
    "insert into auth_session (token_hash, user_id, expires_at) values ($1, $2, $3)",
    [hashToken(token), userId, expires],
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    // COOKIE_SECURE=false dibutuhkan saat production dilayani lewat HTTP biasa; browser menolak cookie Secure di sana.
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [user] = await query<User>(
    `select u.id::text as id, u.name, u.email, u.role
     from auth_session s join app_user u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  return user ?? null;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) {
    await query("delete from auth_session where token_hash = $1", [hashToken(token)]);
  }
  jar.delete(COOKIE);
}

export async function requireRole(role: Role): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(user.role === "petugas" ? "/" : "/warga");
  return user;
}

export async function apiUser(role?: Role): Promise<User | Response> {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  if (role && user.role !== role) {
    return Response.json({ error: "Akses tidak diizinkan." }, { status: 403 });
  }
  return user;
}
