import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/lib/db/config";
import { createClient } from "@/utils/supabase/server";
import type { AppRole } from "@/lib/access-rules";

/** Role D4 dari view d4_user_access (lib/db/d4-rules.ts), ditentukan dari jabatan. */
export type D4Role = "HR" | "MANAGER" | "MANAGEMENT" | "EMPLOYEE";

export type SidebarAccess = {
  appRole: AppRole | null;
  /** null = akun tidak punya identitas D4. */
  d4Role: D4Role | null;
  /** Kode pegawai akun ini (b2_register.employee_id), untuk tautan profil sendiri. */
  employeeCode: string | null;
};

/**
 * Role untuk menyusun menu sidebar, dibaca di server saat halaman dirender, supaya semua menu yang boleh
 * diakses langsung tampil (tidak menunggu query dari browser setelah halaman muncul).
 * Tanpa cookie login tidak ada query sama sekali (halaman publik tetap ringan).
 */
export async function getSidebarAccess(): Promise<SidebarAccess | null> {
  const cookieStore = await cookies();
  if (!cookieStore.getAll().some((cookie) => cookie.name.startsWith(AUTH_COOKIE))) return null;

  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;

    const [{ data: access, error: accessError }, { data: d4Access, error: d4Error }] = await Promise.all([
      supabase
        .from("b2_register")
        .select("app_role, employee_id")
        .eq("auth_user_id", userData.user.id)
        .eq("is_active", true)
        .maybeSingle(),
      supabase.from("d4_user_access").select("app_role").maybeSingle(),
    ]);

    if (accessError || d4Error) console.error("[sidebar] gagal membaca role:", accessError?.message ?? d4Error?.message);
    const code = typeof access?.employee_id === "string" ? access.employee_id.trim() : "";
    return {
      appRole: (access?.app_role as AppRole | undefined) ?? null,
      d4Role: (d4Access?.app_role as D4Role | undefined) ?? null,
      employeeCode: code || null,
    };
  } catch {
    // Sidebar membaca ulang role dari browser bila server gagal.
    return null;
  }
}
