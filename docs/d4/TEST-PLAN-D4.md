| Field | Value |
| --- | --- |
| **Document ID** | TP-D4-001 |
| **Squad** | D4 – Performance & Training Development |
| **Type** | Test Plan & Requirement Traceability Matrix |
| **Status** | Draft – menunggu review QA (Stella Olivia) dan PO (Gabriella Steny Carla Joyasita) |
| **Date** | 30 Sep 2026 |
| **Derived From** | US-D4-001 s.d. US-D4-006; FR-D4-001 s.d. FR-D4-007; TR-D4-001; TR-D4-002 |
| **Related** | API-D4-001; UI-D4-001; RN-D4-001; PLANKA-D4 |
| **Kartu Planka** | [QA] Penyusunan Test Plan & Requirement Traceability D4 |

## 1. Tujuan dan cakupan

Dokumen ini memetakan setiap requirement D4 ke test case yang dapat dijalankan QA. ID test case diturunkan langsung dari checklist kartu QA di board Planka *Squad D4*, jadi satu baris checklist = satu TC ID. Test case baru (TC-D4-001) ditambahkan karena FR-D4-001 belum punya skenario di checklist mana pun. TC-D4-002-16 s.d. 19 (skala 1–100 katalog V6 dan kategori performa) ditambahkan 20 Okt 2026 dan belum ada di checklist Planka. TC-D4-002-20 dan 21 (scorecard lama setelah Actual digabung dengan Score, dan kunci Reference) ditambahkan 20 Okt 2026 untuk Q4 dan Q12, juga belum ada di Planka. TC-D4-002-25, TC-D4-006-24, TC-D4-008-20 dan TC-D4-008-21 ditambahkan 23 Nov 2026 untuk bug QA BUG-FN-D4-001, BUG-FN-D4-002 dan catatan PST 2 tentang "/ 100".

Di luar cakupan: sertifikasi/renewal, trigger performance-gap formal, dan reassessment wajib (Academic/Project Extension sampai ada sumber resmi — lihat TS-D4-002/003).

## 2. Cakupan Pengujian

Pada 15 Desember 2026, kami menghitung 230 nomor kasus dan tiga skenario lintas fitur di bagian 6. Jumlah ini mencakup riwayat pengujian versi lama. Angka tersebut tidak menunjukkan berapa kasus yang telah lulus.

Dokumen penguji versi 1.4 tanggal 6 Desember memuat 126 nomor tersendiri. Sebanyak 13 di antaranya sudah tidak berlaku. Saat mencatat hasil, sertakan nama dokumen, nomor, dan tujuan pengujian. Misalnya, TC-D4-004-18 di bagian 6 memeriksa kebutuhan ganda, sedangkan nomor yang sama dalam dokumen penguji memeriksa hak akses. Periksa kebutuhan ganda melalui 004-07 pada berkas Kasus Uji D4.

| Requirement | Prefix TC | Jumlah TC | Kartu QA |
|---|---|---|---|
| US-D4-001 / FR-D4-001 Performance Evaluation | TC-D4-001 | 6 (baru) | [QA] Pengujian Phase 1 |
| US-D4-002 / FR-D4-002 KPI Scorecard | TC-D4-002 | 41 | [QA] Pengujian Phase 1 |
| US-D4-003 / FR-D4-003 Competency Gap | TC-D4-003 | 12 | [QA] Pengujian Phase 2 |
| US-D4-004 / FR-D4-004 Development Requirement | TC-D4-004 | 18 | [QA] Pengujian Phase 2 |
| US-D4-005 / FR-D4-005 Training Tracking | TC-D4-005 | 29 | [QA] Pengujian Phase 3 |
| US-D4-006 / FR-D4-006 Dashboard KPI Orang | TC-D4-006 | 31 | [QA] Pengujian Phase 3 |
| FR-D4-007 / TR-D4-001 Keterhubungan data | TC-D4-007 | 9 | [QA] Pengujian Integration, Security, Validation & UI Quality |
| Daily KPI (wawancara D4, 14 Okt 2026) | TC-D4-008 | 38 | [QA] Pengujian Phase 1 |
| TR-D4-002 Security & audit | TC-D4-SEC | 10 | idem |
| TR-D4-002 Validation & UI quality | TC-D4-UIQ | 36 | idem |
| Skenario lintas fitur | TS-D4-001 s.d. 003 | 3 | [QA] TS-D4-00x (list To Do List QA) |
| **Jumlah nomor kasus dan skenario** | | **233** | |

Semua FR dan TR yang dapat diuji punya minimal satu TC positif dan satu TC negatif.

## 3. Format hasil test

| Status | Kapan dipakai |
|---|---|
| **Not Run** | Belum dijalankan (status awal semua TC) |
| **PASS** | Actual result sama dengan expected result |
| **FAIL** | Actual result berbeda → wajib ada tiket `[Bug] BUG-D4-xxx` di list Bug Report, TC ID ditulis di tiket |
| **BLOCKED** | Tidak bisa dijalankan karena dependency di §5; tulis ID dependency-nya (mis. `BLOCKED – O2`) |

Satu baris hasil: `TC ID | Tanggal | Tester | Role login | Build/commit | Status | Actual result | Evidence`.

## 4. Format evidence

1. Screenshot penuh browser (URL terlihat), nama file `TC-D4-002-05_FAIL_2026-10-07.png`.
2. Untuk hasil API: status HTTP + body `{ "error": { "code", "message" } }` (API-D4-001 §3).
3. Data uji hanya memakai nama placeholder (Alfa…Oscar) atau data bertanda `[seed-d4]`; mode preview menampilkan badge *Preview · data fiktif* dan **tidak** boleh dipakai sebagai evidence PASS.
4. Evidence dilampirkan di komentar kartu QA terkait, bukan di deskripsi.

## 5. Ketergantungan Pengujian

Daftar berikut mencatat prasyarat pada lingkungan lama. Untuk versi gabungan, gunakan [petunjuk PostgreSQL](../../README.md#pemasangan-dan-pengujian-d4) dan data uji terpisah. Pastikan versi yang terpasang sebelum mencatat status. Pada alur saat ini, pegawai mengisi KPI Harian satu kali per tanggal. Staf HR dan manajer HR dapat mengesahkan nilai pegawai lain. Untuk periode tertutup sejak September 2026, periksa pengesahan pertama dari entri harian dan penolakan revisi. Abaikan langkah lama untuk membuka kembali periode atau mengubah nilai harian yang sudah disimpan.

| ID | Dependency | TC terdampak | Pemilik |
|---|---|---|---|
| STG | Build staging + smoke test belum ada | Semua TC | WebDev (kartu Security … Final Staging Readiness) |
| O1 | KPI & gap belum membaca position **pada periode** (butuh riwayat position D3) | TC-D4-003-11, TC-D4-007-07 | PO + D3 |
| O2 | Migrasi katalog KPI V5.1 belum diterapkan ke Supabase bersama | TC-D4-002-03, TC-D4-006-06, TC-D4-007-08 | PO + Back End |
| O3 | Sales Admin memakai KPI Sales & Marketing (sementara) | TC-D4-002-01/02 untuk position Sales Admin | PO |
| O4 | HR Associate belum punya KPI V5.1 | TC-D4-002-01/02 untuk HR Associate (expected: form menolak simpan) | PO |
| O5 | Migrasi katalog KPI V6 skala 1–100 (`20261017130000_d4_kpi_scale_100_v6.sql`) belum diterapkan ke Supabase bersama (cek 20 Okt 2026) | TC-D4-002-16 s.d. 19 di staging; mode fixture sudah memakai V6 untuk periode mulai 2026-11 | PO + Back End |
| O6 | Migrasi kunci Reference (`20261020120000_d4_kpi_reference_required.sql`, CHECK NOT VALID) belum diterapkan ke Supabase bersama. Form dan API sudah menolak Reference kosong | Bagian DB dari TC-D4-002-21 | PO + Back End |
| O7 | Migrasi Daily KPI (`20261108130000_d4_kpi_daily_entries.sql`) belum diterapkan; butuh O5 dan O8 lebih dulu ([runbook](MIGRATION-RUNBOOK-D4.md)) | TC-D4-008 di staging; mode fixture sudah bisa | PO + Back End |
| O8 | Migrasi Management read-only (`20261108120000_d4_management_read_only.sql`, DIR-* → MANAGEMENT) belum diterapkan | TC-D4-SEC-05, TC-D4-008-06 di staging | PO + Back End |
| ~~NET~~ | Selesai 30 Sep 2026: klien menangani network failure, timeout, dan integration failure (API-D4-001 §3) | TC-D4-UIQ-06, TC-D4-UIQ-07 siap diuji di staging | WebDev |

## 6. Requirement Traceability Matrix

### TC-D4-001 · FR-D4-001 Performance Evaluation (baru)

Kartu Planka: **[QA] Pengujian Phase 1** (item ditambahkan 30 Sep 2026)

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-001-01 | Membuat evaluation dengan Employee, Period, Evaluation date, Evaluator, hasil 1–5, catatan | Positif | Not Run | Staging |
| TC-D4-001-02 | Catatan evaluasi kosong ditolak | Negatif | Not Run | Staging |
| TC-D4-001-03 | Hasil evaluasi di luar 1–5 ditolak | Negatif | Not Run | Staging |
| TC-D4-001-04 | Evaluation periode lama tidak tertimpa saat periode baru dibuat | Positif | Not Run | Staging |
| TC-D4-001-05 | History per employee menampilkan semua periode | Positif | Not Run | Staging |
| TC-D4-001-06 | Role EMPLOYEE tidak bisa membuat evaluation (403) | Negatif | Not Run | Staging |

### TC-D4-002 · FR-D4-002 KPI Scorecard

Kartu Planka: **[QA] Pengujian Phase 1**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-002-01 | Test KPI mengikuti position employee | Positif | Not Run | Staging |
| TC-D4-002-02 | Test jumlah Core KPI mengikuti set KPI position (definisi D1 atau katalog D4) dengan total bobot 100 | Positif | Not Run | Staging |
| TC-D4-002-03 | Test bobot KPI sesuai baseline | Positif | Not Run | O2 (migrasi KPI V5.1 belum diterapkan) |
| TC-D4-002-04 | Test total bobot = 100% | Positif | Not Run | Staging |
| TC-D4-002-05 | Test total bobot selain 100% ditolak | Negatif | Not Run | Staging |
| TC-D4-002-06 | Test input Actual 1 sampai 5 untuk katalog V3.1/V5.1 (periode sampai 2026-10); angka Actual menjadi skor | Positif | Not Run | Staging |
| TC-D4-002-07 | Test Actual di bawah 1 ditolak (semua katalog) | Negatif | Not Run | Staging |
| TC-D4-002-08 | Test Actual di atas 5 ditolak untuk katalog V3.1/V5.1 | Negatif | Not Run | Staging |
| TC-D4-002-09 | Test skor terbobot = bobot × Actual (contoh: bobot 20% × Actual 90 = 18; bobot 35% × Actual 4 = 1.40) | Positif | Not Run | Staging |
| TC-D4-002-10 | Test total score = jumlah seluruh skor terbobot | Positif | Not Run | Staging |
| TC-D4-002-11 | Test target tampil 85 dan read-only (dari katalog, `readonly-target-1..5`); catatan realisasi ditulis dan tersimpan di Comment (`input-komentar-1..5`) | Positif | Not Run | Staging |
| TC-D4-002-12 | Test form hanya punya satu input nilai per Core KPI: Actual (`input-realisasi-1..5`, angka) adalah skor; tidak ada kolom Score terpisah (`input-skor-*` sudah dihapus, Q4 20 Okt 2026) dan tidak ada konversi lain dari realisasi ke skor | Negatif | Not Run | Staging |
| TC-D4-002-13 | Test KPI milik position lain tidak muncul | Negatif | Not Run | Staging |
| TC-D4-002-14 | Test history scorecard per periode | Positif | Not Run | Staging |
| TC-D4-002-15 | Test pencarian/filter bila sudah tersedia | Positif | Not Run | Staging |
| TC-D4-002-16 | Test input Actual 1 sampai 100 untuk katalog V6 (periode mulai 2026-11); kolom berlabel `Actual 1–100` | Positif | Not Run | O5 |
| TC-D4-002-17 | Test Actual di atas 100 atau bukan bilangan bulat ditolak untuk katalog V6 | Negatif | Not Run | O5 |
| TC-D4-002-18 | Test kategori dari total skor V6: di bawah 80 Under Performance, 80 sampai 85 Average Performance, di atas 85 High Performance (uji batas 79, 80, 85, 86) | Positif | Not Run | O5 |
| TC-D4-002-19 | Test scorecard V3.1/V5.1 (skala 1–5) tidak diberi kategori performa | Negatif | Not Run | Staging |
| TC-D4-002-20 | Test scorecard yang disimpan sebelum Q4 tetap tampil benar di detail dan profil Dashboard: Actual = skor tersimpan, total tidak berubah, teks realisasi lama tampil di Comment dengan awalan `Realisation:` (`kpi-realisation-1..5`) | Positif | Not Run | Staging |
| TC-D4-002-21 | Test Reference kosong ditolak: form (pesan inline), API (422 `Reference wajib diisi.` untuk kosong, spasi, `null`, atau tidak dikirim), dan DB (constraint `d4_kpi_assessments_evidence_reference_required`) | Negatif | Not Run | Form dan API: Staging. DB: O6 |
| TC-D4-002-22 | Test kolom Gap per Core KPI = Actual − 85 di form dan detail scorecard V6 (contoh Actual 90 → +5, 80 → −5) | Positif | Not Run | Staging: O5 |
| TC-D4-002-23 | Test KPI gap total = Total KPI − 85 di list Performance Review, detail (Ringkasan) dan profil People Dashboard | Positif | Not Run | Staging: O5 |
| TC-D4-002-24 | Test scorecard 1–5 (V3.1/V5.1) tidak dikonversi: gap tampil `n/a (skala 1–5)`, kolom Gap per baris tidak muncul | Negatif | Not Run | Staging |
| TC-D4-002-25 | Test Actual dengan nol di depan (BUG-FN-D4-001): ketik atau tempel `00085` → field menulis `85`, Weighted dan Gap dihitung dari 85; `00000` → `0` dan Save ditolak "Di luar rentang: isi 1 sampai 100."; `150` tetap tidak bisa diketik | Negatif | Not Run | Staging: O5 |
| TC-D4-002-26 | Test position yang dipetakan D1 (HR Manager, JP011) di periode 2026-11 ke atas memakai KPI `d1_kpi_definitions`: nama dan bobot sama dengan D1, helper Position KPI di Performance Review dan field Catalog di Daily KPI berbunyi `Definisi KPI D1 JP011 · skala 1–100` (EN `D1 KPI definition JP011 · scale 1–100`); periode 2026-10 tetap KPI V5.1 | Positif | Not Run | Migrasi 20261124130000 (izin PO) |
| TC-D4-002-27 | Test position yang belum dipetakan D1 (Accounting Associate 1 (Billing)) tetap memakai peran katalog D4 V6 dengan helper `Katalog D4 V6, posisi belum dipetakan D1 · skala 1–100` | Positif | Not Run | Migrasi 20261124130000 (izin PO) |
| TC-D4-002-28 | Test set KPI D1 dengan 3 KPI (IT, JP031): form dan Daily KPI menampilkan 3 baris, total dihitung dari 3 baris; API dan trigger menolak jumlah baris yang berbeda dari katalog (422) | Positif | Not Run | Migrasi 20261124130000 (izin PO) |
| TC-D4-002-29 | Test view `d4_kpi_scores_for_d1`: HR, Manager, dan Management membaca semua skor; Employee hanya skornya sendiri; `anon` ditolak; Daily KPI yang dikoreksi hanya muncul dengan skor terbaru; setiap baris punya `kpi_id` D1 | Positif | Not Run | Migrasi 20261124130000 (izin PO) |
| TC-D4-002-30 | Pada detail penilaian yang sudah tersimpan, pastikan HR hanya dapat merevisi periode bulan berjalan dan bulan sebelumnya. | Positif | Not Run | Staging |
| TC-D4-002-31 | Test revisi di periode tertutup (Okt 2026 pada 8 Des, pegawai sudah punya scorecard Okt) ditolak API dengan 422 "Periode ini sudah ditutup dan pegawai ini sudah difinalisasi. Revisi hanya bisa disimpan untuk bulan ini dan bulan lalu.", sebelum aturan revisi; detail scorecard periode itu tidak menampilkan Revisi dari Daily KPI. (Diubah 8 Des 2026: sebelumnya finalisasi pertama juga ditolak.) | Negatif | Not Run | |
| TC-D4-002-32 | Test Evaluation date tampil sebagai teks hari ini tanpa kotak input (`readonly-evaluation-date`, bukan input sejak 24 Nov 2026, tanpa kotak sejak 29 Nov 2026); request simpan dari form tidak memuat `evaluationDate`; API menyimpan hari penyimpanan (WIB) walau body mengirim tanggal lain | Negatif | Not Run | |
| TC-D4-002-33 | (Dihapus 8 Des 2026: fitur Buka Kembali Periode dihapus.) Test route `POST /api/d4/period-reopenings` dijawab 404 dan halaman Performance Review tidak menampilkan tombol Buka Kembali Periode | Negatif | Not Run | |
| TC-D4-002-34 | (Diganti 4 Des 2026: form Tambah Performance Review dihapus.) Test pegawai yang periodenya sudah difinalisasi tidak lagi menampilkan aksi Finalisasi di daftar; revisinya lewat Revisi dari Daily KPI di detail (TC-D4-008-34) | Positif | Not Run | |
| TC-D4-002-35 | Test ketik `-`, huruf, `e` atau `.` di Actual (`input-realisasi-*`): karakter ditolak saat diketik dan kolom hanya berisi angka | Negatif | Not Run | |
| TC-D4-002-36 | Test skor bulat tampil tanpa desimal: total 100 tampil "100 / 100" di form dan detail, Terbobot 1 tampil "1", total 86.25 tetap "86.25" | Positif | Not Run | Fixture / Staging |
| TC-D4-002-37 | Test detail scorecard (`/performance/scorecard/<id>`) dan evaluasi lama (`/performance/<id>`) menampilkan Version "First review" untuk penilaian pertama dan "Revision N" untuk revisi, serta Recorded dengan tanggal dan jam | Positif | Not Run | Fixture / Staging |
| TC-D4-002-38 | Test form terkunci setelah revisi (30 Nov 2026): untuk pegawai dan periode yang Performance Review-nya sudah pernah direvisi, buka Tambah Performance Review dari menu baris pegawai itu → pemberitahuan `revision-limit` tampil, `kpi-entry` berupa `fieldset` nonaktif sehingga Actual (`input-realisasi-*`), komentar (`input-komentar-*`), Notes (`input-catatan-evaluasi`), dan Reference (`input-evidence-reference`) tidak bisa diubah, tombol Simpan nonaktif, dan `checkbox-revision` tidak ada | Negatif | Not Run | Fixture / Staging |
| TC-D4-002-39 | Test revisi dari History naik ke atas daftar (30 Nov 2026): buka View History pegawai, tambah Performance Review dengan `checkbox-revision` dicentang lalu Simpan, klik Performance Review di breadcrumb (sejak 12 Des 2026 tidak ada tombol Kembali) → daftar Performance Review menampilkan pegawai itu di baris pertama dengan label Baru disimpan (`row-just-saved`) dan total barunya | Positif | Not Run | Fixture / Staging |
| TC-D4-002-40 | Test finalisasi pertama di periode tertutup: pada 8 Des 2026 HR memfinalisasi Oktober untuk pegawai yang punya Daily KPI Oktober dan belum punya scorecard Oktober; tersimpan 201 dengan Evaluation date hari ini, pop-up menampilkan catatan `finalize-period-final` bahwa hasil finalisasi ini tidak bisa direvisi lagi | Positif | Not Run | Di database setelah migrasi 20261208120000 (izin PO) |
| TC-D4-002-41 | Test periode sebelum September 2026 (2026-08) dan periode yang belum dimulai (bulan depan) tetap ditolak 422 untuk finalisasi pertama | Negatif | Not Run | |

### TC-D4-003 · FR-D4-003 Competency Gap

Kartu Planka: **[QA] Pengujian Phase 2**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-003-01 | Test capability dibandingkan dengan requirement position yang benar | Positif | Not Run | Staging |
| TC-D4-003-02 | Test status Terpenuhi | Positif | Not Run | Staging |
| TC-D4-003-03 | Test status Gap | Positif | Not Run | Staging |
| TC-D4-003-04 | Test status Data Belum Cukup | Positif | Not Run | Staging |
| TC-D4-003-05 | Test tidak adanya evidence tidak langsung menghasilkan Gap | Negatif | Not Run | Staging |
| TC-D4-003-06 | Test detail gap menampilkan employee | Positif | Not Run | Staging |
| TC-D4-003-07 | Test detail gap menampilkan position | Positif | Not Run | Staging |
| TC-D4-003-08 | Test requirement sumber tampil | Positif | Not Run | Staging |
| TC-D4-003-09 | Test capability/evidence yang digunakan tampil | Positif | Not Run | Staging |
| TC-D4-003-10 | Test pencarian/filter gap | Positif | Not Run | Staging |
| TC-D4-003-11 | Test perubahan position menggunakan requirement baru | Positif | Not Run | O1 (riwayat position per periode dari D3) |
| TC-D4-003-12 | Test history gap lama tetap tersedia | Positif | Not Run | Staging |

### TC-D4-004 · FR-D4-004 Development Requirement

Kartu Planka: **[QA] Pengujian Phase 2**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-004-01 | Test membuat development requirement | Positif | Not Run | Staging |
| TC-D4-004-02 | Test requirement terhubung ke employee | Positif | Not Run | Staging |
| TC-D4-004-03 | Test source/alasan tersimpan | Positif | Not Run | Staging |
| TC-D4-004-04 | Test competency gap dapat dipilih sebagai source | Positif | Not Run | Staging |
| TC-D4-004-05 | Test perubahan position dapat digunakan sebagai source | Positif | Not Run | Staging |
| TC-D4-004-06 | Test hasil evaluation dapat digunakan sebagai context/source bila tersedia | Positif | Not Run | Staging |
| TC-D4-004-07 | Test source type tersimpan | Positif | Not Run | Staging |
| TC-D4-004-08 | Test source reference tersimpan | Positif | Not Run | Staging |
| TC-D4-004-09 | Test history development requirement | Positif | Not Run | Staging |
| TC-D4-004-10 | Test filter berdasarkan employee | Positif | Not Run | Staging |
| TC-D4-004-11 | Test filter berdasarkan source | Positif | Not Run | Staging |
| TC-D4-004-12 | Test requirement tidak terbentuk otomatis hanya karena periode waktu | Negatif | Not Run | Staging |
| TC-D4-004-13 | Test PIC wajib (B13): simpan tanpa PIC ditolak di form dan API (422 `PIC wajib diisi.`); Edit Requirement tidak bisa mengosongkan PIC | Negatif | Not Run | Staging |
| TC-D4-004-14 | Test objective dari gap ikut menyebut cara menutup gap (B14): pilih Method, objective menjadi "Naikkan X dari level a ke b melalui <Method>"; teks yang sudah diubah user tidak ditimpa | Positif | Not Run | Staging |
| TC-D4-004-15 | Test saran Method sesuai klien (B12): Internal training, External training, Certification, Coaching; teks lain tetap boleh | Positif | Not Run | Staging |
| TC-D4-004-16 | Test istilah Development Requirement dalam mode ID (30 Nov 2026): requirement yang training-nya Tidak Lulus menampilkan tombol "Training ulang / Tindak Lanjut" (`btn-record-follow-up` di detail, `btn-row-record-follow-up` di daftar); requirement dengan training Lulus yang menunggu penilaian ulang menampilkan "Catat Penilaian Ulang" (`btn-record-reassessment`) di detail dan "Memenuhi / Training ulang" (`btn-row-record-reassessment`) di daftar; requirement yang sudah memilih Training ulang tetapi belum punya training baru menampilkan "Tambah Training Ulang" (`btn-row-next-create-training` di daftar, `btn-next-create-training` di detail); detail requirement menampilkan field "Penilaian ulang" (`info-reassessment`) dan tombol "Tutup sebagai Terpenuhi" (`btn-close-as-met`); catatan status menyebut Direncanakan, Berjalan, Selesai, Lulus, dan Memenuhi requirement. Testid sama dengan mode EN, dan mode EN tetap menampilkan label Inggris | Positif | Not Run | Fixture / Staging |
| TC-D4-004-17 | Test PIC bukan pegawai pemilik requirement (30 Nov 2026): di Tambah Development Requirement, setelah pegawai dipilih, daftar `options-pic` tidak memuat nama pegawai itu; bila PIC sudah dipilih lalu pegawai diganti menjadi orang yang sama, PIC dikosongkan; `POST /api/d4/development-needs` atau `POST /api/d4/development-needs/:id/versions` dengan PIC sama dengan nama pegawai pemilik requirement → 422 "PIC tidak boleh pegawai pemilik requirement ini; pilih orang lain yang menindaklanjutinya." dan tidak ada baris tersimpan; requirement lama yang PIC-nya sudah pegawai itu sendiri tetap bisa diedit tanpa mengganti PIC | Negatif | Not Run | Fixture / Staging |
| TC-D4-004-18 | Test sumber dan tujuan yang sama tidak membuat requirement kembar (8 Des 2026): untuk pegawai yang sudah punya requirement belum Completed dengan sumber Performance Review atau Perubahan Posisi, pilih sumber yang sama dan ketik tujuan yang sama (boleh beda spasi atau huruf besar), muncul peringatan `development-duplicate` dengan tombol kecil Lihat Detail (`link-development-duplicate`); Simpan Requirement menampilkan `toast-success` "Requirement dengan sumber dan tujuan yang sama masih terbuka, jadi tidak dibuat ulang." dan jumlah baris tidak bertambah. Sumber lain dengan tujuan yang sama tetap tersimpan sebagai requirement baru. Setelah requirement itu Completed, tujuan yang sama dapat dibuat lagi. TC-D4-004-01 dapat dijalankan berulang tanpa menambah baris | Negatif | Not Run | Fixture / Staging |

### TC-D4-005 · FR-D4-005 Training Tracking

Kartu Planka: **[QA] Pengujian Phase 3**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-005-01 | Test membuat training/development record | Positif | Not Run | Staging |
| TC-D4-005-02 | Test employee wajib valid | Positif | Not Run | Staging |
| TC-D4-005-03 | Test development requirement sumber | Positif | Not Run | Staging |
| TC-D4-005-04 | Test nama aktivitas training | Positif | Not Run | Staging |
| TC-D4-005-05 | Test tanggal/periode | Positif | Not Run | Staging |
| TC-D4-005-06 | Test status | Positif | Not Run | Staging |
| TC-D4-005-07 | Test hasil/catatan | Positif | Not Run | Staging |
| TC-D4-005-08 | Test mandatory source reference | Positif | Not Run | Staging |
| TC-D4-005-09 | Test history training | Positif | Not Run | Staging |
| TC-D4-005-10 | Test perubahan status tidak menghapus history | Negatif | Not Run | Staging |
| TC-D4-005-11 | Test filter employee | Positif | Not Run | Staging |
| TC-D4-005-12 | Test filter periode | Positif | Not Run | Staging |
| TC-D4-005-13 | Test filter status | Positif | Not Run | Staging |
| TC-D4-005-14 | Test filter requirement sumber | Positif | Not Run | Staging |
| TC-D4-005-15 | Test training selesai tidak otomatis menutup competency gap | Negatif | Not Run | Staging |
| TC-D4-005-16 | Test Retraining sesudah Passed (23 Nov 2026): saat Completed + Passed dicatat, pilihannya hanya Gap closed: Meets requirement dan Decide later; di Next step, Gap still open: Retraining nonaktif dengan alasannya sampai penilaian Competency Gap disimpan sesudah hasil Passed dan levelnya masih di bawah requirement; setelah itu Retraining membuat training ulang Planned | Negatif | Not Run | Staging |
| TC-D4-005-17 | Test cek sebelum simpan di Update Progress massal (transkrip 24 Nov 2026): di `/training` pilih beberapa training, termasuk satu yang levelnya belum memenuhi requirement; pilih Completed, Passed, dan Gap closed: Meets requirement → sebelum Save muncul `bulk-issues` ("N training tidak memenuhi syarat … tidak ikut disimpan"), baris yang ditolak menampilkan `bulk-issue-<id>` dengan alasannya, dan tombol Save menghitung hanya yang lolos (mis. "Save 2 Trainings" dari 4); setelah Save hanya training yang lolos berubah; jika tidak ada satu pun yang lolos, Save menampilkan pesan dan tidak menyimpan | Negatif | Not Run | Fixture / Staging |
| TC-D4-005-18 | Test tanggal training Planned sebelum hari ini: kalender menonaktifkan hari lampau saat status Planned (Tambah Training, Retraining); API menolak dengan "Tanggal training Planned tidak boleh sebelum hari ini."; In Progress boleh tanggal lampau | Negatif | Not Run | Fixture / Staging |
| TC-D4-005-19 | Test training ganda: simpan training "X" tanggal D untuk satu requirement, lalu simpan "x" tanggal D lagi untuk requirement yang sama → ditolak "Requirement ini sudah punya training dengan nama dan tanggal yang sama."; tanggal lain atau requirement lain tetap tersimpan; setelah yang pertama Cancelled, yang kedua boleh | Negatif | Not Run | Fixture / Staging |
| TC-D4-005-20 | Test istilah Training dalam mode ID (30 Nov 2026): Update Progress dengan hasil Lulus menampilkan pilihan Kompetensi setelah training "Gap tertutup: Memenuhi requirement" dan "Putuskan nanti", dan setelah hasil Lulus tersimpan, pencatatan dari Langkah berikutnya menampilkan "Gap tertutup: Memenuhi requirement" dan "Gap masih terbuka: Training ulang"; dengan hasil Tidak Lulus, pilihan Tindak lanjut menampilkan "Training ulang" dan "Tindak lanjut lain", dan catatan Langkah berikutnya berbunyi "Hasil Tidak Lulus wajib ditindaklanjuti HR: Training ulang, atau Tindak lanjut lain (coaching, rotasi, eskalasi ke atasan) dengan catatan."; field Keputusan (`decision`), nilai tindak lanjut di detail (`follow-up-value`), riwayat training, dan Update Progress massal memakai kata yang sama. Testid sama dengan mode EN (`input-reassessment-meets-requirement`, `input-reassessment-decide-later`, `input-reassessment-retraining`, `input-follow-up-retraining`, `input-follow-up-other-follow-up`, serta `input-bulk-reassessment-…` dan `input-bulk-follow-up-…`), nilai yang tersimpan tetap Meets requirement, Retraining, atau Other follow-up, dan mode EN tetap menampilkan label Inggris. TC lain yang menyebut label Inggris, misalnya TC-D4-005-16 dan TC-D4-005-17, memakai padanan ini bila dijalankan di mode ID | Positif | Not Run | Fixture / Staging |
| TC-D4-005-21 | Test hasil training dicatat mulai tanggal training (30 Nov 2026): untuk training Planned atau In Progress yang tanggalnya setelah hari ini, Update Progress dengan Status Completed → field Result tidak tampil, pesan "Training ini belum berlangsung. Status Selesai dan hasilnya baru bisa dicatat mulai tanggal training." tampil di bawah Status, dan Simpan nonaktif; Update Progress massal menaruh training itu di daftar gagal dengan alasan yang sama; `POST /api/d4/training-records/:id/versions` dan `…/complete` dengan Completed → 422; training yang tanggalnya hari ini atau lampau tetap bisa diselesaikan | Negatif | Not Run | Fixture / Staging |
| TC-D4-005-22 | Test tanggal Training ulang pada tindak lanjut (30 Nov 2026): `POST /api/d4/training-records/:id/follow-up` dengan tindak lanjut Retraining bertanggal sebelum hari ini → 422 "Tanggal training Planned tidak boleh sebelum hari ini."; tanggal hari ini atau setelahnya → 201 | Negatif | Not Run | Staging (Postman) |
| TC-D4-005-23 | Test tombol Update Progress massal (30 Nov 2026): centang dua training di Training Tracking → `btn-bulk-update-progress` berbunyi "Perbarui Progres (2 dipilih)" (EN "Update Progress (2 selected)") dan menu ⋮ setiap baris tidak berisi Update Progress (`menu-update-progress`); tekan Hapus pilihan (`btn-clear-selection`) → Update Progress kembali di menu ⋮ dan membuka form untuk satu training | Positif | Not Run | Fixture / Staging |
| TC-D4-005-24 | Test requirement tanpa training di Training Tracking (5 Des 2026): sebagai HR, buat development requirement baru → baris `row-need-<needId>` tampil di `/training` setelah seluruh training dengan Training "—", Tanggal training "—", dan status "Belum ada training", tanpa checkbox; menu ⋮ berisi Tambah Training (`menu-create-training`, sama dengan menu di Development Requirement) dan Buka Requirement Sumber; Tambah Training membuka form dengan pegawai dan requirement terkunci, dan setelah disimpan baris itu berganti menjadi training Direncanakan; filter Status "Belum ada training" hanya menampilkan baris seperti ini, satu baris per requirement, sehingga jumlahnya sama dengan tile Need training hanya bila setiap pegawai punya satu requirement (tile menghitung pegawai); sebagai Management baris tampil tanpa Tambah Training; sebagai Employee baris dan pilihan filter itu tidak ada | Positif | Not Run | Fixture / Staging |
| TC-D4-005-25 | Test filter Departments dan Positions (5 Des 2026): di Training Tracking dan Development Requirement, panel Filter berisi Positions tepat setelah Departments; pilih posisi lalu pilih departemen yang tidak memuat posisi itu → Positions kembali ke "Semua"; di Development Requirement sebagai Employee tidak ada filter Departments, Positions, maupun Competencies | Positif | Not Run | Fixture / Staging |
| TC-D4-005-26 | Test baris sesi (6 Des 2026): sebagai HR, Add Training untuk dua requirement dengan nama "Excel Lanjutan" dan tanggal yang sama → Training Tracking menampilkan satu baris dengan `session-people` "2 peserta" dan kedua nama, Source requirement "2 requirement, satu per peserta", dan `session-status` "Direncanakan 2", tanpa checkbox; training satu orang tetap baris biasa; nama "excel  lanjutan" (huruf kecil, spasi ganda) pada tanggal yang sama ikut tergabung; tanggal lain menjadi baris terpisah; 40 peserta tetap satu baris dengan tiga nama dan "+37 lainnya" tanpa geser ke samping pada 1440 dan 375 px; hitungan di bawah daftar memakai kata "baris"; satu pegawai dengan dua requirement pada nama dan tanggal yang sama tetap dua baris biasa | Positif | Not Run | Fixture / Staging |
| TC-D4-005-27 | Test menu ⋮ sesi (6 Des 2026): sebagai HR atau Manager, menu berisi Lihat Peserta, Perbarui Progres, dan Tambah Peserta; Lihat Peserta membuka daftar peserta dengan tautan Lihat Detail; Perbarui Progres membuka form massal berisi peserta Planned atau In Progress yang tampil di baris itu (mengikuti filter) kecuali diri sendiri, dan setelah disimpan baris menunjukkan status barunya; Tambah Peserta membuka form dengan nama dan tanggal sesi terisi dan tanpa requirement yang sudah menjadi peserta; sebagai Management menu hanya berisi Lihat Peserta | Positif | Not Run | Fixture / Staging |
| TC-D4-005-28 | Test kartu peserta di detail (6 Des 2026): buka detail training anggota sesi → kartu `card-session-participants` "Peserta di sesi ini" memuat semua peserta urut abjad, baris training yang dibuka bertanda "Training ini", baris lain punya `link-session-member`; detail training tanpa sesi tidak punya kartu ini; sebagai Employee kartu tidak tampil | Positif | Not Run | Fixture / Staging |
| TC-D4-005-29 | Test pemberitahuan sesi di form (6 Des 2026): di Add Training ketik nama sesi yang masih terbuka dengan tanggal yang sama → `session-join-hint` "Masuk ke sesi yang sudah ada: …, N peserta."; dengan tanggal lain → `session-date-hint` dan tombol `btn-session-date` yang mengganti tanggal; centang requirement yang sudah menjadi peserta sesi itu → `bulk-issue-<needId>` "Tidak ikut disimpan: Requirement ini sudah punya training dengan nama dan tanggal yang sama." dan tombol Simpan tidak menghitungnya; `POST /api/d4/training-records` untuk requirement itu dengan nama berbeda huruf atau spasi → 422 dengan pesan yang sama; di form Add Training satu requirement yang sudah menjadi peserta, pesan yang sama tampil di bawah kolom nama dan Simpan tidak mengirim | Negatif | Not Run | Fixture / Staging |

### TC-D4-006 · FR-D4-006 Dashboard KPI Orang

Kartu Planka: **[QA] Pengujian Phase 3**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-006-01 | Test employee tampil dengan benar | Positif | Not Run | Staging |
| TC-D4-006-02 | Test position tampil sesuai employee | Positif | Not Run | Staging |
| TC-D4-006-03 | Test periode yang dipilih | Positif | Not Run | Staging |
| TC-D4-006-04 | Test total score sama dengan KPI Scorecard | Positif | Not Run | Staging |
| TC-D4-006-05 | Test detail 5 Core KPI | Positif | Not Run | Staging |
| TC-D4-006-06 | Test bobot KPI | Positif | Not Run | O2 |
| TC-D4-006-07 | Test target, Actual (skor), dan Comment per Core KPI; scorecard lama menampilkan teks realisasi lama di Comment | Positif | Not Run | Staging |
| TC-D4-006-08 | Test Actual per KPI sesuai skala katalognya (1–5 untuk V3.1/V5.1, 1–100 untuk V6) | Positif | Not Run | Staging |
| TC-D4-006-09 | Test skor terbobot | Positif | Not Run | Staging |
| TC-D4-006-10 | Test ringkasan performance evaluation | Positif | Not Run | Staging |
| TC-D4-006-11 | Test competency gap | Positif | Not Run | Staging |
| TC-D4-006-12 | Test development requirement | Positif | Not Run | Staging |
| TC-D4-006-13 | Test progress training | Positif | Not Run | Staging |
| TC-D4-006-14 | Test pencarian employee | Positif | Not Run | Staging |
| TC-D4-006-15 | Test filter position | Positif | Not Run | Staging |
| TC-D4-006-16 | Test filter periode: tombol Period ada di samping search (bukan di panel Filter), default periode terbaru yang sudah berjalan, tanpa pilihan "All" agar ringkasan dan grafik tidak mencampur periode | Positif | Not Run | Staging |
| TC-D4-006-17 | Test drill-down ke detail sumber | Positif | Not Run | Staging |
| TC-D4-006-18 | Test dashboard tidak membentuk data bisnis terpisah | Negatif | Not Run | Staging |
| TC-D4-006-19 | Test dashboard tidak membuat status achieved/not achieved tanpa threshold resmi | Negatif | Not Run | Staging |
| TC-D4-006-20 | Test loading state | Positif | Not Run | Staging |
| TC-D4-006-21 | Test empty state | Positif | Not Run | Staging |
| TC-D4-006-22 | Test validation state | Positif | Not Run | Staging |
| TC-D4-006-23 | Test error state | Positif | Not Run | Staging |
| TC-D4-006-24 | Test kolom Total KPI di tabel People Dashboard: judul **Total KPI (/100)**, baris skala 1–100 hanya menulis angka (misalnya `82.00`) tanpa "/ 100"; baris scorecard 1–5 tetap menulis "/ 5" | Positif | Not Run | Staging: O5 |
| TC-D4-006-25 | Test kartu ringkasan bisa dibuka: **Employees** membuka pop-up `summary-dialog-total` berisi pegawai sesuai filter (sejak 29 Nov 2026, sebelumnya melompat ke tabel); **Need training**, **Training in progress**, dan **Performance Review complete** membuka daftar pegawai yang jumlahnya sama dengan angka kartu (Performance Review: angka kartu = bagian Sudah direview); Employees, Need training, dan Training in progress bernilai 0 tidak bisa diklik, sedangkan Performance Review complete tetap bisa dibuka selama ada pegawai yang bisa direview | Positif | Not Run | Staging |
| TC-D4-006-26 | Test aksi dari daftar kartu: Add Training, Update Progress, dan Finalize membuka form menggantikan daftar, lalu kembali ke daftar setelah Save atau Cancel; tombol aksi tidak muncul di baris diri sendiri dan untuk Director | Positif | Not Run | Staging |
| TC-D4-006-27 | Test buat training untuk semua dari kartu **Need training** (transkrip 24 Nov 2026): sebagai HR, dengan dua atau lebih requirement terbuka yang belum punya training, dialog kartu menampilkan baris `summary-bulk-training` ("N requirement belum punya training.") dan tombol `btn-summary-create-training-all` "Add Training for all (N)" / "Tambah Training untuk semua (N)"; tombol membuka form Add Training berisi N requirement tercentang; setelah Save dialog kartu kembali dengan "N training tersimpan." dan baris itu hilang; requirement yang sudah punya training, requirement diri sendiri, dan akun Director tidak ikut; dengan hanya satu requirement tanpa training baris itu tidak muncul (tombol per baris cukup) | Positif | Not Run | Fixture / Staging |
| TC-D4-006-28 | Test dialog kartu **Need training** hanya untuk membuat training (permintaan 29 Nov 2026): sebagai HR, requirement tanpa training menampilkan tombol `btn-summary-create-training-<needId>`; requirement yang trainingnya Planned atau In Progress tidak tampil di dialog ini (sejak 29 Nov 2026 dialog hanya berisi requirement tanpa training, aturan yang sama dengan lonceng), dan `btn-summary-update-progress-*` tidak ada di dialog ini; tombol Update Progress tetap ada di dialog kartu **Training in progress** | Positif | Not Run | Fixture / Staging |
| TC-D4-006-29 | Test jalan kembali ke halaman asal (30 Nov 2026, diubah 12 Des 2026 karena tombol Kembali di header detail dihapus): buka kartu Pegawai (`?tile=total`) → Lihat Detail pegawai → View source → tombol back browser membuka profil pegawai, back lagi membuka `/dashboard?tile=total` dengan pop-up Pegawai terbuka; dari profil pegawai yang dibuka lewat pop-up, breadcrumb People Dashboard juga kembali ke `/dashboard?tile=total` dengan pop-up Pegawai terbuka; profil yang dibuka langsung dari alamatnya lalu breadcrumb People Dashboard membuka `/dashboard` tanpa pop-up | Positif | Not Run | Fixture / Staging |
| TC-D4-006-30 | Test judul kolom pop-up Pegawai (30 Nov 2026): `summary-person-header` tampil satu kali di atas daftar pada semua lebar layar dan angka KPI di setiap baris tidak diawali tulisan "KPI" yang terlihat (label "KPI" per baris hanya untuk pembaca layar); di bawah 768 px judul kolom turun menjadi dua baris, "Employee" lalu "KPI" dan "Competency" di atas angka dan badge (1 Des 2026); tidak ada geser horizontal di 375 px; judul kolom KPI dan angkanya rata kiri, sama seperti judul Employee (permintaan 30 Nov 2026) | Positif | Not Run | Fixture / Staging |
| TC-D4-006-31 | Test Training status "Belum ada training" di People Dashboard (5 Des 2026): pilihan terakhir filter Training status (`filter-all-training-status`) menyaring pegawai yang dihitung tile Need training; pegawai tanpa training menampilkan badge Belum ada training di kolom Training, sedangkan pegawai yang sudah punya training menampilkan statusnya dengan keterangan `training-need-count` "N requirement belum punya training." | Positif | Not Run | Fixture / Staging |

### TC-D4-007 · FR-D4-007 / TR-D4-001 Keterhubungan data

Kartu Planka: **[QA] Pengujian Integration, Security, Validation & UI Quality**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-007-01 | Test setiap performance record memiliki employee valid | Positif | Not Run | Staging |
| TC-D4-007-02 | Test KPI dapat ditelusuri ke employee, position, dan periode | Positif | Not Run | Staging |
| TC-D4-007-03 | Test gap dapat ditelusuri ke requirement | Positif | Not Run | Staging |
| TC-D4-007-04 | Test development requirement dapat ditelusuri ke source reference | Positif | Not Run | Staging |
| TC-D4-007-05 | Test training dapat ditelusuri ke development requirement | Positif | Not Run | Staging |
| TC-D4-007-06 | Test mandatory reference invalid ditolak | Negatif | Not Run | Staging |
| TC-D4-007-07 | Test perubahan position tidak menghapus history | Negatif | Not Run | O1 |
| TC-D4-007-08 | Test perubahan KPI tidak merusak scorecard historis | Negatif | Not Run | O2 |
| TC-D4-007-09 | Test dashboard menggunakan data sumber yang sama | Positif | Not Run | Staging |

### TC-D4-008 · Daily KPI (baru, 8 Nov 2026)

Keputusan 8 Nov 2026: pegawai mengisi skornya sendiri per hari; skor periode dikompilasi otomatis (status Compiled) dan HR memfinalisasinya dengan Notes dan Reference (B6).

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-008-01 | Test Employee menyimpan skor semua Core KPI posisinya hari ini di `/daily-kpi`; total dan gap terhitung, entri muncul di "This period" | Positif | Not Run | Staging: O7 |
| TC-D4-008-02 | Test tanpa koreksi (29 Nov 2026): menyimpan lagi tanggal yang sudah terisi lewat API (`POST /api/d4/kpi-daily`) menjawab 409 dan tidak menambah baris; setelah migrasi `20261129120000` diterapkan, insert langsung lewat Supabase REST dengan token pegawai untuk tanggal yang sama juga ditolak | Negatif | Not Run | Staging: O7 |
| TC-D4-008-03 | Test tanggal besok dan tanggal periode sebelumnya ditolak (form, API 422, RLS) | Negatif | Not Run | Staging: O7 |
| TC-D4-008-04 | Test skor kosong, 0, 101 atau desimal ditolak (form, API 422, trigger) | Negatif | Not Run | Staging: O7 |
| TC-D4-008-05 | Test POST `/api/d4/kpi-daily` dengan `employeeId`/`roleOrder` orang lain tetap tersimpan atas nama dan KPI akun yang login | Negatif | Not Run | Staging: O7 |
| TC-D4-008-06 | Test akun tanpa data pegawai ditolak 403; posisi tanpa KPI melihat pesan "hubungi HR"; akun Management (Director) dengan KPI bisa menyimpan Daily KPI miliknya sendiri, tetapi tidak untuk pegawai lain | Negatif | Not Run | Staging: O7, O8 |
| TC-D4-008-07 | (Diganti 4 Des 2026: form isi manual dihapus.) Test tidak ada tombol Tambah Performance Review di daftar, riwayat, detail, dan tile dashboard; Performance Review hanya bisa dibuat lewat Finalisasi dari Daily KPI | Positif | Not Run | Staging: O5, O7 |
| TC-D4-008-08 | Test alert People Dashboard "Daily KPI Kinerja Rendah 3 hari" (EN "Daily KPI Under Performance 3 days") setelah tiga entri terakhir berturut-turut dengan total di bawah 80; tautan "Buka" (EN "Open") di kanan atas alert, dengan nama aksesibel "Buka Daily KPI" (EN "Open Daily KPI"; `link-alert-daily-under-<employeeId>` untuk satu pegawai, `link-alert-daily-under` untuk beberapa pegawai), membuka `/daily-kpi?alert=daily-under&ids=<employeeId,...>`, dan halaman langsung bergulir ke daftar tim "Tim · <bulan>" yang hanya berisi pegawai itu dengan banner `alert-focus`, bukan ke kartu KPI Saya hari ini; alert hilang setelah entri berikutnya bernilai 80 atau lebih. Sejak 29 Nov 2026 "Belum mengisi Daily KPI" bukan alert lagi: pegawai tanpa entri tampil "Belum ada entri" di daftar tim Daily KPI (TC-D4-008-16) | Positif | Not Run | Staging: O7 |
| TC-D4-008-09 | Test pegawai dengan Daily KPI tanpa scorecard periode itu tampil Compiled (total, jumlah entri, gap) di Performance Review dan People Dashboard, tanpa input manual | Positif | Not Run | Staging: O7 |
| TC-D4-008-10 | Test Finalize from Daily KPI: skor read-only, Notes dan Reference wajib, simpan membuat scorecard periode dengan total = skor kompilasi, lalu status menjadi Completed | Positif | Not Run | Staging: O5, O7 |
| TC-D4-008-11 | Test Finalize tidak tersedia untuk diri sendiri, Employee, dan Management; grafik dan ringkasan dashboard tidak menghitung skor Compiled | Negatif | Not Run | Staging: O7, O8 |
| TC-D4-008-12 | Test pengingat B5: pegawai yang belum mengisi hari ini melihat "Daily KPI hari ini belum diisi. Isi sebelum pulang." (atau "Daily KPI hari ini dan N hari kerja lain bulan ini belum diisi." bila ada hari kerja lain yang terlewat); setelah menyimpan, pengingat hari ini hilang | Positif | Not Run | Staging: O7 |
| TC-D4-008-13 | Test lonceng notifikasi: badge menghitung pengingat (Employee: "1") dan panel terbuka sendiri sekali untuk setiap kumpulan pengingat yang baru, selama Daily KPI hari ini belum diisi; "Isi sekarang" membuka `/daily-kpi`; setelah diisi, badge hilang; Simulasi Employee langsung membuka `/daily-kpi` | Positif | Not Run | Staging: O7 |
| TC-D4-008-14 | Test kolom Category di tabel entri harian: Under/Average/High Performance per hari untuk skala 1–100, "—" untuk 1–5 | Positif | Not Run | Staging: O5, O7 |
| TC-D4-008-15 | Test mengisi hari sebelumnya di periode berjalan (bukan tanggal 1): entri kemarin tersimpan, Days filled bertambah, skor kompilasi memakai rata-rata semua hari | Positif | Not Run | Staging: O7 |
| TC-D4-008-16 | Test pemantauan tim oleh HR dan Management: pegawai tanpa entri di baris teratas ("No entries"), View entries membuka Daily entries, Management tanpa aksi simpan untuk pegawai lain | Positif | Not Run | Staging: O7, O8 |
| TC-D4-008-17 | Test gagal simpan saat offline: toast "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi." dan entri tidak tersimpan | Negatif | Not Run | Staging: O7 |
| TC-D4-008-18 | Test sebelum migrasi Daily KPI: pesan "Daily KPI belum tersedia karena database belum diperbarui (migrasi 20261108130000). Menu lain tetap bisa dipakai." dan menu lain tetap berjalan | Negatif | Pass (10 Nov 2026, produksi, Simulasi Employee) | Hanya sebelum migrasi langkah 6 |
| TC-D4-008-19 | Test lonceng "Belum punya training" (PST 2): sebagai HR, buat satu requirement terbuka tanpa training atau batalkan training satu-satunya; lonceng menampilkan "1 pegawai belum punya training", panel terbuka sendiri, dan "Buka Development Requirement" membuka Development Requirement yang hanya berisi requirement itu (`?alert=requirement-no-training&ids=...`). Tile **Need training** di People Dashboard menghitung requirement yang sama; sejak 29 Nov 2026 kartu Alerts tidak lagi memuat alert **Belum punya training**. Sebagai Employee dan Management, pengingat ini tidak muncul | Positif | Not Run | – |
| TC-D4-008-20 | Test Score dengan nol di depan (BUG-FN-D4-001): ketik `0`, `0`, `8`, `5` → field menulis `85`; tempel `0085` → `85`; `0` atau `00000` → kolom tetap kosong dan "Di luar rentang: isi 1 sampai 100." langsung tampil di bawah baris itu, tanpa menekan Save (7 Des 2026) | Negatif | Not Run | Staging: O7 |
| TC-D4-008-21 | Test Save dan kunci (29 Nov 2026): menekan **Simpan** membuka dialog `daily-save-confirm` berisi skor per KPI dan total; **Periksa lagi** menutup dialog tanpa menyimpan; **Simpan** di dialog menyimpan, lalu tanggal itu tampil terkunci: pemberitahuan `daily-locked`, skor dan komentar berupa teks (`daily-saved-score-N`), tanpa kolom input dan tanpa tombol Simpan; tabel This period tidak punya tombol Koreksi; di kalender field Tanggal, tanggal yang sudah terisi ditandai centang, tidak bisa diklik, dan aria-label-nya berakhiran "Sudah diisi" | Positif | Not Run | Fixture / Staging: O7 |
| TC-D4-008-22 | Test kalender hari terlewat: dengan beberapa hari kerja bulan ini belum diisi, kotak kuning hanya berisi kalimat pengingat, dan di bawahnya ada panel kalender putih bergaris tipis berjudul bulan (mis. "Nov 2026") dengan kolom Sen–Min (singkatan sama dengan kalender DateField), satu baris per minggu, berisi seluruh tanggal bulan itu; akhir pekan berwarna merah dan tidak dapat dipilih, tanggal yang belum tiba polos; hari yang belum diisi berupa tombol bertitik kuning (`missed-YYYY-MM-DD`; hari ini `daily-today` dengan cincin biru), hari yang sudah diisi redup dengan centang; keterangan di bawah kalender (`daily-calendar-legend`) menjelaskan Belum diisi, Sudah diisi, Hari ini, dan Dibuka di form; menekan tanggal membuka tanggal itu di form dan menandainya terpilih (kotak biru penuh, teks putih), berbeda dari hover yang berlatar biru muda; mulai 768 px field Tanggal, KPI posisi, dan Katalog berada di kanan kalender, di bawahnya berurutan ke bawah; setelah Save tanggal itu berubah jadi centang dan jumlah di kalimat berkurang satu; di 375 px tidak ada scroll ke samping dan tinggi sel 40 px | Positif | Not Run | Staging: O7 |
| TC-D4-008-23 | Test semua nama di balik alert (Pak Emanuel, 17 Nov; diperbarui 30 Nov 2026): sebagai HR di `/dashboard`, nama pegawai tampil tepat di bawah kalimat jumlah; alert dengan empat pegawai atau lebih menampilkan tiga nama dan "dan N lainnya"; alert Kinerja Rendah dan Daily KPI belum difinalisasi dengan dua pegawai atau lebih punya tautan teks `btn-alert-people-<key>` bertuliskan tindakannya ("Tugaskan training" atau "Finalisasi") yang membuka pop-up `alert-people` berisi N baris, masing-masing dengan tindakan dan tautan "Buka" untuk pegawai itu; Close (`btn-close-alert-people`) menutupnya; setiap alert dengan beberapa pegawai punya tautan `link-alert-<key>` "Buka" di kanan atas ke daftar yang hanya berisi pegawai itu dengan banner `alert-focus`; alert dengan satu pegawai langsung menampilkan tindakannya (bila ada) di kanan baris nama dan tautan "Buka" di kanan atas tanpa pop-up; nama aksesibel setiap tautan "Buka" menyebut halaman tujuannya, misalnya "Buka Performance Review" (EN "Open Performance Review") | Positif | Not Run | Fixture / Staging |
| TC-D4-008-24 | Test tujuan tautan per pegawai (29 Nov; diperbarui 30 Nov 2026): sebagai HR di `/dashboard`, tautan "Buka" yang di sini disebut dengan nama aksesibelnya: "Buka Training Tracking" pada Training Tidak Lulus membuka `/training/<trainingId>`; "Buka Competency Gap" pada "Selesai, gap masih terbuka" dan Gap tanpa development requirement membuka `/competency/<employeeId>` dengan pemberitahuan `alert-focus` yang menjelaskan langkahnya dan baris kompetensi yang dimaksud bertanda `alert-row-label`; "Buka Daily KPI" pada dua alert Daily KPI membuka daftar tim Daily KPI yang hanya berisi pegawai itu (TC-D4-008-08); "Buka Daily KPI" pada Daily KPI belum difinalisasi membuka `/daily-kpi/<employeeId>?period=<bulan>` di bulan itu; "Buka Performance Review" pada Kinerja Rendah membuka scorecard pegawai itu, atau untuk beberapa pegawai membuka `/performance?alert=under-performance&ids=<employeeId,...>&period=<bulan>`; notifikasi lonceng "belum punya training" membuka Development Requirement dengan banner `alert-focus` dan requirement yang sama | Positif | Not Run | Fixture / Staging |
| TC-D4-008-25 | Test susunan kartu Alerts (29 Nov; diperbarui 30 Nov 2026): kartu hanya memuat tujuh alert (Kinerja Rendah, Daily KPI belum difinalisasi, Training Tidak Lulus, "Selesai, gap masih terbuka", Gap tanpa development requirement, Daily KPI Kinerja Rendah 3 hari, Daily KPI terisi 100 semua) dalam satu daftar dengan garis pemisah di antara setiap dua alert dan ikon peringatan di depan setiap alert, dengan alert Daily KPI di akhir daftar (sejak 30 Nov 2026 tidak ada lagi kelompok `alert-group-*`); tiap alert berisi judul, satu kalimat jumlah, paling banyak tiga nama tepat di bawah kalimat itu, tautan "Buka" (EN "Open") dengan ikon panah di kanan atas yang sejajar dengan judul, dan bagi HR atau manager pada Kinerja Rendah dan Daily KPI belum difinalisasi juga tindakan berupa tautan teks biru di kanan baris nama (sejak 30 Nov 2026 menggantikan tombol berbingkai); kalimat instruksi hanya tampil di pop-up `alert-people`; alert Belum punya training, Belum mengisi Daily KPI, Daily KPI High Performance 3 hari, dan Tanpa PIC tidak muncul; tanpa alert untuk filter, kartu menampilkan `alerts-empty` "Tidak ada alert untuk daftar ini."; di 390 px dan 320 px tidak ada geser horizontal dan tautan "Buka" tetap satu baris di kanan atas | Positif | Not Run | Fixture / Staging |
| TC-D4-008-26 | Test form dari alert (29 Nov 2026): sebagai HR, "Tugaskan training" (`btn-alert-under-performance-<employeeId>`) membuka form Development Requirement dengan sumber Performance Review pegawai itu, dan "Finalisasi" (`btn-alert-daily-not-finalized-<employeeId>`) membuka form Finalize from Daily KPI untuk periode yang sudah berakhir; setelah disimpan, kartu menampilkan "Development requirement untuk <nama> tersimpan." atau "Performance Review <nama> tersimpan dari Daily KPI." dengan tautan ke data baru, dan pegawai itu hilang dari alert | Positif | Not Run | Fixture / Staging: O5, O7 |
| TC-D4-008-27 | Test alert untuk akun yang hanya melihat dan baris milik sendiri (29 Nov; diperbarui 30 Nov 2026): sebagai Management, setiap alert hanya punya tautan "Buka" di kanan atas (`link-alert-<key>` atau `link-alert-<key>-<employeeId>`), tanpa tindakan dan tanpa `btn-alert-people-<key>`; sebagai HR yang scorecard-nya sendiri Kinerja Rendah, barisnya hanya bertautan "Buka" (nama aksesibel "Buka Performance Review") ke scorecard itu dengan keterangan `alert-own-row` "Data Anda sendiri: ditindaklanjuti HR atau manager lain." | Negatif | Not Run | Fixture / Staging: O8 |
| TC-D4-008-28 | Test tile Need training (29 Nov 2026): angka tile sama dengan jumlah pegawai di lonceng "belum punya training" (hanya requirement terbuka tanpa training), keterangannya "punya development requirement yang belum punya training", dialog `summary-dialog-dev` hanya berisi requirement itu dengan tombol Tambah Training, dan "Buka Development Requirement" (`summary-page-dev`) membuka daftar yang hanya berisi requirement tersebut dengan banner `alert-focus` | Positif | Not Run | Fixture / Staging |
| TC-D4-008-29 | Test istilah status dalam mode ID (29 Nov 2026): judul alert "Kinerja Rendah", "Training Tidak Lulus", "Selesai, gap masih terbuka", dan "Daily KPI Kinerja Rendah 3 hari"; catatan kategori di People Dashboard "Total Core KPI: di bawah 80 Rendah, 80–85 Rata-rata, di atas 85 Tinggi." tetap dua baris di 390 px; legenda scorecard "Di bawah 80 Kinerja Rendah, 80–85 Kinerja Rata-rata, di atas 85 Kinerja Tinggi."; pemberitahuan "Hasil Tidak Lulus wajib ditindaklanjuti HR" di detail training; dan "Gap atau Terpenuhi" di Competency Gap. Di mode EN semuanya tetap berbahasa Inggris | Positif | Not Run | Fixture / Staging |
| TC-D4-008-30 | Test penanda Kinerja Tinggi di Daily KPI (29 Nov 2026): pegawai dengan tiga entri terakhir berturut-turut di atas 85 menampilkan badge "Tinggi 3 hari berturut-turut" (`daily-high-run`, EN "High 3 days in a row"; teks biasa sampai 8 Des 2026) di daftar tim `/daily-kpi`, dan tidak muncul sebagai alert di People Dashboard | Positif | Not Run | Fixture / Staging: O7 |
| TC-D4-008-31 | Test Tanggal di KPI Saya hari ini (30 Nov 2026): saat kalender hari kerja yang belum diisi (`daily-missed`) tampil, field Tanggal berupa teks `readonly-daily-date`, bukan input, dan klik hari lain di kalender (`missed-<tanggal>`) mengganti teks itu; kartu tersebut tidak memuat `input-daily-date` | Positif | Not Run | Fixture / Staging |
| TC-D4-008-32 | Test finalisasi hanya oleh HR: Manager tidak melihat aksi Finalisasi dan POST `kpi-assessments` dari Manager dijawab 403; HR tidak bisa memfinalisasi dirinya sendiri | Negatif | Not Run | Staging: O5 |
| TC-D4-008-33 | Test POST `kpi-assessments` mengabaikan `raw_score` yang dikirim browser dan menyimpan rata-rata Daily KPI; periode tanpa Daily KPI ditolak 422 | Negatif | Not Run | Staging: O5, O7 |
| TC-D4-008-34 | Test Revisi dari Daily KPI di halaman detail: isian versi pertama terisi, simpan membuat versi 2, lalu tombol hilang karena batas satu revisi | Positif | Not Run | Staging: O5 |
| TC-D4-008-35 | Test kalender Daily KPI menandai hari yang masuk finalisasi dengan "Difinalisasi HR" (`finalized-YYYY-MM-DD`), dan hari yang disimpan setelah finalisasi tetap bertanda Sudah diisi | Positif | Not Run | Staging: O7 |
| TC-D4-008-36 | Test People Dashboard Tampilan performa Per hari: kolom menjadi Daily KPI, pilihan Tanggal hanya berisi tanggal yang punya entri, kategori dan filter Kinerja dihitung dari skor hari itu, tile tetap per periode | Positif | Not Run | Staging: O7 |
| TC-D4-008-37 | Test peran HR Manager (`HCC-HR-MGR`) di situs gabungan: akun HR Manager mendapat Finalisasi dari Daily KPI untuk pegawai lain dan tidak untuk dirinya sendiri. Tax Manager tetap tanpa aksi itu dan dijawab 403 "Hanya HR yang dapat memfinalisasi Performance Review dari Daily KPI.". Associate Officer HR dan staf HR `HCC-*` lain tetap HR. Buka Kembali Periode tidak diuji sampai tabel `d4_period_reopenings` ada di Neon | Positif | Not Run | Setelah PR ini di-merge |
| TC-D4-008-38 | Test kolom Status daftar tim `/daily-kpi` (8 Des 2026): pegawai yang periodenya sudah punya Performance Review menampilkan badge "Sudah dinilai HR" (`daily-finalized`, EN "Reviewed by HR") dengan keterangan saat kursor diarahkan, tanpa teks tautan; menu Aksi baris itu menampilkan **Lihat Performance Review** (`view-penilaian`) yang membuka scorecard terbaru dan tidak menampilkan Finalisasi; pegawai tanpa Performance Review tidak punya badge dan item menu itu | Positif | Not Run | Fixture: Nov 2026 (Bhumi) / Staging |

### TC-D4-SEC · TR-D4-002 Security & audit

Kartu Planka: **[QA] Pengujian Integration, Security, Validation & UI Quality**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-SEC-01 | Test authentication | Positif | Not Run | Staging |
| TC-D4-SEC-02 | Test authorization create | Positif | Not Run | Staging |
| TC-D4-SEC-03 | Test authorization update | Positif | Not Run | Staging |
| TC-D4-SEC-04 | Test user tanpa permission tidak dapat mengubah data | Negatif | Not Run | Staging |
| TC-D4-SEC-05 | Test Management read-only: akun DIR-* berlabel Management, semua menu terbaca, tidak ada tombol simpan untuk data orang lain, POST ke semua endpoint 403 kecuali Daily KPI miliknya sendiri, INSERT langsung ke tabel D4 lain ditolak RLS | Positif | Not Run | O8 |
| TC-D4-SEC-06 | Test data sensitive tidak terlihat oleh role yang tidak berhak | Negatif | Not Run | Staging |
| TC-D4-SEC-07 | Test error tidak mengekspos token atau credential | Negatif | Not Run | Staging |
| TC-D4-SEC-08 | Test audit actor | Positif | Not Run | Staging |
| TC-D4-SEC-09 | Test audit timestamp | Positif | Not Run | Staging |
| TC-D4-SEC-10 | Test logout otomatis saat tidak aktif (asistensi 21 Nov 2026): setelah 29 menit tanpa klik, ketik, atau scroll di semua tab D4, muncul dialog `idle-warning` "Sesi akan berakhir" dengan jam logout dalam zona perangkat (WIB, WITA, atau WIT) dan hitung mundur `idle-countdown`; fokus di **Tetap masuk** (`btn-idle-stay`), yang menutup dialog dan memulai hitungan dari awal; menggerakkan mouse saat dialog terbuka tidak menutupnya; **Logout sekarang** (`btn-idle-logout`) atau habisnya 60 detik membawa ke `/login` dengan pesan `login-idle` "Anda logout otomatis pukul … karena tidak aktif selama 30 menit"; pesan itu hilang setelah login lagi; aktivitas di tab lain menunda logout di tab ini; ubah zona waktu perangkat ke Asia/Makassar → jamnya berlabel WITA | Positif | Not Run | Staging (cara cepat: ubah `localStorage.d4-last-activity` tidak cukup karena tab aktif menyimpan waktunya sendiri; jalankan dengan menunggu atau dengan jam perangkat dimajukan) |

### TC-D4-UIQ · TR-D4-002 Validation & UI quality

Kartu Planka: **[QA] Pengujian Integration, Security, Validation & UI Quality**

| TC ID | Skenario | Jenis | Status | Dependency / BLOCKED bila |
|---|---|---|---|---|
| TC-D4-UIQ-01 | Test loading state | Positif | Not Run | Staging |
| TC-D4-UIQ-02 | Test empty state | Positif | Not Run | Staging |
| TC-D4-UIQ-03 | Test validation state | Positif | Not Run | Staging |
| TC-D4-UIQ-04 | Test success state | Positif | Not Run | Staging |
| TC-D4-UIQ-05 | Test error state | Positif | Not Run | Staging |
| TC-D4-UIQ-06 | Test network failure | Negatif | Not Run | Matikan jaringan (DevTools → Offline) lalu simpan: expected toast "Tidak dapat terhubung ke server…", data tidak berubah |
| TC-D4-UIQ-07 | Test integration failure | Negatif | Not Run | Supabase tidak terjangkau / respons 503: expected `INTEGRATION_ERROR` dan pesan "Layanan data HRMS sedang tidak dapat dihubungi…" |
| TC-D4-UIQ-08 | Test feedback error dapat dipahami user | Positif | Not Run | Staging |
| TC-D4-UIQ-09 | Test form pattern konsisten | Positif | Not Run | Staging |
| TC-D4-UIQ-10 | Test table pattern konsisten | Positif | Not Run | Staging |
| TC-D4-UIQ-11 | Test status indicator konsisten | Positif | Not Run | Staging |
| TC-D4-UIQ-12 | Test action pattern konsisten | Positif | Not Run | Staging |
| TC-D4-UIQ-13 | Test demo/fixture data dapat dibedakan dari baseline data | Positif | Not Run | Staging |
| TC-D4-UIQ-14 | Test pola filter list (keputusan 13 Nov 2026): satu baris berisi search, tombol Period, dan tombol Filter (`btn-filter`); dropdown lain baru ada setelah `btn-filter` diklik, masing-masing berlabel di atas dengan pilihan kosong "All"; jumlah filter terisi tampil di tombol Filter (`filter-count`) dan tidak ada tag saat panel tertutup; Reset filter ada di dalam panel dan mengosongkan semua filter; Esc menutup daftar dropdown dulu, lalu panel, dan fokus kembali ke tombol Filter | Positif | Not Run | Staging, di People Dashboard, Performance Review, Competency Gap, Development Requirement, Training Tracking |
| TC-D4-UIQ-15 | Test toggle bahasa (24 Nov 2026): tanpa cookie halaman tampil bahasa Indonesia dan `btn-language-id` ber-`aria-pressed=true`; klik `btn-language-en` mengubah teks layar ke bahasa Inggris tanpa reload; reload tetap bahasa Inggris (cookie `andima-hrms-language=en`). Status workflow, nama KPI, dan nama pegawai tidak berubah | Positif | Not Run | Staging |
| TC-D4-UIQ-16 | Test cookie `andima-hrms-language` bernilai tidak dikenal (mis. `fr`): halaman tampil bahasa Indonesia tanpa error | Negatif | Not Run | Staging |
| TC-D4-UIQ-17 | Test testid stabil antarbahasa: di tiap halaman list, kumpulkan semua `data-testid`, klik `btn-language-en`, kumpulkan lagi; kedua set identik. Skrip Katalon yang ada lulus di kedua bahasa | Positif | Not Run | Staging |
| TC-D4-UIQ-18 | Pilih 20 melalui `select-page-size` saat halaman kedua terbuka. Periksa bahwa daftar kembali ke halaman pertama, memuat maksimal 20 baris, dan menyediakan pilihan 10, 20, 50, dan 100. | Positif | Not Run | Staging |
| TC-D4-UIQ-19 | Test info berulang dihapus: skor di list Performance Review tanpa teks "from N daily entries"; kolom Period hilang saat filter Period dipilih; People Dashboard tanpa kolom Period; tabel tim Daily KPI berjudul **Days filled (of N working days)** dan **Compiled score / Gap vs 85**; alert dashboard dengan jumlah 1 di mode EN memakai bentuk tunggal ("1 employee has …") | Positif | Not Run | Staging |
| TC-D4-UIQ-20 | Test hover Logout (Gebi, 24 Nov 2026): arahkan kursor ke `btn-logout` → latar `#d9364f` penuh dan teks putih; fokus keyboard (Tab) memberi tampilan yang sama | Positif | Not Run | Staging |
| TC-D4-UIQ-21 | Test toast sukses putih (kesepakatan kelas 21 Nov 2026): simpan data apa pun → `toast-success` berlatar putih, bergaris tipis, ikon centang dan label SUCCEED/BERHASIL hijau; `toast-error` tetap merah | Positif | Not Run | Staging |
| TC-D4-UIQ-22 | Test halaman profil (mas Bram, 25 Nov 2026): klik avatar di header (`header-profile-link`) → `/profile` menampilkan nama, peran, Employee ID, email akun, posisi, departemen; judul tab "My Profile"/"Profil Saya" untuk semua peran | Positif | Not Run | Staging |
| TC-D4-UIQ-23 | Test ubah password: password saat ini benar, password baru ≥ 10 karakter berisi huruf, angka, karakter khusus, konfirmasi sama → toast sukses; logout lalu login dengan password baru berhasil, password lama ditolak. Uji dengan akun uji sendiri, bukan akun bersama | Positif | Not Run | Staging + akun uji |
| TC-D4-UIQ-24 | Test ubah password ditolak: password saat ini salah (`input-current-password` merah), password baru < 10 karakter, tanpa angka/karakter khusus, sama dengan password saat ini, atau konfirmasi berbeda → pesan di bawah field dan password tidak berubah | Negatif | Not Run | Staging + akun uji |
| TC-D4-UIQ-25 | Test Posisi mengikuti Departemen (30 Nov 2026): di People Dashboard, Performance Review, dan Competency Gap, pilih Departemen di panel Filter → `options-all-positions` hanya memuat posisi yang dipegang pegawai di departemen itu (data contoh Finance, Accounting & Tax: empat posisi); bila Posisi yang terpilih tidak ada di departemen baru, Posisi kembali "All" | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-26 | Test Urutkan (30 Nov 2026): di People Dashboard, Performance Review, Daily KPI, Competency Gap, Development Requirement, dan Training Tracking, panel Filter memuat `filter-sort` dengan pilihan Progres (bawaan) dan Terakhir diubah (di Daily KPI `filter-sort` ada langsung di baris filter karena halaman itu tidak punya `btn-filter`); Terakhir diubah menaruh data yang paling baru disimpan di atas dan yang belum pernah disimpan di bawah, URL memuat `sort=updated`, dan Reset filter mengembalikan Progres | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-27 | Test dropdown wajib tanpa pilihan kosong (30 Nov 2026): buka daftar pilihan field wajib, misalnya Result di Update Progress (`options-result`) → teks pengganti hanya tampil di tombol pemicu dan tidak ada sebagai pilihan yang bisa diklik; dropdown di panel Filter tetap punya pilihan "All" | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-28 | Test nilai baca-saja (30 Nov 2026): nilai `readonly-*` di form Performance Review (Posisi, Departemen, KPI posisi, Tanggal evaluasi, Penilai) dan di kartu KPI Saya hari ini (Tanggal, KPI posisi, Katalog) tampil semibold (font-weight 600), lebih tebal dari labelnya; di form Performance Review dan di samping kalender KPI Saya hari ini nilai berada tepat di bawah labelnya (jarak 2 px, permintaan 30 Nov 2026), sedangkan di samping input Tanggal (tanpa kalender) nilai KPI posisi dan Katalog tetap sejajar dengan input itu | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-29 | Test header seperti situs grup https://andima-hrms-pi.vercel.app (30 Nov 2026): pada 1440 px header setinggi 58 px; tombol menu 36 px berwarna biru; nama aplikasi "ANDIMA HRMS" 15 px tebal; breadcrumb `header-breadcrumb` "HRMS / Performance & Training / <halaman>" (ID "HRMS / Kinerja & Training / <halaman>") dengan nama halaman berwarna biru; toggle bahasa `language-toggle` berukuran 68 × 30 px; tombol lonceng 32 px dengan badge 16 px; avatar 34 px berisi satu huruf awal nama; nama 13 px semibold dan peran 11,5 px; di atas judul halaman ada label "PERFORMANCE & TRAINING" (ID "KINERJA & TRAINING") 11 px, dan judul halaman `page-title` memakai Poppins Bold 24 px; tombol Logout setinggi 40 px dengan garis dan teks merah `#d9364f`, lalu berlatar merah penuh dengan teks putih saat hover; pada 375 px header tetap satu baris tanpa geser horizontal, dan pada 320 px nama aplikasi menjadi "HRMS" | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-30 | Test catatan panjang diringkas (1 Des 2026): catatan di detail Performance Review, evaluasi lama, Development Requirement, dan Training (`detail-notes`), kartu Catatan profil People Dashboard, serta kartu Tindak lanjut berhenti setelah 4 baris dengan titik-titik; isi timeline riwayat berhenti setelah 3 baris; komentar KPI di tabel scorecard dan profil, serta komentar Daily KPI yang tersimpan (`daily-saved-comment-N`), berhenti setelah 2 baris. Tombol "Lihat selengkapnya" (EN "View more", `detail-notes-toggle`) membuka sisa teks di tempat dan berganti menjadi "Tampilkan lebih sedikit"; catatan pendek tidak menampilkan tombol | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-31 | Test header detail tanpa tombol Kembali (review dosen 12 Des 2026): semua halaman Detail dan History tidak memiliki `btn-back`; breadcrumb berisi semua tingkat dengan tautan di setiap tingkat di atas halaman ini, misalnya `HRMS > Kebutuhan Pengembangan > Detail > Riwayat` dengan Detail menuju `/development/<id>`; tinggi area klik setiap tautan breadcrumb 36 px; halaman Tidak ditemukan tetap punya tombol Kembali | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-32 | Test kolom Training / aktivitas (review dosen 12 Des 2026): di Tambah Training dan Retraining, satuan maupun massal, kolom tidak punya panah dan tidak membuka daftar saat diklik, kosong maupun sudah terisi (Retraining); setelah mengetik "Work" muncul daftar putih berisi nama sesi yang cocok, memilih satu menutup daftar, dan Simpan berhasil; tidak ada `<datalist>` di halaman | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-33 | Test waktu simpan sampai detik (review dosen 12 Des 2026): Terakhir diubah dan Dibuat di detail Development Requirement, Terakhir disimpan di Competency Gap (daftar dan detail), Dicatat oleh di Performance Review, tindak lanjut Training, timeline riwayat Development, Training, dan Competency, serta kartu Riwayat profil pegawai tampil dengan format `24 Sep 2026, 16:00:00`. Tanggal evaluasi dan tanggal efektif tetap tanggal saja karena bukan waktu simpan | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-34 | Periksa waktu simpan hingga detik di riwayat. Periksa daftar 250 pegawai pada tampilan 375 piksel. Kontrol halaman bersama menampilkan halaman 1 dari 25 dengan batas 10. Halaman terakhir menampilkan pegawai 241 hingga 250. Ulangi pada daftar peserta pelatihan dan catatan D3. | Positif | Not Run | Staging |
| TC-D4-UIQ-35 | Test istilah Indonesia di mode ID (13 Des 2026): pilih ID, buka form Tambah Kebutuhan Pengembangan, Tambah Pelatihan, Perbarui Progres, dan halaman daftar serta detail keenam menu; tekan Simpan dengan form kosong; tidak ada kata Development, Requirement, Training, Performance Review, Daily KPI, Competency Gap, People Dashboard, atau Tracking pada judul, label, tombol, pilihan, placeholder, dan pesan (kecuali nama KPI dari katalog klien, data pegawai, dan pesan validasi server); di EN semua teks tetap bahasa Inggris | Positif | Not Run | Fixture / Staging |
| TC-D4-UIQ-36 | Catatan dari D3 di profil pegawai (13 Des 2026): sebagai HR buka profil pegawai yang punya catatan di D3; kartu Catatan dari HR atau atasan menampilkan jenis, kategori, tanggal, pemberi, judul, isi (Lihat selengkapnya untuk isi panjang), dan tindak lanjut, terbaru di atas, 10 per halaman. Sebagai pegawai hanya catatan sendiri yang tampil; sebagai Management kartu menulis tidak punya akses baca; sebagai Manager hanya bawahan langsung. Tidak ada tombol tambah atau ubah; tidak ada scroll horizontal di 375 px | Positif | Not Run | Fixture / Staging |

### TS-D4 · Skenario lintas fitur

| TS ID | Judul | Requirement | Kartu |
|---|---|---|---|
| TS-D4-001 | KPI berbeda menurut position | US-D4-001, US-D4-002; FR-D4-001, FR-D4-002; TR-D4-001, TR-D4-002 | [QA] TS-D4-001 |
| TS-D4-002 | Skill gap dan role change | US-D4-003; FR-D4-003; TR-D4-001 | [QA] TS-D4-002 |
| TS-D4-003 | Gap-based training dan completion | US-D4-004, US-D4-005; FR-D4-004, FR-D4-005; TR-D4-001 | [QA] TS-D4-003 |

### UC · Kartu uji berbasis use case (skema lama BF/E/A)

Dua kartu lama memakai alur use case (Basic Flow, Exception, Alternative). Nomor `TC-D4-002-01 s.d. 05` dan `TC-D4-003-01 s.d. 04` di deskripsinya berasal dari dokumen QA lama. Pemetaan ke RTM ini dibuat berdasarkan isi skenario, bukan nomor urut:

| Kartu | Item checklist | TC di RTM |
|---|---|---|
| [QA] UC-D4-002 Pelacakan KPI Employee | BF: tampilkan KPI sesuai position | TC-D4-002-01 |
| | E-1: employee/position/KPI reference tidak valid | TC-D4-007-06 |
| | E-2: tipe data KPI tidak valid | TC-D4-002-07, TC-D4-002-08 |
| | A-1: filter/pencarian KPI | TC-D4-002-15 |
| | A-2: KPI bersama performance | TC-D4-006-10 |
| [QA] UC-D4-003 Identifikasi Competency Gap | BF: perbandingan competency dan requirement | TC-D4-003-01 |
| | Missing evidence bukan confirmed gap | TC-D4-003-05 |
| | E-1: competency/position reference tidak valid | TC-D4-007-06 |
| | A-1: filter competency gap | TC-D4-003-10 |
| | A-2: gap menjadi development need | TC-D4-004-04 |

Untuk menghubungkan dua dokumen, cocokkan tindakan dan hasil yang diharapkan sebelum memasangkan nomor kasus.

## 7. Alur eksekusi

1. Staging siap → smoke test (RN-D4-001 §8).
2. Phase 1 → Phase 2 → Phase 3 → Integration/Security/UI Quality → TS lintas fitur.
3. FAIL → tiket Bug → WebDev fix → retest → Close/Reopen (kartu *[QA] Test Execution, Defect Reporting & Retest*).
4. Regression setelah fix terakhir → Final Test Report (kartu *[QA] Regression Testing & Final QA Evidence*).

## 8. Yang masih harus dilakukan QA

- Review coverage bersama PO sebelum eksekusi (item checklist tetap terbuka sampai review dilakukan).
- Tambahkan TC-D4-002-16 s.d. 19 ke checklist kartu **[QA] Pengujian Phase 1**.
- Isi expected result detail per TC dari Acceptance Criteria FR masing-masing.

## 9. Pemeriksaan Ulang D4 pada 14 Desember 2026

1. Pilih hari dengan entri dari dua pegawai. Buka detail pegawai yang sudah mengisi, ganti tanggal, lalu pilih tampilan per periode. Angka harian harus mengikuti tanggal, sementara catatan evaluasi hanya muncul pada tampilan periode. Buka pegawai yang belum mengisi pada tanggal tersebut dan periksa pesan kosong.
2. Buka satu sesi dengan sebelas pegawai dan dua belas kebutuhan pada data contoh. Pada batas sepuluh peserta per halaman, halaman kedua memuat satu orang. Kedua kebutuhan peserta pertama membuka catatan masing-masing.
3. Ketik 82 segera setelah memilih kolom kosong, hapus kedua angka, lalu ketik 90. Uji 101 dan 0 pada skala 1 sampai 100. Pastikan formulir menampilkan peringatan dan dapat menerima 85 setelah koreksi.
4. Pada data contoh, putuskan koneksi saat menyimpan penilaian kompetensi. Periksa nama penilai yang masih ada, sambungkan kembali, lalu simpan ulang. Ulangi pemeriksaan isian untuk nilai dan komentar KPI Harian.
5. Di folder Dashboard proyek Katalon lokal `HRMS_D4`, pada TC-D4-005-03 gunakan `link-summary-page-kpi` untuk membuka penilaian kinerja dari ringkasan. Pada TC-D4-005-04 cari pegawai melalui `input-search` sebelum membuka daftar peserta di dasbor. Kedua nomor ini mengacu pada proyek lokal tanggal 1 Desember. Daftar kasus pada [repositori Katalon D4 tanggal 7 Desember](https://github.com/lynnlalaaa/HRMS-D4-Katalon/tree/f75abf9) berbeda. Penguji perlu mengonfirmasi proyek yang akan dijalankan.

## 10. Pengujian Tampilan dan Riwayat

1. Buka entri pegawai dan riwayat KPI Harian pada ponsel. Pilih bulan yang memiliki data. Periksa apakah bulan dan tahun terbaca utuh, lalu ganti periode dan cocokkan isinya. Pada daftar penilaian, kebutuhan pengembangan, dan pelatihan, periksa pula pilihan “Semua periode”.
2. Ulangi dalam bahasa Indonesia dan Inggris pada lebar 320, 360, 375, 390, 429, 640, 768, 1.024, dan 1.440 piksel. Pastikan tidak ada bagian halaman yang melebar melewati layar.
3. Gunakan pegawai contoh yang belum mengisi KPI hari ini. Catat jam saat mengonfirmasi penyimpanan. Buka riwayat dan cocokkan tanggal serta jam, menit, dan detik. Pada penilaian kinerja, kompetensi, kebutuhan, dan pelatihan, bedakan tanggal kegiatan dari waktu perubahan.
4. Saat menguji formulir pada salinan lokal, putuskan koneksi sebelum permintaan dikirim. Nilai dan catatan harus tetap ada ketika pesan gagal muncul. Sambungkan kembali dan simpan satu kali. Bila koneksi terputus setelah permintaan terkirim, periksa riwayat dahulu untuk menghindari pencatatan ganda.
5. Sesudah mengulang migrasi, bandingkan jumlah pegawai, pegawai yang membutuhkan pelatihan, peserta pelatihan berjalan, penilaian selesai, serta masing-masing kategori kinerja pada dasbor dan ringkasan MID. Gunakan periode, cakupan pegawai, dan sumber data yang sama. Pada skala lama, penilaian selesai tetap dihitung, sedangkan ketiga kategori skala 100 tidak digunakan.
6. Cocokkan nama menu D4 dengan judul halaman atau penunjuk lokasi pada profil pribadi. Dalam bahasa Indonesia, pegawai melihat Kinerja Saya dan KPI Harian. Pada tiga peran lainnya, periksa enam menu pada [pedoman navigasi](UI-D4-001.md#5-navigasi-k9). Ubah bahasa ke Inggris, buka menu di ponsel, lalu kembali ke bahasa Indonesia. Periksa bahwa tautan, tanda halaman aktif, dan hak akses tetap sama.
7. Dengan dua hari kerja kosong pada bulan yang sama, masukkan nilai 90, 88, 80, 85, 92 untuk hari ini dan 86, 88, 84, 90, 88 untuk hari sebelumnya. Pada indikator V6 berbobot 25, 25, 20, 15, dan 15 persen, periksa hasil harian 87,05 serta 87,00. Setelah membulatkan rata-rata per indikator, hasil bulanan 87,10. Cocokkan tanggal kegiatan dan waktu penyimpanan kedua entri di riwayat.
8. Sebagai HR, cari nama yang tidak ada di dasbor, penilaian, KPI harian, kompetensi, kebutuhan, dan pelatihan. Pada lebar 320, 390, 639, 640, 768, dan 1.440 piksel, periksa keterangan serta petunjuk di setiap daftar. Pada KPI Harian, bedakan daftar entri sendiri dari hasil pencarian pegawai. Ulangi dalam kedua bahasa. Hapus kata pencarian dan cocokkan jumlah baris dengan tampilan awal.
9. Pada data contoh berisi 72 pegawai, coba pilihan 10, 20, 50, dan 100 baris per halaman. Daftar penilaian terbagi menjadi 8, 4, 2, dan 1 halaman. Periksa dua arah perpindahan beserta urutan identitas pegawai. Setiap pegawai harus muncul sekali untuk tiap pilihan ukuran halaman.
10. Sebagai staf HR, sahkan nilai pegawai contoh dari enam entri harian pada bulan berjalan. Buka rincian, pilih revisi, dan pastikan formulir memberi tahu bahwa revisi hanya dapat dilakukan satu kali. Ubah evaluasi, simpan, lalu buka versi terbaru. Periksa keterangan batas revisi dan pastikan riwayat memuat kedua evaluasi beserta waktu simpan. Tidak boleh ada pilihan untuk membuat versi ketiga.
11. Dengan cara pada langkah 4, periksa tombol simpan saat pesan gagal masih terlihat. Coba kembali segera setelah koneksi pulih. Pastikan isian tetap ada, tombol dapat ditekan, dan pemberitahuan lama hilang. Uji penilaian kinerja, KPI Harian, kompetensi, kebutuhan pengembangan, dan progres pelatihan.
12. Pilih dua pelatihan yang dapat diperbarui. Uji saat keduanya tersimpan, ketika salah satunya sudah berjalan, dan ketika satu permintaan gagal sebelum mencapai peladen. Periksa nama peserta, kegiatan, dan alasan tiap hasil. Setelah koneksi pulih, simpan kembali hanya baris yang gagal. Cocokkan kedua hasil dengan riwayat agar tidak ada pembaruan ganda.
13. Pada dasbor, cari Alfa, ubah Desember 2026 ke November dan kembali ke Desember. Saring jabatan Accounting Associate 1 (Billing). Dari baris pegawai, buka profil dan sumber penilaian. Pada data contoh dengan enam entri bernilai 87 untuk masing-masing indikator, periksa lima bobot yang berjumlah 100 persen, target 85, hasil 87, dan selisih dua poin. Pastikan periode, pegawai, dan status kompetensi sesuai.
14. Pada salinan uji, simpan penilaian dengan catatan sepanjang 4.000 karakter. Tandai kalimat terakhir agar mudah ditemukan. Pastikan penghitung mencapai 4.000 dan formulir menolak satu karakter tambahan. Dari dasbor, buka profil pegawai pada periode yang sama, pilih “Lihat selengkapnya” dan baca akhir catatan. Pilih “Tampilkan lebih sedikit”. Judul, awal catatan dan tombol untuk membukanya kembali harus terlihat. Ulangi pada rincian penilaian dengan papan ketik, lalu periksa catatan pendek yang seluruhnya muat dalam empat baris. Tombol tambahan hanya muncul saat ada teks tersembunyi.
15. Pada halaman Pemantauan Pelatihan, gunakan sesi contoh dengan 2, 40, dan 100 peserta. Pada sesi lain, siapkan 5 peserta berstatus “Direncanakan” dan 7 berstatus “Berjalan”. Bandingkan jumlah pada setiap status dengan rincian peserta. Pada lebar 320, 640, 739, 740, 1.280, dan 1.440 piksel, pastikan setiap status dan angkanya terbaca utuh di samping tombol tindakan. Lakukan pemeriksaan sebagai staf HR dan direktur dalam bahasa Indonesia dan Inggris. Direktur hanya dapat melihat daftar peserta. Periksa juga riwayat KPI Harian pada lebar 739 dan 740 piksel. Seluruh isi harus dapat dibaca tanpa menggulir ke samping.
