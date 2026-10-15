CREATE TYPE "PropertyStatus" AS ENUM ('DRAFT', 'LIVE', 'PAUSED');
CREATE TYPE "PropertyMediaKind" AS ENUM ('IMAGE', 'VIDEO');
CREATE TYPE "HotelRoomStatus" AS ENUM ('ACTIVE', 'OUT_OF_ORDER');
CREATE TYPE "HousekeepingStatus" AS ENUM ('CLEAN', 'DIRTY', 'INSPECTED', 'OUT_OF_SERVICE');
CREATE TYPE "MealPlanCode" AS ENUM ('EP', 'CP', 'MAP', 'AP');
CREATE TYPE "HotelChannelVisibility" AS ENUM ('MOBILE_APP', 'WALK_IN', 'ALL');

CREATE TABLE "hotel_properties" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "branch_id" UUID,
  "name" VARCHAR(200) NOT NULL, "slug" VARCHAR(140) NOT NULL UNIQUE, "star_rating" INTEGER,
  "description" TEXT, "address_line_1" VARCHAR(240) NOT NULL, "address_line_2" VARCHAR(240),
  "city" VARCHAR(100) NOT NULL, "locality" VARCHAR(120), "state" VARCHAR(100) NOT NULL,
  "postal_code" VARCHAR(12) NOT NULL, "latitude" DECIMAL(10,7), "longitude" DECIMAL(10,7),
  "time_zone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata', "check_in_time" VARCHAR(5) NOT NULL DEFAULT '14:00',
  "check_out_time" VARCHAR(5) NOT NULL DEFAULT '11:00', "contact_phone" VARCHAR(20), "contact_email" VARCHAR(320),
  "gstin" VARCHAR(15), "status" "PropertyStatus" NOT NULL DEFAULT 'DRAFT',
  "listed_on_marketplace" BOOLEAN NOT NULL DEFAULT false, "min_guest_age" INTEGER NOT NULL DEFAULT 18,
  "pet_policy" TEXT, "couple_friendly" BOOLEAN NOT NULL DEFAULT false, "local_id_allowed" BOOLEAN NOT NULL DEFAULT false,
  "house_rules" TEXT, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_properties_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_properties_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL,
  CONSTRAINT "hotel_property_star_check" CHECK ("star_rating" IS NULL OR "star_rating" BETWEEN 1 AND 5),
  CONSTRAINT "hotel_property_age_check" CHECK ("min_guest_age" >= 18),
  CONSTRAINT "hotel_properties_business_name_key" UNIQUE ("business_id", "name")
);
CREATE INDEX "hotel_properties_business_id_status_idx" ON "hotel_properties"("business_id", "status");
CREATE INDEX "hotel_properties_city_status_listed_idx" ON "hotel_properties"("city", "status", "listed_on_marketplace");

CREATE TABLE "hotel_amenities" ("id" UUID PRIMARY KEY, "code" VARCHAR(64) NOT NULL UNIQUE, "name" VARCHAR(120) NOT NULL, "icon" VARCHAR(80), "category" VARCHAR(80) NOT NULL, "is_active" BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE "hotel_property_policies" (
  "id" UUID PRIMARY KEY, "property_id" UUID NOT NULL, "version" INTEGER NOT NULL, "name" VARCHAR(120) NOT NULL,
  "cancellation" JSONB NOT NULL, "child_policy" JSONB NOT NULL, "extra_bed_policy" JSONB NOT NULL,
  "payment_policy" JSONB NOT NULL, "id_requirements" JSONB NOT NULL, "is_active" BOOLEAN NOT NULL DEFAULT true,
  "effective_from" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hotel_property_policies_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_property_policies_property_version_key" UNIQUE ("property_id", "version")
);
CREATE INDEX "hotel_property_policies_property_active_idx" ON "hotel_property_policies"("property_id", "is_active");

CREATE TABLE "hotel_room_types" (
  "id" UUID PRIMARY KEY, "property_id" UUID NOT NULL, "name" VARCHAR(160) NOT NULL, "description" TEXT,
  "max_adults" INTEGER NOT NULL, "max_children" INTEGER NOT NULL DEFAULT 0, "max_occupancy" INTEGER NOT NULL,
  "base_occupancy" INTEGER NOT NULL DEFAULT 2, "bed_type" VARCHAR(80) NOT NULL, "size_sqft" INTEGER,
  "view" VARCHAR(100), "smoking" BOOLEAN NOT NULL DEFAULT false, "total_rooms" INTEGER NOT NULL DEFAULT 0,
  "sort" INTEGER NOT NULL DEFAULT 0, "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_room_types_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_room_types_property_name_key" UNIQUE ("property_id", "name"),
  CONSTRAINT "hotel_room_type_occupancy_check" CHECK ("max_adults" > 0 AND "max_children" >= 0 AND "base_occupancy" > 0 AND "base_occupancy" <= "max_occupancy" AND "max_occupancy" <= "max_adults" + "max_children")
);
CREATE INDEX "hotel_room_types_property_active_sort_idx" ON "hotel_room_types"("property_id", "is_active", "sort");

CREATE TABLE "hotel_rooms" (
  "id" UUID PRIMARY KEY, "property_id" UUID NOT NULL, "room_type_id" UUID NOT NULL, "number" VARCHAR(40) NOT NULL,
  "floor" VARCHAR(40), "status" "HotelRoomStatus" NOT NULL DEFAULT 'ACTIVE', "housekeeping_status" "HousekeepingStatus" NOT NULL DEFAULT 'CLEAN',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_rooms_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_rooms_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE RESTRICT,
  CONSTRAINT "hotel_rooms_property_number_key" UNIQUE ("property_id", "number")
);
CREATE INDEX "hotel_rooms_property_room_type_status_idx" ON "hotel_rooms"("property_id", "room_type_id", "status");

CREATE TABLE "hotel_rate_plans" (
  "id" UUID PRIMARY KEY, "property_id" UUID NOT NULL, "name" VARCHAR(160) NOT NULL,
  "meal_plan" "MealPlanCode" NOT NULL DEFAULT 'EP', "cancellation_policy_id" UUID NOT NULL,
  "refundable" BOOLEAN NOT NULL DEFAULT true, "prepayment_required" BOOLEAN NOT NULL DEFAULT true,
  "advance_percent" DECIMAL(5,2) NOT NULL DEFAULT 20, "channel_visibility" "HotelChannelVisibility" NOT NULL DEFAULT 'ALL',
  "derived_from_rate_plan_id" UUID, "adjustment_percent" DECIMAL(7,3), "adjustment_amount" DECIMAL(12,2),
  "min_stay_default" INTEGER NOT NULL DEFAULT 1, "max_stay_default" INTEGER, "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_rate_plans_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_rate_plans_policy_fkey" FOREIGN KEY ("cancellation_policy_id") REFERENCES "hotel_property_policies"("id") ON DELETE RESTRICT,
  CONSTRAINT "hotel_rate_plans_derived_fkey" FOREIGN KEY ("derived_from_rate_plan_id") REFERENCES "hotel_rate_plans"("id") ON DELETE RESTRICT,
  CONSTRAINT "hotel_rate_plans_property_name_key" UNIQUE ("property_id", "name"),
  CONSTRAINT "hotel_rate_plan_advance_check" CHECK ("advance_percent" BETWEEN 0 AND 100),
  CONSTRAINT "hotel_rate_plan_stay_check" CHECK ("min_stay_default" > 0 AND ("max_stay_default" IS NULL OR "max_stay_default" >= "min_stay_default"))
);
CREATE INDEX "hotel_rate_plans_property_active_idx" ON "hotel_rate_plans"("property_id", "is_active");

CREATE TABLE "hotel_property_media" (
  "id" UUID PRIMARY KEY, "property_id" UUID NOT NULL, "room_type_id" UUID, "key" VARCHAR(512) NOT NULL,
  "caption" VARCHAR(240), "sort" INTEGER NOT NULL DEFAULT 0, "kind" "PropertyMediaKind" NOT NULL DEFAULT 'IMAGE',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hotel_property_media_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  CONSTRAINT "hotel_property_media_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE
);
CREATE INDEX "hotel_property_media_property_sort_idx" ON "hotel_property_media"("property_id", "sort");

CREATE TABLE "hotel_property_amenities" ("property_id" UUID NOT NULL, "amenity_id" UUID NOT NULL, PRIMARY KEY ("property_id", "amenity_id"), FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE, FOREIGN KEY ("amenity_id") REFERENCES "hotel_amenities"("id") ON DELETE RESTRICT);
CREATE TABLE "hotel_room_type_amenities" ("room_type_id" UUID NOT NULL, "amenity_id" UUID NOT NULL, PRIMARY KEY ("room_type_id", "amenity_id"), FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE, FOREIGN KEY ("amenity_id") REFERENCES "hotel_amenities"("id") ON DELETE RESTRICT);
CREATE TABLE "hotel_room_type_rate_plans" ("room_type_id" UUID NOT NULL, "rate_plan_id" UUID NOT NULL, PRIMARY KEY ("room_type_id", "rate_plan_id"), FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE, FOREIGN KEY ("rate_plan_id") REFERENCES "hotel_rate_plans"("id") ON DELETE CASCADE);

INSERT INTO "hotel_amenities" ("id", "code", "name", "icon", "category") VALUES
  ('0199c55a-0000-7000-8000-000000000001', 'WIFI', 'Free Wi-Fi', 'wifi', 'Connectivity'),
  ('0199c55a-0000-7000-8000-000000000002', 'PARKING', 'Parking', 'car', 'Facilities'),
  ('0199c55a-0000-7000-8000-000000000003', 'BREAKFAST', 'Breakfast', 'coffee', 'Dining'),
  ('0199c55a-0000-7000-8000-000000000004', 'AIR_CONDITIONING', 'Air conditioning', 'snowflake', 'Room'),
  ('0199c55a-0000-7000-8000-000000000005', 'POOL', 'Swimming pool', 'waves', 'Facilities'),
  ('0199c55a-0000-7000-8000-000000000006', 'RESTAURANT', 'Restaurant', 'utensils', 'Dining');

ALTER TABLE "hotel_properties" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hotel_properties_tenant_policy" ON "hotel_properties" USING ("business_id" = NULLIF(current_setting('app.business_id', true), '')::uuid) WITH CHECK ("business_id" = NULLIF(current_setting('app.business_id', true), '')::uuid);

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['hotel_property_policies','hotel_room_types','hotel_rooms','hotel_rate_plans','hotel_property_media','hotel_property_amenities'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY %I ON %I USING (EXISTS (SELECT 1 FROM hotel_properties p WHERE p.id = property_id AND p.business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid)) WITH CHECK (EXISTS (SELECT 1 FROM hotel_properties p WHERE p.id = property_id AND p.business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid))', table_name || '_tenant_policy', table_name);
  END LOOP;
END $$;

ALTER TABLE "hotel_room_type_amenities" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hotel_room_type_amenities_tenant_policy" ON "hotel_room_type_amenities" USING (EXISTS (SELECT 1 FROM hotel_room_types rt JOIN hotel_properties p ON p.id = rt.property_id WHERE rt.id = room_type_id AND p.business_id = NULLIF(current_setting('app.business_id', true), '')::uuid)) WITH CHECK (EXISTS (SELECT 1 FROM hotel_room_types rt JOIN hotel_properties p ON p.id = rt.property_id WHERE rt.id = room_type_id AND p.business_id = NULLIF(current_setting('app.business_id', true), '')::uuid));
ALTER TABLE "hotel_room_type_rate_plans" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hotel_room_type_rate_plans_tenant_policy" ON "hotel_room_type_rate_plans" USING (EXISTS (SELECT 1 FROM hotel_room_types rt JOIN hotel_properties p ON p.id = rt.property_id WHERE rt.id = room_type_id AND p.business_id = NULLIF(current_setting('app.business_id', true), '')::uuid)) WITH CHECK (EXISTS (SELECT 1 FROM hotel_room_types rt JOIN hotel_properties p ON p.id = rt.property_id WHERE rt.id = room_type_id AND p.business_id = NULLIF(current_setting('app.business_id', true), '')::uuid));
