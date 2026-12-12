CREATE TABLE IF NOT EXISTS "seasonal_pricing_rules" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "description" TEXT,
  "room_type_id" UUID,
  "start_date" DATE NOT NULL,
  "end_date" DATE NOT NULL,
  "adjustment_type" VARCHAR(30) NOT NULL DEFAULT 'PERCENT_INCREASE',
  "adjustment_value" DECIMAL(12,2) NOT NULL,
  "min_stay_days" INTEGER NOT NULL DEFAULT 1,
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "seasonal_pricing_rules_property_id_fkey"
    FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "seasonal_pricing_rules_room_type_id_fkey"
    FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE,
  CONSTRAINT "seasonal_pricing_rules_date_order_check"
    CHECK ("end_date" >= "start_date"),
  CONSTRAINT "seasonal_pricing_rules_min_stay_check"
    CHECK ("min_stay_days" > 0),
  CONSTRAINT "seasonal_pricing_rules_adjustment_check"
    CHECK ("adjustment_type" IN ('FIXED_PRICE', 'FIXED_AMOUNT', 'PERCENT_INCREASE')),
  CONSTRAINT "seasonal_pricing_rules_adjustment_value_check"
    CHECK ("adjustment_value" > 0)
);

CREATE INDEX IF NOT EXISTS "seasonal_pricing_rules_property_dates_idx"
  ON "seasonal_pricing_rules" ("property_id", "start_date", "end_date");

ALTER TABLE "seasonal_pricing_rules" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "seasonal_pricing_rules_tenant_policy" ON "seasonal_pricing_rules"
  USING (EXISTS (
    SELECT 1 FROM "hotel_properties" p
    WHERE p.id = "property_id"
      AND p.business_id = NULLIF(current_setting('app.business_id', true), '')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM "hotel_properties" p
    WHERE p.id = "property_id"
      AND p.business_id = NULLIF(current_setting('app.business_id', true), '')::uuid
  ));
