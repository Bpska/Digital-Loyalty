import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { businessNotificationSchema } from './notification-schema';

type NotificationRow = { id: string; kind: string; title: string; message: string; link: string; createdAt: Date; unread: boolean; dismissed: boolean };

@Injectable()
export class BusinessNotificationsService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService, private readonly tenants: TenantPrismaService) {}

  async onModuleInit() {
    for (const statement of businessNotificationSchema) await this.prisma.$executeRawUnsafe(statement);
  }

  list(businessId: string, userId: string) {
    return this.tenants.forTenant(businessId, async tx => {
      const notifications = await tx.$queryRaw<NotificationRow[]>(Prisma.sql`
        WITH recent AS (
          SELECT id FROM business_notifications WHERE business_id=${businessId}::uuid
          ORDER BY created_at DESC, id DESC LIMIT 200
        )
        SELECT n.id, n.kind, n.title, n.message, n.action_path AS link, n.created_at AS "createdAt",
          r.read_at IS NULL AS unread, r.dismissed_at IS NOT NULL AS dismissed
        FROM business_notifications n
        LEFT JOIN business_notification_receipts r ON r.notification_id=n.id AND r.user_id=${userId}::uuid
        WHERE n.business_id=${businessId}::uuid
          AND (r.dismissed_at IS NULL OR r.read_at IS NULL OR n.id IN (SELECT id FROM recent))
        ORDER BY n.created_at DESC, n.id DESC
      `);
      const [count] = await tx.$queryRaw<Array<{ count: number }>>(Prisma.sql`
        SELECT count(*)::int AS count FROM business_notifications n
        LEFT JOIN business_notification_receipts r ON r.notification_id=n.id AND r.user_id=${userId}::uuid
        WHERE n.business_id=${businessId}::uuid AND r.read_at IS NULL
      `);
      return { notifications, unreadCount: count?.count ?? 0 };
    });
  }

  markRead(businessId: string, userId: string, ids: string[]) {
    if (!ids.length) return Promise.resolve({ updated: 0 });
    return this.tenants.forTenant(businessId, async tx => {
      const updated = await tx.$executeRaw(Prisma.sql`
        INSERT INTO business_notification_receipts (notification_id, user_id, read_at)
        SELECT n.id, ${userId}::uuid, clock_timestamp() FROM business_notifications n
        WHERE n.business_id=${businessId}::uuid AND n.id IN (${Prisma.join(ids.map(id => Prisma.sql`${id}::uuid`))})
        ON CONFLICT (notification_id, user_id) DO UPDATE SET read_at=COALESCE(business_notification_receipts.read_at, EXCLUDED.read_at)
      `);
      return { updated };
    });
  }

  dismiss(businessId: string, userId: string, id: string) {
    return this.tenants.forTenant(businessId, async tx => {
      const updated = await tx.$executeRaw(Prisma.sql`
        INSERT INTO business_notification_receipts (notification_id, user_id, dismissed_at)
        SELECT n.id, ${userId}::uuid, clock_timestamp() FROM business_notifications n
        WHERE n.business_id=${businessId}::uuid AND n.id=${id}::uuid
        ON CONFLICT (notification_id, user_id) DO UPDATE SET dismissed_at=COALESCE(business_notification_receipts.dismissed_at, EXCLUDED.dismissed_at)
      `);
      return { updated };
    });
  }
}
