-- CreateTable
CREATE TABLE "telemetry_releases" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "version" VARCHAR(80) NOT NULL,
  "previous_version" VARCHAR(80),
  "deployed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" VARCHAR(240),
  CONSTRAINT "telemetry_releases_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "api_route_metric_buckets" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "release_version" VARCHAR(80) NOT NULL,
  "bucket_start" TIMESTAMPTZ(3) NOT NULL,
  "window_seconds" INTEGER NOT NULL DEFAULT 60,
  "method" VARCHAR(12) NOT NULL,
  "route_template" VARCHAR(200) NOT NULL,
  "requests" INTEGER NOT NULL DEFAULT 0,
  "edge_requests" INTEGER,
  "status_2xx" INTEGER NOT NULL DEFAULT 0,
  "status_4xx_expected" INTEGER NOT NULL DEFAULT 0,
  "status_4xx_auth" INTEGER NOT NULL DEFAULT 0,
  "status_429" INTEGER NOT NULL DEFAULT 0,
  "status_5xx" INTEGER NOT NULL DEFAULT 0,
  "timeouts" INTEGER NOT NULL DEFAULT 0,
  "latency_sum_ms" INTEGER NOT NULL DEFAULT 0,
  "latency_p50_ms" INTEGER NOT NULL DEFAULT 0,
  "latency_p95_ms" INTEGER NOT NULL DEFAULT 0,
  "latency_p99_ms" INTEGER NOT NULL DEFAULT 0,
  "failure_sources" JSONB,
  "sample_request_ids" JSONB,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "api_route_metric_buckets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "client_error_telemetry" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "app_surface" VARCHAR(40) NOT NULL,
  "release_version" VARCHAR(80) NOT NULL,
  "route_template" VARCHAR(200) NOT NULL,
  "status_code" INTEGER,
  "error_code" VARCHAR(80),
  "request_id" VARCHAR(120),
  "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "client_error_telemetry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "infra_snapshots" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "instance_id" VARCHAR(120) NOT NULL,
  "status" VARCHAR(24) NOT NULL,
  "cpu_percent" DOUBLE PRECISION NOT NULL,
  "memory_used_bytes" BIGINT NOT NULL,
  "memory_total_bytes" BIGINT NOT NULL,
  "disk_used_bytes" BIGINT,
  "disk_total_bytes" BIGINT,
  "disk_io_ops" INTEGER,
  "network_errors" INTEGER NOT NULL DEFAULT 0,
  "uptime_seconds" INTEGER NOT NULL,
  "restarts" INTEGER NOT NULL DEFAULT 0,
  "dependencies" JSONB NOT NULL,
  "collected_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "infra_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "database_health_snapshots" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "status" VARCHAR(24) NOT NULL,
  "latency_ms" INTEGER NOT NULL,
  "pool_active" INTEGER NOT NULL,
  "pool_idle" INTEGER NOT NULL,
  "pool_waiting" INTEGER NOT NULL,
  "connection_failures" INTEGER NOT NULL DEFAULT 0,
  "slow_queries_count" INTEGER NOT NULL DEFAULT 0,
  "locks_waiting" INTEGER NOT NULL DEFAULT 0,
  "deadlocks" INTEGER NOT NULL DEFAULT 0,
  "db_size_bytes" BIGINT NOT NULL,
  "free_storage_bytes" BIGINT,
  "replication_lag_ms" INTEGER,
  "details" JSONB,
  "collected_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "database_health_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "backup_restore_runs" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "kind" VARCHAR(24) NOT NULL,
  "status" VARCHAR(24) NOT NULL,
  "policy_name" VARCHAR(80) NOT NULL,
  "retention_days" INTEGER NOT NULL DEFAULT 30,
  "backup_location" VARCHAR(240),
  "size_bytes" BIGINT,
  "rpo_seconds" INTEGER,
  "rto_seconds" INTEGER,
  "schema_valid" BOOLEAN,
  "migrations_count" INTEGER,
  "invariants_passed" BOOLEAN,
  "error_message" VARCHAR(400),
  "details" JSONB,
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finished_at" TIMESTAMPTZ(3),
  CONSTRAINT "backup_restore_runs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "synthetic_probe_runs" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "probe_name" VARCHAR(80) NOT NULL,
  "target_url" VARCHAR(240) NOT NULL,
  "status" VARCHAR(24) NOT NULL,
  "status_code" INTEGER,
  "latency_ms" INTEGER NOT NULL,
  "error_message" VARCHAR(300),
  "checked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "synthetic_probe_runs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "security_findings" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "signal_type" VARCHAR(64) NOT NULL,
  "severity" VARCHAR(24) NOT NULL,
  "service" VARCHAR(80) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "source" VARCHAR(80) NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 1,
  "status" VARCHAR(24) NOT NULL DEFAULT 'OPEN',
  "evidence" JSONB,
  "first_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "security_findings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "system_incidents" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL,
  "dedup_key" VARCHAR(160) NOT NULL,
  "severity" VARCHAR(24) NOT NULL,
  "category" VARCHAR(48) NOT NULL,
  "title" VARCHAR(220) NOT NULL,
  "affected_service" VARCHAR(80) NOT NULL,
  "affected_panels" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "status" VARCHAR(24) NOT NULL DEFAULT 'OPEN',
  "occurrences" INTEGER NOT NULL DEFAULT 1,
  "evidence" JSONB,
  "acknowledged_by_id" UUID,
  "acknowledged_at" TIMESTAMPTZ(3),
  "resolved_by_id" UUID,
  "resolved_at" TIMESTAMPTZ(3),
  "resolution_note" VARCHAR(400),
  "first_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "system_incidents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "telemetry_releases_environment_version_key" ON "telemetry_releases"("environment", "version");
CREATE INDEX "telemetry_releases_environment_deployed_at_idx" ON "telemetry_releases"("environment", "deployed_at" DESC);

CREATE UNIQUE INDEX "api_route_metric_buckets_environment_release_version_bucket_start_method_route_template_key" ON "api_route_metric_buckets"("environment", "release_version", "bucket_start", "method", "route_template");
CREATE INDEX "api_route_metric_buckets_environment_bucket_start_idx" ON "api_route_metric_buckets"("environment", "bucket_start" DESC);
CREATE INDEX "api_route_metric_buckets_route_template_bucket_start_idx" ON "api_route_metric_buckets"("route_template", "bucket_start" DESC);

CREATE INDEX "client_error_telemetry_environment_occurred_at_idx" ON "client_error_telemetry"("environment", "occurred_at" DESC);
CREATE INDEX "infra_snapshots_environment_collected_at_idx" ON "infra_snapshots"("environment", "collected_at" DESC);
CREATE INDEX "database_health_snapshots_environment_collected_at_idx" ON "database_health_snapshots"("environment", "collected_at" DESC);
CREATE INDEX "backup_restore_runs_environment_kind_started_at_idx" ON "backup_restore_runs"("environment", "kind", "started_at" DESC);
CREATE INDEX "synthetic_probe_runs_environment_checked_at_idx" ON "synthetic_probe_runs"("environment", "checked_at" DESC);

CREATE UNIQUE INDEX "security_findings_environment_signal_type_service_key" ON "security_findings"("environment", "signal_type", "service");
CREATE INDEX "security_findings_environment_status_last_seen_at_idx" ON "security_findings"("environment", "status", "last_seen_at" DESC);

CREATE UNIQUE INDEX "system_incidents_environment_dedup_key_key" ON "system_incidents"("environment", "dedup_key");
CREATE INDEX "system_incidents_environment_status_last_seen_at_idx" ON "system_incidents"("environment", "status", "last_seen_at" DESC);
