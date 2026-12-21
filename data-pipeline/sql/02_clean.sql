-- Clean layer: typed, consistent names and units. Money is integer cents; dollars from the
-- source are parsed as DECIMAL (never floating point) before converting.
create schema if not exists clean;

create or replace table clean.provinces as
select * from (values
  ('NL', 'Newfoundland and Labrador', '10'), ('PE', 'Prince Edward Island', '11'),
  ('NS', 'Nova Scotia', '12'), ('NB', 'New Brunswick', '13'), ('QC', 'Quebec', '24'),
  ('ON', 'Ontario', '35'), ('MB', 'Manitoba', '46'), ('SK', 'Saskatchewan', '47'),
  ('AB', 'Alberta', '48'), ('BC', 'British Columbia', '59'), ('YT', 'Yukon', '60'),
  ('NT', 'Northwest Territories', '61'), ('NU', 'Nunavut', '62')
) as t(code, name, sgc);

create or replace macro dollars_to_cents(text_value) as
  cast(round(try_cast(nullif(trim(text_value), '') as decimal(14, 2)) * 100) as bigint);

-- Job Bank: national (ER00) and province-level (ER10, ER35, ...) rows only.
create or replace table clean.jobbank_wages as
select
  replace(noc, 'NOC_', '') as noc,
  noc_title,
  case when prov = 'NAT' then 'CA' else prov end as province,
  case when annual_flag = '1' then 'annual' else 'hourly' end as basis,
  dollars_to_cents(low_wage) as low_cents,
  dollars_to_cents(median_wage) as median_cents,
  dollars_to_cents(high_wage) as high_cents,
  reference_period,
  revision_date
from staging.jobbank_wages
where regexp_full_match(er_code, 'ER[0-9]{2}')
  and dollars_to_cents(median_wage) is not null;

-- Tuition: academic year "2026/2027" -> start year 2026. Whole dollars per year.
create or replace table clean.tuition as
select
  cast(left(ref_date, 4) as integer) as start_year,
  ref_date as academic_year,
  coalesce(p.code, 'CA') as province,
  s.field_of_study,
  dollars_to_cents(s.value) as annual_cents
from staging.statcan_tuition s
left join clean.provinces p on p.name = s.geo
where dollars_to_cents(s.value) is not null
  and coalesce(s.status, '') not in ('..', 'x', 'F');

-- Additional compulsory fees, Canadian undergraduates. Whole dollars per year.
create or replace table clean.fees as
select
  cast(left(ref_date, 4) as integer) as start_year,
  ref_date as academic_year,
  coalesce(p.code, 'CA') as province,
  dollars_to_cents(s.value) as annual_cents
from staging.statcan_fees s
left join clean.provinces p on p.name = s.geo
where s.level_of_study = 'Canadian undergraduate'
  and dollars_to_cents(s.value) is not null
  and coalesce(s.status, '') not in ('..', 'x', 'F');

-- Rent: the province comes from the CMA code in the DGUID. 12-character DGUIDs end in the
-- 3-digit CMA code, whose first digit is the province (5xx = Ontario, 9xx = BC, ...). The two
-- parts of Ottawa - Gatineau use 14 characters with the province's 2-digit code before the CMA.
create or replace table clean.rent as
select
  s.ref_date as quarter,
  regexp_replace(s.geo, ', Census metropolitan area \(CMA\)$', '') as city,
  case
    when length(s.dguid) = 14 then (select code from clean.provinces where sgc = substr(s.dguid, 10, 2))
    else case substr(s.dguid, 10, 1)
      when '0' then 'NL' when '1' then 'PE' when '2' then 'NS' when '3' then 'NB'
      when '4' then 'QC' when '5' then 'ON' when '6' then 'MB' when '7' then 'SK'
      when '8' then 'AB' when '9' then 'BC'
    end
  end as province,
  s.unit_type,
  s.estimate,
  dollars_to_cents(s.value) as monthly_cents,
  nullif(s.status, '') as quality_flag
from staging.statcan_rent s
where coalesce(s.dguid, '') <> ''
  and dollars_to_cents(s.value) is not null
  and coalesce(s.status, '') not in ('..', 'x', 'F');

create or replace table clean.school_pay as
select * from staging.school_pay;
