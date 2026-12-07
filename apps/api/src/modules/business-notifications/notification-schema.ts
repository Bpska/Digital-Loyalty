// Shared by Prisma-backed hotel/cafe operations and the legacy SQL salon module.
export const businessNotificationSchema = [
  `CREATE TABLE IF NOT EXISTS business_notifications (
    id UUID PRIMARY KEY, business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    source_key VARCHAR(160) NOT NULL, kind VARCHAR(24) NOT NULL,
    title VARCHAR(180) NOT NULL, message TEXT NOT NULL, action_path VARCHAR(240) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(), UNIQUE(business_id, source_key)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_business_notifications_feed ON business_notifications(business_id, created_at DESC, id DESC)`,
  `CREATE TABLE IF NOT EXISTS business_notification_receipts (
    notification_id UUID NOT NULL REFERENCES business_notifications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at TIMESTAMPTZ, dismissed_at TIMESTAMPTZ,
    PRIMARY KEY(notification_id, user_id)
  )`,
];
