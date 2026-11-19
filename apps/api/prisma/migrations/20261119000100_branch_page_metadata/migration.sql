-- Add page metadata JSON column to branches so the admin can store
-- rich page content (photos, tagline, hours, etc.) that appears on
-- the customer-facing HeyLane Place page.
ALTER TABLE "branches" ADD COLUMN IF NOT EXISTS "metadata" JSONB;
