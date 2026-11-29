-- 07_daily_kpi_sekali.sql: satu entri Daily KPI per pegawai per hari, dan entri yang sudah disimpan tidak bisa diubah
-- Versi Neon dari migrasi Supabase 20261129120000_d4_kpi_daily_no_correction.sql (keputusan 29 November 2026).
-- Jalankan setelah 04. Aman dijalankan di Neon yang sudah memuat 01 sampai 05: skrip ini hanya menambah fungsi dan trigger.
-- * Unique index pada (employee_id, entry_date) tidak bisa dipakai, karena baris koreksi lama sudah berbagi tanggal.
--   Baris lama itu tetap ada, dan entri terbaru per hari tetap yang dihitung.
-- * Advisory lock membuat dua simpan untuk pegawai dan hari yang sama berjalan bergantian, sehingga keduanya tidak lolos bersamaan.
-- * Di Neon role anon dan authenticated belum tentu ada, jadi hak eksekusi hanya dicabut dari public.
-- Rollback: drop trigger d4_kpi_daily_entries_a_once on public.d4_kpi_daily_entries; drop function public.d4_kpi_daily_entry_once();

begin;
set search_path = public;

create or replace function public.d4_kpi_daily_entry_once() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('d4_kpi_daily:' || new.employee_id::text || ':' || new.entry_date::text, 0));
  if exists (select 1 from public.d4_kpi_daily_entries where employee_id = new.employee_id and entry_date = new.entry_date) then
    raise exception 'Daily KPI % sudah diisi. Skor yang sudah disimpan tidak bisa diubah.', to_char(new.entry_date, 'YYYY-MM-DD');
  end if;
  return new;
end $$;
revoke all on function public.d4_kpi_daily_entry_once() from public;

-- Nama diawali "a_" supaya berjalan sebelum trigger lain di tabel ini (urutan abjad), jadi hari yang ditolak tidak dihitung dulu.
create trigger d4_kpi_daily_entries_a_once before insert on public.d4_kpi_daily_entries
  for each row execute function public.d4_kpi_daily_entry_once();

commit;
