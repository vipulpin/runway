-- Staging layer: raw source data loaded as-is (one table per downloaded file).
-- Tables are added in Phase 3, e.g. staging.jobbank_wages, staging.cmhc_rent.
create schema if not exists staging;
