import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';

export interface BusinessNotificationInput {
  businessId: string;
  sourceKey: string;
  kind: 'HOTEL' | 'CAFE' | 'SALON';
  title: string;
  message: string;
  actionPath: string;
}

// Called inside the booking/order transaction: failed operations never generate alerts.
export async function publishBusinessNotification(tx: Pick<Prisma.TransactionClient, '$executeRaw'>, input: BusinessNotificationInput) {
  await tx.$executeRaw(Prisma.sql`
    INSERT INTO business_notifications (id, business_id, source_key, kind, title, message, action_path)
    VALUES (${randomUUID()}::uuid, ${input.businessId}::uuid, ${input.sourceKey}, ${input.kind}, ${input.title}, ${input.message}, ${input.actionPath})
    ON CONFLICT (business_id, source_key) DO NOTHING
  `);
}
