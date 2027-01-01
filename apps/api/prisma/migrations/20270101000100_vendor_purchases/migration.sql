-- A stock purchase can name the vendor it was bought from, so what is owed can be worked out.
ALTER TABLE "stock_ledger" ADD COLUMN IF NOT EXISTS "supplier_id" UUID;
CREATE INDEX IF NOT EXISTS "stock_ledger_business_supplier_idx" ON "stock_ledger" ("business_id", "supplier_id");
