-- PostgreSQL baseline for a new installation. Existing D4 installations start at 13.
-- Table definitions and keys follow prisma/schema.prisma. Authentication stays in lib/neon/d4-rules.ts.
begin;
set local search_path = public, pg_temp;

create table if not exists public.d4_competency_assessments (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    position_id UUID NOT NULL,
    position_title_snapshot TEXT NOT NULL,
    effective_date DATE NOT NULL,
    context VARCHAR(24) NOT NULL,
    overall_status VARCHAR(32) NOT NULL,
    findings JSONB NOT NULL,
    actor_auth_user_id UUID NOT NULL,
    actor_employee_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    assessed_with TEXT,
    CONSTRAINT d4_competency_assessments_pkey PRIMARY KEY (id),
    CONSTRAINT d4_competency_assessments_position_id_fkey FOREIGN KEY (position_id) REFERENCES public.d3_positions(id),
    CONSTRAINT d4_competency_assessments_id_employee_id_key UNIQUE (id, employee_id),
    CHECK (context in ('current-position','role-change')),
    CHECK (overall_status in ('Terpenuhi','Gap','Bukti Belum Cukup','Belum Ada Persyaratan')),
    CHECK (jsonb_typeof(findings) = 'array'),
    CHECK (length(btrim(assessed_with)) between 1 and 200)
);

create table if not exists public.d4_performance_evaluations (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    position_id UUID NOT NULL,
    position_title_snapshot TEXT NOT NULL,
    period VARCHAR(7) NOT NULL,
    evaluation_date DATE,
    evaluator_name_snapshot TEXT NOT NULL DEFAULT '',
    status VARCHAR(16) NOT NULL,
    review_status VARCHAR(32) NOT NULL,
    overall_score DECIMAL(3,2),
    aspects JSONB NOT NULL DEFAULT '[]',
    general_notes TEXT NOT NULL DEFAULT '',
    evidence_reference TEXT,
    actor_auth_user_id UUID NOT NULL,
    actor_employee_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT d4_performance_evaluations_pkey PRIMARY KEY (id),
    CONSTRAINT d4_performance_evaluations_position_id_fkey FOREIGN KEY (position_id) REFERENCES public.d3_positions(id),
    CONSTRAINT d4_performance_evaluations_id_employee_id_key UNIQUE (id, employee_id),
    CHECK (status in ('draft','completed')),
    CHECK (review_status in ('Needs Review','On Track','Needs Attention')),
    CHECK (overall_score between 1 and 5),
    CHECK (jsonb_typeof(aspects) = 'array'),
    CHECK (status <> 'completed' or (evaluation_date is not null and length(btrim(evaluator_name_snapshot)) > 0 and length(btrim(general_notes)) > 0)),
    CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')
);

create table if not exists public.d4_kpi_catalog_versions (
    source_version TEXT NOT NULL,
    effective_from VARCHAR(7) NOT NULL,
    CONSTRAINT d4_kpi_catalog_versions_pkey PRIMARY KEY (source_version),
    CONSTRAINT d4_kpi_catalog_versions_effective_from_key UNIQUE (effective_from),
    CHECK (effective_from ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')
);

create table if not exists public.d4_kpi_role_catalog (
    role_order INTEGER NOT NULL,
    role_name TEXT NOT NULL,
    indicator_order INTEGER NOT NULL,
    kpi_name TEXT NOT NULL,
    target TEXT,
    weight_percent INTEGER NOT NULL,
    source_version TEXT NOT NULL DEFAULT 'V3.1',
    CONSTRAINT d4_kpi_role_catalog_pkey PRIMARY KEY (source_version,role_order,indicator_order),
    CONSTRAINT d4_kpi_role_catalog_version_role_kpi_key UNIQUE (source_version, role_name, kpi_name),
    CHECK (indicator_order > 0 and weight_percent between 0 and 100),
    CHECK (role_order > 0)
);

create table if not exists public.d4_position_kpi_roles (
    source_version TEXT NOT NULL,
    position_id UUID NOT NULL,
    role_order INTEGER NOT NULL,
    CONSTRAINT d4_position_kpi_roles_pkey PRIMARY KEY (source_version,position_id),
    CONSTRAINT d4_position_kpi_roles_position_id_fkey FOREIGN KEY (position_id) REFERENCES public.d3_positions(id) ON DELETE CASCADE,
    CONSTRAINT d4_position_kpi_roles_source_version_fkey FOREIGN KEY (source_version) REFERENCES public.d4_kpi_catalog_versions(source_version),
    CHECK (role_order > 0)
);

create table if not exists public.d4_kpi_daily_entries (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    entry_date DATE NOT NULL,
    period VARCHAR(7) NOT NULL,
    definition_version TEXT NOT NULL,
    role_order INTEGER NOT NULL,
    role_name TEXT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'completed',
    lines JSONB NOT NULL,
    overall_score DECIMAL(5,2),
    actor_auth_user_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT d4_kpi_daily_entries_pkey PRIMARY KEY (id),
    CHECK (period = to_char(entry_date,'YYYY-MM')),
    CHECK (status = 'completed'),
    CHECK (overall_score between 1 and 100),
    CHECK (role_order > 0),
    CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    CHECK (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) >= 1)
);

create table if not exists public.d4_kpi_assessments (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    role_order INTEGER NOT NULL,
    role_name TEXT NOT NULL,
    period VARCHAR(7) NOT NULL,
    evaluation_date DATE,
    evaluator_name TEXT NOT NULL DEFAULT '',
    status VARCHAR(16) NOT NULL,
    lines JSONB NOT NULL,
    overall_score DECIMAL(5,2),
    general_notes TEXT NOT NULL DEFAULT '',
    actor_auth_user_id UUID NOT NULL,
    actor_employee_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    definition_version TEXT NOT NULL DEFAULT 'V5.1',
    evidence_reference TEXT,
    CONSTRAINT d4_kpi_assessments_pkey PRIMARY KEY (id),
    CONSTRAINT d4_kpi_assessments_id_employee_id_key UNIQUE (id, employee_id),
    CHECK (status in ('draft','completed')),
    CHECK (status <> 'completed' or length(btrim(general_notes)) > 0),
    CHECK (evidence_reference is not null and length(btrim(evidence_reference)) between 1 and 500),
    CHECK (overall_score between 1 and 100),
    CHECK (role_order > 0),
    CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    CHECK (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) >= 1)
);

create table if not exists public.d4_development_needs (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    source_type VARCHAR(24) NOT NULL,
    position_requirement_id UUID,
    competency_assessment_id UUID,
    performance_evaluation_id UUID,
    objective TEXT NOT NULL,
    priority VARCHAR(8) NOT NULL,
    actor_auth_user_id UUID NOT NULL,
    actor_employee_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    kpi_assessment_id UUID,
    method TEXT,
    pic TEXT,
    CONSTRAINT d4_development_needs_pkey PRIMARY KEY (id),
    CONSTRAINT d4_development_needs_competency_assessment_id_employee_id_fkey FOREIGN KEY (competency_assessment_id, employee_id) REFERENCES public.d4_competency_assessments(id, employee_id) ON DELETE CASCADE,
    CONSTRAINT d4_development_needs_kpi_assessment_fkey FOREIGN KEY (kpi_assessment_id, employee_id) REFERENCES public.d4_kpi_assessments(id, employee_id),
    CONSTRAINT d4_development_needs_performance_evaluation_id_employee_id_fkey FOREIGN KEY (performance_evaluation_id, employee_id) REFERENCES public.d4_performance_evaluations(id, employee_id),
    CONSTRAINT d4_development_needs_id_employee_id_key UNIQUE (id, employee_id),
    CHECK (priority in ('Low','Medium','High')),
    CHECK (length(btrim(objective)) > 0),
    CHECK (num_nonnulls(position_requirement_id,competency_assessment_id,performance_evaluation_id,kpi_assessment_id) = 1),
    CHECK ((source_type = 'competency_gap' and position_requirement_id is not null)
        or (source_type = 'role_change' and competency_assessment_id is not null)
        or (source_type = 'performance_context' and coalesce(kpi_assessment_id, performance_evaluation_id) is not null))
);

create table if not exists public.d4_development_need_versions (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    development_need_id UUID NOT NULL,
    revision INTEGER NOT NULL,
    status VARCHAR(16) NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    actor_auth_user_id UUID NOT NULL,
    actor_employee_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    priority VARCHAR(8),
    method TEXT,
    pic TEXT,
    reassessment VARCHAR(20),
    CONSTRAINT d4_development_need_versions_pkey PRIMARY KEY (id),
    CONSTRAINT d4_development_need_versions_development_need_id_fkey FOREIGN KEY (development_need_id) REFERENCES public.d4_development_needs(id) ON DELETE CASCADE,
    CONSTRAINT d4_development_need_versions_development_need_id_revision_key UNIQUE (development_need_id, revision),
    CHECK (revision >= 1),
    CHECK (status in ('Identified','Planned','In Progress','Completed')),
    CHECK (priority in ('Low','Medium','High')),
    CHECK (length(method) <= 120 and length(pic) <= 120),
    CHECK (reassessment is null or (reassessment = 'Retraining' and status = 'Planned') or (reassessment = 'Meets requirement' and status = 'Completed'))
);

create table if not exists public.d4_training_records (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    development_need_id UUID NOT NULL,
    activity TEXT NOT NULL,
    activity_date DATE NOT NULL,
    actor_auth_user_id UUID NOT NULL,
    actor_employee_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT d4_training_records_pkey PRIMARY KEY (id),
    CONSTRAINT d4_training_records_development_need_id_employee_id_fkey FOREIGN KEY (development_need_id, employee_id) REFERENCES public.d4_development_needs(id, employee_id) ON DELETE CASCADE,
    CHECK (length(btrim(activity)) > 0)
);

create table if not exists public.d4_training_versions (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    training_id UUID NOT NULL,
    revision INTEGER NOT NULL,
    status VARCHAR(16) NOT NULL,
    result TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    actor_auth_user_id UUID NOT NULL,
    actor_employee_id UUID NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    follow_up VARCHAR(16),
    CONSTRAINT d4_training_versions_pkey PRIMARY KEY (id),
    CONSTRAINT d4_training_versions_training_id_fkey FOREIGN KEY (training_id) REFERENCES public.d4_training_records(id) ON DELETE CASCADE,
    CONSTRAINT d4_training_versions_training_id_revision_key UNIQUE (training_id, revision),
    CHECK (revision >= 1),
    CHECK (status in ('Planned','In Progress','Completed','Cancelled')),
    CHECK (status <> 'Completed' or length(btrim(result)) > 0),
    CHECK (follow_up is null or (follow_up in ('Retraining','Other follow-up') and status = 'Completed' and result = 'Not Passed')),
    CHECK (follow_up is distinct from 'Other follow-up' or length(btrim(notes)) > 0)
);

create index if not exists d4_competency_employee_date_idx on public.d4_competency_assessments(employee_id, effective_date DESC, created_at DESC);
create index if not exists d4_development_versions_need_idx on public.d4_development_need_versions(development_need_id, revision DESC);
create index if not exists d4_development_needs_assessment_idx on public.d4_development_needs(competency_assessment_id) WHERE (competency_assessment_id IS NOT NULL);
create index if not exists d4_development_needs_employee_idx on public.d4_development_needs(employee_id, created_at DESC);
create index if not exists d4_development_needs_evaluation_idx on public.d4_development_needs(performance_evaluation_id) WHERE (performance_evaluation_id IS NOT NULL);
create index if not exists d4_development_needs_kpi_assessment_idx on public.d4_development_needs(kpi_assessment_id) WHERE (kpi_assessment_id IS NOT NULL);
create index if not exists d4_development_needs_requirement_idx on public.d4_development_needs(position_requirement_id) WHERE (position_requirement_id IS NOT NULL);
create index if not exists d4_kpi_assessments_employee_period_idx on public.d4_kpi_assessments(employee_id, period, created_at DESC);
create index if not exists d4_kpi_daily_entries_employee_period_idx on public.d4_kpi_daily_entries(employee_id, period, entry_date, created_at DESC);
create index if not exists d4_performance_employee_period_idx on public.d4_performance_evaluations(employee_id, period, created_at DESC);
create index if not exists d4_training_records_employee_idx on public.d4_training_records(employee_id, activity_date DESC);
create index if not exists d4_training_records_need_idx on public.d4_training_records(development_need_id);
create index if not exists d4_training_versions_training_idx on public.d4_training_versions(training_id, revision DESC);

-- The shared position_requirements table is optional on Neon. Do not create it on behalf of D1.
do $$
begin
  if to_regclass('public.position_requirements') is not null and not exists (
    select 1 from pg_constraint where conrelid = 'public.d4_development_needs'::regclass
      and conname = 'd4_development_needs_position_requirement_id_fkey'
  ) then
    alter table public.d4_development_needs add constraint d4_development_needs_position_requirement_id_fkey
      foreign key (position_requirement_id) references public.position_requirements(id);
  end if;
end $$;

-- From the D4 V5.1 workbook migration (20260929150000) and the V6 scale (20261017130000).
insert into public.d4_kpi_catalog_versions (source_version, effective_from) values ('V5.1', '2000-01') on conflict do nothing;

insert into public.d4_kpi_role_catalog (role_order,role_name,indicator_order,kpi_name,target,weight_percent,source_version) values
  (1,'Vice President / CEO',1,'Pencapaian Target Laba Bersih Perusahaan',null,25,'V5.1'),
  (1,'Vice President / CEO',2,'Pertumbuhan Pendapatan (Revenue Growth) YoY',null,25,'V5.1'),
  (1,'Vice President / CEO',3,'Ekspansi Layanan & Strategi Kemitraan',null,20,'V5.1'),
  (1,'Vice President / CEO',4,'Tingkat Retensi Karyawan Kunci',null,15,'V5.1'),
  (1,'Vice President / CEO',5,'Kepatuhan Hukum & Manajemen Risiko',null,15,'V5.1'),
  (2,'Director',1,'Pencapaian Target Pendapatan Operasional',null,25,'V5.1'),
  (2,'Director',2,'Eksekusi Rencana Strategis Perusahaan',null,20,'V5.1'),
  (2,'Director',3,'Efisiensi Biaya Operasional Keseluruhan',null,20,'V5.1'),
  (2,'Director',4,'Indeks Kepuasan Klien / Customer Satisfaction Score',null,20,'V5.1'),
  (2,'Director',5,'Pengembangan Inovasi Layanan Baru',null,15,'V5.1'),
  (3,'Operations Director',1,'Persentase Pengiriman Tepat Waktu (On-Time Delivery)',null,25,'V5.1'),
  (3,'Operations Director',2,'Zero Fatal Customs/Regulatory Penalty',null,25,'V5.1'),
  (3,'Operations Director',3,'Optimalisasi Kapasitas Handling & Vendor',null,20,'V5.1'),
  (3,'Operations Director',4,'SLA Resolusi Komplain Operasional',null,15,'V5.1'),
  (3,'Operations Director',5,'Indeks Produktivitas & Workload Balance Tim Operasional',null,15,'V5.1'),
  (4,'Branch Manager',1,'Pencapaian Target Revenue Cabang',null,25,'V5.1'),
  (4,'Branch Manager',2,'Pertumbuhan Klien Baru di Cabang',null,20,'V5.1'),
  (4,'Branch Manager',3,'Efisiensi Biaya Operasional Cabang',null,20,'V5.1'),
  (4,'Branch Manager',4,'SLA Waktu Handling Operasional Cabang',null,20,'V5.1'),
  (4,'Branch Manager',5,'Tingkat Retensi Karyawan Cabang',null,15,'V5.1'),
  (5,'Customs Clearance & PPJK',1,'Kecepatan Proses Customs Clearance (PIB/PEB)',null,30,'V5.1'),
  (5,'Customs Clearance & PPJK',2,'Akurasi Dokumen & Zero Nota Pembetulan',null,25,'V5.1'),
  (5,'Customs Clearance & PPJK',3,'Kepatuhan Update Regulasi Bea Cukai',null,15,'V5.1'),
  (5,'Customs Clearance & PPJK',4,'Kelancaran Koordinasi Lapangan',null,15,'V5.1'),
  (5,'Customs Clearance & PPJK',5,'Efektivitas Penanganan Jalur Merah',null,15,'V5.1'),
  (6,'Airfreight / Seafreight Ops Staff',1,'Akurasi Booking Space Maskapai/Pelayaran',null,25,'V5.1'),
  (6,'Airfreight / Seafreight Ops Staff',2,'Ketepatan Waktu Penerbitan Dokumen (AWB/BL)',null,25,'V5.1'),
  (6,'Airfreight / Seafreight Ops Staff',3,'Keberhasilan Konsolidasi Kargo',null,20,'V5.1'),
  (6,'Airfreight / Seafreight Ops Staff',4,'Zero Claim/Damage pada Kargo',null,15,'V5.1'),
  (6,'Airfreight / Seafreight Ops Staff',5,'Update Status Shipment Tepat Waktu ke Klien',null,15,'V5.1'),
  (7,'Warehousing / Logistics Staff',1,'Akurasi Inventory Gudang',null,25,'V5.1'),
  (7,'Warehousing / Logistics Staff',2,'Ketepatan Waktu Proses Inbound/Outbound',null,25,'V5.1'),
  (7,'Warehousing / Logistics Staff',3,'Zero Safety Incident di Gudang',null,20,'V5.1'),
  (7,'Warehousing / Logistics Staff',4,'Kepatuhan Penanganan Dangerous Goods',null,15,'V5.1'),
  (7,'Warehousing / Logistics Staff',5,'Utilisasi Ruang Gudang',null,15,'V5.1'),
  (8,'Implant Staff (EDI & Manifest Input)',1,'Akurasi Input Data Sistem Bea Cukai',null,35,'V5.1'),
  (8,'Implant Staff (EDI & Manifest Input)',2,'Lead Time Input Data per Job',null,25,'V5.1'),
  (8,'Implant Staff (EDI & Manifest Input)',3,'Kehadiran & Disiplin Kerja di Lokasi Klien',null,20,'V5.1'),
  (8,'Implant Staff (EDI & Manifest Input)',4,'Meminimalkan Delay Akibat Salah Input',null,10,'V5.1'),
  (8,'Implant Staff (EDI & Manifest Input)',5,'Komunikasi Cepat dengan Tim Utama',null,10,'V5.1'),
  (9,'Sales & Marketing',1,'Pencapaian Target Volume Penjualan',null,35,'V5.1'),
  (9,'Sales & Marketing',2,'Akuisisi Klien Baru',null,25,'V5.1'),
  (9,'Sales & Marketing',3,'Akurasi Pemberian Quotation/Penawaran Harga',null,15,'V5.1'),
  (9,'Sales & Marketing',4,'Win Rate dari Total Quotation',null,15,'V5.1'),
  (9,'Sales & Marketing',5,'Kualitas Serah Terima Order ke Operasional',null,10,'V5.1'),
  (10,'Finance & Administration',1,'Kecepatan Penerbitan Invoice (SLA < 24 jam)',null,25,'V5.1'),
  (10,'Finance & Administration',2,'Akurasi Pembukuan Sistem & Krishand GL',null,25,'V5.1'),
  (10,'Finance & Administration',3,'Ketepatan Waktu Pembayaran & Reimbursement',null,20,'V5.1'),
  (10,'Finance & Administration',4,'Efektivitas Collection/Penagihan Piutang',null,15,'V5.1'),
  (10,'Finance & Administration',5,'Kerapian Arsip Keuangan & Kepatuhan Pajak',null,15,'V5.1')
on conflict do nothing;

insert into public.d4_position_kpi_roles (source_version, position_id, role_order)
select 'V5.1', p.id, m.role_order
from (values
    ('POS-LOG', 6), ('POS-HR', 10), ('FAT-BIL', 10), ('COM-SLS', 9), ('COM-SA', 9), ('DIR-FAT', 10), ('FAT-ACC-MGR', 10), ('DEMO-D3-HR', 10),
    ('DEMO-D4-POS-01', 1), ('DEMO-D4-POS-02', 2), ('DEMO-D4-POS-03', 3), ('DEMO-D4-POS-04', 4), ('DEMO-D4-POS-05', 5),
    ('DEMO-D4-POS-06', 6), ('DEMO-D4-POS-07', 7), ('DEMO-D4-POS-08', 8), ('DEMO-D4-POS-09', 9), ('DEMO-D4-POS-10', 10)
  ) as m(code, role_order)
join public.d3_positions p on p.code = m.code
on conflict do nothing;

insert into public.d4_kpi_catalog_versions (source_version, effective_from)
values ('V6', '2026-11')
on conflict do nothing;

insert into public.d4_kpi_role_catalog (role_order, role_name, indicator_order, kpi_name, target, weight_percent, source_version)
select role_order, role_name, indicator_order, kpi_name, '85', weight_percent, 'V6'
from public.d4_kpi_role_catalog
where source_version = 'V5.1'
on conflict do nothing;

-- Only mappings whose position still exists in D3: five of the thirteen V5.1 mappings point at positions that were
-- removed from D3 and would break the foreign key. They are left as they are in V5.1.
insert into public.d4_position_kpi_roles (source_version, position_id, role_order)
select 'V6', r.position_id, r.role_order
from public.d4_position_kpi_roles r
where r.source_version = 'V5.1'
  and exists (select 1 from public.d3_positions p where p.id = r.position_id)
on conflict do nothing;

insert into public.d4_position_kpi_roles (source_version, position_id, role_order)
select v.source_version, p.id, 2
from public.d3_positions p
cross join public.d4_kpi_catalog_versions v
where p.code in ('DIR-FAT', 'DIR-GEN')
  and v.source_version in ('V5.1', 'V6')
  and exists (select 1 from public.d4_kpi_role_catalog c where c.source_version = v.source_version and c.role_order = 2)
on conflict do nothing;

commit;
