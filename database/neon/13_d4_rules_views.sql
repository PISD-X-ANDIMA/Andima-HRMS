-- PostgreSQL 16/17. Requires shared D1, D3 and B2 tables. This transaction only writes D4 objects.
begin;
set local search_path = public, pg_temp;

-- Fail before installing any rules when a required shared relation is missing.
do $$
begin
  perform id, auth_user_id, full_name, employee_id, employment_status, position_id, registration_status,
          is_active, app_role, email, departement_id from public.b2_register limit 0;
  perform id, job_code, status_posisi, nama_posisi from public.d1_job_positions limit 0;
  perform position_id, kpi_weight, kpi_name, kpi_target from public.d1_kpi_definitions limit 0;
end $$;

-- 1. D1 positions D4 can score with, one row per active KPI.
create or replace view public.d4_kpi_d1_catalog as
with positions as (
  select jp.id, jp.job_code, jp.nama_posisi, 1000 + substring(jp.job_code from '[0-9]+')::integer as role_order
  from public.d1_job_positions jp
  where jp.status_posisi = 'Active' and jp.job_code ~ '[0-9]'
    and (select sum(k.kpi_weight) from public.d1_kpi_definitions k
         where k.position_id = jp.id and k.is_active and k.deleted_at is null) = 100
)
select p.id as d1_position_id, p.job_code::text as d1_job_code, p.role_order, p.nama_posisi::text as role_name,
  -- D1 keeps the workbook order in metadata for the KPI it copied from V5.1; the others follow creation order.
  row_number() over (partition by p.id order by
    case when k.metadata->>'indicator_order' ~ '^[0-9]+$' then (k.metadata->>'indicator_order')::integer end nulls last,
    k.created_at, k.id)::integer as indicator_order,
  k.kpi_name::text as kpi_name, k.kpi_target::text as target, k.kpi_weight as weight_percent, k.id as d1_kpi_id
from positions p
join public.d1_kpi_definitions k on k.position_id = p.id and k.is_active and k.deleted_at is null;

-- 2. D3 position -> D1 role. D1 maps one D3 position to one D1 position (integration note, 10 Nov); distinct on keeps
--    the answer stable if that ever changes.
create or replace view public.d4_kpi_d1_position_roles as
select distinct on (m.position_id) m.position_id, c.role_order
from public.d3_d1_position_mappings m
join (select distinct d1_position_id, role_order from public.d4_kpi_d1_catalog) c on c.d1_position_id = m.d1_position_id
where m.is_active
order by m.position_id, c.role_order;

-- 3. What the app and the triggers read: the D4 catalog plus the D1 roles in every version from 2026-11 on.
create or replace view public.d4_kpi_catalog_rows as
select role_order, role_name, indicator_order, kpi_name, target, weight_percent, source_version,
  'D4'::text as kpi_source, null::text as d1_job_code, null::uuid as d1_kpi_id
from public.d4_kpi_role_catalog
union all
select c.role_order, c.role_name, c.indicator_order, c.kpi_name, c.target, c.weight_percent, v.source_version,
  'D1', c.d1_job_code, c.d1_kpi_id
from public.d4_kpi_d1_catalog c
join public.d4_kpi_catalog_versions v on v.effective_from >= '2026-11';

create or replace view public.d4_kpi_position_roles as
select v.source_version, r.position_id, r.role_order, 'D1'::text as kpi_source
from public.d4_kpi_d1_position_roles r
join public.d4_kpi_catalog_versions v on v.effective_from >= '2026-11'
union all
select k.source_version, k.position_id, k.role_order, 'D4'
from public.d4_position_kpi_roles k
join public.d4_kpi_catalog_versions v on v.source_version = k.source_version
where v.effective_from < '2026-11'
   or not exists (select 1 from public.d4_kpi_d1_position_roles r where r.position_id = k.position_id);

create or replace function public.d4_kpi_version_for(period text) returns text
language sql stable set search_path = public, pg_temp as $$
  select source_version from public.d4_kpi_catalog_versions
  where effective_from <= period order by effective_from desc limit 1
$$;

-- A new scorecard must use the version in force for its period, whatever the client sends.
create or replace function public.d4_check_kpi_version() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare expected text := public.d4_kpi_version_for(new.period);
begin
  if new.definition_version is distinct from expected then
    raise exception 'Scorecard periode % harus memakai katalog KPI %', new.period, coalesce(expected, '(belum ada katalog yang berlaku)');
  end if;
  return new;
end;
$$;

-- Same formula as 20261017130000 (weighted = weight x raw score / 100, total rounded to 2 decimals), read from the
-- combined catalog and looped over the role's own number of indicators.
create or replace function public.d4_calculate_kpi_assessment() returns trigger
language plpgsql set search_path = public as $$
declare
  role_title text;
  indicator_count integer;
  total_weight integer;
  max_score integer;
  template record;
  line jsonb;
  raw_score integer;
  weighted_total numeric := 0;
  all_scored boolean := true;
begin
  max_score := case when new.definition_version in ('V3.1', 'V5.1') then 5 else 100 end;

  select min(role_name), count(*), sum(weight_percent)
    into role_title, indicator_count, total_weight
    from public.d4_kpi_catalog_rows
    where source_version = new.definition_version and role_order = new.role_order;
  if indicator_count = 0 or total_weight <> 100 or new.role_name is distinct from role_title
     or jsonb_array_length(new.lines) <> indicator_count then
    raise exception 'Jabatan KPI dan total bobot harus sesuai katalog %', new.definition_version;
  end if;

  for template in
    select indicator_order, weight_percent, d1_kpi_id from public.d4_kpi_catalog_rows
    where source_version = new.definition_version and role_order = new.role_order order by indicator_order
  loop
    line := new.lines -> (template.indicator_order - 1);
    if line->>'indicator_order' is distinct from template.indicator_order::text
       or coalesce(btrim(line->>'kpi_name'), '') = ''
       or line->>'weight_percent' is distinct from template.weight_percent::text then
      raise exception 'Indikator % harus sesuai katalog KPI %', template.indicator_order, new.definition_version;
    end if;
    if template.d1_kpi_id is not null then
      new.lines := jsonb_set(new.lines, array[(template.indicator_order - 1)::text, 'd1_kpi_id'], to_jsonb(template.d1_kpi_id));
    end if;
    if line->>'raw_score' is null or line->>'raw_score' = '' then
      all_scored := false;
    else
      raw_score := (line->>'raw_score')::integer;
      if raw_score < 1 or raw_score > max_score then
        raise exception 'Skor indikator % harus antara 1 dan %', template.indicator_order, max_score;
      end if;
      weighted_total := weighted_total + template.weight_percent * raw_score / 100.0;
    end if;
  end loop;

  if new.status = 'completed' and not all_scored then
    raise exception 'Seluruh indikator harus dinilai sebelum diselesaikan';
  end if;
  new.overall_score := case when all_scored then round(weighted_total, 2) else null end;
  return new;
end;
$$;

create or replace trigger d4_kpi_daily_entries_calculate before insert on public.d4_kpi_daily_entries
  for each row execute function public.d4_calculate_kpi_assessment();

create or replace trigger d4_kpi_daily_entries_version before insert on public.d4_kpi_daily_entries
  for each row execute function public.d4_check_kpi_version();

create or replace trigger d4_kpi_assessments_calculate before insert on public.d4_kpi_assessments
  for each row execute function public.d4_calculate_kpi_assessment();

create or replace trigger d4_kpi_assessments_version before insert on public.d4_kpi_assessments
  for each row execute function public.d4_check_kpi_version();

-- Legacy entries can contain several versions of a day. Keep them, serialize new saves per day.
create or replace function public.d4_check_daily_entry() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if new.entry_date > today_wib or new.entry_date < date_trunc('month', today_wib)::date
     or new.period <> to_char(new.entry_date, 'YYYY-MM') then
    raise exception 'Tanggal Daily KPI harus berada dalam bulan berjalan sampai hari ini.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('daily:' || new.employee_id || ':' || to_char(new.entry_date,'YYYYMMDD'), 0));
  if exists (select 1 from public.d4_kpi_daily_entries where employee_id = new.employee_id and entry_date = new.entry_date) then
    raise exception 'Daily KPI pada tanggal ini sudah diisi.' using errcode = '23505';
  end if;
  return new;
end $$;

create or replace trigger d4_daily_entry_guard before insert on public.d4_kpi_daily_entries
  for each row execute function public.d4_check_daily_entry();

create or replace function public.d4_period_is_open(p_period text, p_today date default (now() at time zone 'Asia/Jakarta')::date)
returns boolean
language sql
immutable
as $$
  select p_period >= '2026-09'
    and p_period <= to_char(p_today, 'YYYY-MM')
    and p_period >= to_char(date_trunc('month', p_today) - interval '1 month', 'YYYY-MM')
$$;
revoke all on function public.d4_period_is_open(text, date) from public;

-- TG_ARGV[0] = 'first_in_closed' lets a closed period take its first row per employee.
create or replace function public.d4_require_open_period()
returns trigger
language plpgsql
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_has_row boolean;
begin
  if new.period < '2026-09' or new.period > to_char(v_today, 'YYYY-MM') then
    raise exception 'Periode % belum dimulai atau sebelum September 2026.', new.period using errcode = 'P0001';
  end if;
  -- The lock also covers the revision count in the next trigger.
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || ':' || new.employee_id || ':' || new.period, 0));
  if not public.d4_period_is_open(new.period, v_today) then
    if coalesce(tg_argv[0], '') <> 'first_in_closed' then
      raise exception 'Periode % sudah ditutup. Evaluasi manual hanya bisa disimpan untuk bulan ini dan bulan lalu.', new.period
        using errcode = 'P0001';
    end if;
    execute format('select exists (select 1 from public.%I where employee_id = $1 and period = $2)', tg_table_name)
      into v_has_row using new.employee_id, new.period;
    if v_has_row then
      raise exception 'Periode % sudah ditutup dan pegawai ini sudah difinalisasi. Revisi hanya bisa disimpan untuk bulan ini dan bulan lalu.', new.period
        using errcode = 'P0001';
    end if;
  end if;
  new.evaluation_date := v_today;
  return new;
end;
$$;
revoke all on function public.d4_require_open_period() from public;

-- "open_period" sorts before "revision_limit", so a closed period is reported before the revision rule, as in the API.
create or replace trigger d4_kpi_assessments_open_period
  before insert on public.d4_kpi_assessments
  for each row execute function public.d4_require_open_period('first_in_closed');

create or replace trigger d4_performance_evaluations_open_period
  before insert on public.d4_performance_evaluations
  for each row execute function public.d4_require_open_period();

create or replace function public.d4_period_revision_limit()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_saved integer;
begin
  execute format('select count(*) from %I.%I where employee_id = $1 and period = $2', tg_table_schema, tg_table_name)
    into v_saved
    using new.employee_id, new.period;
  if v_saved >= 2 then
    raise exception 'Penilaian periode % sudah pernah direvisi; batasnya satu revisi per periode.', new.period using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace trigger d4_kpi_assessments_revision_limit
  before insert on public.d4_kpi_assessments
  for each row execute function public.d4_period_revision_limit();

create or replace trigger d4_performance_evaluations_revision_limit
  before insert on public.d4_performance_evaluations
  for each row execute function public.d4_period_revision_limit();

create or replace function public.d4_development_status_guard()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_previous varchar(16);
  v_since timestamptz;
  v_active integer;
  v_planned_only boolean;
  v_expected varchar(16);
begin
  select status into v_previous
    from public.d4_development_need_versions
   where development_need_id = new.development_need_id
   order by revision desc
   limit 1;

  if v_previous is null then
    if new.status <> 'Identified' then
      raise exception 'Development requirement baru selalu dimulai dengan status Identified.' using errcode = 'P0001';
    end if;
    return new;
  end if;

  if new.status = v_previous then
    return new;
  end if;

  if new.status = 'Completed' then
    if new.reassessment is distinct from 'Meets requirement' then
      raise exception 'Requirement hanya Completed lewat Meets requirement: training Passed atau gap terpenuhi (Close as Met).' using errcode = 'P0001';
    end if;
    return new;
  end if;

  if new.reassessment = 'Retraining' then
    return new;
  end if;

  select max(created_at) into v_since
    from public.d4_development_need_versions
   where development_need_id = new.development_need_id and reassessment = 'Retraining';

  with latest as (
    select distinct on (v.training_id) v.status, v.created_at
      from public.d4_training_versions v
      join public.d4_training_records t on t.id = v.training_id
     where t.development_need_id = new.development_need_id
     order by v.training_id, v.revision desc
  )
  select count(*), coalesce(bool_and(status = 'Planned'), false)
    into v_active, v_planned_only
    from latest
   where status <> 'Cancelled' and (v_since is null or created_at > v_since);

  v_expected := case when v_active = 0 then 'Identified' when v_planned_only then 'Planned' else 'In Progress' end;
  if new.status <> v_expected then
    raise exception 'Status requirement mengikuti Training Tracking: menurut training-nya statusnya %, bukan %.', v_expected, new.status using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace trigger d4_development_status_guard
  before insert on public.d4_development_need_versions
  for each row execute function public.d4_development_status_guard();

create or replace view public.d4_kpi_scores_for_d1 as
with daily as (
  select distinct on (d.employee_id, d.entry_date)
    'daily'::text as source, d.id, d.employee_id, d.period, d.entry_date, d.overall_score, d.lines, d.definition_version,
    null::text as note, d.created_at
  from public.d4_kpi_daily_entries d
  order by d.employee_id, d.entry_date, d.created_at desc
),
review as (
  select distinct on (a.employee_id, a.period)
    'period'::text as source, a.id, a.employee_id, a.period, null::date as entry_date, a.overall_score, a.lines,
    a.definition_version, a.general_notes as note, a.created_at
  from public.d4_kpi_assessments a
  where a.status = 'completed'
  order by a.employee_id, a.period, a.created_at desc
),
records as (select * from daily union all select * from review)
-- id and created_at carry d1_kpi_scores' names so D1 can read this view in place of its table; id is stable per KPI line.
select md5(r.id::text || ':' || kpi.id::text)::uuid as id, r.source, b.employee_id as employee_ref, b.full_name as employee_name, b.employment_status,
  kpi.position_id, kpi.id as kpi_id, (line->>'raw_score')::integer as score,
  to_date(r.period || '-01', 'YYYY-MM-DD') as period, r.entry_date, r.overall_score,
  case when r.overall_score > 85 then 'High' when r.overall_score >= 80 then 'Average' else 'Under' end as status,
  r.note, r.created_at, r.id as d4_record_id
from records r
join public.b2_register b on b.id = r.employee_id
cross join lateral jsonb_array_elements(r.lines) line
cross join lateral (
  select k.id, k.position_id from public.d1_kpi_definitions k
  where k.id::text = line->>'d1_kpi_id'
  union all
  select k.id, k.position_id
  from public.d3_d1_position_mappings m
  join public.d1_kpi_definitions k on k.position_id = m.d1_position_id and k.is_active and k.deleted_at is null
  where line->>'d1_kpi_id' is null and m.position_id = b.position_id and m.is_active
    and lower(btrim(k.kpi_name)) = lower(btrim(line->>'kpi_name'))
  limit 1
) kpi
where r.definition_version not in ('V3.1', 'V5.1')
  and line->>'raw_score' ~ '^[0-9]+$'
  and (current_setting('request.jwt.claim.role', true) = 'service_role' or exists (
    select 1 from public.b2_register viewer
    left join public.d3_positions p on p.id = viewer.position_id
    where viewer.auth_user_id = nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      and coalesce(viewer.is_active, true) and viewer.full_name is not null
      and viewer.registration_status in ('APPROVED','PROVISIONED')
      and (viewer.id = r.employee_id or p.code like 'DIR-%' or p.code like '%-MGR'
        or p.code like 'HCC-%' or p.code in ('POS-HR','DEMO-D3-HR'))
  ));

-- Match the unfiltered People Dashboard (needsTraining, periodData and tileMembers).
-- Only the latest training revision counts. A cancelled activity no longer covers its requirement.
-- Pick the latest completed scorecard before checking weights, even when a more recent draft exists.
create or replace view public.d4_mid_hrms_summary as
with employees as (
  select r.id
  from public.b2_register r
  where coalesce(r.is_active, true) and r.full_name is not null
    and r.auth_user_id is not null
),
periods as (
  select period from public.d4_kpi_assessments
  union select period from public.d4_performance_evaluations
  union select period from public.d4_kpi_daily_entries
),
latest_needs as (
  select distinct on (v.development_need_id) v.development_need_id, n.employee_id, v.status
  from public.d4_development_need_versions v
  join public.d4_development_needs n on n.id = v.development_need_id
  order by v.development_need_id, v.revision desc
),
latest_trainings as (
  select distinct on (v.training_id) t.development_need_id, t.employee_id, v.status
  from public.d4_training_versions v
  join public.d4_training_records t on t.id = v.training_id
  order by v.training_id, v.revision desc
),
scorecards as (
  select distinct on (a.employee_id, a.period) a.employee_id, a.period, a.overall_score, a.definition_version, a.lines
  from public.d4_kpi_assessments a
  join employees e on e.id = a.employee_id
  where a.status = 'completed'
  order by a.employee_id, a.period, a.created_at desc, a.id
),
reviewed as (
  select s.period, s.overall_score,
    s.definition_version not in ('V3.1', 'V5.1') as scale_100
  from scorecards s
  where (select sum((line->>'weight_percent')::numeric) from jsonb_array_elements(s.lines) line) = 100
)
select
  p.period,
  (select count(*) from employees) as total_employees,
  (select count(distinct n.employee_id) from latest_needs n join employees e on e.id = n.employee_id
    where n.status <> 'Completed'
      and not exists (
        select 1 from latest_trainings t
        where t.development_need_id = n.development_need_id and t.employee_id = n.employee_id
          and t.status <> 'Cancelled'
      )) as need_training,
  (select count(distinct t.employee_id) from latest_trainings t join employees e on e.id = t.employee_id
    where t.status = 'In Progress') as training_in_progress,
  (select count(*) from reviewed r where r.period = p.period) as performance_review_complete,
  (select count(*) from reviewed r where r.period = p.period and r.scale_100 and r.overall_score < 80) as under_performance,
  (select count(*) from reviewed r where r.period = p.period and r.scale_100 and r.overall_score between 80 and 85) as average_performance,
  (select count(*) from reviewed r where r.period = p.period and r.scale_100 and r.overall_score > 85) as high_performance
from periods p;

revoke all on public.d4_mid_hrms_summary, public.d4_kpi_scores_for_d1 from public;
commit;
