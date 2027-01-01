-- One stamp per qualifying visit. A stamp is spent when a full card is exchanged for the reward.
CREATE TABLE loyalty_stamps (
  id                uuid PRIMARY KEY,
  business_id       uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  customer_id       uuid NOT NULL,
  document_id       uuid NOT NULL,
  stamp_day         date NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  used_document_id  uuid,
  UNIQUE (business_id, document_id)
);
CREATE INDEX loyalty_stamps_open_idx ON loyalty_stamps(business_id, customer_id, created_at) WHERE used_document_id IS NULL;

ALTER TABLE loyalty_stamps ENABLE ROW LEVEL SECURITY;
CREATE POLICY loyalty_stamps_tenant_policy ON loyalty_stamps
  USING (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid);
SELECT install_business_audit_triggers();

-- Point expiry starts working with this release. No points a cafe customer already holds may
-- expire for 90 days, so they have time to come back and spend them.
UPDATE loyalty_transactions t SET expires_at = GREATEST(COALESCE(t.expires_at, now()), now() + interval '90 days')
  FROM businesses b
 WHERE b.id = t.business_id AND t.points > 0 AND b.category ~* 'caf|restaurant|restro[_ -]?caf|food|dining|bakery|coffee';
