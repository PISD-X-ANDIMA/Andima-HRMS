import { createClient } from "@/utils/supabase/server";
import { SupabaseD4Repository } from "../../supabase/repository";
import type { D4AppRole } from "../../supabase/types";
import { databaseError } from "../../shared/errors";
import { effectiveRole } from "../../shared/rules";
import { ApiError } from "./http";

// Web gabungan: sesi login dibaca dari cookie bersama dan query dijalankan ke Neon (lib/neon).
// Aturan baris D4 (pengganti RLS) ditegakkan di lib/neon/d4-rules.ts; cek role di bawah tetap berlaku (TR-12, TR-13).
export async function d4Session() {
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new ApiError("UNAUTHENTICATED", "Sesi login tidak ditemukan. Silakan login kembali.");
  return { client, user: data.user, repository: new SupabaseD4Repository(client, data.user) };
}

export async function d4Access(session: Awaited<ReturnType<typeof d4Session>>): Promise<{ role: D4AppRole; employeeId: string }> {
  const { data, error } = await session.client.from("d4_user_access").select("app_role,employee_id").eq("auth_user_id", session.user.id).maybeSingle();
  if (error) throw databaseError(error, "Hak akses");
  if (!data) throw new ApiError("FORBIDDEN", "Akun ini belum diberi akses ke data HRMS.");
  const role = data.app_role as D4AppRole;
  return { role: role === "MANAGER" ? effectiveRole(role, await positionCode(session, data.employee_id)) : role, employeeId: data.employee_id as string };
}

async function positionCode(session: Awaited<ReturnType<typeof d4Session>>, employeeId: string | null) {
  if (!employeeId) return null;
  const { data: employee, error } = await session.client.from("d4_employee").select("position_id").eq("id", employeeId).maybeSingle();
  if (error) throw databaseError(error, "Hak akses");
  if (!employee?.position_id) return null;
  const { data: position, error: positionError } = await session.client.from("d3_positions").select("code").eq("id", employee.position_id).maybeSingle();
  if (positionError) throw databaseError(positionError, "Hak akses");
  return (position?.code as string | undefined) ?? null;
}

/** Create/update of performance, KPI, development, and training data is limited to HR and managers. */
export async function requireWriter() {
  const session = await d4Session();
  const access = await d4Access(session);
  if (access.role !== "HR" && access.role !== "MANAGER") throw new ApiError("FORBIDDEN", "Hanya HR atau manager yang dapat mengubah data ini.");
  // Every write is attributed to the actor's employee record and checked against self-assessment (SR-D4-EMP-23).
  if (!access.employeeId) throw new ApiError("FORBIDDEN", "Akun ini belum terhubung ke data pegawai.");
  return { ...session, access };
}
