CREATE TYPE "OfflineOperationStatus" AS ENUM ('RECEIVED','APPLIED','CONFLICT','REJECTED');
CREATE TYPE "GstExportType" AS ENUM ('GSTR1_JSON','SALES_REGISTER_JSON');
CREATE TYPE "GstExportStatus" AS ENUM ('GENERATED','DOWNLOADED','VOID');
CREATE TYPE "LoyaltyTransactionType" AS ENUM ('EARN','REDEEM','ADJUST','EXPIRE','REVERSE');

CREATE TABLE "offline_terminals" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "branch_id" UUID NOT NULL,
  "terminal_id" UUID NOT NULL, "device_id" VARCHAR(160) NOT NULL, "label" VARCHAR(160) NOT NULL,
  "secret_hash" CHAR(64) NOT NULL, "last_sync_cursor" TIMESTAMPTZ(3), "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revoked_at" TIMESTAMPTZ(3), "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL, UNIQUE ("business_id","device_id"),
  FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
  FOREIGN KEY ("terminal_id") REFERENCES "billing_terminals"("id") ON DELETE RESTRICT
);
CREATE INDEX "offline_terminals_business_branch_revoked_idx" ON "offline_terminals"("business_id","branch_id","revoked_at");

CREATE TABLE "offline_operations" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "offline_terminal_id" UUID NOT NULL,
  "client_operation_id" UUID NOT NULL, "operation_type" VARCHAR(80) NOT NULL, "payload_hash" CHAR(64) NOT NULL,
  "payload" JSONB NOT NULL, "status" "OfflineOperationStatus" NOT NULL DEFAULT 'RECEIVED', "result" JSONB,
  "conflict_code" VARCHAR(80), "conflict_message" VARCHAR(500), "occurred_at" TIMESTAMPTZ(3) NOT NULL,
  "applied_at" TIMESTAMPTZ(3), "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("business_id","client_operation_id"),
  FOREIGN KEY ("offline_terminal_id") REFERENCES "offline_terminals"("id") ON DELETE RESTRICT
);
CREATE INDEX "offline_operations_business_terminal_created_idx" ON "offline_operations"("business_id","offline_terminal_id","created_at");

CREATE TABLE "gst_exports" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "type" "GstExportType" NOT NULL,
  "status" "GstExportStatus" NOT NULL DEFAULT 'GENERATED', "period_from" DATE NOT NULL, "period_to" DATE NOT NULL,
  "schema_version" VARCHAR(30) NOT NULL, "checksum" CHAR(64) NOT NULL, "payload" JSONB NOT NULL,
  "invoice_count" INTEGER NOT NULL, "taxable_total" DECIMAL(14,2) NOT NULL, "tax_total" DECIMAL(14,2) NOT NULL,
  "generated_by" UUID NOT NULL, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "gst_exports_business_period_idx" ON "gst_exports"("business_id","period_from","period_to","created_at");

CREATE TABLE "loyalty_programs" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL UNIQUE, "name" VARCHAR(120) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true, "earn_points_per_rupee" DECIMAL(10,4) NOT NULL DEFAULT 1,
  "redemption_value_per_point" DECIMAL(10,4) NOT NULL DEFAULT 0.25, "min_redeem_points" INTEGER NOT NULL DEFAULT 100,
  "max_redeem_percent" DECIMAL(5,2) NOT NULL DEFAULT 20, "points_validity_days" INTEGER,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "loyalty_program_rules_check" CHECK ("earn_points_per_rupee">=0 AND "redemption_value_per_point">0 AND "min_redeem_points">=0 AND "max_redeem_percent" BETWEEN 0 AND 100)
);
CREATE TABLE "loyalty_wallets" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "customer_id" UUID NOT NULL,
  "points_balance" INTEGER NOT NULL DEFAULT 0, "lifetime_earned" INTEGER NOT NULL DEFAULT 0,
  "lifetime_redeemed" INTEGER NOT NULL DEFAULT 0, "version" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(3) NOT NULL,
  UNIQUE ("business_id","customer_id"), FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE RESTRICT,
  CONSTRAINT "loyalty_wallet_balance_check" CHECK ("points_balance">=0)
);
CREATE INDEX "loyalty_wallets_customer_updated_idx" ON "loyalty_wallets"("customer_id","updated_at");
CREATE TABLE "loyalty_transactions" (
  "id" UUID PRIMARY KEY, "business_id" UUID NOT NULL, "wallet_id" UUID NOT NULL,
  "type" "LoyaltyTransactionType" NOT NULL, "points" INTEGER NOT NULL, "balance_after" INTEGER NOT NULL,
  "monetary_value" DECIMAL(14,2) NOT NULL DEFAULT 0, "source_type" VARCHAR(60) NOT NULL,
  "source_id" UUID NOT NULL, "idempotency_key" VARCHAR(160) NOT NULL, "expires_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("business_id","idempotency_key"), FOREIGN KEY ("wallet_id") REFERENCES "loyalty_wallets"("id") ON DELETE RESTRICT
);
CREATE INDEX "loyalty_transactions_business_wallet_created_idx" ON "loyalty_transactions"("business_id","wallet_id","created_at");
CREATE INDEX "loyalty_transactions_expiry_idx" ON "loyalty_transactions"("expires_at","type");

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['offline_terminals','offline_operations','gst_exports','loyalty_programs','loyalty_wallets','loyalty_transactions']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('CREATE POLICY %I ON %I USING (business_id=NULLIF(current_setting(''app.business_id'',true),'''')::uuid) WITH CHECK (business_id=NULLIF(current_setting(''app.business_id'',true),'''')::uuid)',t||'_tenant_policy',t);
  END LOOP;
END $$;
