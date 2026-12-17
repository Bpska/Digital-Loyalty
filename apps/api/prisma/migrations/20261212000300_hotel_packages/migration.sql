-- HotelPackage previously existed only in the Prisma schema, not migrations.
CREATE TABLE IF NOT EXISTS "hotel_packages" (
  "id" UUID NOT NULL,
  "property_id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "description" TEXT,
  "room_type_id" UUID,
  "price" DECIMAL(12,2) NOT NULL,
  "duration_nights" INTEGER NOT NULL DEFAULT 1,
  "included_services" JSONB NOT NULL DEFAULT '[]',
  "valid_from" DATE,
  "valid_to" DATE,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "hotel_packages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "hotel_packages_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Preserve pre-provisioned tables/rows and support older optional metadata.
ALTER TABLE "hotel_packages" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "hotel_packages" ADD COLUMN IF NOT EXISTS "room_type_id" UUID;
ALTER TABLE "hotel_packages" ADD COLUMN IF NOT EXISTS "included_services" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "hotel_packages" ADD COLUMN IF NOT EXISTS "valid_from" DATE;
ALTER TABLE "hotel_packages" ADD COLUMN IF NOT EXISTS "valid_to" DATE;
CREATE INDEX IF NOT EXISTS "hotel_packages_property_id_is_active_idx"
  ON "hotel_packages"("property_id", "is_active");
