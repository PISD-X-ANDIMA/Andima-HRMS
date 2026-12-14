-- HR Manager (HCC-HR-MGR) gets the D4 role HR instead of MANAGER (decision 6 Dec 2026).
-- Since PR #111 only HR finalizes a Performance Review from Daily KPI and only HR reopens a period. '%-MGR' made every
-- HR Manager a MANAGER, and HR meant POS-HR alone, so on the live data no HR Manager account could finalize, while the
-- fixture preview (HR actor = an HR Manager) showed them finalizing. HR and MANAGER differ only in those two actions;
-- reading and every other write stay the same. The self rules (no finalizing or assessing oneself) are unchanged.
--
-- Rollout: apply only after 20261120120000 is confirmed applied on the target database, because this definition keeps
-- its APPROVED/PROVISIONED filter; applied earlier, PENDING accounts would lose their role too. Reopening a period also
-- needs 20261124150000 (the d4_period_reopenings table and its HR-only insert policy). Apply only with PO approval and
-- after a notice in the WEB DEV group; not applied by the D4 team.
-- Rollback: save pg_get_functiondef('public.d4_current_role'::regproc) before applying and rerun that saved definition.

create or replace function public.d4_current_role() returns public.d3_app_role
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    -- Before '%-MGR': HCC-HR-MGR would otherwise match it and become MANAGER.
    when p.code in ('POS-HR', 'DEMO-D3-HR', 'HCC-HR-MGR') then 'HR'
    when p.code like 'DIR-%' then 'MANAGEMENT'
    when p.code like '%-MGR' then 'MANAGER'
    else 'EMPLOYEE'
  end::public.d3_app_role
  from public.b2_register r
  left join public.d3_positions p on p.id = r.position_id
  where r.id = auth.uid() and coalesce(r.is_active, true) and r.full_name is not null
    and r.registration_status in ('APPROVED', 'PROVISIONED')
$$;
