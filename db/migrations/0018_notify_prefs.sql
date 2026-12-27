-- Alerts the user switched off. Failed payments can't be switched off.
ALTER TABLE users ADD COLUMN notify_off text[] NOT NULL DEFAULT '{}' CHECK (notify_off <@ ARRAY['money', 'split', 'bill']);
