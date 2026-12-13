"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { EmptyState, StatusBadge } from "@/components/feedback-reward/FeedbackRewardUI";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { cardClass, tableClass } from "@/components/ui/styles";
import { feedbackRewardLabel } from "@/lib/feedback-reward-labels";
import { dateLabel } from "@/utils/feedback-reward-format";
import type { EmployeeIdentity, Feedback } from "@/types/feedback-reward";

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

// Person cell shared by the feedback and reward tables: initials, name, code.
export function PersonCell({ person, fallback }: { person: EmployeeIdentity | null | undefined; fallback: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-100 text-[11px] font-bold text-blue-700">{person ? initials(person.full_name) : "-"}</span>
      <div className="min-w-0">
        <p className="max-w-[200px] truncate text-xs font-bold text-slate-900">{person?.full_name ?? fallback}</p>
        {person?.employee_id && <p className="mt-0.5 text-[11px] text-slate-500">{person.employee_id}</p>}
      </div>
    </div>
  );
}

// Opens a row's detail page from anywhere on the row, like the ticket table.
// The title stays a real link, so it can still be opened in a new tab.
export function useRowLink() {
  const router = useRouter();
  return (href: string) => ({
    tabIndex: 0,
    onClick: (event: React.MouseEvent) => { if (!(event.target as HTMLElement).closest("a")) router.push(href); },
    onKeyDown: (event: React.KeyboardEvent) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); router.push(href); } },
  });
}

// BUG-D3-045: the feedback list is a table with the standard footer (count,
// rows per page, page capsule), the same layout as the other D3 tables.
// Employees see who gave the feedback; HR and managers see who received it.
export function FeedbackListView({ records, footer, viewer = "manager" }: { records: Feedback[]; footer?: ReactNode; viewer?: "manager" | "employee" }) {
  const { language } = useLanguage();
  const rowLink = useRowLink();
  const isId = language === "id";
  const copy = isId
    ? { empty: "Belum ada umpan balik yang sesuai", emptyHint: "Coba ubah kata kunci atau filter yang digunakan.", person: viewer === "employee" ? "Diberikan oleh" : "Pegawai", feedback: "Feedback", date: "Tanggal", target: "Target", status: "Tindak lanjut", open: "Buka detail", unavailable: "Pegawai tidak tersedia" }
    : { empty: "No matching feedback yet", emptyHint: "Try adjusting the search keyword or selected filters.", person: viewer === "employee" ? "Given by" : "Employee", feedback: "Feedback", date: "Date", target: "Target", status: "Follow-up", open: "Open detail", unavailable: "Employee unavailable" };
  if (!records.length) return <EmptyState title={copy.empty} description={copy.emptyHint} />;

  return (
    <section className={`overflow-hidden ${cardClass}`}>
      <div className="overflow-x-auto">
        <table className={`${tableClass.table} min-w-[680px]`}>
          <thead className={tableClass.head}>
            <tr className="border-b border-slate-200">
              <th className={tableClass.headCell}>{copy.person}</th>
              <th className={tableClass.headCell}>{copy.feedback}</th>
              <th className={tableClass.headCell}>{copy.date}</th>
              <th className={`${tableClass.headCell} hidden lg:table-cell`}>{copy.target}</th>
              <th className={tableClass.headCell}>{copy.status}</th>
              <th className={`${tableClass.headCell} w-10`}><span className="sr-only">{copy.open}</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((record) => {
              const href = `/feedback-reward/feedback/${record.id}`;
              return (
                <tr key={record.id} {...rowLink(href)} aria-label={`${copy.open}: ${record.title}`} className="group cursor-pointer bg-white outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B6FF5]/40">
                  <td className="px-4 py-3.5"><PersonCell person={viewer === "employee" ? record.giver : record.employee} fallback={copy.unavailable} /></td>
                  <td className="px-4 py-3.5">
                    <Link href={href} className="line-clamp-1 max-w-[420px] text-xs font-semibold text-slate-900 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline">{record.title}</Link>
                    <p className="mt-0.5 text-[11px] text-slate-500">{feedbackRewardLabel(record.feedback_type, language)} · {feedbackRewardLabel(record.category, language)}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">{dateLabel(record.date, false, language)}</td>
                  <td className="hidden whitespace-nowrap px-4 py-3.5 text-xs text-slate-600 lg:table-cell">{record.target_date ? dateLabel(record.target_date, false, language) : "-"}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={record.follow_up_status} /></td>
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
