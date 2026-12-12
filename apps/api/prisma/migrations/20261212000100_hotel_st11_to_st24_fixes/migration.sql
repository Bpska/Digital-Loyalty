-- Create hotel_packages (missing migration for ST-14)
CREATE TABLE IF NOT EXISTS "hotel_packages" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "description" TEXT,
  "room_type_id" UUID,
  "price" DECIMAL(12, 2) NOT NULL,
  "duration_nights" INTEGER NOT NULL DEFAULT 1,
  "included_services" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "valid_from" DATE,
  "valid_to" DATE,
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hotel_packages_property_id_fkey"
    FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_packages_room_type_id_fkey"
    FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE SET NULL,
  CONSTRAINT "hotel_packages_price_check"
    CHECK ("price" > 0),
  CONSTRAINT "hotel_packages_duration_check"
    CHECK ("duration_nights" > 0)
);

CREATE INDEX IF NOT EXISTS "hotel_packages_property_id_is_active_idx"
  ON "hotel_packages" ("property_id", "is_active");

ALTER TABLE "hotel_packages" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_packages' AND policyname = 'hotel_packages_tenant_policy'
  ) THEN
    CREATE POLICY "hotel_packages_tenant_policy" ON "hotel_packages"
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
  END IF;
END $$;

-- Track booking source/channel cleanly on payout ledger rows (ST-17)
ALTER TABLE "ota_app_payout_ledgers" ADD COLUMN IF NOT EXISTS "channel" VARCHAR(30);
