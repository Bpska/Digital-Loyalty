import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

/**
 * Limits the rest of a transaction to one business: sets the business the row-level security
 * policies check, and drops to a role those policies apply to (the owner would bypass them).
 * Both are local to the transaction, so nothing leaks to the next user of the connection.
 */
export const tenantScope = (businessId: string) =>
  Prisma.sql`SELECT set_config('app.business_id', ${businessId}, true), set_config('role', 'heylane_app', true)`;

@Injectable()
export class TenantPrismaService {
  constructor(private readonly prisma: PrismaService) {}

  async forCustomer<T>(userId: string, work: (transaction: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(async transaction => {
      await transaction.$executeRaw`SELECT set_config('app.customer_id', ${userId}, true)`;
      return work(transaction);
    }, { maxWait: 5_000, timeout: 20_000 });
  }

  async forTenant<T>(
    businessId: string,
    work: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$executeRaw(tenantScope(businessId));
      return work(transaction);
    }, { maxWait: 5_000, timeout: 20_000 });
  }
}
