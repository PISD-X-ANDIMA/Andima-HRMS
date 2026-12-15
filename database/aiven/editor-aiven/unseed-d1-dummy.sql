-- Hapus data dummy D1 yang dibuat scripts/seed-d1-dummy.sql (dan snapshot riwayat gap analysis bertanda dummy).
-- Data asli (d1_kpi_scores, riwayat is_dummy = false) tidak disentuh.
--
-- Jalankan:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/unseed-d1-dummy.sql
-- VERSI EDITOR AIVEN: isi SQL di atas dikodekan base64 dan dijalankan sebagai SATU perintah
-- (editor Aiven menolak lebih dari 10 query per eksekusi). Satu transaksi: gagal = semua dibatalkan.
-- Cara pakai: salin seluruh isi file ini ke SQL editor Aiven, klik Run.
DO $do$ BEGIN EXECUTE convert_from(decode('LS0gSGFwdXMgZGF0YSBkdW1teSBEMSB5YW5nIGRpYnVhdCBzY3JpcHRzL3NlZWQtZDEtZHVtbXkuc3FsIChkYW4gc25hcHNob3Qgcml3YXlhdCBnYXAgYW5hbHlzaXMgYmVydGFuZGEgZHVtbXkpLgotLSBEYXRhIGFzbGkgKGQxX2twaV9zY29yZXMsIHJpd2F5YXQgaXNfZHVtbXkgPSBmYWxzZSkgdGlkYWsgZGlzZW50dWguCi0tCi0tIEphbGFua2FuOiAgcHNxbCAiJERBVEFCQVNFX1VSTCIgLXYgT05fRVJST1JfU1RPUD0xIC1mIHNjcmlwdHMvdW5zZWVkLWQxLWR1bW15LnNxbAoKRE8gJHVuc2VlZCQKREVDTEFSRQogIHNjb3JlcyBpbnQ7CiAgaGlzdG9yeSBpbnQ7CkJFR0lOCiAgREVMRVRFIEZST00gcHVibGljLmQxX2twaV9zY29yZXNfZHVtbXkgV0hFUkUgZW1wbG95ZWVfcmVmIExJS0UgJ0RVTU1ZLSUnOwogIEdFVCBESUFHTk9TVElDUyBzY29yZXMgPSBST1dfQ09VTlQ7CiAgREVMRVRFIEZST00gcHVibGljLmQxX2dhcF9hbmFseXNpc19oaXN0b3J5IFdIRVJFIGlzX2R1bW15IEFORCBlbXBsb3llZV9yZWYgTElLRSAnRFVNTVktJSc7CiAgR0VUIERJQUdOT1NUSUNTIGhpc3RvcnkgPSBST1dfQ09VTlQ7CiAgUkFJU0UgTk9USUNFICdIYXB1cyBkdW1teSBEMTogJSBza29yLCAlIGJhcmlzIHJpd2F5YXQgZ2FwIGFuYWx5c2lzLicsIHNjb3JlcywgaGlzdG9yeTsKRU5ECiR1bnNlZWQkOwo=', 'base64'), 'UTF8'); END $do$;
