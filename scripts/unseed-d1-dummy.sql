-- Hapus data dummy D1 yang dibuat scripts/seed-d1-dummy.sql (dan snapshot riwayat gap analysis bertanda dummy).
-- Data asli (d1_kpi_scores, riwayat is_dummy = false) tidak disentuh.
--
-- Jalankan:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/unseed-d1-dummy.sql

DO $unseed$
DECLARE
  scores int;
  history int;
BEGIN
  DELETE FROM public.d1_kpi_scores_dummy WHERE employee_ref LIKE 'DUMMY-%';
  GET DIAGNOSTICS scores = ROW_COUNT;
  DELETE FROM public.d1_gap_analysis_history WHERE is_dummy AND employee_ref LIKE 'DUMMY-%';
  GET DIAGNOSTICS history = ROW_COUNT;
  RAISE NOTICE 'Hapus dummy D1: % skor, % baris riwayat gap analysis.', scores, history;
END
$unseed$;
