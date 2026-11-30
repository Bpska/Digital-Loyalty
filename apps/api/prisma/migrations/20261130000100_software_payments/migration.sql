CREATE TYPE "SoftwareBillingCycle" AS ENUM ('MONTHLY', 'YEARLY');
CREATE TABLE "software_payments" (
  "id" UUID NOT NULL PRIMARY KEY,
  "business_id" UUID NOT NULL REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "plan_id" UUID NOT NULL REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "subscription_id" UUID REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "plan_name" VARCHAR(100) NOT NULL,
  "billing_cycle" "SoftwareBillingCycle" NOT NULL,
  "amount_paise" INTEGER NOT NULL CHECK ("amount_paise" > 0),
  "refunded_paise" INTEGER NOT NULL DEFAULT 0 CHECK ("refunded_paise" >= 0 AND "refunded_paise" <= "amount_paise"),
  "currency" CHAR(3) NOT NULL DEFAULT 'INR',
  "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "gateway" VARCHAR(20) NOT NULL,
  "gateway_order_id" VARCHAR(100), "gateway_payment_id" VARCHAR(100),
  "reference" VARCHAR(160), "method" VARCHAR(40), "note" VARCHAR(500), "failure_reason" VARCHAR(500),
  "paid_at" TIMESTAMPTZ(3), "period_start" TIMESTAMPTZ(3), "period_end" TIMESTAMPTZ(3),
  "created_by" UUID, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL
);
CREATE UNIQUE INDEX "software_payments_gateway_order_id_key" ON "software_payments"("gateway_order_id");
CREATE UNIQUE INDEX "software_payments_gateway_payment_id_key" ON "software_payments"("gateway_payment_id");
CREATE UNIQUE INDEX "software_payments_reference_key" ON "software_payments"("reference");
CREATE INDEX "software_payments_business_id_created_at_idx" ON "software_payments"("business_id", "created_at");
CREATE INDEX "software_payments_status_created_at_idx" ON "software_payments"("status", "created_at");
