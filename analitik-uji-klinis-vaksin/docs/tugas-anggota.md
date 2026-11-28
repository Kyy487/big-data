# Tugas Anggota di Luar Implementasi AWS

Pekerjaan teknis AWS (generator dataset, pipeline PySpark, metrik 5V, tabel Athena, dan live demo) sudah ada di folder ini. Dokumen ini merangkum bagian yang masih harus diselesaikan Ramaputra dan Handhika supaya laporan, slide, dan bukti tim lengkap.

## Ramaputra Akbar — 152024019

Fokus: studi kasus, slide, dan bab privasi.

- [ ] Slide 01: perbaiki penulisan nama ketiga anggota (termasuk `Moch Riezky Dwi K`).
- [ ] Slide 06: tampilkan studi kasus modul apa adanya — uji klinis vaksin lintas negara, kepatuhan UU PDP/GDPR, S3 + EMR + Redshift, perbandingan BigQuery, arsitektur HIPAA — lalu hubungkan dengan implementasi kita. Jelaskan dua penyesuaian: EMR diganti PySpark di Colab dan Redshift diganti Athena karena alasan biaya.
- [ ] Slide 07: isi tabel 5V memakai `data/output/metrics_5v.json`. Tiap V perlu definisi, implementasi, metrik, dan bukti. Sertakan rumus VE serta keterbatasan data sintetis.
- [ ] Bab privasi laporan: UU PDP (Indonesia), GDPR (Jerman/Prancis), HIPAA (AS), dan APPI (Jepang, opsional). Jelaskan bahwa SHA-256 + salt adalah pseudonimisasi, bukan anonimisasi penuh.
- [ ] Tabel kesesuaian studi kasus: isi kolom status dan penyesuaian seperti pada Bagian 1.2 dokumen rancangan.

Bukti selesai: slide revisi, bab laporan, dan tabel kesesuaian sudah direview anggota lain.

## Handhika Adhitya P — 152024165

Fokus: manajemen proyek, perbandingan platform, dan penutup.

- [ ] Jira: buat board Kanban/Scrum dengan kolom To Do, In Progress, Review, Done. Epic EP-1 sampai EP-5 seperti pada rancangan, satu issue punya satu pemilik. Simpan screenshot board di awal, tengah, dan akhir.
- [ ] Tabel pembanding AWS/GCP/Azure: isi waktu eksekusi, data dipindai, model biaya, estimasi biaya 500k baris, kemudahan setup, fitur keamanan, dan keterbatasan akses. Untuk GCP/Azure tulis jelas "analisis berbasis dokumentasi", sertakan tautan sumber dan tanggal verifikasi harga.
- [ ] Lab Exercise Modul 10: jalankan kueri `bigquery-public-data.usa_names.usa_1910_2013` di BigQuery Sandbox. Rekam screenshot hasil, waktu eksekusi, dan `bytes processed`. Cek dulu apakah Sandbox bisa dipakai tanpa billing; bedakan dengan free trial berbayar. Jika ekspor ke Cloud Storage tidak bisa, tulis langkahnya dan nyatakan tidak dijalankan karena akses.
- [ ] Opsi tambahan: jika Sandbox benar-benar tersedia, jalankan Q1-Q5 dengan dataset vaksin dan catat waktu serta bytes processed. Jika tidak, cukup bandingkan sintaks dari dokumentasi.
- [ ] Slide 08-10: hilangkan seluruh `Lorem ipsum`, masukkan diagram arsitektur lima lapisan, bukti demo (S3, Colab, Athena), dan kesimpulan. Hapus kontak fiktif di slide Thank You.

Bukti selesai: screenshot Jira, tabel pembanding bersumber, screenshot lab BigQuery, dan slide bersih.

## Checklist bersama sebelum presentasi

- [ ] Checksum SHA-256 CSV sama di semua anggota.
- [ ] Angka 5V konsisten antara laporan, slide, dan `metrics_5v.json`.
- [ ] Tidak ada klaim eksekusi GCP/Azure.
- [ ] Tidak ada kredensial AWS di notebook, Drive, atau repo.
- [ ] Gladi demo dan nonaktifkan Access Key IAM setelah selesai.
