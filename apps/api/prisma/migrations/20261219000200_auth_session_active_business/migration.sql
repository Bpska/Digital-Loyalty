-- Non-destructive addition so multi-panel business switches persist across token refreshes
ALTER TABLE "auth_sessions"
ADD COLUMN IF NOT EXISTS "active_business_id" UUID;
