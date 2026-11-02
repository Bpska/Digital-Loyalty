-- Phase 1 integrity guards. Business services still apply tenant predicates and
-- transactions; these constraints are defense in depth.

CREATE UNIQUE INDEX "cash_drawer_one_open_per_terminal"
  ON "cash_drawer_sessions" ("business_id", "terminal_id")
  WHERE "status" = 'OPEN';

ALTER TABLE "stock_balances"
  ADD CONSTRAINT "stock_balance_on_hand_policy_check"
  CHECK ("reserved" <= GREATEST("on_hand", 0));

ALTER TABLE "sales_documents"
  ADD CONSTRAINT "sales_document_totals_nonnegative"
  CHECK ("subtotal" >= 0 AND "discount_total" >= 0 AND "taxable_total" >= 0 AND "grand_total" >= 0 AND "paid_total" >= 0 AND "balance_due" >= 0),
  ADD CONSTRAINT "sales_document_payment_balance_check"
  CHECK ("paid_total" + "balance_due" = "grand_total");

CREATE OR REPLACE FUNCTION prevent_stock_ledger_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'stock ledger is append-only; post a reversal entry';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "stock_ledger_immutable"
BEFORE UPDATE OR DELETE ON "stock_ledger"
FOR EACH ROW EXECUTE FUNCTION prevent_stock_ledger_mutation();

CREATE OR REPLACE FUNCTION prevent_finalized_document_mutation() RETURNS trigger AS $$
BEGIN
  IF OLD."status" IN ('FINALIZED', 'PARTIALLY_PAID', 'PAID') THEN
    RAISE EXCEPTION 'finalized sales documents are immutable; issue a credit note';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "sales_document_finalized_immutable"
BEFORE UPDATE OR DELETE ON "sales_documents"
FOR EACH ROW EXECUTE FUNCTION prevent_finalized_document_mutation();

CREATE OR REPLACE FUNCTION prevent_captured_payment_mutation() RETURNS trigger AS $$
BEGIN
  IF OLD."status" IN ('CAPTURED', 'REFUNDED') THEN
    RAISE EXCEPTION 'captured payments are append-only; add a negative refund entry';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "billing_payment_captured_immutable"
BEFORE UPDATE OR DELETE ON "billing_payments"
FOR EACH ROW EXECUTE FUNCTION prevent_captured_payment_mutation();
