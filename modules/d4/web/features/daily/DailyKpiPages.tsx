"use client";

import { Check, CheckCheck, CheckCircle2, Eye, History, Target } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { bandRun, compileDaily, dailyEntriesOf, dailyHistoryOf, type DailyCompilation } from "../../../kpi/daily";
import { catalogFor, indicatorsFor, KPI_TARGET, roleForPosition, scorableSet, targetOf } from "../../../kpi/catalog";
import { performanceBand, scaleMaxOf, typedScore } from "../../../kpi/scale";
import { canFillDaily } from "../../../shared/rules";
import { msg, type Language } from "../../../shared/text";
import type { EmployeeReference } from "../../../shared/types";
import type { KpiAssessment, KpiDailyEntry } from "../../../supabase/types";
import { useD4, useSnapshot } from "../../data/D4DataProvider";
import { periodOptions, byProgress, byRecent, canFinalize, departmentOf, employeeById, employeeMeta, employeeSearchText, formatDate, formatDateTime, formatGap, formatPeriod, formatScore, includesText, lastSavedBy, positionOf, scorecardsOf, thisMonth, today, visibleEmployees } from "../../data/selectors";
import { useLanguage } from "../../i18n/LanguageProvider";
import { DataTable, PersonCell } from "../../ui/DataTable";
import { CharCount, DateField, FilterBar, WEEKDAYS, FormError, FormMessages, PeriodFilter, ReadOnlyField, SearchInput, selectOnFocus, SortFilter } from "../../ui/forms";
import { DetailHeader, NotFound, PageHeader, Timeline } from "../../ui/layout";
import { RowActionMenu } from "../../ui/RowActionMenu";
import { Button, ButtonLink, Card, ClampedText, cx, InfoGrid, Notice, SavedNotice, StatusBadge } from "../../ui/primitives";
import { AlertFocusNotice, useAlertFocus } from "../dashboard/AlertFocus";
import { FinalizeDailyModal } from "../kpi/FinalizeDailyModal";
import { catalogText, noKpiText, scorecardTotal } from "../kpi/KpiFormModal";
import { COMPILED_RULE, correctionsByDay, isDirty, missedWorkingDays, openDailyForm, scoreProblem, workingDaysSoFar } from "./entry";

const NOT_READY = msg("Daily KPI belum tersedia karena database belum diperbarui (migrasi 20261108130000). Menu lain tetap bisa dipakai.");
const input = "h-9 w-full rounded-2xl border border-ink-3 px-3 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15 text-sm aria-[invalid=true]:border-danger";

/** Daily KPI: employees score their own Core KPI per day; HR, managers and management follow who filled them. */
export function DailyKpiPage() {
  const snapshot = useSnapshot();
  const { t } = useLanguage();
  const team = snapshot.role !== "EMPLOYEE";
  return <>
    <PageHeader title={t("Daily KPI")} subtitle={team
      ? t("Skor harian Core KPI per pegawai. Compiled score periode menjadi titik awal Performance Review.")
      : t("Isi skor Core KPI Anda untuk hari ini. Compiled score sebulan menjadi titik awal Performance Review dari HR.")} />
    {!snapshot.kpiDaily ? <Notice tone="warning">{t(NOT_READY)}</Notice> : <div className="space-y-6">
      {canFillDaily(snapshot.role, snapshot.actorEmployeeId) && <MyDailyKpi team={team} />}
      {team && <TeamDailyKpi />}
    </div>}
  </>;
}

function MyDailyKpi({ team }: { team: boolean }) {
  const snapshot = useSnapshot();
  const { catalog: catalogSet, run, busy } = useD4();
  const router = useRouter();
  const { t, language } = useLanguage();
  const me = employeeById(snapshot, snapshot.actorEmployeeId);
  const period = thisMonth();
  const catalog = catalogSet ? catalogFor(catalogSet, period) : null;
  const roleOrder = catalog ? roleForPosition(catalog, me?.positionId) : 0;
  const indicators = catalog ? indicatorsFor(catalog, roleOrder) : [];
  const max = scaleMaxOf(catalog?.version);
  const days = dailyEntriesOf(snapshot.kpiDaily ?? [], snapshot.actorEmployeeId, period);
  const savedFor = (day: string) => days.find((entry) => entry.entryDate === day);
  const [opened, setOpened] = useState(() => openDailyForm(today(), indicators.length));
  const date = opened.date;
  const [lines, setLines] = useState(opened.lines);
  // D1 can change a position's KPI count while the page is open; after the next reload the form starts over on the new set.
  if (lines.length !== indicators.length) { const next = openDailyForm(date, indicators.length); setOpened(next); setLines(next.lines); }
  const [touched, setTouched] = useState(false);
  // A refused keystroke leaves the field as it was, so the reason is shown at once instead of only after Save.
  const [refused, setRefused] = useState<{ index: number; typed: string } | null>(null);
  const [error, setError] = useState("");
  // A date pick or a link that would throw typed scores away waits here for the user's answer. `back` gets focus
  // again afterwards: the calendar day that was clicked no longer exists, so the dialog cannot restore it itself.
  const [discarding, setDiscarding] = useState<({ date: string } | { href: string }) & { back: HTMLElement | null } | null>(null);
  // A saved day can never be changed, so Save asks once more with the scores on screen (29 Nov 2026).
  const [confirming, setConfirming] = useState<HTMLElement | null>(null);
  const scoreInputs = useRef<(HTMLInputElement | null)[]>([]);
  const dirty = isDirty(lines, opened.lines);
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Next's <Link> navigates without beforeunload, so in-app links are stopped before React handles the click.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      event.preventDefault();
      event.stopPropagation();
      setDiscarding({ href: `${url.pathname}${url.search}`, back: link });
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("beforeunload", onUnload); document.removeEventListener("click", onClick, true); };
  }, [dirty]);

  // HR or a manager without a KPI role has nothing to fill; only an employee needs to be told why.
  if ((!catalog || !scorableSet(indicators)) && team) return null;
  if (!catalog || !scorableSet(indicators)) return <Card title={t("My KPI today")} testId="my-daily-kpi"><Notice tone="warning">{positionOf(snapshot, me) ? noKpiText(catalog?.version, t) : t("Akun Anda belum memiliki posisi aktif, jadi KPI-nya belum bisa ditentukan. Hubungi HR.")}</Notice></Card>;

  const problems = lines.map((line) => scoreProblem(line.score, max, t));
  const scores = lines.map((line, index) => problems[index] ? null : Number(line.score.trim()));
  const total = scorecardTotal(indicators.map((row, index) => ({ weight_percent: row.weight_percent, raw_score: scores[index] })), max);
  const existing = savedFor(date);
  const shownTotal = existing ? existing.overallScore : total;

  function openDate(value: string) {
    const next = openDailyForm(value, indicators.length);
    setOpened(next); setLines(next.lines); setTouched(false); setRefused(null); setError("");
  }
  const dateTrigger = () => document.querySelector<HTMLElement>("[data-testid='input-daily-date']");
  // A day in the month calendar stays on screen, so focus returns to it; a day in the Date popup closes with the popup.
  function chooseDate(value: string, from?: HTMLElement) { if (dirty && value !== date) setDiscarding({ date: value, back: from ?? dateTrigger() }); else openDate(value); }
  function discard() {
    if (!discarding) return;
    if ("date" in discarding) openDate(discarding.date); else router.push(discarding.href);
    setDiscarding(null);
  }
  function setLine(index: number, patch: Partial<{ score: string; comment: string }>) { setRefused(null); setLines((items) => items.map((line, at) => at === index ? { ...line, ...patch } : line)); }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (existing) return;
    setTouched(true);
    setRefused(null);
    if (!date || date > today() || !date.startsWith(period)) { setError(t("Pilih hari ini atau hari sebelumnya di periode {period}.", { period: formatPeriod(period, language) })); return; }
    const invalid = indicators.filter((_, index) => problems[index]);
    if (invalid.length) {
      setError(t("Periksa skor {kpis}: isi bilangan bulat 1 sampai {max}, tanpa desimal.", { kpis: invalid.map((row) => `KPI ${row.indicator_order}`).join(", "), max }));
      // Centered, so the sticky top bar does not cover the field that receives focus.
      const first = scoreInputs.current[problems.findIndex(Boolean)];
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "center" });
      return;
    }
    setError("");
    setConfirming(event.currentTarget.querySelector<HTMLElement>("[data-testid='btn-save-daily']"));
  }

  async function save() {
    setConfirming(null);
    const saving = date;
    const result = await run((source) => source.createDailyKpi({ entryDate: saving, lines: lines.map((line, index) => ({ raw_score: scores[index], comment: line.comment })) }), t("Daily KPI tersimpan."));
    if (!result.ok) { setError(result.error); return; }
    // Back to an empty form for today (BUG-FN-D4-002), so the next save does not overwrite a past day again either.
    openDate(today());
  }

  const compiled = compileDaily(snapshot.kpiDaily ?? [], snapshot.actorEmployeeId, period);
  const filledDays = new Set(days.map((entry) => entry.entryDate));
  // D4 notes (4 Dec 2026): the calendar marks the days HR has finalized into the period's Performance Review; a day
  // saved after the finalization is filled but not part of it.
  const finalization = scorecardsOf(snapshot, snapshot.actorEmployeeId).find((item) => item.period === period);
  const finalizedDays = new Set(finalization ? days.filter((entry) => entry.createdAt <= finalization.createdAt).map((entry) => entry.entryDate) : []);
  const missed = missedWorkingDays(period, today(), filledDays);
  const calendar = missed.length > 0;
  const todayOpen = !savedFor(today());
  // Compact beside the calendar, where no field is an input; beside the Date input they keep its height.
  const roleFields = (compact: boolean) => <>
    <ReadOnlyField compact={compact} label={t("Position KPI")} testId="daily-role" value={indicators[0].role_name} />
    <ReadOnlyField compact={compact} label={t("Catalog")} testId="daily-catalog" value={catalogText(catalog, roleOrder, t)} />
  </>;
  // One score form for both ways of picking the date: beside the month calendar, or under the Date field.
  const scoreForm = <>
    {existing && <div data-testid="daily-locked"><Notice>{t("Daily KPI {date} sudah tersimpan. Skor yang sudah disimpan tidak bisa diubah. Pilih tanggal lain yang belum diisi.", { date: formatDate(date, language) })}</Notice></div>}
    {/* Its own container: beside the calendar the list is narrower than the screen, so a row lays out by the room it has. */}
    {/* Always in the page, so a screen reader announces a refused keystroke; a live region inserted with its text is often missed. */}
    <p aria-live="polite" className="sr-only" data-testid="daily-score-refused-live">{refused ? `KPI ${indicators[refused.index]?.indicator_order}: ${scoreProblem(refused.typed, max, t)}` : ""}</p>
    <ol className="@container divide-y divide-line rounded-2xl border border-line">
      {indicators.map((row, index) => {
        // A score left invalid by deleting a digit ("80" → "0") is flagged at once, like a refused keystroke.
        const problem = existing ? "" : refused?.index === index ? scoreProblem(refused.typed, max, t) : touched || lines[index].score ? problems[index] : "";
        const comment = lines[index].comment;
        const saved = existing?.lines[index];
        const shown = existing ? saved?.raw_score ?? null : scores[index];
        return <li key={row.indicator_order} data-testid={`daily-line-${row.indicator_order}`} className="grid grid-cols-[minmax(0,1fr)_72px] gap-3 p-4 @xl:grid-cols-[minmax(0,1fr)_96px_72px_minmax(0,220px)] @xl:items-center">
          <div className="col-span-2 min-w-0 @xl:col-span-1">
            <p className="text-sm font-semibold text-ink">{row.indicator_order}. {row.kpi_name}</p>
            <p className="text-xs text-ink-3">{t("Weight {weight}% · Target {target}", { weight: row.weight_percent, target: targetOf(row) })}</p>
          </div>
          {/* A saved day shows its scores as text: there is no field to type in, so nothing can be changed by any means. */}
          {existing
            ? <p className="text-xs font-semibold text-ink-3">{t("Score")}<span data-testid={`daily-saved-score-${row.indicator_order}`} className="mt-1 block text-sm font-semibold tabular-nums text-ink">{saved?.raw_score ?? "—"}</span></p>
            : <label className="block text-xs font-semibold text-ink-3">{t("Score")}
              {/* Text, not type="number": the browser would read "1e2" as 100 and hide what was typed. */}
              <input ref={(element) => { scoreInputs.current[index] = element; }} type="text" inputMode="numeric" autoComplete="off" data-testid={`input-daily-score-${row.indicator_order}`} aria-label={t("Score {kpi}", { kpi: row.kpi_name })}
                aria-invalid={Boolean(problem)} aria-describedby={problem ? `daily-score-error-${row.indicator_order}` : undefined}
                value={lines[index].score} onFocus={selectOnFocus} onChange={(event) => {
                  const text = typedScore(event.target.value, max, lines[index].score);
                  if (text === null) setRefused({ index, typed: event.target.value }); else setLine(index, { score: text });
                }} className={`mt-1 tabular-nums ${input}`} />
            </label>}
          <p className="text-xs font-semibold text-ink-3">Gap<span data-testid={`daily-gap-${row.indicator_order}`} className="mt-1 block text-sm tabular-nums text-ink-2">{shown !== null ? formatGap(shown, catalog.version, t) : "—"}</span></p>
          {existing
            ? <div className="col-span-2 text-xs font-semibold text-ink-3 @xl:col-span-1">{t("Comment")}<ClampedText lines={2} testId={`daily-saved-comment-${row.indicator_order}`} className="mt-1 text-sm font-normal text-ink-2">{saved?.comment || "—"}</ClampedText></div>
            : <label className="col-span-2 block text-xs font-semibold text-ink-3 @xl:col-span-1">{t("Comment")}
              <input data-testid={`input-daily-comment-${row.indicator_order}`} aria-label={`${t("Comment")} ${row.kpi_name}`} maxLength={COMMENT_MAX} placeholder={t("Catatan singkat (opsional)")} value={comment}
                aria-describedby={`daily-comment-count-${row.indicator_order}`} onChange={(event) => setLine(index, { comment: event.target.value })} className={`mt-1 ${input}`} />
              <CharCount id={`daily-comment-count-${row.indicator_order}`} testId={`daily-comment-count-${row.indicator_order}`} value={comment} max={COMMENT_MAX} className="mt-1 block text-right" />
            </label>}
          {problem && <p id={`daily-score-error-${row.indicator_order}`} data-testid={`daily-score-error-${row.indicator_order}`} className="col-span-2 text-xs text-danger @xl:col-span-4">KPI {row.indicator_order} {row.kpi_name}: {problem}</p>}
        </li>;
      })}
    </ol>
    {/* Next to Save, so the message is on screen where the button was pressed, also on a phone. */}
    <FormError message={error} />
    {error && <FormMessages position="page" />}
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p data-testid="daily-total" className="text-sm text-ink-2">{t("Total")} <strong className="font-display text-lg font-semibold tabular-nums text-ink">{formatScore(shownTotal, max)}</strong>
        {shownTotal !== null && max === 100 && <span className="ml-2 tabular-nums">{t("gap {gap} dari target {target}", { gap: formatGap(shownTotal, catalog.version, t), target: KPI_TARGET })}</span>}</p>
      {!existing && <Button type="submit" disabled={busy} data-testid="btn-save-daily">{t("Save")}</Button>}
    </div>
  </>;
  return <>
    <Card title={t("My KPI today")} testId="my-daily-kpi">
      <form onSubmit={submit} noValidate className="space-y-5">
        {/* A forgotten day can still be filled until the month ends: each one opens that date in this form.
            One notice covers today too (B5, interview D4 14 Oct 2026: everyone scores their KPI every day before going home). */}
        {calendar
          ? <div data-testid="daily-missed" className="rounded-xl bg-warning-bg px-4 py-3 text-xs leading-5 text-warning">
            <p data-testid={todayOpen ? "daily-reminder" : undefined} className="font-semibold">{todayOpen ? t("Daily KPI hari ini dan {count} hari kerja lain bulan ini belum diisi.", { count: missed.length }) : t("{count} hari kerja bulan ini belum diisi.", { count: missed.length })}</p>
            <p>{t("Pilih tanggal yang belum diisi untuk mengisinya, sampai akhir {period}. Lewati hari libur.", { period: formatPeriod(period, language) })}</p>
          </div>
          : date === today() && todayOpen && <div data-testid="daily-reminder"><Notice tone="warning">{t("Daily KPI hari ini belum diisi. Isi sebelum pulang.")}</Notice></div>}
        {/* Team review 6 Dec 2026: Date and Position KPI alone beside the calendar left most of the row empty and pushed the
            scores below the fold. When the card leaves the scores their four-column room (@xl of the list) beside the
            calendar, the whole form sits there; on a narrower card the fields sit beside it and the scores run below.
            The card's width decides, not the screen's, because the sidebar takes 260 px from 1024 px up. The score form
            keeps its place in the tree in both branches, so it is not remounted when the last missed day is saved. Only the
            calendar branch is a container: containment can make it the containing block of the fixed Date popup. */}
        <div className={cx(calendar && "@container")}>
          <div className={cx("grid gap-5", calendar && "@xl:grid-cols-[18rem_minmax(0,1fr)] @xl:items-start")}>
            {calendar && <div className="@[55.5rem]:row-span-2"><MonthDays period={period} missed={missed} filled={filledDays} finalized={finalizedDays} todayOpen={todayOpen} selected={date} onPick={chooseDate} /></div>}
            {/* The calendar is the date picker there, so Date is plain text: a second calendar behind a Date field showed the
                same month twice (team feedback, 30 Nov 2026). Natural widths, so the long catalog line is not broken mid-value. */}
            {calendar
              ? <div className="flex flex-wrap gap-x-10 gap-y-4">
                <ReadOnlyField compact label={t("Date")} testId="daily-date" value={formatDate(date, language)} />
                {roleFields(true)}
              </div>
              : <div className="grid gap-4 sm:grid-cols-3">
                <DateField label={t("Date")} testId="daily-date" required min={`${period}-01`} max={today()} filled={filledDays} value={date} onChange={(event) => chooseDate(event.target.value)} />
                {roleFields(false)}
              </div>}
            <div className={cx("min-w-0 space-y-5", calendar && "@xl:col-span-2 @[55.5rem]:col-span-1 @[55.5rem]:col-start-2")}>{scoreForm}</div>
          </div>
        </div>
      </form>
    </Card>
    <Card title={t("This period · {period}", { period: formatPeriod(period, language) })} testId="my-daily-period"
      actions={<ButtonLink href={`/daily-kpi/${snapshot.actorEmployeeId}/history`} icon={<History className="size-4" />} testId="view-history">{t("View History")}</ButtonLink>}>
      <DailySummary compiled={compiled} />
      <div className="mt-5"><DailyEntriesTable entries={[...days].reverse()} corrections={correctionsByDay(snapshot.kpiDaily ?? [], snapshot.actorEmployeeId, period)} /></div>
    </Card>
    {discarding && <ConfirmDialog testId="daily-discard-confirm" title={"date" in discarding ? t("Pindah ke {date}?", { date: formatDate(discarding.date, language) }) : t("Tinggalkan halaman ini?")}
      text={t("Skor dan komentar yang belum disimpan akan hilang.")} back={discarding.back} keep={{ label: t("Keep editing"), testId: "btn-discard-keep" }}
      confirm={{ label: t("Discard"), testId: "btn-discard-confirm", variant: "danger" }} onKeep={() => setDiscarding(null)} onConfirm={discard} />}
    {confirming && <ConfirmDialog testId="daily-save-confirm" title={t("Simpan Daily KPI {date}?", { date: formatDate(date, language) })}
      text={t("Setelah disimpan, skor ini tidak bisa diubah lagi dengan cara apa pun. Periksa sekali lagi.")} back={confirming}
      keep={{ label: t("Periksa lagi"), testId: "btn-save-check" }} confirm={{ label: t("Save"), testId: "btn-save-confirm", variant: "primary" }} onKeep={() => setConfirming(null)} onConfirm={() => void save()}>
      <ul data-testid="daily-save-summary" className="mt-3 space-y-1 rounded-xl bg-app px-4 py-3 text-sm tabular-nums text-ink">
        {indicators.map((row, index) => <li key={row.indicator_order} className="flex justify-between gap-3"><span className="min-w-0 truncate">KPI {row.indicator_order} {row.kpi_name}</span><strong>{scores[index]}</strong></li>)}
        <li className="flex justify-between gap-3 border-t border-line pt-1 font-semibold"><span>{t("Total")}</span><span>{formatScore(total, max)}</span></li>
      </ul>
    </ConfirmDialog>}
  </>;
}

const COMMENT_MAX = 500;

type DialogButton = { label: string; testId: string };

/** Native modal dialog: the browser keeps focus inside and turns Escape into the keep button. Focus goes to `back` on close. */
function ConfirmDialog({ testId, title, text, back, keep, confirm, onKeep, onConfirm, children }: {
  testId: string; title: string; text: string; back: HTMLElement | null; keep: DialogButton; confirm: DialogButton & { variant: "primary" | "danger" };
  onKeep: () => void; onConfirm: () => void; children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); back?.focus(); };
  }, [back]);
  return <dialog ref={dialog} data-testid={testId} aria-labelledby={`${testId}-title`} onCancel={(event) => { event.preventDefault(); onKeep(); }}
    className="m-auto w-[calc(100%-32px)] max-w-sm rounded-2xl bg-surface p-6 shadow-modal backdrop:bg-ink/40">
    <h2 id={`${testId}-title`} className="font-display text-base font-semibold text-ink">{title}</h2>
    <p className="mt-1.5 text-sm text-ink-3">{text}</p>
    {children}
    <div className="mt-5 flex justify-end gap-3">
      <Button variant="secondary" data-testid={keep.testId} autoFocus onClick={onKeep}>{keep.label}</Button>
      <Button variant={confirm.variant} data-testid={confirm.testId} onClick={onConfirm}>{confirm.label}</Button>
    </div>
  </dialog>;
}

function DailySummary({ compiled }: { compiled: DailyCompilation | null }) {
  const { t } = useLanguage();
  const band = compiled && performanceBand(compiled.total, compiled.definitionVersion);
  const weights = compiled?.days.at(-1)?.lines.map((line) => line.weight_percent) ?? [];
  return <><InfoGrid columns={3} items={[
    { label: t("Days filled"), testId: "days-filled", value: compiled ? compiled.days.length : 0 },
    { label: t("Compiled score"), testId: "compiled-score", value: compiled ? <><strong className="font-display text-lg font-semibold tabular-nums">{formatScore(compiled.total, scaleMaxOf(compiled.definitionVersion))}</strong>{band && <span className="mt-1 block"><StatusBadge status={band} /></span>}</> : "—" },
    { label: t("Gap vs target {target}", { target: KPI_TARGET }), testId: "compiled-gap", value: compiled ? formatGap(compiled.total, compiled.definitionVersion, t) : "—" },
  ]} />
    {/* K5: the per-KPI scores and weights are on screen, so the compiled number can be recomputed here. */}
    {compiled && <p data-testid="compiled-rule" className="mt-4 text-xs leading-5 text-ink-3">{t(COMPILED_RULE)} {t("Skor bulat per KPI: {scores}.", { scores: compiled.scores.map((score, index) => `KPI ${index + 1} ${score} × ${weights[index]}%`).join(" · ") })}</p>}
  </>;
}

function DailyEntriesTable({ entries, corrections }: { entries: KpiDailyEntry[]; corrections: ReadonlyMap<string, number> }) {
  const { t, language } = useLanguage();
  return <DataTable<KpiDailyEntry> rows={entries} noun="days" rowKey={(entry) => entry.id}
    emptyTitle={t("Belum ada entri")} emptyText={t("Belum ada skor harian di periode ini.")}
    columns={[
      { key: "date", header: t("Date"), cell: (entry) => { const count = corrections.get(entry.entryDate);
        return <>{formatDate(entry.entryDate, language)}{count && <span data-testid="daily-corrected" className="block text-xs text-ink-3">{count === 1 ? t("Corrected once") : t("Corrected {count} times", { count })}</span>}</>; } },
      { key: "total", header: t("Total"), className: "tabular-nums", cell: (entry) => <span className="font-semibold">{formatScore(entry.overallScore, scaleMaxOf(entry.definitionVersion))}</span> },
      { key: "gap", header: t("Gap vs {target}", { target: KPI_TARGET }), className: "tabular-nums", cell: (entry) => formatGap(entry.overallScore, entry.definitionVersion, t) },
      // Interview 14 Oct (00:58:05): each day's score reads as a category ("nilainya ternyata high performance").
      { key: "category", header: t("Category"), cell: (entry) => { const band = performanceBand(entry.overallScore, entry.definitionVersion); return band ? <StatusBadge status={band} /> : "—"; } },
      { key: "scores", header: t("Score per KPI"), className: "tabular-nums", cell: (entry) => entry.lines.map((line) => line.raw_score ?? "—").join(" · ") },
      // Always shown (N3: Management reads comments on a 1366 px laptop); a long day scrolls inside its own box.
      { key: "comments", header: t("Comments"), wrap: true, cell: (entry) => {
        const notes = entry.lines.flatMap((line) => line.comment ? [{ kpi: line.indicator_order, text: line.comment }] : []);
        // Focusable, so a keyboard user can scroll a long day's comments too.
        return notes.length ? <div role="group" tabIndex={0} aria-label={t("Comments {date}", { date: formatDate(entry.entryDate, language) })} data-testid="daily-comments" className="max-h-24 max-w-[360px] overflow-y-auto break-words text-xs leading-4">
          <ul className="space-y-1">{notes.map((note) => <li key={note.kpi}><span className="font-semibold">KPI {note.kpi}:</span> {note.text}</li>)}</ul>
        </div> : "—";
      } },
    ]} />;
}

type TeamRow = { employee: EmployeeReference; position: string; compiled: DailyCompilation | null; last?: string; scorecard?: KpiAssessment };

function TeamDailyKpi() {
  const snapshot = useSnapshot();
  const { catalog: catalogSet } = useD4();
  const { t, language } = useLanguage();
  // K15: dashboard alerts link here with ?q=<name>. Read from the router: during a client navigation window.location is still the previous page.
  const params = useSearchParams();
  const [search, setSearch] = useState(() => params.get("q") ?? "");
  const [period, setPeriod] = useState(thisMonth());
  const [sort, setSort] = useState("");
  const { focus, clear: clearFocus } = useAlertFocus();
  const section = useRef<HTMLElement>(null);
  // A dashboard alert lands on this list, not on the own-entry form above it (user request, 30 Nov 2026).
  useEffect(() => {
    if (!focus) return;
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [focus]);
  const [finalizing, setFinalizing] = useState<TeamRow | null>(null);
  const [saved, setSaved] = useState<{ employeeId: string; scorecardId: string } | null>(null);
  const periods = useMemo(() => periodOptions(snapshot), [snapshot]);
  const catalog = catalogSet && catalogFor(catalogSet, period);
  const running = period === thisMonth();
  const workingDays = workingDaysSoFar(period, today());
  // An empty Saturday or Sunday is not a missed working day, so it is not shown in red.
  const weekend = [0, 6].includes(new Date(`${today()}T12:00:00Z`).getUTCDay());
  const all = useMemo<TeamRow[]>(() => {
    const changed = lastSavedBy((snapshot.kpiDaily ?? []).filter((entry) => entry.period === period));
    return visibleEmployees(snapshot)
    // Employees whose position has no KPI role have nothing to fill, unless they already have entries.
    .filter((employee) => (catalog && roleForPosition(catalog, employee.positionId)) || (snapshot.kpiDaily ?? []).some((entry) => entry.employeeId === employee.id && entry.period === period))
    .map((employee) => {
      const compiled = compileDaily(snapshot.kpiDaily ?? [], employee.id, period);
      // Any scorecard of the period replaces the compilation (pendingCompilation), so the period counts as finalized.
      const scorecard = scorecardsOf(snapshot, employee.id).find((item) => item.period === period);
      return { employee, position: positionOf(snapshot, employee)?.title ?? "—", compiled, last: compiled?.days.at(-1)?.entryDate, scorecard };
    // No entry in the period first, then entries but none today, then filled today (only the running period has a "today").
    // "Last updated": the entry of the period saved most recently, which is not always the latest day (a missed day filled later).
    }).sort(sort === "updated" ? byRecent((row) => changed.get(row.employee.id), (row) => row.employee.fullName) : byProgress((row) => !row.compiled ? 0 : period === thisMonth() && row.last === today() ? 2 : 1, (row) => row.employee.fullName));
  }, [snapshot, catalog, period, sort]);
  const rows = useMemo(() => all.filter((row) => includesText(employeeSearchText(snapshot, row.employee), search) && (!focus || focus.ids.has(row.employee.id))), [all, snapshot, search, focus]);

  // The working-day count is the same on every row, so it sits in the column header once (24 Nov 2026).
  const daysFilled = (row: TeamRow) => row.compiled?.days.length ?? 0;
  // Below 1280 px the Days column gives way and its count sits here, under Today or Last entry: with the column the
  // table scrolled sideways at 1024 and 768 px.
  const daysCompact = (row: TeamRow) => <span data-testid="days-compact" className="mt-0.5 block text-xs tabular-nums text-ink-3 min-[1280px]:hidden">{t("{filled} / {total} days", { filled: daysFilled(row), total: workingDays })}</span>;

  return <section ref={section} aria-label={t("Team daily KPI")} className="scroll-mt-[74px] space-y-4">
    <div>
      <h2 className="font-display text-lg font-semibold text-ink">{t("Team · {period}", { period: formatPeriod(period, language) })}</h2>
      <p data-testid="team-daily-rule" className="mt-1 text-xs leading-5 text-ink-3">{running ? t("Hari kerja dihitung Senin sampai Jumat hingga hari ini; hari libur belum diperhitungkan.") : t("Hari kerja dihitung Senin sampai Jumat; hari libur belum diperhitungkan.")} {t(COMPILED_RULE)}</p>
    </div>
    <FilterBar canReset={Boolean(search || period !== thisMonth() || sort)} onReset={() => { setSearch(""); setPeriod(thisMonth()); setSort(""); }}
      search={<SearchInput value={search} onChange={setSearch} placeholder={t("Search name or position")} />}
      period={<PeriodFilter testId="daily-period" value={period} onChange={(value) => setPeriod(value || thisMonth())} emptyOption={false} options={periods.map((item) => ({ value: item, label: formatPeriod(item, language) }))} />}>
      <SortFilter value={sort} onChange={setSort} />
    </FilterBar>
    <AlertFocusNotice focus={focus} count={rows.length} onClear={clearFocus} />
    {saved && <SavedNotice text={t("Performance Review {name} · {period} difinalisasi dari Daily KPI.", { name: employeeById(snapshot, saved.employeeId)?.fullName ?? "", period: formatPeriod(period, language) })} href={`/performance/scorecard/${saved.scorecardId}`} />}
    <DataTable<TeamRow> rows={rows} noun="employees" rowKey={(row) => row.employee.id} justSaved={all.find((row) => row.employee.id === saved?.employeeId)}
      emptyTitle={t("Tidak ada pegawai yang cocok")} emptyText={t("Ubah kata kunci atau periode. Hanya pegawai dengan KPI di katalog yang tampil.")}
      columns={[
        { key: "employee", header: t("Employee"), cell: (row) => <PersonCell name={row.employee.fullName} code={row.employee.employeeId} /> },
        { key: "position", header: t("Position / Department"), wrap: true, secondary: true, cell: (row) => <><span className="block">{row.position}</span><span className="block text-xs text-ink-3">{departmentOf(snapshot, row.employee)?.name ?? "—"}</span></> },
        { key: "days", header: t("Days filled (of {count} working days)", { count: workingDays }), className: "tabular-nums", optional: true, cell: daysFilled },
        // R1: who has not filled today is visible at laptop widths; a closed period shows its last entry instead.
        running
          ? { key: "today", header: t("Today"), cell: (row) => <>{row.last === today() ? <span data-testid="today-filled" className="text-ink-2">{t("Filled")}</span>
            : <span data-testid="today-missing" className={weekend ? "text-ink-3" : "font-semibold text-danger"}>{t("Not filled")}</span>}{daysCompact(row)}</> }
          : { key: "last", header: t("Last entry"), cell: (row) => <>{formatDate(row.last, language)}{daysCompact(row)}</> },
        // The gap sits under the score, so the table keeps room for the status badge on laptop widths.
        { key: "score", header: t("Compiled score / Gap vs {target}", { target: KPI_TARGET }), className: "tabular-nums", cell: (row) => row.compiled ? <><span className="block font-semibold">{formatScore(row.compiled.total, scaleMaxOf(row.compiled.definitionVersion))}</span>
          <span data-testid="compiled-gap" className="block text-xs text-ink-3">{formatGap(row.compiled.total, row.compiled.definitionVersion, t)}</span></> : "—" },
        { key: "status", header: t("Status"), cell: (row) => <><StatusBadge status={!row.compiled ? "No entries" : performanceBand(row.compiled.total, row.compiled.definitionVersion) ?? "Filled"} />
          {/* 29 Nov 2026: three High days in a row is good news, not a follow-up, so it is marked here instead of in the dashboard alerts. */}
          {bandRun(dailyEntriesOf(snapshot.kpiDaily ?? [], row.employee.id, period), "High Performance") >= 3 && <span data-testid="daily-high-run" className="mt-1 block"><StatusBadge status="Tinggi 3 hari berturut-turut" /></span>}
          {/* Badges only, like the status above them: a text link and a text note made the cell read as three kinds of element,
              and "Finalized" beside a running month's band was unclear (user, 8 Dec 2026). The review opens from the row menu. */}
          {row.scorecard && <span data-testid="daily-finalized" className="mt-1 block"><StatusBadge status="Reviewed by HR" /></span>}</> },
      ]}
      actions={(row) => <RowActionMenu label={t("Actions for {name}", { name: row.employee.fullName })} actions={[
        { label: t("View Detail"), testId: "view-entries", icon: <Eye />, href: `/daily-kpi/${row.employee.id}` },
        { label: t("View History"), testId: "view-history", icon: <History />, href: `/daily-kpi/${row.employee.id}/history` },
        { label: t("View Performance Review"), testId: "view-penilaian", icon: <Target />, href: row.scorecard ? `/performance/scorecard/${row.scorecard.id}` : undefined, hidden: !row.scorecard },
        // W8: the same Finalize as on Performance Review, so HR does not have to switch screens.
        { label: t("Finalize from Daily KPI"), testId: "finalize-daily", icon: <CheckCircle2 />, onSelect: () => setFinalizing(row), hidden: !row.compiled || Boolean(row.scorecard) || !canFinalize(snapshot, row.employee.id) },
      ]} />} />
    {finalizing?.compiled && <FinalizeDailyModal employeeId={finalizing.employee.id} period={period} compiled={finalizing.compiled} onClose={() => setFinalizing(null)} onSaved={(scorecardId) => setSaved({ employeeId: finalizing.employee.id, scorecardId })} />}
  </section>;
}

/** Every daily entry of one employee, a period at a time (newest period first). */
export function DailyKpiEmployeePage({ employeeId }: { employeeId: string }) {
  const snapshot = useSnapshot();
  const { t, language } = useLanguage();
  const employee = employeeById(snapshot, employeeId);
  const periods = useMemo(() => periodOptions(snapshot), [snapshot]);
  // The "not finalized" alert links here with ?period=<ended month>, so the page opens on the month the alert is about.
  const params = useSearchParams();
  const [period, setPeriod] = useState(() => periods.find((item) => item === params.get("period")) ?? periods[0]);
  if (!employee || !visibleEmployees(snapshot).some((item) => item.id === employeeId)) return <NotFound what={t("Employee")} backHref="/daily-kpi" backLabel={t("Back to Daily KPI")} />;
  const entries = dailyEntriesOf(snapshot.kpiDaily ?? [], employeeId, period).reverse();
  return <>
    <DetailHeader crumbs={[{ label: "HRMS" }, { label: t("Daily KPI"), href: "/daily-kpi" }, { label: t("Entries") }]}
      name={employee.fullName} meta={[...employeeMeta(snapshot, employee, t), t("Period {period}", { period: formatPeriod(period, language) })]}
      actions={<ButtonLink href={`/daily-kpi/${employeeId}/history`} icon={<History className="size-4" />} testId="view-history">{t("View History")}</ButtonLink>} />
    {!snapshot.kpiDaily ? <Notice tone="warning">{t(NOT_READY)}</Notice> : <Card title={t("Daily entries")} testId="daily-entries"
      actions={<div className="w-48"><PeriodFilter testId="daily-period" value={period} onChange={(value) => setPeriod(value || periods[0])} emptyOption={false} options={periods.map((item) => ({ value: item, label: formatPeriod(item, language) }))} /></div>}>
      <DailySummary compiled={compileDaily(snapshot.kpiDaily, employeeId, period)} />
      <div className="mt-5"><DailyEntriesTable entries={entries} corrections={correctionsByDay(snapshot.kpiDaily, employeeId, period)} /></div>
    </Card>}
  </>;
}

/** Every saved daily entry of one employee, corrections included, newest first: what each correction changed stays readable (R2). */
export function DailyKpiHistoryPage({ employeeId }: { employeeId: string }) {
  const snapshot = useSnapshot();
  const { t, language } = useLanguage();
  const employee = employeeById(snapshot, employeeId);
  const periods = useMemo(() => periodOptions(snapshot), [snapshot]);
  const [period, setPeriod] = useState(periods[0]);
  if (!employee || !visibleEmployees(snapshot).some((item) => item.id === employeeId)) return <NotFound what={t("Employee")} backHref="/daily-kpi" backLabel={t("Back to Daily KPI")} />;
  const items = dailyHistoryOf(snapshot.kpiDaily ?? [], employeeId, period);
  return <>
    <DetailHeader crumbs={[{ label: "HRMS" }, { label: t("Daily KPI"), href: "/daily-kpi" }, { label: t("Entries"), href: `/daily-kpi/${employeeId}` }, { label: t("History") }]}
      name={employee.fullName} meta={[...employeeMeta(snapshot, employee, t), t("Period {period}", { period: formatPeriod(period, language) })]} />
    {!snapshot.kpiDaily ? <Notice tone="warning">{t(NOT_READY)}</Notice> : <Card title={t("Daily KPI history")} testId="daily-history"
      actions={<div className="w-48"><PeriodFilter testId="daily-period" value={period} onChange={(value) => setPeriod(value || periods[0])} emptyOption={false} options={periods.map((item) => ({ value: item, label: formatPeriod(item, language) }))} /></div>}>
      <Timeline empty={t("Belum ada entri harian di periode ini.")} entries={items.map(({ entry, revision, previous, versions }) => {
        const max = scaleMaxOf(entry.definitionVersion);
        const current = revision === versions;
        const changes = previous ? entry.lines.flatMap((line, index) => line.raw_score === previous.lines[index]?.raw_score ? [] : [`KPI ${line.indicator_order}: ${previous.lines[index]?.raw_score ?? "—"} → ${line.raw_score ?? "—"}`]) : [];
        return {
          id: entry.id,
          date: formatDateTime(entry.createdAt, language),
          title: `${previous ? t("Correction {date} · Revision {revision}", { date: formatDate(entry.entryDate, language), revision }) : t("Daily entry {date}", { date: formatDate(entry.entryDate, language) })}${versions > 1 ? ` · ${current ? t("Current") : t("Superseded")}` : ""}`,
          status: performanceBand(entry.overallScore, entry.definitionVersion) ?? undefined,
          body: previous
            ? <p data-testid="history-changes" className="tabular-nums">{changes.length ? changes.join(" · ") : t("Skor tidak berubah, hanya komentar.")} · {t("Total")} {formatScore(previous.overallScore, max)} → {formatScore(entry.overallScore, max)}</p>
            : <p className="tabular-nums">{t("Total")} {formatScore(entry.overallScore, max)} · {entry.lines.map((line) => `KPI ${line.indicator_order} ${line.raw_score ?? "—"}`).join(" · ")}</p>,
          actor: employee.fullName,
        };
      })} />
    </Card>}
  </>;
}

/** "Sen, 17 Nov" or "Mon 17 Nov": the spoken name of a missed day. */
const shortDay = (day: string, language: Language) => new Date(`${day}T12:00:00Z`).toLocaleDateString(language === "en" ? "en-GB" : "id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();

// Calendar marks, shared by the cells and their legend.
const PICKED = "rounded-lg bg-primary-500 font-semibold text-white";
const TODAY = "rounded-full font-semibold text-primary-600 ring-1 ring-inset ring-primary-500";
const DOT = "absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-warning";
const SWATCH = "relative inline-flex size-5 shrink-0 items-center justify-center text-[10px] tabular-nums";

/**
 * The whole month (team review 5 Dec 2026: the working-days-so-far grid left most of the month off screen), in the
 * Monday-first columns and day names of the DateField calendar, so both calendars on this card read the same. Only a
 * missed working day and today, on a working day while open, can be picked; weekends are red as in the Base Calendar of
 * the class design system (PISD 5277:644), since they are skipped; days ahead stay plain.
 */
function MonthDays({ period, missed, filled, finalized, todayOpen, selected, onPick }: { period: string; missed: readonly string[]; filled: ReadonlySet<string>; finalized: ReadonlySet<string>; todayOpen: boolean; selected: string; onPick: (day: string, from: HTMLElement) => void }) {
  const { t, language } = useLanguage();
  const now = today();
  const open = new Set(todayOpen && weekdayOf(now) % 6 !== 0 ? [...missed, now] : missed);
  const [year, month] = period.split("-").map(Number);
  const days = Array.from({ length: new Date(Date.UTC(year, month, 0)).getUTCDate() }, (_, index) => `${period}-${String(index + 1).padStart(2, "0")}`);
  // Same panel as the Base Calendar of the class design system (PISD 5277:644) and the DateField calendar: white, thin line,
  // month on top, cells without boxes; selected is a filled square, today a ring, so both stay readable when they differ.
  return <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-3">
    <p className="mb-1 px-1 text-sm font-semibold text-ink">{formatPeriod(period, language)}</p>
    <div role="group" aria-label={t("Kalender {period}", { period: formatPeriod(period, language) })} className="grid grid-cols-7 gap-0.5 text-center text-sm">
      {WEEKDAYS[language].map((name, index) => <span key={name} aria-hidden="true" className={cx("py-1 text-[11px] font-semibold", index > 4 ? "text-danger" : "text-ink-3")}>{name}</span>)}
      {days.map((day, index) => {
        const style = index === 0 ? { gridColumnStart: (weekdayOf(day) + 6) % 7 + 1 } : undefined;
        const isToday = day === now, picked = day === selected;
        const mark = cx("relative inline-flex size-9 items-center justify-center tabular-nums sm:size-8", picked ? PICKED : isToday ? TODAY : "rounded-lg");
        return open.has(day)
          ? <button key={day} type="button" style={style} data-testid={isToday ? "daily-today" : `missed-${day}`} aria-pressed={picked} onClick={(event) => onPick(day, event.currentTarget)}
            aria-label={[shortDay(day, language), isToday && t("Today"), t("Not filled")].filter(Boolean).join(", ")}
            className="group flex h-10 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500 sm:h-9">
            <span className={cx(mark, !picked && !isToday && "font-semibold text-ink group-hover:bg-primary-50 group-hover:text-primary-600", !picked && isToday && "group-hover:bg-primary-50")}>
              {Number(day.slice(8))}<span aria-hidden="true" className={cx(DOT, picked && "bg-white")} /></span></button>
          : finalized.has(day) ? <span key={day} style={style} data-testid={`finalized-${day}`} className="flex h-10 items-center justify-center text-success sm:h-9">
            <span className={cx(mark, "gap-0.5 font-semibold")}><CheckCheck aria-hidden="true" className="size-3.5" />{Number(day.slice(8))}</span><span className="sr-only">, {t("Difinalisasi HR")}</span></span>
          : filled.has(day) ? <span key={day} style={style} className="flex h-10 items-center justify-center text-ink-3 sm:h-9">
            <span className={cx(mark, "gap-0.5")}><Check aria-hidden="true" className="size-3" />{Number(day.slice(8))}</span><span className="sr-only">, {t("Filled")}</span></span>
          : <span key={day} style={style} className={cx("flex h-10 items-center justify-center sm:h-9", weekdayOf(day) % 6 === 0 ? "text-danger" : "text-ink-3")}>
            <span className={mark}>{Number(day.slice(8))}</span></span>;
      })}
    </div>
    {/* Requested 24 Nov 2026: marks that cannot be misread. Each state has its own shape and is named here; the yellow dot
        matches the notice above, and the blue square is the date open in the form, not a saved one. */}
    <ul aria-hidden="true" data-testid="daily-calendar-legend" className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line px-1 pt-2.5 text-xs text-ink-2">
      <li className="inline-flex items-center gap-1.5"><span className={SWATCH}><span className="size-1.5 rounded-full bg-warning" /></span>{t("Not filled")}</li>
      <li className="inline-flex items-center gap-1.5"><span className={cx(SWATCH, TODAY)} />{t("Today")}</li>
      <li className="inline-flex items-center gap-1.5"><span className={cx(SWATCH, "text-ink-3")}><Check className="size-3" /></span>{t("Filled")}</li>
      <li className="inline-flex items-center gap-1.5"><span className={cx(SWATCH, PICKED)} />{t("Dibuka di form")}</li>
      <li className="inline-flex items-center gap-1.5"><span className={cx(SWATCH, "text-success")}><CheckCheck className="size-3.5" /></span>{t("Difinalisasi HR")}</li>
    </ul>
  </div>;
}
