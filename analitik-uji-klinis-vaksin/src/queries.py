QUERIES = {
    "Q1": """
SELECT country, hospital_id, COUNT(*) AS patient_count
FROM trials_clean
GROUP BY country, hospital_id
ORDER BY country, hospital_id
""",
    "Q2": """
SELECT vaccine_type,
       COUNT(*) AS n,
       SUM(CAST(infected_post_vax AS DOUBLE)) AS infections,
       AVG(CAST(infected_post_vax AS DOUBLE)) AS risk
FROM trials_clean
GROUP BY vaccine_type
ORDER BY vaccine_type
""",
    "Q3": """
SELECT vaccine_type,
       age_group,
       COUNT(*) AS n,
       SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS severe_events,
       CAST(SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS DOUBLE) / COUNT(*) AS severe_ratio
FROM trials_clean
GROUP BY vaccine_type, age_group
ORDER BY vaccine_type, age_group
""",
    "Q4": """
SELECT trial_arm,
       COUNT(*) AS n,
       AVG(lab_result) AS avg_lab_result
FROM trials_clean
GROUP BY trial_arm
ORDER BY trial_arm
""",
    "Q5": """
SELECT hospital_id,
       country,
       COUNT(*) AS n,
       SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS severe_events,
       CAST(SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS DOUBLE) / COUNT(*) AS severe_ratio
FROM trials_clean
GROUP BY hospital_id, country
HAVING COUNT(*) >= 1000
ORDER BY severe_ratio DESC
LIMIT 3
""",
}

TABLE_DDL = """
CREATE EXTERNAL TABLE IF NOT EXISTS vaccine_db.trials_clean (
  patient_pseudo_id string,
  age int,
  age_group string,
  sex string,
  vaccine_type string,
  dose_number int,
  trial_arm string,
  vaccination_date date,
  infected_post_vax int,
  adverse_event_severity string,
  lab_result double,
  symptom string,
  duration_days int,
  clinical_notes string
)
PARTITIONED BY (country string, hospital_id string)
STORED AS PARQUET
LOCATION 's3://REPLACE-WITH-YOUR-BUCKET/output/';
"""
