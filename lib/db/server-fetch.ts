// fetch versi server: request ke DB_API_BASE dijalankan langsung di proses ini (tanpa HTTP),
// request lain diteruskan ke fetch biasa.
import { isDbApiUrl } from "@/lib/db/config";
import { handleDbRequest } from "@/lib/db/handler";

type FetchGlobal = typeof globalThis & { __dbOriginalFetch?: typeof fetch };

function originalFetch(): typeof fetch {
  const g = globalThis as FetchGlobal;
  return g.__dbOriginalFetch ?? g.fetch;
}

function requestUrl(input: RequestInfo | URL) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

export const dbServerFetch: typeof fetch = async (input, init) => {
  if (!isDbApiUrl(requestUrl(input))) return originalFetch()(input, init);
  const request = input instanceof Request ? new Request(input, init) : new Request(requestUrl(input), init);
  return handleDbRequest(request);
};

/**
 * Pasang dbServerFetch sebagai fetch global di server, supaya kode D2 yang memanggil
 * fetch(`${SUPABASE_URL}/rest/v1/...`) secara langsung juga diarahkan ke database.
 */
export function installGlobalDbFetch() {
  const g = globalThis as FetchGlobal;
  if (g.__dbOriginalFetch) return;
  g.__dbOriginalFetch = g.fetch;
  g.fetch = dbServerFetch;
}
