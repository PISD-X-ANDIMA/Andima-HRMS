-- 06 - Trigger D3 pada tabel bersama b2_register (MID)
-- Dibuat dari database lokal (sumber) untuk melengkapi Aiven. Jalankan sesuai urutan nomor file.
-- PERLU PERSETUJUAN PEMILIK b2_register / MID: trigger ini berjalan setiap kali b2_register diubah oleh aplikasi mana pun.
-- Isi: 3 trigger D3 yang menyinkronkan akun B2 ke data pegawai & hak akses D3 (sama seperti database lokal).
-- Trigger milik tim lain di b2_register (audit, account maintenance, sinkron auth, B1) TIDAK disertakan.
-- Tanpa file ini aplikasi tetap jalan, tetapi akun/perubahan baru di b2_register tidak otomatis masuk ke data pegawai D3.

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
-- Name: b2_register d3_reject_b2_employee_id_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_reject_b2_employee_id_change BEFORE UPDATE OF employee_id ON public.b2_register FOR EACH ROW EXECUTE FUNCTION private.d3_reject_b2_employee_id_change();


--
-- Name: b2_register d3_sync_employee_from_b2_after_eligibility_update; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_sync_employee_from_b2_after_eligibility_update AFTER UPDATE OF is_active, employee_id, full_name, email, phone, position_id, departement_id, created_at, employment_status, registration_status ON public.b2_register FOR EACH ROW EXECUTE FUNCTION private.d3_sync_employee_from_b2_trigger();


--
-- Name: b2_register d3_sync_employee_from_b2_after_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER d3_sync_employee_from_b2_after_insert AFTER INSERT ON public.b2_register FOR EACH ROW EXECUTE FUNCTION private.d3_sync_employee_from_b2_trigger();


--
--



COMMIT;
