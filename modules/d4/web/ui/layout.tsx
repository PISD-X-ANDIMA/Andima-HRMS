"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronRight, Inbox, Lock, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useD4 } from "../data/D4DataProvider";
import { useLanguage } from "../i18n/LanguageProvider";
import { Avatar, Button, ClampedText, cx, StatusBadge } from "./primitives";
import { pageTitleClass } from "@/components/ui/styles";
import { PagedList } from "./DataTable";

/* ---------- Page header ---------- */

// Web gabungan: gaya judul halaman sama dengan D3 (components/ui/styles.ts → pageTitleClass): label modul kecil biru,
// judul tebal biasa (tidak huruf kapital semua), subjudul abu-abu.
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  const { t } = useLanguage();
  return <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <p className={pageTitleClass.eyebrow}>{t("Performance & Training")}</p>
      <h1 data-testid="page-title" className={`mt-1 ${pageTitleClass.title}`}>{title}</h1>
      <p className={`max-w-3xl ${pageTitleClass.subtitle}`}>{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
  </header>;
}

/* ---------- Detail / history page shell (same for every feature, like D3 "Feedback Detail") ---------- */

export type Crumb = { label: string; href?: string };

// An employee has no team lists (their menu is My Performance and Daily KPI): a link to one leads to their own profile.
const employeeHref = (href: string) => href === "/daily-kpi" || href.startsWith("/daily-kpi/") ? href : "/dashboard";

// Team lists only: a detail page of the employee's own record stays a link, since they can open it.
const isListRoot = (href: string) => !href.slice(1).includes("/");

/** An employee's breadcrumb: team lists become their own profile, once; their own detail and history pages stay links. */
export const employeeCrumbs = (crumbs: Crumb[], myPerformance: string): Crumb[] =>
  crumbs.map((crumb) => crumb.href && isListRoot(crumb.href) && employeeHref(crumb.href) === "/dashboard" ? { label: myPerformance, href: "/dashboard" } : crumb)
    .filter((crumb, index, all) => !index || crumb.href !== "/dashboard" || all[index - 1].href !== "/dashboard");

// NotFound also renders on the app-wide 404 page, outside D4DataProvider, where useD4 throws.
function useIsEmployee() {
  try { return useD4().snapshot?.role === "EMPLOYEE"; } catch { return false; }
}

export function Breadcrumb({ items }: { items: Crumb[] }) {
  const { t } = useLanguage();
  const router = useRouter();
  return <nav aria-label={t("Breadcrumb")} data-testid="breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-ink-3">
    {items.map((item, index) => <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1">
      {index > 0 && <ChevronRight aria-hidden="true" className="size-3.5" />}
      {item.href ? <Link href={item.href} onClick={(event) => {
        // The page just before this one is this level (a list with its filters, or the dashboard with its dialog open):
        // going back restores it as the user left it, which the Back arrow did until the lecturer review of 12 Dec 2026.
        if (visited.at(-2) !== item.href || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        router.back();
      }} className="inline-flex min-h-9 items-center hover:text-primary-600 hover:underline">{item.label}</Link> : <span aria-current="page" className="font-semibold text-ink-2">{item.label}</span>}
    </span>)}
  </nav>;
}

// Pages opened in this tab since the app loaded, oldest first. A full reload starts it again.
const visited: string[] = [];

/**
 * Called by the app shell on every page change. Coming back to the page before the current one (this Back control or
 * the browser's) removes the last step; any other page is a new step. Paths only: filters and the dashboard dialog
 * change the query with replaceState, which adds no browser history entry.
 */
export function useVisitedPages() {
  const pathname = usePathname();
  useEffect(() => {
    if (visited.at(-2) === pathname) visited.pop();
    else if (visited.at(-1) !== pathname) visited.push(pathname);
  }, [pathname]);
}

/**
 * The way back on the not-found state. It returns to the page the user came from, with its filters and open dashboard
 * dialog (team feedback, 30 Nov 2026); `href` is the way out when there is no such page: a link opened in a new tab, a
 * reload, Cmd-click. Detail headers have no Back arrow: the breadcrumb beside it already leads back, so the lecturer
 * read the two as a duplicate (review, 12 Dec 2026).
 */
function BackLink({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  return <Link href={href} data-testid="btn-back"
    onClick={(event) => {
      if (visited.length < 2 || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      router.back();
    }}
    className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-ink hover:bg-muted hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-primary-500">
    <ArrowLeft aria-hidden="true" className="size-5" />{label}</Link>;
}

export function DetailHeader({ crumbs, name, meta, status, actions }: {
  /** The full path with a link on every level above this page: it is the only way back from a detail page. */
  crumbs: Crumb[];
  name: string;
  meta: string[];
  status?: string;
  actions?: ReactNode;
}) {
  const { t } = useLanguage();
  if (useIsEmployee()) crumbs = employeeCrumbs(crumbs, t("My Performance"));
  return <div className="space-y-4">
    <Breadcrumb items={crumbs} />
    <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="h-2 bg-gradient-to-r from-primary-600 via-primary-500 to-nav-2" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-5 px-6 py-5">
        <Avatar name={name} size="lg" />
        <div className="min-w-[220px] flex-1">
          <div className="flex flex-wrap items-center gap-3"><h1 data-testid="detail-name" className="font-display text-2xl font-bold tracking-tight text-ink">{name}</h1>{status && <StatusBadge status={status} />}</div>
          <p className="mt-1 text-sm text-ink-2">{meta.filter(Boolean).join(" · ")}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </section>
  </div>;
}

/* ---------- History timeline ---------- */

export type TimelineEntry = { id: string; date: string; title: string; status?: string; actor: string; body?: ReactNode; href?: string };

// Paged like every other D4 list: a live employee profile reached 104 history entries on 13 Dec 2026.
// `paged={false}` only where an outer list already pages (Performance Review history pages its periods).
export function Timeline({ entries, empty, id = "history-list", paged = true }: { entries: TimelineEntry[]; empty: string; id?: string; paged?: boolean }) {
  const { t } = useLanguage();
  if (!entries.length) return <StateView kind="empty" title={t("Belum ada riwayat")} text={empty} />;
  if (!paged) return <TimelineList entries={entries} />;
  return <PagedList id={id} items={entries} itemKey={(entry) => entry.id} noun="history entries">{(visible) => <TimelineList entries={visible} />}</PagedList>;
}

function TimelineList({ entries }: { entries: readonly TimelineEntry[] }) {
  const { t } = useLanguage();
  return <ol className="relative space-y-4 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-line">
    {entries.map((entry) => <li key={entry.id} data-testid={`timeline-${entry.id}`} className="relative pl-9">
      <span aria-hidden="true" className="absolute left-0 top-4 flex size-6 items-center justify-center rounded-full border-2 border-primary-500 bg-surface"><span className="size-2 rounded-full bg-primary-500" /></span>
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-semibold text-ink-3">{entry.date}</p>
          {entry.status && <StatusBadge status={entry.status} />}
        </div>
        <p className="mt-1.5 font-semibold text-ink">{entry.href ? <Link href={entry.href} className="hover:text-primary-600 hover:underline">{entry.title}</Link> : entry.title}</p>
        {entry.body && <ClampedText lines={3} className="mt-1.5 text-sm text-ink-2">{entry.body}</ClampedText>}
        <p className="mt-2 text-xs text-ink-3">{t("Recorded by {actor}", { actor: entry.actor })}</p>
      </div>
    </li>)}
  </ol>;
}

/* ---------- States ---------- */

export function StateView({ kind, title, text, action }: { kind: "empty" | "error" | "forbidden" | "not-found"; title: string; text: string; action?: ReactNode }) {
  const Icon = kind === "error" ? AlertTriangle : kind === "forbidden" ? Lock : Inbox;
  return <section role={kind === "error" ? "alert" : undefined} data-testid={`state-${kind}`} className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-14 text-center shadow-card">
    <span className={cx("flex size-12 items-center justify-center rounded-full", kind === "error" ? "bg-danger-bg text-danger" : "bg-primary-50 text-primary-600")}><Icon aria-hidden="true" className="size-6" /></span>
    <h2 className="font-display font-semibold text-lg text-ink">{title}</h2>
    <p className="max-w-md text-sm text-ink-2">{text}</p>
    {action}
  </section>;
}

export function LoadingView() {
  const { t } = useLanguage();
  return <div role="status" aria-label={t("Loading D4 data")} className="space-y-6">
    <div className="h-9 w-72 animate-pulse rounded-lg bg-line" />
    <div className="h-16 animate-pulse rounded-2xl bg-surface shadow-card" />
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      {Array.from({ length: 6 }, (_, index) => <div key={index} className="flex gap-6 border-t border-line px-5 py-5 first:border-0">
        <div className="h-3 w-40 animate-pulse rounded bg-line" /><div className="h-3 flex-1 animate-pulse rounded bg-muted" /><div className="h-3 w-24 animate-pulse rounded bg-line" />
      </div>)}
    </div>
    <span className="sr-only">{t("Memuat data performance, KPI, kompetensi, dan training…")}</span>
  </div>;
}

export function NotFound({ what, backHref, backLabel }: { what: string; backHref: string; backLabel: string }) {
  const { t } = useLanguage();
  if (useIsEmployee() && employeeHref(backHref) === "/dashboard") { backHref = "/dashboard"; backLabel = t("Back to My Performance"); }
  return <StateView kind="not-found" title={t("{what} not found", { what })} text={t("Data mungkin sudah tidak ada, atau akun ini tidak memiliki akses ke data tersebut.")} action={<BackLink href={backHref} label={backLabel} />} />;
}

/** The app-wide 404 (app/not-found.tsx), in the chosen language like the D4 screens. */
export function MissingPage() {
  const { t } = useLanguage();
  return <NotFound what={t("Page")} backHref="/dashboard" backLabel={t("Back to People Dashboard")} />;
}

export function Forbidden() {
  const { t } = useLanguage();
  return <StateView kind="forbidden" title={t("Restricted access")} text={t("Hanya HR atau manager yang dapat membuat atau mengubah data ini.")} />;
}

/* ---------- Toasts ---------- */

export function Toasts({ position = "floating" }: { position?: "floating" | "dialog" | "page" }) {
  const inline = position !== "floating";
  const { toasts, dismissToast } = useD4();
  const { t } = useLanguage();
  // A newly opened form must not inherit the previous form's success message or cover its own actions.
  const [previous] = useState(() => position === "dialog" ? toasts : []);
  const visible = inline ? toasts.filter((toast) => !previous.includes(toast)).slice(-1) : toasts;
  if (inline && !visible.length) return null;
  return <div aria-live="polite" className={inline ? "px-4 pb-2" : "pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(451px,calc(100vw-2rem))] flex-col gap-2"}>
    {/* Design System PISD 6410:132 (Normal state). The error toast follows the same shape in the System/business error red.
        Solid instead of the 70% fill: a toast floats over tables, and their text would show through. Success is white with
        a green check and label: the class agreed on a white success indicator (recording 21 Nov 2026, mas Bram item 6). */}
    {visible.map((toast) => <div key={toast.id} role={toast.tone === "error" ? "alert" : "status"} data-testid={`toast-${toast.tone}`}
      className={cx("pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 font-display shadow-card", toast.tone === "success" ? "border-line bg-surface" : "border-[#f5b8c2] bg-danger-bg")}>
      {toast.tone === "success" && position !== "dialog" && <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />}
      <div className="min-w-0 flex-1">
        {(toast.tone === "error" || position !== "dialog") && <p className={cx("text-xs font-bold leading-4", toast.tone === "success" ? "text-success" : "text-[#8f1c2d]")}>{toast.tone === "success" ? t("SUCCEED") : inline ? t("Penyimpanan gagal") : t("FAILED")}</p>}
        <p className={cx("mt-0.5 text-sm leading-5", toast.tone === "success" ? "text-ink" : "text-[#b42335]", inline && toast.tone === "error" && "[:is(form,[data-testid=modal]):has([data-testid=form-error])_&]:hidden")}>{toast.text}</p>
      </div>
      <button type="button" data-testid="btn-toast-close" aria-label={t("Dismiss notification")} onClick={() => dismissToast(toast.id)}
        className={cx("-mr-1 rounded p-1", toast.tone === "success" ? "text-ink-2 hover:bg-muted" : "text-[#b42335] hover:bg-[#f5b8c2]/40")}><X className="size-4" /></button>
    </div>)}
  </div>;
}

export { Button };
