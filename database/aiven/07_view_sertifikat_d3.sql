-- View sertifikat karyawan D3 yang dipakai D1 (Gap Analysis, cek persyaratan sertifikasi posisi).
-- Belum ada di Aiven sehingga D1 menampilkan "Sertifikat karyawan dari D3 tidak dapat dibaca".
-- Sama dengan database/schema/04_fungsi_trigger_view.sql. Hanya membuat view (tidak mengubah data).
-- Batalkan: drop view if exists public.view_employee_certifications;

create or replace view public.view_employee_certifications with (security_invoker = true) as
 select id,
    employee_id,
    title,
    issuing_organization,
    issue_date,
    expiry_date,
    credential_id,
    created_at,
        case
            when expiry_date is null then 'VALID'::text
            when expiry_date < current_date then 'EXPIRED'::text
            when expiry_date <= (current_date + '60 days'::interval) then 'EXPIRING'::text
            else 'VALID'::text
        end as status,
    document_url
   from public.d3_employee_certifications ec;
