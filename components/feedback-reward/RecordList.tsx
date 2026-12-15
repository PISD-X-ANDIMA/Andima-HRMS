"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ChevronRight, History } from "lucide-react";
import { PersonCell, useRowLink } from "@/components/feedback-reward/FeedbackListView";
import { EmptyState, StatusBadge } from "@/components/feedback-reward/FeedbackRewardUI";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { cardClass, tableClass } from "@/components/ui/styles";
import { feedbackRewardLabel } from "@/lib/feedback-reward-labels";
import { dateLabel } from "@/utils/feedback-reward-format";
import type { AuditEntry, EmployeeIdentity, Feedback, Reward } from "@/types/feedback-reward";

const person = (employee: EmployeeIdentity | null, fallback: string) => employee ? `${employee.full_name} · ${employee.employee_id}` : fallback;

// BUG-D3-045: the reward list is a table with the standard footer, the same
// layout as the feedback list and the other D3 tables.
export function RewardList({ records, footer }: { records: Reward[]; footer?: ReactNode }) {
  const { language } = useLanguage();
  const rowLink = useRowLink();
  const copy = language === "id"
    ? { empty: "Belum ada reward yang sesuai", emptyHint: "Coba ubah filter atau periode yang dipilih.", employee: "Pegawai", unavailable: "Pegawai tidak tersedia", reward: "Apresiasi", proposer: "Pengaju", date: "Tanggal", status: "Status", open: "Buka detail" }
    : { empty: "No matching rewards yet", emptyHint: "Try changing the selected filter or period.", employee: "Employee", unavailable: "Employee unavailable", reward: "Recognition", proposer: "Proposer", date: "Date", status: "Status", open: "Open detail" };
  if (!records.length) return <EmptyState title={copy.empty} description={copy.emptyHint} />;
  return (
    <section className={`overflow-hidden ${cardClass}`}>
      <div className="overflow-x-auto">
        <table className={`${tableClass.table} min-w-[680px]`}>
          <thead className={tableClass.head}>
            <tr className="border-b border-slate-200">
              <th className={tableClass.headCell}>{copy.employee}</th>
              <th className={tableClass.headCell}>{copy.reward}</th>
              <th className={`${tableClass.headCell} hidden lg:table-cell`}>{copy.proposer}</th>
              <th className={tableClass.headCell}>{copy.date}</th>
              <th className={tableClass.headCell}>{copy.status}</th>
              <th className={`${tableClass.headCell} w-10`}><span className="sr-only">{copy.open}</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((record) => {
              const href = `/feedback-reward/reward/${record.id}`;
              return (
                <tr key={record.id} {...rowLink(href)} aria-label={`${copy.open}: ${record.title}`} className="group cursor-pointer bg-white outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B6FF5]/40">
                  <td className="px-4 py-3.5"><PersonCell person={record.employee} fallback={copy.unavailable} /></td>
                  <td className="px-4 py-3.5">
                    <Link href={href} className="line-clamp-1 max-w-[420px] text-xs font-semibold text-slate-900 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline">{record.title}</Link>
                    <p className="mt-0.5 text-[11px] text-emerald-700">{feedbackRewardLabel(record.reward_type, language)}</p>
                  </td>
                  <td className="hidden max-w-[200px] truncate px-4 py-3.5 text-xs text-slate-600 lg:table-cell">{record.proposer?.full_name ?? "-"}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">{dateLabel(record.date, false, language)}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={record.status} /></td>
                  <td className="px-4 py-3.5 text-right"><ChevronRight size={16} aria-hidden="true" className="inline-block text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {footer}
    </section>
  );
}

export function RecordList({ records }: { records: (Feedback | Reward | AuditEntry)[]; audit?: boolean }) {
  const { language } = useLanguage();
  const copy = language === "id" ? { empty: "Belum ada catatan audit", employee: "Pegawai tidak tersedia", actor: "Aktor tidak tersedia", detail: "Lihat detail", action: "Aksi" } : { empty: "No audit records yet", employee: "Employee unavailable", actor: "Actor unavailable", detail: "View details", action: "Action" };
  if (!records.length) return <EmptyState title={copy.empty} description={language === "id" ? "Aktivitas feedback dan reward akan tercatat di sini." : "Feedback and reward activity will be recorded here."} />;
  return <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">{records.map((record) => {
    if ("entity_type" in record) return <article key={record.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:flex sm:items-center sm:justify-between sm:gap-5"><div className="flex min-w-0 gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><History size={18} /></span><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.08em] text-blue-600">{feedbackRewardLabel(record.entity_type, language)} · {feedbackRewardLabel(record.action, language)}</p><h2 className="mt-1 truncate font-[family-name:var(--font-poppins)] text-sm font-bold text-slate-900">{person(record.employee, copy.employee)}</h2><p className="mt-1 text-xs text-slate-500">{copy.action}: {record.action} · {person(record.actor, copy.actor)}</p></div></div><time className="mt-3 block shrink-0 text-xs font-semibold text-slate-500 sm:mt-0">{dateLabel(record.created_at, true, language)}</time></article>;
    const feedback = "feedback_text" in record; const kind = feedback ? "feedback" : "reward";
    return <Link key={record.id} href={`/feedback-reward/${kind}/${record.id}`} className={`group flex flex-wrap items-center justify-between gap-3 ${cardClass} p-4 transition hover:border-blue-400`}><div><p className="text-xs font-semibold text-blue-600">{person(record.employee, copy.employee)}</p><p className="mt-1 font-[family-name:var(--font-poppins)] font-bold text-slate-900">{record.title}</p></div><span className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 group-hover:underline">{copy.detail}<ArrowRight size={15} /></span></Link>;
  })}</div>;
}

export function RecordCards({ records }: { records: (Feedback | Reward)[] }) { return <RecordList records={records} />; }
