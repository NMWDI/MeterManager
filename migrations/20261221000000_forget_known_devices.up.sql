ALTER TABLE public.user_sessions ADD COLUMN IF NOT EXISTS device_forgotten boolean NOT NULL DEFAULT false;
