import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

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
      await transaction.$executeRaw`SELECT set_config('app.business_id', ${businessId}, true)`;
      return work(transaction);
    }, { maxWait: 5_000, timeout: 20_000 });
  }
}
