import argparse
import hashlib
import json
import time
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 42
DEFAULT_ROWS = 500_000
SALT = "vaccine-trial-2026"
BASE_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = BASE_DIR / "data" / "raw"

HOSPITAL_IDS = np.array(["H01", "H02", "H03", "H04", "H05", "H06", "H07", "H08", "H09"])
COUNTRIES = np.array([
    "Indonesia", "Indonesia", "Germany", "Germany", "France",
    "Japan", "Japan", "US", "US",
])
HOSPITAL_WEIGHTS = np.array([0.12, 0.11, 0.11, 0.10, 0.13, 0.10, 0.09, 0.12, 0.12])
DATE_FORMATS = {
    "Indonesia": "%d/%m/%Y",
    "Germany": "%d.%m.%Y",
    "France": "%d/%m/%Y",
    "Japan": "%Y/%m/%d",
    "US": "%m/%d/%Y",
}
INVALID_DATES = np.array([
    "31/02/2024", "2024-13-45", "not-a-date", "32.01.2024", "00/00/2024", "2024/99/99",
])
SEVERITY_LEVELS = np.array(["none", "mild", "moderate", "severe"])
SEVERITY_VACCINE = [0.84, 0.10, 0.045, 0.015]
SEVERITY_PLACEBO = [0.88, 0.08, 0.03, 0.01]
SEVERITY_VARIANTS = np.array(["SEVERE", "Severe", "sEvErE", "MiLd", "MODERATE", "None", "none "])
SYMPTOMS = np.array(["fever", "headache", "fatigue", "nausea", "none"])
SYMPTOM_PROBS = [0.18, 0.15, 0.12, 0.08, 0.47]


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def generate(rows=DEFAULT_ROWS, raw_dir=None):
    n = rows
    raw_dir = Path(raw_dir) if raw_dir else RAW_DIR
    rng = np.random.default_rng(SEED)
    started = time.time()

    hospital_idx = rng.choice(len(HOSPITAL_IDS), size=n, p=HOSPITAL_WEIGHTS)
    hospital_id = HOSPITAL_IDS[hospital_idx]
    country = COUNTRIES[hospital_idx]

    patient_id_raw = np.array([f"NIK-{c}-{i:08d}" for i, c in enumerate(country)])
    patient_pseudo_id = np.array([
        hashlib.sha256((SALT + value).encode("utf-8")).hexdigest() for value in patient_id_raw
    ])

    age = rng.integers(18, 81, size=n)
    invalid_age_idx = rng.choice(n, size=int(n * 0.03), replace=False)
    sign = rng.random(len(invalid_age_idx)) < 0.5
    age[invalid_age_idx] = np.where(
        sign,
        -rng.integers(1, 10, size=len(invalid_age_idx)),
        121 + rng.integers(0, 20, size=len(invalid_age_idx)),
    )

    sex = rng.choice(np.array(["M", "F"]), size=n)
    vaccine_type = rng.choice(
        np.array(["VAX-A", "VAX-B", "Placebo"]), size=n, p=[0.4, 0.4, 0.2]
    )
    trial_arm = np.where(vaccine_type == "Placebo", "placebo", "vaccine")
    dose_number = rng.choice(np.array([1, 2]), size=n, p=[0.6, 0.4])

    base_risk = np.select(
        [vaccine_type == "Placebo", vaccine_type == "VAX-A", vaccine_type == "VAX-B"],
        [0.12, 0.04, 0.06],
        default=0.12,
    )
    age_factor = np.clip(1 + (np.clip(age, 18, 80) - 40) / 400, 0.85, 1.25)
    risk = np.clip(base_risk * age_factor, 0.001, 0.5)
    infected_post_vax = (rng.random(n) < risk).astype(int)

    severity = np.empty(n, dtype=object)
    for arm, probabilities in (("vaccine", SEVERITY_VACCINE), ("placebo", SEVERITY_PLACEBO)):
        idx = np.flatnonzero(trial_arm == arm)
        severity[idx] = rng.choice(SEVERITY_LEVELS, size=len(idx), p=probabilities)

    lab_result = np.where(
        trial_arm == "vaccine", rng.normal(45, 8, n), rng.normal(20, 7, n)
    )

    base_dates = pd.Timestamp("2024-01-01") + pd.to_timedelta(
        rng.integers(0, 366, size=n), unit="D"
    )
    vaccination_date = np.empty(n, dtype=object)
    for value, fmt in DATE_FORMATS.items():
        idx = np.flatnonzero(country == value)
        vaccination_date[idx] = base_dates[idx].strftime(fmt)
    invalid_date_idx = rng.choice(n, size=int(n * 0.02), replace=False)
    vaccination_date[invalid_date_idx] = rng.choice(
        INVALID_DATES, size=len(invalid_date_idx)
    )

    symptom = rng.choice(SYMPTOMS, size=n, p=SYMPTOM_PROBS)
    duration_days = rng.integers(0, 8, size=n)
    clinical_notes = np.array([
        f'{{"symptom":"{s}","duration_days":{d},"reported_by":"{h}"}}'
        for s, d, h in zip(symptom, duration_days, hospital_id)
    ])

    data = {
        "patient_id_raw": patient_id_raw,
        "patient_pseudo_id": patient_pseudo_id,
        "hospital_id": hospital_id,
        "country": country,
        "age": age.astype(str),
        "sex": sex,
        "vaccine_type": vaccine_type,
        "dose_number": dose_number.astype(str),
        "trial_arm": trial_arm,
        "vaccination_date": vaccination_date,
        "infected_post_vax": infected_post_vax.astype(str),
        "adverse_event_severity": severity,
        "lab_result": np.char.mod("%.3f", lab_result),
        "clinical_notes": clinical_notes,
    }

    duplicate_target = rng.choice(n, size=int(n * 0.01), replace=False)
    duplicate_source = rng.choice(n, size=len(duplicate_target), replace=True)
    for values in data.values():
        values[duplicate_target] = values[duplicate_source]

    for column, fraction in (
        ("lab_result", 0.007),
        ("adverse_event_severity", 0.007),
        ("sex", 0.006),
    ):
        idx = rng.choice(n, size=int(n * fraction), replace=False)
        data[column][idx] = ""

    casing_idx = rng.choice(n, size=int(n * 0.03), replace=False)
    casing_values = rng.choice(SEVERITY_VARIANTS, size=len(casing_idx))
    keep = data["adverse_event_severity"][casing_idx] != ""
    data["adverse_event_severity"][casing_idx[keep]] = casing_values[keep]

    frame = pd.DataFrame(data)
    raw_dir.mkdir(parents=True, exist_ok=True)
    csv_path = raw_dir / "vaccine_trials_seed42.csv"
    frame.to_csv(csv_path, index=False)

    age_values = pd.to_numeric(frame["age"], errors="coerce")
    severity_values = frame["adverse_event_severity"]
    observed = {
        "rows": int(len(frame)),
        "hospitals": int(frame["hospital_id"].nunique()),
        "countries": int(frame["country"].nunique()),
        "invalid_age_rows": int(((age_values < 0) | (age_values > 120)).sum()),
        "invalid_date_rows": int(np.isin(frame["vaccination_date"], INVALID_DATES).sum()),
        "duplicate_key_rows": int(
            frame.duplicated(
                subset=["patient_pseudo_id", "vaccination_date", "dose_number"]
            ).sum()
        ),
        "empty_lab_result": int((frame["lab_result"] == "").sum()),
        "empty_severity": int((severity_values == "").sum()),
        "empty_sex": int((frame["sex"] == "").sum()),
        "nonstandard_severity": int(
            (severity_values[severity_values != ""] != severity_values[severity_values != ""].str.strip().str.lower()).sum()
        ),
        "sha256": sha256_file(csv_path),
        "csv_bytes": int(csv_path.stat().st_size),
        "generation_seconds": round(time.time() - started, 2),
    }
    manifest = {
        "seed": SEED,
        "rows": n,
        "salt_scope": "synthetic data only; do not reuse for patient data",
        "hospital_country_map": dict(zip(HOSPITAL_IDS.tolist(), COUNTRIES.tolist())),
        "date_formats": DATE_FORMATS,
        "anomalies": observed,
        "columns": list(frame.columns),
    }
    (raw_dir / "dataset_manifest.json").write_text(
        json.dumps(manifest, indent=2), encoding="utf-8"
    )
    (raw_dir / "checksums.sha256").write_text(
        f"{observed['sha256']}  {csv_path.name}\n", encoding="utf-8"
    )
    print(json.dumps(observed, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate synthetic vaccine trial CSV")
    parser.add_argument("--rows", type=int, default=DEFAULT_ROWS)
    parser.add_argument("--output-dir", default=None)
    args = parser.parse_args()
    generate(rows=args.rows, raw_dir=args.output_dir)
