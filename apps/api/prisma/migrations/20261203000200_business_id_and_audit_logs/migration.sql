-- Idempotent migration: 9-digit permanent Business ID + append-only business Audit Logs
BEGIN;
-- Historical enrichment is migration-only; restore the guard before commit.
DROP TRIGGER IF EXISTS "trg_business_audit_logs_append_only" ON "audit_logs";

-- 1. Permanent ledger of allocated 9-digit Business IDs (never deleted or reused)
CREATE TABLE IF NOT EXISTS "allocated_business_codes" (
  "business_code" VARCHAR(9) NOT NULL,
  "business_id" UUID NOT NULL,
  "allocated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "allocated_business_codes_pkey" PRIMARY KEY ("business_code"),
  CONSTRAINT "allocated_business_codes_business_id_key" UNIQUE ("business_id"),
  CONSTRAINT "allocated_business_codes_9digits_chk" CHECK ("business_code" ~ '^[1-9][0-9]{8}$')
);

-- 2. Add business_code column to businesses (nullable first for safe backfill)
ALTER TABLE "businesses"
ADD COLUMN IF NOT EXISTS "business_code" VARCHAR(9);

-- Seed allocated_business_codes from any already-assigned valid 9-digit codes
INSERT INTO "allocated_business_codes" ("business_code", "business_id")
SELECT "business_code", "id"
FROM "businesses"
WHERE "business_code" ~ '^[1-9][0-9]{8}$'
ON CONFLICT DO NOTHING;

-- Backfill businesses missing a valid 9-digit business_code
DO $$
DECLARE
  rec RECORD;
  candidate VARCHAR(9);
  inserted_code VARCHAR(9);
BEGIN
  FOR rec IN
    SELECT "id"
    FROM "businesses"
    WHERE "business_code" IS NULL OR "business_code" !~ '^[1-9][0-9]{8}$'
    ORDER BY "created_at" ASC, "id" ASC
  LOOP
    SELECT "business_code" INTO inserted_code
    FROM "allocated_business_codes"
    WHERE "business_id" = rec."id";

    WHILE inserted_code IS NULL LOOP
      candidate := (100000000 + floor(random() * 900000000)::bigint)::text;
      INSERT INTO "allocated_business_codes" ("business_code", "business_id")
      VALUES (candidate, rec."id")
      ON CONFLICT DO NOTHING
      RETURNING "business_code" INTO inserted_code;
    END LOOP;

    UPDATE "businesses"
    SET "business_code" = inserted_code
    WHERE "id" = rec."id";

    inserted_code := NULL;
  END LOOP;
END $$;

-- Enforce NOT NULL, UNIQUE, and exact 9-digit format (100000000..999999999) on businesses.business_code
ALTER TABLE "businesses"
ALTER COLUMN "business_code" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "businesses_business_code_key"
ON "businesses"("business_code");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'businesses_business_code_9digits_chk'
  ) THEN
    ALTER TABLE "businesses"
    ADD CONSTRAINT "businesses_business_code_9digits_chk"
    CHECK ("business_code" ~ '^[1-9][0-9]{8}$');
  END IF;
END $$;

-- Prevent editing business_code once assigned while keeping name/other updates unrestricted
CREATE OR REPLACE FUNCTION prevent_business_code_mutation()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD."business_code" IS NOT NULL AND NEW."business_code" IS DISTINCT FROM OLD."business_code" THEN
    RAISE EXCEPTION 'business_code is permanent and cannot be modified';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_businesses_immutable_code" ON "businesses";
CREATE TRIGGER "trg_businesses_immutable_code"
BEFORE UPDATE ON "businesses"
FOR EACH ROW
EXECUTE FUNCTION prevent_business_code_mutation();

-- 3. Extend audit_logs for comprehensive append-only business audit trail
ALTER TABLE "audit_logs"
  ADD COLUMN IF NOT EXISTS "business_code" VARCHAR(9),
  ADD COLUMN IF NOT EXISTS "actor_role" VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "source_panel" VARCHAR(40) NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "record_id" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "outcome" VARCHAR(24) NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "changed_fields" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "idempotency_key" VARCHAR(128);

-- Preserve uncertainty for historical rows; defaults below apply to new events.
ALTER TABLE "audit_logs" ALTER COLUMN "source_panel" SET DEFAULT 'SYSTEM';
ALTER TABLE "audit_logs" ALTER COLUMN "outcome" SET DEFAULT 'SUCCESS';

-- Backfill historical business audit logs with their stable 9-digit business_code and record_id
UPDATE "audit_logs" a
SET
  "business_code" = b."business_code",
  "record_id" = COALESCE(a."record_id", a."entity_id"::text)
FROM "businesses" b
WHERE a."business_id" = b."id"
  AND (a."business_code" IS NULL OR a."record_id" IS NULL);

-- Indexes for exact Business ID audit lookup, recent history, and idempotent replay deduplication
CREATE INDEX IF NOT EXISTS "audit_logs_business_code_created_at_id_idx"
ON "audit_logs"("business_code", "created_at" DESC, "id" DESC);

CREATE INDEX IF NOT EXISTS "audit_logs_business_id_created_at_desc_idx"
ON "audit_logs"("business_id", "created_at" DESC, "id" DESC);

CREATE UNIQUE INDEX IF NOT EXISTS "audit_logs_business_idempotency_action_key"
ON "audit_logs"("business_id", "idempotency_key", "action")
WHERE "business_id" IS NOT NULL AND "idempotency_key" IS NOT NULL;

-- Enforce append-only immutability on all business-scoped audit_logs rows
CREATE OR REPLACE FUNCTION enforce_business_audit_logs_append_only()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD."business_id" IS NOT NULL OR OLD."business_code" IS NOT NULL THEN
      RAISE EXCEPTION 'Business audit logs are append-only and cannot be deleted';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Allow FK ON DELETE SET NULL on business_id only if the business row itself was removed; block all other edits
    IF (OLD."business_id" IS NOT NULL OR OLD."business_code" IS NOT NULL) THEN
      IF NOT (
        pg_trigger_depth() > 1
        AND NOT EXISTS (SELECT 1 FROM businesses WHERE id = OLD.business_id)
        AND (to_jsonb(NEW) - 'business_id') = (to_jsonb(OLD) - 'business_id')
        AND
        NEW."business_id" IS NULL
        AND OLD."business_id" IS NOT NULL
        AND NEW."business_code" IS NOT DISTINCT FROM OLD."business_code"
        AND NEW."action" IS NOT DISTINCT FROM OLD."action"
        AND NEW."after" IS NOT DISTINCT FROM OLD."after"
      ) THEN
        RAISE EXCEPTION 'Business audit logs are append-only and cannot be modified';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_business_audit_logs_append_only" ON "audit_logs";
CREATE TRIGGER "trg_business_audit_logs_append_only"
BEFORE UPDATE OR DELETE ON "audit_logs"
FOR EACH ROW
EXECUTE FUNCTION enforce_business_audit_logs_append_only();
COMMIT;
