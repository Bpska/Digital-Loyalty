-- HeyLane Declarative Monthly Partitioning Blueprint (PostgreSQL 16+)
-- Run manually during a planned maintenance window or when provisioning fresh high-scale clusters.
--
-- High-growth append-only tables targeted:
--   1. audit_logs (created_at)
--   2. outbox_events (occurred_at)
--   3. mobile_activity_events (occurred_at)
--
-- Online cutover outline for an existing unpartitioned table (example: audit_logs):
--   1. CREATE TABLE audit_logs_part (LIKE audit_logs INCLUDING DEFAULTS INCLUDING CONSTRAINTS)
--      PARTITION BY RANGE (created_at);
--   2. Ensure composite PK includes the partition key: (id, created_at).
--   3. Create current + next 3 monthly partitions using scripts/ensure-partitions.ts.
--   4. Copy historical rows in bounded chunks by month and install dual-write trigger or backfill delta.
--   5. Inside a short transaction: ALTER TABLE audit_logs RENAME TO audit_logs_old;
--                                ALTER TABLE audit_logs_part RENAME TO audit_logs;
--   6. Verify row counts and detach/archive audit_logs_old to cold storage after soak period.

-- Reference partitioned template for fresh high-scale deployments:
CREATE TABLE IF NOT EXISTS "audit_logs_partitioned_template" (
  "id" uuid NOT NULL,
  "business_id" uuid,
  "actor_id" uuid,
  "action" text NOT NULL,
  "metadata" jsonb,
  "created_at" timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY ("id", "created_at")
) PARTITION BY RANGE ("created_at");

CREATE TABLE IF NOT EXISTS "audit_logs_partitioned_template_default"
  PARTITION OF "audit_logs_partitioned_template" DEFAULT;

-- Helper function to create a monthly partition idempotently for any partitioned parent table.
CREATE OR REPLACE FUNCTION ensure_monthly_partition(
  parent_table text,
  partition_date date
) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  month_start date := date_trunc('month', partition_date)::date;
  month_end   date := (month_start + INTERVAL '1 month')::date;
  part_name   text := format('%s_%s', parent_table, to_char(month_start, 'YYYY_MM'));
BEGIN
  EXECUTE format(
    'CREATE TABLE IF NOT EXISTS %I PARTITION OF %I FOR VALUES FROM (%L) TO (%L)',
    part_name,
    parent_table,
    month_start,
    month_end
  );
END;
$$;
