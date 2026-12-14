"use client";

import { useMemo } from "react";
import { trainingSessionKey } from "../../../shared/rules";
import type { TrainingVersion } from "../../../training/types";
import { useSnapshot } from "../../data/D4DataProvider";
import { developmentNeeds, employeeById, formatDate, trainings, visibleEmployees } from "../../data/selectors";
import { msg } from "../../../shared/text";
import { useLanguage } from "../../i18n/LanguageProvider";
import { sessionParticipants, sessionPeople } from "./rows";
import { PagedList } from "../../ui/DataTable";
import { Button, ButtonLink, Notice, StatusBadge } from "../../ui/primitives";
import { FormModal, SuggestField } from "../../ui/forms";

const STATUS_ORDER = ["Planned", "In Progress", "Completed", "Cancelled"];

/** Employee cell of a session row: how many people, then their names, so the row still says who is on it. */
export function SessionPeople({ members }: { members: readonly TrainingVersion[] }) {
  const snapshot = useSnapshot();
  const { t } = useLanguage();
  const names = [...new Set(members.map((item) => item.employeeId))].map((id) => employeeById(snapshot, id)?.fullName ?? "—").sort((a, b) => a.localeCompare(b));
  // Three names and a count: with 48 people the full list pushed the table sideways.
  const shown = names.slice(0, 3).join(", ") + (names.length > 3 ? ` ${t("+{count} more", { count: names.length - 3 })}` : "");
  return <span data-testid="session-people" className="block min-w-[140px] max-w-[260px] whitespace-normal">
    <strong className="block font-semibold text-ink">{t("{count} participants", { count: names.length })}</strong>
    <span title={names.join(", ")} className="line-clamp-2 text-xs text-ink-3 [overflow-wrap:anywhere]">{shown}</span>
  </span>;
}

/** Status cell of a session row: one badge per status with how many participants have it. */
export function SessionStatus({ members }: { members: readonly TrainingVersion[] }) {
  const counts = STATUS_ORDER.map((status) => [status, sessionPeople(members.filter((item) => item.status === status))] as const).filter(([, count]) => count);
  return <span data-testid="session-status" className="flex flex-col items-start gap-1">
    {counts.map(([status, count]) => <span key={status} className="inline-flex items-center gap-1.5"><StatusBadge status={status} />{counts.length > 1 || count > 1 ? <span className="text-xs tabular-nums text-ink-2">{count}</span> : null}</span>)}
  </span>;
}

/** Participants of one session, each linking to their own training (result and decision stay per person). */
export function SessionMembersList({ members, current }: { members: readonly TrainingVersion[]; current?: string }) {
  const snapshot = useSnapshot();
  const { t } = useLanguage();
  const participants = sessionParticipants(members).map(({ employeeId, records }) => ({ employeeId, records, employee: employeeById(snapshot, employeeId) }))
    .sort((a, b) => (a.employee?.fullName ?? "").localeCompare(b.employee?.fullName ?? ""));
  const objectives = new Map(developmentNeeds(snapshot).map((need) => [need.needId, need.objective]));
  return <PagedList id="session-members" items={participants} itemKey={(item) => item.employeeId} noun="participants">{(visible) => <ul data-testid="session-members" className="divide-y divide-line">
    {visible.map(({ employeeId, employee, records }) => <li key={employeeId} data-testid="session-member" className="space-y-1.5 py-2.5">
      <p className="font-semibold text-ink [overflow-wrap:anywhere]">{employee?.fullName ?? "—"} <span className="text-xs font-normal text-ink-3">{employee?.employeeId}</span></p>
      {records.map((item) => <div key={item.trainingId} data-testid="session-requirement" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <span className="min-w-0 flex-1 basis-40 text-xs text-ink-2 [overflow-wrap:anywhere]">{objectives.get(item.developmentNeedId) ?? "—"}</span>
        <span className="flex items-center gap-3">
          <StatusBadge status={item.status} />
          {item.trainingId === current ? <span className="text-xs text-ink-3">{t("This training")}</span>
            : <ButtonLink href={`/training/${item.trainingId}`} size="sm" testId="session-member">{t("View Detail")}</ButtonLink>}
        </span>
      </div>)}
    </li>)}
  </ul>}</PagedList>;
}

export function SessionMembersModal({ activity, date, members, onClose }: { activity: string; date: string; members: readonly TrainingVersion[]; onClose: () => void }) {
  const { t, language } = useLanguage();
  return <FormModal title={activity} description={`${formatDate(date, language)} · ${t("{count} participants", { count: sessionPeople(members) })}`} onClose={onClose}
    footer={<Button variant="secondary" data-testid="btn-modal-cancel" onClick={onClose}>{t("Close")}</Button>}>
    <SessionMembersList members={members} />
  </FormModal>;
}

/** The server's message for a second training with this name and date on one requirement (`assertNoDuplicateTraining`). */
export const DUPLICATE_TRAINING = msg("Requirement ini sudah punya training dengan nama dan tanggal yang sama.");

/**
 * Requirements already on the session a form is typing (same name and date, not cancelled). The server refuses a second
 * training for them, so a form marks them before saving instead of failing on save (6 Dec 2026).
 */
export function useSessionNeeds(activity: string, date: string): ReadonlySet<string> {
  const snapshot = useSnapshot();
  return useMemo(() => {
    if (!activity.trim() || !date) return new Set<string>();
    const key = trainingSessionKey({ activity, date });
    return new Set(trainings(snapshot).filter((item) => item.status !== "Cancelled" && trainingSessionKey(item) === key).map((item) => item.developmentNeedId));
  }, [snapshot, activity, date]);
}

type OpenSession = { key: string; activity: string; date: string; count: number };

/**
 * Sessions still open (a participant Planned or In Progress) among the trainings this viewer can see, newest date first.
 * The count is the people not cancelled, as the session row counts them.
 */
function useOpenSessions(): OpenSession[] {
  const snapshot = useSnapshot();
  return useMemo(() => {
    const visible = new Set(visibleEmployees(snapshot).map((item) => item.id));
    const sessions = new Map<string, TrainingVersion[]>();
    for (const item of trainings(snapshot)) {
      if (!visible.has(item.employeeId) || item.status === "Cancelled") continue;
      const key = trainingSessionKey(item);
      sessions.set(key, [...(sessions.get(key) ?? []), item]);
    }
    return [...sessions].filter(([, members]) => members.some((item) => item.status === "Planned" || item.status === "In Progress"))
      .map(([key, members]) => ({ key, activity: members[0].activity.trim(), date: members[0].date, count: sessionPeople(members) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [snapshot]);
}

/**
 * The Training / activity field of every training form. A session only groups when the name and date match, so a name
 * typed slightly differently made a second "session" of the same training; the field suggests the names of open
 * sessions. It used the browser's own suggestion list, which drew a dark popup and an arrow on a field people type into
 * (lecturer review, 12 Dec 2026), so it uses the design-system list without the arrow.
 */
export function SessionActivityField({ label, testId, value, onChange, error }: { label: string; testId: string; value: string; onChange: (value: string) => void; error?: string }) {
  const names = [...new Set(useOpenSessions().map((item) => item.activity))];
  return <SuggestField label={label} testId={testId} required maxLength={200} value={value} onChange={onChange} suggestions={names} chevron={false} error={error} className="sm:col-span-2" />;
}

/**
 * Under every Training / activity field: says when the name and date join an open session, or which date to pick to
 * join it. `min` and `max` are the dates the form accepts, so it never offers a date the save refuses. `blocked`: the
 * form's requirements are already on the typed session, so it does not invite them to join it.
 */
export function SessionHint({ activity, date, min, max, blocked, onPickDate }: { activity: string; date: string; min?: string; max?: string; blocked?: boolean; onPickDate: (date: string) => void }) {
  const { t, language } = useLanguage();
  const sessions = useOpenSessions();
  const typed = activity.trim() && trainingSessionKey({ activity, date: "" });
  const sameName = typed ? sessions.filter((item) => trainingSessionKey({ activity: item.activity, date: "" }) === typed && (!min || item.date >= min) && (!max || item.date <= max)) : [];
  const joins = !blocked && sameName.find((item) => item.date === date);
  return <>
    {joins ? <div className="sm:col-span-2"><Notice><span data-testid="session-join-hint">{t("Masuk ke sesi yang sudah ada: {activity}, {date}, {count} peserta.", { activity: joins.activity, date: formatDate(joins.date, language), count: joins.count })}</span></Notice></div>
      : !blocked && sameName.some((item) => item.date !== date) && <div className="sm:col-span-2"><Notice
        action={sameName.filter((item) => item.date !== date).slice(0, 3).map((item) => <Button key={item.key} variant="secondary" size="sm" data-testid="btn-session-date" onClick={() => onPickDate(item.date)}>
          {formatDate(item.date, language)} ({t("{count} participants", { count: item.count })})</Button>)}>
        <span data-testid="session-date-hint">{t("Sesi dengan nama ini ada pada tanggal lain. Pilih tanggalnya agar peserta tergabung:")}</span>
      </Notice></div>}
  </>;
}
