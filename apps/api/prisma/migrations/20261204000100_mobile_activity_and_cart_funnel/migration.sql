-- CreateEnum
CREATE TYPE "CartFunnelStatus" AS ENUM (
  'IN_CART',
  'CHECKOUT_STARTED',
  'PENDING',
  'FAILED',
  'ABANDONED',
  'REMOVED',
  'COMPLETED'
);

-- CreateEnum
CREATE TYPE "CartFunnelItemType" AS ENUM (
  'HOTEL',
  'SERVICE',
  'CAFE',
  'DINING',
  'OTHER'
);

-- CreateTable
CREATE TABLE "mobile_activity_events" (
  "id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "event_id" VARCHAR(128) NOT NULL,
  "client_session_id" VARCHAR(128) NOT NULL,
  "screen_name" VARCHAR(160) NOT NULL,
  "route_path" VARCHAR(255),
  "business_id" UUID,
  "business_code" VARCHAR(9),
  "visit_count" INTEGER NOT NULL DEFAULT 1,
  "active_duration_ms" INTEGER NOT NULL DEFAULT 0,
  "started_at" TIMESTAMPTZ(3) NOT NULL,
  "ended_at" TIMESTAMPTZ(3) NOT NULL,
  "stop_reason" VARCHAR(48),
  "platform" VARCHAR(32),
  "app_version" VARCHAR(40),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "mobile_activity_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_funnel_items" (
  "id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "business_id" UUID,
  "business_code" VARCHAR(9),
  "cart_key" VARCHAR(160) NOT NULL,
  "cart_item_key" VARCHAR(200) NOT NULL,
  "item_type" "CartFunnelItemType" NOT NULL DEFAULT 'OTHER',
  "item_id" VARCHAR(160),
  "item_name" VARCHAR(240) NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "amount_paise" INTEGER,
  "currency" CHAR(3) NOT NULL DEFAULT 'INR',
  "checkout_attempt_id" VARCHAR(160),
  "order_or_booking_id" VARCHAR(160),
  "status" "CartFunnelStatus" NOT NULL DEFAULT 'IN_CART',
  "latest_failure_code" VARCHAR(80),
  "latest_failure_reason" VARCHAR(240),
  "latest_failure_at" TIMESTAMPTZ(3),
  "added_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_activity_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checkout_started_at" TIMESTAMPTZ(3),
  "pending_at" TIMESTAMPTZ(3),
  "completed_at" TIMESTAMPTZ(3),
  "removed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cart_funnel_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_funnel_events" (
  "id" UUID NOT NULL,
  "funnel_item_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "business_id" UUID,
  "business_code" VARCHAR(9),
  "dedup_key" VARCHAR(200) NOT NULL,
  "stage" "CartFunnelStatus" NOT NULL,
  "event_type" VARCHAR(64) NOT NULL,
  "reason_code" VARCHAR(80),
  "reason_label" VARCHAR(240),
  "checkout_attempt_id" VARCHAR(160),
  "order_or_booking_id" VARCHAR(160),
  "source" VARCHAR(32) NOT NULL DEFAULT 'MOBILE',
  "metadata" JSONB,
  "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cart_funnel_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mobile_activity_events_customer_id_event_id_key" ON "mobile_activity_events"("customer_id", "event_id");
CREATE INDEX "mobile_activity_events_customer_id_started_at_idx" ON "mobile_activity_events"("customer_id", "started_at");
CREATE INDEX "mobile_activity_events_business_id_started_at_idx" ON "mobile_activity_events"("business_id", "started_at");
CREATE INDEX "mobile_activity_events_business_code_started_at_idx" ON "mobile_activity_events"("business_code", "started_at");
CREATE INDEX "mobile_activity_events_screen_name_started_at_idx" ON "mobile_activity_events"("screen_name", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "cart_funnel_items_customer_id_cart_item_key_key" ON "cart_funnel_items"("customer_id", "cart_item_key");
CREATE INDEX "cart_funnel_items_customer_id_last_activity_at_idx" ON "cart_funnel_items"("customer_id", "last_activity_at");
CREATE INDEX "cart_funnel_items_business_id_status_last_activity_at_idx" ON "cart_funnel_items"("business_id", "status", "last_activity_at");
CREATE INDEX "cart_funnel_items_business_code_status_last_activity_at_idx" ON "cart_funnel_items"("business_code", "status", "last_activity_at");
CREATE INDEX "cart_funnel_items_status_last_activity_at_idx" ON "cart_funnel_items"("status", "last_activity_at");
CREATE INDEX "cart_funnel_items_order_or_booking_id_idx" ON "cart_funnel_items"("order_or_booking_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_funnel_events_customer_id_dedup_key_key" ON "cart_funnel_events"("customer_id", "dedup_key");
CREATE INDEX "cart_funnel_events_funnel_item_id_occurred_at_idx" ON "cart_funnel_events"("funnel_item_id", "occurred_at");
CREATE INDEX "cart_funnel_events_customer_id_occurred_at_idx" ON "cart_funnel_events"("customer_id", "occurred_at");
CREATE INDEX "cart_funnel_events_business_id_occurred_at_idx" ON "cart_funnel_events"("business_id", "occurred_at");

-- AddForeignKey
ALTER TABLE "mobile_activity_events" ADD CONSTRAINT "mobile_activity_events_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "mobile_activity_events" ADD CONSTRAINT "mobile_activity_events_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_funnel_items" ADD CONSTRAINT "cart_funnel_items_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cart_funnel_items" ADD CONSTRAINT "cart_funnel_items_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_funnel_events" ADD CONSTRAINT "cart_funnel_events_funnel_item_id_fkey" FOREIGN KEY ("funnel_item_id") REFERENCES "cart_funnel_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cart_funnel_events" ADD CONSTRAINT "cart_funnel_events_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cart_funnel_events" ADD CONSTRAINT "cart_funnel_events_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
