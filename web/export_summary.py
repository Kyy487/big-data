import argparse
import csv as csv_module
import json
import random
from datetime import datetime
from pathlib import Path

import pandas as pd

WEB_DIR = Path(__file__).resolve().parent
REPO_DIR = WEB_DIR.parent
DEFAULT_REPORTS = REPO_DIR / "analitik-uji-klinis-vaksin" / "data" / "output"
DEFAULT_CONTRACT = WEB_DIR / "data_contract.json"
DEFAULT_OUTPUT = WEB_DIR / "public" / "data" / "summary.json"
DEFAULT_RECORDS = WEB_DIR / "public" / "data" / "records.json"
QUERIES = ["Q1", "Q2", "Q3", "Q4", "Q5"]
DATE_FORMATS = {
    "Indonesia": "%d/%m/%Y",
    "Germany": "%d.%m.%Y",
    "France": "%d/%m/%Y",
    "Japan": "%Y/%m/%d",
    "US": "%m/%d/%Y",
}
VALID_SEVERITY = {"none", "mild", "moderate", "severe"}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_query_csv(query_dir):
    rows = []
    for part in sorted(query_dir.glob("part-*.csv")):
        with part.open(newline="", encoding="utf-8") as handle:
            rows.extend(csv_module.DictReader(handle))
    return rows


def age_group(value):
    try:
        age = int(value)
    except (TypeError, ValueError):
        return "unknown"
    if age < 18 or age > 120:
        return "unknown"
    for upper, label in ((30, "18-29"), (40, "30-39"), (50, "40-49"), (60, "50-59"), (70, "60-69")):
        if age < upper:
            return label
    return "70+"


def normalize_row(row):
    country = row.get("country") or "Unknown"
    raw_date = row.get("vaccination_date") or ""
    date_format = DATE_FORMATS.get(country)
    iso_date = None
    if date_format:
        try:
            iso_date = datetime.strptime(raw_date, date_format).date().isoformat()
        except ValueError:
            iso_date = None

    severity = (row.get("adverse_event_severity") or "").strip().lower()
    if severity not in VALID_SEVERITY:
        severity = "none" if not severity else "other"

    try:
        notes = json.loads(row.get("clinical_notes") or "{}")
    except json.JSONDecodeError:
        notes = {}

    try:
        dose = int(row.get("dose_number") or 0)
    except ValueError:
        dose = 0

    try:
        infected = int(row.get("infected_post_vax") or 0)
    except ValueError:
        infected = 0

    try:
        duration = int(notes.get("duration_days") or 0)
    except (TypeError, ValueError):
        duration = 0

    return {
        "country": country,
        "hospitalId": row.get("hospital_id") or "unknown",
        "vaccinationDate": iso_date,
        "ageGroup": age_group(row.get("age")),
        "sex": {"M": "male", "F": "female"}.get((row.get("sex") or "").strip().upper(), "unknown"),
        "vaccineType": row.get("vaccine_type") or "unknown",
        "doseNumber": dose,
        "infected": infected,
        "severity": severity,
        "symptom": str(notes.get("symptom") or "none").strip().lower(),
        "durationDays": duration,
    }


def sample_records(source, columns, max_records, seed):
    if not source.exists():
        return []

    rng = random.Random(seed)
    reservoir = []
    seen = 0
    for chunk in pd.read_csv(
        source,
        usecols=columns,
        dtype=str,
        keep_default_na=False,
        chunksize=100_000,
    ):
        for raw in chunk.to_dict("records"):
            seen += 1
            if len(reservoir) < max_records:
                reservoir.append(normalize_row(raw))
            else:
                index = rng.randrange(seen)
                if index < max_records:
                    reservoir[index] = normalize_row(raw)

    reservoir.sort(key=lambda item: (item["country"], item["hospitalId"], item["vaccinationDate"] or ""))
    return reservoir


def build_summary(reports_dir, contract, record_count, records_available):
    metrics = read_json(reports_dir / "metrics_5v.json")
    analytics = read_json(reports_dir / "analytics_summary.json")
    quality = read_json(reports_dir / "quality_report.json")

    return {
        "generatedAtUtc": metrics["generated_at_utc"],
        "disclaimer": "Data bersifat sintetis. Angka di sini menunjukkan pipeline berjalan, bukan kesimpulan klinis.",
        "contract": {
            "version": contract["version"],
            "description": contract["description"],
            "facets": contract["facets"],
            "pageSize": contract["pageSize"],
            "maxRecords": contract["maxRecords"],
            "sampleSeed": contract["sampleSeed"],
            "sampledRecords": record_count,
            "outputFields": contract["outputFields"],
            "excludedColumns": contract["excludedColumns"],
            "recordsAvailable": records_available,
        },
        "volume": metrics["Volume"],
        "velocity": metrics["Velocity"],
        "variety": metrics["Variety"],
        "veracity": metrics["Veracity"],
        "value": metrics["Value"],
        "vaccineEfficacy": [
            {"arm": arm, **details}
            for arm, details in analytics["vaccine_efficacy"].items()
        ],
        "hospitals": analytics["top_three_hospitals_severe_ratio"],
        "quality": quality,
        "queries": {
            query: read_query_csv(reports_dir / "query_results" / query)
            for query in QUERIES
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export curated reports and records for the React dashboard")
    parser.add_argument("--reports-dir", default=str(DEFAULT_REPORTS))
    parser.add_argument("--contract", default=str(DEFAULT_CONTRACT))
    parser.add_argument("--output", default=str(DEFAULT_OUTPUT))
    parser.add_argument("--records-output", default=str(DEFAULT_RECORDS))
    args = parser.parse_args()

    contract = read_json(Path(args.contract))
    source = (WEB_DIR / contract["source"]).resolve()
    rows = sample_records(
        source,
        contract["allowedColumns"],
        contract["maxRecords"],
        contract["sampleSeed"],
    )

    records_output = Path(args.records_output)
    records_output.parent.mkdir(parents=True, exist_ok=True)
    records_output.write_text(
        json.dumps(
            {
                "meta": {
                    "version": contract["version"],
                    "source": contract["source"],
                    "sampledRecords": len(rows),
                    "maxRecords": contract["maxRecords"],
                    "sampleSeed": contract["sampleSeed"],
                    "excludedColumns": contract["excludedColumns"],
                    "outputFields": contract["outputFields"],
                },
                "rows": rows,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(
            build_summary(Path(args.reports_dir), contract, len(rows), source.exists()),
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"wrote {output} and {records_output} ({len(rows)} records)")
