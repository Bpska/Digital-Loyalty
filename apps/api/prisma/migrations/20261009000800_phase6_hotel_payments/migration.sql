CREATE TYPE "HotelGatewayPaymentStatus" AS ENUM ('CREATED','AUTHORIZED','CAPTURED','FAILED','PARTIALLY_REFUNDED','REFUNDED');
CREATE TYPE "HotelRefundStatus" AS ENUM ('PENDING','PROCESSED','FAILED');
ALTER TABLE "hotel_bookings" ADD COLUMN "advance_amount" DECIMAL(14,2) NOT NULL DEFAULT 0, ADD COLUMN "payment_expires_at" TIMESTAMPTZ(3);
ALTER TABLE "hotel_bookings" ADD CONSTRAINT "hotel_booking_advance_check" CHECK ("advance_amount">=0 AND "advance_amount"<="grand_total");

CREATE TABLE "hotel_gateway_payments" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"booking_id" UUID NOT NULL,"provider" VARCHAR(40) NOT NULL DEFAULT 'RAZORPAY',"provider_order_id" VARCHAR(100) UNIQUE,"provider_payment_id" VARCHAR(100) UNIQUE,"receipt" VARCHAR(80) NOT NULL UNIQUE,"amount" DECIMAL(14,2) NOT NULL,"currency" CHAR(3) NOT NULL DEFAULT 'INR',"status" "HotelGatewayPaymentStatus" NOT NULL DEFAULT 'CREATED',"failure_code" VARCHAR(100),"failure_message" VARCHAR(500),"provider_payload" JSONB,"captured_at" TIMESTAMPTZ(3),"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMPTZ(3) NOT NULL,
 FOREIGN KEY("booking_id") REFERENCES "hotel_bookings"("id") ON DELETE RESTRICT, CONSTRAINT "hotel_gateway_payment_amount_check" CHECK ("amount">0)
);
CREATE INDEX "hotel_gateway_payments_business_booking_status_idx" ON "hotel_gateway_payments"("business_id","booking_id","status");

CREATE TABLE "hotel_refunds" (
 "id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"booking_id" UUID NOT NULL,"payment_id" UUID NOT NULL,"provider_refund_id" VARCHAR(100) UNIQUE,"amount" DECIMAL(14,2) NOT NULL,"penalty_amount" DECIMAL(14,2) NOT NULL,"status" "HotelRefundStatus" NOT NULL DEFAULT 'PENDING',"reason" VARCHAR(500),"provider_payload" JSONB,"processed_at" TIMESTAMPTZ(3),"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMPTZ(3) NOT NULL,
 FOREIGN KEY("booking_id") REFERENCES "hotel_bookings"("id") ON DELETE RESTRICT, FOREIGN KEY("payment_id") REFERENCES "hotel_gateway_payments"("id") ON DELETE RESTRICT, CONSTRAINT "hotel_refund_amount_check" CHECK ("amount">=0 AND "penalty_amount">=0)
);
CREATE INDEX "hotel_refunds_business_booking_status_idx" ON "hotel_refunds"("business_id","booking_id","status");

CREATE TABLE "hotel_payment_webhooks" ("id" UUID PRIMARY KEY,"provider_event_id" VARCHAR(120) NOT NULL UNIQUE,"event_type" VARCHAR(100) NOT NULL,"payload" JSONB NOT NULL,"processed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);

DO $$ DECLARE table_name text; BEGIN FOREACH table_name IN ARRAY ARRAY['hotel_gateway_payments','hotel_refunds'] LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',table_name); EXECUTE format('CREATE POLICY %I ON %I USING (business_id = NULLIF(current_setting(''app.business_id'',true),'''')::uuid) WITH CHECK (business_id = NULLIF(current_setting(''app.business_id'',true),'''')::uuid)',table_name||'_tenant_policy',table_name); END LOOP; END $$;
