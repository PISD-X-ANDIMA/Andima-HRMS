"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Eye, Target } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { followUpOf } from "../../../shared/rules";
import type { D4LiveSnapshot, KpiAssessment, KpiDailyEntry } from "../../../supabase/types";
import { useD4, useSnapshot } from "../../data/D4DataProvider";
import { catalogFor, KPI_TARGET, type KpiCatalog } from "../../../kpi/catalog";
import { NO_TRAINING, orgFilters, periodOptions, byProgress, byRecent, canAssess, canFinalize, canWrite, currentCompetencyStatus, currentGap, departmentOf, developmentNeeds, employeeById, employeeMeta, employeeSearchText, evaluationsOf, formatDate, formatGap, formatPeriod, formatScore, formatScorecard, includesText, lastSavedBy, listScore, pendingCompilation, positionOf, scorecardsOf, trainingHistory, trainings, trainingsOf, visibleEmployees } from "../../data/selectors";
import { DataTable, PagedList, PersonCell } from "../../ui/DataTable";
import { FilterBar, FormModal, PeriodFilter, SearchInput, SelectFilter, SortFilter } from "../../ui/forms";
import { DetailHeader, NotFound, PageHeader, Timeline } from "../../ui/layout";
import { RowActionMenu } from "../../ui/RowActionMenu";
import { Button, ButtonLink, Card, ClampedText, Notice, SavedNotice, slug, statusLabel, StatusBadge } from "../../ui/primitives";
import { LineComment, targetLabel, weighted } from "../kpi/KpiFormModal";
import { dailyEntriesOf, type DailyCompilation } from "../../../kpi/daily";
import { HIGH_ABOVE, performanceBand, scaleMaxOf, scoreText, UNDER_BELOW } from "../../../kpi/scale";
import { averageScores, BANDS, COMPETENCY_ORDER, competencySlices, dashboardAlerts, defaultPeriod, employeeHistory, gapRanking, matchesDashboardFilters, needsWithoutTrainingOf, openNeedCount, performanceDays, performanceSlices, profilePeriod, reviewCounts, trainingsInProgress, validScorecard, withoutKpiRole, type AlertTarget, type DashboardAlert, type Slice } from "./summary";
import { SummaryTiles, type SummaryRow } from "./SummaryTiles";
import { D3FeedbackCard } from "./D3FeedbackCard";
import { DevelopmentFormModal } from "../development/DevelopmentModals";
import { FinalizeDailyModal } from "../kpi/FinalizeDailyModal";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useUrlFilters } from "./url-filters";

/** `notPassed`: the latest training is Completed but Not Passed, "awaiting" until HR records a follow-up (K2). */
type Row = SummaryRow & { openNeeds: number; training?: string; notPassed?: "awaiting" | "followed"; base?: Row };

/** A Daily KPI entry read as a scorecard, so the per-day view reuses the category, average and filter rules. */
const dayRecord = (entry: KpiDailyEntry): KpiAssessment => ({ ...entry, status: "completed", evaluationDate: entry.entryDate, evaluatorName: "", generalNotes: "", evidenceReference: null, actor: "" });

/** One period per employee: the selected period, else the latest started scorecard, else the latest started evaluation (FR-06.1). */
function periodData(snapshot: D4LiveSnapshot, employeeId: string, period: string) {
  const scorecards = scorecardsOf(snapshot, employeeId).filter((item) => item.status === "completed");
  const evaluations = evaluationsOf(snapshot, employeeId).filter((item) => item.status === "completed");
  const selected = period || profilePeriod(scorecards.map((item) => item.period), evaluations.map((item) => item.period));
  return { period: selected, scorecard: scorecards.find((item) => item.period === selected), evaluation: evaluations.find((item) => item.period === selected) };
}

/**
 * Dashboard KPI Orang (FR-D4-004): a read-only per-employee summary of the other five features.
 * It reads the same snapshot as the detail pages (FR-06.8), creates no data of its own and shows no achieved
 * label (FR-06.10). Above the table, over the rows already listed (Interview D4, 14 Oct 2026): headline counts,
 * performance-category and competency donuts, the competencies with the most gaps, and alerts for HR follow-up.
 */
export function DashboardPage() {
  const snapshot = useSnapshot();
  // An employee's list would only ever hold themselves, so their home is their own profile.
  return snapshot.role === "EMPLOYEE" ? <EmployeeProfilePage employeeId={snapshot.actorEmployeeId} own /> : <PeopleDashboard />;
}

function PerformanceFilters({ daily, day, dayOptions, set }: {
  daily: boolean; day: string; dayOptions: string[]; set: (key: "view" | "day") => (value: string) => void;
}) {
  const { t, language } = useLanguage();
  return <>
    <SelectFilter label={t("Performance view")} testId="performance-view" emptyOption={false} value={daily ? "daily" : "period"} onChange={(value) => set("view")(value === "daily" ? value : "")}
      options={[{ value: "period", label: t("Per period") }, { value: "daily", label: t("Per day") }]} />
    {daily && day && <SelectFilter label={t("Date")} testId="performance-day" emptyOption={false} value={day} onChange={set("day")} options={dayOptions.map((item) => ({ value: item, label: formatDate(item, language) }))} />}
  </>;
}

function PeopleDashboard() {
  const snapshot = useSnapshot();
  const { catalog: catalogSet } = useD4();
  const { t, language } = useLanguage();
  // `tile` is the open summary dialog: in the URL, so Back from a page opened in it shows the dialog again (30 Nov 2026).
  const { values: { q: search, position, department, period, band, competency, training, tile, sort, view, day: dayParam }, set, reset } = useUrlFilters(["q", "position", "department", "period", "band", "competency", "training", "tile", "sort", "view", "day"]);
  // "Last updated" on this page: the latest record of any kind saved for the employee, as every column reads one.
  const changed = useMemo(() => lastSavedBy(snapshot.kpiAssessments ?? [], snapshot.performance, snapshot.kpiDaily ?? [], snapshot.trainingVersions, snapshot.developmentVersions, snapshot.competency), [snapshot]);
  const periods = useMemo(() => periodOptions(snapshot), [snapshot]);
  // Opens on the latest month with Performance Review figures, not on an empty month the shared list also offers.
  const shown = period || defaultPeriod([...new Set([...(snapshot.kpiAssessments ?? []), ...snapshot.performance, ...(snapshot.kpiDaily ?? [])].map((item) => item.period))].sort().reverse());
  const catalog = useMemo(() => catalogSet && shown ? catalogFor(catalogSet, shown) : null, [catalogSet, shown]);
  const listScale = scaleMaxOf(catalog?.version);
  const daily = view === "daily";
  const { dayOptions, day } = useMemo(() => performanceDays(snapshot.kpiDaily ?? [], shown, dayParam), [snapshot, shown, dayParam]);

  const rows = useMemo<Row[]>(() => visibleEmployees(snapshot).map((employee) => {
    // Every row shows the same period: the chosen one, else the latest period that has started (bug 20).
    const data = periodData(snapshot, employee.id, shown);
    const employeeTrainings = trainingsOf(snapshot, employee.id);
    const latest = employeeTrainings[0];
    return {
      employee, position: positionOf(snapshot, employee)?.title ?? "—", period: data.period, scorecard: data.scorecard,
      // Shown in the table until HR finalizes it; the charts and counts use finalized scorecards only.
      compiled: data.period ? pendingCompilation(snapshot, employee.id, data.period) : null,
      gap: currentCompetencyStatus(snapshot, employee),
      openNeeds: openNeedCount(snapshot, employee.id),
      needTraining: needsWithoutTrainingOf(snapshot, employee.id).length,
      training: latest?.status,
      notPassed: latest?.status === "Completed" && latest.result === "Not Passed" ? (followUpOf(trainingHistory(snapshot, latest.trainingId)) ? "followed" as const : "awaiting" as const) : undefined,
      trainingInProgress: trainingsInProgress(snapshot, employee.id).length > 0,
    };
  }).map((row): Row => {
    if (!daily) return row;
    const entry = day ? dailyEntriesOf(snapshot.kpiDaily ?? [], row.employee.id, shown).find((item) => item.entryDate === day) : undefined;
    return { ...row, base: row, scorecard: entry && dayRecord(entry), compiled: null };
  }).filter((row) => includesText(employeeSearchText(snapshot, row.employee), search) && (!position || row.employee.positionId === position) && (!department || row.employee.departmentId === department)
    && matchesDashboardFilters(row, { band, competency, training }))
    // Compiled (waiting for HR) first, then without a Performance Review for the period, then reviewed.
    .sort(sort === "updated" ? byRecent((row) => changed.get(row.employee.id), (row) => row.employee.fullName) : byProgress((row) => row.compiled ? 0 : row.scorecard ? 2 : 1, (row) => row.employee.fullName)), [snapshot, search, position, department, shown, band, competency, training, sort, changed, daily, day]);

  const noKpi = withoutKpiRole(snapshot, rows, catalog);
  const org = orgFilters(snapshot, t, department, position, set("department"), set("position"));
  const profileHref = (row: Row) => {
    const query = new URLSearchParams();
    if (row.period) query.set("period", row.period);
    if (daily) query.set("view", "daily");
    if (daily && day) query.set("day", day);
    return `/dashboard/employee/${row.employee.id}${query.size ? `?${query}` : ""}`;
  };

  return <>
    <PageHeader title={t("People Dashboard")} subtitle={t("KPI, performance, gap kompetensi, development, dan training per pegawai untuk periode yang sama.")} />
    {/* The dashboard always shows one period, so there is no "All" choice (decision 13 Nov 2026); it starts on the latest one that has started. */}
    <FilterBar canReset={Boolean(search || position || department || period || band || competency || training || sort || view || dayParam)} onReset={reset}
      search={<SearchInput value={search} onChange={set("q")} placeholder={t("Search name or position")} />}
      period={<PeriodFilter testId="latest-period" emptyOption={false} value={shown} onChange={set("period")} options={periods.map((item) => ({ value: item, label: formatPeriod(item, language) }))} />}>
      {snapshot.role !== "EMPLOYEE" && <SelectFilter {...org.department} />}
      {snapshot.role !== "EMPLOYEE" && <SelectFilter {...org.position} />}
      <PerformanceFilters daily={daily} day={day} dayOptions={dayOptions} set={set} />
      {/* FR-D4-004 B: performance category (1–100 scorecards only); the Katalon id keeps the old "categories" name. */}
      {snapshot.role !== "EMPLOYEE" && <SelectFilter label={t("Performance")} testId="all-categories" value={band} onChange={set("band")} options={BANDS.map((item) => ({ value: item, label: t(item) }))} />}
      {snapshot.role !== "EMPLOYEE" && <SelectFilter label={t("Competency status")} testId="all-competency-status" value={competency} onChange={set("competency")} options={COMPETENCY_ORDER.map((item) => ({ value: item, label: t(item) }))} />}
      {snapshot.role !== "EMPLOYEE" && <SelectFilter label={t("Training status")} testId="all-training-status" value={training} onChange={set("training")} options={["Planned", "In Progress", "Completed", "Cancelled", NO_TRAINING].map((item) => ({ value: item, label: t(statusLabel(item)) }))} />}
      {snapshot.role !== "EMPLOYEE" && <SortFilter value={sort} onChange={set("sort")} />}
    </FilterBar>
    {daily && !dayOptions.length && <Notice>{t("Belum ada Daily KPI pada periode ini, jadi tampilan per hari masih kosong. Pilih periode lain atau tampilan per periode.")}</Notice>}
    {/* The tiles count the period (finalized reviews, training), whichever view the table shows. */}
    <SummaryTiles snapshot={snapshot} rows={rows.map((row) => row.base ?? row)} period={shown} noKpi={noKpi} open={tile} onOpen={set("tile")} />
    {snapshot.role !== "EMPLOYEE" && rows.length > 0 && <>
      <div className="grid gap-6 xl:grid-cols-3">
        <PerformanceCard rows={rows} catalog={catalog} noKpi={noKpi.length} daily={daily} />
        <CompetencyCard rows={rows} />
        <GapRankingCard snapshot={snapshot} rows={rows} />
      </div>
      <AlertsCard snapshot={snapshot} rows={rows.map((row) => row.base ?? row)} period={shown} />
    </>}
    <DataTable<Row> rows={rows} noun="employees" rowKey={(row) => row.employee.id}
      emptyTitle={t("Tidak ada pegawai yang cocok")} emptyText={snapshot.role === "EMPLOYEE" ? t("Ubah kata kunci atau periode, lalu coba lagi.") : t("Ubah kata kunci, filter, atau periode, lalu coba lagi.")}
      columns={[
        { key: "employee", header: t("Employee"), cell: (row) => <PersonCell name={row.employee.fullName} code={row.employee.employeeId} /> },
        // Position and department share one column so the nine summary columns fit at 1440px.
        { key: "position", header: t("Position / Department"), wrap: true, secondary: true, cell: (row) => <><span className="block">{row.position}</span><span className="block text-xs text-ink-3">{departmentOf(snapshot, row.employee)?.name ?? "—"}</span></> },
        // No Period column: every row shows the period chosen in the filter, which the filter bar already says (24 Nov 2026).
        { key: "kpi", header: daily ? `${t("Daily KPI")} (/${listScale})` : `Total KPI (/${listScale})`, className: "tabular-nums", cell: (row) => <ScoreCell scorecard={row.scorecard} compiled={row.compiled} listScale={listScale} /> },
        { key: "gap", header: t("Competency"), cell: (row) => <StatusBadge status={row.gap} /> },
        { key: "needs", header: t("Open dev."), className: "tabular-nums", secondary: true, cell: (row) => row.openNeeds || "—" },
        // Wraps so "Completed, awaiting follow-up" takes two lines; on one line the table scrolled sideways at 1024 and 768 px.
        { key: "training", header: t("Training"), wrap: true, cell: (row) => row.notPassed ? <><span data-testid="training-not-passed" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-warning-bg px-2.5 py-1 text-[11px] font-semibold leading-none text-warning"><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{t("Not Passed")}</span>
          {/* The stored status stays visible, since the training status filter matches on it. */}
          <span className="mt-1 block text-xs text-ink-3">{row.notPassed === "awaiting" ? t("Completed, awaiting follow-up") : t("Completed")}</span>
          <NeedTrainingLine count={row.needTraining} /></> : row.training ? <><StatusBadge status={row.training} /><NeedTrainingLine count={row.needTraining} /></>
          : row.needTraining ? <StatusBadge status={NO_TRAINING} /> : "—" },
      ]}
      actions={(row) => <RowActionMenu label={t("Actions for {name}", { name: row.employee.fullName })} actions={[
        { label: t("View Detail"), testId: "view-detail", icon: <Eye />, href: profileHref(row) },
        { label: daily ? t("View Daily KPI") : t("View Performance Review"), testId: "view-penilaian", icon: <Target />, href: daily ? `/daily-kpi/${row.employee.id}?period=${shown}` : row.scorecard ? `/performance/scorecard/${row.scorecard.id}` : `/performance/history/${row.employee.id}` },
      ]} />} />
  </>;
}

/** Under a training status: the employee's other requirements still waiting for a training, which the status alone hides. */
function NeedTrainingLine({ count }: { count: number }) {
  const { t } = useLanguage();
  return count ? <span data-testid="training-need-count" className="mt-1 block text-xs text-ink-3">{t("{count} requirement belum punya training.", { count })}</span> : null;
}

const BAND_COLORS: Record<string, string> = {
  "under-performance": "var(--color-warning)", "average-performance": "var(--color-info)", "high-performance": "var(--color-success)",
};
const COMPETENCY_COLORS: Record<string, string> = {
  met: "var(--color-success)", "insufficient-data": "var(--color-warning)", gap: "var(--color-danger)", "not-evaluated": "var(--color-neutral)",
};

const RING_R = 40;
const RING = 2 * Math.PI * RING_R;
/** Surface gap between slices in viewBox units (about 2px at the 144px size), so neighbours read apart without a stroke. */
const SLICE_GAP = 1.5;

/**
 * Donut (a pie with the total in the middle) for part-to-whole at a glance. SVG arcs with a surface gap, a native
 * tooltip per slice, and a legend with counts and shares that doubles as the table view.
 */
function Donut({ name, slices, colors, center, centerLabel }: { name: string; slices: readonly Slice[]; colors: Record<string, string>; center: number; centerLabel: string }) {
  const drawn = slices.filter((slice) => slice.count > 0);
  const sum = drawn.reduce((total, slice) => total + slice.count, 0);
  const share = (count: number) => sum ? Math.round((count / sum) * 100) : 0;
  const arcs = drawn.map((slice, index) => ({ slice, start: (drawn.slice(0, index).reduce((total, item) => total + item.count, 0) / sum) * RING, length: (slice.count / sum) * RING }));
  const colorOf = (key: string) => colors[key] ?? "var(--color-neutral)";
  const { t } = useLanguage();
  return <div className="flex flex-wrap items-center gap-6">
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={`${name}: ${drawn.map((slice) => `${t(slice.label)} ${slice.count}`).join(", ") || t("belum ada data")}`}>
        {!arcs.length && <circle cx="50" cy="50" r={RING_R} fill="none" stroke="var(--color-line)" strokeWidth="12" />}
        {arcs.map(({ slice, start, length }) => {
          const dash = arcs.length > 1 ? Math.max(length - SLICE_GAP, 0.5) : length;
          return <circle key={slice.key} data-testid={`slice-${slice.key}`} cx="50" cy="50" r={RING_R} fill="none" stroke={colorOf(slice.key)} strokeWidth="12" strokeDasharray={`${dash} ${RING - dash}`} strokeDashoffset={-start}>
            <title>{`${t(slice.label)}: ${slice.count} (${share(slice.count)}%)`}</title>
          </circle>;
        })}
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-semibold tabular-nums text-ink">{center}</span>
        <span className="text-[11px] text-ink-3">{centerLabel}</span>
      </div>
    </div>
    <ul className="min-w-0 space-y-2 text-sm">
      {slices.map((slice) => <li key={slice.key} data-testid={`legend-${slice.key}`} className="flex items-center gap-2">
        <span aria-hidden="true" className="size-3 shrink-0 rounded-sm" style={{ background: colorOf(slice.key) }} />
        <span className="text-ink-2">{t(slice.label)}</span>
        <span className="font-semibold tabular-nums text-ink">{slice.count}</span>
        <span className="text-xs text-ink-3">({share(slice.count)}%)</span>
      </li>)}
    </ul>
  </div>;
}

/** Under / Average / High from the total of the Core KPI, for the period listed (Interview D4, 14 Oct 2026). */
function PerformanceCard({ rows, catalog, noKpi, daily }: { rows: readonly Row[]; catalog: KpiCatalog | null; noKpi: number; daily?: boolean }) {
  const { slices, rated, total } = performanceSlices(rows);
  const averages = averageScores(rows);
  const { missing, unscored } = reviewCounts(rows);
  const compiled = rows.filter((row) => row.compiled).length;
  const { t } = useLanguage();
  // Information, not an alert: some positions have no KPI by design and only a catalog migration adds one.
  const noKpiNote = noKpi > 0 && <p data-testid="kpi-no-role" className="mt-2 text-sm text-ink-2">{t("{count} pegawai tidak bisa diberi Performance Review karena posisinya tidak punya KPI di katalog {version}.", { count: noKpi, version: catalog?.version ?? "" })}</p>;
  // R6: mid-month every score is still Compiled, which is progress, not an empty period.
  const compiledNote = compiled > 0 && <p data-testid="kpi-compiled-count" className="mt-2 text-sm text-ink-2">{t("{count} pegawai sudah punya skor Compiled dari Daily KPI, menunggu finalisasi menjadi Performance Review.", { count: compiled })}</p>;
  if (rated) return <Card title={t("Performance category")} testId="performance-pie">
    <Donut name={t("Performance category")} slices={slices} colors={BAND_COLORS} center={rated} centerLabel={t("dari {total} pegawai", { total })} />
    {noKpiNote}
    <p className="mt-4 text-xs leading-5 text-ink-3">{`${t("Total Core KPI: di bawah {under} Under, {under}–{high} Average, di atas {high} High.", { under: UNDER_BELOW, high: HIGH_ABOVE })}${total > rated ? ` ${t("{count} pegawai belum punya kategori.", { count: total - rated })}` : ""}`}</p>
  </Card>;
  // Per day the rows hold that day's Daily KPI, so the period wording below ("no Performance Review") would be wrong.
  if (daily) return <Card title={t("Performance")} testId="performance-pie"><p data-testid="kpi-daily-empty" className="text-sm text-ink-3">{t("Belum ada Daily KPI berskala 1–100 pada tanggal ini.")}</p></Card>;
  // No 1–100 scorecard yet: an empty donut says nothing, so show the period's average Total KPI instead.
  return <Card title={t("Performance")} testId="performance-pie">
    {missing < total ? <div data-testid="kpi-average">
      {averages.map((item) => <p key={item.scaleMax} className="flex items-baseline gap-2">
        <span className="font-display text-3xl font-semibold tabular-nums text-ink">{scoreText(item.average)}</span>
        <span className="text-sm text-ink-2">{t("/ {scale} rata-rata Total KPI · {count} scorecard", { scale: item.scaleMax, count: item.count })}</span>
      </p>)}
      <p className="mt-2 text-sm text-ink-2">{t("{missing} dari {total} pegawai belum punya Performance Review pada periode ini.", { missing, total })}{unscored ? ` ${t("{count} scorecard tidak dihitung dalam rata-rata karena datanya tidak valid.", { count: unscored })}` : ""}</p>
    </div> : <p className="text-sm text-ink-3">{t("Belum ada Performance Review pada periode ini.")}</p>}
    {missing >= total && <ButtonLink href="/performance" size="sm" testId="kpi-open-performance" className="mt-3">{t("Buka Performance Review")}</ButtonLink>}
    {compiledNote}
    {noKpiNote}
    <p className="mt-4 text-xs leading-5 text-ink-3">{t("Kategori Under / Average / High berlaku mulai scorecard skala 1–100 (V6, Nov 2026).")}</p>
  </Card>;
}

function CompetencyCard({ rows }: { rows: readonly Row[] }) {
  const { t } = useLanguage();
  return <Card title={t("Competency status")} testId="competency-pie">
    <Donut name={t("Competency status")} slices={competencySlices(rows)} colors={COMPETENCY_COLORS} center={rows.length} centerLabel={t("employees")} />
  </Card>;
}

const GAP_BARS = 5;

/** Ranked bars: which competencies have the most open gaps among the listed, assessed employees. */
function GapRankingCard({ snapshot, rows }: { snapshot: D4LiveSnapshot; rows: readonly Row[] }) {
  const ranking = gapRanking(snapshot, rows);
  const top = ranking.slice(0, GAP_BARS);
  const max = top[0]?.count ?? 0;
  const { t } = useLanguage();
  return <Card title={t("Top competency gaps")} testId="competency-gap-ranking">
    {top.length ? <ol className="space-y-3">
      {top.map((item) => <li key={item.id} data-testid={`gap-bar-${slug(item.name)}`} title={t("{name}: {count} pegawai", { name: item.name, count: item.count })}>
        <p className="truncate text-sm text-ink-2">{item.name}</p>
        <div className="mt-1 flex items-center gap-3">
          <div className="h-2.5 flex-1"><div className="h-full rounded-r-[4px]" style={{ width: `${(item.count / max) * 100}%`, background: "var(--color-danger)" }} /></div>
          <span className="w-8 text-right text-sm font-semibold tabular-nums text-ink">{item.count}</span>
        </div>
      </li>)}
    </ol> : <p className="text-sm text-ink-3">{t("Tidak ada gap kompetensi terbuka pada daftar ini.")}</p>}
    {top.length > 0 && <p className="mt-4 text-xs leading-5 text-ink-3">{t("Jumlah pegawai dengan gap terbuka per kompetensi, dari pegawai yang sudah dinilai.")}{ranking.length > GAP_BARS ? ` ${t("{count} kompetensi lain juga punya gap.", { count: ranking.length - GAP_BARS })}` : ""}</p>}
  </Card>;
}

type AlertForm = { kind: "assign" | "finalize"; target: AlertTarget };

const ALERT_PAGES: Record<string, string> = { performance: "Performance Review", "daily-kpi": "Daily KPI", competency: "Competency Gap", training: "Training Tracking" };

/**
 * Alerts that ask HR or a manager to act (29 Nov 2026), laid out as on the group site andima-hrms-pi (user request,
 * 30 Nov 2026): the title, one sentence with the count, the first names right under it, and small buttons (text links until 7 Dec 2026). HR and managers
 * get Assign training or Finalize, which opens its form here for one person, or for several a list of the people with
 * the button for each. Everyone gets Open at the top right: the page of the one person, or the list showing only the
 * alert's rows. A row about the user themself only links, and says why.
 */
function AlertsCard({ snapshot, rows, period }: { snapshot: D4LiveSnapshot; rows: readonly Row[]; period: string }) {
  const { t } = useLanguage();
  const alerts = dashboardAlerts(snapshot, rows, period, undefined, t);
  const writer = canWrite(snapshot);
  const [form, setForm] = useState<AlertForm | null>(null);
  const [saved, setSaved] = useState<{ text: string; href: string } | null>(null);
  const [peopleFor, setPeopleFor] = useState<DashboardAlert | null>(null);
  const start = (alert: DashboardAlert, target: AlertTarget) => { setPeopleFor(null); setForm({ kind: alert.kind as AlertForm["kind"], target }); };
  // Finalizing is HR's alone (D4 notes, 4 Dec 2026); assigning training stays with HR and managers.
  const canAct = (alert: DashboardAlert) => (target: AlertTarget) => alert.kind === "finalize" ? canFinalize(snapshot, target.employeeId) : writer && canAssess(snapshot, target.employeeId);
  const compiled = form?.kind === "finalize" && form.target.period ? pendingCompilation(snapshot, form.target.employeeId, form.target.period) : null;
  // A writer's own row only links (assertNotSelf), so the row says why instead of leaving a lone Open link.
  // Finalizing is HR's alone, so an own unfinalized month waits for another HR (review, 5 Dec 2026). A Manager gets no
  // own-row note on a finalize alert: the alert-note already says HR finalizes, and "another HR" would be wrong for them.
  const ownNote = (alert: DashboardAlert, target: AlertTarget) => writer && target.employeeId === snapshot.actorEmployeeId
    && (alert.kind !== "finalize" || snapshot.role === "HR")
    ? <span data-testid="alert-own-row" className="block text-xs text-ink-3">{alert.kind === "finalize" ? t("Data Anda sendiri: difinalisasi HR lain.") : t("Data Anda sendiri: ditindaklanjuti HR atau manager lain.")}</span> : null;
  return <Card title={t("Alerts")} testId="dashboard-alerts">
    {saved && <div className="mb-3"><SavedNotice text={saved.text} href={saved.href} /></div>}
    {/* One list with a line between every two alerts, as before 29 Nov: two headed groups left the last follow-up and the
        Daily KPI heading without one (team feedback, 30 Nov 2026). dashboardAlerts already puts the Daily KPI alerts last. */}
    {alerts.length ? <ul className="divide-y divide-line">
      {alerts.map((alert) => {
        const one = alert.targets.length === 1 ? alert.targets[0] : null;
        return <li key={alert.key} data-testid={`alert-${alert.key}`} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
          <div className="min-w-0 flex-1">
            {/* Open goes in the title row, top right as in the photo the user sent (30 Nov 2026), which also puts it before
                the follow-up below in the tab order. */}
            <div className="flex items-start justify-between gap-3">
              <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold text-ink">{alert.title}{alert.label && <span data-testid={`alert-label-${alert.key}`} className="rounded-full bg-warning-bg px-2 py-0.5 text-[11px] font-semibold text-warning">{alert.label}</span>}</p>
              <AlertLink href={alert.href} testId={one ? `alert-${alert.key}-${one.employeeId}` : `alert-${alert.key}`} />
            </div>
            <p className="mt-0.5 text-sm text-ink-2"><span className="font-semibold tabular-nums">{alert.count}</span> {alert.detail}</p>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
              {/* Pak Emanuel, 17 Nov 2026: who an alert is about must be readable on the dashboard itself. */}
              <div className="min-w-0"><p className="text-xs text-ink-3">{alert.people.slice(0, 3).join(", ")}{alert.people.length > 3 && ` ${t("dan {count} lainnya", { count: alert.people.length - 3 })}`}</p>
                {one && ownNote(alert, one)}
                {/* Christa, 4 Dec 2026: a manager found only Open here and asked where Finalize went; it is HR's alone. */}
                {alert.kind === "finalize" && snapshot.role !== "HR" && <p data-testid={`alert-note-${alert.key}`} className="mt-0.5 text-xs text-ink-3">{alert.action}</p>}</div>
              {alert.button && (one ? canAct(alert)(one) : alert.targets.some(canAct(alert))) && <Button variant="secondary" size="sm" data-testid={one ? `btn-alert-${alert.key}-${one.employeeId}` : `btn-alert-people-${alert.key}`}
                onClick={() => one ? start(alert, one) : setPeopleFor(alert)} className="ml-auto">{alert.button}</Button>}
            </div>
          </div>
        </li>;
      })}
    </ul> : <p data-testid="alerts-empty" className="text-sm text-ink-3">{t("Tidak ada alert untuk daftar ini.")}</p>}
    {peopleFor && <FormModal title={peopleFor.title} description={[`${peopleFor.count} ${peopleFor.detail}`, writer && peopleFor.action].filter(Boolean).join(" ")} onClose={() => setPeopleFor(null)}
      footer={<Button data-testid="btn-close-alert-people" onClick={() => setPeopleFor(null)}>{t("Close")}</Button>}>
      <PagedList id="alert-people" items={peopleFor.targets} itemKey={(target) => target.href} noun="employees">{(visible) =>
      <ul data-testid="alert-people" className="divide-y divide-line">{visible.map((target) => <li key={target.href} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2.5 first:pt-0 last:pb-0">
        <span className="min-w-0"><span className="block truncate text-sm text-ink">{target.name}</span>{ownNote(peopleFor, target)}</span>
        <AlertActions alert={peopleFor} target={target} canAct={canAct(peopleFor)(target)} onStart={start} />
      </li>)}</ul>}</PagedList>
    </FormModal>}
    {form?.kind === "assign" && form.target.scorecardId && <DevelopmentFormModal employeeId={form.target.employeeId} sourceType="performance_context" sourceRef={form.target.scorecardId} onClose={() => setForm(null)}
      onSaved={(needId) => setSaved({ text: t("Development requirement untuk {name} tersimpan.", { name: form.target.name }), href: `/development/${needId}` })} />}
    {form?.kind === "finalize" && compiled && form.target.period && <FinalizeDailyModal employeeId={form.target.employeeId} period={form.target.period} compiled={compiled} onClose={() => setForm(null)}
      onSaved={(id) => setSaved({ text: t("Performance Review {name} tersimpan dari Daily KPI.", { name: form.target.name }), href: `/performance/scorecard/${id}` })} />}
  </Card>;
}

/** One person's follow-up, for HR and managers when it is done on the dashboard, and the Open link to their page. */
function AlertActions({ alert, target, canAct, onStart }: { alert: DashboardAlert; target: AlertTarget; canAct: boolean; onStart: (alert: DashboardAlert, target: AlertTarget) => void }) {
  const id = `${alert.key}-${target.employeeId}`;
  return <span className="flex flex-wrap items-center justify-end gap-2">
    {canAct && alert.button && <Button variant="secondary" size="sm" data-testid={`btn-alert-${id}`} onClick={() => onStart(alert, target)}>{alert.button}</Button>}
    <AlertLink href={target.href} testId={`alert-${id}`} />
  </span>;
}

/** A bare "Open", as in the user's photo (30 Nov 2026): at 320 px "Open Performance Review" took 200 of the title row's
 *  210 px. The page name stays in the accessible name, so a screen reader's list of links does not repeat "Open". A small
 *  button since 7 Dec 2026, like every action (no text links); its testid gets the "link-" prefix from ButtonLink. */
function AlertLink({ href, testId }: { href: string; testId: string }) {
  const { t } = useLanguage();
  return <ButtonLink href={href} size="sm" testId={testId} label={t("Buka {page}", { page: t(ALERT_PAGES[href.split(/[/?]/)[1]] ?? "") })}
    icon={<ArrowUpRight aria-hidden="true" className="order-last size-4 shrink-0" />}>{t("Buka")}</ButtonLink>;
}

function ScoreCell({ scorecard, compiled, listScale }: { scorecard?: KpiAssessment; compiled?: DailyCompilation | null; listScale: number }) {
  const { t } = useLanguage();
  if (!scorecard && compiled) return <span className="text-ink">{listScore(compiled.total, compiled.definitionVersion, listScale)}<span className="mt-1 block"><StatusBadge status="Compiled" /></span></span>;
  if (!scorecard) return <>—</>;
  if (!validScorecard(scorecard)) return <span className="text-xs font-semibold text-danger">{t("Invalid data")}</span>;
  const band = performanceBand(scorecard.overallScore, scorecard.definitionVersion);
  return <span className="font-semibold text-ink">{listScore(scorecard.overallScore, scorecard.definitionVersion, listScale)}{band && <span className="mt-1 block"><StatusBadge status={band} /></span>}</span>;
}

function SourceLink({ href, children }: { href: string; children?: ReactNode }) {
  const { t } = useLanguage();
  return <ButtonLink href={href} size="sm" testId="view-source" icon={<ArrowUpRight aria-hidden="true" className="order-last size-4" />}>{children ?? t("View source")}</ButtonLink>;
}

export function EmployeeProfilePage({ employeeId, own = false }: { employeeId: string; own?: boolean }) {
  const snapshot = useSnapshot();
  const { t, language } = useLanguage();
  const { values: { period, view, day: dayParam }, set } = useUrlFilters(["period", "view", "day"]);
  const employee = employeeById(snapshot, employeeId);
  if (!employee || !visibleEmployees(snapshot).some((item) => item.id === employeeId)) return <NotFound what={t("Employee")} backHref="/dashboard" backLabel={t("Back to People Dashboard")} />;
  // Periods with Daily KPI count too, so a row the dashboard shows as Compiled opens on the same period here.
  const periods = [...new Set([...[...scorecardsOf(snapshot, employee.id), ...evaluationsOf(snapshot, employee.id)].filter((item) => item.status === "completed").map((item) => item.period),
    ...(snapshot.kpiDaily ?? []).filter((item) => item.employeeId === employee.id).map((item) => item.period)])].sort().reverse();
  const selected = /^\d{4}-(0[1-9]|1[0-2])$/.test(period) ? period : defaultPeriod(periods);
  if (selected && !periods.includes(selected)) periods.unshift(selected);
  const { period: shown, scorecard: monthly, evaluation } = periodData(snapshot, employee.id, selected);
  const daily = view === "daily";
  const entries = snapshot.kpiDaily ?? [];
  const { dayOptions, day } = performanceDays(snapshot.role === "EMPLOYEE" ? entries.filter((item) => item.employeeId === employee.id) : entries, shown ?? "", dayParam);
  const entry = daily && day && shown ? dailyEntriesOf(entries, employee.id, shown).find((item) => item.entryDate === day) : undefined;
  const scorecard = daily ? entry && dayRecord(entry) : monthly;
  const compiled = !daily && !scorecard && shown ? pendingCompilation(snapshot, employee.id, shown) : null;
  const gap = currentGap(snapshot, employee);
  const competencyStatus = currentCompetencyStatus(snapshot, employee);
  const needs = developmentNeeds(snapshot).filter((item) => item.employeeId === employee.id);
  const employeeTraining = trainings(snapshot).filter((item) => item.employeeId === employee.id);
  // K10: an employee only ever sees their own profile, whatever URL opened it, so it is always "My Performance".
  const self = own || snapshot.role === "EMPLOYEE";
  // One sentence for the dictionary; the period sits in <strong> between its two halves.
  const showing = t("Menampilkan periode {period} untuk KPI dan performance.").split("{period}");
  const target = (definitionVersion?: string | null) => scaleMaxOf(definitionVersion) === 100 ? `${t("Target")} ${KPI_TARGET} · ` : "";

  return <>
    <DetailHeader crumbs={self ? [{ label: "HRMS" }, { label: t("My Performance") }] : [{ label: "HRMS" }, { label: t("People Dashboard"), href: "/dashboard" }, { label: t("Employee") }]}
      name={employee.fullName} meta={employeeMeta(snapshot, employee, t)} />
    <FilterBar period={<PeriodFilter testId="latest-period" emptyOption={false} value={shown ?? ""} onChange={set("period")} options={periods.map((item) => ({ value: item, label: formatPeriod(item, language) }))} />}>
      <PerformanceFilters daily={daily} day={day} dayOptions={dayOptions} set={set} />
      {!daily && <p className="text-sm text-ink-3">{showing[0]}<strong className="text-ink">{formatPeriod(shown, language)}</strong>{showing[1]}</p>}
    </FilterBar>
    {scorecard && !validScorecard(scorecard) && <Notice tone="warning">{t("Total bobot KPI di scorecard periode ini tidak 100%.")}{canWrite(snapshot) ? ` ${t("Periksa datanya di halaman Performance Review sebelum digunakan.")}` : ""}</Notice>}
    <div className="grid gap-6 xl:grid-cols-2">
      {/* Full width on xl: KPI rows with six columns do not fit half a 1440 px layout. */}
      {/* An employee's compiled score comes from their own Daily KPI; the performance history has no entry for it yet (K10). */}
      <Card title={daily ? t("Daily KPI") : t("Performance Review")} className="xl:col-span-2" actions={<SourceLink href={daily ? (self ? "/daily-kpi" : `/daily-kpi/${employee.id}?period=${shown ?? ""}`) : scorecard ? `/performance/scorecard/${scorecard.id}` : compiled && self ? "/daily-kpi" : evaluation ? `/performance/${evaluation.id}` : `/performance/history/${employee.id}`} />} padded={false}>
        {scorecard ? <div className="overflow-x-auto"><table data-testid="dashboard-kpi-table" className="w-full max-sm:block sm:min-w-[480px] text-left text-sm">
          <thead className="max-sm:sr-only bg-app text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-3"><tr><th className="py-2.5 pl-5 pr-2.5">Core KPI</th><th className="px-2.5 py-2.5">{t("Weight")}</th><th className="px-2.5 py-2.5">{t("Target")}</th><th className="px-2.5 py-2.5">{t("Actual")}</th><th className="px-2.5 py-2.5 text-right">{t("Weighted")}</th><th className="py-2.5 pl-2.5 pr-5">{daily ? t("Comment") : t("Realisation")}</th></tr></thead>
          <tbody className="max-sm:block">{scorecard.lines.map((line) => <tr key={line.indicator_order} data-testid={`kpi-line-${line.indicator_order}`} className="border-t border-line max-sm:grid max-sm:grid-cols-4 max-sm:gap-y-2 max-sm:px-4 max-sm:py-3">
            <td className="col-span-4 font-semibold sm:py-2.5 sm:pl-5 sm:pr-2.5">{line.kpi_name}</td>
            <td className="tabular-nums sm:p-2.5"><span aria-hidden className="block text-xs text-ink-3 sm:hidden">{t("Weight")}</span>{line.weight_percent}%</td>
            <td className="sm:p-2.5"><span aria-hidden className="block text-xs text-ink-3 sm:hidden">{t("Target")}</span>{targetLabel(line.target, scorecard.definitionVersion)}</td>
            <td className="tabular-nums sm:p-2.5"><span aria-hidden className="block text-xs text-ink-3 sm:hidden">{t("Actual")}</span>{line.raw_score ?? "—"}</td>
            <td className="text-right tabular-nums sm:p-2.5"><span aria-hidden className="block text-xs text-ink-3 sm:hidden">{t("Weighted")}</span>{scoreText(weighted(line, scaleMaxOf(scorecard.definitionVersion)))}</td>
            <td data-testid={`dashboard-kpi-comment-${line.indicator_order}`} className="col-span-4 text-ink-2 sm:min-w-[160px] sm:py-2.5 sm:pl-2.5 sm:pr-5"><span aria-hidden className="block text-xs text-ink-3 sm:hidden">{daily ? t("Comment") : t("Realisation")}</span><ClampedText lines={2}><LineComment line={line} /></ClampedText></td>
          </tr>)}</tbody>
          <tfoot className="border-t border-line bg-app max-sm:block"><tr className="max-sm:flex max-sm:items-center max-sm:justify-between"><td colSpan={4} className="py-2.5 pl-5 pr-2.5 font-semibold">{t("Total")} ({daily ? formatDate(day, language) : formatPeriod(scorecard.period, language)})</td><td className="whitespace-nowrap px-2.5 py-2.5 text-right font-display font-semibold tabular-nums">{formatScorecard(scorecard)}<span data-testid="dashboard-kpi-gap" className="block font-sans text-xs font-normal text-ink-3">{target(scorecard.definitionVersion)}Gap {formatGap(scorecard.overallScore, scorecard.definitionVersion, t)}</span></td><td className="max-sm:hidden" /></tr></tfoot>
        </table></div> : daily ? <p data-testid="profile-daily-empty" className="px-6 pb-6 text-sm text-ink-3">{day ? t("No daily entry for this date.") : t("Belum ada Daily KPI pada periode ini, jadi tampilan per hari masih kosong. Pilih periode lain atau tampilan per periode.")}</p>
          : compiled ? <div data-testid="dashboard-kpi-compiled" className="px-6 pb-6">
          {/* Same number and badge as the dashboard row; not final, so the charts and the completion count leave it out. */}
          <p className="font-display text-lg font-semibold tabular-nums text-ink">{formatScore(compiled.total, scaleMaxOf(compiled.definitionVersion))}</p>
          <div className="mt-1"><StatusBadge status="Compiled" /></div>
          {/* R5: the employee sees the target and how far the score is from it. */}
          {target(compiled.definitionVersion) && <p data-testid="dashboard-kpi-compiled-gap" className="mt-2 text-sm text-ink-2">{target(compiled.definitionVersion)}Gap {formatGap(compiled.total, compiled.definitionVersion, t)}</p>}
          <p className="mt-2 text-sm text-ink-3">{self ? t("Dikompilasi dari {count} entri Daily KPI: rata-rata tiap KPI dibulatkan, lalu dibobot. Belum difinalisasi HR.", { count: compiled.days.length })
            : t("Dikompilasi dari {count} entri Daily KPI: rata-rata tiap KPI dibulatkan, lalu dibobot. Belum difinalisasi HR, jadi belum dihitung di grafik dan Performance Review complete.", { count: compiled.days.length })}</p>
        </div> : evaluation ? <p data-testid="dashboard-kpi-legacy" className="px-6 pb-6 text-sm text-ink-3">{t("Periode ini punya evaluasi lama, dicatat sebelum KPI dan Notes digabung, jadi tanpa skor KPI. Isinya ada di kartu Evaluation & Recommendation.")}</p>
          : <p className="px-6 pb-6 text-sm text-ink-3">{t("Belum ada Performance Review untuk periode ini.")}</p>}
      </Card>
      {/* FR-04.3: the evaluation card shows the notes of the Performance Review (older records: the separate evaluation). */}
      {!daily && <Card title={t("Evaluation & Recommendation")} testId="performance-evaluation" actions={<SourceLink href={scorecard ? `/performance/scorecard/${scorecard.id}` : evaluation ? `/performance/${evaluation.id}` : `/performance/history/${employee.id}`} />}>
        {scorecard?.generalNotes ? <><p className="text-sm text-ink-2">{formatPeriod(scorecard.period, language)} · {formatDate(scorecard.evaluationDate, language)} · Evaluator {scorecard.evaluatorName || "—"}</p><ClampedText className="mt-3 text-sm text-ink">{scorecard.generalNotes}</ClampedText></>
          : evaluation ? <><p className="text-sm text-ink-2">{formatPeriod(evaluation.period, language)} · {formatDate(evaluation.evaluationDate, language)} · Evaluator {evaluation.evaluator || "—"}</p><ClampedText className="mt-3 text-sm text-ink">{evaluation.generalNotes || "—"}</ClampedText></>
          : <p className="text-sm text-ink-3">{t("Belum ada notes untuk periode ini.")}</p>}
      </Card>}
      <Card title={t("Competency Gap")} testId="competency-gap" actions={<SourceLink href={`/competency/${employee.id}`} />}>
        {/* Same status as the dashboard table and Competency Gap list; the findings below are a live comparison with D3 skills. */}
        <p data-testid="profile-competency-status" className="mb-3 flex flex-wrap items-center gap-2 text-sm text-ink-2">{t("Status")} <StatusBadge status={competencyStatus} /></p>
        {competencyStatus === "Not Evaluated" && gap?.findings.length ? <p className="mb-3 text-xs leading-5 text-ink-3">{t("Belum ada penilaian tersimpan untuk posisi ini. Daftar di bawah membandingkan data skill saat ini dengan persyaratan posisi.")}</p> : null}
        {gap?.findings.length ? <ul className="space-y-2.5">{gap.findings.map((item) => <li key={item.requirementId} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{item.competencyName} <span className="text-ink-3">· level {item.actualLevel ?? "—"} / min. {item.requiredLevel}</span></span><StatusBadge status={item.status} /></li>)}</ul>
          : <p className="text-sm text-ink-3">{t("Belum ada persyaratan untuk posisi ini.")}</p>}
      </Card>
      <Card title={t("Development & Training")} actions={<SourceLink href="/development" />}>
        {needs.length ? <PagedList id="profile-needs" items={needs} itemKey={(need) => need.needId} noun="requirements">{(visible) => <ul className="space-y-3">{visible.map((need) => {
          const linked = employeeTraining.filter((item) => item.developmentNeedId === need.needId);
          return <li key={need.needId} className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/development/${need.needId}`} data-testid={`dev-need-${need.needId}`} className="text-sm font-semibold hover:text-primary-600 hover:underline">{need.objective}</Link><StatusBadge status={need.status} /></div>
            <p className="mt-1.5 text-xs text-ink-3">{linked.length ? linked.map((item) => `${item.activity} (${t(statusLabel(item.status))}, ${formatDate(item.date, language)})`).join(" · ") : t("Belum ada training")}</p>
          </li>;
        })}</ul>}</PagedList> : <p className="text-sm text-ink-3">{t("Belum ada development requirement.")}</p>}
      </Card>
      <D3FeedbackCard snapshot={snapshot} employeeId={employee.id} self={self} />
      <Card title={t("Employee history")} testId="employee-history" className="xl:col-span-2">
        <Timeline empty={t("Belum ada riwayat penilaian, development, atau training untuk pegawai ini.")} entries={employeeHistory(snapshot, employee.id, t)} />
        <p className="mt-4 text-xs leading-5 text-ink-3">{t("Gabungan riwayat Competency Gap, Performance Review, Development Requirement, dan Training, terbaru di atas. Riwayat posisi hanya dari penilaian perubahan posisi; aplikasi ini tidak menyimpan riwayat jabatan.")}</p>
      </Card>
    </div>
  </>;
}
