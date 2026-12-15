import { handleDbRequest } from "@/lib/db/handler";

// API pengganti Supabase (PostgREST + Auth + Storage) di atas database PostgreSQL.
// Dipanggil oleh supabase-js dari browser. Lihat lib/db/handler.ts.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handle = (request: Request) => handleDbRequest(request);

export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE, handle as HEAD, handle as OPTIONS };
