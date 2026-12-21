-- Run once after the Store Meter activity type migration.
-- Replace COMMIT with ROLLBACK to preview the counts and warnings.
BEGIN;

DO $backfill$
DECLARE
    stored_at CONSTANT timestamp := TIMESTAMP '2026-12-01 00:00:00'; -- UTC
    warehouse_id integer;
    store_type_id integer;
    headquarters_id integer;
    submitter_id integer;
    inserted_count bigint;
    closed_meter_ids integer[];
BEGIN
    -- STRICT aborts the transaction for missing or ambiguous lookup values.
    SELECT id INTO STRICT warehouse_id
    FROM public."MeterStatusLU" WHERE status_name = 'Warehouse';

    SELECT id INTO STRICT store_type_id
    FROM public."ActivityTypeLU" WHERE name = 'Store Meter';

    SELECT id INTO STRICT headquarters_id
    FROM public."Locations" WHERE name = 'headquarters';

    SELECT id INTO STRICT submitter_id
    FROM public."Users" WHERE lower(trim(full_name)) = 'joe niece';

    -- Serialize activity writes so concurrent runs cannot insert duplicates.
    LOCK TABLE public."MeterActivities" IN SHARE ROW EXCLUSIVE MODE;

    WITH inserted AS (
        INSERT INTO public."MeterActivities" (
            meter_id, activity_type_id, location_id, submitting_user_id,
            timestamp_start, timestamp_end, description, ose_share
        )
        SELECT m.id, store_type_id, headquarters_id, submitter_id,
               stored_at, stored_at,
               'Backfilled warehouse storage activity for existing meter.', TRUE
        FROM public."Meters" AS m
        WHERE m.status_id = warehouse_id
          AND NOT EXISTS (
              SELECT 1 FROM public."MeterActivities" AS a
              WHERE a.meter_id = m.id AND a.activity_type_id = store_type_id
          )
        RETURNING id, meter_id
    )
    SELECT count(*), array_agg(i.meter_id ORDER BY i.meter_id) FILTER (
        WHERE EXISTS (
            SELECT 1
            FROM public."MeterActivities" AS a
            JOIN public."ActivityTypeLU" AS t ON t.id = a.activity_type_id
            WHERE a.meter_id = i.meter_id
              AND t.name IN ('Install', 'Sell')
              AND (a.timestamp_start, a.id) > (stored_at, i.id)
        )
    )
    INTO inserted_count, closed_meter_ids
    FROM inserted AS i;

    RAISE NOTICE 'Inserted % Store Meter activities.', inserted_count;
    IF closed_meter_ids IS NOT NULL THEN
        RAISE WARNING 'Later Install or Sell events close storage in the report for meter IDs %', closed_meter_ids;
    END IF;
END;
$backfill$;

COMMIT;
