import argparse
import hashlib
import json
import time
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]


def boto_client(name, region):
    try:
        import boto3
    except ImportError:
        raise SystemExit("boto3 diperlukan: pip install boto3")
    return boto3.client(name, region_name=region)


def setup(args):
    s3 = boto_client("s3", args.region)
    params = {"Bucket": args.bucket}
    if args.region != "us-east-1":
        params["CreateBucketConfiguration"] = {"LocationConstraint": args.region}
    try:
        s3.create_bucket(**params)
    except s3.exceptions.BucketAlreadyOwnedByYou:
        pass
    s3.put_public_access_block(
        Bucket=args.bucket,
        PublicAccessBlockConfiguration={
            "BlockPublicAcls": True,
            "IgnorePublicAcls": True,
            "BlockPublicPolicy": True,
            "RestrictPublicBuckets": True,
        },
    )
    s3.put_bucket_encryption(
        Bucket=args.bucket,
        ServerSideEncryptionConfiguration={
            "Rules": [{"ApplyServerSideEncryptionByDefault": {"SSEAlgorithm": "AES256"}}]
        },
    )
    s3.put_bucket_versioning(
        Bucket=args.bucket, VersioningConfiguration={"Status": "Enabled"}
    )
    print(json.dumps({"bucket": args.bucket, "region": args.region, "block_public_access": True, "encryption": "AES256", "versioning": True}, indent=2))


def upload(args):
    from boto3.s3.transfer import S3Transfer

    s3 = boto_client("s3", args.region)
    transfer = S3Transfer(s3)
    raw_dir = BASE_DIR / "data" / "raw"
    output_dir = BASE_DIR / "data" / "output"
    targets = []
    for name in ("vaccine_trials_seed42.csv", "dataset_manifest.json", "checksums.sha256"):
        path = raw_dir / name
        if path.exists():
            targets.append((path, f"raw/{name}"))
    for path in sorted(output_dir.rglob("*")):
        if path.is_file() and not path.name.startswith("._"):
            key = f"output/{path.relative_to(output_dir).as_posix()}"
            targets.append((path, key))
    for path, key in targets:
        transfer.upload_file(str(path), args.bucket, key)
        print(f"s3://{args.bucket}/{key}")
    print(json.dumps({"uploaded_files": len(targets)}, indent=2))


def verify(args):
    s3 = boto_client("s3", args.region)
    checksum_file = BASE_DIR / "data" / "raw" / "checksums.sha256"
    expected = checksum_file.read_text(encoding="utf-8").split()[0]
    body = s3.get_object(Bucket=args.bucket, Key="raw/vaccine_trials_seed42.csv")["Body"]
    digest = hashlib.sha256()
    for chunk in iter(lambda: body.read(1024 * 1024), b""):
        digest.update(chunk)
    actual = digest.hexdigest()
    print(json.dumps({"expected_sha256": expected, "remote_sha256": actual, "match": expected == actual}, indent=2))


def query(args):
    athena = boto_client("athena", args.region)
    sql = (
        Path(args.sql).read_text(encoding="utf-8")
        .replace("REPLACE-WITH-YOUR-BUCKET", args.bucket)
    )
    statements = [item.strip() for item in sql.split(";") if item.strip()]
    records = []
    for index, statement in enumerate(statements, start=1):
        response = athena.start_query_execution(
            QueryString=statement,
            ResultConfiguration={"OutputLocation": f"s3://{args.bucket}/athena-results/"},
        )
        query_id = response["QueryExecutionId"]
        while True:
            execution = athena.get_query_execution(QueryExecutionId=query_id)["QueryExecution"]
            status = execution["Status"]["State"]
            if status in ("SUCCEEDED", "FAILED", "CANCELLED"):
                break
            time.sleep(1)
        entry = {
            "statement": index,
            "query_id": query_id,
            "status": status,
            "sql": statement,
        }
        if status == "SUCCEEDED":
            stats = execution.get("Statistics", {})
            entry["data_scanned_bytes"] = stats.get("DataScannedInBytes")
            entry["engine_execution_ms"] = stats.get("EngineExecutionTimeInMillis")
            entry["total_execution_ms"] = stats.get("TotalExecutionTimeInMillis")
            result = athena.get_query_results(QueryExecutionId=query_id)["ResultSet"]["Rows"]
            if result:
                header = [cell.get("VarCharValue") for cell in result[0]["Data"]]
                entry["rows"] = [
                    dict(zip(header, [cell.get("VarCharValue") for cell in row["Data"]]))
                    for row in result[1:]
                ]
        else:
            entry["reason"] = execution["Status"].get("StateChangeReason")
        records.append(entry)
        print(f"[{index}/{len(statements)}] {status} {query_id}")
    evidence_dir = BASE_DIR / "evidence"
    evidence_dir.mkdir(parents=True, exist_ok=True)
    log_path = evidence_dir / "athena_run_log.json"
    log_path.write_text(json.dumps(records, indent=2), encoding="utf-8")
    print(log_path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--region", default="ap-southeast-3")
    parser.add_argument("--bucket", default="vaccine-trial-analytics")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("setup")
    sub.add_parser("upload")
    sub.add_parser("verify")
    query_parser = sub.add_parser("query")
    query_parser.add_argument("--sql", default=str(BASE_DIR / "sql" / "athena_setup.sql"))
    args = parser.parse_args()
    {"setup": setup, "upload": upload, "verify": verify, "query": query}[args.command](args)


if __name__ == "__main__":
    main()
