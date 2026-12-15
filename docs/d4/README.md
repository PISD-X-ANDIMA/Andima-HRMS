# Dokumentasi D4 V2

## Integrasi PostgreSQL pada 14 Desember 2026

Kami mengikuti [petunjuk migrasi pada README utama](../../README.md#pemasangan-dan-pengujian-d4) untuk pemasangan baru dan pengujian di komputer lain. Kami menggunakan akun contoh dalam pengujian lokal sehingga hasilnya belum membuktikan kondisi data bersama.

1. Kami memeriksa bahwa sebelas tabel D4 tersedia dan setiap jabatan yang dapat dinilai memiliki indikator dengan total bobot 100. Sejak November 2026, D4 menggunakan indikator D1 untuk jabatan yang sudah dipetakan dan memenuhi ketentuan bobot. Jabatan lainnya menggunakan pemetaan D4 yang tersedia.
2. Pegawai dapat menyimpan nilai harian sendiri satu kali untuk setiap tanggal sejak awal bulan hingga hari ini. Direktur hanya dapat membaca data. Staf HR dan manajer HR dapat mengesahkan nilai bulanan pegawai lain. Manajer di luar HR tidak dapat mengesahkan nilai.
3. Untuk bulan berjalan dan satu bulan sebelumnya, HR dapat merevisi penilaian bulanan satu kali per pegawai dan per bulan. Untuk periode sejak September 2026 yang sudah ditutup, HR masih dapat mengesahkan nilai pertama pegawai berdasarkan data harian yang tersedia. Riwayat sebelumnya tetap tersimpan.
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

Sesuai keputusan pemilik produk pada 29 November 2026 dalam [TR-D4-001](https://docmost.ayutrans.id/s/hrms/p/dPjb2IrYir), nilai harian yang sudah disimpan bersifat final. Pada kasus uji TC-D4-008-02, aplikasi harus menolak penyimpanan kedua untuk pegawai dan tanggal yang sama tanpa menambah catatan. Batas satu kali revisi berlaku pada penilaian bulanan. Untuk menghitung nilai bulanan, aplikasi membulatkan rata-rata setiap indikator sebelum menerapkan bobotnya. Pemilik produk masih perlu memeriksa contoh perhitungan dengan rata-rata pecahan.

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
| [TEST-PLAN-D4.md](TEST-PLAN-D4.md) | Matriks pengembang dengan 230 nomor kasus dan tiga skenario lintas fitur. Nomor dalam berkas penguji dan skrip Katalon dapat berbeda. |
| [MIGRATION-RUNBOOK-D4.md](MIGRATION-RUNBOOK-D4.md) | Riwayat Supabase pada November 2026. Gunakan README utama untuk PostgreSQL. |
| [PRISMA-CONTRACT-D4.md](PRISMA-CONTRACT-D4.md) | Kajian Prisma ORM 8 pada 1 Desember 2026. Aplikasi gabungan memakai Prisma ORM 7.10.1. |
| [QA-STABILITY-D4.md](QA-STABILITY-D4.md) | Arsip uji stabilitas dan empat laporan masalah pada versi awal D4. |
| [PLANKA-D4.md](PLANKA-D4.md) | Konvensi board Planka "Squad D4" (layout, nama, label peran) + matriks kartu ↔ bukti |
| [RN-D4-016 di Docmost](https://docmost.ayutrans.id/s/hrms/p/jcmHV9cJ64) | Catatan rilis V2.15, hasil pengujian tampilan dan migrasi, serta pemeriksaan yang memerlukan akun kelompok. |

## Figma

Kami menempatkan [tampilan integrasi D4 pada 15 Desember 2026](https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F/PISD-D4-V2?node-id=1316-2) di halaman tersendiri. Kami menggunakan data contoh dan membedakan tampilan komputer selebar 1.440 piksel dari tampilan ponsel selebar 390 piksel. Halaman 5 Desember tetap tersedia untuk membandingkan versi sebelumnya.

## Pengujian Ulang Tanggal 15 Desember

Setelah memperbaiki lebar pilihan periode, kami memeriksa tulisan bulan dan tahun pada entri dan riwayat KPI Harian serta pilihan “Semua periode” pada daftar penilaian, kebutuhan, dan pelatihan. Kami juga membandingkan tujuh angka dasbor dengan ringkasan MID untuk September dan Desember 2026 pada PostgreSQL 16 dan 17. Hasil kedua perhitungan sesuai pada data contoh.

Kami juga menyesuaikan nama menu D4 dalam bahasa Indonesia dengan judul halaman. Pada lima lebar layar, kami mencocokkan 200 tampilan menu dengan halaman tujuannya untuk empat peran dalam dua bahasa. Pegawai melihat Kinerja Saya dan KPI Harian. Staf HR, manajer dan direktur melihat enam menu, dengan tindakan yang tersedia sesuai perannya.

Di ponsel, pencarian tanpa hasil sekarang menampilkan petunjuk untuk mengganti kata kunci atau penyaring. Dalam 72 pemeriksaan pencarian pada enam daftar dan dua bahasa, kami memastikan teks yang sama tampil pada lebar 639 dan 640 piksel serta empat ukuran lain. Pada daftar penilaian dengan 72 pegawai contoh, kami juga memeriksa seluruh halaman dengan pilihan 10, 20, 50, dan 100 baris.

Saat memeriksa hasil penilaian, kami menelusuri lima indikator dari dasbor ke profil pegawai dan catatan sumber. Nilai akhir pada ketiga halaman sama. Di [Figma](https://www.figma.com/design/blDVBM6m8VC02A7PvouX4F/PISD-D4-V2?node-id=1316-2), layar 02.11 dan 02.14 memperlihatkan batas satu kali revisi. Layar 06.11 menunjukkan hasil pembaruan setiap pelatihan. Pada layar 05.17 dan 05.18, staf HR menyimpan kembali baris yang gagal setelah koneksi pulih.

Kami menguji enam daftar pada 23 lebar layar dari 320 hingga 1.440 piksel sebagai staf HR dan direktur dalam bahasa Indonesia dan Inggris. Dalam 552 pemeriksaan di komputer pengembang, tidak ada tabel yang perlu digulir ke samping. Pada 92 pemeriksaan daftar pelatihan, status dan jumlah peserta terbaca utuh, termasuk saat satu sesi diikuti 100 orang. Untuk sesi dengan dua status, kami melihat angka 5 di samping “Direncanakan” dan 7 di samping “Berjalan”.

[Langkah pemeriksaan](TEST-PLAN-D4.md#10-pengujian-tampilan-dan-riwayat) mencakup penyimpanan hingga detik dan pengulangan setelah koneksi terputus. Gunakan akun uji pada situs yang disepakati untuk memastikan hasilnya sebelum menerima versi gabungan.
