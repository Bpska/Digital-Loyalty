CREATE TABLE "hotel_inventory_days" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "property_id" UUID NOT NULL, "room_type_id" UUID NOT NULL,
  "date" DATE NOT NULL, "total" INTEGER NOT NULL, "sold" INTEGER NOT NULL DEFAULT 0, "held" INTEGER NOT NULL DEFAULT 0,
  "blocked" INTEGER NOT NULL DEFAULT 0, "out_of_order" INTEGER NOT NULL DEFAULT 0, "stop_sell" BOOLEAN NOT NULL DEFAULT false,
  "version" INTEGER NOT NULL DEFAULT 0, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_inventory_days_property_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_inventory_days_room_type_fkey" FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_inventory_days_room_type_date_key" UNIQUE ("room_type_id", "date"),
  CONSTRAINT "hotel_inventory_nonnegative_check" CHECK ("total" >= 0 AND "sold" >= 0 AND "held" >= 0 AND "blocked" >= 0 AND "out_of_order" >= 0),
  CONSTRAINT "hotel_inventory_available_check" CHECK ("total" - "sold" - "held" - "blocked" - "out_of_order" >= 0)
);
CREATE INDEX "hotel_inventory_days_business_property_date_idx" ON "hotel_inventory_days"("business_id", "property_id", "date");
CREATE INDEX "hotel_inventory_days_room_type_date_idx" ON "hotel_inventory_days"("room_type_id", "date");

CREATE TABLE "hotel_rate_days" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "property_id" UUID NOT NULL, "room_type_id" UUID NOT NULL, "rate_plan_id" UUID NOT NULL,
  "date" DATE NOT NULL, "base_price" DECIMAL(12,2) NOT NULL, "extra_adult_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "extra_child_price" DECIMAL(12,2) NOT NULL DEFAULT 0, "single_occupancy_price" DECIMAL(12,2), "version" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_rate_days_property_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_rate_days_room_type_fkey" FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_rate_days_rate_plan_fkey" FOREIGN KEY ("rate_plan_id") REFERENCES "hotel_rate_plans"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_rate_days_room_plan_date_key" UNIQUE ("room_type_id", "rate_plan_id", "date"),
  CONSTRAINT "hotel_rate_days_nonnegative_check" CHECK ("base_price" >= 0 AND "extra_adult_price" >= 0 AND "extra_child_price" >= 0 AND ("single_occupancy_price" IS NULL OR "single_occupancy_price" >= 0))
);
CREATE INDEX "hotel_rate_days_business_property_date_idx" ON "hotel_rate_days"("business_id", "property_id", "date");
CREATE INDEX "hotel_rate_days_room_plan_date_idx" ON "hotel_rate_days"("room_type_id", "rate_plan_id", "date");

CREATE TABLE "hotel_restriction_days" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "property_id" UUID NOT NULL, "room_type_id" UUID NOT NULL, "rate_plan_id" UUID,
  "date" DATE NOT NULL, "min_stay" INTEGER NOT NULL DEFAULT 1, "max_stay" INTEGER, "closed_to_arrival" BOOLEAN NOT NULL DEFAULT false,
  "closed_to_departure" BOOLEAN NOT NULL DEFAULT false, "stop_sell" BOOLEAN NOT NULL DEFAULT false, "version" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_restriction_days_property_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_restriction_days_room_type_fkey" FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_restriction_days_rate_plan_fkey" FOREIGN KEY ("rate_plan_id") REFERENCES "hotel_rate_plans"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_restriction_days_room_plan_date_key" UNIQUE ("room_type_id", "rate_plan_id", "date"),
  CONSTRAINT "hotel_restriction_stay_check" CHECK ("min_stay" > 0 AND ("max_stay" IS NULL OR "max_stay" >= "min_stay"))
);
CREATE UNIQUE INDEX "hotel_restriction_days_null_plan_key" ON "hotel_restriction_days"("room_type_id", "date") WHERE "rate_plan_id" IS NULL;
CREATE INDEX "hotel_restriction_days_business_property_date_idx" ON "hotel_restriction_days"("business_id", "property_id", "date");
CREATE INDEX "hotel_restriction_days_room_plan_date_idx" ON "hotel_restriction_days"("room_type_id", "rate_plan_id", "date");

CREATE TABLE "hotel_ari_change_batches" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "property_id" UUID NOT NULL, "actor_id" UUID NOT NULL,
  "request" JSONB NOT NULL, "before_snapshot" JSONB NOT NULL, "reverted_at" TIMESTAMPTZ(3), "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hotel_ari_change_batches_property_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX "hotel_ari_change_batches_business_property_created_idx" ON "hotel_ari_change_batches"("business_id", "property_id", "created_at");

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['hotel_inventory_days','hotel_rate_days','hotel_restriction_days','hotel_ari_change_batches'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY %I ON %I USING (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid) WITH CHECK (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid)', table_name || '_tenant_policy', table_name);
  END LOOP;
END $$;
