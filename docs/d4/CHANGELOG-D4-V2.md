# CHANGELOG · D4 V2

Tanggal: 29 Sep 2026 · Branch: `feature/d4-v2-d2-style`

## Ringkasan per kritik asistensi

| # | Kritik | Kondisi V1 | Perubahan V2 | Bukti |
|---|---|---|---|---|
| K1 | Pop-up terlalu besar | Modal KPI `max-w-[1485px]`, Evaluation `max-w-[1480px]` | Satu `FormModal`: 640 px, KPI 880 px, tinggi maks 88vh, body scroll, footer sticky | `modules/d4/web/ui/forms.tsx`, semua `*Modal*.tsx` |
| K2 | Menu ⋮ "kerja dua kali" | ⋮ membuka panel Employee Quick View | ⋮ langsung membuka menu 2–4 aksi di portal, dengan navigasi keyboard | `modules/d4/web/ui/RowActionMenu.tsx` |
| K3 | Detail beda-beda per fitur | Modal (Competency), popover (Training), dropdown → page (Performance) | Detail dan History selalu route sendiri dengan breadcrumb dan tombol Back | 17 route di `app/(d4)/` |
| K4 | Blank space, dashboard tidak responsif | `max-w-[1048px]` di People Dashboard | Konten `max-w-[1600px]`, tabel dashboard penuh lebar dengan kolom sekunder yang disembunyikan di bawah 1400 px, sidebar jadi drawer di bawah 1024 px | Diuji 1440, 1280, 768 px tanpa scroll horizontal halaman |
| K5 | Font kebesaran | Ukuran px acak | Type scale tetap di `@theme` dan text style Figma `D4/*` | `app/globals.css`, UI-D4-001 §2 |
| K6 | Tidak ada API sendiri | UI memanggil Supabase langsung | `app/api/d4/**` → `modules/d4/server/<resource>/index.ts`, envelope error dengan kode, seeder | API-D4-001 |
| K7 | Checklist Planka dan label WebDev | Banyak item belum dicentang | Draft sinkron checklist berbasis bukti + label Front End/Back End | `drafts/planka/` |
| K8 | FR-D4-004 digabung tanpa alasan | — | Paragraf relasi FR-D4-003 ↔ FR-D4-004 + tabel traceability | `drafts/docmost/02-…` |
| K9 | Jumlah fitur membingungkan | 4 vs 6 vs 7 | Sidebar tepat 6 menu; FR-D4-007 dijelaskan sebagai source chip, bukan menu | `modules/d4/web/ui/AppShell.tsx`, UI-D4-001 §5 |

## Ditambahkan

- **Shell D2**: sidebar navy 260 px dengan sub-menu Performance & Training, topbar 64 px dengan breadcrumb, badge peran, dan badge "Preview · data fiktif" di mode preview.
- **Komponen bersama** (`modules/d4/web/ui/`): `PageHeader`, `FilterBar`, `SearchInput`, `SelectFilter`, `DataTable` (pagination 8 baris, baris dapat diklik, empty state), `PersonCell`, `RowActionMenu`, `DetailHeader`, `Timeline`, `Card`, `InfoGrid`, `StatusBadge`, `SourceChip`, `FormModal`, field form, `Toasts`, `StateView`, `NotFound`.
- **Halaman**: list, detail, dan history untuk kelima fitur data; People Dashboard + Employee Performance Profile.
- **API**: 14 route handler dengan `requireWriter` (HR/MANAGER), validator `field.*`, kode error `BAD_REQUEST` · `UNAUTHENTICATED` · `FORBIDDEN` · `NOT_FOUND` · `VALIDATION_FAILED` · `SERVER_ERROR`, dan `POST` 201.
- **Katalog KPI V5.1** (10 role × 5 KPI) di `modules/d4/kpi/catalog.ts` dan migrasi `20260929150000_d4_kpi_catalog_v51.sql` (belum diterapkan).
- **Mode preview** (`NEXT_PUBLIC_D4_DATA_MODE=fixture`, hanya `next dev`) dengan pilihan peran `NEXT_PUBLIC_D4_FIXTURE_ROLE`. Peran EMPLOYEE hanya melihat datanya sendiri dan tidak bisa menulis.
- **Seeder** `npm run seed:d4` (dry run default, `--apply` untuk menulis, penanda `[seed-d4]`).
- **Filter source requirement** di Training Tracking (dihapus lagi pada perbaikan bug 6 Okt 2026; diganti filter departemen).
- **Periode sumber** di bawah skor KPI dan Performance pada tabel People Dashboard.
- **Figma**: 36 frame D4 V2 dan 8 prototype link di https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F (page `D4`). Source chip yang lebih lebar dari kolomnya memotong referensinya dengan elipsis.
- **Dokumentasi**: UI-D4-001, API-D4-001, brief redesign, draft Docmost/Planka.

## Diubah

- Aksen hijau mengikuti D3: avatar inisial employee hijau `#16A37A` dengan teks putih, avatar user login di topbar mint `#B4F9CA` dengan teks `#0B6B4F`. D3 memakai `#2EAA68` 71% dan `#94F7B3` 70%; nilai D4 digelapkan agar inisial tetap terbaca.
- Status database `Bukti Belum Cukup` ditampilkan sebagai **Data Belum Cukup** dengan warna netral.
- Training Completed menampilkan catatan bahwa gap tidak otomatis tertutup.
- Semua perubahan status Development dan Training disimpan sebagai revisi (`POST …/versions`), bukan menimpa record.
- Format error API dari `{ "error": "…" }` menjadi `{ "error": { "code", "message" } }`. Error 500 tidak lagi membawa detail SQL.

## Dihapus

- Route lama `/live`, `/demo`, `/qa-preview`, `/employee/[id]`, dan layar V1 di `modules/d4/{performance,kpi,competency,development,training,dashboard}/*Screen.tsx`.
- Quick-view panel, popover detail, dan modal detail.
- Salinan komponen `components/Custom*.tsx`, `Pagination.tsx`, `StatusBadge.tsx`, `UserInput.tsx` yang tidak lagi dipakai. `components/auth/*` dan `public/auth`, `public/fonts` dihapus saat login diganti versi B2 GitHub (1 Okt).
- Aset SVG hasil ekspor Figma lama di `public/figma/`.
- Penyimpanan `localStorage` untuk data fitur.

## Revisi audit · 30 Sep 2026

Audit ulang terhadap FR-D4-001..006 (Docmost), checklist Planka, dan catatan VN asistensi. Detail dan dasar teorinya di [AUDIT-UX-D4.md](AUDIT-UX-D4.md).

- **Performance Evaluation**: form hanya berisi field FR-D4-001 — Employee, Period, Evaluation date, Evaluator, **Hasil evaluasi 1–5** (dengan label 1 Sangat Kurang … 5 Sangat Baik), Catatan evaluasi (wajib), Evidence. Tujuh aspek, review status manual, dan `Save Draft` dihapus karena tidak ada di FR.
- **KPI Scorecard**: KPI jabatan diturunkan otomatis dari position employee dan read-only; server menolak `roleOrder` yang tidak cocok. Satu tombol `Save Scorecard`. Halaman katalog `/kpi/catalog` dihapus (bukan fitur di FR), endpoint `kpi-catalog` tetap dipakai form.
- **People Dashboard**: satu baris = satu employee pada satu periode (FR-06.1); metric card agregat dihapus (di luar lingkup #12); profil punya pemilih periode dan peringatan bila scorecard tidak valid. Di bawah 1400 px kolom Position dan Open dev. disembunyikan.
- **Data fiktif**: nama staf asli diganti placeholder (Alfa … Holly, Mercury sebagai HR). Label peran "HR Manager" menjadi "HR".
- **Kode mati**: komponen `MetricCard` dihapus.
- **Figma**: 36 frame dibangun ulang dari builder (`figma-plugin/d4-v2-builder/code.js`), teks kolom lebar dipotong dua baris, lebar kolom dashboard dan Development Requirement disesuaikan, link prototype 14 → 18 dipulihkan.
- **Dokumen**: API-D4-001 §5 disesuaikan dengan kontrak evaluasi dan KPI yang baru; UI-D4-001 §2–§7 disesuaikan.

## Integritas logika · 30 Sep 2026 (malam)

Perbaikan dari audit ulang terhadap dokumen dan flow bisnis; detail di [AUDIT-UX-D4.md](AUDIT-UX-D4.md) §2.4–2.6. Aturan bersama ada di `modules/d4/shared/rules.ts` dan dipakai UI, fixture, serta API.

- **Tanggal WIB**: default tanggal dan periode form memakai `Asia/Jakarta`, bukan UTC (L1).
- **Revisi per periode**: evaluasi/scorecard kedua untuk employee + periode yang sama harus dikonfirmasi sebagai revisi (`revisionOf`); riwayat menampilkan "Revisi n" (L2).
- **Evaluator = user login**: field read-only; API mengambil nama dari akun dan menolak penilaian diri sendiri (L3, L4).
- **Training ↔ requirement**: requirement Completed tidak bisa diberi training baru; peringatan saat menyelesaikan requirement yang training-nya masih berjalan (L5).
- **Satu requirement terbuka per gap**: gap yang sudah tertangani tidak bisa dibuatkan requirement lagi; notes menyimpan nilai gap saat dibuat (L6).
- **Label**: "Evaluator", "Evaluation date", "Add Scorecard", "Add Evaluation" di semua layar (U1). Sempat diganti ke bahasa Indonesia (PR #9, #10), lalu kembali ke bahasa Inggris pada 6 Okt 2026.
- **Sidebar**: modul squad lain diredupkan dan ditandai belum terhubung (U2).
- **Training rollback**: status mundur wajib disertai alasan (U4).

## Uji stabilitas · 1 Okt 2026

Detail di [QA-STABILITY-D4.md](QA-STABILITY-D4.md). `npm test` (Vitest) menjalankan 90 tes tanpa menyentuh Supabase.

- **BUG-D4-001 (tinggi)**: update status development need dengan id tidak dikenal kini 404, bukan error database.
- **BUG-D4-002 (tinggi)**: referensi employee/posisi yang tidak ada kini 422, bukan 500.
- **BUG-D4-003 (sedang)**: pratinjau EMPLOYEE hanya memuat record milik sendiri, seperti RLS.

## Login B2 (GitHub) · 1 Okt 2026

- `/login` memakai kode login tim B2 dari `PISD-X-ANDIMA/Andima-HRMS` branch `feature/D3-005-employee-report-ticket`: tampilan kartu kaca, `signInWithPassword`, cek `d3_user_access`, `signOut` bila akun belum punya role.
- Penyesuaian D4: tujuan setelah login `/dashboard`; tidak ada register mandiri ("Belum punya akun? Hubungi HR Admin."); kotak "Kredensial Pengujian (Demo)" dari Figma B2 hanya tampil bila `NEXT_PUBLIC_D4_DEMO_EMAIL` dan `NEXT_PUBLIC_D4_DEMO_PASSWORD` diisi.

## Bahasa Indonesia dan perbaikan bug · 6 Okt 2026

- **Bahasa**: semua label, tombol, menu ⋮, header tabel, placeholder, empty state, dan form modal berbahasa Indonesia (PR #9, #10). `data-testid` lama dipertahankan agar XPath Katalon tidak berubah.
- **Perbaikan bug ronde 1**: kolom Departemen dan status Draf di KPI Scorecard, tanggal evaluasi tidak boleh di masa depan, tidak ada tombol Tambah untuk data diri sendiri, menu ⋮ tanpa "Lihat Detail" (klik baris), konfirmasi sebelum menutup modal yang sudah diisi, kode FR dihapus dari subjudul.

## Penyeragaman antar halaman · 6 Okt 2026

| Area | Sebelum | Sesudah | Bukti |
|---|---|---|---|
| Departemen | Filter dan kolom hanya di KPI Scorecard | Filter **Semua departemen** di keenam halaman daftar; kolom Departemen di Performance, KPI, Competency; Dashboard memakai kolom **Posisi / Departemen** | `modules/d4/web/features/*/…Pages.tsx` |
| Header detail/riwayat | Isi meta berbeda per fitur | Selalu posisi · ID · departemen, lalu konteks halaman | `employeeMeta` di `modules/d4/web/data/selectors.ts` |
| Riwayat Performance | Tanpa tombol tambah | Tombol **Tambah Evaluasi**, sama dengan riwayat KPI | `PerformancePages.tsx` |
| Tabel Dashboard 1440 px | Melebar 90 px, kolom Aksi terpotong | Muat tanpa scroll | `DashboardPages.tsx` |
| Profil karyawan Dashboard | Kolom Terbobot dan angka Total di luar layar | Terlihat tanpa menggeser tabel | `DashboardPages.tsx` |
| Filter | "Semua departemen" terpotong | Search min. 160 px, dropdown min. 180 px; muat satu baris di 1440 px | `modules/d4/web/ui/forms.tsx` |
| Tanggal | `en-GB`: "Sept 2026", "12 Oct 2026" | `id-ID`: "Sep 2026", "12 Okt 2026" | `formatDate`, `formatPeriod` |
| Copy | Back, Evaluator, capability/evidence/employee/position | Kembali, Penilai, kemampuan/bukti/karyawan/posisi | `ui/layout.tsx`, fitur terkait |
| Form Training | Error "Lengkapi field wajib… Completed" walau status lain; requirement sumber "belum memiliki requirement" sebelum karyawan dipilih | "Lengkapi <field> sebelum menyimpan." seperti form Evaluasi; "Pilih karyawan terlebih dahulu"; status berlabel Indonesia | `TrainingModals.tsx` |
| Data fixture | Requirement Alfa Teridentifikasi padahal training Direncanakan; Charlie Direncanakan padahal training Sedang Berjalan bertanggal 12 Okt | Requirement Alfa Direncanakan, Charlie Sedang Berjalan; training Charlie 1 Okt 2026 | `modules/d4/development/fixtures.ts`, `modules/d4/training/fixtures.ts` |

Belum diputuskan: status requirement tidak otomatis mengikuti status training, dan training Sedang Berjalan masih boleh bertanggal di masa depan. Keduanya aturan bisnis yang perlu keputusan PO.

## UI bahasa Inggris dan font Poppins · 6 Okt 2026

Keputusan pemilik produk: tampilan D4 di Vercel memakai bahasa Inggris dan font Poppins. Ini membalik arah PR #9/#10 (Bahasa Indonesia).

| Area | Perubahan | Bukti |
|---|---|---|
| Font | Inter + Montserrat diganti **Poppins** (400–800) untuk teks dan judul; judul tetap SemiBold lewat `font-semibold` | `app/layout.tsx`, `app/globals.css` |
| Teks UI | Semua label, tombol, menu ⋮, header tabel, placeholder, empty state, modal, toast, dan halaman login/register berbahasa Inggris; `<html lang="en">` | `modules/d4/web/**`, `app/login`, `app/register` |
| Pesan error API | Pesan validasi dan error server dalam bahasa Inggris (status kode tidak berubah) | `modules/d4/shared/rules.ts`, `shared/errors.ts`, `server/**`, `supabase/repository.ts` |
| Status | Status workflow tampil sesuai nilai database (Completed, Planned, …); status kompetensi D3 ditampilkan sebagai Met / Insufficient Data / No Requirement | `statusLabel` di `ui/primitives.tsx` |
| Tanggal | "12 Oct 2026", "Sep 2026" | `formatDate`, `formatPeriod` |
| Katalon | Semua `data-testid` sama persis dengan sebelum terjemahan (diverifikasi di 39 tampilan mode preview) | slug lama dipasang sebagai `testId` eksplisit |
| Data fixture | Data contoh mode preview diterjemahkan | `*/fixtures.ts`, `shared/fixtures/reference-data.ts` |
| Layout | Placeholder search dipersingkat; kartu KPI di profil karyawan selebar penuh di ≥1280 px agar kolom Weighted dan Total tetap terlihat dengan Poppins | `DashboardPages.tsx` |

Tidak diterjemahkan: nama KPI katalog V5.1, data D3 (karyawan, posisi, kompetensi), isi data seed live, dan pesan error yang dibangkitkan fungsi database (`raise exception` di migrasi Supabase).

## Konsistensi filter dan tombol · 6 Okt 2026

- **Filter**: label seragam `All …` dan urutan Position → Department → Source → Period → Status. "Latest period" di Performance/KPI menjadi **All periods**; "All gap status" di Competency menjadi **All status**. Filter periode People Dashboard (daftar dan profil) tidak lagi punya pilihan kosong dan langsung menampilkan periode terbaru (mis. "Sep 2026"). `data-testid` tetap.
- **Training Tracking**: tombol **Add Training** di header dihapus; training dibuat dari Development Requirement → **Create Training**.
- **Tombol detail**: Assess Position Change (Competency) dan Update Status (Development) menjadi primer biru seperti Add Evaluation / Add Scorecard / Update Progress. View History dan link navigasi tetap putih.

## Evaluasi kinerja tanpa skor · 6 Okt 2026

Keputusan pemilik produk: Performance Evaluation hanya berisi catatan; skor hanya di KPI Scorecard.

- Form Add Evaluation tidak lagi punya field **Evaluation result**; API mengabaikan `overallScore` dan menyimpan `null`.
- Tabel Performance: kolom Result diganti **Notes**. Detail: Evaluation result dan Criteria dihapus. Riwayat: judul tanpa skor.
- People Dashboard: kolom Performance (skor) menjadi **Evaluation** (Completed / Not Evaluated); kartu profil menampilkan catatan evaluasi.
- Database: migrasi `20261006120000_d4_evaluation_score_optional.sql` melonggarkan check `d4_performance_evaluations_check` (skor tidak wajib untuk status completed). Kolom `overall_score` tetap ada untuk evaluasi lama. **Belum diterapkan**; sampai diterapkan, simpan evaluasi di mode live ditolak database.

## Perbaikan total D4 · 8 Nov 2026

Cabang `feat/D4-perbaikan-total`, dibangun di atas PR #37. Dua migrasi baru disiapkan tetapi **belum diterapkan**. Urutan, cek, dan rollback ada di [MIGRATION-RUNBOOK-D4.md](MIGRATION-RUNBOOK-D4.md).

**Bug**
- **UI-005:** logo Andima di `/login` dan `/register` baru tampil mulai lebar 1024 px, jadi tidak menimpa form di 768–1023 px.
- **UI-006:** sapaan memakai jam browser setelah hydrasi, bukan jam server (UTC).
- **UI-008:** riwayat Competency Gap memakai fallback "posisi tidak ada di master", sama dengan People Dashboard.
- `POST /api/d4/performance-evaluations` kini mewajibkan Reference, sama dengan endpoint KPI (Q12).

**Director read-only (B17)**
- Migrasi `20261108120000`: `DIR-*` dipetakan ke `MANAGEMENT`.
- Semua policy baca dan view D4 menerima `MANAGEMENT`. Policy insert tetap HR/MANAGER.
- Aplikasi menampilkan peran "Management" tanpa tombol simpan. Pengecualian (koreksi 9 Nov): Director mengisi Daily KPI miliknya sendiri, lihat bagian 9 Nov.

**Daily KPI** (asumsi kerja, menunggu konfirmasi klien)
- Menu baru `/daily-kpi`. Pegawai mengisi skor lima Core KPI miliknya per hari. Koreksi berarti entri baru di tanggal yang sama, dan entri terbaru yang dipakai.
- HR, Manager, dan Management melihat tabel tim: jumlah hari terisi, skor kompilasi, dan gap terhadap 85.
- Migrasi `20261108130000` membuat tabel `d4_kpi_daily_entries`. Database menegakkan:
  - pemilik entri adalah akun yang login;
  - peran KPI sesuai posisi sendiri;
  - tanggal di periode WIB berjalan dan tidak lewat hari ini.
- Diuji di Postgres lokal.
- Add Performance Review mengisi Actual dari rata-rata harian (dibulatkan, karena trigger menyimpan skor bulat). HR tetap meninjau dan menyimpan.
- Alert People Dashboard baru:
  - "Daily KPI di bawah target": tiga entri terakhir berturut-turut di bawah 85;
  - "Belum mengisi Daily KPI".

**KPI gap**
- Gap = skor − 85, ditampilkan per Core KPI (form dan detail) dan untuk Total KPI (list Performance Review, Ringkasan detail, profil Dashboard).
- Skala 1–5 tidak dikonversi; tampil `n/a (skala 1–5)`.

**Verifikasi**
- `typecheck` dan `eslint` (0 error).
- 448 tes Vitest.
- Render di mode fixture untuk HR, Employee, dan Management:
  - Daily KPI di 1440 px dan 375 px;
  - prefill Performance Review;
  - alert dashboard;
  - login/register di 900 px dan 1440 px.

## Skor periode otomatis dari Daily KPI · 8 Nov 2026

Keputusan: skor periode dikompilasi otomatis, dan HR melakukan finalisasi. Daily KPI diisi pegawai saja. Integrasi definisi KPI D1 ditunda. Ini menjawab B6: klien menyebut input manual per periode sebagai langkah mundur.

- **Performance Review:**
  - Pegawai yang punya entri Daily KPI tetapi belum punya scorecard untuk periode itu tampil dengan status **Compiled**, total kompilasi, jumlah entri, dan gap terhadap 85.
  - Tanpa filter periode, kompilasi periode berjalan menggantikan scorecard yang lebih lama.
  - Filter status mendapat pilihan Compiled.
- **Aksi baru "Finalize from Daily KPI"** (HR/Manager, bukan untuk diri sendiri):
  - Skor kompilasi tampil read-only. HR menambahkan Notes dan Reference (Q12), lalu menyimpannya sebagai scorecard periode lewat `POST /api/d4/kpi-assessments` yang sudah ada.
  - Tanggal evaluasi adalah hari ini untuk periode berjalan, atau hari terakhir periode untuk periode lalu.
  - Mengubah skor tetap bisa lewat Add Performance Review.
- **People Dashboard:**
  - Pilihan periode ikut memuat periode Daily KPI.
  - Kolom Total KPI menampilkan skor kompilasi dengan badge Compiled sampai difinalisasi.
  - Grafik, ringkasan, dan alert Under Performance tetap hanya memakai scorecard yang sudah final.
  - Efek samping: begitu ada entri Daily KPI, periode default dashboard bergeser ke bulan berjalan, karena itu periode terbaru yang sudah mulai.
- **Server dan database:** tidak ada perubahan.

**Syarat integrasi definisi KPI dari D1 (ditunda).** Kondisi live per 9 Nov 2026 (read-only). D1 memperbarui KPI-nya pada 8 Nov: kini 21 posisi D1 punya bobot 100% dengan target 85, dan sebagian besar berisi 4 KPI.
- **Masih memblokir:**
  - `d1_kpi_definitions` merujuk ke `d1_job_positions`, bukan ke `d3_positions` yang dipakai pegawai (B2) dan D4.
  - Tabel pemetaan `d3_d1_position_mappings` masih 0 baris.
  - 0 dari 14 posisi yang dipegang pegawai punya pasangan D1 Active dengan 5 KPI.
- **Syarat sebelum D4 membaca KPI dari D1:**
  1. Pemetaan posisi D3 ke D1 terisi untuk setiap posisi yang dipegang pegawai.
  2. Hanya posisi `Active`.
  3. Tepat 5 KPI per posisi dengan bobot 100%. FR-D4-002, constraint DB, dan trigger scorecard mensyaratkan 5 Core KPI.
  4. Skala skor 1–100 dengan target 85. Sudah terpenuhi di data D1.
  5. Ada versi atau tanggal berlaku, supaya scorecard lama tetap memakai definisi saat disimpan.
- **Permintaan data ke D1** (pemetaan, KPI ke-5, requirement kompetensi, dan data D3/B2 terkait): `docs/d4/drafts/PROMPT-VALENT-DATA-D1-UNTUK-D4.md`.

## Permintaan wawancara 14 Okt yang bisa dipastikan · 9 Nov 2026

Hanya permintaan yang jelas di transkrip Show & Tell (Mas Bram) dan sepenuhnya milik D4:

- **B13 (01:48:13–01:49:03):** PIC "harus ada" agar bisa ditelusuri.
  - PIC wajib di form Add Requirement, `POST /api/d4/development-needs`, dan fixture.
  - Edit Requirement tidak bisa mengosongkan PIC. Requirement lama tanpa PIC tetap bisa diubah statusnya, dan alert "Tanpa PIC" tetap menandainya.
  - Kolom `pic` sudah ada di live, jadi tidak perlu migrasi.
- **B14 (01:46:09–01:47:34):** objective menyebut kompetensi yang kurang, level tujuan, dan cara menutup gap. Saran objective dari gap kini menambahkan "melalui <Method>" saat Method dipilih. Teks yang sudah diubah user tidak ditimpa.
- **B12 (01:47:48–01:48:08):** saran Method mengikuti contoh klien: Internal training, External training, Certification, Coaching. Method tetap opsional dan boleh teks lain.
- **B5 (00:32:52–00:33:46):** pegawai menilai KPI-nya setiap hari sebelum pulang.
  - Halaman Daily KPI menampilkan pengingat selama hari ini belum diisi.
  - Lonceng notifikasi di header mendapat badge. Panelnya terbuka sendiri sekali per hari di halaman mana pun selain Daily KPI, dan "Isi sekarang" membawa ke `/daily-kpi`.
  - Masuk Simulasi Employee langsung membuka `/daily-kpi`, sehingga "My KPI today" tampil pertama.

- **Pencocokan ulang Daily KPI dengan transkrip 14 Okt:**
  - **Director juga mengisi Daily KPI miliknya sendiri.** Contoh Mas Bram di 00:33:23 adalah seorang direktur yang menilai KPI direkturnya ("pencapaian target pendapatan operasional"). Penolakan untuk MANAGEMENT dihapus dari API, fixture, dan policy insert migrasi `20261108130000` (belum diterapkan, jadi diubah di tempat). Untuk data orang lain, Director tetap read-only (B17). Diuji ulang di Postgres lokal: entri sendiri diterima, entri untuk pegawai lain ditolak.
  - **Peran KPI untuk posisi direktur.** Di live, DIR-FAT dan DIR-GEN belum punya peran KPI, jadi Director tetap tidak bisa mengisi Daily KPI. Migrasi `20261109120000` memetakan keduanya ke peran 2 "Director" di V5.1 dan V6, sama dengan KPI pada contoh Mas Bram. Ini sementara, sampai KPI direktur dari D1 bisa dipetakan. Diuji di Postgres lokal: bisa dijalankan ulang tanpa duplikat, dan Director menyimpan entri dengan KPI Director (total 84.50, sesuai rumus).
  - **Kategori performa per hari (00:58:05, "nilainya ternyata high performance"):** tabel entri harian mendapat kolom Category untuk skala 1–100.
  - **Masih terbuka:** notulen 14 Okt menulis "KPI harian ada di tim Raka (D1)" dan "pembagian KPI harian antara D4 dan D1 perlu didiskusikan lagi". Keputusan PO bersama D1 tetap dibutuhkan.

- **Urutan daftar dinamis (permintaan 9 Nov):** di setiap halaman daftar, baris yang masih perlu ditindaklanjuti tampil di atas dan yang sudah selesai di bawah. Dalam kelompok yang sama, urutan tetap per nama.

| Halaman | Urutan (atas ke bawah) |
|---|---|
| Performance Review | Compiled (siap Finalize), belum dinilai, sudah dinilai, posisi tanpa KPI |
| Daily KPI (tim) | Periode berjalan: belum mengisi hari ini, lalu sudah. Periode lalu: tanpa entri, lalu ada entri. |
| Competency Gap | Belum dinilai, Gap, Insufficient Data, Met, tanpa persyaratan |
| Development Requirement | Identified, Planned, In Progress, Completed yang menunggu reassessment, Completed |
| Training Tracking | Not Passed tanpa tindak lanjut, Planned, In Progress, Completed, Cancelled |
| People Dashboard | Compiled, tanpa Performance Review, sudah dinilai |

Tidak dikerjakan karena belum pasti atau bukan milik D4:
- **B2:** UI target dan standar KPI. Menunggu kesepakatan definisi KPI dengan D1.
- **B20:** dashboard per level HR. Isi tiap level tidak dijelaskan klien. (Sebagian dikerjakan 10 Nov, lihat bawah.)
- **B9 / A1:** durasi trainee 3 atau 6 bulan. Tidak ada tanggal mulai kerja di data D4, dan statusnya milik B2.
- **A2:** wajibnya "dinilai bersama". Kolom `assessed_with` butuh migrasi `20261019120000`.
- **A4:** promosi otomatis. Butuh riwayat posisi dari D3.
- **B19:** alert ke MID beserta contoh dari klien. Butuh kontrak MID dan data D3.
- **B21, B22, B23, B24:** milik B2, D3, atau proses persetujuan.

## Persiapan presentasi · 10 Nov 2026

- **Kolom Status Performance Review (PR #39):** Penilai menjadi baris kecil di bawah Notes ("Notes / Penilai"), sehingga badge Status tidak lagi tertutup kolom aksi pada 1400–1500 px.
- **B20, filter level di People Dashboard (asumsi):**
  - Klien (00:59:37–00:59:47): semua halaman harus memberi informasi kepada HR staff, HR manager, dan HR director.
  - Filter baru "All levels" (Staff, Manager, Director) menyaring tabel, ringkasan, dan grafik.
  - Tabel posisi tidak punya kolom level. Level diambil dari kode posisi dengan aturan yang sama seperti pemetaan peran (`DIR-*` Director, `*-MGR` Manager), lalu judul posisi sebagai cadangan, dan sisanya Staff.
  - Tanpa migrasi. Perlu dikonfirmasi ke klien.
- **B9 tetap menunggu.**
  - `join_date` ada di `d3_employee` (130 pegawai), tetapi view `d4_employee` belum membukanya.
  - Menampilkan masa trainee 3 atau 6 bulan butuh migrasi view dan keputusan HR per pegawai.
  - Per 10 Nov hanya 1 pegawai berstatus probation di data B2.
- **TC-D4-008-18 lulus di produksi** (sebelum migrasi, Simulasi Employee): Daily KPI menampilkan pesan "belum tersedia", menu lain tetap berjalan.
- **Tujuh migrasi D4 diterapkan** dengan izin PO, setelah dicocokkan dengan permintaan Mas Bram. Akibatnya Daily KPI, skala 1–100 (V6), Gap vs 85, kategori, Management read-only, edit requirement, reassessment, dan tindak lanjut training kini aktif di production. Detail, backup, dan hasil cek ada di MIGRATION-RUNBOOK-D4, bagian "Status".
- **Integrasi data D1 (dijalankan D1):**
  - D1 memetakan 9 posisi D3 ke posisi D1. Sebanyak 7 dari 14 posisi pegawai kini lengkap: 5 KPI, bobot 100, dan target 85.
  - KPI untuk 6 posisi sama persis dengan katalog V6 D4. HR Manager memakai 5 KPI HR milik D1, yang bukan berasal dari scorecard klien.
  - D4 belum membaca `d1_kpi_definitions`, jadi perilaku KPI D4 tidak berubah.
  - D1 juga menambah 17 requirement kompetensi untuk 6 posisi. Requirement ini langsung terbaca di Competency Gap, sehingga status kompetensi 13 pegawai berubah.
- **20 requirement uji dihapus dari `position_requirements`** dengan izin PO, menindaklanjuti temuan D1: 18 requirement "Demo D4:" dan 2 kompetensi IT di COM-SA. Detail, backup, dan rollback ada di MIGRATION-RUNBOOK-D4, bagian "Pembersihan requirement uji".
- **Uji akses di database, 11 dari 11 lulus** lewat simulasi sesi. Director membaca semua data dan hanya bisa menulis Daily KPI miliknya. Employee hanya bisa mengisi hari ini untuk dirinya. Login UI dengan akun Director dan Employee belum dicoba.
- **Data demo Daily KPI untuk presentasi:** 33 entri V6 untuk lima akun bernama fiktif, di hari kerja 2–10 Nov. Hasilnya tiga kategori kinerja tampil, dan alert "Daily KPI di bawah target" muncul untuk dua pegawai.
- **Dua scorecard V5.1 di periode V6 dihapus** (Aldo Sapan, 2026-11 dan 2026-12), dengan backup. Detail ketiga butir ini ada di MIGRATION-RUNBOOK-D4, bagian "Data demo dan uji akses".
- **Semua dropdown form memakai gaya design system PISD.** Delapan dropdown di form Development dan Training sebelumnya memakai daftar bawaan browser (Priority, Source type, Source reference, Status, Result, Source requirement); kini sama dengan dropdown Employee dan PIC. Saran Method tetap boleh diketik bebas, tetapi daftarnya kini bergaya sama, bukan popup bawaan browser.
- **Passed/Not Passed tidak lagi berulang.** Di modal Update Progress, notice langkah berikutnya hanya tampil sekali dan hanya saat hasil baru dipilih. Di detail training, tombol "Reassess Competency" di header dan notice kuning di bawah dihapus karena sudah diwakili kartu Next step atau Follow-up.
- **Selesai training dan reassessment kini satu menu, satu Save.**
  - **Alur lama:** setelah Passed, HR perlu 4 kali Save di 3 menu (Training, Competency Gap, Development).
  - **Alur baru:** di Training Tracking, Update Progress → Completed meminta Result sekaligus keputusannya:
    - **Passed:** Meets requirement (requirement ditutup), Retraining (requirement dibuka lagi dan training ulang dibuat), atau Decide later.
    - **Not Passed:** Retraining atau Other follow-up.
  - **Isi satu Save:** snapshot Competency Gap ikut tersimpan.
  - **Syarat Meets requirement:** hanya bisa dipilih bila level di data D3 sudah memenuhi. Menyelesaikan training tidak mengubah data itu.
  - **Yang dihapus:** tombol dan menu "Record Reassessment" di Development, modal Record Follow-up yang terpisah, dan tombol "Reassess competency".
  - **Yang tetap ada:** testid `btn-record-follow-up` dan `btn-record-reassessment` sekarang ada di kartu Next step, dan membuka modal Update Progress yang sama.
  - **Server dan database:** endpoint baru `POST /api/d4/training-records/:id/complete`. Tidak ada migrasi.
  - **Requirement yang ditutup manual:** bila ditutup tanpa training Passed, tidak lagi ditandai "Needs reassessment".
- **Input tanggal dan periode memakai kalender bergaya design system.** Enam input tanggal sebelumnya memakai kalender bawaan browser dan menampilkan "10/11/2026", yang bisa terbaca 10 Nov atau 11 Okt. Inputnya adalah Date di Add Training dan Retraining, Effective date, Daily KPI, Period, dan Evaluation date.
  - Kini tampil "10 Nov 2026" dengan kalender yang sama gayanya dengan dropdown. Senin ada di kolom pertama, hari di luar batas tanggal nonaktif, dan ada tombol Today.
  - Keyboard: panah dan Enter untuk memilih, PageUp dan PageDown untuk pindah bulan, Escape menutup kalender saja.
  - Katalon: hari dipilih lewat testid `day-YYYY-MM-DD` dan bulan lewat `month-YYYY-MM`, bukan Set Text.
- **Save as revision tidak lagi gagal terus saat ada revisi lebih baru.** Bila form dibuka sebelum revisi lain untuk periode yang sama tersimpan (tab atau perangkat lain), server menjawab 409 "Sudah ada revisi ... yang lebih baru untuk periode ini sejak form dibuka." Aplikasi langsung memuat data terbaru, jadi Simpan berikutnya merevisi versi terakhir. Kasus belum mencentang Save as revision tetap 422.
- **Batas karakter dan teks panjang.**
  - Semua kolom catatan kini dibatasi 2000 karakter di form, sama dengan server. Notes Performance Review dibatasi 4000, dan Training / activity 200.
  - Teks panjang tanpa spasi kini terbungkus di halaman detail, riwayat, dan profil dashboard. Sebelumnya teks seperti itu membuat halaman riwayat melebar ke samping.
- **Development Requirement menunjukkan langkah berikutnya, termasuk Retraining.** HR menemukan requirement yang masih "Identified" padahal training-nya sudah selesai. Kolom Action juga hanya berisi "—" walaupun ada keputusan Retraining yang menunggu.
  - **Status mengikuti training:** sejak digabung dengan keputusan 13 Nov 2026, aturannya adalah milik Training Tracking (`statusFromTrainings`): tanpa training Identified, semua training Planned menjadi Planned, selain itu In Progress. Completed hanya lewat Meets requirement atau Close as Met; Update Status sudah dihapus. Aturan awal PR ini (`needFollowsTraining`) tidak dipakai lagi agar status requirement tetap punya satu penulis.
  - **Kolom Next step menggantikan Action**, dengan isi sesuai keadaan:

    | Keadaan | Isi kolom |
    |---|---|
    | Training Not Passed menunggu keputusan | tombol "Retraining / Follow-up" |
    | Training Passed menunggu keputusan | tombol "Meets / Retraining" |
    | Training berjalan | tautan "Training" atau "Retraining" dengan statusnya |
    | Belum ada training | tombol "Create Training" (atau "Create Retraining") |
    | Requirement ditutup | "Meets requirement" atau "Closed" |

    Akun tanpa hak simpan melihat "Menunggu keputusan HR". Keputusan membuka modal Update Progress yang sama dengan Training Tracking, jadi aturannya tetap satu.
  - **Menu ⋮ dan halaman detail:** menu ⋮ memuat "Record Reassessment" atau "Retraining / Follow-up" saat ada keputusan yang ditunggu. Halaman detail punya kartu Next step dengan penjelasan satu kalimat.
  - **Legenda status** di atas tabel menjelaskan arti Identified, Planned, In Progress, dan Completed.
  - **Teks "level di D3"** diganti "data kompetensi pegawai (modul D3)" agar HR tahu data mana yang harus diperbarui sebelum Meets requirement bisa dipilih.

## Daily KPI per peran, alert X-24, dan tanpa simulasi · 13 Nov 2026

- **Direktur tidak mengisi Daily KPI.** Keputusan 13 Nov 2026: peran Management (posisi `DIR-*`) hanya membaca D4, termasuk KPI-nya sendiri. Form "My KPI today" dan pengingatnya tidak tampil, server menjawab 403 "Direktur tidak mengisi Daily KPI", dan direktur tidak dihitung di alert "Belum mengisi Daily KPI". HR, Manager, dan Employee tetap mengisi Daily KPI-nya sendiri. Ini berbeda dengan contoh di wawancara 14 Okt (00:33:23, X-07). Policy insert di database (`d4_kpi_daily_entries`) belum diubah, karena perubahan itu butuh migrasi dan izin PO.
- **Alert Daily KPI mengikuti X-24 (wawancara 14 Okt, 01:16:41).** Under Performance (< 80) atau High Performance (> 85) tiga entri berturut-turut, dan entri yang mengisi 100 untuk kelima KPI, masing-masing jadi alert untuk dipanggil HR. Alert lama "di bawah target 85" dihapus, karena skor 80–85 adalah Average.
- **Dihapus: Simulasi Employee.** Tombol, banner "Keluar simulasi", dan logika pratinjau di `D4DataProvider` (`asEmployee`, `d4-view-as`). Tampilan Employee hanya dilihat lewat login Employee sungguhan.
- **Data contoh:** HR Manager kini punya KPI Finance & Administration seperti di live (`d4_position_kpi_roles`, role 10 di V5.1 dan V6), sehingga "My KPI today" milik HR terlihat di pratinjau.
- **Data yang baru disimpan tetap terlihat.** Setelah simpan, baris itu tampil paling atas dengan label "Just saved" dan notice View Detail, sampai halaman ditinggalkan.
- **Progres requirement punya satu penulis: Training Tracking.** Tombol "Update Status" di Development Requirement dihapus, karena progres yang sama juga ditulis lewat Update Progress di training dan keduanya bisa bertentangan.
  - Status requirement kini dihitung dari training-nya di putaran berjalan (setelah Retraining terakhir, tanpa yang Cancelled): tanpa training menjadi Identified, semua Planned menjadi Planned, selain itu In Progress. Server menuliskannya otomatis setelah setiap simpan training, dengan catatan "Mengikuti Training Tracking."
  - Completed hanya dengan bukti: training Passed dengan Meets requirement (sudah ada), atau **Close as Met** (baru) untuk requirement Competency Gap tanpa training terbuka saat level di data kompetensi sudah memenuhi, misalnya setelah coaching. Bukti dihitung ulang di server.
  - Development Requirement menampilkan "Update progress in Training" yang langsung membuka training aktifnya. Edit Requirement (Priority, Method, PIC) tetap ada.
  - API `development-needs/:id/versions` menolak perubahan status (422). Endpoint baru `development-needs/:id/close`.
  - Requirement Competency Gap yang syaratnya bukan lagi bagian dari posisi pegawai diberi tanda "Not in current position" (tampilan saja).
  - Migrasi `20261113120000_d4_development_status_from_trainings.sql` menahan aturan yang sama di database untuk penulisan yang melewati aplikasi. Sudah diuji di Postgres 16 lokal (13 kasus), **belum diterapkan**: perlu izin PO.
  - Data live 13 Nov (read-only): 39 requirement, 3 Completed tanpa Meets requirement (ditutup manual dengan aturan lama) dan 4 yang statusnya belum sesuai training. Tidak diubah; yang 4 ikut tersinkron saat training-nya disimpan lagi.
- **Filter list lebih bersih: search, Period, dan satu tombol Filter.** Di People Dashboard, Performance Review, Competency Gap, Development Requirement, dan Training Tracking, dropdown selain Period pindah ke panel di balik tombol Filter, masing-masing dengan label di atasnya (Departments, Performance, Positions, dan seterusnya) dan pilihan kosong "All". Period tetap di baris sebagai tombol berikon kalender, juga di Daily KPI dan profil pegawai. People Dashboard tetap tanpa "All" pada Period, agar angka dan grafiknya tidak mencampur periode. Saat panel tertutup, filter yang terisi hanya ditandai angka di tombol Filter; Reset filter ada di dalam panel. Filter kategori People Dashboard kini bernama Performance (id Katalon `filter-all-categories` tetap).
- **Dropdown bisa ditutup dengan menekan tombolnya lagi di Safari dan Firefox (Mac).** Di kedua browser itu tombol yang diklik tidak menerima fokus, sehingga dropdown dengan kotak pencarian (misalnya Period) tertutup lalu langsung terbuka lagi.
- **People Dashboard pindah ke urutan pertama** di menu HRMS.
- **Logout dengan konfirmasi.** Tombol tetap berlabel "Logout" (tidak lagi berubah menjadi "Keluar..."). Dialog menanyakan "Apakah Anda yakin ingin logout?"; Iya menampilkan "Logging out..." sampai halaman login terbuka, Tidak menutup dialog. Tombol Logout kini juga tampil di mode pratinjau lokal.
- **Login dan logout di mode pratinjau lokal.** Halaman login menerima email dan password apa pun yang formatnya valid dan hanya memasang cookie lokal `d4-preview-session`; logout menghapusnya. Tidak ada permintaan ke Supabase. Seperti di live, halaman D4 mengarah ke login bila belum login, dan halaman login mengarah ke dashboard bila sudah. Hanya aktif di `next dev` dengan `NEXT_PUBLIC_D4_DATA_MODE=fixture`.
- **Filter Levels di People Dashboard dihapus** (keputusan 13 Nov 2026). Filter ini berasal dari tafsiran B20 (wawancara 14 Okt 00:59:37), yang lebih tepat dibaca sebagai siapa yang melihat (sudah dipenuhi lewat peran HR, Manager, dan Management), dan levelnya hanya ditebak dari kode posisi karena master posisi D3 tidak punya kolom level. Filter Positions dan Departments tetap ada. TC-D4-006-24 ikut dihapus dari TEST-PLAN.
- **Kolom skor tidak bisa diisi di atas skala.** Score di Daily KPI dan Actual di Performance Review menolak ketikan atau tempelan yang membuat angka melewati skala katalog (100, atau 5 untuk V3.1/V5.1): mengetik 999 berhenti di 99, 1000 berhenti di 100, dan menempel "1000" tidak mengubah isi kolom. API dan database sudah menolak nilai itu sebelumnya; ini menutup celah di tampilan.

## Masukan wawancara 13 Nov (Mas Bram) · 15 Nov 2026

- **Urutan tile People Dashboard:** Employees, Need training, Training in progress, lalu Performance Review complete paling akhir (wawancara 13 Nov, 0:32:14). Isi dan testId tile tidak berubah.
- **Urutan Development Requirement:** requirement terbuka dulu, lalu High, Medium, Low, dan di dalam satu prioritas yang paling baru di-update di atas (1:06:52 dan 1:21:38). Sebelumnya urut per tahap lalu nama, sehingga High bisa tenggelam di bawah.
  - High tampil sebagai badge merah (`priority-high`). Di bawah 1280 px, saat kolom Priority disembunyikan, badge yang sama muncul di bawah Objective (`cell-priority-compact`).
  - Header kolom tanggal menjadi "Last updated", karena daftar diurutkan dengan tanggal itu.
  - **Penanda perubahan terbaru (permintaan 15 Nov 2026).** Last updated menampilkan jam dan nama yang mengubah (`cell-updated-by`), sehingga perubahan di hari yang sama bisa dibedakan. Requirement yang dibuat dalam 24 jam terakhir diberi label **New**, yang diubah dalam 24 jam terakhir diberi **Updated** (`label-recent`). Di bawah 1400 px, saat kolom Last updated disembunyikan, label yang sama muncul di bawah Objective (`label-recent-compact`). Batas 24 jam sama untuk semua pengguna, karena D4 belum menyimpan waktu terakhir tiap orang membuka halaman. Halaman detail requirement dan training juga menampilkan jam pada Last updated.
  - **Training Tracking ikut punya Last updated** dengan isi dan label yang sama, karena progres training paling sering berubah dan daftarnya diurutkan per tahap, bukan per waktu. Urutan per tahap tidak diubah. Kolom tampil mulai 1400 px; di bawah itu label pindah ke bawah nama training (dengan kolom penuh, tabel meluber 47 px di 1280 px dan 157 px di 768 px). Header "Date" di daftar dan detail training menjadi **Training date** agar tidak tertukar dengan Last updated; testId `cell-date` dan `date` tetap. Logika label (`recentLabel`, `RECENT_MS`) pindah ke `selectors.ts` dan badge-nya (`RecentBadge`) ke `primitives.tsx`, dipakai kedua halaman.
- **Requirement Completed keluar dari daftar default (1:08:36).** Yang sudah Completed dan sudah diputuskan tidak tampil sampai Status Completed dipilih. Di atas tabel ada satu baris "N requirement Completed sudah masuk riwayat." dengan tombol Show Completed (`archived-hint`, `btn-show-completed`). Yang Completed tetapi masih menunggu reassessment HR tetap tampil, karena HR masih harus bertindak. Riwayatnya tetap ada di Training Tracking dan profil pegawai.
- **Legenda status (`status-legend`) dihapus dari daftar Development Requirement.** Legenda dari 10 Nov 2026 membuat area di atas tabel terlalu penuh setelah ada keterangan riwayat. Arti status tetap dijelaskan di ALUR-PENGGUNAAN-D4 bagian 2.5.
- **Sidebar mengikuti contoh HRMS (permintaan 15 Nov 2026).** Hanya grup HRMS; POS, CRM, dan MID yang memang tidak bisa diklik dari D4 tidak ditampilkan lagi (testId `nav-pos`, `nav-crm`, `nav-mid` hilang). Tombol HRMS 40 px dengan `primary-700`, item 14 px tanpa bullet (sesuai Figma tim, 16 Nov 2026), item aktif tetap pill `#b0c6d4`, logo tanpa kotak putih. "Development Requirement" turun ke baris kedua karena tidak muat satu baris dengan indentasi contoh (179 px, tersedia 175 px). Logout tetap di bawah karena itu satu-satunya jalan keluar.
- **Font: judul Poppins, isi Inter (aturan tim, dikonfirmasi 15 Nov 2026).** `--font-sans` sekarang Inter, jadi teks isi, tabel, form, tombol, dan menu memakai Inter. Yang memakai `font-display` (judul halaman, judul kartu dan modal, nama di header detail, angka skor) serta brand ANDIMA di sidebar dan topbar tetap Poppins. Ukuran Inter di sidebar cocok dengan contoh HRMS: "Recruitment Pipeline" 14 px = 140 px, di contoh 141 px. Halaman login dan register (dari branch B2) tidak diubah.
- **Tabel tidak lagi digeser ke samping di 768 sampai 1399 px.** Sebelumnya empat tabel meluber: Competency Gap 35 px di 1280, People Dashboard 57 px, tim Daily KPI 80 px, dan Development Requirement 16 px di 1024 (dengan sidebar tetap, area konten di 1024 hanya ±700 px, lebih sempit dari 768). Perbaikannya: padding sel `DataTable` 16 px di bawah 1400 px (20 px mulai 1400 px, sama dengan frame Figma 1440), kolom Training di People Dashboard boleh dua baris ("Completed, awaiting follow-up"), kolom "Days filled / working days" di tim Daily KPI disembunyikan di bawah 1280 px dan jumlahnya tampil di bawah Today atau Last entry (`days-compact`), dan kolom Status Development boleh dua baris agar catatan "Not in current position" tidak melebarkan kolom. Diukur di fixture pada 1440, 1400, 1280, 1180, 1024, dan 768 px: luberan 0 di semua tabel keenam halaman.
- **SQL View untuk MID: `d4_mid_hrms_summary` (wawancara 13 Nov, 0:29:57; permintaan MID 13 Nov).** Mas Bram meminta MID cukup menerima angka di bagian atas People Dashboard, dan MID meminta satu SQL View per sistem yang dibaca aplikasi Next.js mereka. View berisi satu baris per periode: `total_employees`, `need_training`, `training_in_progress`, `performance_review_complete`, `under_performance`, `average_performance`, dan `high_performance`, dihitung dengan aturan yang sama dengan tile dan donut dashboard (akun B2 aktif yang punya login, revisi terbaru setiap requirement dan training, scorecard terbaru per pegawai dan periode dengan lima baris berbobot 100%, kategori hanya untuk skala 1–100). Isinya hanya angka agregat: bisa dibaca akun yang login, tidak oleh `anon`. Migrasi `20261116120000_d4_mid_hrms_summary.sql` diuji di Postgres 16 lokal (lima periode termasuk revisi scorecard, bobot tidak 100%, skala 1–5, skor tepat 80, 85, dan 85,01, akun nonaktif atau tanpa login, requirement yang dibuka ulang, dan migrasi dijalankan dua kali). Penerapan ke Supabase bersama mengikuti izin PO, seperti migrasi D4 lainnya.
- **Bulk select (1:10:34–1:12:33).** Kasus nyata dari Mas Bram: 32 field agent ikut satu training dan tidak mungkin diproses satu per satu.
  - `DataTable` punya checkbox per baris, select all untuk semua halaman dari baris yang sedang tampil, dan baris aksi berisi tombol (bukan menu ⋮). testId: `checkbox-select-all`, `checkbox-row-<id>`, `selection-bar`, `selection-count`, `btn-clear-selection`.
  - Development Requirement → **Add Training** (`btn-bulk-add-training`): satu training dengan aktivitas dan tanggal yang sama untuk setiap requirement terpilih, status Planned atau In Progress. Yang Completed dan requirement milik sendiri tidak bisa dipilih.
  - Training Tracking → **Update Progress** (`btn-bulk-update-progress`): In Progress, atau Completed dengan satu Result dan satu keputusan (Meets requirement, Retraining, Decide later; untuk Not Passed: Retraining atau Other follow-up). Hanya training Planned atau In Progress yang bisa dipilih. Pindah ke In Progress melewati yang sudah In Progress.
  - Setiap baris tetap disimpan lewat penyimpanan satu baris yang sama (`modules/d4/web/data/bulk.ts`), sehingga semua aturan dan pesannya sama. Baris dijalankan berurutan; baris yang ditolak tidak menghentikan yang lain. Baris yang ditolak tampil beserta alasannya dan tetap terpilih untuk dicoba lagi. Kalau tidak ada satu pun yang tersimpan, penyimpanan dianggap gagal.
- **Revisi Performance Review maksimal satu kali per periode (0:52:35).** Aturan `MAX_PERIOD_REVISIONS` di `rules.ts` berlaku untuk API dan pratinjau, untuk scorecard maupun evaluation. Revisi basi (sudah ada revisi lebih baru) tetap dijawab 409 lebih dulu agar data dimuat ulang. Form menampilkan peringatan `revision-limit` di atas dan menonaktifkan Save. Migrasi `20261115120000_d4_period_revision_limit.sql` menahan aturan yang sama di database, **belum diterapkan**: perlu izin PO. Diuji di Postgres 16 lokal dengan tabel sederhana (11 kasus: simpan pertama dan satu revisi diterima, simpan ketiga ditolak, periode atau pegawai lain tidak terpengaruh, evaluation ikut dibatasi, aman diterapkan dua kali). Baris lama yang sudah lebih dari dua tidak diubah, tetapi periode itu tidak menerima baris baru. Pemeriksaan memakai hitungan tanpa kunci baris, jadi dua simpan pada saat yang persis bersamaan masih bisa lolos.
- **Baris yang baru disimpan tetap terlihat** walaupun penyimpanannya membuat requirement Completed dan tersembunyi (misalnya Close as Met dari daftar), sampai halaman ditinggalkan.
- **Tes:** `tests/d4/interview-13nov.test.ts` (10 kasus) dan satu kasus API di `api.test.ts` (revisi dari revisi dijawab 422). Satu tes lama di `fixture-source.test.ts` diubah karena revisi dari revisi kini ditolak.

## Design system, field read-only, dan riwayat training · 16–17 Nov 2026

- **Sidebar mengikuti revisi Design System PISD** (node Figma `5429:830`, PR #58). Wordmark ANDIMA tanpa logo, link Dashboard berikon di atas grup HRMS (membuka People Dashboard; untuk Employee, My Performance), titik teal `#069494` pada menu aktif, menu lain putih, semua label mulai di x 71. Poppins untuk Dashboard, HRMS, Logistics Suite, dan Logout. Teks Logout tetap `#e3697b` (`#d9364f` hanya 3,4:1 di navy). testId baru `nav-dashboard`; `nav-people-dashboard`, `nav-my-performance`, dan `sidebar-logo` dihapus. Ini menggantikan "sub-menu tanpa bullet" dari 16 Nov.
- **Tombol secondary mengikuti Standar Button** (PR #58): isi `#f8f9fc`, garis `#3b6ff5`, label `#155dfc` (kontras 4,5:1).
- **Field read-only diberi border** sama dengan input nonaktif (PR #58). Tanpa border, field itu terlihat seperti dropdown rusak saat praktik bersama Mas Bram (13 Nov).
- **Judul section Notes dan Reference** di halaman detail memakai Poppins (PR #58).
- **Training yang selesai masuk riwayat** (aturan yang sama dengan Development Requirement, wawancara 13 Nov, 1:08:36). Training Completed yang hasilnya sudah diputuskan dan training Cancelled tidak tampil di daftar default Training Tracking; training Completed yang masih menunggu follow-up atau reassessment tetap tampil. Di atas tabel tampil "N training Completed dan N training Cancelled sudah masuk riwayat" dengan **Show Completed** (`btn-show-completed`) dan **Show Cancelled** (`btn-show-cancelled`), yang mengisi filter Status. Training yang baru disimpan tetap tampil sampai halaman ditinggalkan. Aturannya di `modules/d4/web/features/training/rows.ts`; tes `tests/d4/training-history.test.ts` (3 kasus).
- **Training Completed dengan hasil teks bebas** (data simulasi 14 Okt, di production hanya training Vira) kini dianggap menunggu hasil: `pendingDecision` mengembalikan `"result"`. Training itu tetap tampil di daftar dan diurutkan di atas, Next step requirement-nya "Training Completed, hasil belum dicatat · Record Result" (bukan Create Training), dan detail training menampilkan "Hasil belum dicatat" dengan tombol Record Result (`btn-record-result`). Ditemukan tim 17 Nov: requirement Vira In Progress sementara training-nya Completed. Status In Progress itu memang benar, karena requirement baru Completed setelah keputusan Meets requirement.
- **Label "Menunggu keputusan"** di bawah status requirement (daftar dan detail Development Requirement, `awaiting-decision`) selama ada training yang menunggu HR: hasil belum dicatat, Not Passed tanpa tindak lanjut, atau Passed tanpa reassessment. Tim membaca requirement In Progress dengan training Completed sebagai tidak konsisten; labelnya menjelaskan bahwa requirement menunggu keputusan HR. Tiga requirement lama yang statusnya memang tertinggal dari training-nya diperbaiki dengan `supabase/maintenance/20261117_d4_sync_requirement_status.sql` (menunggu izin PO).
- **Nama posisi tersimpan di riwayat kompetensi** (QA-07, temuan F-3). Penilaian yang posisinya sudah tidak ada di master posisi kini menampilkan nama posisi yang disimpan saat penilaian (`position_title_snapshot`), bukan "posisi tidak ada di master". Ini berlaku di Competency Gap › History dan timeline History di profil pegawai. Di production ada 10 penilaian yang terdampak, karena D3 membuat ulang 3 posisi dengan id baru setelah 14 Okt. Teks lama tetap dipakai bila snapshot kosong. Tes ada di `tests/d4/repository.test.ts` dan `tests/d4/dashboard-summary.test.ts`.
- **"Just saved" memakai satu aturan di kelima daftar** (Performance Review, Daily KPI tim, Competency Gap, Development Requirement, Training Tracking; WEB-08: komponen dan filter konsisten). Baris yang baru disimpan tampil paling atas dengan label Just saved sampai halaman ditinggalkan, juga ketika search, filter, atau aturan riwayat tidak lagi mencakupnya. Sebelumnya hanya Development Requirement yang begitu: di Training Tracking dengan filter Status = Planned, training yang baru diubah ke In Progress hilang dari tabel ("Tidak ada training yang cocok"). Aturannya satu fungsi, `pinJustSaved` di `selectors.ts`, yang dipakai `DataTable` lewat prop `justSaved` (menggantikan `highlightKey`); `withJustSaved` di Development dihapus. Dicek di pratinjau lokal untuk kelima daftar. Tes ada di `tests/d4/list-filters.test.ts`.

## Masukan PST 2 dan dosen · 22 Nov 2026

Sumber: Rekap Penilaian Squad D4 (PST 2) dan catatan dosen per anggota. Dasar dari wawancara Mas Bram disebut dengan menit rekamannya.

- **Training untuk beberapa orang sekaligus.** Training Tracking kini punya **Add Training**: centang requirement terbuka dari beberapa pegawai, isi activity dan tanggal sekali, lalu tersimpan satu training per orang. Orang yang mau ikut training yang sama ditambahkan dari detail training → **Add Participants** (training Planned atau In Progress); requirement yang sudah ikut training dengan activity dan tanggal yang sama tidak muncul lagi di pilihan. Kasus nyatanya 32 field agent dalam satu training (wawancara 13 Nov, 1:10:34). `BulkModals.tsx`, `TrainingPages.tsx`
- **Passed dengan pilihan Retraining dijelaskan.** Passed berarti lulus training; yang dipilih sesudahnya adalah kondisi kompetensi. Pilihannya kini bernama **Gap closed: Meets requirement** dan **Gap still open: Retraining**, di bawah label **Competency after training** dengan keterangan bahwa lulus training belum tentu menutup gap (wawancara 14 Okt, 1:49:50–1:53:22). `TrainingModals.tsx`, `BulkModals.tsx`
- **Tautan Show Completed dan Show Cancelled dihapus.** Satu-satunya jalan ke data yang sudah selesai adalah Status di Filter, dan Reset ada di panel yang sama. Keterangan di bawah filter kini menyebut jumlahnya dan menunjuk ke Filter. Ini juga menutup jalur bug PST 2 "Reset filter tidak berfungsi": tautan mengubah Status saat panel Filter tertutup, sehingga Reset tidak terlihat. Di main, Reset sendiri mengosongkan filter dengan benar (dicoba Status Completed → Reset). `TrainingPages.tsx`, `DevelopmentPages.tsx`
- **Siapa yang butuh training.** Alert baru **Butuh training** di People Dashboard menyebut pegawai yang punya development requirement terbuka tanpa training (selain Cancelled). Untuk HR dan Manager, lonceng notifikasi juga menampilkan "{n} pegawai butuh training" dan panelnya terbuka sendiri setiap kali daftar pengingat berubah. Mas Bram meminta jumlah "need training" di dashboard (14 Okt, 1:56:44; 13 Nov, 0:32:14). `summary.ts`, `AppShell.tsx`, `selectors.ts`
- **Kolom Total KPI tanpa "/ 100" di setiap baris.** Skala ditulis sekali di judul kolom, misalnya **Total KPI (/100)**; baris dengan skala lain (V5.1, 1–5) tetap menulis skalanya sendiri. `PerformancePages.tsx`
- **Alasan Period, Evaluation date, dan Evaluator di form Performance Review.** Period bisa diubah untuk penilaian periode lalu yang terlambat dicatat; Evaluation date dari awal periode sampai hari ini; Evaluator dikunci karena server menyimpan akun yang sedang login, supaya penilaian tidak tercatat atas nama orang lain. Ketiganya kini punya keterangan di bawah field. `KpiFormModal.tsx`, `forms.tsx`
- **Daily KPI yang lupa diisi lebih dari satu hari.** Form menampilkan hari kerja (Senin–Jumat) bulan berjalan yang belum diisi, sebagai tombol tanggal; satu klik memilih tanggal itu. Aturan lama tetap: entri hanya untuk bulan berjalan dan tidak untuk hari depan, jadi hari yang terlewat bisa diisi sampai akhir bulan. `daily/entry.ts`, `DailyKpiPages.tsx`
- **Update Progress menutup sendiri setelah tersimpan.** Form tertutup begitu data tersimpan; daftar dimuat ulang di belakang dan notifikasi tersimpan muncul setelah datanya baru. Sebelumnya form menunggu dua kali muat ulang snapshot penuh (satu di server, satu di browser). `D4DataProvider.tsx`
- **Halaman History satu pola.** Judul kartu mengikuti nama modul: Performance Review history, Daily KPI history, Competency Gap history, Development Requirement history, Training history, dan Employee history di profil. Revisi training ditulis "Revision n" seperti requirement, dan log revisi memakai tanggal dan jam. Keterangan di daftar tidak lagi berkata "sudah masuk riwayat", karena View History adalah halaman lain. `*Pages.tsx`

## Design System terbaru, tampilan ponsel, dan Figma 1:1 · 23 Nov 2026

- **Shell mengikuti Design System PISD terbaru** (node `5858:737`; node sidebar lama `5429:830` sudah dihapus dari file DS). Header sidebar kembali memakai logo ANDIMA 52×35 di samping wordmark ANDIMA dan "Logistics Suite". Tombol menu biru `#3b6ff5` (24×24, radius 5) selalu tampil di topbar: di layar ≥1024 px tombol ini menutup dan membuka sidebar, dan pilihannya diingat per browser (`d4-sidebar-collapsed`); di bawah 1024 px sidebar tetap drawer. "ANDIMA HRMS" 16 px dan garis pemisah `#d9e2fc`. `AppShell.tsx`
- **Toast mengikuti DS** (node `6410:132`): judul SUCCEED atau FAILED, isi `#ecfdf5`, garis `#a7f3d0`, radius 12. Toast pindah ke kanan bawah, karena di kanan atas toast menutupi lonceng notifikasi. Isinya solid, bukan 70% seperti di DS, karena toast muncul di atas tabel dan teks tabel tembus terbaca. `layout.tsx`
- **Belum diterapkan dari DS: pilihan bahasa EN/ID dan Top Quick Search Bar.** Belum ada squad yang memasangnya, Docmost belum punya keputusannya, dan pertanyaan bahasa ke Mas Bram belum dijawab. Terjemahan setengah jadi lebih membingungkan daripada satu bahasa.
- **Daftar di ponsel jadi kartu.** Di lebar 639 px ke bawah, setiap baris kelima daftar dan People Dashboard tampil sebagai satu kartu: kolom pertama (nama dan ID) di atas dengan menu ⋮, kolom lain di bawahnya sebagai pasangan label dan nilai. Centang per baris dan "Select all" tetap ada. Tabel lebar dengan scroll ke samping tetap dipakai mulai 640 px. Hanya satu bentuk yang dirender, jadi test id tidak dobel. Dicek di 390 px untuk semua route. `DataTable.tsx`
- **Daily KPI: "Lewati tanggal libur".** Keterangan hari yang belum diisi kini menyebut bahwa tanggal libur dilewati saja. Aturan bulan berjalan tidak diubah: aturan itu ada di database dan migrasinya, dan membukanya untuk bulan lalu berarti periode yang sudah difinalisasi bisa berubah. `DailyKpiPages.tsx`
- **Keputusan tanpa perubahan kode.** Pegawai yang belum punya development requirement tetap tidak bisa langsung ditambahkan ke training; Add Participants hanya menampilkan requirement terbuka dan arahnya buat requirement dulu lewat Add Requirement, supaya setiap training tetap punya sumber. Cabang lama `fix/D4-urutan-priority` dibiarkan, karena menghapusnya tidak bisa dibatalkan.
- **Figma 1:1.** Di file D4 V2, page `D4`, section baru **D4 Web 1:1 (fix/D4-masukan-pst2, 23 Nov 2026)** berisi 36 frame yang ditangkap dari halaman lokal cabang ini sebagai layer editable: 21 layar desktop 1440 (semua list, detail, history, dan modal), 9 state (Loading, Error, hasil pencarian kosong, Not found, panel Filter, panel notifikasi, toast SUCCEED, konfirmasi logout, sidebar tertutup), dan 6 layar ponsel 390. State Loading dan Error dirender dari markup `LoadingView` dan `StateView` di halaman yang sama, karena mode data contoh tidak bisa gagal memuat. Section 17 Nov diberi nama "arsip"; 36 frame asli dan prototype link-nya tidak diubah.
- **Judul pengingat training diganti "Belum punya training".** Di produksi, lonceng menulis "4 pegawai butuh training" sementara kartu **Need training** di People Dashboard menulis 5. Keduanya benar: kartu menghitung pegawai yang masih punya requirement terbuka (permintaan klien, UAT-19), lonceng dan alert dashboard hanya yang requirement-nya belum punya training. Judul lonceng kini "{n} pegawai belum punya training", alert dashboard **Belum punya training**, dan kalimat di bawahnya "menunggu training". Label kartu tidak diubah. `AppShell.tsx`, `summary.ts`

## Bug QA di Planka · 23 Nov 2026

Sumber: dua kartu bug terbuka di board Planka Squad D4 (QA, 17 Nov 2026) dan catatan PST 2 tentang "/ 100".

- **BUG-FN-D4-001: angka nol di depan pada Actual dan Score.** Field Actual di Performance Review dan Score di Daily KPI tidak lagi menampilkan "00085" atau "00000". Nol di depan angka lain dibuang saat diketik atau ditempel ("00085" menjadi "85"), dan deretan nol menjadi satu "0" yang ditolak saat Save dengan pesan rentang 1–100. Di Performance Review, input angka menyimpan 85 di state tetapi layar tetap menulis "00085"; teks yang sudah dibersihkan kini ditulis balik ke field. Kedua form memakai satu aturan, `typedScore`. Weighted dan Total tidak berubah. `scale.ts`, `KpiFormModal.tsx`, `DailyKpiPages.tsx`
- **BUG-FN-D4-002: Score dan Comment Daily KPI kosong setelah Save dan saat dibuka lagi.** Form "My KPI today" kini kosong saat halaman dibuka, setelah Save, dan saat tanggal dipilih, juga untuk hari yang sudah punya entri. Untuk hari seperti itu muncul pemberitahuan bahwa menyimpan akan mengoreksi entri tersebut, dengan totalnya, dan tombolnya **Save correction**. Skor dan komentar tersimpan hanya dimuat lewat **Correct** di tabel This period, lengkap dengan "Saved: N" dan perbandingan total seperti sebelumnya. Riwayat tetap utuh di halaman History. Sebelumnya form memuat skor tersimpan setiap kali dibuka. `daily/entry.ts` (`openDailyForm`), `DailyKpiPages.tsx`
- **People Dashboard: skala di judul kolom.** Kolom Total KPI di tabel People Dashboard kini berjudul **Total KPI (/100)** dan barisnya hanya menulis angka, sama dengan daftar Performance Review sejak 22 Nov. Baris yang tersimpan dengan skala lain (V5.1, 1–5) tetap menulis "/ 5". Aturannya kini satu fungsi bersama, `listScore`. `selectors.ts`, `DashboardPages.tsx`, `PerformancePages.tsx`
- **Belum diubah:** tabel This period dan Daily entries di halaman Daily KPI masih menulis "/ 100" per baris. Tidak ada laporan untuk tabel itu, jadi dibiarkan sampai ada keputusan.

## Passed tidak langsung menawarkan Retraining · 23 Nov 2026

Sumber: pertanyaan 23 Nov "kalau Passed kenapa ada Retraining", yang juga disorot PST 2 dan pada 22 Nov hanya dijawab dengan label. Dasarnya wawancara 14 Okt part 2: training Completed belum membuktikan gap tertutup (00:51:27), dan sesudah training ada reassessment, "Apakah harus dilakukan retraining? Ataukah sudah memenuhi?" (00:53:31).

- **Saat hasil Passed dicatat** (Update Progress satuan dan bulk): pilihannya **Gap closed: Meets requirement** (tetap butuh level D3 yang memenuhi) atau **Decide later**. **Gap still open: Retraining** tidak ditawarkan lagi di sini. Sebelumnya Retraining bisa disimpan di Save yang sama dengan level sebelum training. Dicoba 23 Nov di data contoh: training Coretax Kak Dian, "current 3", dan training ulang langsung dibuat.
- **Retraining sesudah Passed** ada di langkah reassessment, yaitu Next step untuk training Passed yang menunggu keputusan. Untuk requirement dari Competency Gap, pilihan ini aktif bila ada penilaian kompetensi yang disimpan di Competency Gap **sesudah** hasil Passed dan levelnya masih di bawah requirement. Data level D3 tidak punya tanggal, jadi penilaian yang disimpan di D4 menjadi satu-satunya bukti bertanggal. Bila level sudah memenuhi, yang aktif Meets requirement. Requirement dari role change atau performance context tidak punya data level di D4, jadi hanya syarat langkah reassessment yang berlaku.
- **Satu aturan untuk layar dan server:** `retrainingBlockedReason` di `rules.ts`, dipakai `planTrainingCompletion` (API dan fixture) dan form Update Progress. Server menolak Retraining yang belum memenuhi syarat dengan 422 sebelum menulis apa pun.
- **Akibatnya:** Retraining sesudah Passed butuh satu Save tambahan, yaitu penilaian di Competency Gap. Meets requirement dan alur Not Passed tidak berubah.
- **Penilaian di hari yang sama:** bila penilaian dengan hasil sama sudah tersimpan hari itu sebelum hasil Passed dicatat, tombolnya menjadi Saved Today. Pesan Retraining dan tooltip tombol menyebut jalan keluarnya: isi **Assessed with** (misalnya atasannya), lalu penilaian tersimpan sebagai penilaian baru, di layar maupun di server. Dicoba 23 Nov di data contoh.
- Tes: `training-completion` (aturan dan alur dua langkah), `development-next-step`, `fixture-source`, `api.test` (422 tanpa tulis). TC-D4-005-16.
- `rules.ts`, `TrainingModals.tsx`, `BulkModals.tsx`, `TrainingPages.tsx`, `DevelopmentPages.tsx`, `CompetencyPages.tsx`, `server/training-records/index.ts`, `fixture-source.ts`

## Kartu ringkasan People Dashboard bisa dibuka · 23 Nov 2026

Sumber: saran Pak Emanuel ke Skuad 4 (17 Nov 2026), "bisa dilihat di mana siapa yang butuh training?", diingatkan lagi oleh Gebby pada 23 Nov.

- **Employees** melompat ke tabel pegawai di bawahnya.
- **Need training** membuka daftar pegawai yang punya development requirement belum selesai. Tiap requirement menampilkan training terakhirnya selain Cancelled, atau "Belum punya training". Training yang Completed ikut menampilkan hasilnya, sehingga Not Passed tidak terbaca selesai. HR dan Manager bisa langsung **Create Training** untuk requirement tanpa training, atau **Update Progress** untuk training yang Planned atau In Progress.
- **Training in progress** membuka daftar training In Progress per pegawai, masing-masing dengan **Update Progress**.
- **Performance Review complete** membuka daftar periode yang ditampilkan: Belum direview lebih dulu (**Finalize** bila sudah ada skor Compiled dari Daily KPI, **Add Performance Review** bila belum), lalu Data tidak valid, lalu Sudah direview dengan Total KPI dan kategorinya. Pegawai yang posisinya tidak punya KPI disebut di catatan bawah.
- Form aksi menggantikan daftar selama terbuka. Setelah Save atau Cancel, dialog kembali ke daftar, dan Save menambahkan pemberitahuan "tersimpan" dengan link View Detail. Tidak pernah ada dua dialog bertumpuk.
- Angka kartu dan isi daftarnya berasal dari satu fungsi (`tileMembers` di `summary.ts`), jadi keduanya tidak bisa berbeda. Kartu bernilai 0 tidak bisa diklik. Kartu Performance Review tetap bisa dibuka selama ada pegawai yang bisa direview, karena isinya dimulai dari yang belum direview.
- Tombol aksi mengikuti aturan halaman sumbernya: hanya HR dan Manager, tidak di baris diri sendiri, dan tidak untuk Director yang read-only.
- Footer dialog menautkan halaman lengkapnya: Development Requirement, Training Tracking dengan filter In Progress (`/training?status=In%20Progress`, yang kini dibaca halaman Training), dan Performance Review untuk periode itu.
- Form Performance Review kini menerima periode awal. Add Performance Review dari dashboard membuka periode yang sedang ditampilkan dashboard, bukan selalu bulan ini.
- Dicek di mode pratinjau pada lebar 1440, 768, dan 390 px, juga dengan keyboard: Enter membuka daftar, Escape menutup, dan fokus kembali ke kartu. Menyimpan dari dialog belum dicoba.

## Paginasi, info berulang, dan toggle bahasa · 24 Nov 2026

- **Pemilih baris per halaman** mengikuti contoh yang dibagikan di kelas: `[10 ▾] per page` di kanan bawah tabel, pemilih di depan labelnya. Pilihannya 10, 20, 50, 100. Testid tidak berubah (`select-page-size`, `options-page-size`).
- **Info yang sama di setiap baris dihapus:**
  - List Performance Review tidak lagi menulis "from 6 daily entries" di bawah skor. Kolom Period hanya muncul bila daftar tidak difilter ke satu periode.
  - People Dashboard tidak lagi punya kolom Period; periodenya sudah ada di tombol Period.
  - Tabel tim Daily KPI memindahkan jumlah hari kerja dan target 85 ke judul kolom: **Days filled (/N)** dan **Compiled score / Gap vs 85**. Selnya hanya berisi angka per pegawai.
- **Toggle bahasa EN | ID** di topbar, default ID. Urutannya EN di kiri dan ID di kanan (permintaan Delta 24 Nov); testid tidak berubah. Mengikuti keputusan diskusi kelas 21 Nov 2026: React Context API, terjemahan disimpan di frontend. Cookie dan localStorage `andima-hrms-language` sama dengan D3, jadi satu pilihan berlaku di kedua modul begitu domainnya sama. Server membaca cookie, sehingga halaman tidak berkedip dari bahasa lain saat dimuat.
  - Semua layar D4 ikut diterjemahkan: label, teks bantuan, empty state, toast, aria-label, halaman 404, dan nama bulan (Mei, Agu, Okt, Des).
  - Yang tidak diterjemahkan: nama modul, kosakata workflow, nama KPI dan kompetensi, data tersimpan, nilai filter, dan pesan dari server (bahasa Indonesia). Detailnya di UI-D4-001 §6.
  - Bahasa Inggris memakai bentuk tunggal saat jumlahnya 1 ("1 employee has", bukan "1 employees have"), lewat `enOne` di kamus.
  - Testid tidak berubah antarbahasa. Dicek di browser 24 Nov: set `data-testid` di enam halaman list, detail training, profil pegawai, dan modal Performance Review identik di ID dan EN. Diff kode juga tidak mengubah satu pun testid literal.
  - Kartu ringkasan dashboard dan tiga dialognya (PR #68, masuk main lebih dulu) ikut diterjemahkan saat main digabung ke cabang ini. Testid dialog Need training, Training in progress, dan Performance Review identik di ID dan EN.
  - Tes baru `tests/d4/i18n.test.ts`: setiap teks yang dilewatkan ke `t(...)` punya entri kamus, tiap teks hanya ada di satu file fitur, placeholder terjemahan sama dengan sumbernya, dan bentuk tunggal Inggris dipakai saat jumlahnya 1. TC-D4-UIQ-15 s.d. 19.
- `modules/d4/web/i18n/`, `modules/d4/shared/text.ts`, `app/(d4)/layout.tsx`, `app/not-found.tsx`, `DataTable.tsx`, `selectors.ts`, `rules.ts`, `bulk.ts`, dan halaman serta modal di `modules/d4/web/features/`

## Pengingat Daily KPI jadi satu kalender · 24 Nov 2026

- **Dua kotak kuning digabung.** "Daily KPI hari ini belum diisi" dan "N hari kerja bulan ini belum diisi" kini satu kotak: "Daily KPI hari ini dan N hari kerja lain bulan ini belum diisi." Kalau hanya hari ini yang kosong, kalimat lama tetap dipakai.
- **Deretan chip tanggal diganti kalender Sen–Jum.** Satu baris per minggu dari tanggal 1 sampai hari ini, jadi tanggal yang bolong sejajar dengan harinya. Hari yang belum diisi berupa tombol, hari yang sudah diisi redup dengan centang, dan hari ini diberi titik. Tanggal yang sedang dibuka di form tampil terpilih.
- **Sel tanpa bingkai, mengikuti pola kalender Carbon dan Total Synergy.** Hari yang belum diisi berupa kotak putih bertulisan tebal, hover berlatar biru muda, dan tanggal terpilih berlatar `primary-600` dengan teks putih (kontras 5,2:1). Sebelumnya terpilih dan hover sama-sama bergaris biru sehingga sulit dibedakan. Fokus keyboard memakai garis biru 2 px dengan jarak 2 px.
- Tinggi sel 40 px di ponsel dan 32 px mulai 640 px. Teks hari yang sudah diisi memakai `text-ink-2` (kontras 6,9:1 di latar kuning; `text-ink-3` hanya 4,4:1).
- Testid `daily-reminder`, `daily-missed`, dan `missed-YYYY-MM-DD` tetap; sel hari ini memakai `daily-today`. TC-D4-008-12 diperbarui, TC-D4-008-22 baru.
- Dicek di mode pratinjau pada 375, sekitar 400, dan 1280 px dalam ID dan EN, termasuk menyimpan satu tanggal lalu melihatnya berubah jadi centang. Belum ada desain Figma untuk bagian ini; frame Daily KPI di Figma D4 V2 (302:2) tidak punya kotak pengingat.
- `modules/d4/web/features/daily/DailyKpiPages.tsx`, `modules/d4/web/i18n/dictionary/daily.ts`

## Core KPI dari definisi D1 · 24 Nov 2026

Permintaan: data KPI D4 tidak lagi dummy, melainkan diambil dari KPI Definition D1, dan D1 bisa mengambil skor Daily KPI dan Performance Review dari D4. Keputusan Delta 24 Nov:
- berlaku mulai periode November 2026;
- jumlah KPI mengikuti D1 asal total bobotnya 100;
- posisi yang belum dipetakan D1 memakai katalog D4 sementara.

- **Katalog dari D1** (`supabase/migrations/20261124130000_d4_kpi_from_d1.sql`, **diterapkan di production 24 Nov 2026** lewat SQL Editor dengan izin PO):
  - Posisi D3 yang dipetakan D1 lewat `d3_d1_position_mappings` memakai `d1_kpi_definitions`. Syaratnya: posisi D1 Active, KPI aktif, dan total bobot 100.
  - Nomor perannya 1000 + digit job code (JP011 → 1011), supaya tidak bentrok dengan peran D4 1–10.
  - Di live 24 Nov ada 8 posisi yang memenuhi: tujuh dengan 5 KPI dan IT dengan 3 KPI. Posisi lain tetap memakai peran katalog D4 V6.
  - View `d4_kpi_catalog_rows` dan `d4_kpi_position_roles` menggabungkan katalog D4 dan D1. Trigger skor dan policy Daily KPI membaca view itu.
  - Trigger juga menyimpan `d1_kpi_id` di setiap baris, sehingga skor tetap tertaut ke KPI D1 walau namanya diubah.
- **Jumlah KPI bebas, bobot tetap 100:** aturan "tepat 5" dihapus di constraint, trigger, server (`kpi-assessments`, `kpi-daily`), repository, fixture, form, Finalize, ringkasan dashboard, dan view MID `20261116120000` (yang juga belum diterapkan). Total scorecard di form baru muncul setelah semua baris terisi dan bobot set-nya 100.
- **Untuk D1:** view `d4_kpi_scores_for_d1` memuat semua kolom `d1_kpi_scores` dengan nama dan tipe yang sama (dicek di live 24 Nov), ditambah kolom D4. Isinya satu baris per KPI untuk setiap Daily KPI (koreksi terbaru per tanggal) dan setiap Performance Review yang completed. Kolomnya ada di API-D4-001 §8.
  - Yang bisa membaca: HR, Manager, Management, pemilik data, dan `service_role`. `anon` tidak punya akses.
- **Sumber KPI terlihat di layar:**
  - Daily KPI menampilkan sumbernya di field Catalog; Performance Review menampilkannya di bawah Position KPI. Isinya `Definisi KPI D1 JP011 · skala 1–100`, `Katalog D4 V6, posisi belum dipetakan D1 · skala 1–100`, atau `KPI Scorecard V5.1 · skala 1–5`, dalam ID dan EN.
  - Teks yang menyebut "lima/5 Core KPI" diganti.
- **Urutan rilis:** aplikasi boleh di-deploy sebelum migrasi. Selama view belum ada (PGRST205), loader katalog kembali membaca tabel, jadi production tidak berubah sampai migrasi diterapkan. Langkah, cek, dan rollback ada di MIGRATION-RUNBOOK-D4, bagian "KPI dari D1".
- **Uji:**
  - Migrasi diuji di Postgres 16 lokal dengan kasus T1–T15. T15 memastikan `id` view D1 unik per baris.
  - Ada 9 tes vitest baru:
    - set 3 KPI diterima dan set 5 baris ditolak di API Performance Review dan Daily KPI;
    - lewat view, Daily KPI HR Manager tersimpan dengan peran 1011 dan Performance Review Tax Manager dengan peran 1007, sedangkan peran D4 lamanya ditolak;
    - peran D1 dan label sumber, posisi yang belum dipetakan, `scorableSet`, serta loader view dan fallback ke tabel.

    Total 648 tes lulus.
  - Preview lokal 24 Nov: Daily KPI Mrs. Maya (HR Manager) menampilkan 5 KPI HR dari D1. Setelah Save, totalnya 84,50, sama dengan hitungan manual. Performance Review Kak Ismi (Billing) menampilkan peran D4 dengan label belum dipetakan. Dicek di lebar desktop 1225 px (ID dan EN) dan di 375 px untuk form Performance Review.
  - Fixture preview mengikuti live: Billing belum dipetakan.
  - TC-D4-002-26 s.d. 29.
- `modules/d4/kpi/catalog.ts`, `modules/d4/server/kpi-catalog/`, `kpi-assessments/`, `kpi-daily/`, `modules/d4/supabase/repository.ts`, `modules/d4/web/data/fixture-source.ts`, `modules/d4/web/features/{kpi,daily,dashboard,performance}/`, kamus i18n, `AppShell.tsx`

## Celah RLS: registrasi belum disetujui dan menilai diri sendiri · 20 Nov 2026

- **Migrasi `20261120120000_d4_rls_approved_and_not_self.sql`, belum diterapkan: perlu izin PO.** Menutup dua aturan yang selama ini hanya dicek API. Akun yang sudah login bisa memanggil PostgREST langsung dengan sesi dari cookie browser.
  - **Identitas D4 hanya dari registrasi yang disetujui.** Hanya baris `b2_register` dengan status APPROVED atau PROVISIONED yang memberi employee id dan role (`d4_current_employee_uuid`, `d4_current_role`). Sebelumnya, baris PENDING dengan posisi POS-HR langsung menjadi HR di D4. Policy INSERT B2 `Izinkan authenticated insert register` (`check (true)`) membuat siapa pun yang login bisa membuat baris itu sendiri. Policy tersebut milik B2 dan perlu ditutup oleh B2.
  - **Tidak boleh menulis catatan HR milik sendiri.** Policy INSERT KPI, performance, competency, development requirement, training, dan riwayat requirement/training sekarang menolak `employee_id` yang sama dengan penulisnya. Aturan ini sama dengan `assertNotSelf` (SR-D4-EMP-23). Daily KPI tetap diisi sendiri dan tidak diubah.
  - **Diuji di Postgres 16 lokal** dengan salinan policy INSERT yang aktif pada 20 Nov (13 kasus). Sebelum migrasi, 12 kasus diterima. Itu termasuk manager menilai KPI sendiri, HR mengevaluasi diri sendiri, dan akun PENDING ber-POS-HR menambah training. Sesudah migrasi, 8 kasus menulis catatan sendiri atau memakai akun PENDING ditolak. Penilaian dan riwayat untuk pegawai lain tetap diterima. Mendaftar sebagai PENDING tetap diterima karena tabel itu milik B2.
  - Pada 20 Nov, semua baris `b2_register` yang dibaca D4 berstatus APPROVED atau PROVISIONED, jadi tidak ada akun aktif yang kehilangan akses.

## Masukan Pak Emanuel di Show N Tell · 17 Nov 2026 (PR #63)

PR #63 menjawab masukan ini pada 20 Nov, tetapi sebelum digabung, PR #65, #68, #69, dan #70 sudah mengerjakan butir yang sama dengan cara lain. Saat PR #63 digabung ke main pada 24 Nov, versi main dipertahankan di semua bagian yang bentrok. Yang baru dari PR #63 hanya popup **Lihat semua N pegawai** di alert dashboard.

- **Filter, bukan tautan, untuk riwayat.** Sudah di PR #65: tautan Show Completed dan Show Cancelled dihapus, dan baris yang selesai dibuka lewat Status di panel Filter.
- **Retraining setelah Passed.** Sudah di PR #65: `retrainingBlockedReason` di `modules/d4/shared/rules.ts` juga dipakai server (`planTrainingCompletion`). Retraining baru bisa dipilih setelah ada penilaian ulang kompetensi sesudah training, dan ditolak bila level sudah memenuhi.
- **Training untuk lebih dari satu orang.** Sudah di PR #65: **Add Training** di Training Tracking (`btn-add-training`) untuk requirement beberapa pegawai, dan **Add Participants** di detail training (`btn-add-participants`). Field "Other participants" dari PR #63 tidak dipakai.
- **Siapa yang butuh training.** Sudah di PR #65 dan #68: alert **Belum punya training** (`alert-requirement-no-training`), dan kotak Need training yang membuka daftar pegawainya (`summary-dev`, `summary-dialog-dev`). Tombol "Lihat siapa saja" dari PR #63 tidak dipakai.
- **Baru dari PR #63: semua nama di balik alert.** Alert yang menyangkut lebih dari tiga pegawai kini punya tombol **Lihat semua N pegawai** (`btn-alert-people-<key>`). Popup-nya (`alert-people`) memuat semua nama, masing-masing dengan **Buka**: daftar sumber alert yang disaring ke pegawai itu (`?q=<nama>`, periode alert tetap terbawa). Tombol **Close** `btn-close-alert-people`. Teksnya ikut toggle ID dan EN. TC-D4-008-23.
- **Total KPI tanpa skala di setiap baris.** Sudah di PR #65: judul kolom **Total KPI (/100)**, baris berskala 1–5 tetap memakai akhiran sendiri.
- **Alasan Period, Evaluation date, dan Evaluator.** Sudah di PR #65: keterangan di bawah ketiga field di form Performance Review.
- **Daily KPI yang lupa diisi lebih dari sehari.** Sudah di PR #65, lalu menjadi kalender Sen–Jum di PR #70 (`daily-missed`, `missed-YYYY-MM-DD`). Tombol `btn-fill-missed-<tanggal>` dari PR #63 tidak dipakai.
- **Bahasa judul dialog konfirmasi.** Sudah lewat toggle bahasa (PR #69 dan #72): judul dan tombol mengikuti bahasa yang dipilih, misalnya "Buang perubahan?" di ID dan "Discard changes?" di EN.

## Daftar di form bulk bisa dicentang · 24 Nov 2026

- Update Progress (Training Tracking) dan Add Training dari Development Requirement sebelumnya hanya menampilkan lima baris pertama lalu "dan N lainnya". Kini semua yang dipilih tampil sebagai checkbox dalam daftar yang bisa digulir, dan semuanya tercentang di awal. Melepas centang mengeluarkan baris itu dari simpanan kali ini tanpa kembali ke tabel; tombol Save mengikuti jumlahnya.
- Baris training memuat tanggal dan status di bawah namanya, karena satu pegawai bisa punya beberapa training dengan nama yang sama.
- Baris yang tidak dicentang tidak disimpan dan tetap terpilih di tabel.
- Testid `bulk-targets` tetap; tiap baris `bulk-target-<id>`. Judulnya "{n} dari {total} training dipilih" / "{n} of {total} trainings selected".
- Dicek di mode pratinjau: Update Progress dengan 1 dari 2 training (hanya Kak Ismi yang berubah jadi In Progress), Add Training 2 dari 3 requirement, ID dan EN, 375 px tanpa scroll horizontal.
- `modules/d4/web/features/training/BulkModals.tsx`, `TrainingPages.tsx`, `modules/d4/web/data/bulk.ts`, `modules/d4/web/i18n/dictionary/shared.ts`

## Kalender Daily KPI mengikuti design system · 24 Nov 2026

- **Kotak kuning hanya berisi pengingat.** Kalender keluar dari kotak itu dan menjadi panel putih bergaris tipis dengan judul bulan, mengikuti komponen Base Calendar di Design System kelas (PISD, node `5277:644`) dan popup DateField di aplikasi. Sebelumnya kotak putih bertumpuk di atas latar kuning.
- **Sel tanpa kotak, seperti Base Calendar.** Tanggal yang belum diisi bertulisan tebal dengan hover biru muda. Tanggal terpilih berupa kotak biru `primary-600` bersudut 8 px. Hari ini ditandai cincin biru (pengganti titik), jadi tetap terlihat saat tanggal lain dipilih. Hari yang sudah diisi tetap redup dengan centang (`text-ink-3`, kontras 4,76:1 di putih).
- **Penanda yang tidak bisa salah baca.** Tiap keadaan punya bentuk sendiri dan dijelaskan di keterangan bawah kalender (`daily-calendar-legend`): titik kuning = belum diisi (warnanya sama dengan kotak pengingat, kontras 5,35:1), centang = sudah diisi, cincin = hari ini, kotak biru = tanggal yang sedang dibuka di form. Kotak biru diberi nama "Dibuka di form" agar tidak terbaca sebagai sudah tersimpan. Pembaca layar mendengar "Rab, 11 Nov, Belum diisi".
- **Sisi kanan tidak kosong lagi** (masukan Kei). Mulai 768 px, field Tanggal, KPI posisi, dan Katalog berada di kanan kalender, jadi tanggal yang diklik langsung terlihat di sebelahnya. Di bawah 768 px urutannya ke bawah.
- Testid tetap: `daily-missed`, `daily-reminder`, `missed-YYYY-MM-DD`, `daily-today`, `input-daily-date`. TC-D4-008-22 diperbarui.
- Dicek di mode pratinjau pada 1225, 768, dan 375 px dalam ID dan EN: memilih 10 dan 12 Nov, hover, menyimpan 10 Nov sampai jadi centang dan jumlah turun dari 16 ke 15, tanpa scroll ke samping.
- `modules/d4/web/features/daily/DailyKpiPages.tsx`

## Kolom Metode menunjukkan bahwa ia punya pilihan · 24 Nov 2026

- Di Add Development Requirement dan Retraining, kolom Metode kosong tampak seperti kotak rusak di samping dropdown PIC. Kini kolom itu menampilkan "Pilih atau ketik metode" (EN "Select or type a method") dan panah dropdown yang berputar saat daftar terbuka. Isian bebas tetap boleh.
- `modules/d4/web/ui/forms.tsx` (`SuggestField` menerima `placeholder`), `DevelopmentModals.tsx`.

## Periode terbuka dan tertutup, tanggal evaluasi tidak bisa mundur · 24 Nov 2026

Review dosen 24 Nov 2026: periode penilaian dibuka dan ditutup, dan tanggal evaluasi yang bisa dimundurkan dianggap celah integritas.

- **Period hanya periode terbuka.** Form Performance Review tidak lagi memakai pemilih bulan bebas (dulu bisa sampai 2024). Pilihannya bulan ini dan bulan lalu, ditambah periode lama yang dibuka kembali HR. Pemanggil yang meminta periode tertutup, misalnya dari filter dashboard, membuka form di bulan ini dengan peringatan.
- **Server ikut menolak.** `POST kpi-assessments` dan `performance-evaluations` menjawab 422 untuk periode tertutup, belum dimulai, atau sebelum September 2026, sebelum aturan revisi. Aturannya satu fungsi, `periodState` di `modules/d4/shared/rules.ts`, dipakai form, server, dan mode pratinjau.
- **Evaluation date = hari penyimpanan.** Field-nya dikunci dan menampilkan hari ini. Server mengabaikan tanggal dari klien dan menyimpan hari ini (WIB). Finalize from Daily KPI juga memakai hari ini, tidak lagi tanggal terakhir periode. Test id `input-evaluation-date` tetap ada.
- **Membuka kembali periode lama:** tabel `d4_period_reopenings` di migrasi `20261124150000` (belum diterapkan, butuh izin PO). Langkah dan SQL-nya ada di MIGRATION-RUNBOOK-D4. Layar HR untuk membuka periode belum dibuat.
- **Dampak:** mulai deploy, September tertutup (18 scorecard tersimpan tetap bisa dilihat). Oktober tertutup pada 1 Desember.
- TC-D4-002-30 s.d. 33. Diuji: unit test aturan (batas bulan, 1 Desember dalam WIB, pergantian tahun, pembukaan aktif dan kedaluwarsa, baris terbaru menang), API, mode pratinjau, dan migrasi di Postgres lokal.

## Cek sebelum simpan di Update Progress massal, dan training untuk semua dari kartu · 24 Nov 2026

Dari rekaman asistensi 21 Nov dan audio 24 Nov 2026.

- **Update Progress massal memberi tahu lebih dulu.** Dulu training yang ditolak (misalnya Meets requirement padahal level D3 belum memenuhi) baru ketahuan setelah Save. Kini form menjalankan aturan yang sama dengan penyimpanan untuk tiap training yang dicentang. Yang akan ditolak diberi alasan di barisnya (`bulk-issue-<id>`), kotak `bulk-issues` menyebut jumlahnya, dan tombol Save hanya menghitung yang lolos. Training In Progress yang dipilih In Progress lagi tidak dihitung ditolak, karena memang dibiarkan.
- Aturannya tidak disalin: `completionContext` di `modules/d4/web/data/completion.ts` dipakai simpan di mode pratinjau dan cek di form. Test `bulk-progress-check` membandingkan hasil cek dengan simpan sungguhan untuk setiap training terbuka di fixture.
- **Kartu Need training: satu tombol untuk semua.** Bila ada dua atau lebih requirement terbuka tanpa training yang boleh ditulis pengguna, dialog kartu menampilkan "Buat training untuk semua (N)". Tombol itu membuka form Add Training massal yang sama dengan Development Requirement, lalu kembali ke daftar dengan jumlah yang tersimpan. Daftarnya dari `needsWithoutTraining` di `dashboard/summary.ts`.
- TC-D4-005-17 dan TC-D4-006-27. Dicek di mode pratinjau: dua requirement baru untuk Desty → tombol "Buat training untuk semua (2)" → Save → "2 training tersimpan"; Update Progress 4 training dengan Passed + Meets requirement → 2 ditandai beserta alasannya dan Save menjadi "Simpan 2 Training".
- `BulkModals.tsx`, `SummaryTiles.tsx`, `summary.ts`, `completion.ts`, `fixture-source.ts`, kamus `shared.ts` dan `dashboard.ts`.

## Logout otomatis saat tidak aktif · 24 Nov 2026

Asistensi 21 Nov 2026: setiap departemen harus logout otomatis bila pengguna terlalu lama AFK, dengan notifikasi, dan waktunya mengikuti WIB/WITA/WIT karena pegawai bisa berpindah pulau.

- **Batas 30 menit, peringatan 1 menit sebelumnya.** Dialog "Sesi akan berakhir" menyebut jam logout dan menghitung mundur. **Tetap masuk** melanjutkan sesi; **Logout sekarang** keluar saat itu juga. Gerakan mouse saat dialog terbuka tidak dihitung, jadi sesi hanya berlanjut lewat tombol.
- **Semua tab dihitung bersama.** Waktu aktivitas terakhir disimpan di `localStorage` (`d4-last-activity`), jadi bekerja di satu tab menjaga tab lain tetap login. Laptop yang bangun dari sleep melewati batas langsung logout.
- **Jam mengikuti zona perangkat**: WIB, WITA, WIT, atau GMT±n di luar Indonesia (`zoneLabel` di `modules/d4/web/data/idle.ts`).
- **Halaman login menjelaskan**: "Anda logout otomatis pukul 14:35 WITA karena tidak aktif selama 30 menit." Pesan hilang setelah login lagi.
- Angka 30 menit dan 60 detik adalah konstanta `IDLE_LIMIT_MS` dan `IDLE_WARNING_MS`, belum dikonfirmasi mas Bram. Berlaku juga di mode pratinjau.
- Tile **Pegawai** di People Dashboard kini memakai panah ke bawah (`summary-total-jump`), karena tile itu melompat ke tabel, bukan membuka daftar seperti tiga tile lain.
- Belum: logout manual seharusnya kembali ke landing page HRMS, tetapi URL landing page belum ada. Untuk sementara tetap ke `/login`.
- TC-D4-SEC-10. Dicek di mode pratinjau dengan jam halaman dimajukan: dialog muncul pada menit 29 dengan "04:44 WIB", Tetap masuk menutupnya, menit 30 membawa ke `/login` dengan pesan, dan pesan hilang setelah login lagi.
- `modules/d4/web/ui/IdleLogout.tsx`, `modules/d4/web/data/idle.ts`, `AppShell.tsx`, `app/login/page.tsx`, `SummaryTiles.tsx`, kamus `shared.ts`.

## Belum selesai

| Item | Alasan | Langkah berikut |
|---|---|---|
| KPI berdasarkan position **pada periode** | Butuh riwayat position per periode dari D3 | Open decision di FR-D4-002 |
| QA di data asli | Mode live butuh akun HR/Manager dan data seed | `npm run seed:d4 -- --apply`, lalu skenario QA di `drafts/planka/03-…` |
| Docmost dan Planka tim | Keputusan: draft dulu | Terapkan isi `drafts/` setelah disetujui PO |
| Sales Admin memakai KPI Sales & Marketing | V5.1 tidak punya role Sales Admin; pemetaan sementara | Keputusan PO (lihat `drafts/docmost/03-…`) |
| Cakupan Manager (O7) | Manager masih melihat semua employee; butuh data atasan dari D3 | Keputusan PO + `supervisor_id` dari D3 |
| Sisa setelah migrasi D4 | Ketujuh migrasi dan katalog V5.1 sudah diterapkan 10 Nov (lihat [MIGRATION-RUNBOOK-D4.md](MIGRATION-RUNBOOK-D4.md), bagian "Status"). Aturan akses sudah diuji di database dan scorecard V5.1 di periode V6 sudah dihapus. Yang belum: login UI dengan akun Director dan Employee | Uji dengan akun dari PO: Director tanpa tombol simpan untuk data orang lain, dan Employee ditolak mengisi tanggal besok |
| Konfirmasi alur Daily KPI | Dibangun dengan asumsi: pegawai isi sendiri, HR memvalidasi rata-rata periode | Konfirmasi klien; bila skor periode harus otomatis tanpa HR, ubah Performance Review |
| Definisi KPI dari D1 | Migrasi `20261124130000` diterapkan 24 Nov. Delapan posisi pegawai kini memakai KPI D1. Field Agent dipetakan tanpa KPI. Billing, General Director, dan Cash Associate belum dipetakan sehingga tetap memakai katalog D4. | D1 memetakan dan melengkapi posisi yang tersisa |
| Volume Daily KPI di snapshot | Snapshot memuat semua entri harian (sekitar 20 per pegawai per bulan) di setiap halaman; cukup untuk sandbox, tetapi tumbuh tanpa batas | Batasi ke periode berjalan + filter periode di API sebelum produksi |
| Alert ke MID, input level kompetensi, Employee ID di `/register` | Milik squad lain (MID, D3, B2) atau kontraknya belum ada | Koordinasi lintas squad |
| Kolom `review_status` (O8) dan unique index per periode/gap (O9) | Butuh migrasi Supabase bersama | Persetujuan PO/Back End |
| HR Associate tanpa KPI | V5.1 tidak mendefinisikan KPI untuk HR Associate | Form menampilkan "Belum tersedia untuk position ini" dan menolak simpan; tunggu KPI dari PO |

## KPI dari D1 aktif di production · 24 Nov 2026

Migrasi `20261124130000_d4_kpi_from_d1.sql` dijalankan di Supabase SQL Editor dalam satu transaksi, dengan izin PO, dan tercatat di `schema_migrations` (`created_by = d4-runbook`). Aplikasi tidak perlu di-deploy ulang karena kode PR #71 sudah membaca view baru begitu view itu ada.

- **Cek sesudah (read-only):**
  - Kelima view ada: `d4_kpi_d1_catalog`, `d4_kpi_d1_position_roles`, `d4_kpi_catalog_rows`, `d4_kpi_position_roles`, `d4_kpi_scores_for_d1`.
  - 20 posisi D1 aktif berbobot 100 masuk katalog (nomor peran 1001–1032).
  - Posisi pegawai yang memakai KPI D1: COM-CS-MGR, COM-SA, DIR-FAT, FAT-ACC-MGR, FAT-TAX-MGR, FAT-TRS-MGR, HCC-HR-MGR (5 KPI) dan IT (3 KPI). DIR-GEN, FAT-BIL-001, dan FAT-TRS-ASC tetap memakai katalog D4 V6.
  - Constraint baru aktif (jumlah baris minimal 1, `role_order > 0`). Data lama utuh: 95 scorecard dan 69 entri Daily KPI.
- **Belum dicek:** isi `d4_kpi_scores_for_d1` (akun baca yang dipakai untuk cek tidak boleh menjalankan `d4_current_role`) dan form di production dengan akun HR.
- **Rollback:** SQL-nya ada di MIGRATION-RUNBOOK-D4, bagian "KPI dari D1", dan sudah diuji di Postgres 16 lokal.


## Layar HR membuka kembali periode · 24 Nov 2026

PO mengizinkan migrasi `20261120120000` dan `20261124150000`. Sampai migrasi itu dijalankan, aturan default tetap berlaku dan tombol ini menjawab "database belum diperbarui".

- **Performance Review → Buka Kembali Periode** (hanya HR): pilih periode lama (Sep 2026 sampai dua bulan lalu), isi Dibuka sampai dan Alasan, lalu Buka kembali. Status tiap periode tampil di pilihan ("tertutup" atau "dibuka sampai …") beserta perubahan terakhir.
- **Tutup sekarang** muncul untuk periode yang sedang dibuka. Tombol ini menambah baris baru dengan tanggal kemarin, karena tabelnya insert-only dan baris terbaru yang berlaku.
- **API:** `POST /api/d4/period-reopenings` `{ period, openUntil, reason }`, HR saja (Manager dan Employee 403). Bulan ini, bulan lalu, periode sebelum Sep 2026, tanggal sebelum awal periode, dan alasan di bawah 5 karakter ditolak 422. `actor_employee_id` diisi database dari akun yang login.
- **Bukti:** `tests/d4/api.test.ts` (POST period-reopenings), `tests/d4/period-state.test.ts`. Dicek di pratinjau lokal: Sep 2026 dibuka sampai 30 Nov lalu muncul di form sebagai "dibuka kembali", Tutup sekarang mengembalikannya ke "tertutup", tampilan ponsel 375 px rapi.

## Logout tanpa konfirmasi · 24 Nov 2026

- Tombol **Logout** di sidebar langsung logout, tanpa dialog "Apakah Anda yakin ingin logout?" (permintaan 24 Nov 2026, menggantikan keputusan 13 Nov). Selama proses, tombol menulis "Sedang logout..." dan tidak bisa ditekan dua kali; bila gagal, tombol kembali menjadi "Logout".
- `data-testid` `logout-confirm`, `btn-logout-confirm`, `btn-logout-cancel`, dan `logout-progress` tidak ada lagi. Skrip Katalon cukup mengklik `btn-logout` lalu menunggu halaman login.

## Simpan massal lebih cepat · 24 Nov 2026

- **Masalah:** Update Progress massal dan "Buat training untuk semua" lambat. Setiap baris dikirim sebagai permintaan sendiri secara berurutan. Di server, setiap baris memuat seluruh data D4 dua kali: sekali untuk memeriksa aturan, sekali lagi untuk menyesuaikan status requirement. Untuk 17 baris itu berarti sekitar 34 kali muat penuh.
- **Perubahan:**
  - Endpoint baru `POST /api/d4/training-records/bulk` memproses semua baris dalam satu permintaan, dengan aturan yang sama per baris. Login dan data dimuat sekali. Data dimuat ulang hanya sebelum baris Completed milik pegawai yang sudah ditulis baris sebelumnya, karena hanya keputusan Completed yang membaca data yang bisa diubah baris sebelumnya.
  - Layar mengirim 10 baris per permintaan, dengan batas waktu 60 detik. Permintaan yang terputus tidak menghentikan server, jadi batas yang terlalu pendek bisa membuat pengguna menyimpan ulang baris yang sebenarnya sudah tersimpan.
  - Penyesuaian status requirement setelah setiap tulis training sekarang hanya membaca 4 tabel training dan requirement, bukan seluruh data. Ini juga mempercepat simpan satu baris.
  - Form "Buat training untuk semua" tertutup begitu tersimpan; daftar diperbarui di belakangnya, sama seperti Update Progress.
- **Peringatan sebelum Save tidak berubah:** Update Progress massal menandai baris yang akan ditolak beserta alasannya sebelum tombol Simpan ditekan. Di "Buat training", baris yang pasti ditolak (requirement Completed, diri sendiri) tidak bisa dipilih.
- **Bukti:**
  - `tests/d4/api.test.ts` (POST /training-records/bulk): satu muat snapshot untuk 3 baris, muat ulang hanya sebelum baris Completed pegawai yang sama, baris ditolak tidak menghentikan baris lain.
  - `tests/d4/bulk-request.test.ts`: 10 baris per permintaan, permintaan yang gagal di tengah.
  - Dicek di pratinjau lokal: peringatan muncul sebelum Save, dan simpan 2 training berhasil.
  - Kecepatan di production belum diukur dengan akun asli.

## Masukan dosen saat presentasi · 24 Nov 2026

- **Tanggal evaluasi bukan input lagi.** Form Performance Review menampilkannya sebagai teks seperti Penilai, karena input nonaktif bisa diaktifkan lewat Inspect. Server tetap menyimpan hari penyimpanan (WIB), apa pun kiriman klien. Test id berganti menjadi `readonly-evaluation-date` (TC-D4-002-32).
- **Pegawai yang sudah dinilai di periode itu tidak ditawarkan** di Tambah Performance Review, supaya tidak terpilih tanpa sengaja. Revisi tetap dibuka dari menu baris pegawai tersebut (TC-D4-002-34).
- **Actual hanya menerima angka.** Minus, huruf, `e` dan titik ditolak saat diketik, di Performance Review dan Daily KPI. Kolom Actual Performance Review kini `type="text"` seperti Daily KPI. Di production tidak ada skor minus yang tersimpan (dicek 24 Nov: 0 dari 495 baris), karena API dan database sudah menolak skor di luar 1–100 (TC-D4-002-35).
- **Skor bulat tanpa ".00".** Total, Terbobot, rata-rata dashboard, dan selisih revisi menampilkan "100" atau "82", bukan "100.00"; skor pecahan tetap dua desimal ("86.25"). Satu helper `scoreText` di `modules/d4/kpi/scale.ts` (TC-D4-002-36).
- **Detail Performance Review menunjukkan versi penilaian.** Baris baru **Version** berisi "First review" atau "Revision N", dan **Recorded** menampilkan tanggal beserta jamnya (TC-D4-002-37).
- **Training Planned tidak bisa bertanggal lampau.** Kalender di Tambah Training (satu dan massal) dan di Retraining menonaktifkan hari sebelum hari ini; API dan mode pratinjau menolak dengan "Tanggal training Planned tidak boleh sebelum hari ini." In Progress dan Completed tetap boleh tanggal lampau (TC-D4-005-18).
- **Training ganda ditolak.** Requirement yang sudah punya training dengan nama dan tanggal sama (tanpa beda huruf besar-kecil, yang Cancelled tidak dihitung) menolak training kedua; di simpan massal baris itu muncul di daftar gagal dengan alasannya (TC-D4-005-19). Data ganda yang sudah ada di production (dicek 24 Nov: satu pegawai punya 9 "Pelatihan rekonsiliasi" 25 Nov di 5 requirement) tidak dihapus otomatis.
- **Tidak diubah, dengan alasan:** tombol Kembali sudah sama di semua halaman detail dan riwayat (`DetailHeader`, `btn-back`); kolom angka selain Actual tidak ada; Daily KPI pada tanggal yang sudah terisi adalah alur koreksi yang memang dirancang (pemberitahuan `daily-already-saved` dan tombol Save correction).
- **Belum dikerjakan, menunggu keputusan:** status workflow ikut toggle EN/ID (bertentangan dengan UI-D4-001 §137 yang sengaja tidak menerjemahkannya) dan logout otomatis saat idle (milik MID).

## Status ikut toggle bahasa · 24 Nov 2026

- **Keputusan Delta 24 Nov:** status dan hasil ikut toggle EN/ID (masukan dosen saat presentasi, poin 9). Ini mengganti aturan UI-D4-001 §6 yang sebelumnya membiarkan status workflow berbahasa Inggris.
- **Yang berubah di mode ID:** badge status di semua list dan detail, pilihan Status/Priority/Result di form dan filter, legenda donut dashboard, dan field Status/Result/Priority di detail. Contoh: Completed → Selesai, Not Evaluated → Belum Dinilai, Not Passed → Tidak Lulus. Daftar lengkap ada di UI-D4-001 §6.
- **Yang tidak berubah:** nilai di database dan API, nilai filter, parameter URL, dan `data-testid`. `statusLabel` tetap mengembalikan kunci bahasa Inggris yang dipakai filter; teks tampilnya diterjemahkan lewat `t()`.
- **Dampak ke Katalon:** bahasa default adalah ID, jadi skrip yang memeriksa teks badge (mis. "Completed") sekarang membaca "Selesai". Skrip yang memakai `data-testid` atau nilai `<option value>` tidak terpengaruh.
- **Bukti:** `tests/d4/i18n.test.ts` (terjemahan status ID dan EN). Dicek di pratinjau lokal mode ID: dashboard, lima halaman list, detail training, dan detail development tidak lagi menampilkan kata status bahasa Inggris.

## Revisi dari grup WA: Logout, toast sukses, profil · 25 Nov 2026

- **Hover Logout terlihat jelas.** Saat hover atau fokus keyboard, tombol terisi `#d9364f` dan teksnya putih (4,57:1). Sebelumnya hanya muncul tint merah 10% yang terlalu tipis (Gebi, 24 Nov). Design System kelas (node `2053:802`) hanya menggambar Logout outline merah tanpa varian hover. `AppShell.tsx`
- **Toast sukses putih.** Latarnya putih dengan garis tipis, ikon centang, dan label SUCCEED/BERHASIL hijau; isi pesan berwarna teks biasa. Dasarnya daftar revisi mas Bram 21 Nov no. 6 dan polling kelas di rekaman 21 Nov ("desain sistemnya warna putih"). Toast hijau dari DS node `6410:132` (16–17 Nov) tidak dipakai lagi; node itu sudah tidak ada di file DS. Toast gagal tetap merah. `layout.tsx`
- **Halaman My Profile (`/profile`).** Dibuka dari avatar di kanan header. Isinya:
  - nama, peran, Employee ID, email akun, posisi, dan departemen, semuanya hanya baca (data diri diubah HR);
  - form ubah password: password saat ini, password baru, konfirmasi.
- **Aturan password baru sama dengan `/register`:** minimal 10 karakter, berisi huruf, angka, dan karakter khusus. Password baru juga harus berbeda dari yang lama, dan konfirmasinya harus sama.
- **Cara mengubahnya di live:** halaman login ulang dengan password saat ini untuk membuktikannya, lalu memanggil `auth.updateUser`. Password saat ini yang salah ditandai di field-nya. Di mode pratinjau tidak ada yang diubah; toast menyebutnya.
- **Tidak dikerjakan:** tombol IT "reset ke password default". D4 tidak punya peran IT, reset butuh service role di server, dan akun auth dipakai semua squad, jadi fitur ini milik HRMS/MID/IT. Pindah database ke Neon + Prisma juga belum (dikecualikan).
- **Test tanggal diperbaiki.** Tanggal Retraining di 3 file test (`api`, `training-completion`, `development-next-step`) adalah 24–27 Nov. Sejak aturan "Planned tidak boleh sebelum hari ini" (PR #86), test itu gagal begitu tanggal tersebut lewat. Tanggalnya kini 15 Jan 2030, begitu juga tanggal Planned 30 Nov dan 1 Des di test simpan massal (`api`, `bulk-progress-check`) yang akan gagal minggu depan.
- **Bukti:**
  - `tests/d4/profile-password.test.ts`.
  - Dicek di pratinjau lokal (1024 px dan 375 px): hover Logout berwarna `rgb(217,54,79)` dengan teks putih; validasi field; toast sukses putih.
  - Jalur live (login ulang + updateUser) belum dicoba dengan akun asli.

## Sisa temuan Show and Tell 27 Nov dan form satu alur (R3) · 29 Nov 2026

- **Form satu alur (revisi dosen 10 Nov, R3).** Pekerjaan ini sudah dibuat pada 11 Nov di branch lokal `fix/D4-alur-form`, tetapi belum pernah di-commit. Sekarang dipindahkan ke atas `main`.
  - `FormError` menggulir dirinya ke pandangan dan mengambil fokus setiap kali Simpan gagal, karena pada form yang lebih tinggi dari layar pesan error di atas tidak terlihat dari tombol Simpan di bawah.
  - Competency Gap: kartu Penilaian dengan tombol Simpan Penilaian dipindah ke bawah tabel Requirement vs capability, supaya pengguna membaca yang akan disimpan sebelum menyimpan.
  - Add Development Requirement: bila pegawai belum punya penilaian kompetensi, keterangannya memuat tautan langsung ke penilaian pegawai itu.
  - Performance Review: keterangan isian dari Daily KPI memuat tautan ke entri harian pegawai di tab baru, sehingga isian form tidak hilang.
  - Position Change Assessment: pesan "Pilih posisi baru." juga tampil di bawah kolomnya.
- **Butir 6, riwayat penilaian.** Riwayat Performance Review di halaman History kini dikelompokkan per periode, dengan jumlah versi per periode. Di atasnya ada keterangan bahwa penilaian ulang menambah versi baru (tidak menimpa), versi terbaru yang dipakai, dan satu periode hanya bisa direvisi satu kali. Versi dan tanggal simpan di halaman detail sudah ada sejak PR #86.
- **Butir 7, tombol Back.** Semua halaman detail sudah memakai tombol Back yang sama di `DetailHeader`. Satu-satunya yang berbeda adalah halaman "tidak ditemukan", yang masih memakai tautan teks; kini halaman itu memakai komponen `BackLink` yang sama.
- **Butir 8, angka bulat.** Sudah benar di `main` sejak PR #86 (`scoreText`): nilai bulat tampil tanpa desimal. Nilai pecahan tetap dua desimal ("82.50"), sesuai test `bug-qa-23nov`. Dicek di People Dashboard dan daftar Performance Review: tidak ada ".00".
- **Butir 9, mengetik Actual.** Penyebabnya: kolom skor menolak angka yang membuat nilai melewati skala. Jadi bila kolom sudah berisi 85, mengetik 9 tidak berbuat apa-apa, dan pengguna harus menghapus angka lama dulu. Kolom Actual di Performance Review dan skor di Daily KPI kini memilih seluruh angkanya saat difokus (`selectOnFocus`), sehingga ketikan baru menggantikan angka lama. Dicek di pratinjau lokal: kolom berisi 85, diklik, lalu diketik 99, dan hasilnya 99.
- **Butir 10, "Baru disimpan".** Aturannya tetap satu untuk kelima daftar (`pinJustSaved`): baris yang baru disimpan tampil paling atas dengan label itu sampai halaman ditinggalkan. Label kini menjelaskan aturan tersebut saat disorot.
- **Butir 11, Not Evaluated dan Insufficient Data.** Badge kedua status memuat penjelasan saat disorot. Daftar Competency Gap juga memuat satu baris keterangan untuk kedua status, karena penjelasan saat disorot tidak muncul di layar sentuh.
- **Butir 12, tombol Logout.** Tingginya kini 44 px, ukuran target sentuh yang dianjurkan, dan tombol berwarna merah penuh saat ditekan, karena ponsel tidak punya efek hover. Bentuknya tetap mengikuti design system kelas (tombol garis merah, frame "Standar Button"). Pada 30 November tinggi 44 px ini dikembalikan menjadi 40 px atas permintaan pengguna (entri "Logout disamakan persis dengan situs grup").
- **Belum dikerjakan:** dialog Review changes (R2/K2) masih menunggu keputusan PO.
- **Bukti:** `tsc --noEmit`, `vitest run` (39 file, 693 test), dan eslint lulus. Semua butir dicek di pratinjau lokal (data contoh, peran HR, 1024 px). Situs live belum dicek karena perubahan ini belum di-merge.

## Penyeragaman tampilan dengan template kelas · 29 Nov 2026

Acuan kami adalah frame "HRMS D - Applicant" (PISD 3127:570) beserta pemilih bahasa (6401:685) dan tombol Logout (3127:884) di file Figma kelas.

- **Judul halaman:** judul kini memakai Inter Semi Bold 36 px tanpa huruf kapital, sesuai "Heading 1" template. Di layar di bawah 640 px ukurannya 28 px supaya judul panjang seperti "Development Requirement" tidak terpotong.
- **Toggle EN/ID:** toggle kini memakai jalur abu-abu `#eef2f6` dan bahasa terpilih berada di pil putih dengan teks biru `#1d4ed8`. Bahasa yang tidak dipilih memakai `ink-2`, bukan `#64748b` dari template, karena warna template hanya mencapai kontras 4,2:1. Di ponsel pil dibuat lebih sempit sehingga lebarnya sama dengan toggle sebelumnya.
- **Tombol Kembali:** tombol kini berupa panah polos tanpa bingkai dengan area tekan 40 × 40 px, dan teks "Kembali" tetap dibacakan pembaca layar. Halaman "tidak ditemukan" tetap menampilkan teks tujuan di samping panah.
- **Teks Logout:** warna teks kini `#d9364f` seperti template. Warna ini hanya mencapai kontras 3,4:1 di sidebar navy, sehingga hurufnya kami tebalkan menjadi 700 agar terhitung teks besar menurut WCAG, yang batasnya 3:1.
- **Tidak diubah:** label login tetap "Email" karena kolomnya memang meminta alamat email. Squad CRM dan MID juga memakai "Email", sedangkan D2 dan D3 memakai "Username".

## Judul header satu baris di ponsel · 29 Nov 2026

- **Masalah:** di layar 375 px, judul "ANDIMA HRMS" di header turun ke dua baris, padahal template kelas (PISD 3127:570) selalu menuliskannya dalam satu baris. Ruang yang tersisa di samping ikon menu, toggle bahasa, lonceng, garis pemisah, dan avatar kurang sekitar 6 px.
- **Perbaikan:** judul kini tidak boleh terpotong ke baris kedua. Garis pemisah sebelum avatar disembunyikan di bawah 640 px karena jarak antarikon sudah cukup memisahkan avatar. Di layar di bawah 360 px, header hanya menampilkan "HRMS", karena ruang yang tersisa sekitar 57 px tidak cukup untuk "ANDIMA HRMS" yang membutuhkan sekitar 106 px. Logo ANDIMA tetap tampil di menu samping.
- **Pengecekan:** judul tampil satu baris tanpa geser horizontal pada lebar 320 px ("HRMS") dan 375 px ("ANDIMA HRMS"). Pada 1280 px, header tetap menampilkan kedua garis pemisah dan breadcrumb.

## Daily KPI tanpa revisi · 29 Nov 2026

Keputusan ini mengganti alur koreksi Daily KPI yang berlaku sejak 17 November dan yang dicatat sebagai "tidak diubah" pada 26 November. Mulai sekarang skor harian yang sudah disimpan tidak bisa diubah dengan cara apa pun.

- **Tampilan:** tanggal yang sudah terisi ditampilkan sebagai teks, tanpa kolom input dan tanpa tombol Simpan, disertai pemberitahuan "Skor yang sudah disimpan tidak bisa diubah". Tombol Koreksi di tabel "Periode ini", pemberitahuan koreksi, dan perbandingan skor lama dihapus.
- **Kalender tanggal:** tanggal yang sudah terisi kini ditandai centang di kalender field Tanggal dan tidak bisa diklik, sehingga tampilan skor yang sudah tersimpan tidak bisa dibuka lagi dari kalender.
- **Konfirmasi sebelum simpan:** karena kesalahan ketik tidak bisa diperbaiki lagi, tombol Simpan kini membuka dialog berisi skor per KPI dan total, dengan pilihan "Periksa lagi" atau "Simpan".
- **API dan fixture:** `POST /api/d4/kpi-daily` menolak tanggal yang sudah terisi dengan 409, dan fixture pratinjau menolak hal yang sama.
- **Database:** migrasi `20261129120000_d4_kpi_daily_no_correction.sql` menambahkan trigger yang menolak baris kedua untuk pegawai dan tanggal yang sama, termasuk insert langsung lewat Supabase REST. Unique index tidak dapat dipakai karena 9 hari di data live sudah memiliki baris koreksi lama. Migrasi ini belum diterapkan karena memerlukan izin PO.
- **Data lama:** baris koreksi yang dibuat sebelum keputusan ini tidak dihapus. Hari tersebut tetap dihitung dari entri terbarunya, dan History tetap menampilkan riwayat koreksinya.

## Tile Pegawai sebagai pop-up dan field tanggal sebagai teks · 29 Nov 2026

- **Tile Pegawai:** tile Pegawai di People Dashboard kini membuka pop-up berisi pegawai yang sesuai filter, sama seperti tiga tile lain, dan tidak lagi melompat ke tabel di bawahnya. Sebelumnya pengguna harus menggulir bolak-balik antara tile dan tabel. Setiap baris di pop-up menampilkan nama, ID, posisi, Total KPI, status kompetensi, dan tautan "Lihat Detail" ke profil pegawai. Panah ke bawah `summary-total-jump` diganti panah ke kanan seperti tile lain.
- **Field yang tidak bisa diubah:** nilai `ReadOnlyField` (misalnya Tanggal evaluasi, Penilai, Posisi) kini tampil sebagai teks biasa tanpa kotak abu-abu. Pada Show and Tell 27 November, penguji menilai kotak itu terlihat seperti input yang dinonaktifkan dan mengundang orang untuk mengaktifkannya lewat Inspect. Field tersebut sebenarnya sudah berupa teks sejak 24 November, dan server menentukan tanggal evaluasinya sendiri.
- **Perbaikan setelah rilis:** di data live, skor desimal seperti "KPI 88.35 / 100" di pop-up Pegawai patah menjadi dua baris karena kolomnya hanya 96 px. Kolom KPI kini 128 px dan tidak boleh patah baris. Di pratinjau masalah ini tidak terlihat karena data contohnya bernilai bulat.
- **Data yang dikirim:** form Performance Review dan Finalize from Daily KPI tidak lagi mengirim tanggal evaluasi dan nama penilai ke API, karena server selalu memakai tanggal hari ini (WIB) dan akun yang sedang masuk.

## Dialog Need training hanya untuk membuat training · 29 Nov 2026

- Dialog kartu **Need training** kini hanya menawarkan **Create Training** untuk requirement yang belum punya training. Tombol **Update Progress** untuk training Planned atau In Progress dihapus dari dialog ini, sehingga pembaruan progres hanya dilakukan dari dialog kartu **Training in progress**. Status training terakhir tetap tampil di setiap requirement sebagai informasi. Catatan 23 November di atas yang menyebut Update Progress di Need training tidak berlaku lagi.

## Kartu Alerts ringkas dan tautan alert langsung ke datanya · 29 Nov 2026

- **Susunan kartu:** kartu Alerts di People Dashboard dinilai terlalu ramai. Alert kini dibagi menjadi dua kelompok, yaitu Performance dan development serta Daily KPI, yang tampil berdampingan mulai lebar 1280 px. Setiap alert hanya memuat judul, satu kalimat berisi jumlah, paling banyak tiga nama, dan tautan ke halaman tujuan. Kalimat instruksi seperti "Catat Retraining atau Other follow-up" dipindahkan ke pop-up daftar pegawai, dan ikon peringatan di setiap baris dihapus karena berulang tanpa membedakan apa pun.
- **Assign training (Q16):** deretan tombol nama + Assign training pada alert Under Performance diganti satu tombol **Assign training** yang membuka pop-up berisi semua pegawai Under Performance, masing-masing dengan tombol Assign training. Akun HR atau Manager tetap tidak mendapat tombol untuk dirinya sendiri.
- **Tautan yang jelas tujuannya:** tombol "Buka" diganti "Buka <nama halaman>", misalnya "Buka Training Tracking". Sebelumnya tautan alert dengan dua pegawai atau lebih membuka daftar penuh, sehingga pengguna harus mencari sendiri baris yang dimaksud. Tautan Training Not Passed bahkan membuka daftar yang menyembunyikan training Completed, sehingga baris yang dimaksud tidak terlihat sama sekali.
- **Daftar hanya berisi data alert:** setiap alert kini membawa ID baris yang dimaksud (`?alert=<key>&ids=...`). Halaman Performance Review, Daily KPI, Competency Gap, Development Requirement, dan Training Tracking yang dibuka dari tautan itu hanya menampilkan baris tersebut, dengan banner "Hanya menampilkan N data dari alert ..." dan tombol **Tampilkan semua** untuk kembali ke daftar penuh. Baris yang biasanya disembunyikan, misalnya training Completed atau pegawai di luar cakupan Competency Gap, tetap tampil bila alert menyebutnya. Tombol Buka per nama di pop-up membuka daftar yang hanya berisi baris orang itu, dan notifikasi lonceng "belum punya training" memakai cara yang sama.

## Isi kartu Alerts dan tombol tindak lanjut per pegawai · 29 Nov 2026

- **Isi kartu:** pengguna menilai kartu Alerts masih terlalu ramai dan sebagian alert tidak menuntut tindakan apa pun. Kartu kini memuat tujuh alert. Enam alert menuntut tindakan HR atau manager, yaitu Kinerja Rendah, Daily KPI belum difinalisasi, Training Tidak Lulus, "Selesai, gap masih terbuka", Gap tanpa development requirement, dan Daily KPI Kinerja Rendah 3 hari. Alert ketujuh, Daily KPI terisi 100 semua, tetap ada karena diminta klien pada wawancara 14 Oktober (X-24) sebagai tanda skor yang tidak wajar. Empat alert dikeluarkan dari kartu: Belum punya training sudah dihitung oleh tile Need training dan lonceng; Belum mengisi Daily KPI terlihat di daftar tim halaman Daily KPI, dengan baris "Belum ada entri" di urutan teratas; Daily KPI High Performance 3 hari menjadi penanda "Kinerja Tinggi 3 hari berturut-turut" (`daily-high-run`) di daftar tim yang sama; dan Tanpa PIC dihapus karena PIC yang kosong sudah terlihat di kolom Method / PIC daftar Development Requirement. `summary.ts`, `DailyKpiPages.tsx`
- **Satu kolom:** kelompok Performance dan development serta kelompok Daily KPI kembali bertumpuk dalam satu kolom di semua lebar layar, sesuai permintaan pengguna. Susunan berdampingan mulai 1280 px pada entri sebelumnya tidak berlaku lagi.
- **Tombol bernama tindakannya:** setiap alert punya satu tombol yang namanya sama dengan tindak lanjutnya, yaitu Tugaskan training, Finalisasi, Catat tindak lanjut, Nilai ulang kompetensi, Buat requirement, atau Lihat entri Daily KPI. Untuk satu pegawai, Tugaskan training dan Finalisasi membuka form-nya langsung di dashboard, sedangkan tombol lain membuka halaman pegawai itu tempat tindakannya dilakukan: detail training untuk Training Tidak Lulus, Competency Gap pegawai untuk dua alert gap, dan entri Daily KPI pegawai untuk dua alert Daily KPI. Untuk dua pegawai atau lebih, tombolnya bertuliskan "<tindakan> · N pegawai" dan membuka pop-up dengan tombol yang sama untuk setiap pegawai. Tombol ini menggantikan tombol "Buka <nama halaman>" dan tombol tunggal Assign training dari entri sebelumnya. Tautan alert Daily KPI belum difinalisasi membawa `?period=<bulan>`, sehingga halaman Daily KPI pegawai terbuka di bulan yang dimaksud. `DashboardPages.tsx`, `summary.ts`
- **Setelah tersimpan:** form Tugaskan training dan Finalisasi yang dibuka dari alert menampilkan "Development requirement untuk <nama> tersimpan." atau "Performance Review <nama> tersimpan dari Daily KPI." beserta tautan ke data barunya, lalu pegawai itu hilang dari alert. Dua alert Daily KPI tidak punya tindakan yang menghapusnya: Daily KPI Kinerja Rendah 3 hari hilang setelah entri berikutnya bernilai 80 atau lebih, sedangkan Daily KPI terisi 100 semua bertahan sampai bulan berganti karena entri harian tidak bisa dikoreksi.
- **Akun yang hanya melihat:** akun Management hanya mendapat tombol "Lihat" untuk setiap pegawai dan "Lihat N pegawai" untuk alert dengan beberapa pegawai, dan pop-up-nya tidak memuat kalimat instruksi. Pada baris yang menyangkut akun HR atau manager itu sendiri, tombolnya juga "Lihat" dengan keterangan "Data Anda sendiri: ditindaklanjuti HR atau manager lain." (`alert-own-row`), karena server menolak penilaian atas diri sendiri.
- **Need training memakai aturan lonceng:** tile Need training kini hanya menghitung requirement terbuka yang belum punya training, sama dengan lonceng "belum punya training". Catatan 23 November yang menyebut angka tile dan lonceng bisa berbeda tidak berlaku lagi. Requirement yang training-nya Planned atau In Progress tidak lagi tampil di dialog ini, dan progresnya tetap diperbarui dari dialog Training in progress. Tombol "Buka Development Requirement" (`summary-page-dev`) di dialognya membuka daftar yang hanya berisi requirement tersebut. `SummaryTiles.tsx`
- **Istilah status dalam bahasa Indonesia:** judul alert dan kalimat di halaman tujuannya kini memakai kata status yang sama dengan badge (UI-D4-001 §139), misalnya "Daily KPI Kinerja Rendah 3 hari", "Selesai, gap masih terbuka", "Hasil Tidak Lulus wajib ditindaklanjuti HR", "Gap atau Terpenuhi" di Competency Gap, serta legenda kategori di scorecard dan form KPI ("Kinerja Rendah", "Kinerja Rata-rata", "Kinerja Tinggi"). Catatan kategori di People Dashboard memakai kata pendek Rendah, Rata-rata, dan Tinggi, karena dengan "Kinerja Rendah" kalimat itu patah menjadi tiga baris di lebar 390 px. Mode EN tidak berubah. `dictionary/*.ts`
- **Belum diterjemahkan:** sebanyak 52 kalimat ID di Training Tracking (36) dan Development Requirement (16) masih memuat istilah Inggris seperti Completed, In Progress, Planned, Passed, Not Passed, Retraining, dan Other follow-up. Sebagian kalimat itu merujuk label pilihan radio yang tetap berbahasa Inggris di kedua bahasa, sehingga kalimat itu baru bisa diterjemahkan bersama labelnya, misalnya Retraining menjadi Training ulang sesuai §139. Perubahan ini menunggu keputusan tim.
- **Figma:** di file D4 V2, page `D4`, ada tiga section baru. Section **Alur Alert Dashboard · Tabel Alur dan Daftar Pesan** berisi tabel alur delapan baris (tujuh alert dan tile Need training) serta daftar 65 pesan dalam ID dan EN ([node 693:329](https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F?node-id=693-329)). Section **Desktop 1440** ([node 591:17](https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F?node-id=591-17)) dan **Ponsel 390** ([node 591:18](https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F?node-id=591-18)) masing-masing berisi 21 frame: A1–A6 dashboard serta form Tugaskan training dan Finalisasi, B1–B6 halaman tujuan alert lain dan dialog Need training, C1–C4 Daily KPI, serta D1–D5 state kosong, memuat, gagal, dan tampilan Management. Frame ditangkap dari halaman lokal cabang ini sebagai layer editable.

## Kalimat Training dan Development dalam bahasa Indonesia · 30 Nov 2026

- **Kalimat ID:** atas keputusan pengguna, 53 kalimat ID yang masih memuat istilah status atau keputusan dalam bahasa Inggris kini diterjemahkan, yaitu 36 kalimat di Training Tracking, 16 kalimat di Development Requirement, dan 1 kalimat di People Dashboard ("Catat Training ulang atau Tindak lanjut lain di detail training."). Kalimat itu memakai kata yang sama dengan badge di sebelahnya, misalnya Selesai, Berjalan, Direncanakan, Lulus, Tidak Lulus, dan Terpenuhi. Bullet "Belum diterjemahkan" pada entri 29 November tidak berlaku lagi. `dictionary/training.ts`, `dictionary/development.ts`, `dictionary/dashboard.ts`
- **Label keputusan ikut toggle:** di mode ID, pilihan pada form Update Progress dan Update Progress massal kini tampil sebagai "Gap tertutup: Memenuhi requirement" (Gap closed: Meets requirement), "Gap masih terbuka: Training ulang" (Gap still open: Retraining), "Putuskan nanti" (Decide later), "Training ulang" (Retraining), dan "Tindak lanjut lain" (Other follow-up). Kata yang sama dipakai di field Keputusan (`decision`) pada form Update Progress, nilai tindak lanjut di detail training (`follow-up-value`), riwayat training, tombol Langkah berikutnya di Development Requirement ("Training ulang / Tindak Lanjut", "Catat Penilaian Ulang", "Memenuhi / Training ulang", dan "Buat Training Ulang"), field "Penilaian ulang" (`info-reassessment`), serta tombol "Tutup sebagai Terpenuhi". Nilai yang disimpan, parameter URL, dan `data-testid` tetap bahasa Inggris, misalnya `input-follow-up-retraining` dan `input-follow-up-other-follow-up`, dan mode EN tidak berubah. `TrainingModals.tsx`, `BulkModals.tsx`, `TrainingPages.tsx`, `DevelopmentPages.tsx`, `summary.ts`
- **Pengecekan otomatis:** `tests/d4/i18n.test.ts` gagal bila teks ID di kamus masih memuat Completed, In Progress, Planned, Cancelled, Passed, Not Passed, Met, Meets requirement, Retraining, Other follow-up, Decide later, Gap closed, Gap still open, atau Reassessment.
- **Pengecualian:** pesan dari server tetap tidak diterjemahkan (UI-D4-001 §6), sehingga sebagian pesan validasi di `modules/d4/shared/rules.ts` masih memakai istilah Inggris, misalnya "Catatan wajib diisi untuk Other follow-up: coaching, rotasi, atau eskalasi ke atasan."
- **Figma:** lima teks di file D4 V2 disesuaikan tanpa mengubah tinggi frame, yaitu catatan "Menunggu tindak lanjut" di frame B5 desktop dan ponsel, dua baris daftar pesan, dan satu baris tabel alur di section Alur Alert Dashboard ([node 693:329](https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F?node-id=693-329)).
- **Dokumen:** UI-D4-001 §6 mencatat padanan baru dan tidak lagi memasukkan label keputusan ke daftar yang tidak diterjemahkan. TEST-PLAN menambah TC-D4-004-16 dan TC-D4-005-20, memperbaiki testid tombol pada TC-D4-008-08 menjadi `link-alert-daily-under-<employeeId>`, dan menyesuaikan jumlah TC Development, Training, dan Dashboard dengan isi tabelnya.

## Masukan tim dari situs sandbox · 30 Nov 2026

Anggota tim mencoba https://hrms-d4-sandbox.vercel.app dan mengirim 18 butir masukan. Butir yang menuntut perubahan kami kerjakan sebagai berikut.

- **Tombol Kembali membuka halaman asal.** Tombol Kembali di halaman detail, riwayat, dan profil pegawai membuka halaman yang dilihat sebelumnya, lengkap dengan filternya. Sebelumnya tombol ini selalu menuju tautan bawaan, sehingga Kembali dari History membuka halaman detail lebih dulu, dan Kembali dari profil yang dibuka lewat pop-up Pegawai tidak menampilkan pop-up itu lagi. Pop-up ringkasan yang terbuka dicatat di URL (`?tile=`), sehingga pop-up itu tampil lagi saat pengguna kembali ke dashboard. Halaman yang dibuka langsung dari tautan, tanpa halaman sebelumnya di aplikasi, kembali ke tautan bawaannya. `useVisitedPages` dan `BackLink` di `modules/d4/web/ui/layout.tsx`.
- **Posisi mengikuti Departemen.** Di People Dashboard, Performance Review, dan Competency Gap, filter Posisi hanya menawarkan posisi yang dipegang pegawai di departemen terpilih. Pada data contoh, Departemen Finance, Accounting & Tax menyisakan empat posisi, yaitu Accounting Associate 1 (Billing), Tax Manager, Tax Associate 1, dan Manager of Accounting. Posisi yang sudah terpilih dikosongkan bila tidak ada di departemen baru. `positionsIn` di `modules/d4/web/data/selectors.ts`.
- **Pilihan Urutkan di panel Filter.** Panel Filter di People Dashboard, Performance Review, Competency Gap, Development Requirement, dan Training Tracking memuat Urutkan dengan dua pilihan. Daftar tim Daily KPI tidak punya tombol Filter, sehingga Urutkan berada langsung di baris filter di samping Periode. Pilihan Progres adalah urutan sebelumnya, yang mendahulukan data yang perlu ditindaklanjuti. Pilihan Terakhir diubah menaruh data yang paling baru disimpan di atas dan data yang belum pernah disimpan di bawah. Pilihan ini tersimpan di URL sebagai `sort=updated` dan dikosongkan oleh Reset filter.
- **Label KPI tidak berulang di pop-up Pegawai.** Mulai lebar 768 px, pop-up Pegawai menampilkan satu baris judul kolom di atas daftar, dan angka KPI di setiap baris tidak lagi diawali tulisan "KPI", karena dosen pernah menegur label berulang seperti ini. Di bawah 768 px setiap baris turun di bawah nama sehingga tidak ada kolom yang sejajar dengan judul, maka label kecil "KPI" tampil di setiap baris (`summary-person-header`).
- **Kartu Alerts kembali menjadi satu daftar.** Alert tidak lagi dibagi ke kelompok berjudul "Performance dan development" dan "Daily KPI", karena pada susunan itu alert terakhir kelompok pertama tidak punya garis pemisah dengan judul kelompok berikutnya. Setiap dua alert dipisahkan garis yang sama dan setiap alert diawali ikon peringatan seperti sebelum 29 November, sedangkan alert Daily KPI berada di akhir daftar.
- **Nilai baca-saja lebih tebal.** Nilai field baca-saja, misalnya Posisi, Departemen, KPI posisi, Tanggal evaluasi, dan Penilai di Performance Review serta Tanggal, KPI posisi, dan Katalog di Daily KPI, memakai ketebalan 600 (semibold) agar lebih menonjol dari label abu-abu di atasnya.
- **Form terkunci setelah revisi terpakai.** Bila Performance Review suatu periode sudah pernah direvisi, form Tambah Performance Review untuk pegawai dan periode itu menonaktifkan skor, komentar, Notes, Reference, dan tombol Simpan (`kpi-entry` berupa `fieldset` nonaktif). Sebelumnya isian masih bisa diubah walaupun Simpan pasti ditolak. Pemberitahuan `revision-limit` menjelaskan batas satu revisi per periode.
- **Revisi dari History naik ke atas daftar.** Performance Review yang disimpan dari halaman History, halaman detail, atau dashboard kini tampil paling atas di daftar Performance Review dengan label Baru disimpan, sama seperti review yang disimpan dari daftar itu sendiri. Sebelumnya revisi kedua yang disimpan dari History tidak naik ke atas.
- **Tanggal Daily KPI tidak membuka kalender kedua.** Bila kalender hari kerja yang belum diisi tampil di kartu KPI Saya hari ini, field Tanggal berupa teks (`readonly-daily-date`) yang mengikuti hari yang diklik di kalender itu. Bila tidak ada hari kerja yang belum diisi, kalender itu tidak tampil dan field Tanggal tetap berupa input tanggal (`input-daily-date`).
- **Dropdown wajib tanpa pilihan kosong.** Pada field wajib, misalnya Result di Update Progress, teks pengganti seperti "Select result" hanya tampil di tombol pemicu dan tidak lagi muncul sebagai pilihan pertama yang bisa diklik.
- **Tombol Update Progress massal menyebut jumlahnya.** Tombol di atas daftar Training Tracking kini berbunyi "Perbarui Progres (N dipilih)" (EN "Update Progress (N selected)"). Tombol ini memperbarui semua training yang dicentang, sedangkan Update Progress di menu ⋮ memperbarui satu training. Atas keputusan tim, keduanya tetap ada. Pada hari yang sama pengguna memutuskan Update Progress di menu ⋮ disembunyikan selama ada training yang dicentang (entri "Update Progress di menu ⋮ disembunyikan saat ada centang").
- **Hasil training baru dicatat mulai tanggal training.** Status Completed beserta Result baru bisa disimpan mulai tanggal training. Sebelumnya training bertanggal 6 Des bisa disimpan Tidak Lulus pada 30 Nov, lalu Training ulang-nya direncanakan pada 3 Des, sebelum training pertama berlangsung. Aturan `assertTrainingHeld` di `modules/d4/shared/rules.ts` berlaku di server, mode pratinjau, pengecekan Update Progress massal, dan form Update Progress. Form itu menyembunyikan field Result dan menampilkan "Training ini belum berlangsung. Status Selesai dan hasilnya baru bisa dicatat mulai tanggal training." di bawah field Status. Endpoint `POST /api/d4/training-records/:id/follow-up` juga menolak Training ulang bertanggal sebelum hari ini, sama dengan aturan tanggal Planned.
- **PIC bukan pegawai pemilik requirement.** Pilihan PIC di form Tambah dan Edit Development Requirement tidak lagi memuat pegawai yang requirement-nya sedang dibuat, dan PIC dikosongkan bila pegawai diganti menjadi orang yang sama dengan PIC. Server dan mode pratinjau menolak hal yang sama dengan pesan "PIC tidak boleh pegawai pemilik requirement ini; pilih orang lain yang menindaklanjutinya." PIC yang sudah tersimpan sebelumnya tetap diterima, sehingga requirement lama yang PIC-nya pegawai itu sendiri masih bisa diedit.
- **Tidak diubah, dengan alasan:** Add Training di Training Tracking tetap ada. Tombol ini sempat dihapus pada 6 Oktober, lalu dikembalikan pada 22 November (PR #65) setelah masukan Pak Emanuel pada 17 November. Add Training massal di Development Requirement berasal dari wawancara 13 November. Kedua jalur ini memang disengaja.
- **Ukuran header (keputusan Delta, 30 Nov 2026, dibatalkan pada hari yang sama):** header D4 sempat tetap mengikuti Figma kelas, yaitu header setinggi 64 px dan judul halaman 36 px. Keputusan ini tidak berlaku lagi sejak entri "Tampilan disamakan dengan situs grup" di bawah. Angka situs grup yang semula tercatat di sini (nama aplikasi 14 px, breadcrumb 11,5 px, dan sidebar 250 px) berasal dari kode cabang `D3-003-neon-migrated-ready`, sedangkan pengukuran situs yang sudah ter-deploy memberi 15 px, 13 px, dan 260 px.
- **Data live yang tidak diubah:** di database bersama ada satu training yang tersimpan Completed sebelum tanggalnya ("upgrade values") dan satu development requirement yang PIC-nya pegawai pemilik requirement itu. Kami tidak mengubah keduanya, karena aturan baru hanya berlaku untuk penyimpanan berikutnya dan kami tidak menulis ke database bersama.
- **Dampak ke Katalon dan Postman:**
  - Daftar pilihan dropdown wajib (`options-*`) tidak lagi diawali pilihan kosong, dan langkah yang memilih berdasarkan urutan perlu bergeser satu.
  - Teks `btn-bulk-update-progress` menjadi "Perbarui Progres (N dipilih)".
  - `alert-group-follow-up` dan `alert-group-daily` dihapus; setiap alert tetap memakai `alert-<key>`.
  - Pada form Daily KPI yang menampilkan kalender hari belum diisi, `input-daily-date` diganti `readonly-daily-date`.
  - Testid baru: `summary-person-header`, `filter-sort` beserta daftar pilihannya `options-sort`, dan `kpi-entry`. Di Daily KPI, `filter-sort` ada langsung di baris filter tanpa `btn-filter`. Urutkan tidak punya kotak pencarian, karena kotak itu baru muncul pada dropdown dengan 8 pilihan atau lebih.
  - Penolakan baru dengan status 422: Completed sebelum tanggal training (Update Progress, versi baru training, dan simpan massal), Training ulang bertanggal sebelum hari ini di `…/follow-up`, serta PIC yang sama dengan pegawai pemilik requirement saat membuat requirement atau mengubah PIC.
  - Pilihan PIC tidak lagi memuat pegawai pemilik requirement.
  - Dokumen QA v1.8 tidak memuat kasus yang menyelesaikan training bertanggal masa depan, sehingga aturan tanggal training tidak mengubah langkah yang sudah ada.
- **Figma:** pada 30 Nov 2026 kami menyesuaikan frame D4 V2 di section `451:17` (https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F) dengan perubahan ini dan dengan penyeragaman template kelas 29 November. Kami mengecek setiap frame yang diubah lewat screenshot.
  - Perubahan di atas mencakup urutan kartu Alerts di D01, D02, D04, D37, D39, M01, M05, dan M38, Urutkan di panel Filter D36, D02, dan M02, tangkapan ulang D09, D10, D12, D23, dan D24 dari aplikasi, serta Status semibold di M25.
  - Penyeragaman 29 November mencakup 32 judul halaman, 78 toggle bahasa, 19 tombol Kembali, 47 tombol Logout, dan 6 garis pemisah di header ponsel. Tinggi D03, D17, D21, D24, D25, dan D26 bertambah 16 sampai 19 unit karena tombol Kembali setinggi 40 px menurunkan isinya.
  - Yang belum sama dengan aplikasi:
    - Pop-up Pegawai, form yang terkunci, pesan training yang belum berlangsung, tombol Update Progress massal, dan daftar PIC yang terbuka belum punya frame.
    - Panel Filter terbuka hanya ada untuk Dashboard dan Training.
    - D05 dan M06 (Detail Notifikasi) sudah tidak ada di aplikasi.
    - 27 judul mock ponsel masih memakai Poppins.
    - Logout di D01 dan D02 tertutup layer lain.
    - D07 tidak menampilkan panah Kembali.
  - Section alur alert `591:17` dan `591:18` sudah memakai gaya baru, sehingga tidak kami ubah.
- **Dokumen:** TEST-PLAN memperbarui TC-D4-008-25 dan menambah 13 TC (TC-D4-002-38 dan 39, TC-D4-004-17, TC-D4-005-21 sampai 23, TC-D4-006-29 dan 30, TC-D4-008-31, serta TC-D4-UIQ-25 sampai 28), lalu menyamakan jumlah TC di tabel ringkasan dengan isi tabelnya. UI-D4-001 mencatat Urutkan dan Posisi yang mengikuti Departemen di bagian Filter Bar. TEST-ACCOUNTS menambah langkah menyiapkan data alert Daily KPI di situs live.
- **Bukti:** `tsc --noEmit`, `vitest run` (40 file, 704 test), dan eslint lulus. Test baru ada di `tests/d4/list-sort-filter.test.ts`, `rules-selectors.test.ts`, `api.test.ts`, dan `development-gap-view.test.ts`. Kami mengecek di pratinjau lokal (data contoh, peran HR, 1440 px dan 375 px, EN dan ID): History ke profil lalu ke dashboard dengan pop-up Pegawai terbuka lagi (juga lewat tombol back browser), History yang dibuka langsung kembali ke `/performance`, Departemen Finance yang menyisakan empat posisi, Urutkan Terakhir diubah, Tanggal Daily KPI yang berupa teks dan berganti saat tanggal 27 diklik, revisi dari History yang tampil paling atas, form yang terkunci setelah revisi, Update Progress yang menolak Completed untuk training 6 Des, dan pilihan PIC tanpa pegawai itu sendiri.

## Tampilan disamakan dengan situs grup · 30 Nov 2026

Pengguna meminta tampilan D4 di sandbox disamakan dengan situs grup https://andima-hrms-pi.vercel.app, mulai dari header sampai kartu Alerts. Kami mengukur situs tersebut dari tangkapan layar yang dikirim pengguna dan dari berkas JavaScript situs itu yang dapat diunduh tanpa login. Kami tidak masuk ke situs itu dengan akun pengguna, sehingga halaman yang memerlukan login hanya kami bandingkan lewat tangkapan layar dan kodenya.

- **Header:** tinggi header menjadi 58 px (sebelumnya 64 px). Di kiri ada tombol menu 36 px berwarna biru, nama aplikasi "ANDIMA HRMS" 15 px tebal, garis pemisah, dan breadcrumb 13 px "HRMS / Performance & Training / <halaman>" (ID "HRMS / Kinerja & Training / <halaman>") dengan nama halaman berwarna biru. Di kanan ada toggle bahasa berukuran 68 × 30 px, lonceng 32 px dengan badge 16 px, dan avatar 34 px berisi satu huruf awal nama, diikuti nama 13 px dan peran 11,5 px. Pada lebar 320 px nama aplikasi disingkat menjadi "HRMS" agar header tetap satu baris. `AppShell.tsx`, `LanguageToggle.tsx`
- **Judul halaman:** semua halaman daftar D4 kini menampilkan label "PERFORMANCE & TRAINING" (ID "KINERJA & TRAINING") 11 px di atas judul, dan judul memakai Poppins Bold 24 px (sebelumnya 36 px, atau 28 px di bawah 640 px). Nama pegawai di header halaman detail (`DetailHeader`) tetap 24 px, tetapi kini juga bold dengan jarak huruf rapat seperti judul halaman. `layout.tsx`
- **Sidebar:** jarak logo, menu, dan sub-menu kini memakai ukuran dari sidebar situs itu. Sub-menu memakai huruf 14 px dengan tinggi 36 px dan garis vertikal di sebelah kirinya, sedangkan titik teal hanya tampil pada menu yang sedang dibuka.
- **Logout:** bentuk dan hurufnya kini sama, yaitu pil bergaris merah dengan teks Poppins Medium 16 px. Ada dua perbedaan yang kami sengaja. Tinggi tombol tetap 44 px, bukan 40 px, mengikuti batas target klik dari Show and Tell 27 November. Teksnya berwarna `#e36477`, bukan `#d9364f`, karena warna aslinya hanya mencapai kontras 3,4:1 di atas sidebar navy, sedangkan WCAG mensyaratkan 4,5:1. Saat hover tombol tetap terisi merah `#d9364f` dengan teks putih. Pada hari yang sama pengguna memutuskan tombol ini disamakan persis (entri "Logout disamakan persis dengan situs grup").
- **Kontras yang kami pertahankan:** label modul memakai `#155dfc` (kontras 5,0:1) dan peran di header memakai `#64748b` (4,8:1), sedangkan situs grup memakai `#3b6ff5` (4,2:1) dan `#94a3b8` (2,6:1).
- **Pop-up Pegawai:** judul kolom KPI dan angka di bawahnya kini rata kiri, sama seperti judul Employee. `SummaryTiles.tsx`
- **Kartu Alerts:** susunan setiap alert kini mengikuti situs grup, yaitu judul, kalimat jumlah, nama pegawai tepat di bawah kalimat itu, lalu tautan teks biru di kanan. Ada tiga perbedaan yang tetap kami pertahankan. Setiap alert diawali ikon peringatan dan semua alert berada dalam satu daftar sesuai masukan tim pada 30 November, sedangkan situs tersebut tidak memakai ikon dan membagi alert ke kelompok "Performance dan development" serta "Daily KPI" yang berdampingan mulai lebar 1280 px. Selain itu, alert dengan lebih dari tiga pegawai menulis "dan N lainnya", sedangkan di sana tampil tombol "Lihat semua N pegawai". Tautan "Buka <halaman>" (EN "Open <page>") menggantikan tombol "Lihat" dan tombol bernama tindakan seperti "Catat tindak lanjut", "Nilai ulang kompetensi", "Buat requirement", dan "Lihat entri Daily KPI". Untuk satu pegawai tautan itu membuka halaman pegawai tersebut, sedangkan untuk beberapa pegawai tautan itu membuka daftar yang hanya berisi pegawai dari alert itu. Bagi HR dan manager, "Tugaskan training" dan "Finalisasi" tetap ada sebagai tautan teks di samping "Buka <halaman>". Akun Management tidak lagi mendapat pop-up daftar pegawai, karena tautan "Buka <halaman>" sudah membuka daftar yang hanya berisi pegawai dari alert itu. Oleh karena itu, bullet "Tombol bernama tindakannya" pada entri 29 November kini hanya berlaku untuk kedua tindakan tersebut. Pada hari yang sama tautan ini dipindahkan ke kanan atas alert dan teksnya dipendekkan menjadi "Buka" (entri berikutnya). `DashboardPages.tsx`, `summary.ts`, `dictionary/dashboard.ts`
- **Buka Daily KPI langsung ke daftar tim:** tautan dua alert Daily KPI kini membuka `/daily-kpi?alert=<key>&ids=<employeeId>`, dan halaman langsung bergulir ke daftar tim "Tim · <bulan>" yang hanya berisi pegawai dari alert itu, bukan ke kartu KPI Saya hari ini di bagian atas halaman. Sebelumnya tautan per pegawai membuka `/daily-kpi/<employeeId>`. `DailyKpiPages.tsx`
- **Batas yang diketahui:** bila alert Daily KPI belum difinalisasi memuat beberapa pegawai dengan bulan tertunda yang berbeda, tautan "Buka Performance Review" membuka bulan yang paling akhir, sehingga pegawai dengan bulan yang lebih lama tampil pada bulan yang salah di daftar itu. Bulan yang benar tetap terbuka lewat Finalisasi di pop-up atau lewat tautan "Buka Daily KPI" per pegawai. Mulai 1 Desember alert ini diperkirakan memuat lebih banyak pegawai, karena semua entri November menjadi periode yang sudah berakhir. Test di `tests/d4/g2-dashboard-alerts.test.ts` mencatat perilaku ini.
- **Jarak field baca-saja:** di form Performance Review (Posisi, Departemen, KPI posisi, Tanggal evaluasi, dan Penilai) dan di samping kalender KPI Saya hari ini (Tanggal, KPI posisi, dan Katalog), nilai kini berada 2 px di bawah labelnya, sedangkan sebelumnya jaraknya sekitar 16 px. Bila Tanggal berupa input karena kalender tidak tampil, nilai KPI posisi dan Katalog tetap setinggi input agar sejajar dengannya. Perubahan ini memakai prop baru `compact` pada `ReadOnlyField` (`forms.tsx`).
- **Belum dikerjakan, yaitu data alert Daily KPI untuk lebih dari satu pegawai di situs live.** Data ini hanya dapat dibuat dengan login ke akun uji dan mengisi Daily KPI, sehingga datanya tertulis permanen di database bersama dan ikut dibaca D1 lewat `d4_kpi_scores_for_d1`. Oleh karena itu, kami tidak mengisinya sendiri, dan pengisian perlu diumumkan dulu di grup WEB DEV. Alert Daily KPI hanya menghitung entri bulan berjalan menurut WIB, sehingga entri November tidak terhitung lagi mulai 1 Desember. Alert "Daily KPI terisi 100 semua" dapat dibuat mulai 1 Desember dengan dua akun, sedangkan alert "Daily KPI Kinerja Rendah 3 hari" memerlukan tiga entri Desember berturut-turut, sehingga paling cepat muncul pada 3 Desember. Langkahnya ada di TEST-ACCOUNTS-D4 §2b.
- **Dampak ke Katalon:**
  - Teks `header-breadcrumb` kini "HRMS / Performance & Training / <halaman>" (ID "HRMS / Kinerja & Training / <halaman>"), dan avatar di `header-profile-link` hanya berisi satu huruf awal. Testid header tidak berubah.
  - Tautan alert kini bertuliskan "Buka <halaman>" (EN "Open <page>"); sejak entri berikutnya teks yang tampil hanya "Buka", dan "Buka <halaman>" menjadi `aria-label`. Testid per pegawai tetap `link-alert-<key>-<employeeId>`, dan `btn-alert-<key>-<employeeId>` tetap dipakai untuk Tugaskan training dan Finalisasi.
  - `btn-alert-people-<key>` kini hanya ada bagi HR dan manager pada alert Kinerja Rendah dan Daily KPI belum difinalisasi yang memuat beberapa pegawai, dengan teks tindakannya. Testid baru `link-alert-<key>` membuka daftar yang hanya berisi pegawai dari alert itu.
  - Tautan per pegawai dua alert Daily KPI kini menuju `/daily-kpi?alert=<key>&ids=<employeeId>`, bukan `/daily-kpi/<employeeId>`.
- **Figma:** frame D4 V2 belum kami sesuaikan dengan perubahan ini. Header 58 px, judul 24 px, tautan teks di kartu Alerts, dan jarak field baca-saja masih berbeda dengan Figma kelas, yang memakai header 64 px dan judul 36 px.
- **Dokumen:** TEST-PLAN memperbarui TC-D4-006-30, TC-D4-008-08, TC-D4-008-23 sampai 25, TC-D4-008-27, dan TC-D4-UIQ-28, lalu menambah TC-D4-UIQ-29 untuk header, sehingga jumlah TC menjadi 209. UI-D4-001 mencatat ukuran topbar, Page Header, dan Logout yang baru, serta menghapus token `avatar-me` yang tidak dipakai lagi.
- **Bukti:** `tsc --noEmit`, `vitest run` (40 file, 707 test), dan eslint lulus. Test baru di `tests/d4/g2-dashboard-alerts.test.ts` memeriksa tujuan tautan untuk satu dan beberapa pegawai, tautan alert Daily KPI ke daftar tim, dan tautan Daily KPI belum difinalisasi untuk bulan yang berbeda, dan `training-follow-up.test.ts` memeriksa tautan Training Tidak Lulus. Kami mengecek di pratinjau lokal (data contoh, peran HR, lalu Management untuk kartu Alerts pada 1440 px dan 375 px): header pada 1535 px dibandingkan dengan tangkapan layar situs grup pada skala yang sama, kartu Alerts dan pop-up Kinerja Rendah pada 1440 px dalam EN dan ID, pop-up Pegawai dengan KPI rata kiri, tautan "Open Daily KPI" yang membuka halaman Daily KPI tepat pada daftar tim, baik di 1535 px maupun di 375 px, form Performance Review untuk pegawai berposisi Commissioner, serta lebar halaman 375 px dan 320 px tanpa geser horizontal. Sebelum perubahan ini, halaman dashboard selebar 348 px pada layar 320 px karena tombol alert Daily KPI tidak bisa turun baris.

## Tautan Buka di kanan atas kartu Alerts · 30 Nov 2026

Pengguna mengirim tangkapan layar kartu Alerts dan meminta tautan Open pada setiap alert dipindahkan dari bawah ke pojok kanan atas.

- **Posisi:** "Buka" (EN "Open") dengan ikon panah kini berada di baris judul setiap alert, rata kanan dan sejajar dengan judul, sedangkan sebelumnya berada di baris nama pegawai. Dengan posisi ini, urutan tab mengikuti urutan baca, yaitu judul, Buka, lalu tindakan di bawahnya. `DashboardPages.tsx`
- **Tindakan:** "Tugaskan training" dan "Finalisasi" bagi HR dan manager masih berada di kanan baris nama pegawai dengan testid yang sama.
- **Teks:** yang tampil kini hanya "Buka", sama seperti tangkapan layar pengguna, sedangkan nama aksesibelnya (`aria-label`) masih "Buka <halaman>" (EN "Open <page>"), misalnya "Buka Performance Review", agar pembaca layar menyebut halaman tujuannya. Kami memendekkan teks ini karena pada lebar 320 px "Open Performance Review" memakai 200 px dari 210 px lebar baris judul, sehingga judul alert hampir tidak mendapat tempat. Tautan per pegawai di pop-up `alert-people` ikut bertuliskan "Buka". `dictionary/dashboard.ts`
- **Yang tidak kami ambil dari tangkapan layar:** gambar itu juga memperlihatkan nama pegawai dalam kotak yang masing-masing memiliki "Assign training", "View all 17 employees", serta alert "No training yet", "Daily KPI High Performance 3 days", dan "Daily KPI not filled in". Ketiga alert tersebut sudah dihapus dari D4 pada 29 November (commit `5c74653`), jadi kami hanya mengambil posisi Open dari gambar itu.
- **Dampak ke Katalon:** testid dan tujuan tautan tidak berubah. Skrip yang memeriksa teks "Buka <halaman>" (EN "Open <page>") perlu memeriksa teks "Buka" (EN "Open") atau atribut `aria-label`. TC terkait berstatus Not Run.
- **Dokumen:** TEST-PLAN memperbarui TC-D4-008-08, TC-D4-008-23 sampai 25, dan TC-D4-008-27, dengan jumlah TC tetap 209. Frame Figma D4 V2 belum kami sesuaikan, sama seperti perubahan pada entri sebelumnya.
- **Bukti:** `tsc --noEmit`, `vitest run` (40 file, 707 test), dan eslint lulus. Kami mengecek di pratinjau lokal dengan data contoh, yaitu sebagai Management dalam EN pada lebar 1440 px dan 320 px, serta sebagai HR dalam EN pada 1440 px dan dalam ID pada 375 px dan 320 px. Setiap alert memiliki tepat satu tautan Buka yang tepi atasnya sejajar dengan judul dan tingginya 20 px, artinya tidak turun baris, dan halaman tidak dapat digeser ke samping. Pop-up Kinerja Rendah masih menampilkan Tugaskan training dan Buka untuk setiap pegawai, baris milik pengguna sendiri hanya berisi Buka dengan keterangannya, dan Finalisasi membuka form Finalize from Daily KPI.

## Logout disamakan persis dengan situs grup · 30 Nov 2026

Pengguna memilih tombol Logout yang sama persis dengan situs grup https://andima-hrms-pi.vercel.app, sehingga dua perbedaan yang sebelumnya kami pertahankan kini dihapus.

- **Ukuran dan warna:** tombol kini setinggi 40 px (sebelumnya 44 px) dan teksnya berwarna `#d9364f` (sebelumnya `#e36477`). Nilai ini kami ambil dari berkas JavaScript situs grup yang dapat diunduh tanpa login, yaitu tinggi 40 px, garis 2 px `#d9364f`, teks 16 px medium `#d9364f`, serta latar `#d9364f` dengan teks putih saat hover. Bentuk pil, hover, dan teks "Logout" tidak berubah. `AppShell.tsx`
- **Risiko:** teks `#d9364f` hanya mencapai kontras 3,43:1 di atas sidebar `#0f2342`, sedangkan WCAG AA mensyaratkan 4,5:1 untuk teks 16 px medium. Tinggi 40 px juga lebih kecil dari target klik 44 px yang diminta pada Show and Tell 27 November butir 12. Bila temuan itu muncul lagi, nilai lama dapat dikembalikan dengan mengubah dua kelas pada tombol ini.
- **Yang masih berbeda dari situs grup:** fokus keyboard mengisi tombol dengan merah dan teks putih, sedangkan situs grup hanya memberi cincin merah. Tombol kami juga berwarna merah penuh saat ditekan, dan selama proses logout bertuliskan "Sedang logout..." (EN "Logging out...") dengan latar merah, sedangkan situs grup menulis "Keluar..." (EN "Signing out...") dengan opacity 60%. Ketiga tampilan ini hanya muncul sesaat atau saat memakai keyboard, dan berasal dari masukan Gebi 24 November serta Show and Tell 27 November, sehingga kami tidak mengubahnya.
- **Dampak ke Katalon:** testid `btn-logout` dan teksnya tidak berubah. Skrip yang memeriksa tinggi 44 px atau warna `#e36477` perlu diubah menjadi 40 px dan `#d9364f`.
- **Dokumen:** UI-D4-001 dan TEST-PLAN TC-D4-UIQ-29 mencatat ukuran dan warna yang baru.
- **Bukti:** `tsc --noEmit`, `vitest run` (40 file, 707 test), dan eslint lulus. Di pratinjau lokal dengan data contoh sebagai HR pada lebar 1440 px, tombol terukur 40 × 228 px dengan teks dan garis `rgb(217, 54, 79)` serta huruf Poppins 16 px tebal 500, dan saat hover berlatar `#d9364f` dengan teks putih. Tampilan di menu ponsel tidak kami cek terpisah karena memakai tombol yang sama.

## Update Progress di menu ⋮ disembunyikan saat ada centang · 30 Nov 2026

Pak Emanuel pernah menanyakan, dan tim mengangkatnya lagi pada 30 November, mengapa Training Tracking menampilkan Update Progress di dua tempat, yaitu tombol di atas daftar dan menu ⋮ setiap baris. Atas pilihan pengguna, Update Progress di menu ⋮ kini disembunyikan selama ada training yang dicentang.

- **Perilaku:** selama bar pilihan tampil, menu ⋮ di semua baris hanya berisi Lihat Detail, Lihat Riwayat, dan Buka Requirement Sumber, sehingga satu-satunya Update Progress adalah tombol "Perbarui Progres (N dipilih)" (EN "Update Progress (N selected)"). Setelah pengguna menekan Hapus pilihan, item itu kembali dan membuka form untuk satu training. Kondisinya memakai daftar yang sama dengan jumlah di tombol bar, yaitu training yang dicentang, masih Planned atau In Progress, dan lolos filter. `TrainingPages.tsx`
- **Selisih yang sudah ada sebelumnya:** baris Baru disimpan tetap tampil walaupun berada di luar filter (`pinJustSaved`), sedangkan jumlah di tombol bar dan aturan menu ⋮ hanya menghitung training yang lolos filter. Menurut kode, bila hanya baris itu yang dicentang, bar tampil dengan tombol "Perbarui Progres (0 dipilih)" dan menu ⋮ masih berisi Update Progress. Selisih pada jumlah tombol ini sudah ada sebelum perubahan ini, belum kami coba di browser, dan belum kami perbaiki.
- **Baris yang tidak bisa dicentang:** training Completed yang masih menunggu keputusan HR, misalnya milik Kak Dian dan Mba Ena pada data contoh, juga kehilangan item ini selama ada centang, walaupun tombol di bar tidak memperbaruinya. HR tetap dapat memperbarui training tersebut melalui halaman detailnya, yang memiliki tombol Update Progress sendiri, atau dengan mengosongkan pilihan terlebih dahulu.
- **Dampak ke Katalon:** testid `menu-update-progress`, `btn-bulk-update-progress`, dan `btn-clear-selection` tidak berubah. Skrip yang mencentang training lalu membuka Update Progress dari menu ⋮ perlu mengosongkan pilihan terlebih dahulu atau memakai tombol di bar.
- **Dokumen:** UI-D4-001 bagian 4 dan TEST-PLAN TC-D4-005-23 mencatat aturan ini, dengan jumlah TC tetap 209.
- **Bukti:** `tsc --noEmit`, `vitest run` (40 file, 707 test), dan eslint lulus. Di pratinjau lokal dengan data contoh sebagai HR, kami mengecek dalam EN dan ID pada lebar 797 px. Sebelum ada centang, menu ⋮ ketiga baris berisi Update Progress; setelah training Kak Ismi (Planned) dicentang, bar menampilkan "Perbarui Progres (1 dipilih)" dan item itu hilang dari ketiga menu; setelah Hapus pilihan, item itu kembali. Pada lebar 375 px dalam ID kami mengecek keadaan sebelum dan sesudah mencentang dengan hasil yang sama. Halaman detail training Kak Dian tetap menampilkan tombol Perbarui Progres.

## README dilengkapi: kebutuhan, build, nginx, dan migrasi · 1 Des 2026

Pada 30 Nov 2026 dosen meminta README yang menjelaskan cara build, cara menjalankan migrasi, cara menyajikan aplikasi di belakang nginx, serta kebutuhan dependensi, versi Node, versi Next.js, dan database beserta versinya. README kini memuat bagian tersebut, dan setiap perintah di dalamnya kami jalankan ulang di salinan repo yang bersih.

- **Kebutuhan:** Node.js 24.x (sama dengan runtime Vercel), npm 11, Next.js 16.3.5, React 19.2.8, TypeScript 5.9.3, Supabase PostgreSQL 17.6 sebagai database saat ini, dan Neon PostgreSQL 18.7 sebagai database target kelas. Versi database dicek dengan `select version()` di kedua database.
- **Perintah install:** `npm ci --legacy-peer-deps` diganti `npm ci`. Lockfile sekarang memasang `@supabase/supabase-js` 2.117.2, sehingga syarat `@supabase/ssr` 0.12.7 (minimal 2.114.0) terpenuhi dan `npm ci` biasa berhasil.
- **Build:** README mencatat bahwa `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` wajib terisi sebelum `npm run build`, karena dengan `.env.example` yang masih kosong build berhenti saat merender `/login`.
- **nginx:** contoh `server` block dengan `proxy_pass` ke `next start -H 127.0.0.1`, header `Host` dan `X-Forwarded-*`, serta `proxy_buffering off` sesuai panduan self-hosting Next.js. Contoh ini belum diuji di server nginx karena nginx tidak terpasang di mesin pengembang.
- **Migrasi:** tabel status lama dari 29 Sep diganti status yang dicek per objek database pada 30 Nov. Enam migrasi belum diterapkan di Supabase: `20261113120000`, `20261115120000`, `20261116120000`, `20261120120000`, `20261124150000`, dan `20261129120000`. Alasan larangan `supabase db push` diperbarui, karena dua migrasi yang dulu tidak tercatat kini sudah tercatat, sedangkan beberapa file lain tercatat dengan timestamp berbeda.
- **Prisma:** ringkasan konsep *contract*, *schema*, dan *signature* di Prisma ORM 8 beserta usulan untuk D4 ada di `docs/d4/PRISMA-CONTRACT-D4.md`.
- **Bahasa:** atas permintaan tim, seluruh README ditulis ulang dengan kalimat yang lebih sederhana. Bagian Fitur juga dibetulkan: sidebar HR, Manager, dan Management berisi enam menu (KPI Scorecard sudah menjadi bagian Performance Review dan `/kpi` dialihkan ke `/performance`), sedangkan pegawai hanya melihat My Performance dan Daily KPI.
- **Bukti:** di worktree bersih dari `main` (`bd369e6`) dengan Node.js 24.16.0, `npm ci` (tanpa flag), `npm run build` (dengan nilai Supabase contoh), `npm run build -- --webpack`, `npm run typecheck`, `npm test` (40 file, 707 test), dan `npm run lint` (0 error, 4 peringatan `<img>`) lulus. `npm run start -- -p 3100` menjawab 307 ke `/login` untuk `/`, 200 untuk `/login`, dan 401 untuk `/api/d4/me` tanpa sesi.

## Label KPI sekali di pop-up Pegawai, juga di layar sempit · 1 Des 2026

Pada 1 Des 2026 pengguna masih melihat tulisan "KPI" di sebelah setiap skor pada pop-up kartu Pegawai di People Dashboard, padahal dosen pernah menegur label berulang seperti ini. Perbaikan 30 Nov hanya berlaku mulai lebar 768 px, sedangkan di bawah lebar itu, misalnya di ponsel atau jendela browser setengah layar, setiap baris masih diawali label "KPI".

- **Perilaku baru:** judul kolom `summary-person-header` tampil pada semua lebar layar, dan skor di setiap baris tidak lagi diawali tulisan "KPI" yang terlihat. Di bawah 768 px judul kolom turun menjadi dua baris seperti baris datanya, yaitu "Pegawai" di atas nama, lalu "KPI" dan "Kompetensi" di atas skor dan badge. Kolom skor selebar 128 px pada semua lebar, sehingga badge kompetensi mulai di posisi yang sama di setiap baris.
- **Aksesibilitas:** judul kolom disembunyikan dari pembaca layar (`aria-hidden`), sehingga label "KPI" di setiap baris tetap ada sebagai `sr-only` dan masih dibacakan sebelum skornya.
- **Dampak ke Katalon:** tidak ada objek Katalon di proyek HRMS_D4 dan Show and Tell yang memakai label ini atau `summary-person-*`. Testid tidak berubah.
- **Dokumen:** TEST-PLAN TC-D4-006-30 disesuaikan dengan perilaku baru.
- **Bukti:** `tsc --noEmit` dan eslint lulus. `vitest run` lulus 706 dari 707 test; satu test yang gagal (`tests/d4/competency-gap.test.ts`) juga gagal di `main` tanpa perubahan ini, karena test itu memakai periode tetap `2026-10` yang sudah tertutup sejak 1 Des 2026. Di pratinjau lokal dengan data contoh sebagai HR dalam bahasa Indonesia, pop-up Pegawai pada lebar 375 px dan 1280 px menampilkan satu tulisan "KPI" yang terlihat dan sepuluh label `sr-only`, dengan konsol tanpa error.

## Catatan panjang diringkas dan tampilan catatan di halaman detail · 1 Des 2026

Pada 1 Des 2026 pengguna meminta catatan yang terlalu panjang ditampilkan lebih ringkas dengan titik-titik dan tombol untuk membuka sisanya, serta tampilan catatan di halaman detail dibuat lebih rapi. Di database bersama, catatan Performance Review mencapai 4.000 karakter, catatan Development Requirement dan Training mencapai 2.000 karakter, sedangkan komentar per KPI dan komentar Daily KPI mencapai 500 karakter, sehingga satu catatan dapat memanjangkan kartu hingga melewati satu layar.

- **Perilaku baru:** komponen `ClampedText` memotong teks setelah beberapa baris dengan titik-titik, lalu tombol "Lihat selengkapnya" (EN "View more") membuka sisa teks di tempat yang sama dan berganti menjadi "Tampilkan lebih sedikit" (EN "View less"). Tombol hanya muncul bila teks benar-benar terpotong, dan memakai `aria-expanded`. Batasnya 4 baris untuk catatan di halaman detail, kartu Catatan di profil pegawai, dan kartu Tindak lanjut di detail Training; 3 baris untuk isi timeline riwayat; serta 2 baris untuk komentar per KPI di tabel scorecard dan profil pegawai, dan komentar Daily KPI yang sudah tersimpan.
- **Daftar:** sel Notes di daftar Performance Review sudah dipotong 2 baris sebelum perubahan ini, dan baris yang diklik membuka detail. Kolom Komentar di tabel Daily KPI tetap memakai kotak bergulir setinggi 96 px yang sudah ada (keputusan N3), sehingga keduanya tidak diubah.
- **Tampilan catatan di halaman detail:** di detail evaluasi lama, Development Requirement, dan Training, Catatan kini berada di bawah garis pemisah dengan label kecil berhuruf kapital yang sama dengan label InfoGrid di atasnya (`DetailField`, `DetailNotes`), sehingga tidak lagi memakai judul dengan gaya sendiri. Di kartu Catatan scorecard, Referensi memakai susunan yang sama, dan teks catatan memakai warna isi utama, bukan warna sekunder. Susunan ini berbeda dari frame Figma D07, D11, D21, dan D28, yang memakai judul "Notes" biasa tanpa garis dan tidak menggambar keadaan catatan panjang.
- **Tabel KPI:** jarak sel tabel scorecard dikurangi dari 20 px menjadi 10 px di antara kolom, sehingga tabel V5.1 dan V6 (dengan kolom Gap) muat tanpa geser pada lebar 1440 px. Pada lebar 1366 px, tabel V6 masih bergeser di dalam kartunya karena lebar minimal tabel 680 px sudah ada sebelum perubahan ini, sehingga kolom Komentar baru terlihat setelah tabel digeser.
- **Dampak ke Katalon:** tidak ada testid yang dihapus atau diganti, dan `daily-saved-comment-N` tetap berisi teks komentar saja. Testid baru: `detail-notes`, `detail-notes-toggle`, `daily-saved-comment-N-toggle`, `info-notes`, dan `info-reference`. Kami mencari di proyek Katalon HRMS_D4 dan Show and Tell; objek bernama Catatan dan Referensi di sana adalah kolom isian form (`textarea`, `input`), bukan teks di halaman detail, sehingga skrip yang ada tidak terdampak. Bila komentar KPI cukup panjang sampai terpotong, teks sel `kpi-comment-N` dan `dashboard-kpi-comment-N` ikut memuat tulisan tombol "Lihat selengkapnya", sehingga pengecekan teks pada sel itu perlu memakai "contains". Label Catatan di halaman detail kini ditampilkan dengan huruf kapital lewat CSS, sehingga `getText()` mengembalikan "CATATAN".
- **Dokumen:** UI-D4-001 bagian 6 mencatat aturan pemotongan teks, dan TEST-PLAN menambah TC-D4-UIQ-30, sehingga jumlah TC menjadi 210.
- **Bukti:** `tsc --noEmit` dan eslint lulus. `vitest run` lulus 706 dari 707 test; satu test yang gagal adalah `tests/d4/competency-gap.test.ts`, yang juga gagal di `main` karena memakai periode yang sudah tertutup. Di pratinjau lokal dengan data contoh sebagai HR dan catatan panjang sementara (tidak ikut di-commit), kami mengecek dalam bahasa Indonesia detail scorecard V5.1 dan V6, detail evaluasi lama, Development Requirement, Training beserta kartu Tindak lanjut, profil pegawai di People Dashboard, timeline riwayat Training, dan komentar Daily KPI yang baru disimpan pada lebar 1440 px, scorecard V6 pada 1366 px, serta detail Development Requirement pada 375 px. Tombol membuka dan menutup teks kami klik di detail scorecard, kartu Tindak lanjut, timeline riwayat Training, dan komentar Daily KPI. Label EN ("Notes", "View more", "View less") kami cek di detail evaluasi lama.

## Kolom Langkah berikutnya hanya berisi tombol · 1 Des 2026

Pada 1 Des 2026 pengguna meminta agar training yang sedang berjalan di kolom Langkah berikutnya, daftar Development Requirement, tidak lagi tampil sebagai tautan teks biru. Setelah melihat versi pertama, pengguna juga meminta agar teks dan tombol tidak dipisah, karena semua keadaan di kolom itu harus konsisten.

- **Perilaku baru:** setiap keadaan di kolom itu kini hanya berisi satu tombol kecil dengan gaya yang sama (`rowStepButton`). Training Direncanakan atau Berjalan menampilkan tombol "Buka Training" (EN "Open Training") yang membuka detail training. Keadaan yang menunggu keputusan menampilkan tombol Catat Hasil, Training ulang / Tindak Lanjut, atau Memenuhi / Training ulang tanpa baris keterangan di atasnya, dan requirement tanpa training tetap menampilkan tombol Buat Training.
- **Keterangan yang dipindah:** status dan nama training (misalnya "Training · Direncanakan: Administrative Accuracy Workshop") serta keterangan seperti "Training Tidak Lulus" kini muncul sebagai *tooltip* saat kursor diarahkan ke tombol. Kartu Langkah berikutnya di halaman detail requirement tetap menuliskannya dalam kalimat.
- **Tanpa tombol:** pengguna yang tidak dapat mengubah data tetap melihat teks "Menunggu keputusan HR" atau "Belum ada training", karena tidak ada aksi yang bisa mereka lakukan, dan requirement yang sudah selesai tetap menampilkan badge Memenuhi atau teks Ditutup.
- **Figma:** frame 814:30696 masih menggambar keadaan berjalan sebagai tautan teks dan keadaan keputusan sebagai teks di atas tombol.
- **Dampak ke Katalon:** testid `link-row-training` tetap ada di tombol Buka Training, tetapi teksnya kini "Buka Training", bukan nama training. Proyek Katalon HRMS_D4 dan Show and Tell tidak memakai testid ini.
- **Bukti:** `tsc --noEmit` dan eslint lulus; `vitest run` lulus 706 dari 707, dengan `tests/d4/competency-gap.test.ts` yang juga gagal di `main`. Di pratinjau lokal dengan data contoh sebagai HR pada 1440 px, ketiga baris hanya berisi tombol (Buka Training, Training ulang / Tindak Lanjut, Buka Training), dan pada versi pertama perubahan ini tombol Buka Training di baris Kak Ismi membuka `/training/FIX-D4-TRN-001`.

## Pilih semua hanya untuk halaman yang tampil · 1 Des 2026

Pada 1 Des 2026 pengguna meminta agar jumlah centang paling banyak sama dengan jumlah baris per halaman, yaitu 10 bila tabel menampilkan 10 per halaman, 20 bila 20, dan seterusnya. Sebelumnya checkbox Pilih semua di header mencentang semua baris di semua halaman, sehingga pada 43 requirement seluruh 43 baris ikut tercentang walaupun hanya 10 yang terlihat.

- **Perilaku baru:** `checkbox-select-all` di `DataTable` hanya mencentang baris yang dapat dipilih di halaman yang sedang tampil. Pindah halaman (tombol nomor, Sebelumnya, Berikutnya) atau mengganti jumlah baris per halaman mengosongkan pilihan, sehingga jumlah yang dipilih tidak pernah melebihi isi satu halaman. Bila satu baris dilepas, checkbox header berubah menjadi setengah tercentang. Aturan ini berlaku di Development Requirement dan Training Tracking, karena keduanya memakai `DataTable` yang sama.
- **Dampak ke Katalon:** testid tidak berubah. Skrip yang mencentang baris di halaman 1, lalu pindah ke halaman 2 sebelum menekan tombol aksi massal, kini kehilangan pilihannya.
- **Dokumen:** UI-D4-001 bagian Bulk select diperbarui.
- **Bukti:** `tsc --noEmit` dan eslint lulus; `vitest run` lulus 706 dari 707, dengan `tests/d4/competency-gap.test.ts` yang juga gagal di `main`. Di pratinjau lokal dengan 43 requirement contoh (`NEXT_PUBLIC_D4_FIXTURE_ROWS=40`) sebagai HR pada 1440 px: Pilih semua pada 10 per halaman menghasilkan "10 requirement dipilih"; pindah ke halaman 2 mengosongkan pilihan; Pilih semua di halaman 2 kembali 10; mengganti ke 20 per halaman mengosongkan pilihan; Pilih semua menghasilkan 20; melepas satu baris menjadi 19 dengan header setengah tercentang; menekan header lagi kembali 20.

## Komentar dan Catatan diganti menjadi Realisasi dan Evaluasi & Rekomendasi · 1 Des 2026

Pada 1 Des 2026 pengguna menilai bahwa kolom Komentar per KPI dan kolom Catatan di form Performance Review tidak jelas bedanya, dan meminta Komentar dihapus bila memang dobel. Kami memeriksa template klien `KPI_Scorecard - PT Andima Transportindo_V5.1.xlsx` dan menemukan bahwa kedua kolom itu mewakili dua bagian yang berbeda, yaitu kolom Realisasi per KPI (contoh di template: "Tercapai, terbit < 24 jam") dan bagian EVALUASI & REKOMENDASI di bawah tabel (Hasil Evaluasi, Area Perbaikan, Rekomendasi / Rencana Pelatihan). Oleh karena itu, pengguna memilih mengganti nama kedua kolom, bukan menghapus salah satunya.

- **Nama baru:** Comment/Komentar menjadi Realisation/Realisasi di form Performance Review, detail scorecard, dan profil pegawai di People Dashboard. Placeholder per baris kini "Realisasi: contoh Tercapai, invoice terbit < 24 jam", sehingga nama kolom tetap terbaca di desktop, tempat sel tidak punya label sendiri. Notes/Catatan menjadi Evaluation & Recommendation/Evaluasi & Rekomendasi di form Performance Review, form Finalisasi dari Daily KPI, kartu di detail scorecard, dan kartu di profil pegawai, dengan keterangan "Hasil evaluasi, area perbaikan, dan rencana pelatihan".
- **Teks lama realisasi:** scorecard sebelum Q4 yang menyimpan teks realisasi di Actual kini menampilkannya di kolom Realisasi tanpa awalan "Realisasi:", karena awalan itu menjadi dobel dengan judul kolom. *Tooltip* yang menjelaskan asal teks tetap ada.
- **Tidak berubah:** label Komentar di Daily KPI tetap, karena kolom itu diisi pegawai sendiri dan tidak termasuk template scorecard. Pesan validasi "Catatan wajib diisi" juga tetap, karena QA memakainya di TC-D4-001-04; penggantiannya perlu dikoordinasikan dengan QA terlebih dahulu.
- **Dampak ke Katalon:** testid tidak berubah (`input-komentar-N`, `catatan-evaluasi`, `kpi-comment-N`, `dashboard-kpi-comment-N`, `card-notes-related`, `card-performance-evaluation`). Objek `input_Komentar_ catatan realisasi` di proyek Show and Tell memakai XPath `data-testid` sebagai *selector* utama; XPath cadangannya yang berbasis placeholder lama tidak lagi cocok. TC-D4-001-04 hanya memeriksa keberadaan `form-error`.
- **Dokumen:** UI-D4-001 bagian Performance Review diperbarui.
- **Bukti:** `tsc --noEmit` dan eslint lulus; `vitest run` lulus 706 dari 707, dengan `tests/d4/competency-gap.test.ts` yang juga gagal di `main`. Di pratinjau lokal dengan data contoh sebagai HR pada 1440 px: tabel detail FIX-D4-KPI-001 dan profil pegawai berjudul kolom REALISASI dengan isi "98% SLA" tanpa awalan, kedua kartu berjudul Evaluasi & Rekomendasi, dan form Tambah Performance Review menampilkan placeholder serta label baru.

## Penghitung karakter seragam di semua kolom catatan · 1 Des 2026

Pada rekaman masukan penguji 1 Des 2026, penguji menanyakan mengapa penghitung seperti "0/2000" hanya muncul di sebagian form. Kami memeriksa sembilan kolom teks panjang di D4 dan menemukan bahwa delapan kolom menuliskan penghitungnya sendiri di dalam teks keterangan, sedangkan kolom Evaluasi & Rekomendasi di form Performance Review (batas 4000 karakter) tidak memiliki penghitung. Selain itu, karena penghitung menjadi bagian dari keterangan, penghitung tersebut hilang setiap kali pesan error menggantikan keterangan.

- **Perilaku baru:** `TextAreaField` kini menampilkan penghitung `jumlah/batas` sendiri di kanan bawah kolom (`data-testid` mengikuti kolomnya, misalnya `input-notes-count`), di baris yang sama dengan keterangan atau pesan error. Batasnya diambil dari `maxLength` kolom tersebut, atau 2000 bila tidak diisi, sehingga angka yang tampil sama dengan batas yang diterima server.
- **Kolom yang berubah:** Evaluasi & Rekomendasi di form Performance Review kini memiliki penghitung 0/4000. Penghitung manual dihapus dari Catatan dan Alasan perubahan Development Requirement, Catatan dan Catatan update Training, kedua kolom di aksi massal Training, Evaluasi & Rekomendasi di Finalisasi Daily KPI, dan Alasan di Buka Kembali Periode. Konstanta `NOTES_MAX` yang tidak lagi dipakai di `DevelopmentModals.tsx` dan `TrainingModals.tsx` ikut dihapus.
- **Aksesibilitas:** penghitung memiliki id sendiri dan selalu masuk ke `aria-describedby` kolomnya, sehingga pembaca layar tetap membacanya pada kolom tanpa keterangan, misalnya Catatan di Tambah Training. Kemunduran ini ditemukan oleh tinjauan agen `d4-reviewer` sebelum PR di-merge.
- **Dampak ke Katalon:** testid kolom tidak berubah. Teks keterangan kolom tidak lagi diakhiri angka penghitung, karena angka itu kini berada di elemen penghitung tersendiri dengan testid `<testid kolom>-count`. Kami tidak menemukan objek Katalon di proyek HRMS_D4 maupun Show and Tell yang memeriksa teks penghitung.
- **Dokumen:** UI-D4-001 bagian 6 mencatat aturan penghitung karakter.
- **Bukti:** `tsc --noEmit` dan eslint lulus; `vitest run` lulus 706 dari 707, dengan `tests/d4/competency-gap.test.ts` yang juga gagal di `main`. Di pratinjau lokal dengan data contoh sebagai HR pada 800 px: form Performance Review yang dikirim kosong menampilkan "Catatan wajib diisi." dengan 0/4000 di sebelah kanan, penghitung berubah menjadi 20/4000 setelah 20 karakter diketik, dan form Tambah Development Requirement menampilkan keterangan HR dengan 0/2000 di sebelah kanan.

## Penghitung karakter di semua kolom teks berbatas · 3 Des 2026

Pada 3 Des 2026 pengguna meminta agar penghitung karakter juga dipasang di kolom satu baris, sehingga semua kolom teks berbatas di D4 berperilaku sama. Sebelumnya terdapat tiga perilaku berbeda: Referensi menampilkan penghitung di Finalisasi Daily KPI tetapi tidak di Performance Review, Realisasi per KPI tidak memiliki penghitung, dan komentar Daily KPI baru menampilkan penghitung setelah diisi.

- **Perilaku baru:** komponen `CharCount` di `modules/d4/web/ui/forms.tsx` dipakai oleh `TextField`, `SuggestField`, dan `TextAreaField` setiap kali kolomnya memiliki `maxLength`, serta oleh kolom di baris tabel, yaitu nama Core KPI (200) dan Realisasi (500) di form Performance Review dan komentar Daily KPI (500). Penghitung selalu tampil sejak 0 dan masuk ke `aria-describedby` kolomnya. Penghitung manual di Development objective, Dinilai bersama, dan Referensi Finalisasi Daily KPI dihapus.
- **Batas:** semua batas di browser kami cocokkan dengan validasi server (`modules/d4/server`), dan tidak ada yang berbeda.
- **Tinjauan:** dua tinjauan agen `d4-reviewer` menemukan testid `char-count` yang dobel dalam satu form dan komentar Daily KPI yang dibacakan dua kali karena penghitung berada di dalam label. Testid kini mengikuti kolomnya (`<testid kolom>-count`), dan kolom komentar Daily KPI kini memiliki `aria-label` sendiri.
- **Dampak ke Katalon:** testid kolom tidak berubah; `daily-comment-count-N` tetap ada tetapi kini tampil sejak 0. Objek Katalon di HRMS_D4 dan Show and Tell tidak memakai penghitung.
- **Bukti:** `tsc --noEmit` dan eslint lulus; `vitest run` lulus 710 dari 711, dengan `tests/d4/competency-gap.test.ts` yang juga gagal di `main`. Test baru `tests/d4/char-count.test.ts` memeriksa penghitung, testid, dan `aria-describedby`. Di pratinjau lokal sebagai HR: form Performance Review pada 800 px dan 375 px tanpa geser samping (43/200 dan 89/500 per baris), Daily KPI 0/500 di lima baris, serta Tambah Training dan Tambah Development Requirement dengan penghitung pada setiap kolom berbatas.

## Performance Review hanya finalisasi Daily KPI oleh HR · 4 Des 2026

Berdasarkan catatan peserta D4 pada 1 dan 4 Desember 2026, kami menggunakan nilai harian untuk finalisasi oleh HR. Pegawai HR memerlukan petugas HR lain untuk memfinalisasi nilainya. Rekaman pertemuan HRMS tanggal 1 Desember berakhir sebelum pembahasan D4.

- **Form isi manual dihapus:** tombol dan aksi Tambah Performance Review di daftar, riwayat, detail, dan tile dashboard dihapus bersama komponen form-nya. Performance Review hanya dibuat lewat Finalisasi dari Daily KPI, dan scorecard lama tetap bisa dilihat.
- **Hanya HR:** aksi finalisasi hanya muncul untuk HR (`canFinalize`), API `POST kpi-assessments` menjawab 403 untuk peran lain, dan aturan tidak boleh untuk diri sendiri tetap berlaku.
- **Skor dari server:** API dan mode pratinjau menyusun skor dari Daily KPI yang tersimpan (`finalizedLines`), sehingga skor yang dikirim browser diabaikan; hanya Realisasi per KPI yang diambil. Periode tanpa Daily KPI, atau dengan set KPI yang berbeda dari katalog, ditolak.
- **Realisasi dan revisi:** form finalisasi kini memiliki kolom Realisasi per KPI (`input-komentar-N`). Revisi dibuat lewat tombol Revisi dari Daily KPI di detail scorecard, dengan isian versi pertama sudah terisi, tetap maksimal satu revisi per periode, hanya pada versi terbaru, dan selama periodenya terbuka.
- **Kalender Daily KPI:** hari yang masuk ke finalisasi bertanda centang ganda hijau "Difinalisasi HR" (`finalized-YYYY-MM-DD`).
- **People Dashboard:** filter Tampilan performa berisi Per periode dan Per hari (Daily KPI), dengan pilihan Tanggal yang hanya memuat tanggal yang punya entri. Pada tampilan per hari, kolom Daily KPI, kartu kategori, dan filter Kinerja memakai skor hari itu, sedangkan tile ringkasan dan alert tetap per periode.
- **Belum dikerjakan:** skor desimal dan rata-rata tanpa pembulatan memerlukan migrasi, karena trigger `d4_calculate_kpi_assessment` membaca skor per KPI sebagai bilangan bulat; Mas Bram menyatakan desimal tidak wajib. Tampilan per hari di profil pegawai belum dibuat. Policy database masih mengizinkan Manager menyisipkan scorecard secara langsung, sehingga aturan "hanya HR" baru berlaku di UI dan API sampai ada migrasi.
- **Dampak ke Katalon:** skrip Show and Tell TC-D4-001-01, TC-D4-001-04, dan TC-D4-001-05 serta HRMS_D4 Dashboard TC-D4-005-03 memakai tombol Tambah dan input Aktual yang sudah dihapus, sehingga keempatnya perlu disesuaikan bersama QA. Testid `input-komentar-N`, `catatan-evaluasi`, dan `evidence-reference` tetap ada di form finalisasi.
- **Tinjauan:** dua tinjauan agen menemukan jumlah baris KPI yang tidak dicek, batas Realisasi dan status yang tidak diperiksa di mode pratinjau, tautan tampilan per hari yang membuka bulan yang salah, teks kartu yang salah untuk data harian, serta kode mati (`RevisionConfirm`, `SCORE_LABELS`); semuanya sudah diperbaiki.
- **Bukti:** `tsc --noEmit` dan eslint lulus; `vitest run` lulus 707 dari 708, dengan `tests/d4/competency-gap.test.ts` yang juga gagal di `main`. Tes yang menguji isi skor manual diganti dengan tes aturan baru di API dan pratinjau (`tests/d4/daily-seed.ts`). Di pratinjau lokal sebagai HR: tidak ada tombol Tambah, finalisasi Kak Ismi Des 2026 tersimpan 88/100 dengan Realisasi, revisi tersimpan dan tombolnya hilang setelah itu, serta tampilan Per hari menampilkan skor harian 90 dan 83 dengan kartu kategori dari skor hari itu. Keadaan kosong tampilan per hari dan penanda kalender untuk HR yang difinalisasi HR lain belum dicek di layar.

## Sidebar dan lebar halaman mengikuti Design System kelas · 4 Des 2026

Pada 4 Desember 2026, pesan untuk semua squad meminta agar warna disamakan dengan Design System kelas, terutama sidebar, dan agar halaman dibuat *fill* supaya semua prototipe dapat disatukan. Kami membandingkan kode dengan file Figma PISD, yaitu frame "Sidebar open close baru" (`5858:737`) dan "KODE WARNA" (`7902:1175`).

- **Warna sidebar:** latar `#0F2342`, tombol modul `#0550D7`, item putih, item aktif `#45556C` di atas `#B0C6D4` dengan titik `#069494`, dan Logout `#D9364F` ternyata sudah sama dengan Design System, sehingga warnanya tidak diubah.
- **Ketebalan font:** tombol HRMS, tautan Dashboard, dan item aktif kini SemiBold, sesuai Poppins/Inter SemiBold 14 px di Design System.
- **Logout:** garis 3 px, radius 20 px, dan teks Poppins SemiBold 20 px (`HoverLogout`, `2100:3226`), menggantikan garis 2 px dan teks 16 px yang sebelumnya disalin dari situs gabungan. Pada 20 px SemiBold, teks `#D9364F` termasuk teks besar, sehingga kontras 3,4:1 memenuhi batas 3:1.
- **Lebar halaman:** batas `max-w-[1600px]` pada konten dihapus, sehingga halaman mengisi seluruh lebar di samping sidebar. Pada 1920 px, area konten selebar 1660 px tanpa geser samping.
- **Tombol primary:** isian biru tombol primary, halaman aktif pagination, jumlah filter, dan tanggal terpilih di kalender Daily KPI kini `#3B6FF5` (Standar Button `2053:802`), menggantikan `#155DFC`; hover memakai `#155DFC`. Teks putih di atas `#3B6FF5` hanya mencapai kontras sekitar 4,3:1, di bawah 4,5:1 untuk teks 14 px, dan pengguna memilih warna Design System dengan mengetahui hal tersebut.
- **Bukti:** `tsc --noEmit` dan eslint lulus. Di pratinjau lokal pada 1024 px dan 1920 px: berat font tombol HRMS 600, Logout `3px` / `20px` / `600` / radius `20px`, dan konten mengisi lebar.

## Masukan Christa dan Rahita · 5 Des 2026

Pada 4 Desember 2026, Christa (UI/UX) dan Rahita menyampaikan masukan lewat WhatsApp setelah mencoba situs. Kami mengerjakan lima poin yang menyangkut kode, sedangkan satu poin ternyata menggambarkan perilaku yang sudah benar.

- **Legenda Daily KPI:** urutan legenda kalender kini Hari ini, lalu Sudah diisi, sesuai saran Christa.
- **Alert belum difinalisasi untuk non-HR:** sejak finalisasi hanya dilakukan HR, Manager yang membuka alert ini hanya menemukan Lihat Riwayat. Teks aksi alert kini bergantung pada peran: HR tetap membaca ajakan finalisasi, sedangkan Manager dan Management membaca "Finalisasi dilakukan oleh HR; akun ini hanya dapat melihatnya." langsung di baris alert (`alert-note-daily-not-finalized`). Catatan baris milik sendiri pada alert ini kini berbunyi "Data Anda sendiri: difinalisasi HR lain.", karena Manager tidak dapat memfinalisasi.
- **Penanda Finalized di tabel Daily KPI:** tautan Finalized sudah membuka detail Performance Review hasil finalisasi, sehingga tidak diubah. Pesan Christa pada poin ini kami baca sebagai pertanyaan mengapa Manager tidak dapat memfinalisasi, yang dijawab oleh poin sebelumnya.
- **Tanggal berlaku perubahan posisi:** Assess Position Change sebelumnya masih menerima tanggal yang sudah lewat. Kalender kini menonaktifkan hari sebelum hari ini (WIB), form menolak tanggal lampau, dan aturan yang sama (`assertEffectiveDate`) berlaku di API `POST competency-assessments` serta mode pratinjau. Penilaian ulang posisi saat ini selalu bertanggal hari ini, sehingga tidak terdampak.
- **Tambah Training di Development Requirement:** bila hanya satu requirement dicentang, tombol massal kini membuka form training tunggal yang sama dengan menu baris, yang juga menerima training Completed beserta hasilnya. Form massal dipakai untuk dua requirement atau lebih, dan labelnya menyebut jumlahnya ("Tambah Training (2 dipilih)"). Training Tracking tidak diubah, karena form Update Progress massal di sana sudah menerima status Completed dengan hasil dan keputusan.
- **Teks bebas di tabel:** nama training di Training Tracking sebelumnya tampil utuh sampai enam baris di samping requirement sumber yang dipotong dua baris. Komponen baru `CellText` di `ui/DataTable.tsx` memotong teks bebas menjadi dua baris dengan teks lengkap saat kursor diarahkan, dan kini dipakai untuk nama training, requirement sumber, objective, metode, serta catatan Performance Review, juga untuk nama training di kolom Requirement pada Competency Gap.
- **Tidak diubah:** lebar kolom tabel memang bergeser saat bahasa diganti karena tabel menyesuaikan lebar dengan isi terpanjang, misalnya kolom Status 145 px untuk "Direncanakan" dan 115 px untuk "Planned". Font judul dan sidebar adalah Poppins, sedangkan isi tabel Inter, sesuai Design System kelas.
- **Tinjauan:** agen d4-reviewer menemukan bahwa teks alert untuk non-HR belum dirender (hanya ada di pop-up yang tidak dapat dibuka Manager), nama training yang belum dipotong di Competency Gap, catatan baris milik sendiri yang masih menyebut manager, dan satu tes bertanggal lampau. Keempatnya sudah diperbaiki.
- **Bukti:** `tsc --noEmit` dan eslint lulus; `vitest run` lulus 709 dari 710, dengan `tests/d4/competency-gap.test.ts` yang gagal pada pesan periode tertutup yang sama seperti di `main`. Pratinjau peran Manager menampilkan catatan finalisasi oleh HR di baris alert. Tes baru mencakup tanggal berlaku pada batas hari WIB dan teks alert per peran. Di pratinjau lokal, satu centang membuka form tunggal, nama training 196 karakter terpotong dua baris pada 1440 px dan 375 px, dan tanggal 1 sampai 4 Des 2026 tidak dapat dipilih pada 5 Des 2026.
- **Pemeriksaan lanjutan:** kami menambahkan tes route `POST competency-assessments` yang menjalankan jam pada 1 Desember 2026 pukul 00.00 WIB; tanggal 30 November ditolak dengan 422 dan pesan "Tanggal berlaku tidak boleh sebelum hari ini." tanpa menulis ke repository, sedangkan 1 Desember diterima. Tes ini gagal bila pemanggilan `assertEffectiveDate` di server dihapus. Tes `competency-gap.test.ts` kami jalankan pada worktree sementara dari `main` (`3fbbd0d`) dan gagal pada tes serta pesan yang sama, sehingga kegagalan itu tidak berasal dari perubahan ini. Di pratinjau, catatan Evaluasi & Rekomendasi sepanjang 2000 karakter tanpa spasi terpotong dua baris di daftar Performance Review pada 1440 px dan 375 px tanpa membuat tabel melebar, nama training 200 karakter dengan emoji terpotong dua baris di detail Competency Gap pada 375 px, dan tombol "Tambah Training (2 dipilih)" serta kalender tanggal berlaku muat di 375 px. Pada mode EN, labelnya "Add Training (2 selected)" dan satu centang membuka form "Add Training" untuk baris itu. Peran Management melihat catatan finalisasi oleh HR di baris alert, hanya memiliki Lihat Riwayat di Performance Review, dan tidak memiliki checkbox maupun tombol Tambah Training di Development Requirement, sedangkan peran Employee tidak melihat panel Alert. Objek Katalon `button_Buat Training` memilih tombol lewat `btn-create-training` di detail requirement, yang tidak diubah, dan tidak ada skrip Katalon yang memakai tombol massal. `vitest run` kini lulus 710 dari 711.
- **Belum diubah:** tombol yang membuka form training yang sama masih memakai dua label, yaitu "Buat Training" pada kolom Langkah berikutnya, menu baris, detail requirement, dan tile ringkasan People Dashboard, serta "Tambah Training" pada tombol massal, Training Tracking, dan judul form. Perbedaan ini sudah ada di `main` sebelum perubahan ini dan menunggu keputusan apakah disamakan, karena teks "Buat Training" tercatat pada objek Katalon.
- **Tinjauan lanjutan:** agen d4-reviewer menemukan bahwa Manager yang datanya sendiri ada di alert Daily KPI belum difinalisasi membaca "Data Anda sendiri: difinalisasi HR lain.", padahal Manager bukan HR. Catatan baris milik sendiri pada alert finalisasi kini hanya tampil untuk HR, karena catatan alert sudah menjelaskan bahwa HR yang memfinalisasi. Kalimat lama UI-D4-001 tentang Objective dan Method yang dibungkus tanpa batas juga disesuaikan dengan `CellText`.

## Label tombol training disamakan · 5 Des 2026

Setelah PR #113, kami menyamakan label tombol yang membuka form training, karena sebelumnya sebagian tombol bertuliskan "Buat Training" sedangkan form yang dibukanya berjudul "Tambah Training".

- **Perubahan:** kolom Langkah berikutnya, menu baris dan tombol di detail Development Requirement, serta tile Butuh training di People Dashboard kini bertuliskan "Tambah Training" (EN "Add Training"), sama dengan tombol massal, Training Tracking, dan judul form. Tombol training ulang menjadi "Tambah Training Ulang" (EN "Add Retraining"), dan tombol di dialog Butuh training menjadi "Tambah Training untuk semua (N)" (EN "Add Training for all (N)"). Tautan di lonceng notifikasi "pegawai belum punya training" membuka daftar, bukan form, sehingga labelnya berubah dari "Buat training" menjadi "Buka Development Requirement", sama dengan tautan di dialog Butuh training. Kalimat petunjuk di detail requirement kini menyebut nama tombolnya (Tekan "Tambah Training"), tetapi hanya untuk peran yang memiliki tombol itu; Employee, Management, dan Manager pada requirement miliknya sendiri membaca kalimat tanpa perintah.
- **Katalon:** `data-testid` tidak diubah. Objek `button_Buat Training` dan `button_Buat training untuk semua (23)` memilih tombol lewat XPath ke `btn-create-training` dan `btn-summary-create-training-all`, sehingga teks yang tersimpan di objek tidak dipakai saat skrip berjalan; nama objek dan teks tersimpan itu sebaiknya diperbarui oleh QA agar tidak membingungkan.
- **Tes:** `tests/d4/i18n.test.ts` kini menolak entri kamus yang kunci, teks ID, atau teks EN-nya berawalan "Create training" atau "Buat training", tanpa membedakan huruf besar. Tes ini menemukan dua label yang terlewat pada pencarian awal, yaitu tombol di dialog Butuh training dan tautan di lonceng notifikasi.
- **Bukti:** di pratinjau HR, menu baris, kolom Langkah berikutnya, tombol di detail requirement, dan dialog Butuh training menampilkan "Tambah Training" dalam ID dan "Add Training" dalam EN, sedangkan lonceng menampilkan "Buka Development Requirement". Kalimat petunjuk untuk peran tanpa tombol belum kami lihat di pratinjau karena data contoh tidak memiliki requirement tanpa training milik pegawai tersebut. Di kolom Langkah berikutnya pada 1440 px, "Tambah Training" turun menjadi dua baris seperti tombol "Buka Training" di sebelahnya. Di 375 px, "Tambah Training untuk semua (2)" selebar 259 px di dalam ruang sekitar 271 px. "Tambah Training Ulang" hanya kami ukur dengan mengganti teks tombol di kolom itu (tiga baris, setinggi tombol "Training ulang / Tindak Lanjut"), karena keadaan training ulang yang belum dibuat sulit dibentuk di data contoh.
- **Tinjauan:** agen d4-reviewer menemukan kalimat petunjuk yang menyuruh peran tanpa tombol untuk menekannya, label lonceng yang menyamai tombol form padahal membuka daftar, label lama di TEST-PLAN-D4, TEST-ACCOUNTS-D4, dan DEMO-SCRIPT-D4 (termasuk klaim keliru bahwa Training Tracking tidak punya tombol Add Training), serta daftar testid yang tidak sesuai dengan nilai di halaman. Semuanya sudah diperbaiki.

## Filter periode, kalender Daily KPI, dan data ganda · 5 Des 2026

Pada 5 Desember 2026 malam, tim menyampaikan empat temuan setelah mencoba situs, yaitu data pegawai yang ganda di Training Tracking, filter periode Performance Review yang tiba-tiba memuat Januari dan tidak sama dengan filter periode fitur lain, data pegawai yang tidak selaras antara Development Requirement dan Training Tracking, serta kalender Daily KPI yang tidak menampilkan semua tanggal bulan berjalan.

- **Filter periode:** setiap halaman sebelumnya menyusun daftar bulan dari datanya sendiri, sehingga Performance Review memuat Januari 2026 karena ada satu scorecard periode 2026-01 yang disimpan pada 17 November saat pengujian, sedangkan Development Requirement menyusun daftar dari bulan requirement terakhir dicatat dan Training Tracking dari tanggal training. Fungsi baru `periodOptions` di `web/data/selectors.ts` kini menyusun satu rentang bulan tanpa celah, mulai dari Januari tahun berjalan (atau bulan data paling awal bila lebih awal) sampai bulan berjalan, dan dipakai oleh People Dashboard, Performance Review, ketiga halaman Daily KPI, Development Requirement, serta Training Tracking. Training Tracking boleh maju paling jauh 12 bulan karena training dapat direncanakan, sehingga tanggal ekstrem seperti 9999-12-31 tidak lagi memperpanjang daftar. People Dashboard tetap terbuka pada bulan terakhir yang memiliki data. Profil pegawai tetap memakai daftarnya sendiri karena hanya menampilkan periode yang sudah selesai dinilai.
- **Daftar bulan tanpa mengetik:** dropdown filter sebelumnya hanya menampilkan sepuluh pilihan, sehingga Februari dan Januari tersembunyi di balik "+2 lainnya". `PeriodFilter` kini menampilkan dua belas bulan, sedangkan filter lain tetap sepuluh.
- **Kalender Daily KPI:** kalender sebelumnya hanya berisi hari kerja sampai hari ini, sehingga pada 5 Desember hanya tanggal 1 sampai 4 yang terlihat. Kalender kini menampilkan seluruh bulan dengan kolom Senin sampai Minggu dan singkatan hari yang sama seperti kalender DateField, dan akhir pekan berwarna merah seperti Base Calendar pada design system kelas (PISD 5277:644). Hanya hari kerja yang belum diisi dan hari ini (bila hari kerja) yang dapat dipilih, sedangkan tanggal yang belum tiba tampil polos.
- **Data ganda:** di database bersama, satu scorecard memiliki 13 development requirement terbuka dengan objective "Naikkan perencanaan strategis" yang disimpan berselang satu menit, dan setiap requirement mendapat training "Pelatihan rekonsiliasi" bertanggal 25 November. Objective itu sama persis dengan isi skrip Katalon TC-D4-004-01-Basic, sehingga data ini kami nilai berasal dari run QA yang diulang. Aturan baru yang menolak objective yang sama tidak kami pasang karena akan menggagalkan skrip itu pada setiap run; keputusan ini menunggu koordinasi dengan QA. Simpan massal training kini memuat ulang data sebelum baris create kedua pada requirement yang sama, sehingga training ganda dalam satu permintaan ditolak oleh aturan yang sudah ada, tanpa memuat ulang untuk baris pada requirement berbeda. Data ganda yang sudah tersimpan tidak kami ubah karena tabel D4 bersifat insert-only dan database dipakai bersama.
- **Setelah tinjauan ulang:** peninjau menemukan bahwa baris requirement di urutan teratas mendorong training ke halaman berikutnya, bahwa di bawah 1280 px kolom Requirement sumber tersembunyi sehingga beberapa requirement milik satu pegawai terbaca sebagai baris yang sama, dan bahwa daftar requirement belum memakai `visibleEmployees` seperti tile. Ketiganya diperbaiki: urutan dibalik, kolom Training menampilkan objective di bawah 1280 px (`cell-source-compact`), dan aturan daftar dipindahkan ke selector `needsWithoutTraining` yang dipakai bersama. Kalimat TEST-PLAN yang menyamakan jumlah baris dengan angka tile juga diperbaiki, karena tile menghitung pegawai sedangkan daftar menghitung requirement.
- **Tes:** `tests/d4/review-5des.test.ts` menguji rentang bulan, batas 12 bulan, dan tanggal 9999-12-31; `tests/d4/api.test.ts` menguji pemuatan ulang pada simpan massal.
- **Tinjauan:** agen d4-reviewer menemukan aturan objective yang mematahkan Katalon, daftar bulan tanpa batas atas, kalender yang mulai Minggu sedangkan DateField mulai Senin, hari ini di akhir pekan yang menjadi tombol, serta pemuatan ulang per pegawai yang terlalu sering. Semuanya sudah ditangani seperti di atas.

## Requirement tanpa training dan filter yang diseragamkan · 5 Des 2026

Setelah tim bertanya mengapa status Identified hanya terlihat di Development Requirement, kami memeriksa seluruh halaman dan menemukan lima ketidaksamaan (A1 sampai A5) yang kemudian diperbaiki.

- **A1, requirement tanpa training di Training Tracking:** requirement terbuka yang belum punya training sebelumnya hanya tampil di Development Requirement, padahal tile Need training di People Dashboard menghitungnya. Training Tracking kini menampilkan requirement tersebut sebagai baris berstatus **Belum ada training** (EN **No training yet**) dengan kolom Training dan Tanggal training berisi "—", sumbernya di kolom Requirement sumber, serta menu ⋮ berisi **Tambah Training** (form training tunggal yang pegawai dan requirement-nya sudah terkunci) dan **Buka Requirement Sumber**. Aturannya sama dengan tile dan lonceng, yaitu `needsTraining` di `web/data/selectors.ts`, sehingga ketiganya selalu menyebut requirement yang sama. Baris ini tidak dapat dicentang, berada di bawah seluruh training pada urutan Progres, dan tidak tampil untuk Employee karena US-D4-EMP-07 menetapkan bahwa `/training` milik Employee hanya berisi training. Tambah Training tidak tampil untuk Management dan untuk requirement milik penulis sendiri (`canAssess`). Filter Status mendapat pilihan **Belum ada training** di urutan terakhir, karena skrip Katalon memilih Direncanakan sebagai pilihan kedua.
- **A2, People Dashboard:** filter Training status mendapat pilihan **Belum ada training** yang menyaring pegawai yang dihitung tile Need training. Kolom Training menampilkan badge Belum ada training bila pegawai belum punya training sama sekali, dan bila pegawai sudah punya training tetapi masih ada requirement lain tanpa training, di bawah status training tampil "N requirement belum punya training." sehingga isi kolom tidak bertentangan dengan filter.
- **A3, arti periode Development Requirement:** periode sebuah requirement sebelumnya diambil dari bulan revisi terakhir, sehingga requirement November pindah ke Desember begitu training menyinkronkan statusnya. Selector baru `needPeriod` memakai bulan revisi pertama menurut WIB, dan dipakai oleh filter Development Requirement, baris requirement di Training Tracking, serta `periodOptions`.
- **A4, filter Departments dan Positions:** Development Requirement dan Training Tracking sebelumnya tidak punya filter Positions, dan memilih departemen tidak mengosongkan posisi di luar departemen itu. Props kedua filter kini dibuat oleh satu fungsi `orgFilters` yang dipakai kelima halaman (People Dashboard, Performance Review, Competency Gap, Development Requirement, Training Tracking), dan Positions selalu berada tepat setelah Departments. Development Requirement tidak lagi menampilkan filter Competencies kepada Employee, sama seperti Competency Gap.
- **A5, nama filter periode:** sebagian halaman memakai label "Period" dan sebagian "Periods". `PeriodFilter` kini menetapkan labelnya sendiri (**Period**, pilihan kosong **All periods** / **Semua periode**), sehingga halaman tidak dapat lagi memakai nama yang berbeda. Teks dalam bahasa Indonesia tidak berubah, dan testid `filter-all-periods`, `filter-latest-period`, serta `filter-daily-period` tetap sama.
- **Katalon:** objek Training Tracking memakai testid untuk tombol filter, teks "Semua periode", serta pilihan kedua pada daftar Status dan Periode. Ketiganya tidak berubah. Objek menu baris memakai aria-label "Aksi untuk test" dari nama training, sedangkan baris requirement memakai nama pegawai dan tujuan requirement. Karena data staging memuat puluhan requirement tanpa training, baris requirement diletakkan di bawah seluruh training: bila diletakkan di atas, training "test" yang diklik TC-D4-006-03 dan TC-D4-006-04 terdorong ke halaman kedua atau ketiga dan XPath-nya tidak menemukan apa pun.
- **Tes:** `tests/d4/review-5des.test.ts` menguji bulan requirement pada batas hari WIB dan setelah revisi berikutnya, filter Belum ada training di Dashboard, requirement yang keluar dari daftar setelah training direncanakan lalu kembali setelah training itu dibatalkan, pengosongan posisi saat departemen diganti, serta daftar requirement tanpa training yang hanya memuat pegawai yang terlihat dan kosong untuk Employee.

## Penghitung Training Tracking menyebut isi daftar · 6 Des 2026

Pada pengecekan situs live tanggal 6 Desember 2026, filter Status **Belum ada training** menampilkan 26 requirement, tetapi penghitung di bawah tabel tertulis "Menampilkan 1–10 dari 26 training". Penyebabnya, `DataTable` di Training Tracking selalu menerima kata benda `trainings`, padahal sejak perbaikan A1 daftar ini juga memuat requirement yang belum punya training.

- **Penghitung:** kata bendanya kini dipilih oleh `trainingListNoun` di `web/features/training/rows.ts` berdasarkan isi daftar. Daftar yang hanya berisi training tetap memakai **training**, daftar yang hanya berisi requirement memakai **requirement**, dan daftar campuran memakai **baris** (EN **rows**). Training yang baru disimpan dan disematkan oleh `DataTable` ikut dihitung, sehingga setelah sebuah training dibatalkan di bawah filter Belum ada training, penghitung menyebut "2 baris", bukan "2 requirement".
- **Label lain:** empty state filter Belum ada training kini berjudul "Tidak ada requirement yang cocok". Label "Pilih semua training" dan "N training dipilih" tetap memakai kata training, karena hanya training yang dapat dicentang. Untuk itu `Selection` di `DataTable` mendapat properti `noun` opsional yang dipakai oleh bar pilihan dan checkbox Pilih semua, dan halaman lain tidak berubah. Nama tabel untuk pembaca layar tetap "Training" dalam bahasa Indonesia, sedangkan dalam bahasa Inggris berubah dari "Trainings" menjadi "Training".
- **Katalon:** objek di `~/Katalon Studio/HRMS_D4` tidak memakai teks penghitung, label pilih semua, maupun nama tabel, sehingga tidak ada skrip yang terdampak.
- **Penghitung tanpa filter:** bagi HR, Manager, dan Management, daftar bawaan memuat requirement yang menunggu training, sehingga penghitungnya kini menyebut baris, misalnya "dari 68 baris". Bagi Employee daftar ini hanya berisi training, sehingga tetap menyebut training.
- **Tes:** `tests/d4/review-5des.test.ts` menguji keempat kasus `trainingListNoun`: hanya training, hanya requirement, campuran, dan daftar kosong. Ketiga kata bendanya dibungkus `msg`, sehingga tes i18n memastikan setiap kata benda ada di kamus.

## Form Daily KPI di samping kalender · 6 Des 2026

Tim menilai kartu KPI saya hari ini terlalu kosong. Di samping kalender bulan hanya ada Tanggal, KPI posisi, dan Katalog, sehingga sekitar dua pertiga baris itu kosong dan baris skor pertama baru terlihat di bawah lipatan layar. Frame D12 di Figma D4 V2 memakai tata letak yang sama karena merupakan hasil capture dari kode.

- **Tata letak:** tata letak kartu kini ditentukan oleh lebar kartu, bukan lebar layar, karena mulai 1024 px sidebar mengambil 260 px. Bila kartu cukup lebar (sekitar 888 px, yaitu layar 1280 px ke atas dengan sidebar terbuka), kolom kanan kalender memuat seluruh form: Tanggal, KPI posisi, dan Katalog dalam satu baris, lalu daftar skor, total, dan tombol Simpan. Pada kartu yang lebih sempit, seperti layar 768 sampai 1279 px, Tanggal, KPI posisi, dan Katalog tetap di samping kalender seperti sebelumnya, sedangkan daftar skor berada di bawahnya selebar kartu. Di ponsel semuanya bertumpuk. Kolom kalender menyempit dari 22rem menjadi 18rem agar baris skor tetap empat kolom di 1280 px.
- **Baris skor:** susunan empat kolom (nama KPI, Skor, Gap, Komentar) kini mengikuti lebar daftar itu sendiri lewat *container query* `@xl` (576 px), bukan breakpoint layar `sm`. Perubahan ini juga berlaku saat tidak ada hari yang terlewat (form dengan kolom Tanggal), sehingga di sana empat kolom baru muncul mulai layar sekitar 692 px, bukan 640 px. Pada lebar 640 sampai 691 px kolom nama KPI sebelumnya hanya sekitar 70 sampai 120 px.
- **Form tetap terpasang:** daftar skor dan tombol Simpan kini berada di posisi yang sama di kedua cabang (dengan dan tanpa kalender), sehingga tidak dibuat ulang saat hari terlewat terakhir disimpan. Pada pengecekan di pratinjau, fokus keyboard setelah menyimpan jatuh ke `body`, baik saat kalender masih tampil maupun setelah cabang berganti. Penyebab yang paling mungkin adalah tombol Simpan dinonaktifkan selama proses simpan; hal ini belum diperbaiki.
- **Katalon:** testid `readonly-daily-date`, `readonly-daily-role`, `readonly-daily-catalog`, `daily-line-N`, `input-daily-score-N`, dan `btn-save-daily` tidak berubah, begitu pula teksnya. `daily-missed` kini hanya membungkus pemberitahuan kuning, tidak lagi kalender dan kolom di sampingnya; tidak ada tes atau objek Katalon yang memakainya. Objek Daily KPI di `~/Katalon Studio` (HRMS_D4 dan Show and Tell) memakai testid dan teks, bukan posisi elemen, dan urutan isian teks tidak berubah, sehingga tidak ada skrip yang terdampak.
- **Figma:** frame D12 belum diperbarui dan masih menunjukkan tata letak lama.

## Nama modul mengikuti bahasa dan judul kolom Hari terisi · 6 Des 2026

Pada pengecekan situs live tanggal 6 Desember 2026, judul kolom **Hari terisi (/4)** di tabel tim Daily KPI tidak langsung dipahami, dan sidebar tetap berbahasa Inggris saat bahasa ID dipilih. Sebelumnya UI-D4-001 §6 menetapkan bahwa nama modul tidak diterjemahkan; aturan itu kini diubah atas permintaan pengguna.

- **Judul kolom:** tabel tim Daily KPI kini berjudul **Hari terisi (dari N hari kerja)** / **Days filled (of N working days)**. Angka N tetap dihitung oleh `workingDaysSoFar`, dan di mode EN bentuknya tunggal bila hanya ada satu hari kerja ("of 1 working day"), yaitu hari Senin sampai Jumat dari tanggal 1 sampai hari ini, tanpa memperhitungkan hari libur. Pada 1440 px judul ini terbagi menjadi dua baris, sama seperti judul Compiled score / Gap dari 85 di sebelahnya, dan tidak meluap.
- **Nama modul:** di mode ID, sidebar, judul halaman, judul tab browser, breadcrumb, judul kartu di profil pegawai, judul kartu riwayat (misalnya Riwayat Kesenjangan Kompetensi), tile Penilaian Kinerja {periode} di dashboard, chip sumber (Kebutuhan Pengembangan di detail scorecard, evaluasi lama, dan training; Penilaian Kinerja {periode} di detail requirement), serta pilihan filter Sumber dan Jenis sumber di Development Requirement memakai Dasbor, Dasbor Karyawan, Penilaian Kinerja, KPI Harian, Kesenjangan Kompetensi, Kebutuhan Pengembangan, dan Pemantauan Pelatihan. HRMS dan Logout tidak berubah. Terjemahannya ada di `web/i18n/dictionary/shared.ts`, dan setiap pemanggil `PageHeader`, `DetailHeader`, serta `Card` yang menampilkan nama modul kini membungkusnya dengan `t()`.
- **Yang belum ikut:** kalimat dan label link masih memakai nama Inggris, misalnya subjudul KPI Harian "... titik awal Performance Review", tile "Performance Review selesai", "Buka Performance Review", dan "Kembali ke Competency Gap". Bagian ini sengaja dibiarkan karena objek Katalon `a_Buka Performance Review` (TC-D4-005-03) mencari link tersebut lewat teks, dan TC-D4-003-04 memeriksa bahwa teks "Competency Gap" ada di halaman. Setelah perubahan ini, di mode ID teks tersebut di halaman Kesenjangan Kompetensi hanya tersisa pada petunjuk cakupan yang tampil untuk HR dan Manager, sehingga TC-D4-003-04 diperkirakan gagal bila dijalankan dengan akun Management; sebaiknya QA memindahkan asersinya ke testid `page-title`. Petunjuk "klik Lihat sumber pada kartu Competency Gap" di halaman Kesenjangan Kompetensi kini menyebut kartu yang di mode ID berjudul Kesenjangan Kompetensi; perubahan kalimat ini menunggu koordinasi dengan QA.
- **Katalon:** objek menu sidebar di `~/Katalon Studio` (HRMS_D4 dan Show and Tell) memakai XPath testid `nav-performance-review`, `nav-daily-kpi`, `nav-competency-gap`, `nav-development-requirement`, dan `nav-training-tracking`. testid ini tetap dibentuk dari nama Inggris, begitu pula testid kartu (`card-performance-review`, `card-competency-gap`) yang dibentuk lewat `sourceText`, sehingga objek tersebut tidak terdampak.
- **Pengecekan:** pratinjau fixture sebagai HR di 1440 px dan 375 px, dalam bahasa ID dan EN. Di sidebar selebar 201 px, Kebutuhan Pengembangan terbagi menjadi dua baris tanpa terpotong, sama seperti Development Requirement sebelumnya, dan halaman tidak memiliki scroll horizontal. Peran Employee, Manager, dan Management tidak dicek terpisah karena teks yang berubah sama untuk semua peran.

## Satu baris per sesi training · 6 Des 2026

Training Tracking terlalu penuh saat satu training diikuti banyak orang, karena setiap peserta tampil sebagai baris sendiri; pada data contoh 45 baris, satu angkatan 48 peserta memenuhi lima halaman. Training tetap disimpan satu per orang karena hasil dan keputusan HR dicatat per requirement, sehingga sesi dibentuk di tampilan, tanpa tabel atau migrasi baru.

- **Kunci sesi:** `trainingSessionKey` di `shared/rules.ts` menyatukan nama training (dipangkas, spasi dirapatkan, huruf kecil) dengan tanggalnya. Kunci ini dipakai aturan duplikat server `assertNoDuplicateTraining`, sehingga "Excel  lanjutan" kini terhitung sama dengan "Excel Lanjutan" pada requirement yang sama, serta oleh pengelompokan daftar, kartu detail, form, dan `openNeedChoices`.
- **Daftar:** training dengan kunci yang sama untuk dua pegawai berbeda atau lebih tampil sebagai satu baris sesi (`groupSessions` di `web/features/training/rows.ts`). Satu pegawai yang mengikuti satu training untuk dua requirement tetap tampil sebagai dua baris biasa, karena sesi itu hanya berisi satu orang. Bila ada baris sesi, hitungan di bawah daftar memakai kata "baris", karena satu baris sesi berisi beberapa training. Pengelompokan dilakukan setelah filter, sehingga pencarian nama satu pegawai tetap menampilkan baris biasa, dan dilewati saat daftar dibuka dari fokus peringatan. Baris sesi tidak punya checkbox. Training yang baru disimpan lewat form satu training menyematkan baris sesinya; form Add Training massal, seperti sebelumnya, tidak menyematkan baris.
- **Menu ⋮ sesi:** Lihat Peserta, Perbarui Progres untuk semua peserta yang masih berjalan dan boleh dinilai oleh pengguna (memakai form massal yang sudah ada), dan Tambah Peserta dengan nama serta tanggal sesi terisi. Lihat Peserta dan Perbarui Progres selalu membaca peserta baris itu yang terbaru, mengikuti filter yang aktif, dan training yang sudah tersimpan dari form Perbarui Progres yang masih terbuka tidak dikirim lagi.
- **Detail training:** kartu Peserta di sesi ini dengan tautan ke training setiap peserta.
- **Form:** kolom Training / aktivitas mengusulkan nama sesi yang masih terbuka, memberi tahu bila nama dan tanggal masuk ke sesi yang ada, dan menawarkan tanggal sesi bernama sama. Requirement yang sudah menjadi peserta sesi yang diketik ditandai "Tidak ikut disimpan" dan tidak dikirim, sama dengan pola baris yang ditolak di Update Progress massal; sebelumnya form menerimanya lalu gagal saat disimpan. Form satu training menampilkan pesan yang sama di bawah kolom nama dan tidak menyimpan. Tombol tanggal sesi tidak menawarkan tanggal sebelum hari ini untuk training Planned dan retraining, karena form menolak tanggal itu. Untuk training Completed, tombol itu juga tidak menawarkan tanggal setelah hari ini. Bila requirement yang dipilih sudah ada di sesi yang diketik, form tidak lagi menampilkan ajakan "Masuk ke sesi yang sudah ada", dan form massal yang semua requirement-nya sudah ada di sesi itu menulis "Semua requirement yang dipilih sudah punya training dengan nama dan tanggal ini." sebagai ganti "Pilih minimal satu requirement.". Form retraining massal kini juga mendapat usulan nama sesi.
- **Hitungan:** "N peserta" di baris sesi, daftar peserta, dan pemberitahuan form menghitung pegawai berbeda, bukan jumlah training. Pemberitahuan form tidak menghitung peserta Cancelled. Kartu peserta di detail memuat semua peserta yang terlihat, termasuk yang Cancelled, dengan badge statusnya. Daftar peserta menampilkan requirement setiap training di samping ID pegawai, dan form Perbarui Progres sesi menampilkan requirement di bawah nama, sehingga satu pegawai dengan dua requirement di sesi yang sama dapat dibedakan.
- **Teks panjang:** judul dan deskripsi modal (`FormModal`) serta kotak `Notice` kini memecah kata yang sangat panjang, sehingga nama training 200 karakter tanpa spasi tidak melebar keluar modal.
- **Peran:** Management hanya melihat Lihat Peserta. Employee tidak punya menu Training Tracking, dan kartu peserta hanya memuat pegawai yang terlihat sehingga tidak tampil baginya.
- **Ditunda:** requirement yang menunggu training tetap tampil satu per baris (keputusan pengguna 6 Des 2026).
- **Katalon:** baris training satu orang, `menu-view-detail`, dan teks tombol Simpan tidak berubah. Objek `svg_lucide lucide-ellipsis-vertical` di HRMS_D4 mencari tombol berlabel "Aksi untuk test", dan "test" di sana adalah nama aktivitas training, karena label baris biasa adalah "Aksi untuk {aktivitas}". Bila di situs live ada dua training aktif atau lebih bernama "test" untuk pegawai berbeda pada tanggal yang sama, keduanya menjadi satu baris berlabel "Aksi untuk 2 peserta · test" yang menunya tidak berisi Lihat Detail dan Open Source Requirement, sehingga TC-D4-006-03 dan 04 akan gagal. Data live belum dapat dicek karena koneksi Supabase belum tersedia di sesi ini; perubahan skrip perlu dikoordinasikan dengan QA.
- **Tes:** `tests/d4/training-sessions.test.ts` menguji kunci sesi, aturan duplikat dengan spasi dan status Cancelled, pengelompokan 1, 2, dan 40 peserta, pembeda jenis baris, dan pencarian anggota sesi, serta satu pegawai dengan dua training di sesi yang sama yang tetap menjadi baris biasa. Perbarui Progres sesi dan pesan duplikat form satu training dicek di pratinjau fixture. Tampilan dicek di mode fixture pada 1440 dan 375 px, ID dan EN, sebagai HR dan Manager, dengan nama training 200 karakter; Management dan Employee dicek tampil tanpa error.

## HR Manager mendapat peran HR · 6 Des 2026

Pengguna tidak dapat memfinalisasi Daily KPI dengan akun HR Manager, karena pola `*-MGR` menjadikan HR Manager sebagai Manager, sedangkan sejak 4 Des hanya HR yang memfinalisasi Performance Review dari Daily KPI. Atas permintaan pengguna, HR Manager kini diperlakukan sebagai HR.

- **Kode:** `D4_ROLE_SQL` di `lib/neon/d4-rules.ts` menaruh `HCC-HR-MGR` di cabang HR sebelum pola `*-MGR`. Perubahan berlaku tanpa migrasi Neon setelah PR ini di-merge. Komentar peran di `lib/access-rules.ts` ikut diperbarui.
- **Tabel keputusan:**

  | Jabatan | Peran | Finalisasi dari Daily KPI | Tulis lainnya |
  |---|---|---|---|
  | `POS-HR`, `DEMO-D3-HR`, staf HR `HCC-*` | HR | Ya, kecuali untuk diri sendiri | Ya |
  | `HCC-HR-MGR` | HR (sebelumnya Manager) | Ya (sebelumnya 403) | Ya |
  | `*-MGR` lainnya | Manager | Tidak, 403 | Ya |
  | `DIR-*` | Management | Tidak | Tidak |
  | lainnya | Employee | Tidak | Hanya Daily KPI miliknya |

- **Belum dapat dipakai:** Buka Kembali Periode, yang juga khusus HR, belum berfungsi di situs gabungan karena tabel `d4_period_reopenings` belum ada di Neon (dicek read-only 6 Des 2026). Masalah ini sudah ada sebelum perubahan ini.
- **Sandbox:** aturan yang sama dibawa oleh migrasi Supabase `20261206120000_d4_hr_manager_is_hr.sql`, yang disalin ke `supabase/migrations-d4` sebagai rujukan; situs gabungan tidak menjalankan file itu.
- **Pengecekan:** ekspresi peran lama dan baru dibandingkan read-only terhadap data Neon, dan hanya 11 akun `HCC-HR-MGR` yang berubah dari Manager ke HR. TC-D4-008-37 ditambahkan ke TEST-PLAN-D4. Repo ini tidak memiliki tes otomatis untuk `D4_ROLE_SQL`.

## Pilihan Periode dan Pemeriksaan Riwayat pada 15 Desember 2026

Pada entri dan riwayat KPI Harian di ponsel, pengguna hanya dapat membaca huruf pertama bulan. Kami menyediakan ruang untuk ikon kalender, bulan, dan tahun. Perubahan yang sama membuat pilihan “Semua periode” terbaca utuh pada daftar penilaian, kebutuhan, dan pelatihan.

Kami memeriksa perbaikan ini pada data contoh dalam bahasa Indonesia dan Inggris. Pada riwayat kelima fitur, waktu penyimpanan sudah mencantumkan detik. Tanggal kegiatan tetap mengikuti tanggal yang diisi pengguna.

### Dampak terhadap Katalon

Penguji dapat tetap menggunakan pengenal kolom periode dan urutan. Sesudah menyimpan, buka riwayat dan periksa waktu pada versi terbaru. Untuk periode yang sudah ditutup dan memiliki nilai harian, HR dapat mengesahkan penilaian pertama. Periksa bahwa revisi pada periode tersebut ditolak. Skenario lama yang mengharuskan pembukaan kembali periode perlu disesuaikan.

## Penamaan Menu D4 pada Aplikasi Gabungan · 15 Desember 2026

Saat memeriksa riwayat akun contoh, kami menemukan nama menu *Daily KPI* pada halaman berjudul KPI Harian. Di bagian Kinerja & Pelatihan, kami menyamakan keenam nama menu bahasa Indonesia dengan [pedoman navigasi](UI-D4-001.md#5-navigasi-k9). Tautan, nama berbahasa Inggris, dan aturan akses tetap sama.

Pada salinan lokal, kami membuka menu dengan peran pegawai, staf HR, manajer, dan direktur. Kami memeriksa lebar 320, 390, 768, 1.024, dan 1.440 piksel dalam kedua bahasa. Nama menu sesuai dengan halaman yang terbuka pada 200 pemeriksaan. Kami juga mencocokkan nilai dua hari kerja dengan perhitungan pada [rencana pengujian](TEST-PLAN-D4.md#10-pengujian-tampilan-dan-riwayat).

## Hasil Pencarian di Ponsel pada 15 Desember 2026

Ketika pencarian tidak menemukan pegawai, pengguna ponsel hanya melihat garis di bawah daftar. Keterangan hasil pencarian berada di dalam tabel yang hanya tampil mulai lebar 640 piksel. Kami memindahkan keterangan ke luar tabel agar pengguna ponsel dapat membaca alasan daftar kosong dan cara mengubah pencariannya.

Pada enam daftar, kami memeriksa 36 tampilan ponsel yang sebelumnya tidak memuat keterangan dan membandingkannya dengan 36 tampilan yang lebih lebar. Seluruhnya menampilkan petunjuk yang sesuai. Penguji dapat mengikuti [langkah 8 dan 9](TEST-PLAN-D4.md#10-pengujian-tampilan-dan-riwayat). Di Katalon, periksa elemen `table-empty` pada bagian yang sedang dicari. Halaman KPI Harian dapat memuat dua keterangan berbeda untuk entri pribadi dan daftar pegawai.

## Revisi Penilaian dan Penyimpanan Ulang pada 15 Desember 2026

Kami menambahkan peringatan sebelum dan sesudah satu kali revisi sesuai [UIUX-01](https://planka.ayutrans.id/cards/1909732529183655313). Pada pelatihan, kami menampilkan hasil setiap baris sesuai [UIUX-05](https://planka.ayutrans.id/cards/1909739739326449214). Ketika hanya sebagian data yang tersimpan, pembaruan berikutnya tidak mengirim ulang baris yang berhasil.

Dalam pemeriksaan [UIUX-08](https://planka.ayutrans.id/cards/1909745309764814608), pemberitahuan menutupi tombol simpan. Setelah koneksi pulih, pesan lama juga masih terlihat bersama hasil terbaru. Kami memindahkan pemberitahuan ke dalam formulir dan membersihkannya saat penyimpanan berikutnya dimulai.

Pada salinan lokal, kami menguji lima keadaan dalam dua bahasa pada lebar 320, 390, 768, dan 1.440 piksel. Kami juga memeriksa kelima formulir di komputer dan ponsel. [Langkah 10 sampai 13](TEST-PLAN-D4.md#10-pengujian-tampilan-dan-riwayat) mencakup pengujian ulang dan perbandingan dasbor dengan sumber penilaian.

## Catatan Penilaian pada 15 Desember 2026

Kami menemukan bahwa dasbor berpindah ke riwayat pegawai saat pembaca meringkas catatan penilaian sepanjang 4.000 karakter. Dalam empat percobaan, isi catatan tetap utuh, tetapi tombol untuk membukanya kembali keluar dari layar. Kami memperbaiki posisi tampilan setelah catatan diringkas.

Pada salinan lokal, kami memeriksa dasbor dan rincian penilaian pada delapan ukuran layar dalam bahasa Indonesia dan Inggris. Sebelas percobaan dengan teks panjang dan dua dengan teks pendek lulus. Kami mencocokkan seluruh isi catatan dengan teks yang dimasukkan. [Langkah 14](TEST-PLAN-D4.md#10-pengujian-tampilan-dan-riwayat) memuat cara mengulangi pemeriksaan dengan data contoh.
