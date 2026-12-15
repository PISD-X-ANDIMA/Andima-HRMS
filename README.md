# ANDIMA HRMS — Gabungan Modul D1–D4

Aplikasi **Human Resource Management System (HRMS)** untuk **PT. Andima Transportindo**. Empat modul squad digabung menjadi satu aplikasi **Next.js 16 (App Router)** dengan satu database **PostgreSQL** (saat ini di **Aiven**), satu login, satu sidebar/navbar, satu bahasa (EN/ID), dan satu lonceng notifikasi.

| Modul | Isi | Halaman utama |
| --- | --- | --- |
| **D1 — Manajemen Posisi & Kompetensi** | Departemen, posisi jabatan, requirement & sertifikasi posisi, definisi KPI, Gap Analysis, laporan & ekspor (CSV/Excel/PDF + email terjadwal), log aktivitas | `/manajemen-posisi-dan-kompetensi/*` |
| **D2 — Recruitment Pipeline** | Portal lowongan publik, form pendaftaran pelamar, kanban kandidat, Fit & Proper, buka/tutup lowongan, email kandidat, integrasi MID | `/jobs`, `/registration-form`, `/kanban`, `/fit-proper`, `/job-openings` |
| **D3 — Manajemen Karyawan** | Direktori & profil pegawai, registrasi & presensi biometrik wajah, riwayat & koreksi presensi, presensi & produktivitas, feedback & reward, laporan & tiket karyawan | `/employees`, `/biometric-enrollment`, `/face-biometric-attendance`, `/attendance`, `/attendance-productivity`, `/feedback-reward`, `/employee-report-ticket` |
| **D4 — Performance & Training** | People Dashboard, Performance Review, KPI bulanan & Daily KPI, Competency Gap, Development Requirement, Training Tracking, profil | `/dashboard`, `/performance`, `/kpi`, `/daily-kpi`, `/competency`, `/development`, `/training`, `/profile` |

Alur pengguna: **`/login` → landing page (`/`) → fitur sesuai role** (lihat [bagian 6](#6-role--hak-akses)).

---

## Daftar Isi

1. [Arsitektur Singkat](#1-arsitektur-singkat)
2. [Kebutuhan Software](#2-kebutuhan-software)
3. [Menjalankan di Komputer Lokal](#3-menjalankan-di-komputer-lokal)
4. [Environment Variables](#4-environment-variables)
5. [Database](#5-database)
6. [Role & Hak Akses](#6-role--hak-akses)
7. [Script NPM & Pengujian](#7-script-npm--pengujian)
8. [CI GitHub Actions](#8-ci-github-actions)
9. [Deploy ke Vercel](#9-deploy-ke-vercel)
10. [Deploy ke Server Sendiri (Nginx + PM2)](#10-deploy-ke-server-sendiri-nginx--pm2)
11. [Struktur Folder](#11-struktur-folder)
12. [Alur Kerja Git Tim](#12-alur-kerja-git-tim)
13. [Troubleshooting](#13-troubleshooting)

---

## 1. Arsitektur Singkat

```text
Browser
  │
  ▼
proxy.ts  (Next.js 16 "proxy", pengganti middleware)
  │  • cek sesi login + logout otomatis (idle) D3
  │  • tolak halaman/API khusus HR & Manager (lib/access-rules.ts)
  │  • D1: rate limit, CSRF, CSP ber-nonce (utils/d1Security.ts)
  ▼
Next.js App Router
  ├── Halaman D1–D4 (app/…)
  ├── API modul: /api/d1/*, /api/squad-d2/*, /api/d4/*, /api/v1/integrations/mid/metrics
  └── /api/db/*  ── lapisan database bersama (lib/db/)
        • meniru API Supabase: PostgREST (/rest/v1), Auth/GoTrue (/auth/v1), Storage (/storage/v1)
        • aturan baris D3 & D4 ditegakkan di sini (lib/db/postgrest.ts, ported-functions.ts, d4-rules.ts)
  │
  ▼
PostgreSQL (Aiven)  ◀── juga dipakai langsung oleh Prisma (lib/db/prisma.ts) dan SQL D2 (getDbSql)
```

Hal penting yang perlu dipahami:

- **Kode lama memakai `supabase-js`, tetapi tidak ada Supabase.** Semua panggilan `supabase-js` diarahkan ke alamat buatan `http://db.local/api/db` dan dilayani aplikasi ini sendiri di `/api/db` ([`lib/db/handler.ts`](lib/db/handler.ts)). Di server, `fetch` ke alamat itu dicegat tanpa lewat jaringan ([`instrumentation.ts`](instrumentation.ts), [`lib/db/server-fetch.ts`](lib/db/server-fetch.ts)).
- **Satu koneksi database** untuk semua modul: pool `pg` di [`lib/db/pool.ts`](lib/db/pool.ts). Prisma ([`lib/db/prisma.ts`](lib/db/prisma.ts)) dan SQL mentah D2 memakai pool yang sama, jadi SSL/CA cukup diatur sekali.
- **Login** memakai tabel bersama `b2_register` (milik MID). Token login berupa JWT yang ditandatangani `AUTH_SECRET`, disimpan di cookie `sb-neon-auth-token` ([`lib/db/auth.ts`](lib/db/auth.ts)). Password lama berupa teks biasa, akun baru di-hash bcrypt (`pgcrypto`).
- **Logout otomatis (idle)** dari D3 berlaku di semua halaman: sesi berakhir setelah 30 menit tanpa aktivitas (diatur tabel `private.d3_idle_logout_policy`). Akun yang pegawainya belum punya **lokasi kerja** di D3 tidak bisa masuk (pesan *Work location is not configured*).
- **Bahasa EN/ID** satu untuk semua modul, disimpan di cookie `andima-hrms-language` (default English, [`lib/language.ts`](lib/language.ts)).
- **Satu lonceng notifikasi** di navbar menggabungkan notifikasi tiket D3, Feedback & Reward D3, dan pengingat D4 ([`components/notifications/`](components/notifications)).
- **Pagination** semua tabel memakai komponen yang sama ([`components/ui/PageCapsule.tsx`](components/ui/PageCapsule.tsx), [`components/ui/PaginationInfo.tsx`](components/ui/PaginationInfo.tsx)).

---

## 2. Kebutuhan Software

| Komponen | Versi | Keterangan |
| --- | --- | --- |
| Node.js | **20.x atau 22.x** (dikembangkan di 22.22.1; CI memakai 20 dan 22) | Runtime Next.js |
| npm | ≥ 10 | Memakai `package-lock.json` (`npm ci`) |
| Next.js | `^16.4.6` (App Router + Turbopack) | Framework |
| React | `19.2.8` | UI |
| TypeScript | `^5` | Type checking |
| Tailwind CSS | `^4` | Styling |
| Prisma | `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) | ORM, 57 model + 3 enum di [`prisma/schema.prisma`](prisma/schema.prisma) |
| PostgreSQL | **17/18** (Aiven: 18.7; minimal 16) | Database |
| `psql` / `pg_dump` | ≥ 16 | Menjalankan file SQL dari terminal |
| Docker | opsional | Hanya untuk tes pgTAP D3 (`npm run test:rls:d3`, `test:session-idle`) |

Dependensi penting lain: `pg`, `@supabase/supabase-js` + `@supabase/ssr` (klien menuju `/api/db`), `@vladmandic/human` (pengenalan wajah D3, berjalan di browser lewat WebGL), `@aws-sdk/client-s3` (file D2), `nodemailer` (email), `jspdf` + `jspdf-autotable` + `xlsx` (ekspor laporan), `lucide-react`, `sweetalert2`.

> **Catatan disk:** jangan menaruh proyek di partisi NTFS/exFAT. `node_modules` dan cache `.next` berisi ribuan file kecil yang mudah rusak di sana (lihat [Troubleshooting](#13-troubleshooting)).

---

## 3. Menjalankan di Komputer Lokal

```bash
git clone https://github.com/PISD-X-ANDIMA/Andima-HRMS.git hrms-gabungan
cd hrms-gabungan
npm ci                      # otomatis menjalankan "prisma generate" (postinstall)
cp .env.example .env.local  # lalu isi nilainya, lihat bagian 4
npm run dev                 # http://localhost:3000
```

Untuk database Aiven, simpan juga sertifikat CA dari console Aiven sebagai `ca.pem` di folder proyek (lihat [5.1](#51-menghubungkan-ke-aiven)). File `.env.local` dan `*.pem` sudah diabaikan git.

Mode production di lokal:

```bash
npm run build
npm run start               # http://localhost:3000 (ubah port: npm run start -- -p 3124)
```

---

## 4. Environment Variables

Template lengkap ada di [`.env.example`](.env.example). Lokal → `.env.local`; Vercel → *Settings → Environment Variables*.

### Wajib

| Variabel | Contoh | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://avnadmin:PASSWORD@pg-xxxx.aivencloud.com:PORT/defaultdb?sslmode=require` | Koneksi PostgreSQL. Lokal tanpa SSL: tambahkan `?sslmode=disable`. |
| `DATABASE_CA_CERT_PATH` | `ca.pem` | **Lokal/server:** path ke sertifikat CA Aiven (relatif ke folder proyek). |
| `DATABASE_CA_CERT` | isi lengkap `ca.pem` | **Vercel:** isi sertifikatnya (dari `-----BEGIN CERTIFICATE-----` s/d `-----END CERTIFICATE-----`). Pakai salah satu: `…_PATH` atau ini. |
| `AUTH_SECRET` | 48 byte acak | Kunci tanda tangan token login. Buat: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `NEXT_PUBLIC_SUPABASE_URL` | `http://db.local/api/db` | Alamat buatan untuk `supabase-js`. **Jangan** diisi URL Supabase. (Nilai lama `http://neon.local/api/neon` masih dikenali.) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `neon-public` | Kunci publik lapisan `/api/db` (bukan rahasia). |
| `SUPABASE_SERVICE_ROLE_KEY` | string acak rahasia | Kunci server untuk API D1 & D2. Jangan diberi awalan `NEXT_PUBLIC_`. |

### Sesuai fitur

| Variabel | Dipakai untuk |
| --- | --- |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email laporan D1 dan email kandidat D2 (`nodemailer`). |
| `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Penyimpanan CV & sertifikat pelamar D2 di S3/R2. |
| `STORAGE_BUCKET` (default `d2-applicant-resumes`), `STORAGE_BUCKET_CERTIFICATES` (default `d2-certificates`) | Nama bucket D2. |
| `STORAGE_DIR` (default `.neon-storage`) | Folder lokal untuk file yang diunggah lewat `/api/db/storage` (lampiran tiket, sampel wajah D3). Harus bisa ditulis proses Node. |
| `PUBLIC_BUCKETS` | Daftar bucket yang boleh dibaca tanpa login (dipisah koma). |
| `DB_POOL_MAX` | Jumlah maksimal koneksi database per server. Default **3 di Vercel**, 10 di server biasa. Turunkan bila slot koneksi Aiven sering penuh. |
| `MID_INTEGRATION_API_KEY` | API key endpoint integrasi MID `/api/v1/integrations/mid/metrics` (juga menerima `MID_API_KEY` / `INTEGRATION_API_KEY`). |
| `NEXT_PUBLIC_D4_DATA_MODE=fixture`, `NEXT_PUBLIC_D4_FIXTURE_ROLE`, `…_ROWS`, `…_ALERTS` | **Hanya** untuk pratinjau D4 dengan data contoh di `next dev`. Jangan diisi di production. |

Nama env lama `NEON_STORAGE_DIR`, `NEON_STORAGE_BUCKET`, `NEON_STORAGE_BUCKET_CERTIFICATES`, dan `NEON_PUBLIC_BUCKETS` masih dibaca sebagai cadangan, tetapi sebaiknya diganti ke nama baru.

---

## 5. Database

Semua modul memakai **satu database PostgreSQL bersama** (tabel berawalan `d1_`, `d2_`, `d3_`, `d4_`, plus tabel milik tim lain seperti `b2_register` dan `position_requirements`). Tabel D milik squad masing-masing; **tabel bersama (`b2_register` dll.) jangan diubah tanpa izin pemiliknya (MID)**.

### 5.1 Menghubungkan ke Aiven

1. Di console Aiven, buka service PostgreSQL → **Overview**.
2. Salin **Service URI** ke `DATABASE_URL` (diakhiri `?sslmode=require`).
3. Unduh **CA certificate**, simpan sebagai `ca.pem` di folder proyek, isi `DATABASE_CA_CERT_PATH=ca.pem`.
4. **Allowed IP addresses**: izinkan IP server/laptop; untuk Vercel biarkan `0.0.0.0/0` (koneksi tetap wajib SSL + password).

[`lib/db/pool.ts`](lib/db/pool.ts) membuang `sslmode` dari URL dan mengatur SSL dari kode: sertifikat dan nama host **selalu diverifikasi** (setara `verify-full`), memakai CA dari `DATABASE_CA_CERT` / `DATABASE_CA_CERT_PATH`, atau CA bawaan Node bila keduanya kosong (cukup untuk Neon). `?sslmode=disable` mematikan SSL untuk PostgreSQL lokal.

Uji koneksi:

```bash
PGSSLMODE=verify-full PGSSLROOTCERT=ca.pem psql "SERVICE_URI_AIVEN" -c "select current_database(), version();"
```

### 5.2 Melengkapi database Aiven yang sudah ada — `database/aiven/`

Database Aiven tim sudah berisi tabel D1–D4, tetapi tanpa fungsi, trigger, default, dan constraint. File di [`database/aiven/`](database/aiven) melengkapinya (dibuat dari database lokal yang benar). **Status 15 Des 2026: 01, 02, 03, dan 05 sudah dijalankan di Aiven.**

| File | Isi | Wajib? |
| --- | --- | --- |
| `01_struktur_d1_d4.sql` | ekstensi `pgcrypto`/`uuid-ossp` + fungsi `crypt` (login), schema `private` & `auth` (fungsi saja), 81 fungsi D, tabel/view D yang kurang, 3 kolom baru | ✅ |
| `02_lengkapi_tabel_lama.sql` | default, NOT NULL, identity, unique, check & foreign key (`NOT VALID`), index untuk tabel D yang sudah ada | ✅ |
| `03_data_tabel_baru.sql` | data `d2_job_openings` & pengaturan idle D3 *(diabaikan git)* | ✅ |
| `04_data_sinkron_opsional.sql` | menambah baris data lama dari lokal yang belum ada di Aiven *(diabaikan git, berisi data pegawai)* | opsional |
| `05_trigger_tabel_d.sql` | 31 trigger tabel D (audit, riwayat tiket, notifikasi, validasi presensi) | ✅ |
| `06_trigger_b2_register.sql` | 3 trigger D3 pada `b2_register` (sinkron akun baru → pegawai D3) | **butuh izin MID** |
| `00_BATALKAN_01_02_03_05.sql` | membatalkan 01, 02, 03, 05 (kembali ke kondisi awal Aiven) | darurat |

Jalankan berurutan dari terminal (setiap file satu transaksi; gagal = dibatalkan):

```bash
PGSSLMODE=verify-full PGSSLROOTCERT=ca.pem psql "SERVICE_URI_AIVEN" -v ON_ERROR_STOP=1 -f database/aiven/01_struktur_d1_d4.sql
```

**SQL editor Aiven** membatasi 10 query per eksekusi. Pakai versi di [`database/aiven/editor-aiven/`](database/aiven/editor-aiven): setiap file hanya satu perintah (isi dikodekan base64), tinggal salin seluruh isi file lalu **Run**. File 04 dipecah menjadi 8 bagian.

### 5.3 Database baru dari nol — `database/schema/`

Untuk PostgreSQL kosong (lokal/staging), jalankan berurutan:

```bash
for f in 01_tabel 03_relasi_index 04_fungsi_trigger_view 05_b2_register 08_d3_feedback_audit \
         09_d3_sync_concurrency 10_d3_attendance_and_ticket_guards 11_d2_job_openings \
         12_d4_tables 13_d4_rules_views; do
  psql -X "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "database/schema/$f.sql"
done
```

- `06_relasi_ke_b2_register.sql` dan `07_trigger_di_b2_register.sql` **opsional** (menyentuh `b2_register` milik MID). Tanpa keduanya aplikasi tetap jalan karena relasi ditangani di [`lib/db/schema.ts`](lib/db/schema.ts).
- **Jangan jalankan `90_ditunda_auth.sql`.** File itu butuh `auth.uid()`/`auth.users` Supabase. Isinya dipakai sebagai sumber generator aturan D3 (lihat 5.5).
- `supabase/migrations*` adalah **riwayat** migrasi Supabase lama; skrip awalnya butuh `auth.users`, jadi tidak untuk PostgreSQL biasa.
- `12_d4_tables.sql` dan `13_d4_rules_views.sql` butuh tabel bersama `b2_register`, `d1_job_positions`, `d1_kpi_definitions`, `d3_positions`, `d3_d1_position_mappings`. Detail D4: [`docs/d4/README.md`](docs/d4/README.md) dan [`docs/d4/MIGRATION-RUNBOOK-D4.md`](docs/d4/MIGRATION-RUNBOOK-D4.md).

### 5.4 Prisma

```bash
npm run generate:prisma     # setelah prisma/schema.prisma berubah (otomatis saat npm ci)
npx prisma validate
npx prisma studio           # melihat isi tabel
```

`prisma.config.ts` membaca `DATABASE_URL` dari environment atau `.env.local`. Di aplikasi, Prisma Client memakai pool `pg` bersama, jadi otomatis ikut pengaturan SSL Aiven.

### 5.5 Aturan baris D3 (`generate:d3-rules`)

Aturan akses baris D3 (HR semua, Manager diri + bawahan, Employee diri sendiri) aslinya berupa RLS Supabase. Generator [`scripts/generate-d3-rules.mjs`](scripts/generate-d3-rules.mjs) mengubah `database/schema/90_ditunda_auth.sql` menjadi [`lib/db/ported-functions.ts`](lib/db/ported-functions.ts) (fungsi sementara `pg_temp` + aturan per tabel yang ditegakkan `/api/db`). Jalankan ulang bila aturan D3 berubah:

```bash
npm run generate:d3-rules
```

Aturan D4 ada di [`lib/db/d4-rules.ts`](lib/db/d4-rules.ts) (ditulis tangan).

### 5.6 Data dummy (seeder)

| Script | Isi | Hapus |
| --- | --- | --- |
| [`scripts/seed-d1-dummy.sql`](scripts/seed-d1-dummy.sql) | 10 pegawai dummy (`DUMMY-001`…`010`) × KPI aktif posisinya × 3 bulan terakhir, di tabel khusus `d1_kpi_scores_dummy`. Tampil hanya saat tombol **Show dummy data** di Gap Analysis dinyalakan. Aman dijalankan ulang. | [`scripts/unseed-d1-dummy.sql`](scripts/unseed-d1-dummy.sql) |
| [`scripts/seed-d3-profile-demo.sql`](scripts/seed-d3-profile-demo.sql) | Data demo profil pegawai D3 (sertifikat, presensi, reward) untuk `HCC-HR-MGR-003`. | — |

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/seed-d1-dummy.sql
```

Versi satu-perintah untuk SQL editor Aiven: `database/aiven/editor-aiven/seed-d1-dummy.sql` dan `unseed-d1-dummy.sql`.

---

## 6. Role & Hak Akses

Role dasar diambil dari **`b2_register.app_role`** (`HR`, `MANAGER`, `EMPLOYEE`). Aturan pusat: [`lib/access-rules.ts`](lib/access-rules.ts), ditegakkan di `proxy.ts` (halaman & API) dan sidebar.

| Modul | Siapa yang bisa membuka | Aturan di dalam modul |
| --- | --- | --- |
| **D1** | HR & Manager | Manager: tambah, ubah, hapus (soft delete), pulihkan. HR: tambah & ubah. Lainnya baca saja ([`utils/d1AccessRules.ts`](utils/d1AccessRules.ts)). |
| **D2** | HR & Manager (portal `/jobs` & `/registration-form` publik) | **HR Manager** (jabatan `HCC-HR-MGR`) satu-satunya yang memutuskan Lolos/Tolak Fit & Proper; staf HR/Manager lain = HR Recruiter ([`lib/d2-roles.ts`](lib/d2-roles.ts)). |
| **D3** | Semua pegawai; **Presensi & Produktivitas** hanya HR & Manager | Isi dibatasi per baris: HR melihat semua, Manager diri + bawahan, Employee hanya dirinya. |
| **D4** | Semua pegawai | Role D4 dari **jabatan**: `DIR-*` = Management (baca saja, tanpa Daily KPI); HR Manager & staf HR (`HCC-*`) = HR; `*-MGR` lainnya = Manager; sisanya Employee (hanya data sendiri). **Hanya HR yang dapat memfinalisasi Daily KPI.** |

Contoh mengubah role akun (tabel bersama MID — konfirmasi dulu ke pemiliknya):

```sql
UPDATE public.b2_register SET app_role = 'HR' WHERE lower(email) = 'nama@andima.co.id';
```

Setelah itu logout lalu login lagi.

---

## 7. Script NPM & Pengujian

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Server development (Turbopack) di port 3000 |
| `npm run build` | Build production |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint seluruh proyek (CI mewajibkan **0 error**) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run generate:prisma` | Generate Prisma Client ke `lib/generated/prisma` (`generate:d1-prisma` = alias) |
| `npm run generate:d3-rules` | Bangun ulang `lib/db/ported-functions.ts` (lihat 5.5) |
| `npm run test:d4:migration` | Uji migrasi D4 dua kali di PostgreSQL sementara (butuh `initdb`, `pg_ctl`, `psql` di `PATH`; tidak memakai `DATABASE_URL`). Sukses jika mencetak `PASS repeated migrations preserve records, catalog and totals`. |
| `npm run test:rls:d3` | Uji pgTAP aturan profil D3 di container Docker sementara |
| `npm run test:session-idle` | Uji pgTAP logout otomatis D3 di container Docker sementara |

Sebelum push, jalankan urutan yang sama dengan CI:

```bash
npm run lint && npm run typecheck && npm run build
```

Untuk D4 (workflow kedua): `npx eslint 'app/(d4)' app/api/d4 modules/d4 lib/db/d4-rules.ts scripts/d4 --max-warnings 0`.

---

## 8. CI GitHub Actions

| Workflow | Kapan jalan | Langkah |
| --- | --- | --- |
| [`ci.yml`](.github/workflows/ci.yml) (job `validate`) | push & pull request ke `development`, `staging`, `main` | `npm ci` → `npm run lint` → `npm run typecheck` → `npm run build` (Node 20) |
| [`d4-migration.yml`](.github/workflows/d4-migration.yml) | pull request ke `main` yang menyentuh file D4 | lint D4 `--max-warnings 0` → typecheck → `npm run test:d4:migration` (Node 22) |

Lint gagal = typecheck dan build tidak dijalankan. Peringatan (*warning*) tidak menggagalkan `ci.yml`.

---

## 9. Deploy ke Vercel

1. **Import** repo di Vercel (framework Next.js terdeteksi otomatis; region di [`vercel.json`](vercel.json): `sin1` Singapura).
2. Isi **Environment Variables** (bagian 4) untuk *Production* dan *Preview*:
   - `DATABASE_URL` = Service URI Aiven.
   - `DATABASE_CA_CERT` = **isi** `ca.pem`. Jangan isi `DATABASE_CA_CERT_PATH` (file `ca.pem` tidak ikut ter-push).
   - `AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL=http://db.local/api/db`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=neon-public`, `SUPABASE_SERVICE_ROLE_KEY`, SMTP, AWS/S3, `MID_INTEGRATION_API_KEY`.
   - Jangan isi `NEXT_PUBLIC_D4_DATA_MODE`.
3. Aiven → **Allowed IP addresses** `0.0.0.0/0`.
4. **Redeploy** setiap kali env berubah (`NEXT_PUBLIC_*` baru berlaku setelah build ulang).

**Keterbatasan di Vercel (serverless)** — aplikasi tetap jalan, tetapi:

- **Upload file D3** (lampiran tiket, sampel wajah) disimpan di disk lokal (`STORAGE_DIR`). Di Vercel disk tidak permanen (hanya `/tmp`), jadi file bisa hilang. Upload D2 aman bila S3 diisi.
- **Email laporan otomatis D1** memakai timer di server ([`utils/d1ReportMailer.ts`](utils/d1ReportMailer.ts), `setInterval` tiap menit) yang tidak berjalan andal di serverless.
- **Batas koneksi Aiven** paket gratis 20 untuk semua server sekaligus (Vercel, laptop, server lain). Di Vercel pool dibatasi 3 koneksi per instance, koneksi menganggur ditutup setelah 5 detik, dan transaksi tertinggal diputus setelah 30 detik (lihat `lib/db/pool.ts`). Bila masih penuh, isi `DB_POOL_MAX=2`.

Untuk ketiganya, server sendiri (bagian 10) adalah pilihan paling aman.

---

## 10. Deploy ke Server Sendiri (Nginx + PM2)

```text
Browser (HTTPS :443) ──▶ Nginx ──▶ Next.js (127.0.0.1:3000) ──▶ PostgreSQL (Aiven)
```

### 10.1 Build & jalankan dengan PM2

```bash
cd /path/to/hrms-gabungan
npm ci
npm run build
sudo npm install -g pm2
NODE_ENV=production PORT=3000 pm2 start npm --name andima-hrms -- start
pm2 save && pm2 startup
pm2 logs andima-hrms
```

Taruh `.env.local` dan `ca.pem` di folder proyek server (`DATABASE_CA_CERT_PATH=ca.pem`).

### 10.2 Konfigurasi Nginx

`/etc/nginx/sites-available/andima-hrms`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name hrms.domain-anda.com;

    # Upload CV pelamar D2, lampiran tiket & foto biometrik D3
    client_max_body_size 20M;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript image/svg+xml;

    location /_next/static/ {
        proxy_pass http://127.0.0.1:3000;
        expires 365d;
        add_header Cache-Control "public, immutable";
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 60s;
        proxy_buffering off;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/andima-hrms /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 10.3 HTTPS (wajib untuk presensi wajah)

Browser hanya mengizinkan **kamera** dan **lokasi** (presensi biometrik D3) di HTTPS:

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d hrms.domain-anda.com
```

### 10.4 Update

```bash
cd /path/to/hrms-gabungan
git pull
npm ci
npm run build
pm2 restart andima-hrms
```

---

## 11. Struktur Folder

```text
hrms-gabungan/
├── app/                         # Halaman & API (App Router)
│   ├── (d4)/                    #   halaman D4 (/dashboard, /performance, /kpi, …)
│   ├── manajemen-posisi-dan-kompetensi/   # halaman D1
│   ├── squad-d2/src/            #   kode D2 (halaman, lib SQL, tipe); URL pendek lewat rewrite next.config.ts
│   ├── employees/, attendance/, feedback-reward/, employee-report-ticket/, …   # halaman D3
│   └── api/                     #   /api/d1, /api/squad-d2, /api/d4, /api/db, /api/v1/integrations/mid
├── components/                  # Komponen bersama: Sidebar, AppShell, AppNavbar, notifikasi, pagination, UI D1–D3
├── modules/d4/                  # Domain, server, dan UI D4
├── lib/
│   ├── db/                      #   lapisan database: pool, Prisma, auth, PostgREST, storage, aturan D3/D4
│   ├── access-rules.ts          #   aturan halaman/API per role
│   ├── d2-roles.ts, language.ts, …
│   └── generated/prisma/        #   hasil prisma generate (jangan diedit)
├── utils/                       # Helper per modul (D1 security & laporan, klien supabase → /api/db, Feedback & Reward)
├── database/
│   ├── schema/                  #   SQL untuk database baru (bagian 5.3)
│   └── aiven/                   #   SQL pelengkap & pembatalan untuk Aiven (bagian 5.2)
├── prisma/schema.prisma         # 57 model + 3 enum
├── scripts/                     # generator aturan D3, seeder, tes D3 & D4
├── supabase/                    # riwayat migrasi Supabase & tes pgTAP (referensi)
├── docs/d4/                     # dokumentasi D4 (alur, API, test plan, runbook)
├── proxy.ts                     # proxy Next.js 16: sesi, role, keamanan D1
├── instrumentation.ts           # mencegat fetch ke /api/db di server + penjadwal laporan D1
├── .github/workflows/           # CI
├── .env.example                 # template env
└── vercel.json                  # region Vercel
```

---

## 12. Alur Kerja Git Tim

Repo tim: `https://github.com/PISD-X-ANDIMA/Andima-HRMS.git` (di lokal biasanya remote `andima`; salinan pribadi bisa di remote `origin`).

1. **Buat branch per tiket** dengan format `grup-nomor-fitur`, contoh `D4-001-login` (aturan tim di `peraturan.txt`).
2. Sebelum push: `npm run lint && npm run typecheck && npm run build`.
3. Push branch, lalu buat **Pull Request** ke `main`.

```bash
git switch -c D1-002-nama-fitur
git add -A
git commit -m "Pesan singkat perubahan"
git fetch andima && git merge andima/main
git push -u andima D1-002-nama-fitur
```

Jangan `git push --force` ke `main` (menghapus commit anggota lain). Jangan commit `.env.local`, `ca.pem`, atau file data (`database/aiven/03_*`, `04_*`) — semuanya sudah ada di `.gitignore`.

---

## 13. Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| `self-signed certificate in certificate chain` | CA Aiven belum dipasang. Isi `DATABASE_CA_CERT_PATH=ca.pem` (lokal) atau `DATABASE_CA_CERT` (Vercel). Pastikan `ca.pem` diawali `-----BEGIN CERTIFICATE-----` dan diakhiri `-----END CERTIFICATE-----` pada baris sendiri. |
| `ENOENT … -----BEGIN CERTIFICATE-----` | Isi sertifikat dimasukkan ke `DATABASE_CA_CERT_PATH`. Pindahkan ke `DATABASE_CA_CERT`. |
| `function crypt(...) does not exist` saat login | Ekstensi `pgcrypto` belum ada di database. Jalankan `database/aiven/01_struktur_d1_d4.sql`. |
| Diarahkan ke `/login?reason=idle` | Sesi berakhir karena tidak aktif 30 menit. Login ulang. |
| `Work location is not configured for automatic logout` / `reason=location` | Data pegawai D3 akun itu belum punya lokasi kerja. Isi lokasi kerja di profil pegawai (D3) atau tabel `d3_employee.work_location`. |
| `/?akses=ditolak` ("That page is only available to HR or Managers") | Akun bukan HR/Manager di `b2_register.app_role`. Jika akunnya HR, cek apakah database sedang penuh/tidak terhubung (lihat baris di atas) dan login ulang setelah role diubah. |
| `too many connections` / `remaining connection slots are reserved for roles with the SUPERUSER attribute` | Slot koneksi Aiven (paket gratis 20) habis, biasanya oleh instance Vercel. Deploy ulang (instance lama dimatikan), matikan dev server yang tidak dipakai, atau turunkan `DB_POOL_MAX`. Saat database penuh, proxy memakai role dari token login sehingga HR/Manager tidak salah ditolak, tetapi data halaman tetap gagal dimuat sampai slot tersedia. |
| SQL editor Aiven: *Maximum 10 queries allowed* | Pakai file di `database/aiven/editor-aiven/`, atau jalankan lewat `psql`. |
| Dev server error `TurbopackInternalError … TaskId no longer exists` / build `Failed to open database … Invalid argument` | Cache `.next` rusak (sering terjadi di partisi NTFS). Hentikan server, pindahkan/hapus folder `.next`, jalankan ulang. Jangka panjang: pindahkan proyek ke partisi Linux. |
| `Cannot find module './Function.js'` saat `npx prisma …` | File `node_modules` rusak (disk NTFS). Perbaiki disk (`chkdsk /f` di Windows atau `ntfsfix`), lalu `rm -rf node_modules && npm ci`. |
| CI `validate` gagal di **Lint** | Jalankan `npm run lint` di lokal dan perbaiki semua *error* sebelum push. |
