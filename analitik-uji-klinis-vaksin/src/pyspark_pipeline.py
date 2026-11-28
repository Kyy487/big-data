import argparse
import json
import math
import os
import time
from datetime import datetime, timezone
from pathlib import Path

from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import StringType, StructField, StructType

from queries import QUERIES, TABLE_DDL

SALT = "vaccine-trial-2026"
BASE_DIR = Path(__file__).resolve().parents[1]
COLUMNS = [
    "patient_id_raw", "patient_pseudo_id", "hospital_id", "country", "age", "sex",
    "vaccine_type", "dose_number", "trial_arm", "vaccination_date", "infected_post_vax",
    "adverse_event_severity", "lab_result", "clinical_notes",
]
SCHEMA = StructType([StructField(column, StringType(), True) for column in COLUMNS])


def write_json(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


def build_spark(input_path, output_path, master=None, shuffle_partitions=8):
    builder = (
        SparkSession.builder.appName("Vaccine-Trial-5V-Analytics")
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.sql.shuffle.partitions", str(shuffle_partitions))
    )
    if master:
        builder = builder.master(master)
    if str(input_path).startswith("s3://") or str(output_path).startswith("s3://"):
        builder = builder.config("spark.jars.packages", "org.apache.hadoop:hadoop-aws:3.5.0")
        builder = builder.config("spark.hadoop.fs.s3a.impl", "org.apache.hadoop.fs.s3a.S3AFileSystem")
        for env_name, hadoop_name in (
            ("AWS_ACCESS_KEY_ID", "access.key"),
            ("AWS_SECRET_ACCESS_KEY", "secret.key"),
            ("AWS_SESSION_TOKEN", "session.token"),
        ):
            value = os.environ.get(env_name)
            if value:
                builder = builder.config(f"spark.hadoop.fs.s3a.{hadoop_name}", value)
    return builder.getOrCreate()


def hadoop_uri(spark, path):
    text = str(path)
    if text.startswith(("s3://", "file:")):
        return text
    return Path(text).resolve().as_uri()


def path_summary(spark, path):
    jvm = spark._jvm
    uri = hadoop_uri(spark, path)
    hpath = jvm.org.apache.hadoop.fs.Path(uri)
    fs = hpath.getFileSystem(spark._jsc.hadoopConfiguration())
    if not fs.exists(hpath):
        return {"bytes": 0, "files": 0}
    summary = fs.getContentSummary(hpath)
    if str(path).startswith("s3://") and fs.isDirectory(hpath):
        matches = fs.globStatus(jvm.org.apache.hadoop.fs.Path(uri.rstrip("/") + "/**/*.parquet"))
        files = len(matches) if matches else 0
    elif Path(str(path)).is_dir():
        files = len(list(Path(str(path)).rglob("*.parquet")))
    else:
        files = int(summary.getFileCount())
    return {"bytes": int(summary.getLength()), "files": files}


def ve_from_risk(risk_v, n_v, risk_p, n_p):
    ratio = risk_v / risk_p
    ve = (1 - ratio) * 100
    se_log = math.sqrt((1 - risk_v) / (risk_v * n_v) + (1 - risk_p) / (risk_p * n_p))
    low = (1 - math.exp(math.log(ratio) + 1.96 * se_log)) * 100
    high = (1 - math.exp(math.log(ratio) - 1.96 * se_log)) * 100
    return {
        "risk_vaccine": round(risk_v, 6),
        "risk_placebo": round(risk_p, 6),
        "relative_risk": round(ratio, 6),
        "ve_percent": round(ve, 2),
        "ci95_low_percent": round(low, 2),
        "ci95_high_percent": round(high, 2),
        "method": "Wald CI on log relative risk; synthetic data, not clinical evidence",
    }


def run(args):
    started = time.time()
    reports_dir = Path(args.reports_dir)
    spark = build_spark(
        args.input,
        args.output,
        master=args.master,
        shuffle_partitions=args.shuffle_partitions,
    )

    try:
        t0 = time.time()
        raw = (
            spark.read.option("header", "true").option("escape", '"')
            .schema(SCHEMA).csv(str(args.input)).cache()
        )
        raw_rows = raw.count()
        ingest_seconds = round(time.time() - t0, 2)

        age_number = F.col("age").cast("int")
        age_valid = age_number.isNotNull() & (age_number >= 0) & (age_number <= 120)
        age_group = (
            F.when(~age_valid, F.lit("invalid"))
            .when(age_number < 30, F.lit("18-29"))
            .when(age_number < 45, F.lit("30-44"))
            .when(age_number < 60, F.lit("45-59"))
            .otherwise(F.lit("60+"))
        )
        date_text = F.col("vaccination_date")
        parsed_date = F.coalesce(
            F.try_to_date(date_text, "yyyy/MM/dd"),
            F.try_to_date(date_text, "dd.MM.yyyy"),
            F.try_to_date(date_text, "yyyy-MM-dd"),
            F.when(F.col("country") == "US", F.try_to_date(date_text, "MM/dd/yyyy"))
            .otherwise(F.try_to_date(date_text, "dd/MM/yyyy")),
        )
        severity_normalized = F.lower(F.trim(F.coalesce(F.col("adverse_event_severity"), F.lit(""))))
        sex_normalized = F.upper(F.trim(F.coalesce(F.col("sex"), F.lit(""))))
        lab_number = F.col("lab_result").cast("double")
        symptom = F.get_json_object(F.col("clinical_notes"), "$.symptom")
        duration = F.get_json_object(F.col("clinical_notes"), "$.duration_days").cast("int")
        expected_hash = F.sha2(F.concat(F.lit(SALT), F.col("patient_id_raw")), 256)

        normalized = raw.withColumns(
            {
                "age_number": age_number,
                "age_valid": age_valid,
                "age_group": age_group,
                "vaccination_date_clean": parsed_date,
                "severity_normalized": severity_normalized,
                "sex_normalized": sex_normalized,
                "lab_number": lab_number,
                "symptom": symptom,
                "duration_days": duration,
            }
        ).cache()

        stats = normalized.agg(
            F.sum(F.when(~age_valid, 1).otherwise(0)).alias("invalid_age"),
            F.sum(F.when(parsed_date.isNull(), 1).otherwise(0)).alias("invalid_date"),
            F.sum(F.when(lab_number.isNull(), 1).otherwise(0)).alias("empty_lab"),
            F.sum(F.when(severity_normalized == "", 1).otherwise(0)).alias("empty_severity"),
            F.sum(F.when(sex_normalized == "", 1).otherwise(0)).alias("empty_sex"),
            F.sum(
                F.when(
                    F.col("adverse_event_severity").isNotNull()
                    & (F.col("adverse_event_severity") != severity_normalized),
                    1,
                ).otherwise(0)
            ).alias("nonstandard_severity"),
            F.sum(F.when(symptom.isNull(), 1).otherwise(0)).alias("json_parse_failed"),
            F.sum(F.when(expected_hash != F.col("patient_pseudo_id"), 1).otherwise(0)).alias("hash_mismatch"),
        ).first().asDict()

        t1 = time.time()
        key_columns = ["patient_pseudo_id", "vaccination_date_clean", "dose_number"]
        rows_after_dedup = normalized.dropDuplicates(key_columns).count()
        duplicates_removed = raw_rows - rows_after_dedup

        mean_row = normalized.agg(F.avg("lab_number").alias("mean_lab")).first()
        mean_lab = mean_row["mean_lab"] if mean_row["mean_lab"] is not None else 0.0

        cleaned = (
            normalized.filter(age_valid)
            .filter(parsed_date.isNotNull())
            .dropDuplicates(key_columns)
            .withColumns(
                {
                    "adverse_event_severity": F.when(severity_normalized == "", F.lit("none"))
                    .when(severity_normalized.isin("none", "mild", "moderate", "severe"), severity_normalized)
                    .otherwise(F.lit("unknown")),
                    "sex": F.when(sex_normalized == "", F.lit("unknown")).otherwise(sex_normalized),
                    "lab_result": F.coalesce(lab_number, F.lit(mean_lab)),
                    "vaccination_date": F.date_format(parsed_date, "yyyy-MM-dd"),
                    "age": age_number,
                    "dose_number": F.col("dose_number").cast("int"),
                    "infected_post_vax": F.col("infected_post_vax").cast("int"),
                    "duration_days": F.coalesce(duration, F.lit(0)),
                    "symptom": F.coalesce(symptom, F.lit("unknown")),
                }
            )
            .drop(
                "patient_id_raw", "age_number", "age_valid", "severity_normalized",
                "sex_normalized", "lab_number", "vaccination_date_clean",
            )
            .cache()
        )
        final_columns = [
            "patient_pseudo_id", "age", "age_group", "sex", "vaccine_type", "dose_number",
            "trial_arm", "vaccination_date", "infected_post_vax", "adverse_event_severity",
            "lab_result", "symptom", "duration_days", "clinical_notes", "country", "hospital_id",
        ]
        cleaned = cleaned.select(*final_columns)
        clean_rows = cleaned.count()
        transform_seconds = round(time.time() - t1, 2)

        t2 = time.time()
        (
            cleaned.write.mode("overwrite")
            .partitionBy("country", "hospital_id")
            .parquet(str(args.output))
        )
        write_seconds = round(time.time() - t2, 2)

        output_summary = path_summary(spark, args.output)
        input_summary = path_summary(spark, args.input)
        csv_bytes = input_summary["bytes"] if input_summary["bytes"] else int(
            json.loads((BASE_DIR / "data" / "raw" / "dataset_manifest.json").read_text(encoding="utf-8"))["anomalies"]["csv_bytes"]
        )
        parquet_bytes = output_summary["bytes"]
        savings = round(100 * (1 - parquet_bytes / csv_bytes), 2) if csv_bytes else 0.0

        date_pattern = (
            F.when(date_text.rlike("^\\d{4}/\\d{2}/\\d{2}$"), F.lit("YYYY/MM/DD (JP)"))
            .when(date_text.rlike("^\\d{2}\\.\\d{2}\\.\\d{4}$"), F.lit("DD.MM.YYYY (DE)"))
            .when(date_text.rlike("^\\d{2}/\\d{2}/\\d{4}$"), F.lit("DD/MM or MM/DD (ID, FR, US)"))
            .when(date_text.rlike("^\\d{4}-\\d{2}-\\d{2}$"), F.lit("YYYY-MM-DD"))
            .otherwise(F.lit("invalid/other"))
        )
        format_counts = {
            row["pattern"]: int(row["count"])
            for row in normalized.groupBy(date_pattern.alias("pattern")).count().collect()
        }

        quality_report = {
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "raw_rows": raw_rows,
            "detected": {
                "invalid_age": int(stats["invalid_age"] or 0),
                "invalid_date": int(stats["invalid_date"] or 0),
                "duplicate_keys": duplicates_removed,
                "empty_lab_result": int(stats["empty_lab"] or 0),
                "empty_severity": int(stats["empty_severity"] or 0),
                "empty_sex": int(stats["empty_sex"] or 0),
                "nonstandard_severity": int(stats["nonstandard_severity"] or 0),
                "json_parse_failed": int(stats["json_parse_failed"] or 0),
                "privacy_hash_mismatch": int(stats["hash_mismatch"] or 0),
            },
            "actions": {
                "invalid_age_dropped": int(stats["invalid_age"] or 0),
                "invalid_date_dropped": int(stats["invalid_date"] or 0),
                "duplicates_removed": duplicates_removed,
                "lab_result_imputed_with_mean": int(stats["empty_lab"] or 0),
                "empty_severity_set_to_none": int(stats["empty_severity"] or 0),
                "empty_sex_set_to_unknown": int(stats["empty_sex"] or 0),
                "severity_standardized": int(stats["nonstandard_severity"] or 0),
                "pii_column_removed": "patient_id_raw",
            },
            "clean_rows": clean_rows,
            "pass_rate_percent": round(100 * clean_rows / raw_rows, 2),
            "quality_score_percent": round(100 * (1 - (int(stats["invalid_age"] or 0) + int(stats["invalid_date"] or 0) + duplicates_removed) / raw_rows), 2),
        }
        write_json(reports_dir / "quality_report.json", quality_report)

        cleaned.createOrReplaceTempView("trials_clean")
        query_results = {}
        query_timings = {}
        for name, sql in QUERIES.items():
            t3 = time.time()
            result = spark.sql(sql)
            rows = [row.asDict() for row in result.collect()]
            query_timings[name] = round(time.time() - t3, 3)
            query_results[name] = rows
            (
                result.coalesce(1).write.mode("overwrite").option("header", "true")
                .csv(str(reports_dir / "query_results" / name))
            )

        risk_rows = {row["vaccine_type"]: row for row in query_results["Q2"]}
        placebo = risk_rows["Placebo"]
        efficacy = {
            vaccine: ve_from_risk(
                float(row["risk"]), int(row["n"]), float(placebo["risk"]), int(placebo["n"])
            )
            for vaccine, row in risk_rows.items()
            if vaccine != "Placebo"
        }
        analytics_summary = {
            "vaccine_efficacy": efficacy,
            "top_three_hospitals_severe_ratio": query_results["Q5"],
            "note": "Data are synthetic; results demonstrate the pipeline only, not clinical effectiveness.",
        }
        write_json(reports_dir / "analytics_summary.json", analytics_summary)

        total_seconds = round(time.time() - started, 2)
        partition_count = cleaned.select("country", "hospital_id").distinct().count()
        metrics = {
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "Volume": {
                "raw_rows": raw_rows,
                "clean_rows": clean_rows,
                "csv_bytes": csv_bytes,
                "parquet_bytes": parquet_bytes,
                "storage_saving_percent": savings,
                "partitions": int(partition_count),
                "parquet_files": output_summary["files"],
            },
            "Velocity": {
                "ingest_seconds": ingest_seconds,
                "transform_seconds": transform_seconds,
                "parquet_write_seconds": write_seconds,
                "query_seconds": query_timings,
                "total_pipeline_seconds": total_seconds,
                "throughput_rows_per_second": round(raw_rows / total_seconds, 1),
                "note": "Athena execution time and Data scanned must be captured from the AWS console.",
            },
            "Variety": {
                "schemas": {"raw_columns": len(COLUMNS), "clean_columns": len(final_columns)},
                "date_formats_detected": format_counts,
                "date_formats_supported": [
                    "dd/MM/yyyy", "MM/dd/yyyy", "dd.MM.yyyy", "yyyy/MM/dd", "yyyy-MM-dd"
                ],
                "json_fields_extracted": ["symptom", "duration_days", "reported_by"],
                "standardized_fields": ["adverse_event_severity", "sex", "age_group"],
            },
            "Veracity": {
                "anomalies_detected": quality_report["detected"],
                "rows_passed_percent": quality_report["pass_rate_percent"],
                "quality_score_percent": quality_report["quality_score_percent"],
            },
            "Value": {
                "queries_executed": list(QUERIES.keys()),
                "vaccine_efficacy_percent": {
                    key: value["ve_percent"] for key, value in efficacy.items()
                },
                "top_three_hospitals_severe_ratio": query_results["Q5"],
            },
        }
        write_json(reports_dir / "metrics_5v.json", metrics)
        write_json(
            reports_dir / "run_timings.json",
            {
                "ingest_seconds": ingest_seconds,
                "transform_seconds": transform_seconds,
                "write_seconds": write_seconds,
                "query_seconds": query_timings,
                "total_seconds": total_seconds,
            },
        )
        (reports_dir / "executed_queries.sql").write_text(
            TABLE_DDL + "\n" + "\n".join(QUERIES.values()), encoding="utf-8"
        )
        print(json.dumps(metrics, indent=2, ensure_ascii=False))
    finally:
        spark.stop()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default=str(BASE_DIR / "data" / "raw" / "vaccine_trials_seed42.csv"))
    parser.add_argument("--output", default=str(BASE_DIR / "data" / "output"))
    parser.add_argument("--reports-dir", default=str(BASE_DIR / "data" / "output"))
    parser.add_argument("--master", default=None, help="Contoh: local[2] untuk laptop 4 GB")
    parser.add_argument("--shuffle-partitions", type=int, default=8)
    run(parser.parse_args())
