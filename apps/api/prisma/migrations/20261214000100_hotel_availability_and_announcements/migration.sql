ALTER TABLE "hotel_properties" ADD COLUMN IF NOT EXISTS "manual_rooms_full" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "hotel_promotions" ADD COLUMN IF NOT EXISTS "announcement" VARCHAR(240);
