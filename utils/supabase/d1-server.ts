// Klien server versi D1: menerima cookieStore secara eksplisit (sinkron). Query dijalankan ke database.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { DB_API_BASE, AUTH_COOKIE, DB_PUBLIC_KEY } from "@/lib/db/config";
import { dbServerFetch } from "@/lib/db/server-fetch";

export const createClient = (cookieStore: Awaited<ReturnType<typeof cookies>>) => {
  return createServerClient(DB_API_BASE, DB_PUBLIC_KEY, {
    cookieOptions: { name: AUTH_COOKIE },
    global: { fetch: dbServerFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component: abaikan, proxy yang memperbarui sesi.
        }
      },
    },
  });
};
