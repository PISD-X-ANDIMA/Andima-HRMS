import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { DB_API_BASE } from '@/lib/db/config';
import { dbServerFetch } from '@/lib/db/server-fetch';

// Klien untuk API route D1 (hanya di server). Memakai kunci server (SUPABASE_SERVICE_ROLE_KEY di .env.local)
// sehingga boleh menulis data D1; query dijalankan langsung ke database (lib/db).
export function getSupabaseApiClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local (kunci server untuk API D1).');
  }
  return createClient(DB_API_BASE, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: dbServerFetch },
  });
}
