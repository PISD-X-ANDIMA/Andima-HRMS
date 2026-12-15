# Konsep Contract dan Schema di Prisma ORM 8 serta Usulan untuk D4

Disusun 1 Des 2026. Pada 18 Nov 2026 dosen meminta WebDev membaca bagian "the contract and the schema" di dokumentasi Prisma ORM, karena banyak keluhan isi database berubah sehari sebelum penilaian. Pada 24 Nov 2026 Valent mengingatkan di grup WEB DEV agar database memakai Neon dengan bantuan Prisma. Ringkasan ini kami susun dari halaman dokumentasi yang dicantumkan di bagian Sumber.

> Kajian ini mencatat usulan pada 1 Desember 2026. Untuk menguji aplikasi gabungan yang menggunakan Prisma ORM 7.10.1, ikuti [petunjuk pemasangan D4](../../README.md#pemasangan-dan-pengujian-d4). Perintah Prisma ORM 8 dalam kajian ini tidak berlaku pada versi gabungan.

## Konsep

- ***Contract*** adalah file yang ditulis developer, yaitu `contract.prisma` atau `contract.ts`, yang berisi model, *field*, relasi, dan tabel yang dipetakan. File ini menggantikan `schema.prisma` dari versi sebelumnya, dan baris pertama `contract.prisma` harus `// use prisma-8`.
- ***Schema*** adalah isi database yang sebenarnya saat ini, yaitu tabel, kolom, dan *index*. Di Prisma ORM 8 istilah *schema* hanya dipakai untuk sisi database.
- ***Signature*** adalah satu catatan di dalam database yang menyimpan *hash* dari *contract* yang sedang dicocoki database. Di PostgreSQL catatan ini berupa satu baris di tabel `prisma_contract.marker`.

## Cara Kerja Pemeriksaan

Perintah `prisma db migrate` membaca *signature* terlebih dahulu. Apabila *hash* yang tersimpan tidak ada di riwayat migrasi, perintah berhenti dengan kode `MIGRATION.MARKER_MISMATCH` sebelum mengubah apa pun. Perintah `prisma db verify` hanya membaca dan tidak mengubah apa pun. Perintah ini selesai dengan *exit code* 0 bila database cocok dengan *contract*, 2 bila pemeriksaan tidak dapat berjalan, dan 4 bila ditemukan *drift* atau masalah pada *signature*. Dokumentasi menyarankan dua langkah berikut di *pipeline deploy*:

```bash
npx prisma db migrate --db "$DATABASE_URL"
npx prisma db verify --db "$DATABASE_URL"
```

Aplikasi juga memeriksa *signature* pada *query* pertama, tetapi ketidakcocokan tidak menghentikan aplikasi. *Client* hanya menulis *warning*, dan *warning* itu baru terlihat bila *client* dibuat dengan opsi `log`. Oleh karena itu, perubahan tangan lewat SQL Editor sehari sebelum penilaian baru tertangkap bila `db verify` dijalankan di *pipeline*, karena langkah tersebut gagal dengan *exit code* 4 sebelum aplikasi dirilis. Database yang sudah berisi data dapat diadopsi tanpa dibuat ulang dengan `npx prisma contract infer`, `npx prisma contract emit`, lalu `npx prisma db sign`.

## Kondisi D4 dan Repo Kelas (Dicek 30 Nov 2026)

- Sandbox D4 memakai `@supabase/supabase-js` dan RLS Supabase tanpa Prisma. Skema D4 dikelola dengan 28 file SQL di `supabase/migrations/` yang dijalankan satu per satu lewat SQL Editor.
- Masalah database yang berubah tanpa diketahui sudah terjadi di D4. Riwayat migrasi Supabase tidak cocok dengan nama file, misalnya `20261013120000_d4_identity_from_b2.sql` tercatat sebagai `20261013034305`. Selain itu, enam migrasi D4 belum diterapkan, dan tidak ada pemeriksaan otomatis yang memberi tahu bahwa kode dan database berbeda.
- Repo `PISD-X-ANDIMA/Andima-HRMS` belum memakai Prisma di cabang mana pun. Tidak ada paket `prisma` di `package.json` atau *lockfile*, dan tidak ada file `contract.prisma` maupun `schema.prisma`. Cabang integrasi `Gabungan-D1-D4` memakai `pg` (node-postgres) dan skrip SQL di `database/neon/`.
- Di Neon tidak ada Supabase Auth, sehingga kebijakan RLS D4 yang memakai `auth.uid()` belum berlaku di sana (skrip `90_ditunda_auth.sql` belum dijalankan). Pemeriksaan peran di API D4 (`requireWriter`) juga membaca sesi Supabase Auth dan view `d4_user_access` lewat Supabase. Oleh karena itu, perpindahan D4 ke Neon, baik dengan Prisma maupun dengan `pg`, berarti lapisan akses data dan pemeriksaan peran D4 perlu ditulis ulang.

## Usulan untuk D4

Kami mengusulkan agar D4 tidak mengganti akses datanya ke Prisma secara sendiri-sendiri, karena D4 harus memakai cara yang sama dengan squad lain di cabang `Gabungan-D1-D4`. Sambil menunggu keputusan kelas, kami mengusulkan tiga langkah berikut.

1. Kelas atau Valent menetapkan apakah semua squad memakai Prisma ORM 8 di Neon. Bila ya, tabel D4 yang sudah ada di Neon diadopsi dengan `contract infer`, `contract emit`, dan `db sign`, sehingga data salinan 28 Nov tidak perlu dimuat ulang.
2. Setelah adopsi, `prisma db verify` dimasukkan ke *pipeline deploy* kelas, dan perubahan struktur database hanya dilakukan lewat migrasi, bukan lewat SQL Editor.
3. Sebelum adopsi, kami perlu mengecek apakah *contract* Prisma 8 dapat mewakili *trigger*, fungsi, dan *view* yang dipakai D4, misalnya *trigger* Daily KPI sekali per hari. Kami belum menemukan jawabannya di halaman yang kami baca.

## Sumber

- https://www.prisma.io/docs/orm/core-concepts, bagian *the contract and the schema*, *signature*, dan *adopting an existing database*
- https://www.prisma.io/docs/cli/db-verify, bagian *exit codes*
- https://www.prisma.io/docs/cli/db-sign
- https://www.prisma.io/docs/orm/migrations/the-migration-graph, bagian *database-specific details*
- Discord PISD #informasi-teknis, 18 Nov 2026 11.49, dan WhatsApp grup WEB DEV, 24 Nov 2026 17.13
