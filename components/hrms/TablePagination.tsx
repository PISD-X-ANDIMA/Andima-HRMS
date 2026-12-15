"use client";

import PageCapsule from "@/components/ui/PageCapsule";
import PaginationInfo from "@/components/ui/PaginationInfo";
import { paginationClass as p } from "@/components/ui/pagination";
import { TABLE_PAGE_SIZES } from "@/components/hrms/table-page-sizes";

// Ukuran halaman tabel D3 (10/20/50/100, default 10) - sama dengan PAGE_SIZE_OPTIONS gabungan.
export { DEFAULT_TABLE_PAGE_SIZE, TABLE_PAGE_SIZES, pageSizeOptions } from "@/components/hrms/table-page-sizes";

type TablePaginationProps = {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  /** Diisi = tampilkan pemilih "per page" (10/20/50/100). */
  onPageSizeChange?: (pageSize: number) => void;
  /** Kiri & kanan selalu bertumpuk, untuk kartu sempit (mis. kolom reward di dashboard Feedback & Reward). */
  stacked?: boolean;
};

// Footer pagination tabel, gaya sama di semua modul web gabungan:
// kiri "Page x of y | per page [10]", kanan kapsul nomor halaman.
// Tampil selama tabel punya baris (dengan pemilih per halaman), supaya ukuran halaman tetap bisa diganti.
export default function TablePagination({ page, pageSize, totalItems, onPageChange, onPageSizeChange, stacked = false }: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);

  if (totalItems === 0 || (!onPageSizeChange && totalItems <= pageSize)) return null;

  const navClass = stacked ? p.nav.replace("md:flex-row", "") : p.nav;

  return (
    <div className={`${navClass} border-t border-slate-200 bg-white px-4 py-3`}>
      <PaginationInfo
        page={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        pageSizeOptions={TABLE_PAGE_SIZES}
        onPageSizeChange={onPageSizeChange && ((size) => { onPageSizeChange(size); onPageChange(1); })}
      />
      <PageCapsule page={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
    </div>
  );
}
