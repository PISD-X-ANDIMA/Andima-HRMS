import { createBrowserClient } from "@supabase/ssr";
import { DB_API_BASE, DB_API_PATH, AUTH_COOKIE, DB_PUBLIC_KEY } from "@/lib/db/config";

// Klien "Supabase" untuk browser. Semua query/login kini dilayani /api/db (database PostgreSQL),
// jadi kode D1/D2/D3 yang memakai supabase.from(...), .rpc(...), .auth, .storage tidak perlu diubah.
export function createClient() {
  // Pakai origin asli supaya signed URL file (storage) bisa langsung dibuka browser.
  const url = typeof window === "undefined" ? DB_API_BASE : `${window.location.origin}${DB_API_PATH}`;
  return createBrowserClient(url, DB_PUBLIC_KEY, { cookieOptions: { name: AUTH_COOKIE } });
}
