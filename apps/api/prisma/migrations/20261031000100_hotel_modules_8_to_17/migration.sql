-- Hotel Modules 8 to 17 Schema Extension
CREATE TABLE IF NOT EXISTS "property_storefront_profiles" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL UNIQUE,
  "cover_image" VARCHAR(512),
  "tagline" VARCHAR(240),
  "description" TEXT,
  "railway_distance_km" DECIMAL(6,2),
  "bus_stand_distance_km" DECIMAL(6,2),
  "airport_distance_km" DECIMAL(6,2),
  "arrival_instructions" TEXT,
  "completeness_score" INTEGER NOT NULL DEFAULT 65,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "property_storefront_property_idx" ON "property_storefront_profiles"("property_id");

CREATE TABLE IF NOT EXISTS "property_media_assets" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "room_type_id" UUID,
  "url" VARCHAR(512) NOT NULL,
  "caption" VARCHAR(240),
  "tag" VARCHAR(60) NOT NULL DEFAULT 'Exterior',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_cover" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS "property_media_property_idx" ON "property_media_assets"("property_id", "sort_order");

CREATE TABLE IF NOT EXISTS "extra_pax_configs" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "room_type_id" UUID NOT NULL,
  "base_occupancy" INTEGER NOT NULL DEFAULT 2,
  "max_occupancy" INTEGER NOT NULL DEFAULT 3,
  "free_child_age_cutoff" INTEGER NOT NULL DEFAULT 5,
  "extra_adult_charge" DECIMAL(10,2) NOT NULL DEFAULT 500,
  "extra_mattress_charge" DECIMAL(10,2) NOT NULL DEFAULT 300,
  "early_check_in_fee" DECIMAL(10,2) NOT NULL DEFAULT 400,
  "late_check_out_fee" DECIMAL(10,2) NOT NULL DEFAULT 400,
  "fee_type" VARCHAR(20) NOT NULL DEFAULT 'FLAT',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE,
  UNIQUE ("property_id", "room_type_id")
);
CREATE INDEX IF NOT EXISTS "extra_pax_property_idx" ON "extra_pax_configs"("property_id");

CREATE TABLE IF NOT EXISTS "hourly_stay_configs" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "pack_hours" INTEGER NOT NULL DEFAULT 3,
  "check_in_window_start" VARCHAR(10) NOT NULL DEFAULT '08:00',
  "check_in_window_end" VARCHAR(10) NOT NULL DEFAULT '20:00',
  "turnaround_buffer_min" INTEGER NOT NULL DEFAULT 30,
  "tariff_rate" DECIMAL(10,2) NOT NULL DEFAULT 999,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "hourly_stay_property_idx" ON "hourly_stay_configs"("property_id");

CREATE TABLE IF NOT EXISTS "inventory_restrictions" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "room_type_id" UUID,
  "date" DATE NOT NULL,
  "stop_sell" BOOLEAN NOT NULL DEFAULT false,
  "min_los" INTEGER NOT NULL DEFAULT 1,
  "max_los" INTEGER NOT NULL DEFAULT 30,
  "closed_to_arrival" BOOLEAN NOT NULL DEFAULT false,
  "closed_to_departure" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "inv_restrictions_prop_date_idx" ON "inventory_restrictions"("property_id", "date");

CREATE TABLE IF NOT EXISTS "ota_app_payout_ledgers" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "booking_id" UUID,
  "booking_number" VARCHAR(60),
  "guest_name" VARCHAR(120),
  "payment_mode" VARCHAR(40) NOT NULL DEFAULT 'APP_PREPAID',
  "gross_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "discount_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "commission_rate" DECIMAL(5,2) NOT NULL DEFAULT 15,
  "commission_gst" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "tax_deduction" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "net_payable" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "running_balance" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "status" VARCHAR(40) NOT NULL DEFAULT 'PENDING',
  "settlement_batch_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "payout_ledger_prop_created_idx" ON "ota_app_payout_ledgers"("property_id", "created_at");

CREATE TABLE IF NOT EXISTS "payout_settlement_batches" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "batch_code" VARCHAR(60) NOT NULL,
  "status" VARCHAR(40) NOT NULL DEFAULT 'PENDING',
  "utr_number" VARCHAR(100),
  "total_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "booking_count" INTEGER NOT NULL DEFAULT 0,
  "settled_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "settlement_batches_prop_idx" ON "payout_settlement_batches"("property_id");

CREATE TABLE IF NOT EXISTS "guest_kyc_records" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "booking_id" UUID,
  "booking_number" VARCHAR(60),
  "guest_name" VARCHAR(120) NOT NULL,
  "id_type" VARCHAR(40) NOT NULL DEFAULT 'AADHAAR',
  "masked_id_number" VARCHAR(60) NOT NULL,
  "photo_front_url" VARCHAR(512),
  "photo_back_url" VARCHAR(512),
  "status" VARCHAR(40) NOT NULL DEFAULT 'PENDING',
  "rejection_reason" VARCHAR(255),
  "verified_at" TIMESTAMPTZ(3),
  "verified_by" VARCHAR(120),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "guest_kyc_prop_idx" ON "guest_kyc_records"("property_id", "status");

CREATE TABLE IF NOT EXISTS "digital_grc_records" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "booking_id" UUID,
  "booking_number" VARCHAR(60),
  "guest_name" VARCHAR(120) NOT NULL,
  "guest_phone" VARCHAR(40),
  "guest_email" VARCHAR(160),
  "arrived_from" VARCHAR(120),
  "going_to" VARCHAR(120),
  "vehicle_number" VARCHAR(40),
  "emergency_contact" VARCHAR(120),
  "emergency_phone" VARCHAR(40),
  "signature_data" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "digital_grc_prop_idx" ON "digital_grc_records"("property_id");

CREATE TABLE IF NOT EXISTS "hotel_inbox_threads" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "booking_id" UUID,
  "guest_name" VARCHAR(120) NOT NULL,
  "guest_phone" VARCHAR(40),
  "room_number" VARCHAR(20),
  "last_message" VARCHAR(500),
  "unread_count" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "inbox_threads_prop_idx" ON "hotel_inbox_threads"("property_id", "updated_at");

CREATE TABLE IF NOT EXISTS "hotel_inbox_messages" (
  "id" UUID PRIMARY KEY,
  "thread_id" UUID NOT NULL,
  "sender_type" VARCHAR(20) NOT NULL DEFAULT 'GUEST',
  "sender_name" VARCHAR(120) NOT NULL,
  "message" TEXT NOT NULL,
  "is_auto_reply" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("thread_id") REFERENCES "hotel_inbox_threads"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "inbox_messages_thread_idx" ON "hotel_inbox_messages"("thread_id", "created_at");

CREATE TABLE IF NOT EXISTS "property_reviews" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "booking_id" UUID,
  "guest_name" VARCHAR(120) NOT NULL,
  "overall_rating" DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  "cleanliness_rating" DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  "comfort_rating" DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  "staff_rating" DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  "location_rating" DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  "value_rating" DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  "comment" TEXT,
  "reply" TEXT,
  "replied_at" TIMESTAMPTZ(3),
  "is_reported" BOOLEAN NOT NULL DEFAULT false,
  "report_reason" VARCHAR(255),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "property_reviews_prop_idx" ON "property_reviews"("property_id", "created_at");

CREATE TABLE IF NOT EXISTS "booking_disputes_and_claims" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "booking_id" UUID,
  "booking_number" VARCHAR(60),
  "type" VARCHAR(40) NOT NULL DEFAULT 'NO_SHOW',
  "status" VARCHAR(40) NOT NULL DEFAULT 'OPEN',
  "amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "description" TEXT,
  "photo_urls" TEXT,
  "posted_to_folio" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolved_at" TIMESTAMPTZ(3),
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "disputes_claims_prop_idx" ON "booking_disputes_and_claims"("property_id");

CREATE TABLE IF NOT EXISTS "night_audit_logs" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "business_date" DATE NOT NULL,
  "total_revenue" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "room_revenue" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "tax_collected" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "arrivals_processed" INTEGER NOT NULL DEFAULT 0,
  "departures_settled" INTEGER NOT NULL DEFAULT 0,
  "no_shows_processed" INTEGER NOT NULL DEFAULT 0,
  "is_locked" BOOLEAN NOT NULL DEFAULT true,
  "locked_by" VARCHAR(120),
  "locked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "summary_json" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  UNIQUE ("property_id", "business_date")
);
CREATE INDEX IF NOT EXISTS "night_audit_prop_date_idx" ON "night_audit_logs"("property_id", "business_date");

CREATE TABLE IF NOT EXISTS "shift_handover_logs" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "shift_name" VARCHAR(40) NOT NULL DEFAULT 'Morning',
  "opened_by" VARCHAR(120) NOT NULL,
  "closed_by" VARCHAR(120),
  "opening_cash" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "cash_collected" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "upi_collected" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "card_collected" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "petty_cash_spent" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "expected_cash" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "actual_cash" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "variance" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "variance_reason" VARCHAR(255),
  "handover_notes" TEXT,
  "signed_off" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "shift_handover_prop_idx" ON "shift_handover_logs"("property_id", "created_at");

CREATE TABLE IF NOT EXISTS "property_expenses" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "category" VARCHAR(60) NOT NULL DEFAULT 'UTILITIES',
  "title" VARCHAR(160) NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "payment_method" VARCHAR(40) NOT NULL DEFAULT 'CASH',
  "vendor_name" VARCHAR(120),
  "receipt_url" VARCHAR(512),
  "expense_date" DATE NOT NULL,
  "recorded_by" VARCHAR(120),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "property_expenses_prop_idx" ON "property_expenses"("property_id", "expense_date");

CREATE TABLE IF NOT EXISTS "room_maintenance_tickets" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "room_number" VARCHAR(20) NOT NULL,
  "issue_description" TEXT NOT NULL,
  "severity" VARCHAR(30) NOT NULL DEFAULT 'MEDIUM',
  "status" VARCHAR(30) NOT NULL DEFAULT 'OPEN',
  "is_out_of_order" BOOLEAN NOT NULL DEFAULT false,
  "ooo_start_date" DATE,
  "ooo_end_date" DATE,
  "reported_by" VARCHAR(120),
  "resolved_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "room_maintenance_prop_idx" ON "room_maintenance_tickets"("property_id", "status");

CREATE TABLE IF NOT EXISTS "lost_and_found_items" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "room_number" VARCHAR(20) NOT NULL,
  "item_name" VARCHAR(160) NOT NULL,
  "location_found" VARCHAR(120),
  "found_by" VARCHAR(120),
  "status" VARCHAR(30) NOT NULL DEFAULT 'FOUND',
  "guest_name" VARCHAR(120),
  "guest_phone" VARCHAR(40),
  "claimed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "lost_found_prop_idx" ON "lost_and_found_items"("property_id");

CREATE TABLE IF NOT EXISTS "staff_role_permissions" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "role_name" VARCHAR(60) NOT NULL,
  "permissions_json" JSONB NOT NULL DEFAULT '[]',
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE,
  UNIQUE ("property_id", "role_name")
);
CREATE INDEX IF NOT EXISTS "staff_role_perms_prop_idx" ON "staff_role_permissions"("property_id");

CREATE TABLE IF NOT EXISTS "system_audit_logs" (
  "id" UUID PRIMARY KEY,
  "property_id" UUID NOT NULL,
  "user_name" VARCHAR(120) NOT NULL,
  "action_type" VARCHAR(60) NOT NULL,
  "entity_type" VARCHAR(60) NOT NULL,
  "entity_id" VARCHAR(60),
  "details" TEXT,
  "before_json" JSONB,
  "after_json" JSONB,
  "ip_address" VARCHAR(60),
  "device_info" VARCHAR(120),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("property_id") REFERENCES "hotel_properties"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "system_audit_prop_idx" ON "system_audit_logs"("property_id", "created_at");
