-- CreateEnum
CREATE TYPE "PurchaseOrderStatus" AS ENUM ('DRAFT', 'SENT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GoodsReceiptStatus" AS ENUM ('DRAFT', 'POSTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "PurchaseBillStatus" AS ENUM ('DRAFT', 'POSTED', 'PARTIALLY_PAID', 'PAID', 'VOID');

-- CreateEnum
CREATE TYPE "PurchaseReturnStatus" AS ENUM ('DRAFT', 'POSTED', 'SETTLED', 'VOID');

-- CreateEnum
CREATE TYPE "StockTransferStatus" AS ENUM ('DRAFT', 'DISPATCHED', 'RECEIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "StockCountStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'POSTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "suppliers" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "gstin" VARCHAR(15),
    "state_code" CHAR(2),
    "drug_licence_no" VARCHAR(80),
    "contact_name" VARCHAR(120),
    "phone" VARCHAR(20),
    "email" VARCHAR(320),
    "address" JSONB NOT NULL DEFAULT '{}',
    "payment_terms_days" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_orders" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "order_no" VARCHAR(64) NOT NULL,
    "status" "PurchaseOrderStatus" NOT NULL DEFAULT 'DRAFT',
    "expected_at" DATE,
    "subtotal" DECIMAL(14,2) NOT NULL,
    "tax_total" DECIMAL(14,2) NOT NULL,
    "grand_total" DECIMAL(14,2) NOT NULL,
    "notes" VARCHAR(1000),
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID NOT NULL,
    "approved_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "purchase_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_order_lines" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "ordered_qty" DECIMAL(14,4) NOT NULL,
    "received_qty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "free_qty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "unit_cost" DECIMAL(14,4) NOT NULL,
    "taxable_value" DECIMAL(14,2) NOT NULL,
    "tax_rate" DECIMAL(14,4) NOT NULL,
    "tax_amount" DECIMAL(14,2) NOT NULL,
    "line_total" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "purchase_order_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goods_receipts" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "purchase_order_id" UUID,
    "grn_no" VARCHAR(64) NOT NULL,
    "supplier_document_no" VARCHAR(80),
    "status" "GoodsReceiptStatus" NOT NULL DEFAULT 'DRAFT',
    "received_at" TIMESTAMPTZ(3) NOT NULL,
    "idempotency_key" VARCHAR(128) NOT NULL,
    "created_by" UUID NOT NULL,
    "posted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goods_receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goods_receipt_lines" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "receipt_id" UUID NOT NULL,
    "purchase_order_line_id" UUID,
    "variant_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "batch_id" UUID,
    "received_qty" DECIMAL(14,4) NOT NULL,
    "free_qty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "base_qty" DECIMAL(14,4) NOT NULL,
    "unit_cost" DECIMAL(14,4) NOT NULL,
    "landed_unit_cost" DECIMAL(14,4) NOT NULL,

    CONSTRAINT "goods_receipt_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_bills" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "goods_receipt_id" UUID,
    "bill_no" VARCHAR(80) NOT NULL,
    "bill_date" DATE NOT NULL,
    "status" "PurchaseBillStatus" NOT NULL DEFAULT 'DRAFT',
    "subtotal" DECIMAL(14,2) NOT NULL,
    "taxable_total" DECIMAL(14,2) NOT NULL,
    "cgst" DECIMAL(14,2) NOT NULL,
    "sgst" DECIMAL(14,2) NOT NULL,
    "igst" DECIMAL(14,2) NOT NULL,
    "cess" DECIMAL(14,2) NOT NULL,
    "grand_total" DECIMAL(14,2) NOT NULL,
    "paid_total" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "balance_due" DECIMAL(14,2) NOT NULL,
    "created_by" UUID NOT NULL,
    "posted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_bill_lines" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "bill_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_id" UUID,
    "qty" DECIMAL(14,4) NOT NULL,
    "unit_cost" DECIMAL(14,4) NOT NULL,
    "taxable_value" DECIMAL(14,2) NOT NULL,
    "tax_rate" DECIMAL(14,4) NOT NULL,
    "cgst" DECIMAL(14,2) NOT NULL,
    "sgst" DECIMAL(14,2) NOT NULL,
    "igst" DECIMAL(14,2) NOT NULL,
    "cess" DECIMAL(14,2) NOT NULL,
    "line_total" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "purchase_bill_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier_payments" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "bill_id" UUID,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "reference" VARCHAR(160),
    "paid_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supplier_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_returns" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "return_no" VARCHAR(64) NOT NULL,
    "status" "PurchaseReturnStatus" NOT NULL DEFAULT 'DRAFT',
    "reason" VARCHAR(500) NOT NULL,
    "total" DECIMAL(14,2) NOT NULL,
    "created_by" UUID NOT NULL,
    "posted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_returns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_return_lines" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "return_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_id" UUID,
    "qty" DECIMAL(14,4) NOT NULL,
    "unit_cost" DECIMAL(14,4) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "purchase_return_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_transfers" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "transfer_no" VARCHAR(64) NOT NULL,
    "source_location_id" UUID NOT NULL,
    "destination_location_id" UUID NOT NULL,
    "status" "StockTransferStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by" UUID NOT NULL,
    "dispatched_at" TIMESTAMPTZ(3),
    "received_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_transfer_lines" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "transfer_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_id" UUID,
    "qty" DECIMAL(14,4) NOT NULL,
    "unit_cost" DECIMAL(14,4) NOT NULL,

    CONSTRAINT "stock_transfer_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_counts" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "count_no" VARCHAR(64) NOT NULL,
    "status" "StockCountStatus" NOT NULL DEFAULT 'DRAFT',
    "is_full_count" BOOLEAN NOT NULL DEFAULT false,
    "created_by" UUID NOT NULL,
    "approved_by" UUID,
    "submitted_at" TIMESTAMPTZ(3),
    "posted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_counts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_count_lines" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "count_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "batch_id" UUID,
    "system_qty" DECIMAL(14,4) NOT NULL,
    "counted_qty" DECIMAL(14,4) NOT NULL,
    "variance_qty" DECIMAL(14,4) NOT NULL,
    "reason" VARCHAR(500),

    CONSTRAINT "stock_count_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reorder_rules" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "min_qty" DECIMAL(14,4) NOT NULL,
    "max_qty" DECIMAL(14,4) NOT NULL,
    "reorder_qty" DECIMAL(14,4) NOT NULL,
    "preferred_supplier_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "reorder_rules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "suppliers_business_id_is_active_name_idx" ON "suppliers"("business_id", "is_active", "name");

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_business_id_code_key" ON "suppliers"("business_id", "code");

-- CreateIndex
CREATE INDEX "purchase_orders_business_id_supplier_id_status_created_at_idx" ON "purchase_orders"("business_id", "supplier_id", "status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_orders_business_id_order_no_key" ON "purchase_orders"("business_id", "order_no");

-- CreateIndex
CREATE INDEX "purchase_order_lines_business_id_order_id_idx" ON "purchase_order_lines"("business_id", "order_id");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_order_lines_order_id_variant_id_unit_id_key" ON "purchase_order_lines"("order_id", "variant_id", "unit_id");

-- CreateIndex
CREATE INDEX "goods_receipts_business_id_supplier_id_received_at_idx" ON "goods_receipts"("business_id", "supplier_id", "received_at");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipts_business_id_grn_no_key" ON "goods_receipts"("business_id", "grn_no");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipts_business_id_idempotency_key_key" ON "goods_receipts"("business_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "goods_receipt_lines_business_id_receipt_id_idx" ON "goods_receipt_lines"("business_id", "receipt_id");

-- CreateIndex
CREATE INDEX "purchase_bills_business_id_supplier_id_status_bill_date_idx" ON "purchase_bills"("business_id", "supplier_id", "status", "bill_date");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_bills_business_id_supplier_id_bill_no_key" ON "purchase_bills"("business_id", "supplier_id", "bill_no");

-- CreateIndex
CREATE INDEX "purchase_bill_lines_business_id_bill_id_idx" ON "purchase_bill_lines"("business_id", "bill_id");

-- CreateIndex
CREATE INDEX "supplier_payments_business_id_supplier_id_paid_at_idx" ON "supplier_payments"("business_id", "supplier_id", "paid_at");

-- CreateIndex
CREATE INDEX "purchase_returns_business_id_supplier_id_status_idx" ON "purchase_returns"("business_id", "supplier_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_returns_business_id_return_no_key" ON "purchase_returns"("business_id", "return_no");

-- CreateIndex
CREATE INDEX "purchase_return_lines_business_id_return_id_idx" ON "purchase_return_lines"("business_id", "return_id");

-- CreateIndex
CREATE INDEX "stock_transfers_business_id_status_created_at_idx" ON "stock_transfers"("business_id", "status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "stock_transfers_business_id_transfer_no_key" ON "stock_transfers"("business_id", "transfer_no");

-- CreateIndex
CREATE INDEX "stock_transfer_lines_business_id_transfer_id_idx" ON "stock_transfer_lines"("business_id", "transfer_id");

-- CreateIndex
CREATE INDEX "stock_counts_business_id_location_id_status_idx" ON "stock_counts"("business_id", "location_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "stock_counts_business_id_count_no_key" ON "stock_counts"("business_id", "count_no");

-- CreateIndex
CREATE INDEX "stock_count_lines_business_id_count_id_idx" ON "stock_count_lines"("business_id", "count_id");

-- CreateIndex
CREATE INDEX "reorder_rules_business_id_is_active_idx" ON "reorder_rules"("business_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "reorder_rules_business_id_location_id_variant_id_key" ON "reorder_rules"("business_id", "location_id", "variant_id");

-- Phase 3 tenant and accounting integrity guards.
ALTER TABLE "purchase_order_lines" ADD CONSTRAINT "po_line_qty_cost_check" CHECK ("ordered_qty" > 0 AND "received_qty" >= 0 AND "received_qty" <= "ordered_qty" + "free_qty" AND "unit_cost" >= 0);
ALTER TABLE "goods_receipt_lines" ADD CONSTRAINT "grn_line_qty_cost_check" CHECK ("received_qty" > 0 AND "free_qty" >= 0 AND "base_qty" > 0 AND "unit_cost" >= 0 AND "landed_unit_cost" >= 0);
ALTER TABLE "purchase_bills" ADD CONSTRAINT "purchase_bill_balance_check" CHECK ("grand_total" >= 0 AND "paid_total" >= 0 AND "balance_due" >= 0 AND "paid_total" + "balance_due" = "grand_total");
ALTER TABLE "supplier_payments" ADD CONSTRAINT "supplier_payment_positive" CHECK ("amount" > 0);
ALTER TABLE "purchase_return_lines" ADD CONSTRAINT "purchase_return_line_positive" CHECK ("qty" > 0 AND "unit_cost" >= 0 AND "amount" >= 0);
ALTER TABLE "stock_transfer_lines" ADD CONSTRAINT "stock_transfer_line_positive" CHECK ("qty" > 0 AND "unit_cost" >= 0);
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_count_locations_check" CHECK ("location_id" IS NOT NULL);
ALTER TABLE "reorder_rules" ADD CONSTRAINT "reorder_rule_bounds" CHECK ("min_qty" >= 0 AND "max_qty" >= "min_qty" AND "reorder_qty" > 0);
CREATE UNIQUE INDEX "grn_po_supplier_document_key" ON "goods_receipts"("business_id","supplier_id","supplier_document_no") WHERE "supplier_document_no" IS NOT NULL;
DO $$ DECLARE table_name text; BEGIN
  FOREACH table_name IN ARRAY ARRAY['suppliers','purchase_orders','purchase_order_lines','goods_receipts','goods_receipt_lines','purchase_bills','purchase_bill_lines','supplier_payments','purchase_returns','purchase_return_lines','stock_transfers','stock_transfer_lines','stock_counts','stock_count_lines','reorder_rules'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY %I ON %I USING (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid) WITH CHECK (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid)', table_name || '_tenant_policy', table_name);
  END LOOP;
END $$;