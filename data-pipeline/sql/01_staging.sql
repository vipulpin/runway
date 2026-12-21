-- Staging layer: raw source data loaded as-is, every column text. build_all.py fills these
-- tables (sources/*.py `load`) and the seeds/ CSVs right after this file runs.
create schema if not exists staging;

-- Hand-maintained lookups in seeds/ (replaced by build_all.py with the CSV contents).
create or replace table staging.role_categories (role_category varchar, label varchar, noc varchar);

create or replace table staging.jobbank_wages (
  noc varchar, noc_title varchar, prov varchar, er_code varchar, er_name varchar,
  low_wage varchar, median_wage varchar, high_wage varchar, annual_flag varchar,
  reference_period varchar, revision_date varchar
);

create or replace table staging.statcan_tuition (
  ref_date varchar, geo varchar, field_of_study varchar, value varchar, status varchar
);

create or replace table staging.statcan_fees (
  ref_date varchar, geo varchar, level_of_study varchar, value varchar, status varchar
);

create or replace table staging.statcan_rent (
  ref_date varchar, geo varchar, dguid varchar, unit_type varchar, estimate varchar,
  value varchar, status varchar
);

-- School pages are parsed in Python (sources/schools.py), so amounts arrive as cents already.
create or replace table staging.school_pay (
  school_id varchar, level varchar, program varchar, program_detail varchar, work_term integer,
  industry varchar, basis varchar, low_cents bigint, average_cents bigint, high_cents bigint,
  low_note varchar, period varchar, source_url varchar
);
