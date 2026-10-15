CREATE TYPE "HotelHoldStatus" AS ENUM ('ACTIVE','CONVERTED','EXPIRED','RELEASED');
CREATE TYPE "HotelBookingStatus" AS ENUM ('PENDING_PAYMENT','CONFIRMED','CHECKED_IN','CHECKED_OUT','CLOSED','CANCELLED','NO_SHOW','FAILED','EXPIRED');
CREATE TYPE "HotelBookingChannel" AS ENUM ('APP','WEB','WALK_IN','PHONE','CHANNEL_MANAGER');
CREATE TYPE "HotelPaymentMode" AS ENUM ('PAY_AT_HOTEL','PARTIAL_ADVANCE','PREPAID');

CREATE TABLE "hotel_booking_holds" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"property_id" UUID NOT NULL,"customer_user_id" UUID NOT NULL,"quote_id" UUID NOT NULL,
 "status" "HotelHoldStatus" NOT NULL DEFAULT 'ACTIVE',"expires_at" TIMESTAMPTZ(3) NOT NULL,"converted_at" TIMESTAMPTZ(3),"released_at" TIMESTAMPTZ(3),
 "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMPTZ(3) NOT NULL,
 FOREIGN KEY("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE, FOREIGN KEY("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX "hotel_booking_holds_business_property_status_expiry_idx" ON "hotel_booking_holds"("business_id","property_id","status","expires_at");
CREATE INDEX "hotel_booking_holds_customer_created_idx" ON "hotel_booking_holds"("customer_user_id","created_at");

CREATE TABLE "hotel_hold_nights" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"hold_id" UUID NOT NULL,"inventory_day_id" UUID NOT NULL,"room_type_id" UUID NOT NULL,"date" DATE NOT NULL,"quantity" INTEGER NOT NULL,
 FOREIGN KEY("hold_id") REFERENCES "hotel_booking_holds"("id") ON DELETE CASCADE, FOREIGN KEY("inventory_day_id") REFERENCES "hotel_inventory_days"("id") ON DELETE RESTRICT,
 CONSTRAINT "hotel_hold_night_quantity_check" CHECK ("quantity">0), UNIQUE("hold_id","inventory_day_id")
);
CREATE INDEX "hotel_hold_nights_business_date_idx" ON "hotel_hold_nights"("business_id","date");

CREATE TABLE "hotel_bookings" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"property_id" UUID NOT NULL,"customer_user_id" UUID NOT NULL,"hold_id" UUID UNIQUE,"quote_id" UUID NOT NULL,"booking_number" VARCHAR(40) NOT NULL,
 "status" "HotelBookingStatus" NOT NULL DEFAULT 'CONFIRMED',"channel" "HotelBookingChannel" NOT NULL DEFAULT 'APP',"payment_mode" "HotelPaymentMode" NOT NULL DEFAULT 'PAY_AT_HOTEL',
 "check_in" DATE NOT NULL,"check_out" DATE NOT NULL,"nights_count" INTEGER NOT NULL,"guest_name" VARCHAR(160) NOT NULL,"guest_email" VARCHAR(320),"guest_phone" VARCHAR(20) NOT NULL,
 "arrival_time" VARCHAR(5),"special_requests" TEXT,"policy_snapshot" JSONB NOT NULL,"price_snapshot" JSONB NOT NULL,"room_total" DECIMAL(14,2) NOT NULL,"discount_total" DECIMAL(14,2) NOT NULL,
 "tax_total" DECIMAL(14,2) NOT NULL,"fee_total" DECIMAL(14,2) NOT NULL DEFAULT 0,"grand_total" DECIMAL(14,2) NOT NULL,"paid_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,"balance_amount" DECIMAL(14,2) NOT NULL,
 "version" INTEGER NOT NULL DEFAULT 0,"cancelled_at" TIMESTAMPTZ(3),"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMPTZ(3) NOT NULL,
 FOREIGN KEY("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE, FOREIGN KEY("property_id") REFERENCES "hotel_properties"("id") ON DELETE RESTRICT,
 CONSTRAINT "hotel_booking_dates_check" CHECK ("check_out">"check_in" AND "nights_count">0), CONSTRAINT "hotel_booking_amounts_check" CHECK ("room_total">=0 AND "discount_total">=0 AND "tax_total">=0 AND "fee_total">=0 AND "grand_total">=0 AND "paid_amount">=0 AND "balance_amount">=0),
 UNIQUE("business_id","booking_number")
);
CREATE INDEX "hotel_bookings_business_property_status_checkin_idx" ON "hotel_bookings"("business_id","property_id","status","check_in");
CREATE INDEX "hotel_bookings_customer_created_idx" ON "hotel_bookings"("customer_user_id","created_at");

CREATE TABLE "hotel_booking_rooms" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"booking_id" UUID NOT NULL,"room_type_id" UUID NOT NULL,"rate_plan_id" UUID NOT NULL,"adults" INTEGER NOT NULL,"child_ages" JSONB NOT NULL,"nightly_breakdown" JSONB NOT NULL,"assigned_room_id" UUID, FOREIGN KEY("booking_id") REFERENCES "hotel_bookings"("id") ON DELETE CASCADE);
CREATE INDEX "hotel_booking_rooms_business_booking_idx" ON "hotel_booking_rooms"("business_id","booking_id");
CREATE TABLE "hotel_booking_nights" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"booking_id" UUID NOT NULL,"inventory_day_id" UUID NOT NULL,"room_type_id" UUID NOT NULL,"date" DATE NOT NULL,"quantity" INTEGER NOT NULL, FOREIGN KEY("booking_id") REFERENCES "hotel_bookings"("id") ON DELETE CASCADE, FOREIGN KEY("inventory_day_id") REFERENCES "hotel_inventory_days"("id") ON DELETE RESTRICT, CONSTRAINT "hotel_booking_night_quantity_check" CHECK ("quantity">0), UNIQUE("booking_id","inventory_day_id"));
CREATE INDEX "hotel_booking_nights_business_date_idx" ON "hotel_booking_nights"("business_id","date");
CREATE TABLE "hotel_booking_history" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"booking_id" UUID NOT NULL,"actor_id" UUID,"from_status" "HotelBookingStatus","to_status" "HotelBookingStatus" NOT NULL,"reason" VARCHAR(500),"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY("booking_id") REFERENCES "hotel_bookings"("id") ON DELETE CASCADE);
CREATE INDEX "hotel_booking_history_business_booking_created_idx" ON "hotel_booking_history"("business_id","booking_id","created_at");

ALTER TABLE "hotel_inventory_days" ADD CONSTRAINT "hotel_inventory_capacity_check" CHECK ("total">=0 AND "sold">=0 AND "held">=0 AND "blocked">=0 AND "out_of_order">=0 AND "sold"+"held"+"blocked"+"out_of_order"<="total");
DO $$ DECLARE table_name text; BEGIN FOREACH table_name IN ARRAY ARRAY['hotel_booking_holds','hotel_hold_nights','hotel_bookings','hotel_booking_rooms','hotel_booking_nights','hotel_booking_history'] LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',table_name); EXECUTE format('CREATE POLICY %I ON %I USING (business_id = NULLIF(current_setting(''app.business_id'',true),'''')::uuid) WITH CHECK (business_id = NULLIF(current_setting(''app.business_id'',true),'''')::uuid)',table_name||'_tenant_policy',table_name); END LOOP; END $$;
