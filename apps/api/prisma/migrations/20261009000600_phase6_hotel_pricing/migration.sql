CREATE TYPE "HotelPromotionType" AS ENUM ('PERCENT','FLAT','NIGHTS_FREE');
CREATE TYPE "HotelPromotionStatus" AS ENUM ('DRAFT','ACTIVE','PAUSED');
CREATE TABLE "hotel_promotions" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"property_id" UUID NOT NULL,"name" VARCHAR(160) NOT NULL,"type" "HotelPromotionType" NOT NULL,"value" DECIMAL(12,2) NOT NULL,
 "stay_from" DATE NOT NULL,"stay_to" DATE NOT NULL,"booking_from" TIMESTAMPTZ(3) NOT NULL,"booking_to" TIMESTAMPTZ(3) NOT NULL,"min_nights" INTEGER NOT NULL DEFAULT 1,
 "early_bird_days" INTEGER,"last_minute_days" INTEGER,"room_type_ids" UUID[] NOT NULL,"rate_plan_ids" UUID[] NOT NULL,"platform_funded" BOOLEAN NOT NULL DEFAULT false,
 "stackable" BOOLEAN NOT NULL DEFAULT false,"priority" INTEGER NOT NULL DEFAULT 100,"status" "HotelPromotionStatus" NOT NULL DEFAULT 'DRAFT',"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMPTZ(3) NOT NULL,
 FOREIGN KEY("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
 CONSTRAINT "hotel_promotion_value_check" CHECK ("value">=0 AND ("type"<>'PERCENT' OR "value"<=100)),
 CONSTRAINT "hotel_promotion_dates_check" CHECK ("stay_to">="stay_from" AND "booking_to">="booking_from" AND "min_nights">0)
);
CREATE INDEX "hotel_promotions_business_property_status_idx" ON "hotel_promotions"("business_id","property_id","status");
CREATE INDEX "hotel_promotions_property_stay_idx" ON "hotel_promotions"("property_id","stay_from","stay_to");

CREATE TABLE "hotel_accommodation_tax_slabs" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"property_id" UUID NOT NULL,"name" VARCHAR(120) NOT NULL,"min_tariff" DECIMAL(12,2) NOT NULL,"max_tariff" DECIMAL(12,2),
 "tax_rate" DECIMAL(7,3) NOT NULL,"cess_rate" DECIMAL(7,3) NOT NULL DEFAULT 0,"price_includes_tax" BOOLEAN NOT NULL DEFAULT false,"effective_from" DATE NOT NULL,"effective_to" DATE,"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
 CONSTRAINT "hotel_tax_slab_values_check" CHECK ("min_tariff">=0 AND ("max_tariff" IS NULL OR "max_tariff">="min_tariff") AND "tax_rate" BETWEEN 0 AND 100 AND "cess_rate" BETWEEN 0 AND 100),
 CONSTRAINT "hotel_tax_slab_dates_check" CHECK ("effective_to" IS NULL OR "effective_to">="effective_from")
);
CREATE INDEX "hotel_tax_slabs_business_property_effective_idx" ON "hotel_accommodation_tax_slabs"("business_id","property_id","effective_from");

CREATE TABLE "hotel_quotes" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"property_id" UUID NOT NULL,"customer_user_id" UUID,"request" JSONB NOT NULL,"breakdown" JSONB NOT NULL,
 "subtotal" DECIMAL(14,2) NOT NULL,"discount_total" DECIMAL(14,2) NOT NULL,"tax_total" DECIMAL(14,2) NOT NULL,"fee_total" DECIMAL(14,2) NOT NULL DEFAULT 0,"grand_total" DECIMAL(14,2) NOT NULL,
 "signature" CHAR(64) NOT NULL,"rules_fingerprint" CHAR(64) NOT NULL,"expires_at" TIMESTAMPTZ(3) NOT NULL,"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
 CONSTRAINT "hotel_quote_totals_check" CHECK ("subtotal">=0 AND "discount_total">=0 AND "tax_total">=0 AND "fee_total">=0 AND "grand_total">=0)
);
CREATE INDEX "hotel_quotes_business_property_expiry_idx" ON "hotel_quotes"("business_id","property_id","expires_at");
CREATE INDEX "hotel_quotes_customer_created_idx" ON "hotel_quotes"("customer_user_id","created_at");

DO $$ DECLARE table_name text; BEGIN FOREACH table_name IN ARRAY ARRAY['hotel_promotions','hotel_accommodation_tax_slabs','hotel_quotes'] LOOP
 EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',table_name);
 EXECUTE format('CREATE POLICY %I ON %I USING (business_id = NULLIF(current_setting(''app.business_id'',true),'''')::uuid) WITH CHECK (business_id = NULLIF(current_setting(''app.business_id'',true),'''')::uuid)',table_name||'_tenant_policy',table_name);
END LOOP; END $$;
