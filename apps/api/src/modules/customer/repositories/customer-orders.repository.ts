import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class CustomerOrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOrdersForCustomer(userId: string, limit = 50, afterId?: string) {
    return this.prisma.salesDocument.findMany({
      where: {
        OR: [{ customerId: userId }, { createdBy: userId }],
        docType: { in: ['ORDER', 'INVOICE'] },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(afterId ? { cursor: { id: afterId }, skip: 1 } : {}),
      take: limit,
      select: {
        id: true,
        docType: true,
        channel: true,
        businessId: true,
        branchId: true,
        docNo: true,
        status: true,
        subtotal: true,
        grandTotal: true,
        createdAt: true,
        diningTableId: true,
        lines: {
          select: {
            id: true,
            qty: true,
            lineTotal: true,
            kitchenStatus: true,
            variant: { select: { name: true } },
          },
        },
      },
    });
  }

  findOrderForCancel(userId: string, id: string) {
    return this.prisma.salesDocument.findFirst({
      where: {
        id,
        OR: [{ customerId: userId }, { createdBy: userId }],
        docType: 'ORDER',
      },
      select: { id: true, status: true, businessId: true },
    });
  }

  markOrderCancelled(id: string) {
    return this.prisma.salesDocument.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }

  findOrderDetail(userId: string, id: string) {
    return this.prisma.salesDocument.findFirst({
      where: { id, createdBy: userId, docType: 'ORDER' },
      select: {
        id: true,
        docNo: true,
        status: true,
        version: true,
        subtotal: true,
        grandTotal: true,
        createdAt: true,
        diningTableId: true,
        lines: { select: { id: true, kitchenStatus: true } },
      },
    });
  }
}
