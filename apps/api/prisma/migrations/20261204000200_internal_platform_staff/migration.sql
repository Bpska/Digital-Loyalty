-- CreateTable
CREATE TABLE "platform_staff" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" VARCHAR(40) NOT NULL,
  "permissions" JSONB NOT NULL DEFAULT '[]',
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "notes" VARCHAR(240),
  "invited_by_id" UUID,
  "invited_at" TIMESTAMPTZ(3),
  "deactivated_at" TIMESTAMPTZ(3),
  "deactivated_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "platform_staff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platform_staff_user_id_key" ON "platform_staff"("user_id");
CREATE INDEX "platform_staff_role_is_active_idx" ON "platform_staff"("role", "is_active");
CREATE INDEX "platform_staff_is_active_idx" ON "platform_staff"("is_active");

-- AddForeignKey
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_invited_by_id_fkey" FOREIGN KEY ("invited_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Safe idempotent backfill ONLY for verified internal platform accounts (SUPER_ADMIN / SUPPORT)
INSERT INTO "platform_staff" ("id", "user_id", "role", "permissions", "is_active", "created_at", "updated_at")
SELECT
  gen_random_uuid(),
  u."id",
  u."platform_role"::text,
  CASE
    WHEN u."platform_role" = 'SUPER_ADMIN' THEN '["overview:read","businesses:read","businesses:manage","users:read","user_activity:read","staff:read","staff:manage","billing:read","billing:manage","analytics:read","notifications:send","audit_logs:read","moderation:manage","access:manage","agents:manage","settings:manage"]'::jsonb
    ELSE '["overview:read","businesses:read","users:read","user_activity:read","audit_logs:read"]'::jsonb
  END,
  u."is_active",
  u."created_at",
  CURRENT_TIMESTAMP
FROM "users" u
WHERE u."platform_role" IN ('SUPER_ADMIN', 'SUPPORT')
  AND u."deleted_at" IS NULL
ON CONFLICT ("user_id") DO NOTHING;
