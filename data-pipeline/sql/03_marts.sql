-- Marts layer: exactly the shapes the app needs; build_all.py exports each to src/data/*.json.
create schema if not exists marts;

-- Job Bank hourly wages for the role categories the app offers (seeds/role_categories.csv).
create or replace table marts.jobbank_wages as
select
  r.role_category, r.label as role_label, w.noc, w.noc_title, w.province,
  w.low_cents, w.median_cents, w.high_cents, w.reference_period
from clean.jobbank_wages w
join staging.role_categories r on r.noc = w.noc
where w.basis = 'hourly'
order by r.role_category, w.noc, w.province;

-- Latest quarter's average asking rent for every city and unit type.
create or replace table marts.rent_by_city as
select city, province, unit_type, quarter, monthly_cents, quality_flag
from clean.rent
where estimate = 'Average asking rent'
qualify quarter = max(quarter) over (partition by city, unit_type)
order by province, city, unit_type;

-- Latest academic year's average undergraduate tuition by province and field of study.
create or replace table marts.tuition_by_province_field as
select province, field_of_study, academic_year, annual_cents
from clean.tuition
qualify start_year = max(start_year) over (partition by province, field_of_study)
order by province, field_of_study;

-- Latest academic year's additional compulsory fees by province (undergraduate).
create or replace table marts.fees_by_province as
select province, academic_year, annual_cents
from clean.fees
qualify start_year = max(start_year) over (partition by province)
order by province;

create or replace table marts.school_pay as
select school_id, level, program, program_detail, work_term, industry, basis,
  low_cents, average_cents, high_cents, low_note, period, source_url
from clean.school_pay
order by school_id, level, program, industry nulls first, work_term nulls first;
