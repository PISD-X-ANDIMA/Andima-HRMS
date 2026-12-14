-- Minimal B2 and D1 contracts for the disposable migration test. Never run on the shared database.
do $$ begin
  if current_database() <> 'd4_migration_test' or current_user <> 'd4_local_test' then
    raise exception 'The D4 fixtures require the temporary test cluster.';
  end if;
end $$;

create table public.b2_register (
  id uuid primary key default gen_random_uuid(), auth_user_id uuid unique default gen_random_uuid(),
  employee_id varchar, full_name varchar, position_id uuid, departement_id uuid, email varchar, phone varchar, created_at timestamptz default now(),
  app_role d3_app_role, employment_status varchar, registration_status varchar default 'APPROVED',
  is_active boolean default true
);
create table public.d1_job_positions (
  id uuid primary key default gen_random_uuid(), job_code varchar, nama_posisi varchar, status_posisi varchar
);
create table public.d1_kpi_definitions (
  id uuid primary key default gen_random_uuid(), position_id uuid, kpi_name varchar, kpi_target varchar,
  kpi_weight integer, is_active boolean default true, metadata jsonb, created_at timestamp default now(), deleted_at timestamptz
);

insert into public.d3_departments (code,name) values ('TEST','Test');
insert into public.d3_d1_department_mappings (source_department_key,source_department_name,department_id)
select 'test',name,id from public.d3_departments;
insert into public.d3_positions (code, title) values
  ('HCC-HR-MGR', 'Mercury'), ('POS-LOG', 'Alfa'), ('FAT-TAX-MGR', 'Bravo'), ('DIR-GEN', 'Charlie');
insert into public.b2_register (employee_id, full_name, position_id, app_role, email)
select code, title, id, (case title when 'Mercury' then 'HR' when 'Bravo' then 'MANAGER'
  when 'Charlie' then 'MANAGEMENT' else 'EMPLOYEE' end)::d3_app_role, title || '@example.invalid'
from public.d3_positions;
insert into public.d3_employee (employee_id,full_name,email,join_date,position_id,department_id)
select r.employee_id, r.full_name, r.email, current_date, r.position_id, d.id
from public.b2_register r cross join public.d3_departments d where r.full_name = 'Alfa';
insert into public.d1_job_positions (job_code, nama_posisi, status_posisi) values ('JP011','Alfa','Active');
insert into public.d1_kpi_definitions (position_id, kpi_name, kpi_target, kpi_weight, metadata)
select id, 'Test ' || n, '85', weight, jsonb_build_object('indicator_order', n)
from public.d1_job_positions cross join (values (1,60),(2,40)) indicators(n,weight);
insert into public.d3_d1_position_mappings (d1_position_id,position_id,source_position_name,source_department_key)
select j.id, p.id, j.nama_posisi, 'test' from public.d1_job_positions j join public.d3_positions p on p.title = j.nama_posisi;
