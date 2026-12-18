-- Previous per-record sharing choices cannot be recovered from the backfill.
ALTER TABLE public."MeterActivities" ALTER COLUMN ose_share SET DEFAULT false;
ALTER TABLE public."MeterObservations" ALTER COLUMN ose_share SET DEFAULT false;
