"use client";

import type { D3Feedback, D4LiveSnapshot } from "../../../supabase/types";
import { formatDate } from "../../data/selectors";
import { useLanguage } from "../../i18n/LanguageProvider";
import { PagedList } from "../../ui/DataTable";
import { Card, ClampedText } from "../../ui/primitives";

// D3's codes; a code D3 adds later shows as written instead of disappearing.
const TYPE_LABELS: Record<string, string> = { PERFORMANCE_NOTE: "Performance note", APPRECIATION: "Appreciation", IMPROVEMENT: "Needs improvement" };
const CATEGORY_LABELS: Record<string, string> = { DISCIPLINE: "Discipline", QUALITY: "Work quality", SERVICE: "Service", TEAMWORK: "Teamwork", OTHER: "Other category" };
const STATUS_LABELS: Record<string, string> = { NEW: "New", READ: "Already read", IN_PROGRESS: "In Progress", COMPLETED: "Completed" };

/** Newest first by the note's own date, then by when it was saved in D3. */
export function feedbackOf(snapshot: Pick<D4LiveSnapshot, "d3Feedback">, employeeId: string): D3Feedback[] {
  return (snapshot.d3Feedback ?? []).filter((item) => item.employeeId === employeeId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

/** R12-10 (13 Dec 2026): notes HR or a direct manager wrote in D3. D4 shows them read only; they are written and changed in D3. */
export function D3FeedbackCard({ snapshot, employeeId, self }: { snapshot: D4LiveSnapshot; employeeId: string; self: boolean }) {
  const { t, language } = useLanguage();
  const notes = feedbackOf(snapshot, employeeId);
  const label = (map: Record<string, string>, code: string | null) => code ? t(map[code] ?? code) : "";
  // D3's RLS goes by the account's role in D3, which can differ from its D4 role, so the empty text does too.
  const d3Role = snapshot.d3Role;
  const empty = snapshot.d3Feedback === undefined ? t("Catatan dari D3 belum bisa dimuat. Bagian lain halaman ini tetap memakai data terbaru.")
    : d3Role === null ? t("Akun Anda belum terdaftar di D3, jadi catatan dari D3 tidak bisa dibaca.")
    : d3Role === "MANAGER" ? (self ? t("D3 tidak menampilkan catatan tentang akun Manager sendiri; catatan hanya terlihat untuk bawahan langsung Anda.") : t("Belum ada catatan yang bisa Anda lihat. D3 hanya menampilkan catatan untuk bawahan langsung Anda."))
    : (d3Role === "EMPLOYEE" || d3Role === "STAFF") && !self ? t("Di D3 akun Anda tercatat sebagai pegawai, jadi D3 hanya memberikan catatan untuk Anda sendiri. Catatan pegawai lain baru tampil bila peran akun Anda di D3 adalah HR.")
    : d3Role && !["HR", "EMPLOYEE", "STAFF"].includes(d3Role) ? t("Peran akun Anda di D3 tidak punya akses baca ke catatan ini.")
    : self ? t("Belum ada catatan dari HR atau atasan untuk Anda.") : t("Belum ada catatan dari HR atau atasan untuk pegawai ini.");

  return <Card title={t("Notes from HR or manager")} testId="d3-feedback">
    {notes.length ? <PagedList id="d3-feedback" items={notes} itemKey={(item) => item.id} noun="notes">
      {(visible) => <ul className="space-y-3">{visible.map((item) => <li key={item.id} data-testid={`d3-feedback-${item.id}`} className="min-w-0 rounded-xl border border-line p-3">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-ink-3">
          <span className="font-semibold text-ink">{label(TYPE_LABELS, item.type)}</span>
          {item.category && <span>{label(CATEGORY_LABELS, item.category)}</span>}
          <span>{formatDate(item.date, language)}</span>
          <span>{t("dari {name}", { name: item.givenBy ?? t("HR atau atasan") })}</span>
        </p>
        {item.title && <p className="mt-1.5 break-words text-sm font-semibold text-ink">{item.title}</p>}
        <ClampedText testId={`d3-feedback-text-${item.id}`} className="mt-1 text-sm leading-6 text-ink-2">{item.text || "—"}</ClampedText>
        {(item.followUp || item.progressNote || item.followUpStatus) && <ClampedText lines={2} testId={`d3-feedback-follow-up-${item.id}`} className="mt-2 break-words text-xs leading-5 text-ink-3">
          {[item.followUp && `${t("Follow-up")}: ${item.followUp}`, item.targetDate && t("Target {date}", { date: formatDate(item.targetDate, language) }),
            item.followUpStatus && `${t("Follow-up status")}: ${label(STATUS_LABELS, item.followUpStatus)}`, item.progressNote && `${t("Progress")}: ${item.progressNote}`].filter(Boolean).join(" · ")}
        </ClampedText>}
      </li>)}</ul>}
    </PagedList> : <p data-testid="d3-feedback-empty" className="text-sm text-ink-3">{empty}</p>}
    <p className="mt-4 text-xs leading-5 text-ink-3">{t("Catatan ini ditulis di modul D3 oleh HR atau atasan langsung. D4 hanya menampilkannya; catatan diubah di D3.")}</p>
  </Card>;
}
