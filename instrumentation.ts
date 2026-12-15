// Dijalankan sekali saat server Next.js mulai.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Kode D2 memanggil fetch(`${SUPABASE_URL}/rest/v1/...`) langsung; arahkan ke database.
    const { installGlobalDbFetch } = await import("@/lib/db/server-fetch");
    installGlobalDbFetch();

    const { startD1ReportScheduler } = await import("@/utils/d1ReportMailer");
    startD1ReportScheduler();
  }
}
