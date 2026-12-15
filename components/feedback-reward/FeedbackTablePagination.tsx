"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import TablePagination from "@/components/hrms/TablePagination";
import { useLanguage } from "@/components/i18n/LanguageProvider";

type Props = {
  page: number;
  pageSize: number;
  totalItems: number;
  // Page path and its current query (filters), built on the server.
  basePath: string;
  query: string;
  // Query keys for this list. The dashboard has two lists on one page, so
  // each keeps its own page and page size in the URL.
  pageKey?: string;
  sizeKey?: string;
  itemLabel: { id: string; en: string };
  // Optional note on the right of the count, e.g. "Click a row to open it".
  rowHint?: { id: string; en: string };
  stacked?: boolean;
};

// The standard D3 table footer (BUG-D3-045) for the Feedback & Reward lists:
// "Showing 1–10 of 24 feedback" above the same "Page X of Y | per page [size]"
// bar and page capsule as every other table. These lists are rendered on the
// server, so the page and page size live in the URL instead of in state.
export default function FeedbackTablePagination({ page, pageSize, totalItems, basePath, query, pageKey = "page", sizeKey = "page_size", itemLabel, rowHint, stacked }: Props) {
  const router = useRouter();
  const { language } = useLanguage();
  const [isPending, startTransition] = useTransition();
  if (totalItems <= 0) return null;

  const isId = language === "id";
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const first = (currentPage - 1) * pageSize + 1;
  const last = Math.min(currentPage * pageSize, totalItems);

  function go(updates: Record<string, string | null>) {
    const next = new URLSearchParams(query);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const encoded = next.toString();
    startTransition(() => router.push(encoded ? `${basePath}?${encoded}` : basePath, { scroll: false }));
  }

  return (
    <div aria-busy={isPending}>
      <div className="flex flex-col gap-1 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span aria-live="polite">{isId ? "Menampilkan" : "Showing"} <b className="font-semibold text-slate-800">{first}–{last}</b> {isId ? "dari" : "of"} <b className="font-semibold text-slate-800">{totalItems}</b> {isId ? itemLabel.id : itemLabel.en}.</span>
        {rowHint && <span>{isId ? rowHint.id : rowHint.en}</span>}
      </div>
      <TablePagination
        page={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        stacked={stacked}
        onPageChange={(nextPage) => go({ [pageKey]: nextPage > 1 ? String(nextPage) : null })}
        onPageSizeChange={(size) => go({ [sizeKey]: String(size), [pageKey]: null })}
      />
    </div>
  );
}
