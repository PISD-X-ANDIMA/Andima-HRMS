// Rows per page for every D3 table footer (TablePagination). Same choices as
// every table in the combined D1–D4 app (PAGE_SIZE_OPTIONS in branch
// Gabungan-D1-D4, components/ui/pagination.ts): 10, 20, 50, 100, default 10.
// Kept out of the "use client" component so server code (the Feedback & Reward
// lists, which read the page size from the URL) gets the real values.
export const TABLE_PAGE_SIZES = [10, 20, 50, 100] as const;
export const DEFAULT_TABLE_PAGE_SIZE = TABLE_PAGE_SIZES[0];

// The page-size choices, always all four like the combined app. A list with
// its own default outside them (the dashboard reward card shows 3) keeps that
// size in the list too.
export function pageSizeOptions(current: number) {
  const sizes: number[] = [...TABLE_PAGE_SIZES];
  if (!sizes.includes(current)) sizes.push(current);
  return sizes.sort((a, b) => a - b);
}
