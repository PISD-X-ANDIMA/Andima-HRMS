-- Seeder D1 (Manajemen Posisi & Kompetensi): data dummy skor KPI untuk halaman Gap Analysis.
--
-- Mengisi tabel public.d1_kpi_scores_dummy, tabel KHUSUS dummy: aplikasi hanya menampilkannya saat tombol
-- "Show dummy data" dinyalakan di Gap Analysis, dan tidak pernah dicampur dengan skor asli (d1_kpi_scores).
--
-- Isi: 10 pegawai dummy (DUMMY-001 s/d DUMMY-010: trainee, magang, dan pegawai promosi) x skor untuk setiap KPI
-- aktif posisinya x 3 bulan terakhir. Posisi dicari dari kode posisi (job_code), KPI dari d1_kpi_definitions aktif,
-- jadi seeder ini bisa dipakai di database mana pun (lokal / Aiven) tanpa bergantung pada id.
-- Aman dijalankan ulang: skor selalu sama (deterministik) dan baris yang sudah ada diperbarui, tidak dobel.
-- Posisi yang tidak ditemukan atau belum punya KPI dilewati (lihat NOTICE).
--
-- Jalankan:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/seed-d1-dummy.sql
-- Hapus:     psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/unseed-d1-dummy.sql

DO $seed$
DECLARE
  person record;
  pos_id uuid;
  kpi record;
  month_offset int;
  kpi_index int;
  base_score int;
  final_score int;
  inserted int := 0;
  skipped text[] := '{}';
BEGIN
  FOR person IN
    SELECT * FROM (VALUES
      -- employee_ref, nama,            status,       kode posisi, skor dasar, catatan
      ('DUMMY-001', 'Rizky Pratama',   'PROBATION', 'JP003', 90, 'Trainee bulan ke-2'),
      ('DUMMY-002', 'Nadia Putri',     'PROBATION', 'JP008', 80, 'Trainee bulan ke-3'),
      ('DUMMY-003', 'Fajar Ramadhan',  'PROBATION', 'JP018', 68, 'Trainee bulan ke-1; klien aktif baru 6'),
      ('DUMMY-004', 'Salsa Amelia',    'INTERN',    'JP012', 75, 'Magang 3 bulan'),
      ('DUMMY-005', 'Bima Saputra',    'PROBATION', 'JP006', 62, 'Trainee bulan ke-2; petty cash sering telat'),
      ('DUMMY-006', 'Citra Lestari',   'PROBATION', 'JP014', 86, 'Trainee bulan ke-4'),
      ('DUMMY-007', 'Dimas Anggara',   'INTERN',    'JP004', 72, 'Magang 6 bulan'),
      ('DUMMY-008', 'Ayu Wulandari',   'PROBATION', 'JP020', 83, 'Trainee bulan ke-3'),
      ('DUMMY-009', 'Yoga Prasetyo',   'PERMANENT', 'JP007', 88, 'Promosi dari Tax Associate 1'),
      ('DUMMY-010', 'Maya Kartika',    'PERMANENT', 'JP011', 78, 'Promosi dari HR Associate Officer 2')
    ) AS t(employee_ref, employee_name, employment_status, job_code, base, note)
  LOOP
    SELECT p.id INTO pos_id
    FROM public.d1_job_positions p
    WHERE p.job_code = person.job_code
    ORDER BY (p.status_posisi = 'Active') DESC, p.created_at
    LIMIT 1;

    IF pos_id IS NULL THEN
      skipped := skipped || format('%s (posisi %s tidak ada)', person.employee_ref, person.job_code);
      CONTINUE;
    END IF;

    kpi_index := 0;
    FOR kpi IN
      SELECT d.id
      FROM public.d1_kpi_definitions d
      WHERE d.position_id = pos_id AND COALESCE(d.is_active, true) AND d.deleted_at IS NULL
      ORDER BY d.created_at, d.id
    LOOP
      kpi_index := kpi_index + 1;
      FOR month_offset IN 0..2 LOOP
        -- Skor deterministik: skor dasar pegawai, sedikit naik tiap bulan (bulan lama lebih rendah),
        -- ditambah variasi tetap per KPI dari hash (-6..+6), dibatasi 1..100 sesuai CHECK tabel.
        base_score := person.base - month_offset * 3
                      + (abs(hashtext(person.employee_ref || ':' || kpi_index)) % 13) - 6;
        final_score := LEAST(100, GREATEST(1, base_score));

        INSERT INTO public.d1_kpi_scores_dummy (employee_ref, employee_name, employment_status, position_id, kpi_id, score, period, note)
        VALUES (person.employee_ref, person.employee_name, person.employment_status, pos_id, kpi.id, final_score,
                (date_trunc('month', now()) - make_interval(months => month_offset))::date, person.note)
        ON CONFLICT (employee_ref, kpi_id, period) DO UPDATE
          SET employee_name = EXCLUDED.employee_name,
              employment_status = EXCLUDED.employment_status,
              position_id = EXCLUDED.position_id,
              score = EXCLUDED.score,
              note = EXCLUDED.note;
        inserted := inserted + 1;
      END LOOP;
    END LOOP;

    IF kpi_index = 0 THEN
      skipped := skipped || format('%s (posisi %s belum punya KPI aktif)', person.employee_ref, person.job_code);
    END IF;
  END LOOP;

  RAISE NOTICE 'Seeder D1: % skor dummy diisi/diperbarui.', inserted;
  IF array_length(skipped, 1) > 0 THEN
    RAISE NOTICE 'Dilewati: %', array_to_string(skipped, '; ');
  END IF;
END
$seed$;
