-- Shared Indian GST slabs (business_id NULL = visible to every business through the
-- tax_rates_tenant_select policy). Businesses pick one per item; without these, items
-- could only be billed at 0% tax.
INSERT INTO "tax_rates" ("id", "business_id", "name", "rate", "cess", "effective_from", "is_exempt")
SELECT gen_random_uuid(), NULL, v.name, v.rate, 0, v.effective_from::date, v.is_exempt
FROM (VALUES
    ('GST Exempt', 0.0000, '2017-07-01', true),
    ('GST 0%', 0.0000, '2017-07-01', false),
    ('GST 0.25%', 0.2500, '2017-07-01', false),
    ('GST 3%', 3.0000, '2017-07-01', false),
    ('GST 5%', 5.0000, '2017-07-01', false),
    ('GST 12%', 12.0000, '2017-07-01', false),
    ('GST 18%', 18.0000, '2017-07-01', false),
    ('GST 28%', 28.0000, '2017-07-01', false),
    ('GST 40%', 40.0000, '2025-09-22', false)
) AS v(name, rate, effective_from, is_exempt)
WHERE NOT EXISTS (
    SELECT 1 FROM "tax_rates" t WHERE t."business_id" IS NULL AND t."name" = v.name
);
