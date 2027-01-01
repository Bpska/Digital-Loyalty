import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

const EVERY_MS = 6 * 60 * 60 * 1000;

/**
 * Removes cafe points whose validity has passed. The oldest points are treated as spent first, so
 * only what is left of an expired batch is taken. Running it twice changes nothing.
 */
@Injectable()
export class LoyaltyExpiryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LoyaltyExpiryService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly db: PrismaService) {}

  onModuleInit() {
    const run = () => void this.expire().catch((error) => this.logger.warn(`Point expiry failed: ${error instanceof Error ? error.message : error}`));
    this.timer = setInterval(run, EVERY_MS);
    this.timer.unref?.();
    setTimeout(run, 60_000).unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /** Returns how many customers lost points. */
  expire(now = new Date()) {
    return this.db.$transaction(async (tx) => {
      // Only one server does this at a time.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('loyalty-expiry'))`;
      return tx.$executeRaw`
        WITH due AS (
          SELECT t.wallet_id,
                 coalesce(sum(t.points) FILTER (WHERE t.points > 0 AND t.expires_at <= ${now}), 0)
                   - coalesce(-sum(t.points) FILTER (WHERE t.points < 0), 0) AS points
            FROM loyalty_transactions t
            JOIN businesses b ON b.id = t.business_id AND b.category ~* 'caf|restaurant|restro[_ -]?caf|food|dining|bakery|coffee'
           WHERE t.wallet_id IN (SELECT wallet_id FROM loyalty_transactions WHERE points > 0 AND expires_at <= ${now})
           GROUP BY t.wallet_id
        ), changed AS (
          UPDATE loyalty_wallets w
             SET points_balance = w.points_balance - least(due.points, w.points_balance)::int, version = w.version + 1, updated_at = now()
            FROM due, loyalty_wallets before
           WHERE w.id = due.wallet_id AND before.id = w.id AND due.points > 0 AND w.points_balance > 0
          RETURNING w.id, w.business_id, w.points_balance AS balance, before.points_balance - w.points_balance AS removed
        )
        INSERT INTO loyalty_transactions (id, business_id, wallet_id, type, points, balance_after, monetary_value, source_type, source_id, idempotency_key)
        SELECT gen_random_uuid(), business_id, id, 'EXPIRE', -removed, balance, 0, 'EXPIRY', id, 'expire:' || gen_random_uuid()
          FROM changed WHERE removed > 0`;
    });
  }
}
