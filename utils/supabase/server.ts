import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { DB_API_BASE, AUTH_COOKIE, DB_PUBLIC_KEY } from "@/lib/db/config";
import { dbServerFetch } from "@/lib/db/server-fetch";

// Klien "Supabase" untuk Server Component / Route Handler, dijalankan langsung ke database (lib/db).
export async function createClient() {
  const cookieStore = await cookies();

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
          // Cookie write is unavailable from Server Components, but valid in route handlers.
        }
      },
    },
  });
}
