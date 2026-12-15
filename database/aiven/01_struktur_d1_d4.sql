-- 01 - Struktur D1-D4 yang belum ada di Aiven
-- Dibuat dari database lokal (sumber) untuk melengkapi Aiven. Jalankan sesuai urutan nomor file.
-- Isi: ekstensi pgcrypto & uuid-ossp (schema extensions) + pembungkus crypt/gen_salt/uuid_generate_v4 di public (dipakai login),
--      schema private, schema auth berisi fungsi uid/role/jwt/email (membaca klaim login; TANPA tabel auth.users),
--      81 fungsi D1-D4, tabel private.d3_idle_* / d3_work_location_timezones, tabel public.d2_job_openings,
--      10 view D2-D4, dan 3 kolom yang kurang (d3_employee.contact_email, d1_report_settings.report_types/export_formats).
-- Perubahan dari versi lokal: view d4_employee memakai r.auth_user_id IS NOT NULL (sama dengan aplikasi), bukan auth.users.
-- Satu transaksi: kalau ada yang gagal, semuanya dibatalkan.

BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
--
--



SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: auth; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS auth;


--
-- Name: private; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS private;


--
-- Name: email(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.email() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.email', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email')
  )::text
$$;


--
-- Name: jwt(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.jwt() RETURNS jsonb
    LANGUAGE sql STABLE
    AS $$
  select 
    coalesce(
        nullif(current_setting('request.jwt.claim', true), ''),
        nullif(current_setting('request.jwt.claims', true), '')
    )::jsonb
$$;


--
-- Name: role(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.role() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$$;


--
-- Name: uid(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.uid() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;


--
-- Name: d3_audit_directory_visibility(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_audit_directory_visibility() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_target uuid; v_actor uuid;
begin
  v_target := coalesce(new.employee_id, old.employee_id);
  v_actor := coalesce(new.hidden_by, old.hidden_by);
  insert into public.d3_employee_audit_log (employee_record_id, action, actor_auth_user_id, actor_employee_id, changed_fields)
  values (
    v_target,
    case when tg_op = 'INSERT' then 'UPDATE' else 'UPDATE' end,
    v_actor,
    (select access.employee_id from public.d3_user_access access where access.auth_user_id = v_actor limit 1),
    array[case when tg_op = 'INSERT' then 'directory_hidden' else 'directory_restored' end]
  );
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;


--
-- Name: d3_can_manage_b2_attendance(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_can_manage_b2_attendance(p_b2_register_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select private.d3_is_current_b2_employee(p_b2_register_id) or coalesce((select private.d3_current_access_role()), 'EMPLOYEE'::public.d3_app_role) = 'HR'::public.d3_app_role or exists (select 1 from public.d3_b2_employee_sources source where source.b2_register_id = p_b2_register_id and private.d3_is_direct_manager_of(source.employee_id))
$$;


--
-- Name: d3_can_manage_employee_profile(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_can_manage_employee_profile(p_employee_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select coalesce((select private.d3_current_access_role()), 'EMPLOYEE'::public.d3_app_role) = 'HR'::public.d3_app_role
      or private.d3_is_direct_manager_of(p_employee_id)
$$;


--
-- Name: d3_can_manage_sensitive_employee(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_can_manage_sensitive_employee(p_employee_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select coalesce((select private.d3_current_access_role()), 'EMPLOYEE'::public.d3_app_role) = 'HR'::public.d3_app_role or private.d3_is_direct_manager_of(p_employee_id)
$$;


--
-- Name: d3_can_view_b2_attendance(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_can_view_b2_attendance(p_b2_register_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select coalesce((select private.d3_current_access_role()), 'EMPLOYEE'::public.d3_app_role) = 'HR'::public.d3_app_role or private.d3_is_current_b2_employee(p_b2_register_id) or exists (select 1 from public.d3_b2_employee_sources source where source.b2_register_id = p_b2_register_id and private.d3_is_direct_manager_of(source.employee_id))
$$;


--
-- Name: d3_can_view_employee(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_can_view_employee(p_employee_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select coalesce((select private.d3_current_access_role()), 'EMPLOYEE'::public.d3_app_role) in ('HR'::public.d3_app_role, 'MANAGEMENT'::public.d3_app_role)
      or private.d3_current_access_employee_id() = p_employee_id
      or private.d3_is_direct_manager_of(p_employee_id)
$$;


--
-- Name: d3_can_view_employee_profile(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_can_view_employee_profile(p_employee_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select
    (select auth.uid()) is not null
    and (
      (select public.d3_current_role()) = 'HR'::public.d3_app_role
      or p_employee_id = (select public.d3_current_legacy_employee_uuid())
      or (
        (select public.d3_current_role()) = 'MANAGER'::public.d3_app_role
        and exists (
          select 1
          from public.d3_user_access as access
          join public.d3_employee_reporting as reporting
            on reporting.manager_employee_id = access.employee_id
          where access.auth_user_id = (select auth.uid())
            and reporting.subordinate_employee_id = p_employee_id
            and reporting.is_active is true
            and reporting.effective_from <= current_date
            and (reporting.effective_to is null or reporting.effective_to >= current_date)
        )
      )
    )
$$;


--
-- Name: d3_can_view_sensitive_employee(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_can_view_sensitive_employee(p_employee_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select coalesce((select private.d3_current_access_role()), 'EMPLOYEE'::public.d3_app_role) = 'HR'::public.d3_app_role or private.d3_current_access_employee_id() = p_employee_id or private.d3_is_direct_manager_of(p_employee_id)
$$;


--
-- Name: d3_current_access_employee_id(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_current_access_employee_id() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select access.employee_id
  from public.d3_user_access access
  where access.auth_user_id = auth.uid()
  limit 1
$$;


--
-- Name: d3_current_idle_logout_profile(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_current_idle_logout_profile() RETURNS TABLE(b2_register_id uuid, employee_id uuid, work_location text, time_zone text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select
    registration.id,
    source.employee_id,
    pg_catalog.upper(pg_catalog.btrim(employee.work_location)),
    timezone.time_zone
  from public.b2_register as registration
  join public.d3_b2_employee_sources as source
    on source.b2_register_id = registration.id
  join public.d3_employee as employee
    on employee.id = source.employee_id
  left join private.d3_work_location_timezones as timezone
    on timezone.work_location = pg_catalog.upper(pg_catalog.btrim(employee.work_location))
    and timezone.is_active is true
  where registration.auth_user_id = auth.uid()
    and registration.is_active is true
  limit 1;
$$;


--
-- Name: d3_feedback_audit_and_notify(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_feedback_audit_and_notify() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare actor uuid := private.d3_feedback_employee_uuid(); action_name text := 'CREATE'; message_text text; event_name text;
begin
  if tg_table_name = 'd3_employee_feedback' then
    if tg_op = 'UPDATE' then
      action_name := case when old.follow_up_status is distinct from new.follow_up_status then 'STATUS_CHANGE' else 'UPDATE' end;
      event_name := case when old.follow_up_status is distinct from new.follow_up_status then 'FEEDBACK_STATUS_CHANGED' else 'FEEDBACK_UPDATED' end;
      message_text := 'Feedback Anda telah diperbarui.';
    else
      event_name := 'FEEDBACK_CREATED'; message_text := 'Feedback baru tersedia untuk Anda.';
    end if;
    insert into public.d3_feedback_reward_audit_log(entity_type, entity_id, target_employee_id, action, actor_auth_user_id, actor_employee_id, before_data, after_data)
    values ('FEEDBACK', new.id, new.employee_id, action_name, auth.uid(), actor, case when tg_op = 'UPDATE' then to_jsonb(old) else null end, to_jsonb(new));
    insert into public.d3_feedback_reward_notifications(recipient_employee_id, entity_type, entity_id, event_type, message)
    select distinct recipient_id, 'FEEDBACK', new.id, event_name, message_text
    from (select new.employee_id recipient_id union all select actor union all select employee_id from public.d3_user_access where app_role = 'HR' and employee_id is not null) recipients
    where recipient_id is not null;
  else
    if tg_op = 'UPDATE' then
      action_name := case when old.status is distinct from new.status then case new.status when 'APPROVED' then 'APPROVE' when 'REJECTED' then 'REJECT' when 'PUBLISHED' then 'PUBLISH' else 'UPDATE' end else 'UPDATE' end;
      event_name := 'REWARD_STATUS_CHANGED'; message_text := 'Status reward Anda telah diperbarui.';
    else
      action_name := 'SUBMIT'; event_name := 'REWARD_SUBMITTED'; message_text := 'Reward baru telah diajukan untuk Anda.';
    end if;
    insert into public.d3_feedback_reward_audit_log(entity_type, entity_id, target_employee_id, action, actor_auth_user_id, actor_employee_id, before_data, after_data, reason)
    values ('REWARD', new.id, new.employee_id, action_name, auth.uid(), actor, case when tg_op = 'UPDATE' then to_jsonb(old) else null end, to_jsonb(new), new.approval_reason);
    insert into public.d3_feedback_reward_notifications(recipient_employee_id, entity_type, entity_id, event_type, message)
    select distinct recipient_id, 'REWARD', new.id, event_name, message_text
    from (select new.employee_id recipient_id union all select actor union all select employee_id from public.d3_user_access where app_role = 'HR' and employee_id is not null) recipients
    where recipient_id is not null;
  end if;
  return new;
end $$;


--
-- Name: d3_feedback_employee_uuid(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_feedback_employee_uuid() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$ select dua.employee_id from public.d3_user_access dua where dua.auth_user_id = auth.uid() limit 1 $$;


--
-- Name: d3_feedback_guard_employee_update(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_feedback_guard_employee_update() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare role_name text := private.d3_feedback_role();
begin
  if role_name in ('EMPLOYEE', 'STAFF') then
    if old.employee_id is distinct from new.employee_id or old.given_by is distinct from new.given_by or old.date is distinct from new.date or old.title is distinct from new.title or old.feedback_type is distinct from new.feedback_type or old.category is distinct from new.category or old.feedback_text is distinct from new.feedback_text or old.follow_up_text is distinct from new.follow_up_text or old.target_date is distinct from new.target_date then raise exception 'Employee or Staff may only update feedback progress'; end if;
    if old.follow_up_status = 'NEW' and new.follow_up_status not in ('NEW', 'READ') then raise exception 'Invalid employee feedback status transition'; end if;
    if old.follow_up_status = 'READ' and new.follow_up_status not in ('READ', 'IN_PROGRESS') then raise exception 'Invalid employee feedback status transition'; end if;
    if old.follow_up_status in ('IN_PROGRESS', 'COMPLETED') and new.follow_up_status is distinct from old.follow_up_status then raise exception 'Employee or Staff cannot complete or reopen feedback'; end if;
  end if;
  return new;
end;
$$;


--
-- Name: d3_feedback_is_subordinate(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_feedback_is_subordinate(target_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$ select exists (select 1 from public.d3_employee_reporting r where r.manager_employee_id = private.d3_feedback_employee_uuid() and r.subordinate_employee_id = target_id and r.is_active = true and r.effective_from <= current_date and (r.effective_to is null or r.effective_to >= current_date)) $$;


--
-- Name: d3_feedback_role(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_feedback_role() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$ select dua.app_role::text from public.d3_user_access dua where dua.auth_user_id = auth.uid() limit 1 $$;


--
-- Name: d3_is_current_b2_employee(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_is_current_b2_employee(p_b2_register_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select exists (select 1 from public.d3_b2_employee_sources source where source.b2_register_id = p_b2_register_id and source.employee_id = private.d3_current_access_employee_id())
$$;


--
-- Name: d3_is_direct_manager_of(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_is_direct_manager_of(p_employee_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select coalesce((select private.d3_current_access_role()), 'EMPLOYEE'::public.d3_app_role) = 'MANAGER'::public.d3_app_role
    and exists (
      select 1
      from public.d3_employee_reporting reporting
      where reporting.manager_employee_id = private.d3_current_access_employee_id()
        and reporting.subordinate_employee_id = p_employee_id
        and reporting.is_active is true
        and reporting.effective_from <= current_date
        and (reporting.effective_to is null or reporting.effective_to >= current_date)
    )
$$;


--
-- Name: d3_notify_attendance_correction(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_notify_attendance_correction() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_recipient uuid;
begin
  if tg_op = 'INSERT' then
    insert into public.d3_in_app_notifications (recipient_auth_user_id, kind, title, body, href, entity_type, entity_id)
    select access.auth_user_id, 'ATTENDANCE_CORRECTION', 'Koreksi presensi baru', 'Ada pengajuan koreksi presensi yang perlu ditinjau.', '/attendance', 'attendance_correction', new.id::text from public.d3_user_access access where access.app_role = 'HR'::public.d3_app_role;
  elsif new.status is distinct from old.status then
    select access.auth_user_id into v_recipient from public.d3_b2_employee_sources source join public.d3_user_access access on access.employee_id = source.employee_id join public.d3_attendances attendance on attendance.b2_register_id = source.b2_register_id where attendance.id = new.attendance_id limit 1;
    if v_recipient is not null then insert into public.d3_in_app_notifications (recipient_auth_user_id, kind, title, body, href, entity_type, entity_id) values (v_recipient, 'ATTENDANCE_CORRECTION', 'Status koreksi presensi', 'Status pengajuan koreksi presensi Anda telah diperbarui.', '/attendance', 'attendance_correction', new.id::text); end if;
  end if;
  return new;
end;
$$;


--
-- Name: d3_notify_employee_audit(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_notify_employee_audit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_recipient uuid;
begin
  select access.auth_user_id into v_recipient
  from public.d3_user_access access where access.employee_id = new.employee_record_id limit 1;
  if v_recipient is not null and v_recipient is distinct from new.actor_auth_user_id then
    insert into public.d3_in_app_notifications (recipient_auth_user_id, kind, title, body, href, entity_type, entity_id)
    values (v_recipient, 'EMPLOYEE_ACTIVITY', 'Profil pegawai diperbarui', 'Ada pembaruan pada data atau status kepegawaian Anda.', '/employees', 'employee', new.employee_record_id::text);
  end if;
  return new;
end;
$$;


--
-- Name: d3_notify_feedback_reward_audit(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_notify_feedback_reward_audit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_recipient uuid;
begin
  select access.auth_user_id into v_recipient
  from public.d3_user_access access where access.employee_id = new.target_employee_id limit 1;
  if v_recipient is not null and v_recipient is distinct from (select access.auth_user_id from public.d3_user_access access where access.employee_id = new.actor_employee_id limit 1) then
    insert into public.d3_in_app_notifications (recipient_auth_user_id, kind, title, body, href, entity_type, entity_id)
    values (v_recipient, 'FEEDBACK_REWARD', 'Feedback & Reward diperbarui', 'Ada pembaruan Feedback & Reward untuk Anda.', '/feedback-reward', new.entity_type, new.entity_id::text);
  end if;
  return new;
end;
$$;


--
-- Name: d3_notify_sync_event(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_notify_sync_event() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
begin
  insert into public.d3_in_app_notifications (recipient_auth_user_id, kind, title, body, href, entity_type, entity_id)
  select access.auth_user_id, 'EMPLOYEE_SYNC', 'Sinkronisasi pegawai B2', new.message, '/employees', 'employee', new.employee_id::text
  from public.d3_user_access access
  where access.app_role = 'HR'::public.d3_app_role;
  return new;
end;
$$;


--
-- Name: d3_notify_ticket_history(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_notify_ticket_history() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_ticket_employee_id uuid; v_recipient uuid;
begin
  select employee_id into v_ticket_employee_id from public.d3_tickets where id = new.ticket_id;
  if new.event_type = 'CREATED' then
    insert into public.d3_in_app_notifications (recipient_auth_user_id, kind, title, body, href, entity_type, entity_id)
    select access.auth_user_id, 'TICKET', 'Ticket baru', 'Ada ticket baru yang memerlukan perhatian.', '/employee-report-ticket', 'ticket', new.ticket_id::text from public.d3_user_access access where access.app_role = 'HR'::public.d3_app_role;
  else
    select auth_user_id into v_recipient from public.d3_user_access where employee_id = v_ticket_employee_id limit 1;
    if v_recipient is not null then insert into public.d3_in_app_notifications (recipient_auth_user_id, kind, title, body, href, entity_type, entity_id) values (v_recipient, 'TICKET', 'Pembaruan ticket', 'Ada pembaruan pada ticket Anda.', '/employee-report-ticket', 'ticket', new.ticket_id::text); end if;
  end if;
  return new;
end;
$$;


--
-- Name: d3_populate_ticket_reporter_snapshot(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_populate_ticket_reporter_snapshot() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  select employee.full_name, employee.employee_id, coalesce(department.name, '-')
    into new.reporter_name, new.reporter_employee_code, new.reporter_department
  from public.d3_user_access access
  join public.d3_employee employee on employee.id = access.employee_id
  left join public.d3_departments department on department.id = employee.department_id
  where access.auth_user_id = (select auth.uid())
    and access.employee_id = new.employee_id;

  if new.reporter_name is null then
    raise exception 'Authenticated employee mapping is required to create a D3 ticket';
  end if;

  return new;
end;
$$;


--
-- Name: d3_protect_ticket_update(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_protect_ticket_update() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if new.ticket_code is distinct from old.ticket_code
     or new.employee_id is distinct from old.employee_id
     or new.title is distinct from old.title
     or new.category is distinct from old.category
     or new.description is distinct from old.description
     or new.occurred_at is distinct from old.occurred_at
     or new.created_at is distinct from old.created_at then
    raise exception 'Only ticket workflow fields may be updated after creation';
  end if;

  if new.status is not distinct from old.status
     and new.priority is not distinct from old.priority
     and new.due_at is not distinct from old.due_at then
    raise exception 'At least one ticket workflow field must change when updating a ticket';
  end if;

  new.updated_at := now();
  return new;
end;
$$;


--
-- Name: d3_reconcile_b2_employee_sources(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_reconcile_b2_employee_sources() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_b2_register_id uuid;
begin
  for v_b2_register_id in
    select register.id
    from public.b2_register register
    where register.is_active is true
      and nullif(btrim(register.employee_id), '') is not null
      and nullif(btrim(register.full_name), '') is not null
      and nullif(btrim(register.email), '') is not null
      and register.position_id is not null
      and register.departement_id is not null
      and register.created_at is not null
      and not exists (select 1 from public.d3_b2_employee_sources source where source.b2_register_id = register.id)
  loop
    perform private.d3_sync_employee_from_b2(v_b2_register_id);
  end loop;
end;
$$;


--
-- Name: d3_reconcile_b2_employee_sources_trigger(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_reconcile_b2_employee_sources_trigger() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
begin
  perform private.d3_reconcile_b2_employee_sources();
  return null;
end;
$$;


--
-- Name: d3_reject_b2_employee_id_change(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_reject_b2_employee_id_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  -- Jika employee_id tidak berubah, biarkan
  IF NEW.employee_id IS NOT DISTINCT FROM OLD.employee_id THEN
    RETURN NEW;
  END IF;

  -- Izinkan employee_id berubah jika position_id juga berubah
  IF NEW.position_id IS DISTINCT FROM OLD.position_id THEN
    RETURN NEW;
  END IF;

  -- Selain itu (ubah employee_id manual tanpa ganti posisi), tetap tolak
  RAISE EXCEPTION 'Employee ID is immutable after registration' USING ERRCODE = '22023';
END;
$$;


--
-- Name: d3_reject_premature_attendance_closing(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_reject_premature_attendance_closing() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if new.status = 'CLOSED'
     and new.period_end >= (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Attendance period can only be closed up to yesterday'
      using errcode = '22023';
  end if;
  return new;
end;
$$;


--
-- Name: d3_sync_access_from_b2(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_sync_access_from_b2(p_b2_register_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_auth_user_id uuid; v_employee_id uuid; v_role public.d3_app_role;
begin
  select register.auth_user_id, source.employee_id, register.app_role
  into v_auth_user_id, v_employee_id, v_role
  from public.b2_register register
  join public.d3_b2_employee_sources source on source.b2_register_id = register.id
  where register.id = p_b2_register_id and register.is_active is true;
  if found and v_auth_user_id is not null then
    insert into public.d3_user_access (auth_user_id, employee_id, app_role)
    values (v_auth_user_id, v_employee_id, v_role)
    on conflict (auth_user_id) do update
      set employee_id = excluded.employee_id, app_role = excluded.app_role, updated_at = now();
  end if;
end;
$$;


--
-- Name: d3_sync_access_from_source_trigger(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_sync_access_from_source_trigger() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
begin
  perform private.d3_sync_access_from_b2(new.b2_register_id);
  return new;
end;
$$;


--
-- Name: d3_sync_d1_master_data(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_sync_d1_master_data() RETURNS TABLE(departments_created integer, positions_created integer, positions_updated integer, positions_deactivated integer)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$select 0,0,0,0$$;


--
-- Name: d3_sync_employee_from_b2(uuid); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_sync_employee_from_b2(p_b2_register_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_b2_id uuid; v_employee_code text; v_full_name text; v_email text; v_phone text; v_position_id uuid; v_department_id uuid; v_employment_status text; v_created_at timestamptz; v_is_active boolean; v_employee_id uuid; v_candidate_count integer; v_link_kind text; v_status text;
begin
  select register.id, register.employee_id, register.full_name, register.email, register.phone, register.position_id, register.departement_id, register.employment_status, register.created_at, register.is_active into v_b2_id, v_employee_code, v_full_name, v_email, v_phone, v_position_id, v_department_id, v_employment_status, v_created_at, v_is_active from public.b2_register register where register.id = p_b2_register_id;
  if not found or v_is_active is not true or exists (select 1 from public.d3_b2_employee_sources source where source.b2_register_id = v_b2_id) then return; end if;
  if nullif(btrim(v_employee_code), '') is null or nullif(btrim(v_full_name), '') is null or nullif(btrim(v_email), '') is null or v_position_id is null or v_department_id is null or v_created_at is null then
    insert into public.d3_employee_sync_events (b2_register_id,event_kind,message) values (v_b2_id,'WAITING_MASTER','Registrasi B2 aktif belum memiliki data employee yang lengkap.') on conflict (b2_register_id,event_kind) do update set message=excluded.message; return;
  end if;
  if not exists (select 1 from public.d3_departments department where department.id=v_department_id) or not exists (select 1 from public.d3_positions position where position.id=v_position_id and position.department_id=v_department_id) then
    insert into public.d3_employee_sync_events (b2_register_id,event_kind,message) values (v_b2_id,'WAITING_MASTER','Menunggu mapping Department dan Position D3 yang valid.') on conflict (b2_register_id,event_kind) do update set message=excluded.message; return;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('d3:b2:employee:' || lower(btrim(v_employee_code))));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('d3:b2:email:' || lower(btrim(v_email))));
  select count(*) into v_candidate_count from public.d3_employee employee where lower(btrim(employee.employee_id))=lower(btrim(v_employee_code)) or lower(btrim(employee.email))=lower(btrim(v_email));
  if v_candidate_count>1 then insert into public.d3_employee_sync_events (b2_register_id,event_kind,message) values (v_b2_id,'AMBIGUOUS_IDENTIFIER','Employee ID atau email B2 cocok dengan lebih dari satu employee D3.') on conflict (b2_register_id,event_kind) do update set message=excluded.message; return; end if;
  if v_candidate_count=1 then
    select employee.id into v_employee_id from public.d3_employee employee where lower(btrim(employee.employee_id))=lower(btrim(v_employee_code)) or lower(btrim(employee.email))=lower(btrim(v_email)) limit 1;
    if exists (select 1 from public.d3_b2_employee_sources source where source.employee_id=v_employee_id) then
      update public.d3_employee_sync_events set event_kind='AMBIGUOUS_IDENTIFIER',employee_id=v_employee_id,message='Employee D3 yang cocok sudah terhubung ke registrasi B2 lain; tidak dibuat duplikasi.' where b2_register_id=v_b2_id and event_kind='MATCHED';
      insert into public.d3_employee_sync_events (b2_register_id,employee_id,event_kind,message) values (v_b2_id,v_employee_id,'AMBIGUOUS_IDENTIFIER','Employee D3 yang cocok sudah terhubung ke registrasi B2 lain; tidak dibuat duplikasi.') on conflict (b2_register_id,event_kind) do update set employee_id=excluded.employee_id,message=excluded.message; return;
    end if;
    v_link_kind:='MATCHED';
  else
    v_status:=upper(btrim(coalesce(v_employment_status,''))); if v_status not in ('PERMANENT','CONTRACT','PROBATION','INTERN','RESIGNED','TERMINATED') then v_status:='PROBATION'; end if;
    insert into public.d3_employee (employee_id,full_name,email,phone,position_id,department_id,employment_status,join_date,work_location) values (btrim(v_employee_code),btrim(v_full_name),lower(btrim(v_email)),nullif(btrim(v_phone),''),v_position_id,v_department_id,v_status,v_created_at::date,'HQ') returning id into v_employee_id;
    v_link_kind:='CREATED';
  end if;
  insert into public.d3_b2_employee_sources (b2_register_id,employee_id,link_kind) values (v_b2_id,v_employee_id,v_link_kind);
  insert into public.d3_employee_sync_events (b2_register_id,employee_id,event_kind,message) values (v_b2_id,v_employee_id,v_link_kind,case when v_link_kind='CREATED' then 'Employee baru dibuat otomatis dari registrasi B2 aktif.' else 'Employee D3 yang sudah ada berhasil dikaitkan ke registrasi B2 aktif.' end) on conflict (b2_register_id,event_kind) do update set employee_id=excluded.employee_id,message=excluded.message;
exception when unique_violation then
  insert into public.d3_employee_sync_events (b2_register_id,event_kind,message) values (v_b2_id,'AMBIGUOUS_IDENTIFIER','Identitas B2 tidak dapat dikaitkan secara aman ke employee D3.') on conflict (b2_register_id,event_kind) do update set message=excluded.message;
when others then
  insert into public.d3_employee_sync_events (b2_register_id,event_kind,message) values (v_b2_id,'SYNC_ERROR','Sinkronisasi employee B2 gagal diproses dengan aman.') on conflict (b2_register_id,event_kind) do update set message=excluded.message;
end;
$$;


--
-- Name: d3_sync_employee_from_b2_trigger(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_sync_employee_from_b2_trigger() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
begin
  begin
    perform private.d3_sync_employee_from_b2(new.id);
  exception when others then
    insert into public.d3_employee_sync_events (b2_register_id, event_kind, message)
    values (new.id, 'SYNC_ERROR', 'Sinkronisasi B2 gagal: ' || sqlerrm)
    on conflict (b2_register_id, event_kind) do nothing;
    raise warning 'D3 B2 employee sync skipped registration %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;


--
-- Name: d3_update_b2_employee_profile_unlocked(uuid, text, text, text, uuid, uuid, text); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_update_b2_employee_profile_unlocked(p_b2_register_id uuid, p_full_name text, p_email text, p_phone text, p_position_id uuid, p_department_id uuid, p_work_location text) RETURNS TABLE(employee_id text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_employee_id text; v_d3_employee_id uuid; v_d3_email text;
begin
  select b2.employee_id, source.employee_id into v_employee_id, v_d3_employee_id
  from public.b2_register b2
  join public.d3_b2_employee_sources source on source.b2_register_id = b2.id
  where b2.id = p_b2_register_id and b2.is_active is true
  for update;
  if not found then raise exception 'B2 employee was not found' using errcode = 'P0002'; end if;
  if auth.uid() is null or not private.d3_can_manage_employee_profile(v_d3_employee_id) then
    raise exception 'Only HR or the direct manager may update this employee profile' using errcode = '42501';
  end if;
  if nullif(btrim(coalesce(p_full_name, '')), '') is null
     or nullif(btrim(coalesce(p_email, '')), '') is null
     or p_position_id is null or p_department_id is null
     or nullif(btrim(coalesce(p_work_location, '')), '') is null then
    raise exception 'Employee profile fields are incomplete' using errcode = '22023';
  end if;
  if not exists (select 1 from public.d3_positions where id = p_position_id and department_id = p_department_id) then
    raise exception 'Position does not belong to department' using errcode = '22023';
  end if;
  update public.b2_register
  set full_name = btrim(p_full_name), email = lower(btrim(p_email)),
      phone = nullif(btrim(coalesce(p_phone, '')), ''), position_id = p_position_id,
      departement_id = p_department_id
  where id = p_b2_register_id;
  select employee.email into v_d3_email from public.d3_employee employee where employee.id = v_d3_employee_id;
  if exists (select 1 from public.d3_employee employee where lower(employee.email) = lower(btrim(p_email)) and employee.id <> v_d3_employee_id) then
    v_d3_email := null;
  else
    v_d3_email := lower(btrim(p_email));
  end if;
  update public.d3_employee
  set full_name = btrim(p_full_name), email = coalesce(v_d3_email, email),
      phone = nullif(btrim(coalesce(p_phone, '')), ''), position_id = p_position_id,
      department_id = p_department_id, work_location = btrim(p_work_location)
  where id = v_d3_employee_id;
  insert into public.d3_employee_audit_log (employee_record_id, action, actor_auth_user_id, actor_employee_id, changed_fields)
  values (v_d3_employee_id, 'UPDATE', auth.uid(), private.d3_current_access_employee_id(), array['profile']);
  return query select v_employee_id;
end;
$$;


--
-- Name: d3_write_ticket_history(); Type: FUNCTION; Schema: private; Owner: -
--

CREATE FUNCTION private.d3_write_ticket_history() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  current_actor uuid;
begin
  if tg_table_name = 'd3_tickets' and tg_op = 'INSERT' then
    insert into public.d3_ticket_history (
      ticket_id, actor_employee_id, event_type, to_status
    ) values (
      new.id, new.employee_id, 'CREATED', new.status
    );
    return new;
  end if;

  if tg_table_name = 'd3_tickets' and tg_op = 'UPDATE' then
    select employee_id into current_actor
    from public.d3_user_access
    where auth_user_id = auth.uid();

    if current_actor is null then
      raise exception 'Authenticated D3 user mapping is required for an audit entry';
    end if;

    if new.status is distinct from old.status then
      insert into public.d3_ticket_history (
        ticket_id, actor_employee_id, event_type, from_status, to_status
      ) values (
        new.id, current_actor, 'STATUS_CHANGED', old.status, new.status
      );
    end if;

    if new.priority is distinct from old.priority then
      insert into public.d3_ticket_history (
        ticket_id, actor_employee_id, event_type, note
      ) values (
        new.id, current_actor, 'PRIORITY_CHANGED', 'Priority changed to ' || new.priority::text
      );
    end if;

    if new.due_at is distinct from old.due_at then
      insert into public.d3_ticket_history (
        ticket_id, actor_employee_id, event_type, note
      ) values (
        new.id, current_actor, 'DUE_DATE_CHANGED',
        case when new.due_at is null then 'Due date cleared' else 'Due date updated' end
      );
    end if;

    return new;
  end if;

  if tg_table_name = 'd3_ticket_followups' and tg_op = 'INSERT' then
    insert into public.d3_ticket_history (
      ticket_id, actor_employee_id, event_type, note
    ) values (
      new.ticket_id, new.actor_employee_id, 'FOLLOW_UP_ADDED', new.note
    );
    return new;
  end if;

  return new;
end;
$$;


--
-- Name: crypt(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.crypt(text, text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT
    AS $_$SELECT extensions.crypt($1, $2);$_$;


--
-- Name: d1_replace_position_kpis(uuid, jsonb, text, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d1_replace_position_kpis(p_position_id uuid, p_kpis jsonb, p_actor text DEFAULT NULL::text, p_expected_updated_at timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS jsonb
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $_$
declare
  v_status text;
  v_latest timestamptz;
  v_now timestamptz := now();
  v_item jsonb;
  v_name text;
  v_target text;
  v_weight_text text;
  v_weight integer;
  v_key text;
  v_keys text[] := '{}';
  v_kept uuid[] := '{}';
  v_row record;
  v_new_id uuid;
  v_new jsonb;
  v_changes jsonb := '[]'::jsonb;
  v_total numeric;
  v_rows jsonb;
begin
  -- Pengubah data, bisa dibaca trigger audit bila suatu saat dibutuhkan.
  perform set_config('d1.actor', coalesce(p_actor, ''), true);

  if p_kpis is null or jsonb_typeof(p_kpis) <> 'array' or jsonb_array_length(p_kpis) = 0 then
    raise exception 'Daftar KPI tidak boleh kosong' using errcode = 'P0422';
  end if;

  -- 1. Kunci posisi dan seluruh KPI-nya sampai transaksi selesai.
  select status_posisi into v_status
  from public.d1_job_positions
  where id = p_position_id
  for no key update;

  if not found or v_status = 'Deleted' then
    raise exception 'Posisi tidak ditemukan atau sudah dihapus' using errcode = 'P0404';
  end if;
  if v_status is distinct from 'Active' then
    raise exception 'KPI hanya bisa diisi untuk posisi berstatus Active. Aktifkan posisi terlebih dahulu.'
      using errcode = 'P0422';
  end if;

  perform 1
  from public.d1_kpi_definitions
  where position_id = p_position_id
  for update;

  -- 2. Cek versi (optimistic concurrency).
  if p_expected_updated_at is not null then
    select max(coalesce(updated_at::timestamptz, created_at::timestamptz)) into v_latest
    from public.d1_kpi_definitions
    where position_id = p_position_id and coalesce(is_active, true);

    if v_latest is null or v_latest <> p_expected_updated_at then
      raise exception 'KPI_VERSION_CONFLICT'
        using errcode = 'P0409',
              detail = format('expected=%s current=%s', p_expected_updated_at, v_latest);
    end if;
  end if;

  -- 3. Ubah / aktifkan kembali / tambah.
  for v_item in select value from jsonb_array_elements(p_kpis) loop
    v_name := btrim(coalesce(v_item ->> 'kpi_name', ''));
    v_target := btrim(coalesce(v_item ->> 'kpi_target', ''));
    v_weight_text := btrim(coalesce(v_item ->> 'kpi_weight', ''));

    -- Format dicek dulu, baru angka di-cast (urutan evaluasi OR di SQL tidak dijamin).
    if v_name = '' or v_target !~ '^[0-9]{1,3}$' or v_weight_text !~ '^[0-9]{1,3}$' then
      raise exception 'Data KPI tidak valid. Periksa nama, target (1–100), dan bobot (1–100%%) setiap baris.'
        using errcode = 'P0422';
    end if;
    if v_target::integer not between 1 and 100 or v_weight_text::integer not between 1 and 100 then
      raise exception 'Data KPI tidak valid. Periksa nama, target (1–100), dan bobot (1–100%%) setiap baris.'
        using errcode = 'P0422';
    end if;
    v_weight := v_weight_text::integer;

    v_key := lower(v_name);
    if v_key = any(v_keys) then
      raise exception 'Nama KPI dalam daftar tidak boleh duplikat.' using errcode = 'P0422';
    end if;
    v_keys := v_keys || v_key;

    v_new := jsonb_build_object('kpi_name', v_name, 'kpi_target', v_target, 'kpi_weight', v_weight);

    -- KPI aktif dengan nama sama -> ubah bila berbeda.
    select d.id, d.kpi_name, d.kpi_target::text as kpi_target, d.kpi_weight
      into v_row
    from public.d1_kpi_definitions d
    where d.position_id = p_position_id
      and coalesce(d.is_active, true)
      and lower(btrim(d.kpi_name)) = v_key
      and not (d.id = any(v_kept))
    order by d.created_at nulls last, d.id
    limit 1;

    if found then
      v_kept := v_kept || v_row.id;
      if v_row.kpi_name is distinct from v_name
         or v_row.kpi_target is distinct from v_target
         or v_row.kpi_weight::numeric is distinct from v_weight::numeric then
        update public.d1_kpi_definitions
        set kpi_name = v_name, kpi_target = v_target, kpi_weight = v_weight, updated_at = v_now
        where id = v_row.id;

        v_changes := v_changes || jsonb_build_array(jsonb_build_object(
          'action', 'update',
          'kpi_id', v_row.id,
          'old_value', jsonb_build_object('kpi_name', v_row.kpi_name, 'kpi_target', v_row.kpi_target, 'kpi_weight', v_row.kpi_weight),
          'new_value', v_new
        ));
      end if;
      continue;
    end if;

    -- KPI nonaktif (soft delete) dengan nama sama -> aktifkan kembali.
    select d.id, d.kpi_name, d.kpi_target::text as kpi_target, d.kpi_weight
      into v_row
    from public.d1_kpi_definitions d
    where d.position_id = p_position_id
      and d.is_active = false
      and lower(btrim(d.kpi_name)) = v_key
    order by coalesce(d.deleted_at::timestamptz, d.updated_at::timestamptz) desc nulls last, d.id
    limit 1;

    if found then
      v_kept := v_kept || v_row.id;
      update public.d1_kpi_definitions
      set kpi_name = v_name, kpi_target = v_target, kpi_weight = v_weight,
          is_active = true, deleted_at = null, updated_at = v_now
      where id = v_row.id;

      v_changes := v_changes || jsonb_build_array(jsonb_build_object(
        'action', 'restore',
        'kpi_id', v_row.id,
        'old_value', jsonb_build_object('kpi_name', v_row.kpi_name, 'kpi_target', v_row.kpi_target, 'kpi_weight', v_row.kpi_weight),
        'new_value', v_new
      ));
      continue;
    end if;

    -- Belum pernah ada -> tambah.
    insert into public.d1_kpi_definitions (position_id, kpi_name, kpi_target, kpi_weight, is_active, updated_at)
    values (p_position_id, v_name, v_target, v_weight, true, v_now)
    returning id into v_new_id;

    v_kept := v_kept || v_new_id;
    v_changes := v_changes || jsonb_build_array(jsonb_build_object(
      'action', 'create',
      'kpi_id', v_new_id,
      'old_value', null,
      'new_value', v_new
    ));
  end loop;

  -- 4. KPI aktif yang tidak ada lagi di daftar baru -> soft delete.
  for v_row in
    select d.id, d.kpi_name, d.kpi_target::text as kpi_target, d.kpi_weight
    from public.d1_kpi_definitions d
    where d.position_id = p_position_id
      and coalesce(d.is_active, true)
      and not (d.id = any(v_kept))
    order by d.created_at nulls last, d.id
  loop
    update public.d1_kpi_definitions
    set is_active = false, deleted_at = v_now, updated_at = v_now
    where id = v_row.id;

    v_changes := v_changes || jsonb_build_array(jsonb_build_object(
      'action', 'delete',
      'kpi_id', v_row.id,
      'old_value', jsonb_build_object('kpi_name', v_row.kpi_name, 'kpi_target', v_row.kpi_target, 'kpi_weight', v_row.kpi_weight),
      'new_value', null
    ));
  end loop;

  -- 5. Total bobot KPI aktif wajib 100.
  select coalesce(sum(kpi_weight), 0) into v_total
  from public.d1_kpi_definitions
  where position_id = p_position_id and coalesce(is_active, true);

  if v_total <> 100 then
    raise exception 'Total bobot KPI harus 100%%.' using errcode = 'P0422';
  end if;

  select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at nulls last, d.id), '[]'::jsonb)
    into v_rows
  from public.d1_kpi_definitions d
  where d.position_id = p_position_id and coalesce(d.is_active, true);

  return jsonb_build_object('kpis', v_rows, 'changes', v_changes);
end;
$_$;


--
-- Name: d3_active_d1_position_options(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_active_d1_position_options() RETURNS TABLE(position_id uuid, position_code character varying, position_title character varying, department_id uuid, department_code character varying, department_name character varying)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select p.id,p.code,p.title,d.id,d.code,d.name from public.d3_positions p join public.d3_departments d on d.id=p.department_id where d.code in('FAT','HCC','COM')and auth.uid()is not null and public.d3_current_role()='HR'::public.d3_app_role order by d.name,p.title$$;


--
-- Name: d3_attendance_period_is_closed(date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_attendance_period_is_closed(target_date date) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select exists (select 1 from public.d3_attendance_closings closing where closing.status = 'CLOSED' and target_date between closing.period_start and closing.period_end);
$$;


--
-- Name: d3_audit_employee_feedback_create(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_audit_employee_feedback_create() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  insert into public.d3_feedback_reward_audit_log (
    entity_type,
    entity_id,
    target_employee_id,
    action,
    actor_auth_user_id,
    actor_employee_id
  )
  values (
    'FEEDBACK',
    new.id,
    new.employee_id,
    'CREATE',
    auth.uid(),
    public.d3_current_employee_uuid()
  );

  return new;
end;
$$;


--
-- Name: d3_audit_employee_profile(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_audit_employee_profile() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_actor_employee_id uuid;
  v_action text;
  v_employee_record_id uuid;
  v_changed_fields text[] := '{}'::text[];
begin
  select dua.employee_id
    into v_actor_employee_id
  from public.d3_user_access dua
  where dua.auth_user_id = auth.uid()
  limit 1;

  if tg_op = 'INSERT' then
    v_action := 'CREATE';
    v_employee_record_id := new.id;
    v_changed_fields := array[
      'employee_id','full_name','email','phone','identity_type','identity_number',
      'join_date','employment_status','position_id','department_id','work_location','avatar_url'
    ];
  elsif tg_op = 'UPDATE' then
    v_employee_record_id := new.id;
    if old.employment_status is distinct from new.employment_status then
      v_action := 'STATUS_CHANGE';
    else
      v_action := 'UPDATE';
    end if;

    select coalesce(array_agg(k order by k), '{}'::text[])
      into v_changed_fields
    from (
      select n.key as k
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
      where n.value is distinct from o.value
        and n.key <> 'updated_at'
    ) changed;
  else
    v_action := 'DELETE';
    v_employee_record_id := old.id;
  end if;

  insert into public.d3_employee_audit_log (
    employee_record_id,
    action,
    actor_auth_user_id,
    actor_employee_id,
    changed_fields
  )
  values (
    v_employee_record_id,
    v_action,
    auth.uid(),
    v_actor_employee_id,
    v_changed_fields
  );

  return coalesce(new, old);
end;
$$;


--
-- Name: d3_audit_employee_reward_create(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_audit_employee_reward_create() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  insert into public.d3_feedback_reward_audit_log (
    entity_type,
    entity_id,
    target_employee_id,
    action,
    actor_auth_user_id,
    actor_employee_id
  )
  values (
    'REWARD',
    new.id,
    new.employee_id,
    'CREATE',
    auth.uid(),
    public.d3_current_employee_uuid()
  );

  return new;
end;
$$;


--
-- Name: d3_current_b2_employee_context(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_current_b2_employee_context() RETURNS TABLE(employee_uuid uuid, employee_code character varying, full_name character varying, email character varying)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select
    employee.id,
    registration.employee_id,
    registration.full_name,
    registration.email
  from public.b2_register registration
  join public.d3_employee employee
    on lower(employee.email) = lower(registration.email)
  where registration.auth_user_id = auth.uid()
    and registration.is_active = true
  limit 1
$$;


--
-- Name: d3_current_b2_register_uuid(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_current_b2_register_uuid() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select registration.id
  from public.b2_register as registration
  where registration.auth_user_id = auth.uid()
    and registration.is_active = true
  limit 1;
$$;


--
-- Name: d3_current_employee_uuid(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_current_employee_uuid() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select public.d3_current_legacy_employee_uuid()
$$;


--
-- Name: d3_current_legacy_employee_uuid(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_current_legacy_employee_uuid() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select employee.id
  from public.b2_register registration
  join public.d3_employee employee
    on lower(employee.email) = lower(registration.email)
  where registration.auth_user_id = auth.uid()
    and registration.is_active = true
  limit 1
$$;


--
-- Name: d3_current_role(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_current_role() RETURNS public.d3_app_role
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
  select coalesce(
    (
      select registration.app_role
      from public.b2_register registration
      where registration.auth_user_id = auth.uid()
        and registration.is_active = true
      limit 1
    ),
    'EMPLOYEE'::public.d3_app_role
  )
$$;


--
-- Name: d3_ensure_b2_employee_mirror(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_ensure_b2_employee_mirror(p_b2_register_id uuid) RETURNS TABLE(employee_id uuid)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare
  v_d3_employee_id uuid;
  v_d3_employee_code text;
  v_d3_email text;
  v_b2_employee_code text;
  v_full_name text;
  v_email text;
  v_phone text;
  v_status text;
  v_position_id uuid;
  v_department_id uuid;
  v_join_date date;
begin
  if auth.uid() is null or public.d3_current_role() <> 'HR'::public.d3_app_role then
    raise exception 'Only authenticated HR users may provision employee profiles' using errcode = '42501';
  end if;
  select source.employee_id into v_d3_employee_id
  from public.d3_b2_employee_sources source
  where source.b2_register_id = p_b2_register_id;
  if v_d3_employee_id is not null then
    return query select v_d3_employee_id;
    return;
  end if;

  select b2.employee_id, b2.full_name, b2.email, b2.phone,
         upper(coalesce(b2.employment_status, 'PROBATION')),
         b2.position_id, b2.departement_id, b2.created_at::date
    into v_b2_employee_code, v_full_name, v_email, v_phone, v_status,
         v_position_id, v_department_id, v_join_date
  from public.b2_register b2
  where b2.id = p_b2_register_id and b2.is_active = true
  for update;

  if not found then
    raise exception 'B2 employee was not found' using errcode = 'P0002';
  end if;
  if nullif(btrim(coalesce(v_full_name, '')), '') is null
    or nullif(btrim(coalesce(v_email, '')), '') is null
    or v_position_id is null
    or v_department_id is null then
    raise exception 'B2 employee profile is incomplete for D3 provisioning' using errcode = '22023';
  end if;

  select employee.id into v_d3_employee_id
  from public.d3_employee employee
  where lower(employee.email) = lower(btrim(v_email))
    and lower(btrim(employee.full_name)) = lower(btrim(v_full_name));

  if v_d3_employee_id is not null then
    if exists (select 1 from public.d3_b2_employee_sources source
               where source.employee_id = v_d3_employee_id) then
      raise exception 'The matching D3 employee is already mapped to another B2 employee' using errcode = '23505';
    end if;
    insert into public.d3_b2_employee_sources (b2_register_id, employee_id, link_kind)
    values (p_b2_register_id, v_d3_employee_id, 'MATCHED');
    return query select v_d3_employee_id;
    return;
  end if;

  v_d3_employee_code := v_b2_employee_code;
  if exists (select 1 from public.d3_employee employee where employee.employee_id = v_d3_employee_code) then
    v_d3_employee_code := 'B2-' || replace(left(p_b2_register_id::text, 8), '-', '');
  end if;
  v_d3_email := lower(btrim(v_email));
  if exists (select 1 from public.d3_employee employee where lower(employee.email) = v_d3_email) then
    v_d3_email := 'b2+' || replace(p_b2_register_id::text, '-', '') || '@internal.andima.invalid';
  end if;

  insert into public.d3_employee (
    employee_id, full_name, email, phone, join_date, employment_status,
    position_id, department_id, work_location
  ) values (
    v_d3_employee_code, btrim(v_full_name), v_d3_email,
    nullif(btrim(coalesce(v_phone, '')), ''), v_join_date,
    case when v_status in ('PERMANENT', 'CONTRACT', 'PROBATION', 'INTERN', 'RESIGNED', 'TERMINATED')
      then v_status else 'PROBATION' end,
    v_position_id, v_department_id, 'HQ'
  )
  returning id into v_d3_employee_id;

  insert into public.d3_b2_employee_sources (b2_register_id, employee_id, link_kind)
  values (p_b2_register_id, v_d3_employee_id, 'CREATED');

  return query select v_d3_employee_id;
end;
$$;


--
-- Name: d3_get_idle_session_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_get_idle_session_status() RETURNS TABLE(status text, expires_at timestamp with time zone, time_zone text, work_location text, idle_timeout_seconds integer, warning_seconds integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_session_id uuid;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_b2_register_id uuid;
  v_employee_id uuid;
  v_work_location text;
  v_time_zone text;
  v_expires_at timestamptz;
  v_idle_timeout_seconds integer;
  v_warning_seconds integer;
begin
  if v_user_id is null then
    raise exception 'Authenticated user is required' using errcode = '42501';
  end if;

  v_session_id := nullif(
    coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb ->> 'session_id',
    ''
  )::uuid;
  if v_session_id is null then
    raise exception 'A valid Supabase session is required' using errcode = '42501';
  end if;

  select policy.idle_timeout_seconds, policy.warning_seconds
    into v_idle_timeout_seconds, v_warning_seconds
  from private.d3_idle_logout_policy as policy
  where policy.policy_key = 'default';

  if not found then
    raise exception 'Automatic logout policy is not configured' using errcode = 'P0001';
  end if;

  select profile.b2_register_id, profile.employee_id, profile.work_location, profile.time_zone
    into v_b2_register_id, v_employee_id, v_work_location, v_time_zone
  from private.d3_current_idle_logout_profile() as profile;

  if not found then
    return query
    select
      'PROFILE_UNAVAILABLE'::text,
      null::timestamptz,
      null::text,
      null::text,
      v_idle_timeout_seconds,
      v_warning_seconds;
    return;
  end if;

  if v_time_zone is null then
    return query
    select
      'LOCATION_UNMAPPED'::text,
      null::timestamptz,
      null::text,
      v_work_location,
      v_idle_timeout_seconds,
      v_warning_seconds;
    return;
  end if;

  select session.expires_at
    into v_expires_at
  from private.d3_idle_sessions as session
  where session.session_id = v_session_id
    and session.auth_user_id = v_user_id
    and session.b2_register_id = v_b2_register_id
    and session.employee_id = v_employee_id;

  if not found then
    return query
    select
      'MISSING_SESSION'::text,
      null::timestamptz,
      v_time_zone,
      v_work_location,
      v_idle_timeout_seconds,
      v_warning_seconds;
    return;
  end if;

  if v_expires_at <= v_now then
    return query
    select
      'EXPIRED'::text,
      v_expires_at,
      v_time_zone,
      v_work_location,
      v_idle_timeout_seconds,
      v_warning_seconds;
    return;
  end if;

  return query
  select
    'ACTIVE'::text,
    v_expires_at,
    v_time_zone,
    v_work_location,
    v_idle_timeout_seconds,
    v_warning_seconds;
end;
$$;


--
-- Name: d3_is_my_subordinate(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_is_my_subordinate(target_employee_id uuid) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from public.d3_employee_reporting as reporting
    where reporting.manager_employee_id = public.d3_current_employee_uuid()
      and reporting.subordinate_employee_id = target_employee_id
      and reporting.is_active = true
      and reporting.effective_from <= current_date
      and (
        reporting.effective_to is null
        or reporting.effective_to >= current_date
      )
  );
$$;


--
-- Name: d3_list_manager_options(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_list_manager_options() RETURNS TABLE(id uuid, employee_id text, full_name text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
begin
  if auth.uid() is null or private.d3_current_access_role() is distinct from 'HR'::public.d3_app_role then
    raise exception 'Only HR may list manager options' using errcode = '42501';
  end if;
  return query
  select employee.id, employee.employee_id, employee.full_name
  from public.d3_user_access access
  join public.d3_employee employee on employee.id = access.employee_id
  where access.app_role = 'MANAGER'::public.d3_app_role
  order by employee.full_name;
end;
$$;


--
-- Name: d3_log_attendance_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_log_attendance_change() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare actor_id uuid := public.d3_current_b2_register_uuid();
begin
  insert into public.d3_attendance_audit_log (attendance_id, target_b2_register_id, actor_b2_register_id, action, details)
  values (
    new.id, new.b2_register_id, actor_id,
    case when tg_op = 'INSERT' then 'ATTENDANCE_CREATED' else 'ATTENDANCE_UPDATED' end,
    jsonb_build_object('operation', tg_op, 'before', case when tg_op = 'UPDATE' then jsonb_build_object('clock_in', old.clock_in, 'clock_out', old.clock_out, 'status', old.status, 'notes', old.notes) else null end, 'after', jsonb_build_object('clock_in', new.clock_in, 'clock_out', new.clock_out, 'status', new.status, 'notes', new.notes))
  );
  return new;
end;
$$;


--
-- Name: d3_log_attendance_closing_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_log_attendance_closing_change() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare actor_id uuid := public.d3_current_b2_register_uuid();
begin
  insert into public.d3_attendance_audit_log (closing_id, actor_b2_register_id, action, details)
  values (new.id, actor_id, case when tg_op = 'INSERT' then 'ATTENDANCE_PERIOD_CLOSED' else 'ATTENDANCE_PERIOD_REOPENED' end, jsonb_build_object('period_start', new.period_start, 'period_end', new.period_end, 'status', new.status, 'reason', new.reason));
  return new;
end;
$$;


--
-- Name: d3_log_attendance_correction_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_log_attendance_correction_change() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare actor_id uuid := public.d3_current_b2_register_uuid(); target_id uuid; action_name text;
begin
  select attendance.b2_register_id into target_id from public.d3_attendances attendance where attendance.id = new.attendance_id;
  action_name := case when tg_op = 'INSERT' then 'CORRECTION_SUBMITTED' when new.status = 'APPROVED' and old.status is distinct from new.status then 'CORRECTION_APPROVED' when new.status = 'REJECTED' and old.status is distinct from new.status then 'CORRECTION_REJECTED' else 'CORRECTION_UPDATED' end;
  insert into public.d3_attendance_audit_log (attendance_id, correction_id, target_b2_register_id, actor_b2_register_id, action, details)
  values (new.attendance_id, new.id, target_id, actor_id, action_name, jsonb_build_object('correction_type', new.correction_type, 'status', new.status, 'proposed_clock_in', new.proposed_clock_in, 'proposed_clock_out', new.proposed_clock_out, 'reason', new.reason, 'review_note', new.review_note));
  return new;
end;
$$;


--
-- Name: d3_prevent_overlapping_attendance_closing(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_prevent_overlapping_attendance_closing() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog', 'public'
    AS $$
begin
  if new.status = 'CLOSED' and exists (
    select 1
    from public.d3_attendance_closings closing
    where closing.id <> coalesce(new.id, gen_random_uuid())
      and closing.status = 'CLOSED'
      and daterange(closing.period_start, closing.period_end, '[]') && daterange(new.period_start, new.period_end, '[]')
  ) then
    raise exception 'Attendance closing period overlaps an existing closed period'
      using errcode = '23P01';
  end if;
  return new;
end;
$$;


--
-- Name: d3_reject_closed_attendance_write(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_reject_closed_attendance_write() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare attendance_date date;
begin
  if tg_table_name = 'd3_attendances' then
    attendance_date := new.date;
  else
    select attendance.date into attendance_date from public.d3_attendances attendance where attendance.id = new.attendance_id;
  end if;
  if public.d3_attendance_period_is_closed(attendance_date) then
    raise exception 'Attendance period is closed for %', attendance_date using errcode = '42501';
  end if;
  return new;
end;
$$;


--
-- Name: d3_role_for_position(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_role_for_position(p_position_id uuid) RETURNS public.d3_app_role
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(public.ccr_role_for_position(p_position_id)::public.d3_app_role, 'EMPLOYEE'::public.d3_app_role);
$$;


--
-- Name: d3_set_employee_reporting(uuid, uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_set_employee_reporting(p_subordinate_employee_id uuid, p_manager_employee_id uuid, p_is_active boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
begin
  if auth.uid() is null or private.d3_current_access_role() is distinct from 'HR'::public.d3_app_role then
    raise exception 'Only HR may set reporting relationships' using errcode = '42501';
  end if;
  if p_is_active and p_subordinate_employee_id = p_manager_employee_id then
    raise exception 'An employee cannot report to themselves' using errcode = '22023';
  end if;
  if p_is_active and not exists (
    select 1 from public.d3_user_access access
    where access.employee_id = p_manager_employee_id and access.app_role = 'MANAGER'::public.d3_app_role
  ) then
    raise exception 'The selected supervisor must have the MANAGER role' using errcode = '22023';
  end if;
  update public.d3_employee_reporting
  set is_active = false, effective_to = current_date, updated_at = now()
  where subordinate_employee_id = p_subordinate_employee_id
    and is_active is true
    and (effective_to is null or effective_to >= current_date);
  if p_is_active then
    insert into public.d3_employee_reporting (manager_employee_id, subordinate_employee_id, effective_from, is_active)
    values (p_manager_employee_id, p_subordinate_employee_id, current_date, true);
  end if;
  insert into public.d3_employee_audit_log (employee_record_id, action, actor_auth_user_id, actor_employee_id, changed_fields)
  values (p_subordinate_employee_id, 'UPDATE', auth.uid(), private.d3_current_access_employee_id(), array['reporting_line']);
end;
$$;


--
-- Name: d3_set_employee_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_set_employee_updated_at() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  new.updated_at := now();
  return new;
end;
$$;


--
-- Name: d3_start_idle_session(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_start_idle_session() RETURNS TABLE(status text, expires_at timestamp with time zone, time_zone text, work_location text, idle_timeout_seconds integer, warning_seconds integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_session_id uuid;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_b2_register_id uuid;
  v_employee_id uuid;
  v_work_location text;
  v_time_zone text;
  v_idle_timeout_seconds integer;
  v_warning_seconds integer;
begin
  if v_user_id is null then
    raise exception 'Authenticated user is required' using errcode = '42501';
  end if;

  v_session_id := nullif(
    coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb ->> 'session_id',
    ''
  )::uuid;
  if v_session_id is null then
    raise exception 'A valid Supabase session is required' using errcode = '42501';
  end if;

  select policy.idle_timeout_seconds, policy.warning_seconds
    into v_idle_timeout_seconds, v_warning_seconds
  from private.d3_idle_logout_policy as policy
  where policy.policy_key = 'default';

  if not found then
    raise exception 'Automatic logout policy is not configured' using errcode = 'P0001';
  end if;

  select profile.b2_register_id, profile.employee_id, profile.work_location, profile.time_zone
    into v_b2_register_id, v_employee_id, v_work_location, v_time_zone
  from private.d3_current_idle_logout_profile() as profile;

  if not found then
    raise exception 'Employee profile is not linked to an active D3 employee' using errcode = 'P0001';
  end if;

  if v_time_zone is null then
    raise exception 'Work location is not configured for automatic logout. Contact HR.' using errcode = 'P0001';
  end if;

  -- Expired rows are not audit records. Remove only stale state, retaining
  -- active sessions from other browsers/devices.
  delete from private.d3_idle_sessions as idle_session
  where idle_session.expires_at < v_now - interval '1 day';

  insert into private.d3_idle_sessions (
    session_id,
    auth_user_id,
    b2_register_id,
    employee_id,
    work_location,
    time_zone,
    started_at,
    last_activity_at,
    expires_at
  ) values (
    v_session_id,
    v_user_id,
    v_b2_register_id,
    v_employee_id,
    v_work_location,
    v_time_zone,
    v_now,
    v_now,
    v_now + v_idle_timeout_seconds * interval '1 second'
  )
  on conflict (session_id) do update
  set auth_user_id = excluded.auth_user_id,
      b2_register_id = excluded.b2_register_id,
      employee_id = excluded.employee_id,
      work_location = excluded.work_location,
      time_zone = excluded.time_zone,
      started_at = excluded.started_at,
      last_activity_at = excluded.last_activity_at,
      expires_at = excluded.expires_at;

  return query select * from public.d3_get_idle_session_status();
end;
$$;


--
-- Name: d3_touch_idle_session(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_touch_idle_session() RETURNS TABLE(status text, expires_at timestamp with time zone, time_zone text, work_location text, idle_timeout_seconds integer, warning_seconds integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_session_id uuid;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_b2_register_id uuid;
  v_employee_id uuid;
  v_work_location text;
  v_time_zone text;
  v_idle_timeout_seconds integer;
  v_current_status text;
begin
  if v_user_id is null then
    raise exception 'Authenticated user is required' using errcode = '42501';
  end if;

  v_session_id := nullif(
    coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb ->> 'session_id',
    ''
  )::uuid;
  if v_session_id is null then
    raise exception 'A valid Supabase session is required' using errcode = '42501';
  end if;

  select current_status.status
    into v_current_status
  from public.d3_get_idle_session_status() as current_status;

  if v_current_status is distinct from 'ACTIVE' then
    return query select * from public.d3_get_idle_session_status();
    return;
  end if;

  select policy.idle_timeout_seconds
    into v_idle_timeout_seconds
  from private.d3_idle_logout_policy as policy
  where policy.policy_key = 'default';

  select profile.b2_register_id, profile.employee_id, profile.work_location, profile.time_zone
    into v_b2_register_id, v_employee_id, v_work_location, v_time_zone
  from private.d3_current_idle_logout_profile() as profile;

  update private.d3_idle_sessions as session
  set b2_register_id = v_b2_register_id,
      employee_id = v_employee_id,
      work_location = v_work_location,
      time_zone = v_time_zone,
      last_activity_at = v_now,
      expires_at = v_now + v_idle_timeout_seconds * interval '1 second'
  where session.session_id = v_session_id
    and session.auth_user_id = v_user_id
    and session.expires_at > v_now;

  return query select * from public.d3_get_idle_session_status();
end;
$$;


--
-- Name: d3_update_b2_employee_employment_status(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_update_b2_employee_employment_status(p_b2_register_id uuid, p_employment_status text) RETURNS TABLE(employee_id text, employment_status text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare
  v_employee_id text;
  v_status text := upper(btrim(coalesce(p_employment_status, '')));
  v_current_status text;
  v_d3_employee_id uuid;
begin
  if auth.uid() is null or public.d3_current_role() <> 'HR'::public.d3_app_role then
    raise exception 'Only authenticated HR users may change employment status' using errcode = '42501';
  end if;
  if v_status not in ('PERMANENT', 'CONTRACT', 'PROBATION', 'INTERN', 'RESIGNED', 'TERMINATED') then
    raise exception 'Employment status is invalid' using errcode = '22023';
  end if;

  select b2.employee_id, upper(coalesce(b2.employment_status, ''))
    into v_employee_id, v_current_status
  from public.b2_register b2
  where b2.id = p_b2_register_id and b2.is_active = true
  for update;

  if not found then
    raise exception 'B2 employee was not found' using errcode = 'P0002';
  end if;
  if v_current_status = 'PERMANENT' and v_status not in ('PERMANENT', 'RESIGNED', 'TERMINATED') then
    raise exception 'A permanent employee may only change to RESIGNED or TERMINATED' using errcode = '22023';
  end if;
  if v_current_status in ('RESIGNED', 'TERMINATED') and v_status <> v_current_status then
    raise exception 'A resigned or terminated employee has a final employment status' using errcode = '22023';
  end if;

  update public.b2_register set employment_status = lower(v_status) where id = p_b2_register_id;

  select source.employee_id into v_d3_employee_id
  from public.d3_b2_employee_sources source
  where source.b2_register_id = p_b2_register_id;

  if v_d3_employee_id is not null then
    update public.d3_employee set employment_status = v_status where id = v_d3_employee_id;
  end if;

  return query select v_employee_id, v_status;
end;
$$;


--
-- Name: d3_update_b2_employee_profile(uuid, text, text, text, uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_update_b2_employee_profile(p_b2_register_id uuid, p_full_name text, p_email text, p_phone text, p_position_id uuid, p_department_id uuid, p_work_location text) RETURNS TABLE(employee_id text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_status text; v_email text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  select b.employment_status::text, b.email into v_status, v_email
  from public.b2_register b where b.id = p_b2_register_id and b.is_active is true for update;
  if not found then raise exception 'Employee not found' using errcode = 'P0002'; end if;
  if upper(btrim(coalesce(v_status, ''))) in ('RESIGNED', 'TERMINATED') then
    raise exception 'Employee profile is read-only' using errcode = 'P0001';
  end if;
  return query select result.employee_id from private.d3_update_b2_employee_profile_unlocked(p_b2_register_id, p_full_name, v_email, p_phone, p_position_id, p_department_id, p_work_location) result;
end $$;


--
-- Name: d3_update_contact_email(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_update_contact_email(p_b2_register_id uuid, p_email text) RETURNS TABLE(employee_id text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $_$
declare v_id uuid; v_code text; v_email text := lower(btrim(p_email));
begin
  if auth.uid() is null or coalesce(private.d3_current_access_role()::text, '') <> 'HR' then
    raise exception 'Only HR can update contact email' using errcode = '42501';
  end if;
  if v_email is null or length(v_email) > 78 or v_email !~ '^[a-z0-9][a-z0-9._+-]*@andima[.]co[.]id$' or split_part(v_email,'@',1) like '%..%' then
    raise exception 'Invalid contact email' using errcode = '22023';
  end if;
  select s.employee_id, b.employee_id into v_id, v_code from public.b2_register b join public.d3_b2_employee_sources s on s.b2_register_id = b.id where b.id = p_b2_register_id and b.is_active is true;
  if v_id is null then raise exception 'Employee not found' using errcode = 'P0002'; end if;
  update public.d3_employee set contact_email = v_email where id = v_id;
  insert into public.d3_employee_audit_log (employee_record_id, action, actor_auth_user_id, actor_employee_id, changed_fields)
    values (v_id, 'UPDATE', auth.uid(), private.d3_current_access_employee_id(), array['contact_email']);
  return query select v_code;
end $_$;


--
-- Name: d3_update_employee_employment_status(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_update_employee_employment_status(p_employee_uuid uuid, p_employment_status text) RETURNS TABLE(employee_id text, employment_status text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare v_current_status text; v_target_status text := upper(btrim(coalesce(p_employment_status,''))); v_employee_code text; v_actor_employee_id uuid;
begin
  if auth.uid() is null or not exists (select 1 from public.d3_user_access access where access.auth_user_id=auth.uid() and access.app_role='HR'::public.d3_app_role) then raise exception 'Only authenticated HR users may change employment status' using errcode='42501'; end if;
  if v_target_status not in ('PERMANENT','CONTRACT','PROBATION','INTERN','RESIGNED','TERMINATED') then raise exception 'Employment status is invalid' using errcode='22023'; end if;
  select employee.employment_status, employee.employee_id into v_current_status,v_employee_code from public.d3_employee employee where employee.id=p_employee_uuid and exists(select 1 from public.d3_b2_employee_sources source where source.employee_id=employee.id) for update;
  if not found then raise exception 'B2-sourced employee was not found' using errcode='P0002'; end if;
  if v_current_status='PERMANENT' and v_target_status not in ('PERMANENT','RESIGNED','TERMINATED') then raise exception 'A permanent employee may only change to RESIGNED or TERMINATED' using errcode='22023'; end if;
  if v_current_status is distinct from v_target_status then
    update public.d3_employee set employment_status=v_target_status where id=p_employee_uuid;
    select access.employee_id into v_actor_employee_id from public.d3_user_access access where access.auth_user_id=auth.uid() limit 1;
    insert into public.d3_employee_audit_log(employee_record_id,action,actor_auth_user_id,actor_employee_id,changed_fields) values(p_employee_uuid,'STATUS_CHANGE',auth.uid(),v_actor_employee_id,array['employment_status']);
  end if;
  return query select v_employee_code,v_target_status;
end;
$$;


--
-- Name: d3_write_employee_from_b2(text, text, text, text, uuid, uuid, text, date); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d3_write_employee_from_b2(p_employee_id text, p_full_name text, p_email text, p_phone text, p_position_id uuid, p_department_id uuid, p_employment_status text, p_join_date date) RETURNS TABLE(id uuid, operation text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public'
    AS $$
declare
  v_employee_ids uuid[];
  v_employee_lock integer;
  v_email_lock integer;
begin
  if auth.uid() is null or public.d3_current_role() is distinct from 'HR'::public.d3_app_role then
    raise exception 'Only authenticated HR users may synchronize B2 employees'
      using errcode = '42501';
  end if;

  if nullif(btrim(p_employee_id), '') is null
     or nullif(btrim(p_full_name), '') is null
     or nullif(btrim(p_email), '') is null
     or p_position_id is null
     or p_department_id is null
     or p_join_date is null then
    raise exception 'B2 employee payload is incomplete' using errcode = '22023';
  end if;

  if p_employment_status not in ('PERMANENT', 'CONTRACT', 'PROBATION', 'INTERN', 'RESIGNED', 'TERMINATED') then
    raise exception 'B2 employee employment status is invalid' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.d3_positions position
    where position.id = p_position_id
      and position.department_id = p_department_id
  ) then
    raise exception 'B2 employee department and position do not match D3 master data'
      using errcode = '23514';
  end if;

  v_employee_lock := pg_catalog.hashtext('d3-b2-employee:' || btrim(p_employee_id));
  v_email_lock := pg_catalog.hashtext('d3-b2-email:' || lower(btrim(p_email)));
  if v_employee_lock <= v_email_lock then
    perform pg_catalog.pg_advisory_xact_lock(v_employee_lock);
    perform pg_catalog.pg_advisory_xact_lock(v_email_lock);
  else
    perform pg_catalog.pg_advisory_xact_lock(v_email_lock);
    perform pg_catalog.pg_advisory_xact_lock(v_employee_lock);
  end if;

  select array_agg(candidate.id order by candidate.id)
  into v_employee_ids
  from (
    select employee.id
    from public.d3_employee employee
    where employee.employee_id = btrim(p_employee_id)
       or lower(employee.email) = lower(btrim(p_email))
  ) candidate;

  if coalesce(cardinality(v_employee_ids), 0) > 1 then
    raise exception 'B2 employee ID or email maps to multiple D3 employees'
      using errcode = '23505';
  end if;

  if coalesce(cardinality(v_employee_ids), 0) = 1 then
    return query
    update public.d3_employee employee
    set employee_id = btrim(p_employee_id),
        full_name = btrim(p_full_name),
        email = btrim(p_email),
        phone = nullif(btrim(p_phone), ''),
        position_id = p_position_id,
        department_id = p_department_id,
        employment_status = p_employment_status,
        join_date = p_join_date
    where employee.id = v_employee_ids[1]
    returning employee.id, 'updated'::text;
  else
    return query
    insert into public.d3_employee (
      employee_id,
      full_name,
      email,
      phone,
      position_id,
      department_id,
      employment_status,
      join_date,
      work_location
    ) values (
      btrim(p_employee_id),
      btrim(p_full_name),
      btrim(p_email),
      nullif(btrim(p_phone), ''),
      p_position_id,
      p_department_id,
      p_employment_status,
      p_join_date,
      'HQ'
    )
    returning d3_employee.id, 'inserted'::text;
  end if;
end;
$$;


--
-- Name: d4_calculate_kpi_assessment(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_calculate_kpi_assessment() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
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


--
-- Name: d4_check_kpi_version(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_check_kpi_version() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare expected text := public.d4_kpi_version_for(new.period);
begin
  if new.definition_version is distinct from expected then
    raise exception 'Scorecard periode % harus memakai katalog KPI %', new.period, coalesce(expected, '(belum ada katalog yang berlaku)');
  end if;
  return new;
end;
$$;


--
-- Name: d4_create_development_need(uuid, character varying, uuid, text, character varying, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_create_development_need(p_employee_id uuid, p_source_type character varying, p_source_ref uuid, p_objective text, p_priority character varying, p_notes text, p_method text DEFAULT NULL::text, p_pic text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare v_id uuid;
begin
  insert into public.d4_development_needs (
    employee_id, source_type, position_requirement_id,
    competency_assessment_id, kpi_assessment_id, objective, priority, method, pic
  ) values (
    p_employee_id, p_source_type,
    case when p_source_type = 'competency_gap' then p_source_ref end,
    case when p_source_type = 'role_change' then p_source_ref end,
    case when p_source_type = 'performance_context' then p_source_ref end,
    p_objective, p_priority, nullif(btrim(p_method), ''), nullif(btrim(p_pic), '')
  ) returning id into v_id;
  insert into public.d4_development_need_versions (development_need_id, revision, status, notes)
    values (v_id, 1, 'Identified', coalesce(p_notes, ''));
  return v_id;
end;
$$;


--
-- Name: d4_create_training_record(uuid, uuid, text, date, character varying, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_create_training_record(p_employee_id uuid, p_development_need_id uuid, p_activity text, p_activity_date date, p_status character varying, p_result text, p_notes text) RETURNS uuid
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare v_id uuid;
begin
  insert into public.d4_training_records (employee_id, development_need_id, activity, activity_date)
    values (p_employee_id, p_development_need_id, p_activity, p_activity_date)
    returning id into v_id;
  insert into public.d4_training_versions (training_id, revision, status, result, notes)
    values (v_id, 1, p_status, coalesce(p_result, ''), coalesce(p_notes, ''));
  return v_id;
end;
$$;


--
-- Name: d4_current_employee_uuid(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_current_employee_uuid() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select r.id from public.b2_register r
  where r.id = auth.uid() and coalesce(r.is_active, true) and r.full_name is not null
$$;


--
-- Name: d4_current_kpi_role(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_current_kpi_role(version text) RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
                                                                                                                                                                                                                             select k.role_order
                                                                                                                                                                                                                               from public.b2_register r
                                                                                                                                                                                                                                 join public.d4_kpi_position_roles k on k.position_id = r.position_id and k.source_version = version
                                                                                                                                                                                                                                   where r.id = auth.uid() and coalesce(r.is_active, true) and r.full_name is not null
                                                                                                                                                                                                                                   $$;


--
-- Name: d4_current_role(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_current_role() RETURNS public.d3_app_role
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select case
      when p.code in ('POS-HR', 'DEMO-D3-HR') then 'HR'
          when p.code like 'DIR-%' then 'MANAGEMENT'
              when p.code like '%-MGR' then 'MANAGER'
                  else 'EMPLOYEE'
                    end::public.d3_app_role
                      from public.b2_register r
                        left join public.d3_positions p on p.id = r.position_id
                          where r.id = auth.uid() and coalesce(r.is_active, true) and r.full_name is not null
                          $$;


--
-- Name: d4_kpi_version_for(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.d4_kpi_version_for(period text) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select source_version from public.d4_kpi_catalog_versions
  where effective_from <= period order by effective_from desc limit 1
$$;


--
-- Name: gen_salt(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.gen_salt(text) RETURNS text
    LANGUAGE sql STRICT
    AS $_$SELECT extensions.gen_salt($1);$_$;


--
-- Name: gen_salt(text, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.gen_salt(text, integer) RETURNS text
    LANGUAGE sql STRICT
    AS $_$SELECT extensions.gen_salt($1, $2);$_$;


--
-- Name: uuid_generate_v4(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.uuid_generate_v4() RETURNS uuid
    LANGUAGE sql
    AS $$SELECT extensions.uuid_generate_v4();$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: d3_idle_logout_policy; Type: TABLE; Schema: private; Owner: -
--

CREATE TABLE private.d3_idle_logout_policy (
    policy_key text DEFAULT 'default'::text NOT NULL,
    idle_timeout_seconds integer NOT NULL,
    warning_seconds integer NOT NULL,
    CONSTRAINT d3_idle_logout_policy_check CHECK ((warning_seconds < idle_timeout_seconds)),
    CONSTRAINT d3_idle_logout_policy_idle_timeout_seconds_check CHECK (((idle_timeout_seconds >= 60) AND (idle_timeout_seconds <= 86400))),
    CONSTRAINT d3_idle_logout_policy_policy_key_check CHECK ((policy_key = 'default'::text)),
    CONSTRAINT d3_idle_logout_policy_warning_seconds_check CHECK (((warning_seconds >= 1) AND (warning_seconds <= 3600)))
);


--
-- Name: d3_idle_sessions; Type: TABLE; Schema: private; Owner: -
--

CREATE TABLE private.d3_idle_sessions (
    session_id uuid NOT NULL,
    auth_user_id uuid NOT NULL,
    b2_register_id uuid NOT NULL,
    employee_id uuid NOT NULL,
    work_location text NOT NULL,
    time_zone text NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    last_activity_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    CONSTRAINT d3_idle_sessions_check CHECK ((expires_at > started_at))
);


--
-- Name: d3_work_location_timezones; Type: TABLE; Schema: private; Owner: -
--

CREATE TABLE private.d3_work_location_timezones (
    work_location text NOT NULL,
    time_zone text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT d3_work_location_timezones_time_zone_check CHECK ((time_zone = ANY (ARRAY['Asia/Jakarta'::text, 'Asia/Makassar'::text, 'Asia/Jayapura'::text]))),
    CONSTRAINT d3_work_location_timezones_work_location_check CHECK ((work_location = upper(btrim(work_location)))),
    CONSTRAINT d3_work_location_timezones_work_location_check1 CHECK ((char_length(work_location) > 0))
);


--
-- Name: d2_applications; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d2_applications WITH (security_invoker='true') AS
 SELECT app.id AS application_id,
    app.id,
    app.candidate_id,
    cand.full_name,
    cand.email,
    cand.nik,
    cand.phone_number,
    cand.registration_way,
    cand.cv_file_path,
    app.job_id,
    app.job_title,
    app.application_date,
    app.application_round,
    app.status,
    app.rejected_at_stage,
    COALESCE(app.employee_user_id, app.generated_user_id) AS employee_user_id,
    COALESCE(app.initial_level,
        CASE app.employment_type
            WHEN 'trainee'::text THEN 'Trainee'::character varying
            WHEN 'associate_trainee'::text THEN 'Associate Trainee'::character varying
            WHEN 'probation'::text THEN 'Probation'::character varying
            WHEN 'contract_permanent'::text THEN 'Contract / Permanent'::character varying
            ELSE app.employment_type
        END) AS initial_level,
    app.generated_user_id,
    app.employment_type,
    app.accepted_at,
    app.assessment_score,
    app.assessment_notes,
    app.rejection_reason,
    app.is_read_only,
    COALESCE(app.is_deleted, false) AS is_deleted,
    app.created_at
   FROM (public.d2_application_history app
     LEFT JOIN public.d2_candidates cand ON ((app.candidate_id = cand.id)));


--
-- Name: d2_job_openings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.d2_job_openings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id uuid NOT NULL,
    is_open boolean DEFAULT false NOT NULL,
    updated_by character varying(150),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: d3_view_employee_360; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d3_view_employee_360 WITH (security_invoker='true') AS
 SELECT e.id,
    e.employee_id,
    e.full_name,
    e.email,
    e.phone,
    e.identity_type,
    e.identity_number,
    e.join_date,
    e.employment_status,
    e.work_location,
    e.position_id,
    p.title AS position_title,
    e.department_id,
    d.name AS department_name,
    (EXTRACT(year FROM age((CURRENT_DATE)::timestamp with time zone, (e.join_date)::timestamp with time zone)))::integer AS tenure_years,
    (EXTRACT(month FROM age((CURRENT_DATE)::timestamp with time zone, (e.join_date)::timestamp with time zone)))::integer AS tenure_months
   FROM ((public.d3_employee e
     JOIN public.d3_positions p ON ((p.id = e.position_id)))
     JOIN public.d3_departments d ON ((d.id = e.department_id)));


--
-- Name: d4_employee; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_employee AS
 SELECT id,
    employee_id,
    full_name,
    position_id,
    departement_id AS department_id,
    employment_status
   FROM public.b2_register r
  WHERE (COALESCE(is_active, true) AND (full_name IS NOT NULL) AND (r.auth_user_id IS NOT NULL) AND ((public.d4_current_role() = ANY (ARRAY['HR'::public.d3_app_role, 'MANAGER'::public.d3_app_role, 'MANAGEMENT'::public.d3_app_role])) OR (id = auth.uid())));


--
-- Name: d4_employee_skills; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_employee_skills AS
 SELECT s.id,
    r.id AS employee_id,
    s.competency_id,
    s.proficiency_level,
    s.evidence_notes
   FROM ((public.d3_employee_skills s
     JOIN public.d3_employee e ON ((e.id = s.employee_id)))
     JOIN public.b2_register r ON ((lower((r.email)::text) = lower((e.email)::text))))
  WHERE (COALESCE(r.is_active, true) AND (r.full_name IS NOT NULL) AND ((public.d4_current_role() = ANY (ARRAY['HR'::public.d3_app_role, 'MANAGER'::public.d3_app_role, 'MANAGEMENT'::public.d3_app_role])) OR (r.id = auth.uid())));


--
-- Name: d4_kpi_d1_catalog; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_kpi_d1_catalog AS
 WITH positions AS (
         SELECT jp.id,
            jp.job_code,
            jp.nama_posisi,
            (1000 + ("substring"((jp.job_code)::text, '[0-9]+'::text))::integer) AS role_order
           FROM public.d1_job_positions jp
          WHERE (((jp.status_posisi)::text = 'Active'::text) AND ((jp.job_code)::text ~ '[0-9]'::text) AND (( SELECT sum(k_1.kpi_weight) AS sum
                   FROM public.d1_kpi_definitions k_1
                  WHERE ((k_1.position_id = jp.id) AND k_1.is_active AND (k_1.deleted_at IS NULL))) = 100))
        )
 SELECT p.id AS d1_position_id,
    (p.job_code)::text AS d1_job_code,
    p.role_order,
    (p.nama_posisi)::text AS role_name,
    (row_number() OVER (PARTITION BY p.id ORDER BY
        CASE
            WHEN ((k.metadata ->> 'indicator_order'::text) ~ '^[0-9]+$'::text) THEN ((k.metadata ->> 'indicator_order'::text))::integer
            ELSE NULL::integer
        END, k.created_at, k.id))::integer AS indicator_order,
    (k.kpi_name)::text AS kpi_name,
    (k.kpi_target)::text AS target,
    k.kpi_weight AS weight_percent,
    k.id AS d1_kpi_id
   FROM (positions p
     JOIN public.d1_kpi_definitions k ON (((k.position_id = p.id) AND k.is_active AND (k.deleted_at IS NULL))));


--
-- Name: d4_kpi_catalog_rows; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_kpi_catalog_rows AS
 SELECT d4_kpi_role_catalog.role_order,
    d4_kpi_role_catalog.role_name,
    d4_kpi_role_catalog.indicator_order,
    d4_kpi_role_catalog.kpi_name,
    d4_kpi_role_catalog.target,
    d4_kpi_role_catalog.weight_percent,
    d4_kpi_role_catalog.source_version,
    'D4'::text AS kpi_source,
    NULL::text AS d1_job_code,
    NULL::uuid AS d1_kpi_id
   FROM public.d4_kpi_role_catalog
UNION ALL
 SELECT c.role_order,
    c.role_name,
    c.indicator_order,
    c.kpi_name,
    c.target,
    c.weight_percent,
    v.source_version,
    'D1'::text AS kpi_source,
    c.d1_job_code,
    c.d1_kpi_id
   FROM (public.d4_kpi_d1_catalog c
     JOIN public.d4_kpi_catalog_versions v ON (((v.effective_from)::text >= '2026-11'::text)));


--
-- Name: d4_kpi_d1_position_roles; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_kpi_d1_position_roles AS
 SELECT DISTINCT ON (m.position_id) m.position_id,
    c.role_order
   FROM (public.d3_d1_position_mappings m
     JOIN ( SELECT DISTINCT d4_kpi_d1_catalog.d1_position_id,
            d4_kpi_d1_catalog.role_order
           FROM public.d4_kpi_d1_catalog) c ON ((c.d1_position_id = m.d1_position_id)))
  WHERE m.is_active
  ORDER BY m.position_id, c.role_order;


--
-- Name: d4_kpi_position_roles; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_kpi_position_roles AS
 SELECT v.source_version,
    r.position_id,
    r.role_order,
    'D1'::text AS kpi_source
   FROM (public.d4_kpi_d1_position_roles r
     JOIN public.d4_kpi_catalog_versions v ON (((v.effective_from)::text >= '2026-11'::text)))
UNION ALL
 SELECT k.source_version,
    k.position_id,
    k.role_order,
    'D4'::text AS kpi_source
   FROM (public.d4_position_kpi_roles k
     JOIN public.d4_kpi_catalog_versions v ON ((v.source_version = k.source_version)))
  WHERE (((v.effective_from)::text < '2026-11'::text) OR (NOT (EXISTS ( SELECT 1
           FROM public.d4_kpi_d1_position_roles r
          WHERE (r.position_id = k.position_id)))));


--
-- Name: d4_kpi_scores_for_d1; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_kpi_scores_for_d1 AS
 WITH daily AS (
         SELECT DISTINCT ON (d.employee_id, d.entry_date) 'daily'::text AS source,
            d.id,
            d.employee_id,
            d.period,
            d.entry_date,
            d.overall_score,
            d.lines,
            d.definition_version,
            NULL::text AS note,
            d.created_at
           FROM public.d4_kpi_daily_entries d
          ORDER BY d.employee_id, d.entry_date, d.created_at DESC
        ), review AS (
         SELECT DISTINCT ON (a.employee_id, a.period) 'period'::text AS source,
            a.id,
            a.employee_id,
            a.period,
            NULL::date AS entry_date,
            a.overall_score,
            a.lines,
            a.definition_version,
            a.general_notes AS note,
            a.created_at
           FROM public.d4_kpi_assessments a
          WHERE ((a.status)::text = 'completed'::text)
          ORDER BY a.employee_id, a.period, a.created_at DESC
        ), records AS (
         SELECT daily.source,
            daily.id,
            daily.employee_id,
            daily.period,
            daily.entry_date,
            daily.overall_score,
            daily.lines,
            daily.definition_version,
            daily.note,
            daily.created_at
           FROM daily
        UNION ALL
         SELECT review.source,
            review.id,
            review.employee_id,
            review.period,
            review.entry_date,
            review.overall_score,
            review.lines,
            review.definition_version,
            review.note,
            review.created_at
           FROM review
        )
 SELECT (md5((((r.id)::text || ':'::text) || (kpi.id)::text)))::uuid AS id,
    r.source,
    b.employee_id AS employee_ref,
    b.full_name AS employee_name,
    b.employment_status,
    kpi.position_id,
    kpi.id AS kpi_id,
    ((line.value ->> 'raw_score'::text))::integer AS score,
    to_date(((r.period)::text || '-01'::text), 'YYYY-MM-DD'::text) AS period,
    r.entry_date,
    r.overall_score,
        CASE
            WHEN (r.overall_score > (85)::numeric) THEN 'High'::text
            WHEN (r.overall_score >= (80)::numeric) THEN 'Average'::text
            ELSE 'Under'::text
        END AS status,
    r.note,
    r.created_at,
    r.id AS d4_record_id
   FROM (((records r
     JOIN public.b2_register b ON ((b.id = r.employee_id)))
     CROSS JOIN LATERAL jsonb_array_elements(r.lines) line(value))
     CROSS JOIN LATERAL ( SELECT k.id,
            k.position_id
           FROM public.d1_kpi_definitions k
          WHERE ((k.id)::text = (line.value ->> 'd1_kpi_id'::text))
        UNION ALL
         SELECT k.id,
            k.position_id
           FROM (public.d3_d1_position_mappings m
             JOIN public.d1_kpi_definitions k ON (((k.position_id = m.d1_position_id) AND k.is_active AND (k.deleted_at IS NULL))))
          WHERE (((line.value ->> 'd1_kpi_id'::text) IS NULL) AND (m.position_id = b.position_id) AND m.is_active AND (lower(btrim((k.kpi_name)::text)) = lower(btrim((line.value ->> 'kpi_name'::text)))))
 LIMIT 1) kpi)
  WHERE ((r.definition_version <> ALL (ARRAY['V3.1'::text, 'V5.1'::text])) AND ((line.value ->> 'raw_score'::text) ~ '^[0-9]+$'::text) AND ((( SELECT public.d4_current_role() AS d4_current_role) = ANY (ARRAY['HR'::public.d3_app_role, 'MANAGER'::public.d3_app_role, 'MANAGEMENT'::public.d3_app_role])) OR (r.employee_id = ( SELECT public.d4_current_employee_uuid() AS d4_current_employee_uuid)) OR (( SELECT auth.role() AS role) = 'service_role'::text)));


--
-- Name: d4_user_access; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.d4_user_access AS
 SELECT auth.uid() AS auth_user_id,
    public.d4_current_role() AS app_role,
    public.d4_current_employee_uuid() AS employee_id
  WHERE (public.d4_current_employee_uuid() IS NOT NULL);


--
-- Name: d3_idle_logout_policy d3_idle_logout_policy_pkey; Type: CONSTRAINT; Schema: private; Owner: -
--

ALTER TABLE ONLY private.d3_idle_logout_policy
    ADD CONSTRAINT d3_idle_logout_policy_pkey PRIMARY KEY (policy_key);


--
-- Name: d3_idle_sessions d3_idle_sessions_pkey; Type: CONSTRAINT; Schema: private; Owner: -
--

ALTER TABLE ONLY private.d3_idle_sessions
    ADD CONSTRAINT d3_idle_sessions_pkey PRIMARY KEY (session_id);


--
-- Name: d3_work_location_timezones d3_work_location_timezones_pkey; Type: CONSTRAINT; Schema: private; Owner: -
--

ALTER TABLE ONLY private.d3_work_location_timezones
    ADD CONSTRAINT d3_work_location_timezones_pkey PRIMARY KEY (work_location);


--
-- Name: d2_job_openings d2_job_openings_job_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.d2_job_openings
    ADD CONSTRAINT d2_job_openings_job_id_key UNIQUE (job_id);


--
-- Name: d2_job_openings d2_job_openings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.d2_job_openings
    ADD CONSTRAINT d2_job_openings_pkey PRIMARY KEY (id);


--
-- Name: d3_idle_sessions_auth_user_id_idx; Type: INDEX; Schema: private; Owner: -
--

CREATE INDEX d3_idle_sessions_auth_user_id_idx ON private.d3_idle_sessions USING btree (auth_user_id, expires_at);


--
-- Name: d3_idle_sessions_expires_at_idx; Type: INDEX; Schema: private; Owner: -
--

CREATE INDEX d3_idle_sessions_expires_at_idx ON private.d3_idle_sessions USING btree (expires_at);


--
-- Name: d2_job_openings d2_job_openings_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.d2_job_openings
    ADD CONSTRAINT d2_job_openings_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.d1_job_positions(id) ON DELETE CASCADE;


--
--



-- Kolom yang kurang di tabel yang sudah ada
ALTER TABLE public.d3_employee ADD COLUMN IF NOT EXISTS contact_email text;
ALTER TABLE public.d1_report_settings ADD COLUMN IF NOT EXISTS report_types text[] DEFAULT ARRAY['POSITIONS'::text, 'KPI'::text, 'GAP'::text] NOT NULL;
ALTER TABLE public.d1_report_settings ADD COLUMN IF NOT EXISTS export_formats text[] DEFAULT ARRAY['CSV'::text] NOT NULL;

COMMIT;
