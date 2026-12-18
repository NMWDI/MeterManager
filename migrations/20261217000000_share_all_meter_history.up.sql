ALTER TABLE public."MeterActivities" ALTER COLUMN ose_share SET DEFAULT true;
UPDATE public."MeterActivities" SET ose_share = true WHERE NOT ose_share;
ALTER TABLE public."MeterObservations" ALTER COLUMN ose_share SET DEFAULT true;
UPDATE public."MeterObservations" SET ose_share = true WHERE NOT ose_share;
