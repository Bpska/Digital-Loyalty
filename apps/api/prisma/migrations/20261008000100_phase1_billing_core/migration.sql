-- CreateEnum
CREATE TYPE "IndustryPack" AS ENUM ('RESTAURANT', 'CAFE', 'RETAIL', 'PHARMACY', 'CLINIC', 'HOTEL');

-- CreateEnum
CREATE TYPE "TaxRegistration" AS ENUM ('REGULAR', 'COMPOSITION', 'UNREGISTERED');

-- CreateEnum
CREATE TYPE "StockLocationKind" AS ENUM ('STORE', 'KITCHEN', 'WAREHOUSE', 'PHARMACY', 'BAR', 'DISPLAY');

-- CreateEnum
CREATE TYPE "ItemKind" AS ENUM ('GOODS', 'SERVICE', 'RECIPE', 'COMBO', 'ROOM_CHARGE');

-- CreateEnum
CREATE TYPE "SalesChannel" AS ENUM ('COUNTER', 'DINE_IN', 'TAKEAWAY', 'TABLE_QR', 'ONLINE', 'ROOM');

-- CreateEnum
CREATE TYPE "SalesDocumentType" AS ENUM ('ORDER', 'INVOICE', 'CREDIT_NOTE', 'QUOTE', 'FOLIO');

-- CreateEnum
CREATE TYPE "SalesDocumentStatus" AS ENUM ('DRAFT', 'OPEN', 'FINALIZED', 'PARTIALLY_PAID', 'PAID', 'VOID', 'CANCELLED');

-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('SALE', 'SALE_RETURN', 'PURCHASE', 'PURCHASE_RETURN', 'TRANSFER_OUT', 'TRANSFER_IN', 'ADJUSTMENT', 'WASTAGE', 'RECIPE_CONSUMPTION', 'OPENING', 'COUNT_VARIANCE', 'RESERVE', 'RELEASE');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'UPI', 'CARD', 'WALLET', 'CREDIT', 'ROOM', 'HEALTH_CARD', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'CAPTURED', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "DiscountSource" AS ENUM ('MANUAL', 'SCHEME', 'COUPON', 'LOYALTY_REWARD');

-- CreateEnum
CREATE TYPE "CashDrawerStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateTable
CREATE TABLE "business_industry_packs" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "pack" "IndustryPack" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "schema_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "business_industry_packs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_tax_profiles" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "gstin" VARCHAR(15),
    "state_code" CHAR(2) NOT NULL,
    "registration" "TaxRegistration" NOT NULL,
    "e_invoice_enabled" BOOLEAN NOT NULL DEFAULT false,
    "e_way_bill_enabled" BOOLEAN NOT NULL DEFAULT false,
    "default_place_of_supply" CHAR(2) NOT NULL,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "business_tax_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_locations" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "kind" "StockLocationKind" NOT NULL,
    "allow_negative" BOOLEAN NOT NULL DEFAULT false,
    "is_sellable" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stock_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_terminals" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "default_location_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "invoice_series_prefix" VARCHAR(24) NOT NULL,
    "printer_config" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_terminals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "number_series" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "terminal_id" UUID,
    "doc_type" "SalesDocumentType" NOT NULL,
    "financial_year" VARCHAR(9) NOT NULL,
    "prefix" VARCHAR(24) NOT NULL,
    "next_number" BIGINT NOT NULL DEFAULT 1,
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "number_series_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "units" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "code" VARCHAR(20) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "decimal_places" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_rates" (
    "id" UUID NOT NULL,
    "business_id" UUID,
    "name" VARCHAR(80) NOT NULL,
    "rate" DECIMAL(14,4) NOT NULL,
    "cess" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "is_exempt" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tax_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_categories" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "parent_id" UUID,
    "name" VARCHAR(120) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "item_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "items" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "category_id" UUID,
    "base_unit_id" UUID NOT NULL,
    "tax_rate_id" UUID,
    "name" VARCHAR(200) NOT NULL,
    "short_name" VARCHAR(80),
    "kind" "ItemKind" NOT NULL,
    "brand" VARCHAR(100),
    "hsn_sac" VARCHAR(16),
    "price_includes_tax" BOOLEAN NOT NULL DEFAULT false,
    "mrp" DECIMAL(14,2),
    "tracks_stock" BOOLEAN NOT NULL DEFAULT true,
    "tracks_batches" BOOLEAN NOT NULL DEFAULT false,
    "tracks_expiry" BOOLEAN NOT NULL DEFAULT false,
    "tracks_serial" BOOLEAN NOT NULL DEFAULT false,
    "sells_by_weight" BOOLEAN NOT NULL DEFAULT false,
    "requires_prescription" BOOLEAN NOT NULL DEFAULT false,
    "drug_schedule" VARCHAR(16),
    "is_veg" BOOLEAN,
    "mrp_enforced" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_variants" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "sku" VARCHAR(80) NOT NULL,
    "barcode" VARCHAR(80),
    "attributes" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "item_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_unit_conversions" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "factor_to_base" DECIMAL(14,4) NOT NULL,
    "is_purchase_unit" BOOLEAN NOT NULL DEFAULT false,
    "is_sales_unit" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "item_unit_conversions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_lists" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'INR',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "price_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_list_items" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "price_list_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "branch_id" UUID,
    "channel" "SalesChannel",
    "price" DECIMAL(14,2) NOT NULL,
    "valid_from" TIMESTAMPTZ(3) NOT NULL,
    "valid_to" TIMESTAMPTZ(3),

    CONSTRAINT "price_list_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_batches" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_no" VARCHAR(80) NOT NULL,
    "mfg_date" DATE,
    "expiry_date" DATE,
    "mrp" DECIMAL(14,2),
    "purchase_rate" DECIMAL(14,2),
    "supplier_id" UUID,

    CONSTRAINT "stock_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_balances" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_id" UUID,
    "on_hand" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "reserved" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "avg_cost" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stock_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_ledger" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "balance_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_id" UUID,
    "qty_delta" DECIMAL(14,4) NOT NULL,
    "unit_cost" DECIMAL(14,4) NOT NULL,
    "movement_type" "StockMovementType" NOT NULL,
    "ref_type" VARCHAR(60) NOT NULL,
    "ref_id" UUID NOT NULL,
    "reversal_of_id" UUID,
    "actor_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_documents" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "terminal_id" UUID,
    "doc_type" "SalesDocumentType" NOT NULL,
    "doc_no" VARCHAR(64),
    "channel" "SalesChannel" NOT NULL,
    "status" "SalesDocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "customer_id" UUID,
    "place_of_supply" CHAR(2) NOT NULL,
    "subtotal" DECIMAL(14,2) NOT NULL,
    "discount_total" DECIMAL(14,2) NOT NULL,
    "taxable_total" DECIMAL(14,2) NOT NULL,
    "cgst" DECIMAL(14,2) NOT NULL,
    "sgst" DECIMAL(14,2) NOT NULL,
    "igst" DECIMAL(14,2) NOT NULL,
    "cess" DECIMAL(14,2) NOT NULL,
    "round_off" DECIMAL(14,2) NOT NULL,
    "grand_total" DECIMAL(14,2) NOT NULL,
    "paid_total" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "balance_due" DECIMAL(14,2) NOT NULL,
    "idempotency_key" VARCHAR(128) NOT NULL,
    "calculation_version" INTEGER NOT NULL DEFAULT 1,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finalized_at" TIMESTAMPTZ(3),

    CONSTRAINT "sales_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_lines" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_id" UUID,
    "unit_id" UUID NOT NULL,
    "qty" DECIMAL(14,4) NOT NULL,
    "base_qty" DECIMAL(14,4) NOT NULL,
    "mrp" DECIMAL(14,2),
    "unit_price" DECIMAL(14,2) NOT NULL,
    "discount" DECIMAL(14,2) NOT NULL,
    "taxable_value" DECIMAL(14,2) NOT NULL,
    "tax_rate" DECIMAL(14,4) NOT NULL,
    "cgst" DECIMAL(14,2) NOT NULL,
    "sgst" DECIMAL(14,2) NOT NULL,
    "igst" DECIMAL(14,2) NOT NULL,
    "cess" DECIMAL(14,2) NOT NULL,
    "line_total" DECIMAL(14,2) NOT NULL,
    "hsn_sac" VARCHAR(16),
    "note" VARCHAR(500),

    CONSTRAINT "sales_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discount_applications" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "line_id" UUID,
    "source" "DiscountSource" NOT NULL,
    "source_ref" VARCHAR(120),
    "amount" DECIMAL(14,2) NOT NULL,
    "approved_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discount_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_payments" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "reference" VARCHAR(160),
    "status" "PaymentStatus" NOT NULL DEFAULT 'CAPTURED',
    "received_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_drawer_sessions" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "terminal_id" UUID NOT NULL,
    "status" "CashDrawerStatus" NOT NULL DEFAULT 'OPEN',
    "opening_float" DECIMAL(14,2) NOT NULL,
    "expected_cash" DECIMAL(14,2),
    "counted_cash" DECIMAL(14,2),
    "variance" DECIMAL(14,2),
    "opened_by" UUID NOT NULL,
    "closed_by" UUID,
    "opened_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "cash_drawer_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "business_industry_packs_business_id_enabled_idx" ON "business_industry_packs"("business_id", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "business_industry_packs_business_id_pack_key" ON "business_industry_packs"("business_id", "pack");

-- CreateIndex
CREATE INDEX "business_tax_profiles_business_id_effective_from_idx" ON "business_tax_profiles"("business_id", "effective_from");

-- CreateIndex
CREATE INDEX "stock_locations_business_id_branch_id_is_active_idx" ON "stock_locations"("business_id", "branch_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "stock_locations_business_id_branch_id_name_key" ON "stock_locations"("business_id", "branch_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "billing_terminals_business_id_branch_id_name_key" ON "billing_terminals"("business_id", "branch_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "number_series_business_id_branch_id_terminal_id_doc_type_fi_key" ON "number_series"("business_id", "branch_id", "terminal_id", "doc_type", "financial_year");

-- CreateIndex
CREATE UNIQUE INDEX "units_business_id_code_key" ON "units"("business_id", "code");

-- CreateIndex
CREATE INDEX "tax_rates_business_id_effective_from_idx" ON "tax_rates"("business_id", "effective_from");

-- CreateIndex
CREATE UNIQUE INDEX "item_categories_business_id_parent_id_name_key" ON "item_categories"("business_id", "parent_id", "name");

-- CreateIndex
CREATE INDEX "items_business_id_is_active_name_idx" ON "items"("business_id", "is_active", "name");

-- CreateIndex
CREATE INDEX "item_variants_business_id_barcode_idx" ON "item_variants"("business_id", "barcode");

-- CreateIndex
CREATE UNIQUE INDEX "item_variants_business_id_sku_key" ON "item_variants"("business_id", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "item_unit_conversions_variant_id_unit_id_key" ON "item_unit_conversions"("variant_id", "unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "price_lists_business_id_name_key" ON "price_lists"("business_id", "name");

-- CreateIndex
CREATE INDEX "price_list_items_business_id_variant_id_branch_id_channel_v_idx" ON "price_list_items"("business_id", "variant_id", "branch_id", "channel", "valid_from");

-- CreateIndex
CREATE INDEX "stock_batches_business_id_variant_id_expiry_date_idx" ON "stock_batches"("business_id", "variant_id", "expiry_date");

-- CreateIndex
CREATE UNIQUE INDEX "stock_batches_business_id_variant_id_batch_no_key" ON "stock_batches"("business_id", "variant_id", "batch_no");

-- CreateIndex
CREATE INDEX "stock_balances_business_id_location_id_variant_id_idx" ON "stock_balances"("business_id", "location_id", "variant_id");

-- CreateIndex
CREATE INDEX "stock_ledger_business_id_location_id_variant_id_created_at_idx" ON "stock_ledger"("business_id", "location_id", "variant_id", "created_at");

-- CreateIndex
CREATE INDEX "stock_ledger_business_id_ref_type_ref_id_idx" ON "stock_ledger"("business_id", "ref_type", "ref_id");

-- CreateIndex
CREATE INDEX "sales_documents_business_id_branch_id_created_at_id_idx" ON "sales_documents"("business_id", "branch_id", "created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_documents_business_id_idempotency_key_key" ON "sales_documents"("business_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "sales_documents_business_id_doc_no_key" ON "sales_documents"("business_id", "doc_no");

-- CreateIndex
CREATE INDEX "sales_lines_business_id_document_id_idx" ON "sales_lines"("business_id", "document_id");

-- CreateIndex
CREATE INDEX "discount_applications_business_id_document_id_idx" ON "discount_applications"("business_id", "document_id");

-- CreateIndex
CREATE INDEX "billing_payments_business_id_document_id_created_at_idx" ON "billing_payments"("business_id", "document_id", "created_at");

-- CreateIndex
CREATE INDEX "cash_drawer_sessions_business_id_terminal_id_status_idx" ON "cash_drawer_sessions"("business_id", "terminal_id", "status");

-- AddForeignKey
ALTER TABLE "business_industry_packs" ADD CONSTRAINT "business_industry_packs_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_tax_profiles" ADD CONSTRAINT "business_tax_profiles_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_locations" ADD CONSTRAINT "stock_locations_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_terminals" ADD CONSTRAINT "billing_terminals_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_terminals" ADD CONSTRAINT "billing_terminals_default_location_id_fkey" FOREIGN KEY ("default_location_id") REFERENCES "stock_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "number_series" ADD CONSTRAINT "number_series_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "number_series" ADD CONSTRAINT "number_series_terminal_id_fkey" FOREIGN KEY ("terminal_id") REFERENCES "billing_terminals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_categories" ADD CONSTRAINT "item_categories_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_categories" ADD CONSTRAINT "item_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "item_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "item_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_base_unit_id_fkey" FOREIGN KEY ("base_unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "items" ADD CONSTRAINT "items_tax_rate_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_variants" ADD CONSTRAINT "item_variants_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_unit_conversions" ADD CONSTRAINT "item_unit_conversions_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "item_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_unit_conversions" ADD CONSTRAINT "item_unit_conversions_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_lists" ADD CONSTRAINT "price_lists_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_list_items" ADD CONSTRAINT "price_list_items_price_list_id_fkey" FOREIGN KEY ("price_list_id") REFERENCES "price_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_list_items" ADD CONSTRAINT "price_list_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "item_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_list_items" ADD CONSTRAINT "price_list_items_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_batches" ADD CONSTRAINT "stock_batches_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_batches" ADD CONSTRAINT "stock_batches_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "item_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balances_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balances_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "stock_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balances_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "item_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balances_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "stock_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "stock_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_balance_id_fkey" FOREIGN KEY ("balance_id") REFERENCES "stock_balances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "item_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "stock_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_terminal_id_fkey" FOREIGN KEY ("terminal_id") REFERENCES "billing_terminals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_lines" ADD CONSTRAINT "sales_lines_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "sales_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_lines" ADD CONSTRAINT "sales_lines_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "item_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_lines" ADD CONSTRAINT "sales_lines_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "stock_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_lines" ADD CONSTRAINT "sales_lines_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discount_applications" ADD CONSTRAINT "discount_applications_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "sales_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discount_applications" ADD CONSTRAINT "discount_applications_line_id_fkey" FOREIGN KEY ("line_id") REFERENCES "sales_lines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payments_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "sales_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_drawer_sessions" ADD CONSTRAINT "cash_drawer_sessions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_drawer_sessions" ADD CONSTRAINT "cash_drawer_sessions_terminal_id_fkey" FOREIGN KEY ("terminal_id") REFERENCES "billing_terminals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Cross-scope foreign keys retained as scalar fields in Prisma.
ALTER TABLE "stock_locations" ADD CONSTRAINT "stock_locations_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT;
ALTER TABLE "billing_terminals" ADD CONSTRAINT "billing_terminals_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT;
ALTER TABLE "number_series" ADD CONSTRAINT "number_series_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT;
ALTER TABLE "item_variants" ADD CONSTRAINT "item_variants_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE;
ALTER TABLE "item_unit_conversions" ADD CONSTRAINT "item_unit_conversions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE;
ALTER TABLE "price_list_items" ADD CONSTRAINT "price_list_items_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE;
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT;
ALTER TABLE "sales_lines" ADD CONSTRAINT "sales_lines_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT;
ALTER TABLE "discount_applications" ADD CONSTRAINT "discount_applications_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT;

CREATE UNIQUE INDEX "stock_balances_unbatched_key" ON "stock_balances" ("location_id", "variant_id") WHERE "batch_id" IS NULL;
CREATE UNIQUE INDEX "stock_balances_batched_key" ON "stock_balances" ("location_id", "variant_id", "batch_id") WHERE "batch_id" IS NOT NULL;

ALTER TABLE "items" ADD CONSTRAINT "items_capabilities_check" CHECK (NOT "tracks_expiry" OR "tracks_batches");
ALTER TABLE "items" ADD CONSTRAINT "items_service_stock_check" CHECK ("kind" <> 'SERVICE' OR NOT "tracks_stock");
ALTER TABLE "item_unit_conversions" ADD CONSTRAINT "item_unit_factor_positive" CHECK ("factor_to_base" > 0);
ALTER TABLE "price_list_items" ADD CONSTRAINT "price_list_item_price_nonnegative" CHECK ("price" >= 0);
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balance_reserved_nonnegative" CHECK ("reserved" >= 0);
ALTER TABLE "stock_ledger" ADD CONSTRAINT "stock_ledger_nonzero" CHECK ("qty_delta" <> 0);
ALTER TABLE "sales_lines" ADD CONSTRAINT "sales_line_qty_positive" CHECK ("qty" > 0 AND "base_qty" > 0);
ALTER TABLE "billing_payments" ADD CONSTRAINT "billing_payment_nonzero" CHECK ("amount" <> 0);

-- Tenant isolation. The application role must set app.business_id inside a transaction.
DO $rls$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'business_industry_packs','business_tax_profiles','stock_locations','billing_terminals',
    'number_series','units','item_categories','items','item_variants','item_unit_conversions',
    'price_lists','price_list_items','stock_batches','stock_balances','stock_ledger',
    'sales_documents','sales_lines','discount_applications','billing_payments','cash_drawer_sessions'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY %I ON %I USING (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid) WITH CHECK (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid)', table_name || '_tenant_policy', table_name);
  END LOOP;
END $rls$;

ALTER TABLE "tax_rates" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tax_rates_tenant_select" ON "tax_rates" FOR SELECT USING ("business_id" IS NULL OR "business_id" = NULLIF(current_setting('app.business_id', true), '')::uuid);
CREATE POLICY "tax_rates_tenant_write" ON "tax_rates" FOR ALL USING ("business_id" = NULLIF(current_setting('app.business_id', true), '')::uuid) WITH CHECK ("business_id" = NULLIF(current_setting('app.business_id', true), '')::uuid);
