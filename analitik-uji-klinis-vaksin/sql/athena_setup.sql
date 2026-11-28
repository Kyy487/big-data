CREATE DATABASE IF NOT EXISTS vaccine_db;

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

MSCK REPAIR TABLE vaccine_db.trials_clean;

SELECT country, hospital_id, COUNT(*) AS patient_count
FROM vaccine_db.trials_clean
GROUP BY country, hospital_id
ORDER BY country, hospital_id;

SELECT vaccine_type,
       COUNT(*) AS n,
       SUM(CAST(infected_post_vax AS DOUBLE)) AS infections,
       AVG(CAST(infected_post_vax AS DOUBLE)) AS risk
FROM vaccine_db.trials_clean
GROUP BY vaccine_type
ORDER BY vaccine_type;

SELECT vaccine_type,
       age_group,
       COUNT(*) AS n,
       SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS severe_events,
       CAST(SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS DOUBLE) / COUNT(*) AS severe_ratio
FROM vaccine_db.trials_clean
GROUP BY vaccine_type, age_group
ORDER BY vaccine_type, age_group;

SELECT trial_arm,
       COUNT(*) AS n,
       AVG(lab_result) AS avg_lab_result
FROM vaccine_db.trials_clean
GROUP BY trial_arm
ORDER BY trial_arm;

SELECT hospital_id,
       country,
       COUNT(*) AS n,
       SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS severe_events,
       CAST(SUM(CASE WHEN adverse_event_severity = 'severe' THEN 1 ELSE 0 END) AS DOUBLE) / COUNT(*) AS severe_ratio
FROM vaccine_db.trials_clean
GROUP BY hospital_id, country
HAVING COUNT(*) >= 1000
ORDER BY severe_ratio DESC
LIMIT 3;

WITH risks AS (
  SELECT vaccine_type, AVG(CAST(infected_post_vax AS DOUBLE)) AS risk
  FROM vaccine_db.trials_clean
  GROUP BY vaccine_type
)
SELECT v.vaccine_type,
       (1 - v.risk / p.risk) * 100 AS ve_percent
FROM risks v
CROSS JOIN risks p
WHERE p.vaccine_type = 'Placebo'
  AND v.vaccine_type <> 'Placebo'
ORDER BY v.vaccine_type;
