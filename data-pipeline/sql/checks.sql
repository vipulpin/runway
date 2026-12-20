-- Data checks. Each starts with `-- check: <name>` and selects the BAD rows.
-- Zero rows returned = pass. build_all.py fails if any check returns rows.

-- check: layer_schemas_exist
select expected.schema_name
from (values ('staging'), ('clean'), ('marts')) as expected(schema_name)
where expected.schema_name not in (select schema_name from information_schema.schemata);
