# Analitik Uji Klinis Vaksin Lintas Negara — Modul 10

Implementasi AWS untuk studi kasus IFB-451 Big Data Kelompok 10: analitik uji klinis vaksin di 5 negara dengan kerangka 5V, privasi data (UU PDP, GDPR, arsitektur HIPAA), dan perbandingan AWS/GCP/Azure.

Isi repo ini hanya kode, SQL, notebook, dan laporan hasil. Dataset mentah CSV dan Parquet hasil pipeline sengaja tidak disimpan di Git karena ukurannya besar; keduanya bisa dibuat ulang dari skrip di bawah.

## Struktur

```
analitik-uji-klinis-vaksin/
  src/generate_dataset.py       generator 500.000 baris, seed=42, anomali sintetis
  src/pyspark_pipeline.py       ETL PySpark, privasi, quality report, metrik 5V, Q1-Q5
  src/queries.py                definisi kueri Athena/Spark (sumber tunggal SQL)
  src/aws_helper.py             setup bucket, upload, verifikasi checksum, eksekusi Athena
  sql/athena_setup.sql          DDL + MSCK REPAIR + Q1-Q5 + kueri VE
  notebooks/pipeline_analitik_vaksin.ipynb   versi Colab
  data/raw/                     CSV + checksum + manifest (diabaikan Git)
  data/output/                  Parquet terpartisi + laporan JSON (Parquet diabaikan Git)
  docs/tugas-anggota.md         tugas yang masih dikerjakan Ramaputra dan Handhika
```

## Hasil validasi lokal

| Metrik | Nilai |
| --- | --- |
| Baris mentah / bersih | 500.000 / 470.602 |
| Tingkat lolos | 94,12% |
| Penghematan CSV ke Parquet | 67,6% |
| Partisi / file Parquet | 9 / 72 |
| VE VAX-A | 67,59% (IK95 66,67–68,48%) |
| VE VAX-B | 50,60% (IK95 49,37–51,80%) |
| SHA-256 CSV | `b66ef30f044388759a91682cd7dbd9b17e840437dd3ee2e5382137313e332ae4` |

Angka di atas berasal dari data sintetis dan hanya untuk menunjukkan pipeline berjalan, bukan kesimpulan klinis.

## Cara menjalankan lokal

Butuh Python 3.12+, Java 17/21, dan paket `pyspark pandas pyarrow boto3`.

```powershell
python -m pip install pyspark pandas pyarrow boto3
python analitik-uji-klinis-vaksin/src/generate_dataset.py
python analitik-uji-klinis-vaksin/src/pyspark_pipeline.py
```

Untuk laptop 4 GB atau ingin lebih ringan, turunkan baris dan batasi core Spark:

```powershell
python analitik-uji-klinis-vaksin/src/generate_dataset.py --rows 200000 --output-dir "C:\temp\raw"
python analitik-uji-klinis-vaksin/src/pyspark_pipeline.py --input "C:\temp\raw\vaccine_trials_seed42.csv" --output "C:\temp\output" --reports-dir "C:\temp\output" --master local[2] --shuffle-partitions 4
```

Tanpa flag, keduanya tetap memakai 500.000 baris dan 8 partisi shuffle seperti angka di atas. `--output-dir` mencegah CSV uji coba menimpa data yang sudah di-commit.

Di Windows, Spark butuh `winutils.exe` dan `hadoop.dll` (mis. dari build Hadoop 3.3.x) di `<HADOOP_HOME>\bin`:

```powershell
$env:HADOOP_HOME = "C:\path\hadoop"
$env:PYSPARK_SUBMIT_ARGS = "--conf spark.driver.extraJavaOptions=-Djava.library.path=C:/path/hadoop/bin pyspark-shell"
```

Output laporan ada di `analitik-uji-klinis-vaksin/data/output/`: `metrics_5v.json`, `quality_report.json`, `analytics_summary.json`, `run_timings.json`, `executed_queries.sql`, dan `query_results/Q1` sampai `Q5`.

## Cara menjalankan di AWS

Siapkan variabel lingkungan `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, dan `AWS_SESSION_TOKEN` (jika memakai STS). Jangan menulis kredensial ke dalam kode atau notebook.

```powershell
$base = "analitik-uji-klinis-vaksin/src"
python $base/aws_helper.py --region ap-southeast-3 --bucket vaccine-trial-analytics setup
python $base/aws_helper.py --region ap-southeast-3 --bucket vaccine-trial-analytics upload
python $base/aws_helper.py --region ap-southeast-3 --bucket vaccine-trial-analytics verify
python $base/aws_helper.py --region ap-southeast-3 --bucket vaccine-trial-analytics query
```

Perintah `query` menulis `evidence/athena_run_log.json` berisi status, `Data scanned`, dan waktu eksekusi tiap pernyataan. Helper mengganti placeholder bucket di `sql/athena_setup.sql` otomatis; jika menjalankan SQL manual, ganti `REPLACE-WITH-YOUR-BUCKET` dengan nama bucket Anda.

Untuk Colab, buka `notebooks/pipeline_analitik_vaksin.ipynb`, simpan kredensial di Colab Secrets, lalu ubah `BUCKET` dan `REGION` sesuai akun. Notebook mengenerate dataset, mengunggahnya, menjalankan pipeline dengan input/output S3, lalu menjalankan kueri Athena.

## Catatan

- `raw/` berisi CSV sintetis; `output/` berisi Parquet terpartisi `(country, hospital_id)`.
- S3 memakai Block Public Access, enkripsi AES256, dan versioning.
- GCP dan Azure hanya dianalisis dari dokumentasi resmi, bukan hasil eksekusi. Jira dipakai untuk manajemen proyek, bukan sebagai platform pembanding.
- Setelah demo, nonaktifkan Access Key IAM yang dipakai.
