"use client";

import { useSearchParams } from "next/navigation";
import { Eye, FileSearch, GraduationCap, History, ListChecks, Plus, RefreshCw, Scale, UserPlus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import type { DevelopmentNeedVersion } from "../../../development/types";
import type { TrainingVersion } from "../../../training/types";
import { completedAt, followUpOf } from "../../../shared/rules";
import { msg } from "../../../shared/text";
import { useD4, useSnapshot } from "../../data/D4DataProvider";
import { periodOptions, byProgress, canAssess, canWrite, developmentNeeds, employeeById, employeeMeta, employeeSearchText, formatDate, formatDateTime, formatPeriod, includesText, needPeriod, needsWithoutTraining, NO_TRAINING, orgFilters, recentLabel, sourceFinding, trainingById, trainingDecision, trainingHistory, trainings, trainingSource, visibleEmployees, byRecent } from "../../data/selectors";
import { useLanguage } from "../../i18n/LanguageProvider";
import { CellText, DataTable, PersonCell } from "../../ui/DataTable";
import { FilterBar, PeriodFilter, SearchInput, SelectFilter, SortFilter } from "../../ui/forms";
import { DetailHeader, NotFound, PageHeader, Timeline } from "../../ui/layout";
import { RowActionMenu } from "../../ui/RowActionMenu";
import { Button, ButtonLink, Card, ClampedText, DetailNotes, InfoGrid, Notice, RecentBadge, SavedNotice, SourceChip, statusLabel, StatusBadge } from "../../ui/primitives";
import { AlertFocusNotice, useAlertFocus } from "../dashboard/AlertFocus";
import { ReassessmentBadge } from "../development/DevelopmentPages";
import { BulkProgressModal, BulkTrainingModal } from "./BulkModals";
import { LevelLine, TrainingFormModal, TrainingProgressModal } from "./TrainingModals";
import { groupSessions, isNeedRow, isSessionRow, isTrainingArchived, sessionMembers, sessionPeople, trainingListNoun, type TrainingSession } from "./rows";
import { SessionMembersList, SessionMembersModal, SessionPeople, SessionStatus } from "./SessionParts";

/** Open requirements a training can be added to, by employee name; when joining, not those already on that training (same name and date). */
function openNeedChoices(snapshot: ReturnType<typeof useSnapshot>, join?: TrainingVersion) {
  const visible = new Set(visibleEmployees(snapshot).map((item) => item.id));
  const joined = new Set(join ? sessionMembers(trainings(snapshot), join).filter((item) => item.status !== "Cancelled").map((item) => item.developmentNeedId) : []);
  return developmentNeeds(snapshot).filter((need) => need.status !== "Completed" && !joined.has(need.needId) && visible.has(need.employeeId) && canAssess(snapshot, need.employeeId))
    .map((need) => ({ key: need.needId, employeeId: need.employeeId, label: `${employeeById(snapshot, need.employeeId)?.fullName ?? "—"} · ${need.objective}` }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

// A result still waiting for HR's decision first (Q16 follow-up, Passed reassessment), then planned and running trainings; finished and cancelled last.
const TRAINING_RANK: Record<string, number> = { Planned: 1, "In Progress": 2, Completed: 3, Cancelled: 4 };
/** Requirements with no training yet sort below every training, whatever its status. */
const NEED_RANK = 5;

/**
 * Team review 5 Dec 2026: an open requirement with no training yet showed on Development Requirement only, while the
 * dashboard's Need training tile counted it. It is listed here too (NO_TRAINING), waiting for its first training.
 */
type Row = TrainingVersion | DevelopmentNeedVersion | TrainingSession;
const rowKey = (row: Row) => isNeedRow(row) ? `need-${row.needId}` : isSessionRow(row) ? `session-${row.key}` : row.trainingId;
/** The training of a session saved most recently: its Last updated column and the Last updated sort. */
const latestOf = (row: Row) => isSessionRow(row) ? row.members.reduce((latest, item) => item.createdAt > latest.createdAt ? item : latest) : row;
const running = (item: TrainingVersion) => item.status === "Planned" || item.status === "In Progress";

export function TrainingListPage() {
  const snapshot = useSnapshot();
  const { busy } = useD4();
  const { t, language } = useLanguage();
  // K15: dashboard alerts link here with ?q=<name>. Read from the router: during a client navigation window.location is still the previous page.
  const params = useSearchParams();
  const [search, setSearch] = useState(() => params.get("q") ?? "");
  const [department, setDepartment] = useState("");
  const [position, setPosition] = useState("");
  const [period, setPeriod] = useState("");
  // The People Dashboard "Training in progress" dialog links here with ?status=In%20Progress.
  const [status, setStatus] = useState(() => params.get("status") ?? "");
  const [sort, setSort] = useState("");
  const [progressFor, setProgressFor] = useState<string | null>(null);
  const { focus, clear: clearFocus } = useAlertFocus();
  const [savedId, setSavedId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [progressResults, setProgressResults] = useState<Map<string, string | null>>(() => new Map());
  const [adding, setAdding] = useState(false);
  const [planFor, setPlanFor] = useState<DevelopmentNeedVersion | null>(null);
  const [membersOf, setMembersOf] = useState<TrainingSession | null>(null);
  const [sessionProgress, setSessionProgress] = useState<TrainingSession | null>(null);
  const [sessionDone, setSessionDone] = useState<ReadonlySet<string>>(new Set());
  const [joinFor, setJoinFor] = useState<TrainingVersion | null>(null);
  const [now] = useState(Date.now);
  const all = useMemo(() => {
    const visible = new Set(visibleEmployees(snapshot).map((item) => item.id));
    return trainings(snapshot).filter((item) => visible.has(item.employeeId));
  }, [snapshot]);
  const waiting = useMemo(() => needsWithoutTraining(snapshot), [snapshot]);
  // A training can be planned ahead, so its months may run up to a year past this month.
  const periods = useMemo(() => periodOptions(snapshot, 12), [snapshot]);
  const saved = savedId ? all.find((item) => item.trainingId === savedId) : undefined;
  const keeps = (employeeId: string, text: string) => {
    const employee = employeeById(snapshot, employeeId);
    return includesText(`${employeeSearchText(snapshot, employee)} ${text}`, search) && (!department || employee?.departmentId === department) && (!position || employee?.positionId === position);
  };
  const matching = status === NO_TRAINING ? [] : all.filter((item) => keeps(item.employeeId, item.activity) && (!period || item.date.startsWith(period)) && (!status || item.status === status));
  const waitingRows = status && status !== NO_TRAINING ? [] : waiting.filter((need) => keeps(need.employeeId, need.objective) && (!period || needPeriod(snapshot, need) === period) && (!focus || focus.ids.has(need.needId)));
  // Finished trainings show only when the Status filter asks for them; DataTable keeps the one just saved (justSaved).
  // A dashboard alert names finished trainings too (Not Passed, gap still open), so its rows skip the archive rule.
  const archived = status || focus ? [] : matching.filter((item) => isTrainingArchived(snapshot, item));
  const archivedCompleted = archived.filter((item) => item.status === "Completed").length;
  const archivedCancelled = archived.length - archivedCompleted;
  const trainee = (item: Row) => isSessionRow(item) ? item.activity : employeeById(snapshot, item.employeeId)?.fullName ?? "";
  const rank = (item: TrainingVersion) => trainingDecision(snapshot, item) ? 0 : TRAINING_RANK[item.status] ?? 3;
  // Requirements rank after every training: there are dozens of them, and ranking them first pushed the trainings this
  // page is named for onto page 2 and 3 (and with them the rows Katalon clicks). The Status filter brings them up alone.
  const listed = matching.filter((item) => focus ? focus.ids.has(item.trainingId) : status || !isTrainingArchived(snapshot, item));
  // A dashboard alert names people one by one and says how many, so its list keeps one row per training.
  const rows = [...(focus ? listed : groupSessions(listed)), ...waitingRows]
    .sort(sort === "updated" ? byRecent((item: Row) => latestOf(item).createdAt, trainee) : byProgress((item: Row) => isNeedRow(item) ? NEED_RANK : isSessionRow(item) ? Math.min(...item.members.map(rank)) : rank(item), trainee));
  // A training saved inside a session pins its session row, not a second copy of itself.
  const savedRow = saved && (rows.find((row) => isSessionRow(row) && row.members.some((item) => item.trainingId === saved.trainingId)) ?? saved);
  const filtered = Boolean(search || department || position || period || status);
  const org = orgFilters(snapshot, t, department, position, setDepartment, setPosition);
  // Bulk progress is for trainings still running; a finished one takes its decision per person from its Next step.
  // A session row has no checkbox: its menu updates all its participants, so the selection model stays one training per tick.
  const selectable = (item: Row): item is TrainingVersion => !isNeedRow(item) && !isSessionRow(item) && running(item) && canAssess(snapshot, item.employeeId);
  const rowLabel = (item: Row) => isSessionRow(item) ? `${t("{count} participants", { count: sessionPeople(item.members) })} · ${item.activity}`
    : `${employeeById(snapshot, item.employeeId)?.fullName ?? "—"} · ${isNeedRow(item) ? item.objective : item.activity}`;
  const progressItem = (item: TrainingVersion) => ({ key: item.trainingId, label: rowLabel(item), detail: `${formatDate(item.date, language)} · ${t(statusLabel(item.status))}`, status: item.status });
  // Inside a session the date is shared; the requirement tells one employee's two trainings apart (review 6 Dec 2026).
  // Status first: the detail is clamped to two lines, and a long objective would cut the status off (review 7 Dec 2026).
  const sessionProgressItem = (item: TrainingVersion) => ({ ...progressItem(item), detail: [t(statusLabel(item.status)), developmentNeeds(snapshot).find((need) => need.needId === item.developmentNeedId)?.objective].filter(Boolean).join(" · ") });
  const sessionRunning = (members: readonly TrainingVersion[]) => members.filter((item) => running(item) && canAssess(snapshot, item.employeeId));
  // A session's modals read its trainings now, with the row's filters, not the row as it was when its menu opened: a
  // stale status let a partly failed Update Progress send the saved trainings again (review 6 Dec 2026).
  const liveMembers = (session: TrainingSession) => sessionMembers(listed, session);
  const bulkTrainings = rows.filter(selectable).filter((item) => selected.has(item.trainingId)).map(progressItem);
  // A retry only sends the outstanding rows. Keep the earlier successes until the next batch.
  const rememberResults = (updates: Map<string, string | null>) => setProgressResults((previous) => new Map([...previous, ...updates]));
  const reported = progressResults.size ? all.filter((item) => progressResults.has(item.trainingId)) : [];

  return <>
    <PageHeader title={t("Training Tracking")} subtitle={t("Pantau training dan development dari requirement sumber sampai hasilnya.")}
      actions={canWrite(snapshot) && <Button icon={<Plus className="size-4" />} onClick={() => setAdding(true)} data-testid="btn-add-training">{t("Add Training")}</Button>} />
    <FilterBar canReset={filtered || Boolean(sort)} onReset={() => { setSearch(""); setDepartment(""); setPosition(""); setPeriod(""); setStatus(""); setSort(""); }}
      search={<SearchInput value={search} onChange={setSearch} placeholder={t("Search name or position")} />}
      period={<PeriodFilter testId="all-periods" value={period} onChange={setPeriod} options={periods.map((item) => ({ value: item, label: formatPeriod(item, language) }))} />}>
      {snapshot.role !== "EMPLOYEE" && <SelectFilter {...org.department} />}
      {snapshot.role !== "EMPLOYEE" && <SelectFilter {...org.position} />}
      {/* No training yet comes last: Katalon picks Planned as the second option. */}
      <SelectFilter label={t("Status")} testId="all-status" value={status} onChange={setStatus} options={["Planned", "In Progress", "Completed", "Cancelled", ...(snapshot.role === "EMPLOYEE" ? [] : [NO_TRAINING])].map((item) => ({ value: item, label: t(statusLabel(item)) }))} />
      <SortFilter value={sort} onChange={setSort} />
    </FilterBar>
    <AlertFocusNotice focus={focus} count={rows.length} onClear={clearFocus} />
    {/* PST 2: no "Show Completed" link beside the filter; the Status filter is the one way in, and its panel holds Reset. */}
    {archived.length > 0 && <p data-testid="archived-hint" className="px-1 text-xs text-ink-2">
      {archivedCompleted && archivedCancelled
        ? t("{completed} training Completed dan {cancelled} training Cancelled tidak tampil di daftar aktif. Pilih Status di Filter untuk melihatnya.", { completed: archivedCompleted, cancelled: archivedCancelled })
        : archivedCompleted ? t("{count} training Completed tidak tampil di daftar aktif. Pilih Status di Filter untuk melihatnya.", { count: archivedCompleted })
        : t("{count} training Cancelled tidak tampil di daftar aktif. Pilih Status di Filter untuk melihatnya.", { count: archivedCancelled })}
    </p>}
    {/* Update Progress closes before the refresh; until it lands the notice would name the old status. */}
    {saved && !busy && <SavedNotice text={t("Training \"{activity}\" untuk {name} tersimpan ({status}).", { activity: saved.activity, name: employeeById(snapshot, saved.employeeId)?.fullName ?? "", status: t(statusLabel(saved.status)) })} href={`/training/${saved.trainingId}`} />}
    {reported.length > 0 && <details data-testid="bulk-progress-results" open={reported.length <= 4} className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink">
      <summary className="cursor-pointer font-semibold">{t("Hasil pembaruan progres ({count})", { count: reported.length })}</summary>
      <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto">
        {reported.map((item) => {
          const reason = progressResults.get(item.trainingId);
          const need = trainingSource(snapshot, item);
          return <li key={item.trainingId} data-testid={`bulk-result-${item.trainingId}`} className="py-2 [overflow-wrap:anywhere]">
            <p className="font-semibold">{rowLabel(item)}</p>
            {need && <p className="text-xs text-ink-2">{need.objective}</p>}
            <p className={reason ? "text-warning" : "text-ink"}>{reason ? t("Tidak disimpan. {reason}", { reason: t(reason) }) : t("Progres tersimpan.")}</p>
          </li>;
        })}
      </ul>
    </details>}
    <DataTable<Row> rows={rows} noun={trainingListNoun(savedRow ? [...rows, savedRow] : rows)} label={t("Training")} rowKey={rowKey} justSaved={savedRow}
      emptyTitle={status === NO_TRAINING ? t("Tidak ada requirement yang cocok") : filtered ? t("Tidak ada training yang cocok") : archived.length ? t("Semua training sudah selesai") : t("Belum ada training")}
      emptyText={filtered ? t("Ubah kata kunci atau reset filter.") : archived.length ? t("Pilih Status Completed atau Cancelled di Filter untuk melihatnya.") : canWrite(snapshot) ? t("Buat dengan Add Training: pilih requirement setiap pegawai yang ikut.") : t("Belum ada training yang tercatat.")}
      selection={canWrite(snapshot) ? { selected, onChange: setSelected, selectable, rowLabel, noun: "trainings",
        // While any training is checked this is the only Update Progress: a row's menu drops its own (user's call, 30 Nov
        // 2026, after Pak Emanuel and the team asked why it showed twice). The count says how many trainings it changes.
        actions: <Button variant="primary" icon={<RefreshCw className="size-4" />} onClick={() => { setProgressResults(new Map()); setBulkOpen(true); }} data-testid="btn-bulk-update-progress">{t("Update Progress ({count} selected)", { count: bulkTrainings.length })}</Button> } : undefined}
      columns={[
        { key: "employee", header: t("Employee"), cell: (row) => { if (isSessionRow(row)) return <SessionPeople members={row.members} />; const employee = employeeById(snapshot, row.employeeId); return <PersonCell name={employee?.fullName ?? "—"} code={employee?.employeeId ?? ""} />; } },
        { key: "activity", header: t("Training"), wrap: true, cell: (row) => <>
          {isNeedRow(row) ? <>
            {/* Hidden only where the compact copy below stands in for it: a card (under 740 px) shows every column. */}
            <span className="text-ink-3 min-[740px]:max-[1279px]:hidden">—</span>
            {/* Below 1280 px the Source requirement column is hidden, and without it three requirements of one employee
                read as three identical rows. The compact copy stands in for it, as the card layout does. */}
            <CellText testId="cell-source-compact" className="text-ink-2 min-[1280px]:hidden">{row.objective}</CellText>
          </> : <CellText className="font-semibold">{row.activity}</CellText>}
          {/* Under the training while Last updated is hidden (below 1400 px), as on Development Requirement. */}
          <RecentBadge label={recentLabel(latestOf(row), now)} testId="label-recent-compact" className="mt-1.5 block min-[1400px]:hidden" />
        </> },
        { key: "source", header: t("Source requirement"), wrap: true, optional: true, className: "max-w-[260px]", cell: (row) => <CellText className="text-ink-2">{isNeedRow(row) ? row.objective : isSessionRow(row) ? (sessionPeople(row.members) === row.members.length ? t("{count} requirements, one per participant", { count: row.members.length }) : t("{count} requirements", { count: row.members.length })) : trainingSource(snapshot, row)?.objective ?? "—"}</CellText> },
        // "Training date" is when the training takes place; Last updated is when its record last changed.
        { key: "date", header: t("Training date"), cell: (row) => isNeedRow(row) ? "—" : formatDate(row.date, language) },
        { key: "status", header: t("Status"), className: rows.some(isSessionRow) ? "w-[168px]!" : undefined, cell: (row) => isSessionRow(row) ? <SessionStatus members={row.members} /> : <StatusBadge status={isNeedRow(row) ? NO_TRAINING : row.status} /> },
        // Below 1400 px it gives way (it is on the detail page too): with it the table scrolled at 1280 and 768 px.
        { key: "updated", header: t("Last updated"), secondary: true, cell: (row) => { const latest = latestOf(row); return <>
          <span className="block">{formatDateTime(latest.createdAt, language)}</span>
          <span data-testid="cell-updated-by" className="block text-xs text-ink-3">{latest.actor}</span>
          <RecentBadge label={recentLabel(latest, now)} />
        </>; } },
      ]}
      actions={(row) => isNeedRow(row) ? <RowActionMenu label={t("Actions for {name}", { name: rowLabel(row) })} actions={[
        { label: t("Add Training"), testId: "create-training", icon: <GraduationCap />, onSelect: () => setPlanFor(row), hidden: !canAssess(snapshot, row.employeeId) },
        { label: t("Open Source Requirement"), testId: "open-source-requirement", icon: <FileSearch />, href: `/development/${row.needId}` },
      ]} /> : isSessionRow(row) ? <RowActionMenu label={t("Actions for {name}", { name: rowLabel(row) })} actions={[
        { label: t("View Participants"), testId: "view-participants", icon: <Users />, onSelect: () => setMembersOf(row) },
        { label: t("Update Progress"), testId: "update-progress-session", icon: <RefreshCw />, onSelect: () => { setProgressResults(new Map()); setSessionDone(new Set()); setSessionProgress(row); }, hidden: !sessionRunning(row.members).length || bulkTrainings.length > 0 },
        { label: t("Add Participants"), testId: "add-participants-session", icon: <UserPlus />, onSelect: () => setJoinFor(row.members.find(running) ?? null), hidden: !canWrite(snapshot) || !row.members.some(running) },
      ]} /> : <RowActionMenu label={t("Actions for {name}", { name: row.activity })} actions={[
        { label: t("View Detail"), testId: "view-detail", icon: <Eye />, href: `/training/${row.trainingId}` },
        { label: t("View History"), testId: "view-history", icon: <History />, href: `/training/${row.trainingId}/history` },
        { label: t("Update Progress"), testId: "update-progress", icon: <RefreshCw />, onSelect: () => setProgressFor(row.trainingId), hidden: !canAssess(snapshot, row.employeeId) || bulkTrainings.length > 0 },
        { label: t("Open Source Requirement"), testId: "open-source-requirement", icon: <FileSearch />, href: `/development/${row.developmentNeedId}` },
      ]} />} />
    {progressFor && <TrainingProgressModal trainingId={progressFor} onClose={() => setProgressFor(null)} onSaved={() => setSavedId(progressFor)} />}
    {adding && <BulkTrainingModal choices={openNeedChoices(snapshot)} onClose={() => setAdding(false)} />}
    {planFor && <TrainingFormModal employeeId={planFor.employeeId} developmentNeedId={planFor.needId} onClose={() => setPlanFor(null)} onSaved={setSavedId} />}
    {membersOf && <SessionMembersModal activity={membersOf.activity} date={membersOf.date} members={liveMembers(membersOf)} onClose={() => setMembersOf(null)} />}
    {sessionProgress && <BulkProgressModal trainings={sessionRunning(liveMembers(sessionProgress)).filter((item) => !sessionDone.has(item.trainingId)).map(sessionProgressItem)}
      onClose={() => setSessionProgress(null)} onDone={(outcome, results) => { rememberResults(results); setSessionDone((current) => new Set([...current, ...outcome.done])); }} />}
    {joinFor && <BulkTrainingModal title={msg("Add Participants")} choices={openNeedChoices(snapshot, joinFor)} initial={joinFor} onClose={() => setJoinFor(null)} />}
    {bulkOpen && <BulkProgressModal trainings={bulkTrainings} onClose={() => setBulkOpen(false)}
      onDone={(outcome, results) => { rememberResults(results); setSelected((current) => new Set([...current].filter((key) => !outcome.done.includes(key)))); }} />}
  </>;
}

export function TrainingDetailPage({ trainingId }: { trainingId: string }) {
  const snapshot = useSnapshot();
  const { t, language } = useLanguage();
  const [progressOpen, setProgressOpen] = useState(false);
  const [joining, setJoining] = useState(false);
  const record = trainingById(snapshot, trainingId);
  const employee = record && employeeById(snapshot, record.employeeId);
  if (!record || !employee || !visibleEmployees(snapshot).some((item) => item.id === employee.id)) return <NotFound what={t("Training")} backHref="/training" backLabel={t("Back to Training Tracking")} />;
  const need = trainingSource(snapshot, record);
  // Q16: a Not Passed result waits for HR's follow-up; Retraining links to the trainings created with it.
  const notPassed = record.status === "Completed" && record.result === "Not Passed";
  const versions = trainingHistory(snapshot, record.trainingId);
  const followUp = followUpOf(versions) && versions.find((item) => item.followUp);
  const retrainings = followUp?.followUp === "Retraining" ? trainings(snapshot).filter((item) => item.developmentNeedId === record.developmentNeedId && item.trainingId !== record.trainingId
    && (trainingHistory(snapshot, item.trainingId).at(-1)?.createdAt ?? "") >= followUp.createdAt) : [];
  const pending = trainingDecision(snapshot, record);
  // Passed + Retraining: the trainings of the next round, created after this pass.
  const passedAt = record.status === "Completed" && record.result === "Passed" ? completedAt(versions) ?? "" : "";
  const nextRound = passedAt ? trainings(snapshot).filter((item) => item.developmentNeedId === record.developmentNeedId && item.trainingId !== record.trainingId
    && (trainingHistory(snapshot, item.trainingId).at(-1)?.createdAt ?? "") > passedAt) : [];
  const finding = need && sourceFinding(snapshot, need);
  // Only people this viewer may see: an employee's own page never lists colleagues.
  const visible = new Set(visibleEmployees(snapshot).map((item) => item.id));
  const session = sessionMembers(trainings(snapshot).filter((item) => visible.has(item.employeeId)), record);
  return <>
    <DetailHeader crumbs={[{ label: "HRMS" }, { label: t("Training Tracking"), href: "/training" }, { label: t("Detail") }]}
      name={employee.fullName} meta={[...employeeMeta(snapshot, employee, t), record.activity]} status={record.status}
      actions={<>
        <ButtonLink href={`/training/${record.trainingId}/history`} icon={<History className="size-4" />} testId="view-history">{t("View History")}</ButtonLink>
        {/* PST 2: a colleague joins by getting the same training on their own requirement; a finished training takes nobody new. */}
        {canWrite(snapshot) && (record.status === "Planned" || record.status === "In Progress") && <Button variant="secondary" icon={<UserPlus className="size-4" />} onClick={() => setJoining(true)} data-testid="btn-add-participants">{t("Add Participants")}</Button>}
        {/* V2: while the Next step card holds the primary action, this one steps back. */}
        {canAssess(snapshot, record.employeeId) && <Button variant={pending ? "secondary" : "primary"} icon={<RefreshCw className="size-4" />} onClick={() => setProgressOpen(true)} data-testid="btn-update-progress">{t("Update Progress")}</Button>}
      </>} />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
      <Card title={t("Training")}>
        <p className="break-words font-display font-semibold text-lg text-ink">{record.activity}</p>
        <div className="mt-6"><InfoGrid columns={3} items={[
          { label: t("Training date"), testId: "date", value: formatDate(record.date, language) },
          { label: t("Status"), value: <StatusBadge status={record.status} /> },
          { label: t("Result"), testId: "result", value: record.result ? t(record.result) : t("Not recorded yet") },
          { label: t("Last updated"), testId: "last-updated", value: `${formatDateTime(record.createdAt, language)} · ${record.actor}` },
        ]} /></div>
        <DetailNotes text={record.notes} />
      </Card>
      <div className="min-w-0 space-y-6">
        {/* Q14/Q16: the decision after a result is recorded here, in the same Update Progress form. */}
        {pending && <Card title={t("Next step")} testId="training-next-step">
          {pending === "result"
            ? <Notice tone="warning"><strong>{t("Hasil belum dicatat.")}</strong> {t("Training ini Completed tanpa hasil Passed atau Not Passed. Catat hasil dan keputusannya lewat Update Progress.")}</Notice>
            : pending === "follow-up"
            ? <Notice tone="warning"><strong>{t("Awaiting follow-up.")}</strong> {t("Hasil Not Passed wajib ditindaklanjuti HR: Retraining, atau Other follow-up (coaching, rotasi, eskalasi ke atasan) dengan catatan.")}</Notice>
            : <div className="space-y-3">
                <p className="text-sm text-ink-2">{t("Training Passed. Catat hasil reassessment: Meets requirement bila level kompetensinya sudah memenuhi, atau Retraining bila penilaian ulang di Competency Gap sesudah training masih menunjukkan gap.")}</p>
                {finding && <LevelLine finding={finding} employeeId={record.employeeId} />}
              </div>}
          {canAssess(snapshot, record.employeeId) && <div className="mt-4"><Button variant="primary" icon={pending === "reassessment" ? <Scale className="size-4" /> : <ListChecks className="size-4" />} onClick={() => setProgressOpen(true)}
            data-testid={`btn-record-${pending === "result" ? "result" : pending === "follow-up" ? "follow-up" : "reassessment"}`}>{pending === "result" ? t("Record Result") : pending === "follow-up" ? t("Record Follow-up") : t("Record Reassessment")}</Button></div>}
        </Card>}
        {notPassed && followUp && <Card title={t("Follow-up")} testId="training-follow-up">
          <p className="text-sm text-ink"><span data-testid="follow-up-value" className="font-semibold">{followUp.followUp && t(followUp.followUp)}</span> · {formatDateTime(followUp.createdAt, language)} · {followUp.actor}</p>
          {followUp.notes && <ClampedText className="mt-2 text-sm text-ink-2">{followUp.notes}</ClampedText>}
          {retrainings.map((item) => <div key={item.trainingId} data-testid={`retraining-${item.trainingId}`} className="mt-3"><SourceChip label={t("Retraining")} reference={`${item.activity} · ${t(statusLabel(item.status))}`} href={`/training/${item.trainingId}`} /></div>)}
        </Card>}
        <Card title={t("Source requirement")} testId="source-requirement">
          {need ? <><SourceChip label={t("Development Requirement")} reference={t(statusLabel(need.status))} href={`/development/${need.needId}`} /><p className="mt-3 text-sm text-ink">{need.objective}</p>
            <div className="mt-3"><ReassessmentBadge snapshot={snapshot} needId={need.needId} /></div>
            {nextRound.map((item) => <div key={item.trainingId} data-testid={`retraining-${item.trainingId}`} className="mt-3"><SourceChip label={t("Retraining")} reference={`${item.activity} · ${t(statusLabel(item.status))}`} href={`/training/${item.trainingId}`} /></div>)}</> : <p className="text-sm text-ink-3">{t("Requirement sumber tidak tersedia.")}</p>}
        </Card>
        {sessionPeople(session) > 1 && <Card title={t("Participants in this session")} testId="session-participants">
          <p className="mb-2 text-xs text-ink-3">{t("Training dengan nama dan tanggal yang sama. Hasil dan keputusan tetap dicatat per orang.")}</p>
          <SessionMembersList members={session} current={record.trainingId} />
        </Card>}
        {/* Once Completed, the Next step or Follow-up card above already says what comes after. */}
        {record.status !== "Completed" && <Notice tone="warning">{t("Training yang Completed tidak otomatis membuat gap kompetensi terpenuhi. Gap tetap terbuka sampai dinilai ulang.")}</Notice>}
      </div>
    </div>
    {progressOpen && <TrainingProgressModal trainingId={record.trainingId} onClose={() => setProgressOpen(false)} />}
    {joining && <BulkTrainingModal title={msg("Add Participants")} choices={openNeedChoices(snapshot, record)} initial={record} onClose={() => setJoining(false)} />}
  </>;
}

export function TrainingHistoryPage({ trainingId }: { trainingId: string }) {
  const snapshot = useSnapshot();
  const { t, language } = useLanguage();
  const record = trainingById(snapshot, trainingId);
  const employee = record && employeeById(snapshot, record.employeeId);
  if (!record || !employee || !visibleEmployees(snapshot).some((item) => item.id === employee.id)) return <NotFound what={t("Training")} backHref="/training" backLabel={t("Back to Training Tracking")} />;
  return <>
    <DetailHeader crumbs={[{ label: "HRMS" }, { label: t("Training Tracking"), href: "/training" }, { label: t("Detail"), href: `/training/${record.trainingId}` }, { label: t("History") }]}
      name={employee.fullName} meta={[...employeeMeta(snapshot, employee, t), record.activity]} status={record.status} />
    <Card title={t("Training history")} testId="status-history">
      <Timeline empty={t("Belum ada revisi.")} entries={trainingHistory(snapshot, record.trainingId).map((item) => ({
        id: item.id, date: formatDateTime(item.createdAt, language), title: t("Revision {n}", { n: item.revision }), status: item.status, actor: item.actor,
        body: [item.result && t("Result: {result}", { result: t(item.result) }), item.followUp && t("Follow-up: {followUp}", { followUp: t(item.followUp) }), item.notes].filter(Boolean).join(" · ") || undefined,
      }))} />
    </Card>
  </>;
}
