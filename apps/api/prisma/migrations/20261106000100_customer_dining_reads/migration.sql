-- Narrow customer read access while retaining the existing tenant write policies.
-- Public discovery selects enabled industry packs only for published businesses.
CREATE POLICY business_industry_packs_published_select ON business_industry_packs
FOR SELECT USING (
  enabled AND EXISTS (
    SELECT 1 FROM businesses b
    WHERE b.id = business_id AND b.status = 'ACTIVE' AND b.deleted_at IS NULL
  )
);

-- Tracking first resolves the tenant using an authenticated customer scope.
CREATE POLICY sales_documents_customer_select ON sales_documents
FOR SELECT USING (
  customer_id = NULLIF(current_setting('app.customer_id', true), '')::uuid
  AND doc_type = 'ORDER'
);
