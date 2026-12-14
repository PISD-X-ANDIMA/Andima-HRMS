# Dokumentasi D4 V2

## Integrasi PostgreSQL pada 14 Desember 2026

Kami mengikuti [petunjuk migrasi pada README utama](../../README.md#pemasangan-dan-pengujian-d4) untuk pemasangan baru dan pengujian di komputer lain. Kami menggunakan akun contoh dalam pengujian lokal sehingga hasilnya belum membuktikan kondisi data bersama.

1. Kami memeriksa bahwa sebelas tabel D4 tersedia dan setiap jabatan yang dapat dinilai memiliki indikator dengan total bobot 100. Sejak November 2026, D4 menggunakan indikator D1 untuk jabatan yang sudah dipetakan dan memenuhi ketentuan bobot. Jabatan lainnya menggunakan pemetaan D4 yang tersedia.
2. Pegawai hanya dapat mengisi nilai harian untuk dirinya sendiri satu kali per tanggal. Direktur hanya dapat membaca. Staf HR dan HR Manager dapat melakukan finalisasi nilai pegawai lain. Manager di luar HR tidak memperoleh hak finalisasi.
3. Untuk bulan berjalan dan satu bulan sebelumnya, HR dapat menyimpan satu revisi. Sejak September 2026, periode yang sudah ditutup tetap menerima finalisasi pertama per pegawai berdasarkan nilai harian yang tersedia. Kami mempertahankan riwayat periode lama.
4. Kami memeriksa tampilan per hari dan per periode, catatan dari D3 sesuai izin akun, serta jumlah peserta unik dalam satu pelatihan. Setelah pembatalan pelatihan terakhir, kebutuhan yang masih terbuka kembali masuk dalam hitungan pegawai yang memerlukan pelatihan.

Periksa hasil pada salinan integrasi dengan akun yang berwenang. Kueri pertama harus menghasilkan 11. Kueri kedua menampilkan jabatan yang perlu diperiksa. Ringkasan MID hanya memiliki baris untuk periode yang sudah memiliki data.

```sql
select count(*) from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
  and table_name in ('d4_competency_assessments','d4_development_need_versions','d4_development_needs',
    'd4_kpi_assessments','d4_kpi_catalog_versions','d4_kpi_daily_entries','d4_kpi_role_catalog',
    'd4_performance_evaluations','d4_position_kpi_roles','d4_training_records','d4_training_versions');
select source_version, role_order, sum(weight_percent)
from public.d4_kpi_catalog_rows group by 1, 2 having sum(weight_percent) <> 100;
select * from public.d4_mid_hrms_summary order by period desc limit 3;
```

Kami mengikuti arahan [jo di kanal pengembang](https://discord.com/channels/1548902749368877179/1549099555146965002/1581854525675937987) untuk memperbarui petunjuk dan menguji migrasi pada perangkat lain. [Arahan penggabungan kepada Valent](https://discord.com/channels/1548902749368877179/1549111795594174534/1581851363514519602) menetapkan Rabu, 16 Desember 2026. Penggabungan kode dan penerapan perubahan pada basis data bersama memerlukan langkah terpisah.

## Dasar Revisi

Pada rekaman presentasi kepada dosen tanggal 1 Desember 2026, menit 21.05 hingga 21.35 dan 26.11 hingga 27.13, kami membahas nama berulang dan beberapa peserta dalam satu kegiatan. Pada daftar pelatihan, kami menghitung setiap peserta satu kali dan mempertahankan seluruh kebutuhan yang terkait.

Rekaman pertemuan HRMS pada tanggal yang sama berakhir pada 1 jam 7 menit 15 detik, sebelum sesi D4. Untuk penyaring hari dan periode, penanda kalender, serta ringkasan MID, kami merujuk pada catatan peserta di WhatsApp D4 tanggal 1 Desember pukul 21.58 hingga 22.05 WIB dan 4 Desember pukul 00.16 hingga 00.20 WIB.

Kami mempertahankan aturan yang saat ini berlaku untuk satu kali pengisian harian dan pembulatan rata-rata setiap indikator sebelum pembobotan. Pemilik produk masih perlu mengonfirmasi aturan koreksi harian dan contoh hitung untuk rata-rata pecahan. Kami tidak mengubah hak akses D3 atau menghapus catatan lama.

## Dokumen Pendukung

| Dokumen | Isi |
|---|---|
| [PROMPT-D4-REDESIGN.md](PROMPT-D4-REDESIGN.md) | Brief redesign: kritik asistensi K1–K9, arah visual, pola, rencana Figma, DoD, dan penyesuaian saat eksekusi (§13) |
| [ALUR-PENGGUNAAN-D4.md](ALUR-PENGGUNAAN-D4.md) | Panduan alur penggunaan: siapa mengisi apa di layar mana, apa yang otomatis, dan satu tempat menulis untuk setiap data |
| [PEMBAHASAN-ALUR-D4.md](PEMBAHASAN-ALUR-D4.md) | Alasan setiap keputusan alur beserta sumbernya, squad yang terlibat, dan bagian yang belum kuat |
| [PERTANYAAN-TERBUKA-D4.md](PERTANYAAN-TERBUKA-D4.md) | Daftar pertanyaan terbuka untuk klien, PO, squad lain, dan dosen, dengan anggapan sistem sekarang |
| [UI-D4-001.md](UI-D4-001.md) | Interaction & Component Guideline: token, tipografi, pola wajib, menu ⋮ per fitur, navigasi, responsif, aksesibilitas |
| [API-D4-001.md](API-D4-001.md) | Endpoint Contract: struktur, izin, format error, aturan akses dan isi permintaan, seeder |
| [CHANGELOG-D4-V2.md](CHANGELOG-D4-V2.md) | Perubahan V1 → V2 dan pemetaan ke kritik K1–K9 |
| [RN-D4-001.md](RN-D4-001.md) | Release notes D4 V2.0: fitur, perubahan, known issues, catatan deployment |
| [EMPLOYEE-RULES-D4.md](EMPLOYEE-RULES-D4.md) | User story dan ketetapan sistem peran Employee (identitas dari B2, hak baca/tulis, tampilan, error) |
| [OBJECTIVE-COMPETENCY-GAP.md](OBJECTIVE-COMPETENCY-GAP.md) | Objective Competency Gap: tujuan, kompetensi per posisi, alur gap → requirement → training → reassessment, metode penutup gap, batasan D3/D1 (draf, menunggu persetujuan) |
| [AUDIT-UX-D4.md](AUDIT-UX-D4.md) | Audit UX, flow, dan traceability FR → route → Figma → Planka |
| [TEST-PLAN-D4.md](TEST-PLAN-D4.md) | Test plan + Requirement Traceability Matrix (141 TC/TS), format PASS/FAIL/BLOCKED, dependency |
| [MIGRATION-RUNBOOK-D4.md](MIGRATION-RUNBOOK-D4.md) | Riwayat Supabase pada November 2026. Gunakan README utama untuk PostgreSQL. |
| [PRISMA-CONTRACT-D4.md](PRISMA-CONTRACT-D4.md) | Ringkasan konsep contract, schema, dan signature di Prisma ORM 8, kondisi D4, dan usulan |
| [QA-STABILITY-D4.md](QA-STABILITY-D4.md) | Uji stabilitas (`npm test`, 90 tes + crawl browser) dan bug log BUG-D4-001…004 |
| [PLANKA-D4.md](PLANKA-D4.md) | Konvensi board Planka "Squad D4" (layout, nama, label peran) + matriks kartu ↔ bukti |
| [drafts/](drafts/README.md) | Teks siap tempel untuk Docmost (belum diterapkan) dan Planka (diterapkan 30 Sep 2026) |

## Figma

File **D4 V2**: https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F (tim student)

Dibuat sebagai file baru karena file PISD tim hanya bisa dibaca oleh akun ini. File pertama (`bpUIPDcmpjGbYzg0JuZnPH`) tidak bisa diakses lagi, jadi semua isi dibangun ulang di file ini. Isi saat ini:

- Variable collection **D4 V2 Tokens** (warna) dan text style `D4/*`.
- Board **00 Foundations & Components** dengan component set Button, Status Badge, Source Chip, Row Action Trigger, Menu Item, Toast, Metric Card, Form Field, Sidebar (6 varian menu aktif), Topbar, dan Pagination.
- Frame layar 01–34 di page `D4`, 7 baris per fitur, dengan 9 prototype link (⋮ → menu → Detail/History/Create, Save → Success Toast). Kode pembangunnya ada di plugin lokal [`figma-plugin/d4-v2-builder`](../../figma-plugin/d4-v2-builder/README.md), jadi frame bisa dibangun ulang di file lain.
- Section **D4 Web 1:1 (fix/D4-masukan-pst2, 23 Nov 2026)** di page `D4`: 36 frame tangkapan halaman asli (21 layar desktop, 9 state termasuk Loading dan Error, 6 layar ponsel 390). Ini acuan 1:1 terbaru; section 17 Nov diberi nama "arsip".

Setelah frame selesai, file ini dapat disalin ke page `D4` di file PISD oleh anggota tim yang punya akses edit.
