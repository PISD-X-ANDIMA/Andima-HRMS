// Modul (card) yang tampil di landing page, mengikuti aturan landing page Andima-MID
// (branch feature/B2-login, app/landing-page/page.tsx): card yang tidak boleh diakses tidak ditampilkan.
// MID memakai UUID jabatan/departemen; di sini dipakai kode dari d3_positions / d3_departments
// (UUID Sales Executive di MID tidak ada di database, kodenya COM-SLS).

export type LandingModuleId = "mid" | "commercial" | "customer_success" | "hr" | "it" | "finance";

export const LANDING_MODULE_ORDER: LandingModuleId[] = ["mid", "commercial", "customer_success", "hr", "it", "finance"];

export type LandingAccessInput = {
  /** d3_positions.code akun (mis. DIR-GEN, HCC-HR-MGR, COM-SLS). */
  positionCode: string | null;
  /** d3_departments.code akun (mis. HCC, IT, FAT, COM). */
  departmentCode: string | null;
};

const upper = (value: string | null) => (value ?? "").trim().toUpperCase();

export function getLandingModules({ positionCode, departmentCode }: LandingAccessInput): LandingModuleId[] {
  const position = upper(positionCode);
  const department = upper(departmentCode);
  const only = (...ids: LandingModuleId[]) => LANDING_MODULE_ORDER.filter((id) => ids.includes(id));

  // 1. Direktur: semua modul kecuali IT.
  if (position.startsWith("DIR-")) return LANDING_MODULE_ORDER.filter((id) => id !== "it");
  // 2. IT / SMKI: modul IT dan Human Resources.
  if (department === "IT" || position === "IT" || position.startsWith("IT-")) return only("it", "hr");
  // 3. Sales Executive & Manager of Customer Success: Commercial, Customer Success, Human Resources.
  if (position === "COM-SLS" || position === "COM-CS-MGR") return only("commercial", "customer_success", "hr");
  // 4. Field Agent: Commercial (CRM) saja, tanpa Customer Success.
  if (position === "COM-FA") return only("commercial", "hr");
  // 5. Lainnya: Human Resources untuk semua; Finance untuk departemen FAT; Commercial & Customer Success untuk COM.
  const allowed: LandingModuleId[] = ["hr"];
  if (department === "FAT") allowed.push("finance");
  if (department === "COM") allowed.push("commercial", "customer_success");
  return only(...allowed);
}
