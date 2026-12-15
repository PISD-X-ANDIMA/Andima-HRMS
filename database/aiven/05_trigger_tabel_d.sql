-- 05 - Trigger D1-D4 pada tabel D1-D4
-- Dibuat dari database lokal (sumber) untuk melengkapi Aiven. Jalankan sesuai urutan nomor file.
-- Isi: 31 trigger (audit, riwayat tiket, notifikasi, validasi absensi, sinkron D3) dari database lokal.
-- Tidak termasuk 2 trigger milik tim B1 (sync_b1_*) yang fungsinya tidak ada di Aiven.
-- Jalankan SETELAH data (03, dan 04 bila dipakai) supaya pemuatan data tidak memicu audit/notifikasi ganda.

BEGIN;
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
-- Name: d3_employee_directory_hidden d3_audit_directory_visibility_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_audit_directory_visibility_delete AFTER DELETE ON public.d3_employee_directory_hidden FOR EACH ROW EXECUTE FUNCTION private.d3_audit_directory_visibility();


--
-- Name: d3_employee_directory_hidden d3_audit_directory_visibility_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_audit_directory_visibility_insert AFTER INSERT ON public.d3_employee_directory_hidden FOR EACH ROW EXECUTE FUNCTION private.d3_audit_directory_visibility();


--
-- Name: d3_employee_feedback d3_employee_feedback_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_employee_feedback_audit AFTER INSERT OR UPDATE ON public.d3_employee_feedback FOR EACH ROW EXECUTE FUNCTION private.d3_feedback_audit_and_notify();


--
-- Name: d3_employee_feedback d3_employee_feedback_guard_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_employee_feedback_guard_update BEFORE UPDATE ON public.d3_employee_feedback FOR EACH ROW EXECUTE FUNCTION private.d3_feedback_guard_employee_update();


--
-- Name: d3_employee d3_employee_profile_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_employee_profile_audit AFTER INSERT OR DELETE OR UPDATE ON public.d3_employee FOR EACH ROW EXECUTE FUNCTION public.d3_audit_employee_profile();


--
-- Name: d3_employee_reporting d3_employee_reporting_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_employee_reporting_set_updated_at BEFORE UPDATE ON public.d3_employee_reporting FOR EACH ROW EXECUTE FUNCTION public.d3_set_employee_updated_at();


--
-- Name: d3_employee_rewards d3_employee_rewards_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_employee_rewards_audit AFTER INSERT OR UPDATE ON public.d3_employee_rewards FOR EACH ROW EXECUTE FUNCTION private.d3_feedback_audit_and_notify();


--
-- Name: d3_employee d3_employees_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_employees_set_updated_at BEFORE UPDATE ON public.d3_employee FOR EACH ROW EXECUTE FUNCTION public.d3_set_employee_updated_at();


--
-- Name: d3_attendances d3_log_attendance_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_log_attendance_change AFTER INSERT OR UPDATE ON public.d3_attendances FOR EACH ROW EXECUTE FUNCTION public.d3_log_attendance_change();


--
-- Name: d3_attendance_closings d3_log_attendance_closing_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_log_attendance_closing_change AFTER INSERT OR UPDATE OF status ON public.d3_attendance_closings FOR EACH ROW EXECUTE FUNCTION public.d3_log_attendance_closing_change();


--
-- Name: d3_attendance_corrections d3_log_attendance_correction_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_log_attendance_correction_change AFTER INSERT OR UPDATE ON public.d3_attendance_corrections FOR EACH ROW EXECUTE FUNCTION public.d3_log_attendance_correction_change();


--
-- Name: d3_attendance_corrections d3_notify_attendance_correction; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_notify_attendance_correction AFTER INSERT OR UPDATE OF status ON public.d3_attendance_corrections FOR EACH ROW EXECUTE FUNCTION private.d3_notify_attendance_correction();


--
-- Name: d3_employee_audit_log d3_notify_employee_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_notify_employee_audit AFTER INSERT ON public.d3_employee_audit_log FOR EACH ROW EXECUTE FUNCTION private.d3_notify_employee_audit();


--
-- Name: d3_feedback_reward_audit_log d3_notify_feedback_reward_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_notify_feedback_reward_audit AFTER INSERT ON public.d3_feedback_reward_audit_log FOR EACH ROW EXECUTE FUNCTION private.d3_notify_feedback_reward_audit();


--
-- Name: d3_employee_sync_events d3_notify_sync_event; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_notify_sync_event AFTER INSERT ON public.d3_employee_sync_events FOR EACH ROW EXECUTE FUNCTION private.d3_notify_sync_event();


--
-- Name: d3_ticket_history d3_notify_ticket_history; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_notify_ticket_history AFTER INSERT ON public.d3_ticket_history FOR EACH ROW EXECUTE FUNCTION private.d3_notify_ticket_history();


--
-- Name: d3_attendance_closings d3_prevent_overlapping_attendance_closing; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_prevent_overlapping_attendance_closing BEFORE INSERT OR UPDATE OF period_start, period_end, status ON public.d3_attendance_closings FOR EACH ROW EXECUTE FUNCTION public.d3_prevent_overlapping_attendance_closing();


--
-- Name: d3_departments d3_reconcile_b2_employee_sources_after_department_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_reconcile_b2_employee_sources_after_department_change AFTER INSERT OR UPDATE ON public.d3_departments FOR EACH STATEMENT EXECUTE FUNCTION private.d3_reconcile_b2_employee_sources_trigger();


--
-- Name: d3_positions d3_reconcile_b2_employee_sources_after_position_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_reconcile_b2_employee_sources_after_position_change AFTER INSERT OR UPDATE OF department_id ON public.d3_positions FOR EACH STATEMENT EXECUTE FUNCTION private.d3_reconcile_b2_employee_sources_trigger();


--
-- Name: d3_attendances d3_reject_closed_attendance_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_reject_closed_attendance_write BEFORE INSERT OR UPDATE ON public.d3_attendances FOR EACH ROW EXECUTE FUNCTION public.d3_reject_closed_attendance_write();


--
-- Name: d3_attendance_corrections d3_reject_closed_correction_write; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_reject_closed_correction_write BEFORE INSERT OR UPDATE ON public.d3_attendance_corrections FOR EACH ROW EXECUTE FUNCTION public.d3_reject_closed_attendance_write();


--
-- Name: d3_attendance_closings d3_reject_premature_attendance_closing; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_reject_premature_attendance_closing BEFORE INSERT OR UPDATE OF period_start, period_end, status ON public.d3_attendance_closings FOR EACH ROW EXECUTE FUNCTION private.d3_reject_premature_attendance_closing();


--
-- Name: d3_b2_employee_sources d3_sync_access_after_b2_source_link; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_sync_access_after_b2_source_link AFTER INSERT ON public.d3_b2_employee_sources FOR EACH ROW EXECUTE FUNCTION private.d3_sync_access_from_source_trigger();


--
-- Name: d3_ticket_followups d3_ticket_followups_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_ticket_followups_audit AFTER INSERT ON public.d3_ticket_followups FOR EACH ROW EXECUTE FUNCTION private.d3_write_ticket_history();


--
-- Name: d3_tickets d3_tickets_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_tickets_audit AFTER INSERT OR UPDATE OF status, priority, due_at ON public.d3_tickets FOR EACH ROW EXECUTE FUNCTION private.d3_write_ticket_history();


--
-- Name: d3_tickets d3_tickets_protect_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_tickets_protect_update BEFORE UPDATE ON public.d3_tickets FOR EACH ROW EXECUTE FUNCTION private.d3_protect_ticket_update();


--
-- Name: d3_tickets d3_tickets_reporter_snapshot; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_tickets_reporter_snapshot BEFORE INSERT ON public.d3_tickets FOR EACH ROW EXECUTE FUNCTION private.d3_populate_ticket_reporter_snapshot();


--
-- Name: d4_kpi_assessments d4_kpi_assessments_calculate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d4_kpi_assessments_calculate BEFORE INSERT ON public.d4_kpi_assessments FOR EACH ROW EXECUTE FUNCTION public.d4_calculate_kpi_assessment();


--
-- Name: d4_kpi_assessments d4_kpi_assessments_version; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d4_kpi_assessments_version BEFORE INSERT ON public.d4_kpi_assessments FOR EACH ROW EXECUTE FUNCTION public.d4_check_kpi_version();


--
-- Name: d4_kpi_daily_entries d4_kpi_daily_entries_calculate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d4_kpi_daily_entries_calculate BEFORE INSERT ON public.d4_kpi_daily_entries FOR EACH ROW EXECUTE FUNCTION public.d4_calculate_kpi_assessment();


--
-- Name: d4_kpi_daily_entries d4_kpi_daily_entries_version; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d4_kpi_daily_entries_version BEFORE INSERT ON public.d4_kpi_daily_entries FOR EACH ROW EXECUTE FUNCTION public.d4_check_kpi_version();


--
--



COMMIT;
