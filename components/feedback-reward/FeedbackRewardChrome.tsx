import Link from "next/link";
import { Award, ClipboardCheck, Gift, MessageSquareText } from "lucide-react";
import type { ReactNode } from "react";
import { LocalizedText, TranslatedText } from "@/components/i18n/LocalizedText";
import BackLink from "@/components/ui/BackLink";
import { UrlPaginationInfo } from "@/components/ui/PaginationInfo";
import { paginationClass as p } from "@/components/ui/pagination";
import { UrlPageCapsule } from "@/components/ui/PageCapsule";
import { cardClass, pageTitleClass, segmentedClass } from "@/components/ui/styles";
import type { TranslationKey } from "@/lib/i18n";

type Tab = "overview" | "feedback" | "reward";

const tabConfig: Record<Tab, { href: string; icon: typeof ClipboardCheck; key: TranslationKey }> = {
  overview: { href: "/feedback-reward", icon: ClipboardCheck, key: "dashboard" },
  feedback: { href: "/feedback-reward/feedback", icon: MessageSquareText, key: "feedback" },
  reward: { href: "/feedback-reward/reward", icon: Gift, key: "reward" },
};

export function FeedbackRewardTabs({ active }: { active: Tab }) {
  return (
    <nav className={segmentedClass.group} aria-label="Feedback and reward navigation">
      {(Object.keys(tabConfig) as Tab[]).map((tab) => {
        const config = tabConfig[tab];
        const Icon = config.icon;
        const selected = active === tab;
        return (
          <Link key={tab} href={config.href} aria-current={selected ? "page" : undefined} className={`${segmentedClass.item} ${selected ? segmentedClass.active : segmentedClass.idle}`}>
            <Icon className="size-3.5" aria-hidden="true" />
            <TranslatedText textKey={config.key} />
          </Link>
        );
      })}
    </nav>
  );
}

export function FeedbackRewardHeader({ title, description, backHref, backLabel, action }: { title: ReactNode; description: ReactNode; backHref?: string; backLabel?: ReactNode; action?: ReactNode }) {
  return (
    <header className="space-y-4">
      {backHref && backLabel && <BackLink href={backHref}>{backLabel}</BackLink>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className={pageTitleClass.title}>{title}</h1>
          <p className={pageTitleClass.subtitle}>{description}</p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </header>
  );
}

export function FeedbackMetric({ label, value, icon, tone = "blue", detail }: { label: ReactNode; value: number; icon: "feedback" | "reward" | "followup" | "notification"; tone?: "blue" | "green" | "amber" | "navy"; detail?: ReactNode }) {
  const Icon = icon === "feedback" ? MessageSquareText : icon === "reward" ? Award : icon === "followup" ? ClipboardCheck : Gift;
  const toneStyle = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    navy: "bg-slate-100 text-slate-700",
  }[tone];
  return <article className={`min-w-0 ${cardClass} p-5`}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold text-slate-600">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>{detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}</div><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${toneStyle}`}><Icon className="size-5" aria-hidden="true" /></span></div></article>;
}

// Same footer as components/hrms/TablePagination.tsx ("Page x of y | per page [10]" + page capsule), with links
// because the feedback lists keep the page (?page= or pageParam) and ?page_size= in the URL.
export function FeedbackPagination({ page, totalPages, pageParam = "page", pageSize, withPageSize = false }: { page: number; totalPages: number; pageParam?: string; pageSize?: number; withPageSize?: boolean }) {
  if (totalPages <= 1 && !withPageSize) return null;
  return (
    <div className={p.nav}>
      <UrlPaginationInfo page={page} totalPages={totalPages} pageSize={pageSize ?? 10} withPageSize={withPageSize} />
      <UrlPageCapsule page={page} totalPages={totalPages} pageParam={pageParam} />
    </div>
  );
}

// BUG-D3-045: footer for the Feedback & Reward tables, the same as the other D3
// tables in the combined app: "Showing 1–10 of 24 feedback" and, below it, the
// shared "Page x of y | per page [10]" bar with the page capsule. The page and
// page size stay in the URL (?page=, ?page_size=).
export function FeedbackTableFooter({ page, pageSize, totalItems, itemLabel, rowHint, pageParam = "page", withPageSize = true }: { page: number; pageSize: number; totalItems: number; itemLabel: { id: string; en: string }; rowHint?: { id: string; en: string }; pageParam?: string; withPageSize?: boolean }) {
  if (totalItems <= 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const current = Math.min(Math.max(page, 1), totalPages);
  const first = (current - 1) * pageSize + 1;
  const last = Math.min(current * pageSize, totalItems);
  return (
    <>
      <div className="flex flex-col gap-1 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span><LocalizedText id="Menampilkan" en="Showing" /> <b className="font-semibold text-slate-800">{first}–{last}</b> <LocalizedText id="dari" en="of" /> <b className="font-semibold text-slate-800">{totalItems}</b> <LocalizedText id={itemLabel.id} en={itemLabel.en} />.</span>
        {rowHint && <span><LocalizedText id={rowHint.id} en={rowHint.en} /></span>}
      </div>
      <div className={`${p.nav} border-t border-slate-200 bg-white px-4 py-3`}>
        <UrlPaginationInfo page={current} totalPages={totalPages} pageSize={pageSize} withPageSize={withPageSize} />
        <UrlPageCapsule page={current} totalPages={totalPages} pageParam={pageParam} />
      </div>
    </>
  );
}
