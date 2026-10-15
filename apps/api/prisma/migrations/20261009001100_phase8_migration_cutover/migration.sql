CREATE TYPE "MigrationRunStatus" AS ENUM ('DRY_RUN','RUNNING','COMPLETED','FAILED','RECONCILIATION_FAILED','APPROVED');
CREATE TYPE "MigrationEntityStatus" AS ENUM ('MIGRATED','SKIPPED','REJECTED');
CREATE TYPE "ReconciliationStatus" AS ENUM ('PASSED','FAILED');
CREATE TABLE "migration_runs" (
 "id" UUID PRIMARY KEY,"source_system" VARCHAR(80) NOT NULL,"source_snapshot" VARCHAR(160) NOT NULL,
 "status" "MigrationRunStatus" NOT NULL,"dry_run" BOOLEAN NOT NULL DEFAULT true,"started_by" UUID,
 "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"completed_at" TIMESTAMPTZ(3),
 "summary" JSONB NOT NULL DEFAULT '{}',"error" TEXT,UNIQUE("source_system","source_snapshot","dry_run")
);
CREATE INDEX "migration_runs_status_started_idx" ON "migration_runs"("status","started_at");
CREATE TABLE "migration_entity_maps" (
 "id" UUID PRIMARY KEY,"run_id" UUID NOT NULL,"source_system" VARCHAR(80) NOT NULL,"source_table" VARCHAR(100) NOT NULL,
 "source_id" VARCHAR(191) NOT NULL,"target_table" VARCHAR(100) NOT NULL,"target_id" UUID,"business_id" UUID,
 "checksum" CHAR(64) NOT NULL,"status" "MigrationEntityStatus" NOT NULL,"migrated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("run_id") REFERENCES "migration_runs"("id") ON DELETE RESTRICT,
 UNIQUE("source_system","source_table","source_id")
);
CREATE INDEX "migration_entity_maps_run_status_idx" ON "migration_entity_maps"("run_id","status");
CREATE INDEX "migration_entity_maps_business_table_idx" ON "migration_entity_maps"("business_id","source_table");
CREATE TABLE "migration_rejects" (
 "id" UUID PRIMARY KEY,"run_id" UUID NOT NULL,"source_system" VARCHAR(80) NOT NULL,"source_table" VARCHAR(100) NOT NULL,
 "source_id" VARCHAR(191),"business_id" UUID,"code" VARCHAR(80) NOT NULL,"message" VARCHAR(1000) NOT NULL,
 "payload" JSONB,"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("run_id") REFERENCES "migration_runs"("id") ON DELETE RESTRICT
);
CREATE INDEX "migration_rejects_run_table_code_idx" ON "migration_rejects"("run_id","source_table","code");
CREATE INDEX "migration_rejects_business_created_idx" ON "migration_rejects"("business_id","created_at");
CREATE TABLE "migration_reconciliations" (
 "id" UUID PRIMARY KEY,"run_id" UUID NOT NULL,"business_id" UUID,"metric" VARCHAR(120) NOT NULL,
 "source_value" DECIMAL(24,4) NOT NULL,"target_value" DECIMAL(24,4) NOT NULL,"delta" DECIMAL(24,4) NOT NULL,
 "tolerance" DECIMAL(24,4) NOT NULL DEFAULT 0,"status" "ReconciliationStatus" NOT NULL,
 "details" JSONB NOT NULL DEFAULT '{}',"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("run_id") REFERENCES "migration_runs"("id") ON DELETE RESTRICT
);
CREATE UNIQUE INDEX "migration_reconciliation_global_unique" ON "migration_reconciliations"("run_id","metric") WHERE "business_id" IS NULL;
CREATE UNIQUE INDEX "migration_reconciliation_business_unique" ON "migration_reconciliations"("run_id","business_id","metric") WHERE "business_id" IS NOT NULL;
CREATE INDEX "migration_reconciliations_run_status_idx" ON "migration_reconciliations"("run_id","status");
CREATE TABLE "cutover_approvals" (
 "id" UUID PRIMARY KEY,"migration_run_id" UUID NOT NULL UNIQUE,"approved_by" UUID NOT NULL,
 "reconciliation_hash" CHAR(64) NOT NULL,"backup_reference" VARCHAR(500) NOT NULL,
 "rollback_deadline" TIMESTAMPTZ(3) NOT NULL,"notes" VARCHAR(1000),
 "approved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY("migration_run_id") REFERENCES "migration_runs"("id") ON DELETE RESTRICT
);
