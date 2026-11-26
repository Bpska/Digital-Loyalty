-- Reversible down migration for 20261127000100_product_switch_feature

DROP INDEX IF EXISTS "product_switch_alternatives_product_id_sort_order_idx";
DROP INDEX IF EXISTS "items_business_id_is_switch_eligible_switch_approved_idx";
DROP TABLE IF EXISTS "product_switch_alternatives";

ALTER TABLE "items"
  DROP COLUMN IF EXISTS "switch_updated_at",
  DROP COLUMN IF EXISTS "switch_updated_by",
  DROP COLUMN IF EXISTS "switch_rejection_reason",
  DROP COLUMN IF EXISTS "switch_approved",
  DROP COLUMN IF EXISTS "switch_pros",
  DROP COLUMN IF EXISTS "switch_cons",
  DROP COLUMN IF EXISTS "switch_headline",
  DROP COLUMN IF EXISTS "is_switch_eligible";

ALTER TABLE "businesses"
  DROP COLUMN IF EXISTS "switch_auto_approve";
