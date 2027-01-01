-- A bill opened at checkout but not yet paid. It is kept for 24 hours after its last change,
-- so leaving the page by mistake does not lose it.
CREATE TABLE bill_drafts (
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  checkout_id  varchar(64) NOT NULL,
  branch_id    uuid NOT NULL,
  table_id     varchar(64) NOT NULL,
  payload      jsonb NOT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, checkout_id)
);

ALTER TABLE bill_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY bill_drafts_tenant_policy ON bill_drafts
  USING (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', true), '')::uuid);
