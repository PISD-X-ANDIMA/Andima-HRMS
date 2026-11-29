-- Daily KPI: one entry per employee and day, never changed (decision 29 Nov 2026, replacing the correction rows of
-- 20261108130000: "a correction is a new row for the same day").
-- * The app and the API already refuse a second save for a filled day. This trigger closes the last path: an employee
--   inserting through the Supabase REST API with their own token, which the insert policy "D4 KPI daily insert own entry"
--   still allows. UPDATE and DELETE were never granted (20261108130000 grants select and insert only).
-- * A unique index on (employee_id, entry_date) is not possible: rows corrected before this decision share a day
--   (9 days on 29 Nov 2026). Those rows stay as they are; the newest row of such a day keeps counting.
-- * The advisory lock serializes two saves of the same employee and day, so both cannot pass the check at once.
-- * security definer: the check must see every row of the day, whatever the caller's select policy shows.
--
-- Rollout: needs PO approval (shared production database). Apply after 20261108130000.
-- Rollback: drop trigger d4_kpi_daily_entries_a_once on public.d4_kpi_daily_entries; drop function public.d4_kpi_daily_entry_once();

create or replace function public.d4_kpi_daily_entry_once() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('d4_kpi_daily:' || new.employee_id::text || ':' || new.entry_date::text, 0));
  if exists (select 1 from public.d4_kpi_daily_entries where employee_id = new.employee_id and entry_date = new.entry_date) then
    raise exception 'Daily KPI % sudah diisi. Skor yang sudah disimpan tidak bisa diubah.', to_char(new.entry_date, 'YYYY-MM-DD');
  end if;
  return new;
end $$;
revoke all on function public.d4_kpi_daily_entry_once() from public, anon, authenticated;

-- Named to fire before d4_kpi_daily_entries_calculate (alphabetical), so a refused day is not scored first.
create trigger d4_kpi_daily_entries_a_once before insert on public.d4_kpi_daily_entries
  for each row execute function public.d4_kpi_daily_entry_once();
