"use client";

import { useState, type FormEvent } from "react";
import { catalogFor, KPI_TARGET } from "../../../kpi/catalog";
import { DAILY_SET_MISMATCH, scorecardLinesFromDaily, type DailyCompilation } from "../../../kpi/daily";
import { performanceBand, scaleMaxOf } from "../../../kpi/scale";
import { periodState, PERIOD_CLOSED } from "../../../shared/rules";
import { msg } from "../../../shared/text";
import { useD4, useSnapshot } from "../../data/D4DataProvider";
import { employeeById, formatDate, formatGap, formatPeriod, formatScore, thisMonth, today } from "../../data/selectors";
import { useLanguage } from "../../i18n/LanguageProvider";
import type { KpiAssessment } from "../../../supabase/types";
import { CharCount, FormError, FormModal, ModalActions, ReadOnlyField, TextAreaField, TextField } from "../../ui/forms";
import { Notice, StatusBadge } from "../../ui/primitives";
import { COMPILED_RULE } from "../daily/entry";

// The review saved last in this tab. The Performance Review list pins it when it opens next, so a review saved from a
// detail page, Daily KPI or the dashboard rises there too (team feedback, 30 Nov 2026: a revision saved there did not).
let lastSaved = "";
export const savedReviewId = () => lastSaved;
export const rememberSavedReview = (id: string) => { lastSaved = id; };

/**
 * B6 (client: manual input per period is a step back) and D4 notes, 4 Dec 2026: the only Performance Review is HR
 * finalizing the period's Daily KPI. Scores are read-only here; HR writes the realisation per KPI, the evaluation and the
 * reference. With `revision` it saves the period's one revision, compiled again from the same Daily KPI.
 */
export function FinalizeDailyModal({ employeeId, period, compiled, revision, onClose, onSaved }: { employeeId: string; period: string; compiled: DailyCompilation; revision?: KpiAssessment; onClose: () => void; onSaved?: (id: string) => void }) {
  const snapshot = useSnapshot();
  const { catalog: catalogSet, run, busy } = useD4();
  const { t, language } = useLanguage();
  const [notes, setNotes] = useState(revision?.generalNotes ?? "");
  const [evidence, setEvidence] = useState(revision?.evidenceReference ?? "");
  const [comments, setComments] = useState<string[]>(() => compiled.scores.map((_, index) => revision?.lines[index]?.comment ?? ""));
  const [confirmed, setConfirmed] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const employee = employeeById(snapshot, employeeId);
  const catalog = catalogSet && catalogFor(catalogSet, period);
  const lines = catalog?.version === compiled.definitionVersion ? scorecardLinesFromDaily(catalog, compiled) : [];
  const max = scaleMaxOf(compiled.definitionVersion);
  const band = performanceBand(compiled.total, compiled.definitionVersion);
  // The server stores the day of the save, also for a past period (lecturer review, 24 Nov 2026).
  const date = today();
  // A closed period still takes its first finalization; only its revision is refused (decision 8 Dec 2026).
  const closed = Boolean(revision) && periodState(period) === "closed";
  // The first finalization of a closed period is also its last: no revision follows (reviewer finding, 8 Dec 2026).
  const finalOnly = !revision && periodState(period) === "closed";
  // W2: entries saved after finalizing no longer count, so finalizing a month that is still running is confirmed first.
  const running = period === thisMonth();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (closed) { setError(t(PERIOD_CLOSED)); return; }
    if (!lines.length) { setError(t(DAILY_SET_MISMATCH)); return; }
    const missing = [!notes.trim() && [msg("Notes"), "input-catatan-evaluasi"], !evidence.trim() && [msg("Reference"), "input-evidence-reference"], running && !confirmed && [msg("konfirmasi periode berjalan"), "checkbox-finalize-running"]].filter((item) => item !== false);
    if (missing.length) {
      setError(t("Lengkapi {fields} sebelum finalisasi.", { fields: missing.map(([field]) => t(field)).join(", ") }));
      document.querySelector<HTMLElement>(`[data-testid="${missing[0][1]}"]`)?.focus();
      return;
    }
    setError("");
    const result = await run((source) => source.createKpiAssessment({ employeeId, roleOrder: compiled.roleOrder, period, status: "completed", lines: lines.map((line, index) => ({ ...line, comment: comments[index]?.trim() ?? "" })), generalNotes: notes, evidenceReference: evidence.trim(), revisionOf: revision?.id ?? null }),
      t(revision ? "Revisi Performance Review disimpan dari Daily KPI." : "Performance Review difinalisasi dari Daily KPI."));
    if (result.ok) { rememberSavedReview(result.value); onSaved?.(result.value); onClose(); } else setError(result.error);
  }

  return <FormModal size="lg" title={t(revision ? "Revise from Daily KPI" : "Finalize from Daily KPI")} description={t("Skor {period} dikompilasi dari {count} entri Daily KPI {name}. Skor tidak diubah di sini; isi Realisation per KPI, Evaluation & Recommendation, dan Reference lalu simpan.", { period: formatPeriod(period, language), count: compiled.days.length, name: employee?.fullName ?? "" })} onClose={onClose}
    footer={<ModalActions onCancel={onClose} busy={busy} submitLabel={t(revision ? "Save revision" : "Finalize")} disabled={closed} />}>
    <form id="d4-modal-form" onSubmit={submit} noValidate className="space-y-5">
      <FormError message={error} />
      {closed && <div data-testid="finalize-period-closed"><Notice tone="warning">{t(PERIOD_CLOSED)}</Notice></div>}
      {revision && !closed && <div data-testid="revision-confirmation"><Notice tone="warning">{t("Anda hanya dapat merevisi penilaian satu kali per periode. Periksa isian sebelum menyimpan revisi.")}</Notice></div>}
      {finalOnly && <div data-testid="finalize-period-final"><Notice tone="warning">{t("{period} sudah ditutup. Hasil finalisasi ini tidak bisa direvisi lagi, jadi periksa Realisasi, Evaluasi & Rekomendasi, dan Referensi sebelum menyimpan.", { period: formatPeriod(period, language) })}</Notice></div>}
      <div className="grid gap-4 sm:grid-cols-3">
        <ReadOnlyField label={t("Period")} testId="finalize-period" value={formatPeriod(period, language)} />
        <ReadOnlyField label={t("Evaluation date")} testId="finalize-date" value={formatDate(date, language)} />
        <ReadOnlyField label={t("Days compiled")} testId="finalize-days" value={compiled.days.length} />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table data-testid="finalize-lines" className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-app text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-3"><tr><th className="px-4 py-2.5">Core KPI</th><th className="px-4 py-2.5">{t("Weight")}</th><th className="px-4 py-2.5">Compiled 1–{max}</th><th className="px-4 py-2.5">Gap</th><th className="px-4 py-2.5">{t("Realisation")}</th></tr></thead>
          <tbody>{lines.map((line, index) => <tr key={line.indicator_order} className="border-t border-line"><td className="px-4 py-2.5 font-semibold">{line.kpi_name}</td><td className="px-4 py-2.5 tabular-nums">{line.weight_percent}%</td><td className="px-4 py-2.5 tabular-nums">{line.raw_score}</td><td className="px-4 py-2.5 tabular-nums text-ink-2">{formatGap(line.raw_score, compiled.definitionVersion, t)}</td><td className="min-w-[200px] px-4 py-2"><input data-testid={`input-komentar-${line.indicator_order}`} aria-label={t("Realisation {kpi}", { kpi: line.kpi_name })} aria-describedby={`realisation-count-${line.indicator_order}`} maxLength={500} placeholder={t("Realisation: contoh Tercapai, invoice terbit < 24 jam")} value={comments[index] ?? ""} onChange={(event) => setComments((all) => all.map((value, at) => at === index ? event.target.value : value))} className="h-9 w-full rounded-2xl border border-ink-3 px-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15" /><CharCount id={`realisation-count-${line.indicator_order}`} testId={`realisation-count-${line.indicator_order}`} value={comments[index] ?? ""} max={500} className="mt-1 block text-right" /></td></tr>)}</tbody>
          <tfoot className="border-t border-line bg-app"><tr><td colSpan={2} className="px-4 py-3 font-semibold">{t("Total")}</td><td colSpan={3} className="px-4 py-3 font-display text-base font-semibold tabular-nums">{formatScore(compiled.total, max)}
            {max === 100 && <span className="ml-2 font-sans text-xs font-normal text-ink-3">{t("gap {gap} dari target {target}", { gap: formatGap(compiled.total, compiled.definitionVersion, t), target: KPI_TARGET })}</span>}
            {band && <span className="ml-2 inline-block align-middle"><StatusBadge status={band} /></span>}</td></tr></tfoot>
        </table>
      </div>
      <p data-testid="compiled-rule" className="text-xs leading-5 text-ink-3">{t(COMPILED_RULE)}</p>
      <TextAreaField label={t("Evaluation & Recommendation")} testId="catatan-evaluasi" required maxLength={4000} value={notes} onChange={(event) => setNotes(event.target.value)} error={touched && !notes.trim() ? t("Notes wajib diisi.") : undefined}
        helper={t("Hasil evaluasi, area perbaikan, dan rencana pelatihan.")} />
      <TextField label={t("Reference")} testId="evidence-reference" required maxLength={500} value={evidence} onChange={(event) => setEvidence(event.target.value)} error={touched && !evidence.trim() ? t("Reference wajib diisi.") : undefined} helper={t("Nomor dokumen, tautan laporan, atau lokasi dokumen pencapaian KPI.")} />
      {running && <div className="rounded-xl bg-warning-bg px-4 py-3 text-xs leading-5 text-warning">
        <p>{t("{period} masih berjalan. Entri Daily KPI yang disimpan setelah finalisasi tidak lagi masuk ke skor ini.", { period: formatPeriod(period, language) })}</p>
        <label className="mt-2 flex items-center gap-2 font-semibold text-ink">
          <input type="checkbox" data-testid="checkbox-finalize-running" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} aria-invalid={touched && !confirmed}
            aria-describedby={touched && !confirmed ? "finalize-running-error" : undefined} className="size-4 accent-primary-600" />
          {t("Finalize now anyway")}
        </label>
      </div>}
      {/* On white, not on the warning tint: danger text on the tint stays under 4.5:1. */}
      {running && touched && !confirmed && <p id="finalize-running-error" className="-mt-3 text-xs text-danger">{t("Centang dulu untuk memfinalisasi periode yang masih berjalan.")}</p>}
    </form>
  </FormModal>;
}
