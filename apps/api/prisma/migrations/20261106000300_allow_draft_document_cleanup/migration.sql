-- DELETE triggers must return OLD. Returning NEW silently cancels a DELETE,
-- because NEW is null for that operation. Preserve immutable financial records.
CREATE OR REPLACE FUNCTION prevent_finalized_document_mutation() RETURNS trigger AS $$
BEGIN
  IF OLD."status" IN ('FINALIZED', 'PARTIALLY_PAID', 'PAID') THEN
    RAISE EXCEPTION 'finalized sales documents are immutable; issue a credit note';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION prevent_captured_payment_mutation() RETURNS trigger AS $$
BEGIN
  IF OLD."status" IN ('CAPTURED', 'REFUNDED') THEN
    RAISE EXCEPTION 'captured payments are append-only; add a negative refund entry';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
