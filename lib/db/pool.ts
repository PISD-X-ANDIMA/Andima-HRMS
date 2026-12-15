// Koneksi Postgres (server saja): Neon, Aiven, atau PostgreSQL lokal lewat DATABASE_URL.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Pool, type PoolClient } from "pg";

type DbGlobal = typeof globalThis & { __dbPool?: Pool };

/**
 * Sertifikat CA tambahan untuk penyedia yang memakai CA sendiri (mis. Aiven):
 *   DATABASE_CA_CERT       isi ca.pem (baris baru boleh ditulis \n; cocok untuk Vercel)
 *   DATABASE_CA_CERT_PATH  path ke ca.pem (relatif ke folder proyek; cocok untuk lokal/server sendiri)
 * Tanpa keduanya dipakai CA bawaan Node (cukup untuk Neon).
 */
function databaseCa(): string | undefined {
  const inline = process.env.DATABASE_CA_CERT?.trim();
  if (inline) return inline.replace(/\\n/g, "\n");
  const path = process.env.DATABASE_CA_CERT_PATH?.trim();
  if (path) return readFileSync(resolve(process.cwd(), path), "utf8");
  return undefined;
}

export function getPool() {
  const g = globalThis as DbGlobal;
  if (!g.__dbPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL belum diisi di .env.local");
    const disableSsl = /[?&]sslmode=disable\b/i.test(connectionString);
    // sslmode & channel_binding dibuang dari URL: node-postgres membiarkan sslmode di URL menimpa opsi `ssl` di bawah
    // (CA Aiven jadi diabaikan). SSL diatur penuh lewat `ssl`: sertifikat & nama host selalu diperiksa (setara verify-full).
    const cleanedConnectionString = connectionString
      .replace(/([?&])(channel_binding|sslmode)=[^&]*/g, "$1")
      .replace(/([?&])&+/g, "$1")
      .replace(/[?&]+$/, "");
    // Batas koneksi database dipakai bersama semua server yang menyala (Aiven paket gratis: 20). Di Vercel setiap
    // instance punya pool sendiri dan instance bisa banyak, jadi pool dibuat kecil dan koneksi menganggur cepat ditutup.
    // DB_POOL_MAX bisa dipakai untuk menyetel ulang tanpa mengubah kode.
    const serverless = Boolean(process.env.VERCEL);
    const poolMax = Number(process.env.DB_POOL_MAX) || (serverless ? 3 : 10);
    g.__dbPool = new Pool({
      // SSL aktif kecuali sslmode=disable (PostgreSQL lokal/Tailscale).
      connectionString: cleanedConnectionString,
      ssl: disableSsl ? false : { rejectUnauthorized: true, ca: databaseCa() },
      max: poolMax,
      idleTimeoutMillis: serverless ? 5_000 : 30_000,
      connectionTimeoutMillis: 15_000,
      // Transaksi yang tertinggal terbuka (mis. instance Vercel dibekukan di tengah request) diputus database setelah
      // 30 detik, supaya tidak menahan slot koneksi dan kunci baris.
      idle_in_transaction_session_timeout: 30_000,
    });
  }
  return g.__dbPool;
}

/** Klaim yang dibaca SQL lewat current_setting('request.jwt.claim.sub') — pengganti auth.uid() Supabase. */
export type RequestClaims = { sub?: string; role: string; session_id?: string; email?: string };

/**
 * Jalankan fn dalam satu transaksi. Zona waktu UTC (sama seperti Supabase) dan klaim login
 * dipasang per transaksi, jadi fungsi SQL yang membaca "user saat ini" tetap bekerja.
 */
export async function withTransaction<T>(
  claims: RequestClaims,
  fn: (client: PoolClient) => Promise<T>,
  options: { rollback?: boolean } = {},
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query(
      `select set_config('TimeZone', 'UTC', true),
              set_config('request.jwt.claim.sub', $1, true),
              set_config('request.jwt.claim.role', $2, true),
              set_config('request.jwt.claims', $3, true)`,
      [claims.sub ?? "", claims.role, JSON.stringify(claims)],
    );
    const result = await fn(client);
    // Prefer: tx=rollback (PostgREST) -> jalankan lalu batalkan; berguna untuk uji coba tanpa mengubah data.
    await client.query(options.rollback ? "rollback" : "commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
