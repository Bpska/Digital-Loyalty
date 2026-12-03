ALTER TABLE auth_sessions ADD COLUMN IF NOT EXISTS active_business_id UUID;
