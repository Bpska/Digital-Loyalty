-- Product Switch comparison + multi-product-switch feature (up migration)
-- Additive only: all existing rows default to feature off.

ALTER TABLE "businesses"
  ADD COLUMN IF NOT EXISTS "switch_auto_approve" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "items"
  ADD COLUMN IF NOT EXISTS "is_switch_eligible" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "switch_headline" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "switch_cons" JSONB,
  ADD COLUMN IF NOT EXISTS "switch_pros" JSONB,
  ADD COLUMN IF NOT EXISTS "switch_approved" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "switch_rejection_reason" VARCHAR(300),
  ADD COLUMN IF NOT EXISTS "switch_updated_by" UUID REFERENCES "users"("id") ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS "switch_updated_at" TIMESTAMPTZ(3);

CREATE TABLE IF NOT EXISTS "product_switch_alternatives" (
  "product_id" UUID NOT NULL REFERENCES "items"("id") ON DELETE CASCADE,
  "alternative_product_id" UUID NOT NULL REFERENCES "items"("id") ON DELETE CASCADE,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("product_id", "alternative_product_id"),
  CONSTRAINT "product_switch_alternatives_no_self_chk" CHECK ("product_id" <> "alternative_product_id")
);

CREATE INDEX IF NOT EXISTS "items_business_id_is_switch_eligible_switch_approved_idx"
  ON "items" ("business_id", "is_switch_eligible", "switch_approved");

CREATE INDEX IF NOT EXISTS "product_switch_alternatives_product_id_sort_order_idx"
  ON "product_switch_alternatives" ("product_id", "sort_order");
