"use client";

import { indicatorsFor, kpiSourceOf, scorableSet, type KpiCatalog } from "../../../kpi/catalog";
import { scaleMaxOf } from "../../../kpi/scale";
import type { KpiAssessmentLine } from "../../../supabase/types";
import { plainText, type Translate } from "../../../shared/text";
import { useLanguage } from "../../i18n/LanguageProvider";

/** Where the KPI set comes from: a D1 KPI definition, a D4 role kept until D1 maps the position, or the D4 catalog. */
export function catalogText(catalog: KpiCatalog, roleOrder: number, t: Translate = plainText) {
  const max = scaleMaxOf(catalog.version);
  const source = kpiSourceOf(catalog, roleOrder);
  if (source === "D1") return t("Definisi KPI D1 {code} · skala 1–{max}", { code: indicatorsFor(catalog, roleOrder)[0]?.d1_job_code ?? "", max });
  if (source === "D4-unmapped") return t("Katalog D4 {version}, posisi belum dipetakan D1 · skala 1–{max}", { version: catalog.version, max });
  return t("KPI Scorecard {version} · skala 1–{max}", { version: catalog.version, max });
}
/** FR-02.11: positions without a KPI role in the catalog get no scorecard; no mapping is invented for them. */
export const noKpiText = (version?: string, t: Translate = plainText) => version ? t("Posisi ini belum memiliki KPI di katalog {version}. Hubungi HR.", { version }) : t("Belum ada katalog KPI yang berlaku untuk periode ini. Hubungi HR.");

/** K6: the fixed target 85 is on the 1–100 scale, so a 1–5 scorecard (V3.1/V5.1) shows no target instead of "85". */
export const targetLabel = (target: string | null | undefined, definitionVersion?: string | null) => scaleMaxOf(definitionVersion) === 100 && target ? target : "—";

/** Integer raw score within the scale of the catalog version: 1–5 (V3.1, V5.1) or 1–100 (V6 onward). */
const validScore = (value: number | null, max = 5) => value !== null && Number.isInteger(value) && value >= 1 && value <= max;

/** Weighted = weight × raw score (FR-02.5); total = Σ weighted (FR-02.6). The raw score is the number typed in Actual (Q4). */
export function weighted(line: Pick<KpiAssessmentLine, "weight_percent" | "raw_score">, max = 5) {
  return validScore(line.raw_score, max) ? line.weight_percent * (line.raw_score ?? 0) / 100 : null;
}

/**
 * Total of a whole KPI set (weights 100), rounded to 2 decimals like the trigger d4_calculate_kpi_assessment;
 * null until every line is valid. The weights stand in for the old "five lines" check now that D1 sets the count.
 */
export function scorecardTotal(lines: readonly Pick<KpiAssessmentLine, "weight_percent" | "raw_score">[], max = 5) {
  if (!scorableSet(lines) || !lines.every((line) => validScore(line.raw_score, max))) return null;
  return Math.round(lines.reduce((sum, line) => sum + (weighted(line, max) ?? 0), 0) * 100) / 100;
}

/** Realisation text from the old Actual column (scorecards saved before Q4); a newer line holds its own score there. */
export function legacyRealisation(line: Pick<KpiAssessmentLine, "actual" | "raw_score">) {
  const text = String(line.actual ?? "").trim();
  return text && text !== String(line.raw_score) ? text : "";
}

/** Realisation cell of a saved line; old realisation text from the Actual column sits above the newer comment, without a prefix now that the column itself says Realisation. */
export function LineComment({ line }: { line: KpiAssessmentLine }) {
  const { t } = useLanguage();
  const realisation = legacyRealisation(line);
  if (!realisation) return <>{line.comment || "—"}</>;
  return <><span data-testid={`kpi-realisation-${line.indicator_order}`} title={t("Teks realisasi dari kolom Actual lama, sebelum Actual menjadi skor.")} className="block">{realisation}</span>{line.comment && <span className="block">{line.comment}</span>}</>;
}
