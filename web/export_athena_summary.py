import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

WEB_DIR = Path(__file__).resolve().parent
REPO_DIR = WEB_DIR.parent
DEFAULT_SUMMARY = WEB_DIR / "public" / "data" / "summary.json"
DEFAULT_LOG = REPO_DIR / "analitik-uji-klinis-vaksin" / "evidence" / "athena_run_log.json"
QUERY_STATEMENTS = {"Q1": 4, "Q2": 5, "Q3": 6, "Q4": 7, "Q5": 8}
VE_STATEMENT = 9
HOSPITAL_FIELDS = {"n": int, "severe_events": int, "severe_ratio": float}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path, payload):
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def find_entry(entries, number):
    for entry in entries:
        if entry.get("statement") == number:
            return entry
    raise SystemExit(f"statement {number} tidak ditemukan di log Athena")


def statement_rows(entries, number):
    entry = find_entry(entries, number)
    if entry.get("status") != "SUCCEEDED":
        raise SystemExit(f"statement {number} berstatus {entry.get('status')}")
    return entry.get("rows", [])


def numeric_rows(rows, fields):
    converted = []
    for row in rows:
        item = dict(row)
        for field, caster in fields.items():
            if field in item and item[field] is not None:
                item[field] = caster(item[field])
        converted.append(item)
    return converted


def refresh(summary_path, log_path, region, bucket):
    entries = read_json(log_path)
    failed = [entry.get("statement") for entry in entries if entry.get("status") != "SUCCEEDED"]
    if failed:
        raise SystemExit(f"statement gagal: {failed}")

    summary = read_json(summary_path)
    queries = {name: statement_rows(entries, number) for name, number in QUERY_STATEMENTS.items()}
    ve_rows = statement_rows(entries, VE_STATEMENT)
    hospitals = numeric_rows(statement_rows(entries, QUERY_STATEMENTS["Q5"]), HOSPITAL_FIELDS)

    ve_by_arm = {row["vaccine_type"]: float(row["ve_percent"]) for row in ve_rows}
    efficacy = summary.get("vaccineEfficacy", [])
    for item in efficacy:
        arm = item.get("arm")
        if arm in ve_by_arm:
            item["ve_percent"] = round(ve_by_arm[arm], 2)

    summary["queries"] = queries
    summary["hospitals"] = hospitals
    summary.setdefault("value", {})["vaccine_efficacy_percent"] = {
        item["arm"]: item["ve_percent"] for item in efficacy if "arm" in item
    }
    summary["value"]["top_three_hospitals_severe_ratio"] = hospitals

    velocity = summary.setdefault("velocity", {})
    velocity["spark_query_seconds"] = dict(velocity.get("query_seconds", {}))
    velocity["query_seconds"] = {
        name: round(find_entry(entries, number).get("engine_execution_ms") / 1000, 3)
        for name, number in QUERY_STATEMENTS.items()
    }
    selected = set(QUERY_STATEMENTS.values()) | {VE_STATEMENT}
    velocity["athena"] = [
        {
            "statement": entry.get("statement"),
            "query_id": entry.get("query_id"),
            "data_scanned_bytes": entry.get("data_scanned_bytes"),
            "engine_execution_ms": entry.get("engine_execution_ms"),
            "total_execution_ms": entry.get("total_execution_ms"),
        }
        for entry in entries
        if entry.get("statement") in selected
    ]
    velocity["note"] = "Waktu kueri dari Athena; waktu Spark lokal ada di spark_query_seconds."

    summary["athenaRefreshedAtUtc"] = datetime.now(timezone.utc).isoformat()
    summary["athenaRegion"] = region
    summary["athenaBucket"] = bucket
    summary["athenaSource"] = "evidence/athena_run_log.json"

    write_json(summary_path, summary)
    print(f"updated {summary_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Refresh dashboard JSON dari hasil Athena")
    parser.add_argument("--summary", default=str(DEFAULT_SUMMARY))
    parser.add_argument("--athena-log", default=str(DEFAULT_LOG))
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--bucket", default="ifb451-vaccine-analytics-syd")
    args = parser.parse_args()
    refresh(Path(args.summary), Path(args.athena_log), args.region, args.bucket)
