-- The exact amount paid for a purchase; the per-unit cost is rounded and cannot give it back.
ALTER TABLE "stock_ledger" ADD COLUMN IF NOT EXISTS "purchase_amount" DECIMAL(14,2);
