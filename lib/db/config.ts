// Konfigurasi bersama lapisan database (aman diimpor dari browser maupun server).
//
// Kode D1/D2/D3 memakai supabase-js. supabase-js hanya memanggil HTTP API (PostgREST untuk tabel,
// GoTrue untuk login, Storage untuk file). API itu kini dilayani aplikasi ini sendiri di /api/db,
// yang menjalankan query ke database PostgreSQL. URL di bawah adalah alamat "palsu" yang dikenali
// oleh fetch khusus di server (lib/db/server-fetch.ts); di browser supabase-js memakai window.location.origin + /api/db.

export const DB_API_BASE = "http://db.local/api/db";
export const DB_API_PATH = "/api/db";

/** Nama cookie sesi login (sama untuk browser & server). */
export const AUTH_COOKIE = "sb-neon-auth-token";

/** Kunci publik pengganti anon key Supabase (bukan rahasia). */
export const DB_PUBLIC_KEY = "neon-public";

/** Alamat lama (sebelum lapisan ini diberi nama umum). Masih dikenali supaya nilai env lama, mis.
 *  NEXT_PUBLIC_SUPABASE_URL="http://neon.local/api/neon" di .env / Vercel, tetap berfungsi. */
const LEGACY_API_BASE = "http://neon.local/api/neon";
const LEGACY_API_PATH = "/api/neon";

export function isDbApiUrl(url: string) {
  return url.startsWith(DB_API_BASE) || url.startsWith(LEGACY_API_BASE);
}

/** Bagian path setelah prefix API (baru maupun lama), mis. "/api/db/rest/v1/x" -> "/rest/v1/x". */
export function stripDbApiPath(pathname: string) {
  for (const prefix of [DB_API_PATH, LEGACY_API_PATH]) {
    const index = pathname.indexOf(prefix);
    if (index >= 0) return pathname.slice(index + prefix.length);
  }
  return pathname;
}
