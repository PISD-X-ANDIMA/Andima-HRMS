import { catalogFor, indicatorsFor, roleForPosition, scorableSet } from "../../kpi/catalog";
import { FINALIZE_HR_ONLY, finalizedLines } from "../../kpi/daily";
import type { KpiAssessmentLine } from "../../supabase/types";
import { assertFinalizablePeriod, assertNotSelf, assertPeriodRevision, localToday, PERIOD_NOT_STARTED } from "../../shared/rules";
import { ApiError, employeeFilter, enforce, field, optionalUuid, readJson } from "../_lib/http";
import { loadCatalogSet } from "../kpi-catalog";
import { d4Session, requireWriter } from "../_lib/session";

export const FUTURE_PERIOD = PERIOD_NOT_STARTED;

/** GET /api/d4/kpi-assessments?employee_id= — KPI scorecards, newest first. */
export async function listAssessments(request: Request) {
  const { repository } = await d4Session();
  const employeeId = employeeFilter(request);
  return ((await repository.loadSnapshot()).kpiAssessments ?? []).filter((item) => !employeeId || item.employeeId === employeeId);
}

/** GET /api/d4/kpi-assessments/:id */
export async function getAssessment(id: string) {
  const { repository } = await d4Session();
  const assessment = (await repository.loadSnapshot()).kpiAssessments?.find((item) => item.id === id);
  if (!assessment) throw new ApiError("NOT_FOUND", "KPI scorecard tidak ditemukan.");
  return assessment;
}

/**
 * POST /api/d4/kpi-assessments — HR finalizes an employee's Daily KPI for a period (D4 notes, 4 Dec 2026: no separate
 * period assessment). The catalog version is the one in force for the period, the KPI role the one mapped to the
 * employee's position (FR-02.1/FR-02.11; D1's KPI since 20261124130000). The scores are compiled here from the stored
 * Daily KPI, whatever the client sends; only each line's realisation text comes from the request. Weighted and total
 * scores are calculated by the database trigger.
 */
export async function createAssessment(request: Request) {
  const { client, repository, access } = await requireWriter();
  if (access.role !== "HR") throw new ApiError("FORBIDDEN", FINALIZE_HR_ONLY);
  const body = await readJson(request);
  // FR-D4-002 defines no draft scorecard; every saved scorecard is complete.
  const status = field.oneOf(body, "status", ["completed"] as const);
  const roleOrder = typeof body.roleOrder === "number" ? body.roleOrder : NaN;
  const employeeId = field.uuid(body, "employeeId");
  const period = field.period(body, "period");
  const catalog = catalogFor(await loadCatalogSet(client), period);
  if (!catalog) throw new ApiError("VALIDATION_FAILED", `Belum ada katalog KPI yang berlaku untuk periode ${period}.`);
  const indicators = indicatorsFor(catalog, roleOrder);
  const snapshot = await repository.loadSnapshot();
  const { reference } = snapshot;
  const employee = reference.employees.find((item) => item.id === employeeId);
  if (!employee) throw new ApiError("NOT_FOUND", "Pegawai tidak ditemukan.");
  const evaluatorName = reference.employees.find((item) => item.id === access.employeeId)?.fullName;
  if (!evaluatorName) throw new ApiError("FORBIDDEN", "Akun ini belum terhubung ke data pegawai.");
  enforce(() => assertNotSelf(access.employeeId, employeeId));
  // Before the revision rule: "already saved, save as a revision" would send HR to a revision that is refused too.
  enforce(() => assertFinalizablePeriod(snapshot.kpiAssessments ?? [], employeeId, period));
  enforce(() => assertPeriodRevision(snapshot.kpiAssessments ?? [], employeeId, period, optionalUuid(body, "revisionOf"), "Scorecard"));
  if (roleForPosition(catalog, employee.positionId) !== roleOrder) throw new ApiError("VALIDATION_FAILED", "Set KPI yang dipilih bukan milik posisi pegawai ini.");
  if (!scorableSet(indicators)) throw new ApiError("VALIDATION_FAILED", "Role KPI tidak ditemukan di katalog, atau total bobotnya tidak 100%.");
  const sent = Array.isArray(body.lines) ? body.lines as unknown[] : [];
  const comments = indicators.map((_, index) => {
    const raw = sent[index];
    return raw && typeof raw === "object" ? field.text(raw as Record<string, unknown>, "comment", { required: false, max: 500 }) : "";
  });
  let lines: KpiAssessmentLine[] = [];
  enforce(() => { lines = finalizedLines(catalog, snapshot.kpiDaily ?? [], employeeId, period, roleOrder, comments); });
  const generalNotes = field.text(body, "generalNotes", { required: false, max: 4000 }).trim();
  if (!generalNotes) throw new ApiError("VALIDATION_FAILED", "Notes wajib diisi.");
  // Interview D4 (14 Oct 2026): evidence is required.
  const evidenceReference = field.text(body, "evidenceReference", { required: false, max: 500 }).trim();
  if (!evidenceReference) throw new ApiError("VALIDATION_FAILED", "Reference wajib diisi.");
  // The evaluation date is the day it is saved (WIB), whatever the client sends: a back-dated review reads as written
  // earlier than it was (lecturer review, 24 Nov 2026). Set here, not checked, so a form left open past midnight still saves.
  const evaluationDate = localToday();
  const id = await repository.saveKpiAssessment({
    definitionVersion: catalog.version,
    employeeId, roleOrder, roleName: indicators[0].role_name,
    period, evaluationDate,
    evaluatorName,
    status, lines,
    // FR-D4-001 v3.1: one Penilaian Kinerja = the position's KPI + notes + evidence, all required.
    generalNotes,
    evidenceReference,
  });
  return { id, definitionVersion: catalog.version };
}
