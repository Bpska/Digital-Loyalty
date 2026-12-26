-- CreateTable: vip_pass_configs
CREATE TABLE IF NOT EXISTS "vip_pass_configs" (
  "id" UUID NOT NULL,
  "business_id" UUID NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "pass_name" VARCHAR(120) NOT NULL DEFAULT 'Royal VIP Pass',
  "min_spend_threshold" DECIMAL(14,2) NOT NULL DEFAULT 10000,
  "validity_days" INTEGER NOT NULL DEFAULT 365,
  "discount_type" VARCHAR(20) NOT NULL DEFAULT 'PERCENT',
  "discount_value" DECIMAL(14,2) NOT NULL DEFAULT 10,
  "max_discount_per_visit" DECIMAL(14,2),
  "min_bill_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "max_visits_per_pass" INTEGER,
  "require_otp_verification" BOOLEAN NOT NULL DEFAULT true,
  "require_id_match" BOOLEAN NOT NULL DEFAULT true,
  "terms_text" TEXT NOT NULL DEFAULT 'Non-transferable. Original pass holder verification via OTP or ID is required at front desk checkout.',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vip_pass_configs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "vip_pass_configs_business_id_key" ON "vip_pass_configs"("business_id");

-- CreateTable: customer_vip_passes
CREATE TABLE IF NOT EXISTS "customer_vip_passes" (
  "id" UUID NOT NULL,
  "business_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "pass_number" VARCHAR(32) NOT NULL,
  "pass_name" VARCHAR(120) NOT NULL DEFAULT 'Royal VIP Pass',
  "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  "holder_name" VARCHAR(160) NOT NULL,
  "holder_phone" VARCHAR(40),
  "holder_email" VARCHAR(160),
  "qualifying_spend" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "unlocked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "valid_from" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "valid_until" TIMESTAMPTZ(3) NOT NULL,
  "discount_type" VARCHAR(20) NOT NULL DEFAULT 'PERCENT',
  "discount_value" DECIMAL(14,2) NOT NULL DEFAULT 10,
  "max_discount_per_visit" DECIMAL(14,2),
  "min_bill_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "max_visits" INTEGER,
  "visits_used" INTEGER NOT NULL DEFAULT 0,
  "last_used_at" TIMESTAMPTZ(3),
  "revoked_reason" VARCHAR(300),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "customer_vip_passes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "customer_vip_passes_pass_number_key" ON "customer_vip_passes"("pass_number");
CREATE INDEX IF NOT EXISTS "customer_vip_passes_business_id_status_created_at_idx" ON "customer_vip_passes"("business_id", "status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "customer_vip_passes_business_id_customer_id_status_idx" ON "customer_vip_passes"("business_id", "customer_id", "status");
CREATE INDEX IF NOT EXISTS "customer_vip_passes_customer_id_status_idx" ON "customer_vip_passes"("customer_id", "status");

-- CreateTable: vip_pass_redemptions
CREATE TABLE IF NOT EXISTS "vip_pass_redemptions" (
  "id" UUID NOT NULL,
  "business_id" UUID NOT NULL,
  "pass_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "booking_id" UUID,
  "folio_id" UUID,
  "bill_amount" DECIMAL(14,2) NOT NULL,
  "discount_applied" DECIMAL(14,2) NOT NULL,
  "verified_by_user_id" UUID NOT NULL,
  "verification_method" VARCHAR(40) NOT NULL,
  "otp_verified_at" TIMESTAMPTZ(3),
  "id_verified_last4" VARCHAR(12),
  "idempotency_key" VARCHAR(120) NOT NULL,
  "redeemed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vip_pass_redemptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "vip_pass_redemptions_pass_id_fkey" FOREIGN KEY ("pass_id") REFERENCES "customer_vip_passes"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "vip_pass_redemptions_business_id_idempotency_key_key" ON "vip_pass_redemptions"("business_id", "idempotency_key");
CREATE INDEX IF NOT EXISTS "vip_pass_redemptions_business_id_redeemed_at_idx" ON "vip_pass_redemptions"("business_id", "redeemed_at" DESC);
CREATE INDEX IF NOT EXISTS "vip_pass_redemptions_pass_id_redeemed_at_idx" ON "vip_pass_redemptions"("pass_id", "redeemed_at" DESC);

-- CreateTable: vip_pass_otp_challenges
CREATE TABLE IF NOT EXISTS "vip_pass_otp_challenges" (
  "id" UUID NOT NULL,
  "business_id" UUID NOT NULL,
  "pass_id" UUID NOT NULL,
  "code_hash" VARCHAR(128) NOT NULL,
  "sent_to" VARCHAR(160) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "max_attempts" INTEGER NOT NULL DEFAULT 5,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "consumed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vip_pass_otp_challenges_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "vip_pass_otp_challenges_pass_id_fkey" FOREIGN KEY ("pass_id") REFERENCES "customer_vip_passes"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "vip_pass_otp_challenges_business_id_pass_id_created_at_idx" ON "vip_pass_otp_challenges"("business_id", "pass_id", "created_at" DESC);
