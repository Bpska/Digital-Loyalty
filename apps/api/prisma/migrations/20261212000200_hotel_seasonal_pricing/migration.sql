-- The seasonal-pricing Prisma model previously had no deployment migration.
-- Preserve installations already provisioned from the schema.
CREATE TABLE IF NOT EXISTS "seasonal_pricing_rules" (
  "id" UUID NOT NULL,
  "property_id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "description" TEXT,
  "room_type_id" UUID,
  "start_date" DATE NOT NULL,
  "end_date" DATE NOT NULL,
  "adjustment_type" VARCHAR(30) NOT NULL DEFAULT 'PERCENT_INCREASE',
  "adjustment_value" DECIMAL(12,2) NOT NULL,
  "min_stay_days" INTEGER NOT NULL DEFAULT 1,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "seasonal_pricing_rules_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "seasonal_pricing_rules_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Compatibility with older installations that lack the optional metadata.
ALTER TABLE "seasonal_pricing_rules" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "seasonal_pricing_rules" ADD COLUMN IF NOT EXISTS "room_type_id" UUID;
CREATE INDEX IF NOT EXISTS "seasonal_pricing_rules_property_id_start_date_end_date_idx"
  ON "seasonal_pricing_rules"("property_id", "start_date", "end_date");
