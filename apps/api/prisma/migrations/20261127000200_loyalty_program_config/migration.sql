-- Add JSONB config column to loyalty_programs for storing stamp card, rewards catalogue, coupons, and tiers
ALTER TABLE "loyalty_programs"
  ADD COLUMN IF NOT EXISTS "config" JSONB;
