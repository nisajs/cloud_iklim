import { promisify } from "node:util";
import { randomBytes, scrypt } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import pg from "pg";
import { muatEnv } from "./env.mjs";

muatEnv();
if (!process.env.DATABASE_URL && !process.env.PGDATABASE) {
  throw new Error("Isi koneksi PostgreSQL di .env.local terlebih dahulu.");
}

const rl = createInterface({ input: stdin, output: stdout });
const nama = (await rl.question("Nama petugas: ")).trim();
const email = (await rl.question("Email petugas: ")).trim().toLowerCase();
rl.close();

function tanyaKataSandi() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Jalankan perintah ini dari terminal interaktif.");
  }
  stdout.write("Kata sandi (minimal 12 karakter): ");
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = "";
    function selesai(error) {
      stdin.removeListener("data", baca);
      stdin.setRawMode(false);
      stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    }
    function baca(buffer) {
      for (const char of buffer.toString()) {
        if (char === "\u0003") return selesai(new Error("Dibatalkan."));
        if (char === "\r" || char === "\n") return selesai();
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    }
    stdin.on("data", baca);
  });
}

const password = await tanyaKataSandi();
if (nama.length < 2 || nama.length > 80) throw new Error("Nama harus berisi 2 sampai 80 karakter.");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw new Error("Email tidak valid.");
if (password.length < 12 || password.length > 200) throw new Error("Kata sandi harus berisi 12 sampai 200 karakter.");

const salt = randomBytes(16);
const derive = promisify(scrypt);
const key = await derive(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
const passwordHash = `scrypt$32768$${salt.toString("hex")}$${key.toString("hex")}`;
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL || undefined });
try {
  await pool.query(
    "insert into app_user (name, email, password_hash, role) values ($1, $2, $3, 'petugas')",
    [nama, email, passwordHash],
  );
  console.log(`Akun petugas ${email} berhasil dibuat.`);
} finally {
  await pool.end();
}
