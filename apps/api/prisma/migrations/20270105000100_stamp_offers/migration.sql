-- Stamp offers a guest claims before collecting. A business runs one open offer at a time.
CREATE TABLE stamp_offers (
  id               uuid PRIMARY KEY,
  business_id      uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title            varchar(120) NOT NULL,
  stamps_required  int NOT NULL CHECK (stamps_required BETWEEN 2 AND 20),
  reward_type      varchar(10) NOT NULL CHECK (reward_type IN ('AMOUNT', 'PERCENT', 'ITEM')),
  reward_text      varchar(120) NOT NULL,
  reward_value     numeric(10,2) NOT NULL DEFAULT 0,
  min_bill         numeric(10,2) NOT NULL DEFAULT 0,
  once_per_day     boolean NOT NULL DEFAULT true,
  claim_limit      int CHECK (claim_limit > 0),
  ends_at          timestamptz NOT NULL,
  days_to_complete int NOT NULL CHECK (days_to_complete BETWEEN 1 AND 730),
  closed_at        timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stamp_offers_business_idx ON stamp_offers(business_id, created_at DESC);

CREATE TABLE stamp_claims (
  id                    uuid PRIMARY KEY,
  business_id           uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  offer_id              uuid NOT NULL REFERENCES stamp_offers(id) ON DELETE CASCADE,
  customer_id           uuid NOT NULL,
  claimed_at            timestamptz NOT NULL DEFAULT now(),
  expires_at            timestamptz NOT NULL,
  completed_at          timestamptz,
  redeemed_at           timestamptz,
  redeemed_document_id  uuid
);
CREATE INDEX stamp_claims_guest_idx ON stamp_claims(business_id, customer_id);
CREATE INDEX stamp_claims_offer_idx ON stamp_claims(offer_id);

-- A stamp now belongs to a claim, and one paid bill can stamp each of a guest's open claims.
ALTER TABLE loyalty_stamps ADD COLUMN claim_id uuid REFERENCES stamp_claims(id) ON DELETE CASCADE;
ALTER TABLE loyalty_stamps DROP CONSTRAINT loyalty_stamps_business_id_document_id_key;
CREATE UNIQUE INDEX loyalty_stamps_bill_claim_key ON loyalty_stamps(business_id, document_id, claim_id);
CREATE INDEX loyalty_stamps_claim_idx ON loyalty_stamps(claim_id);

ALTER TABLE stamp_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY stamp_offers_tenant_policy ON stamp_offers
  USING (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid);
ALTER TABLE stamp_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY stamp_claims_tenant_policy ON stamp_claims
  USING (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid);
SELECT install_business_audit_triggers();
