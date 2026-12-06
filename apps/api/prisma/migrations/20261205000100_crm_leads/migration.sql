CREATE TABLE "crm_leads" (
  "id" UUID PRIMARY KEY, "contact_name" VARCHAR(160) NOT NULL,
  "company" VARCHAR(200), "phone" VARCHAR(30), "email" VARCHAR(320),
  "source" VARCHAR(120) NOT NULL, "product" VARCHAR(160) NOT NULL,
  "assigned_user_id" UUID REFERENCES users(id) ON DELETE SET NULL,
  "interest" VARCHAR(32) NOT NULL DEFAULT 'NOT_ASSESSED' CHECK (interest IN ('NOT_ASSESSED','INTERESTED','MAYBE_INTERESTED','NOT_INTERESTED')),
  "stage" VARCHAR(24) NOT NULL DEFAULT 'NEW' CHECK (stage IN ('NEW','CONTACTED','FOLLOW_UP','CONVERTED','CLOSED')),
  "do_not_contact" BOOLEAN NOT NULL DEFAULT false, "notes" TEXT,
  "last_call_result" VARCHAR(32), "last_called_at" TIMESTAMPTZ(3),
  "next_follow_up_at" TIMESTAMPTZ(3), "converted_at" TIMESTAMPTZ(3),
  "created_by" UUID NOT NULL, "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (phone IS NOT NULL OR email IS NOT NULL)
);
-- Unique normalized contacts make simultaneous duplicate creation safe.
CREATE UNIQUE INDEX crm_leads_phone_key ON crm_leads(phone);
CREATE UNIQUE INDEX crm_leads_email_key ON crm_leads(email);
CREATE INDEX crm_leads_created_idx ON crm_leads(created_at DESC,id);
CREATE INDEX crm_leads_assigned_follow_up_idx ON crm_leads(assigned_user_id,next_follow_up_at);
CREATE INDEX crm_leads_stage_interest_idx ON crm_leads(stage,interest);
CREATE INDEX crm_leads_converted_idx ON crm_leads(converted_at);
CREATE TABLE "crm_lead_calls" (
  "id" UUID PRIMARY KEY, "lead_id" UUID NOT NULL REFERENCES crm_leads(id),
  "caller_id" UUID NOT NULL REFERENCES users(id), "called_at" TIMESTAMPTZ(3) NOT NULL,
  "result" VARCHAR(32) NOT NULL CHECK (result IN ('ANSWERED','NO_ANSWER','BUSY','WRONG_NUMBER','CALLBACK_REQUESTED')),
  "interest" VARCHAR(32), "notes" TEXT, "next_follow_up_at" TIMESTAMPTZ(3),
  "operation_id" UUID NOT NULL UNIQUE, "request_hash" CHAR(64) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX crm_lead_calls_lead_date_idx ON crm_lead_calls(lead_id,called_at DESC,id);
CREATE INDEX crm_lead_calls_date_result_idx ON crm_lead_calls(called_at,result,lead_id);
CREATE TABLE "crm_lead_events" (
  "id" UUID PRIMARY KEY, "lead_id" UUID NOT NULL REFERENCES crm_leads(id),
  "actor_id" UUID NOT NULL, "action" VARCHAR(40) NOT NULL, "details" JSONB NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX crm_lead_events_lead_date_idx ON crm_lead_events(lead_id,created_at DESC,id);
CREATE OR REPLACE FUNCTION protect_crm_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Lead history is append-only'; END $$;
CREATE TRIGGER crm_calls_append_only BEFORE UPDATE OR DELETE ON crm_lead_calls FOR EACH ROW EXECUTE FUNCTION protect_crm_history();
CREATE TRIGGER crm_events_append_only BEFORE UPDATE OR DELETE ON crm_lead_events FOR EACH ROW EXECUTE FUNCTION protect_crm_history();
