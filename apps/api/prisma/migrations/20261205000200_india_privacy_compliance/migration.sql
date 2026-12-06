-- India Privacy, Consent, DSAR, Tombstone & Dual Incident Reporting (DPDP + CERT-In)

CREATE TABLE IF NOT EXISTS "privacy_consents" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "purpose" VARCHAR(64) NOT NULL,
  "granted" BOOLEAN NOT NULL DEFAULT false,
  "policy_version" VARCHAR(32) NOT NULL DEFAULT '2026-12-india-v1',
  "source" VARCHAR(32) NOT NULL DEFAULT 'MOBILE',
  "ip_address" VARCHAR(64),
  "user_agent" VARCHAR(256),
  "granted_at" TIMESTAMPTZ(3),
  "withdrawn_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "privacy_consents_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "privacy_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "privacy_consents_user_id_purpose_key" ON "privacy_consents"("user_id", "purpose");
CREATE INDEX IF NOT EXISTS "privacy_consents_purpose_granted_idx" ON "privacy_consents"("purpose", "granted");

CREATE TABLE IF NOT EXISTS "privacy_consent_events" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "purpose" VARCHAR(64) NOT NULL,
  "action" VARCHAR(24) NOT NULL,
  "policy_version" VARCHAR(32) NOT NULL DEFAULT '2026-12-india-v1',
  "source" VARCHAR(32) NOT NULL DEFAULT 'MOBILE',
  "ip_address" VARCHAR(64),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "privacy_consent_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "privacy_consent_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "privacy_consent_events_user_id_created_at_idx" ON "privacy_consent_events"("user_id", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "privacy_requests" (
  "id" UUID NOT NULL,
  "user_id" UUID,
  "request_type" VARCHAR(32) NOT NULL,
  "status" VARCHAR(24) NOT NULL DEFAULT 'OPEN',
  "details" TEXT,
  "resolution_note" VARCHAR(500),
  "processed_by_id" UUID,
  "requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "due_at" TIMESTAMPTZ(3),
  "completed_at" TIMESTAMPTZ(3),
  CONSTRAINT "privacy_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "privacy_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "privacy_requests_status_requested_at_idx" ON "privacy_requests"("status", "requested_at" DESC);
CREATE INDEX IF NOT EXISTS "privacy_requests_user_id_request_type_idx" ON "privacy_requests"("user_id", "request_type");

CREATE TABLE IF NOT EXISTS "privacy_tombstones" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "email_hash" CHAR(64),
  "phone_hash" CHAR(64),
  "erasure_type" VARCHAR(32) NOT NULL,
  "withdrawn_purposes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "reason" VARCHAR(240),
  "applied_to_restore_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "privacy_tombstones_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "privacy_tombstones_user_id_idx" ON "privacy_tombstones"("user_id");
CREATE INDEX IF NOT EXISTS "privacy_tombstones_erasure_type_created_at_idx" ON "privacy_tombstones"("erasure_type", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "compliance_incidents" (
  "id" UUID NOT NULL,
  "environment" VARCHAR(32) NOT NULL DEFAULT 'staging',
  "regime" VARCHAR(24) NOT NULL,
  "category" VARCHAR(64) NOT NULL,
  "severity" VARCHAR(24) NOT NULL,
  "title" VARCHAR(220) NOT NULL,
  "description" TEXT NOT NULL,
  "affected_services" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "affected_user_count" INTEGER NOT NULL DEFAULT 0,
  "personal_data_affected" BOOLEAN NOT NULL DEFAULT false,
  "status" VARCHAR(32) NOT NULL DEFAULT 'OPEN',
  "detected_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "cert_in_due_at" TIMESTAMPTZ(3),
  "dpbi_due_at" TIMESTAMPTZ(3),
  "reported_at" TIMESTAMPTZ(3),
  "users_notified_at" TIMESTAMPTZ(3),
  "regulator_reference" VARCHAR(120),
  "remediation_steps" TEXT,
  "report_payload" JSONB,
  "created_by_id" UUID,
  "resolved_by_id" UUID,
  "resolved_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "compliance_incidents_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "compliance_incidents_environment_regime_status_idx" ON "compliance_incidents"("environment", "regime", "status");
CREATE INDEX IF NOT EXISTS "compliance_incidents_detected_at_idx" ON "compliance_incidents"("detected_at" DESC);
