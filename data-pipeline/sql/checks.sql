-- Data checks. Each starts with `-- check: <name>` and selects the BAD rows.
-- Zero rows returned = pass. build_all.py fails if any check returns rows.

-- check: layer_schemas_exist
select expected.schema_name
from (values ('staging'), ('clean'), ('marts')) as expected(schema_name)
where expected.schema_name not in (select schema_name from information_schema.schemata);

-- check: marts_not_empty_when_source_loaded
select mart from (
  select 'jobbank_wages' as mart, (select count(*) from staging.jobbank_wages) as loaded,
    (select count(*) from marts.jobbank_wages) as exported
  union all select 'rent_by_city', (select count(*) from staging.statcan_rent),
    (select count(*) from marts.rent_by_city)
  union all select 'tuition_by_province_field', (select count(*) from staging.statcan_tuition),
    (select count(*) from marts.tuition_by_province_field)
  union all select 'fees_by_province', (select count(*) from staging.statcan_fees),
    (select count(*) from marts.fees_by_province)
  union all select 'school_pay', (select count(*) from staging.school_pay),
    (select count(*) from marts.school_pay)
) where loaded > 0 and exported = 0;

-- check: province_codes_valid
select province from (
  select province from marts.jobbank_wages
  union all select province from marts.rent_by_city
  union all select province from marts.tuition_by_province_field
  union all select province from marts.fees_by_province
) where province is null
  or (province <> 'CA' and province not in (select code from clean.provinces));

-- check: hourly_wages_plausible
-- Between $10 and $300 an hour, and low <= median <= high.
select * from marts.jobbank_wages
where median_cents not between 1000 and 30000
  or low_cents > median_cents or median_cents > high_cents;

-- check: every_role_category_has_a_national_wage
select distinct r.role_category from staging.role_categories r
where (select count(*) from staging.jobbank_wages) > 0
  and r.role_category not in (
    select role_category from marts.jobbank_wages where province = 'CA'
  );

-- check: rent_plausible
-- Between $200 and $10,000 a month.
select * from marts.rent_by_city where monthly_cents not between 20000 and 1000000;

-- check: tuition_plausible
-- Between $500 and $70,000 a year.
select * from marts.tuition_by_province_field where annual_cents not between 50000 and 7000000;

-- check: fees_plausible
-- Additional compulsory fees between $100 and $10,000 a year.
select * from marts.fees_by_province where annual_cents not between 10000 and 1000000;

-- check: school_pay_plausible
-- Hourly between $10 and $200; weekly between $200 and $10,000; low <= average <= high.
select * from marts.school_pay
where (basis = 'hourly' and coalesce(average_cents, high_cents) not between 1000 and 20000)
  or (basis = 'weekly' and coalesce(average_cents, high_cents) not between 20000 and 1000000)
  or basis not in ('hourly', 'weekly')
  or low_cents > coalesce(average_cents, high_cents)
  or average_cents > high_cents
  or work_term not between 1 and 8;
