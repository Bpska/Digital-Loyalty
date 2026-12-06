-- 24/7 Customer Support Shifts, Tickets, Messages, and Shift Handovers

CREATE TABLE IF NOT EXISTS "hl_support_shifts" (
  "id" UUID NOT NULL,
  "team" VARCHAR(24) NOT NULL,
  "day_of_week" INTEGER NOT NULL,
  "start_minute" INTEGER NOT NULL,
  "end_minute" INTEGER NOT NULL,
  "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  "assigned_user_id" UUID,
  "backup_user_id" UUID,
  "agent_status" VARCHAR(24) NOT NULL DEFAULT 'OFFLINE',
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "notes" VARCHAR(300),
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hl_support_shifts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "hl_support_shifts_team_day_of_week_is_active_idx" ON "hl_support_shifts"("team", "day_of_week", "is_active");
CREATE INDEX IF NOT EXISTS "hl_support_shifts_assigned_user_id_idx" ON "hl_support_shifts"("assigned_user_id");

CREATE TABLE IF NOT EXISTS "hl_support_tickets" (
  "id" UUID NOT NULL,
  "ticket_number" VARCHAR(32) NOT NULL,
  "customer_user_id" UUID,
  "customer_name" VARCHAR(160),
  "customer_email" VARCHAR(320),
  "customer_phone" VARCHAR(30),
  "category" VARCHAR(24) NOT NULL DEFAULT 'GENERAL',
  "team" VARCHAR(24) NOT NULL DEFAULT 'COMMON',
  "priority" VARCHAR(24) NOT NULL DEFAULT 'NORMAL',
  "status" VARCHAR(24) NOT NULL DEFAULT 'QUEUED',
  "subject" VARCHAR(220) NOT NULL,
  "assigned_user_id" UUID,
  "escalated_by_id" UUID,
  "escalation_reason" VARCHAR(400),
  "response_due_at" TIMESTAMPTZ(3),
  "first_responded_at" TIMESTAMPTZ(3),
  "resolved_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hl_support_tickets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "hl_support_tickets_ticket_number_key" ON "hl_support_tickets"("ticket_number");
CREATE INDEX IF NOT EXISTS "hl_support_tickets_team_status_created_at_idx" ON "hl_support_tickets"("team", "status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "hl_support_tickets_assigned_user_id_status_idx" ON "hl_support_tickets"("assigned_user_id", "status");
CREATE INDEX IF NOT EXISTS "hl_support_tickets_customer_user_id_created_at_idx" ON "hl_support_tickets"("customer_user_id", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "hl_support_ticket_messages" (
  "id" UUID NOT NULL,
  "ticket_id" UUID NOT NULL,
  "sender_type" VARCHAR(24) NOT NULL,
  "sender_id" UUID,
  "sender_name" VARCHAR(160) NOT NULL,
  "body" TEXT NOT NULL,
  "is_internal_note" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hl_support_ticket_messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "hl_support_ticket_messages_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "hl_support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "hl_support_ticket_messages_ticket_id_created_at_idx" ON "hl_support_ticket_messages"("ticket_id", "created_at");

CREATE TABLE IF NOT EXISTS "hl_support_handovers" (
  "id" UUID NOT NULL,
  "team" VARCHAR(24) NOT NULL,
  "from_user_id" UUID,
  "to_user_id" UUID,
  "handover_note" TEXT NOT NULL,
  "open_ticket_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "urgent_ticket_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hl_support_shift_handovers_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "hl_support_shift_handovers_team_created_at_idx" ON "hl_support_handovers"("team", "created_at" DESC);
