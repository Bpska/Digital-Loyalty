import { OutboxDispatcherService } from '../src/infrastructure/outbox/outbox-dispatcher.service';
import type { PrismaService } from '../src/database/prisma.service';

describe('OutboxDispatcherService (Reliable Database Outbox Dispatch)', () => {
  let mockPrisma: any;
  let mockRedis: any;
  let service: OutboxDispatcherService;

  beforeEach(() => {
    mockPrisma = {
      outboxEvent: {
        findMany: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    mockRedis = {
      status: 'ready',
      publish: jest.fn().mockResolvedValue(1),
    };
    service = new OutboxDispatcherService(mockPrisma as PrismaService, mockRedis);
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('dispatches pending events and marks DELIVERED in PostgreSQL database', async () => {
    const mockEvents = [
      {
        id: 'event-1',
        eventType: 'invoice.paid',
        aggregateId: 'doc-1',
        businessId: 'biz-1',
        branchId: 'branch-1',
        payload: { documentId: 'doc-1', grandTotal: '150.00' },
        occurredAt: new Date(),
        attempts: 0,
      },
    ];

    mockPrisma.outboxEvent.findMany.mockResolvedValue(mockEvents);

    const result = await service.dispatchPending();
    expect(result).toEqual({ dispatched: 1, succeeded: 1, failed: 0 });

    // Verifies published to Redis
    expect(mockRedis.publish).toHaveBeenCalledWith(
      'outbox:invoice.paid',
      expect.stringContaining('doc-1'),
    );

    // Verifies status updated to DELIVERED with deliveredAt timestamp in DB
    expect(mockPrisma.outboxEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-1' },
      data: {
        status: 'DELIVERED',
        deliveredAt: expect.any(Date),
        lastError: null,
      },
    });
  });

  it('does not publish an event claimed by another API replica', async () => {
    mockPrisma.outboxEvent.findMany.mockResolvedValue([{
      id: 'event-raced', eventType: 'invoice.paid', aggregateId: 'doc-raced',
      businessId: 'biz-1', branchId: 'branch-1', payload: {},
      occurredAt: new Date(), attempts: 0,
    }]);
    mockPrisma.outboxEvent.updateMany
      .mockResolvedValueOnce({ count: 0 }) // expired-lease recovery
      .mockResolvedValueOnce({ count: 0 }); // another replica won the claim

    await expect(service.dispatchPending()).resolves.toEqual({
      dispatched: 0, succeeded: 0, failed: 0,
    });
    expect(mockRedis.publish).not.toHaveBeenCalled();
  });

  it('applies exponential backoff on delivery failure rather than assuming delivery succeeded', async () => {
    const mockEvents = [
      {
        id: 'event-fail-1',
        eventType: 'invoice.finalized',
        aggregateId: 'doc-fail',
        businessId: 'biz-1',
        branchId: 'branch-1',
        payload: { documentId: 'doc-fail' },
        occurredAt: new Date(),
        attempts: 1, // already failed once
      },
    ];

    mockPrisma.outboxEvent.findMany.mockResolvedValue(mockEvents);
    // Force dispatch failure
    mockRedis.publish.mockRejectedValue(new Error('Broker connection refused'));

    const result = await service.dispatchPending();
    expect(result).toEqual({ dispatched: 1, succeeded: 0, failed: 1 });

    // Expect attempts incremented and backoff applied on availableAt
    expect(mockPrisma.outboxEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-fail-1' },
      data: {
        attempts: { increment: 1 },
        lastError: expect.stringContaining('Broker connection refused'),
        availableAt: expect.any(Date),
        status: 'PENDING',
      },
    });
  });

  it('transitions event status to FAILED after 5 failed attempts to prevent infinite retry loops', async () => {
    const mockEvents = [
      {
        id: 'event-max-attempts',
        eventType: 'invoice.failed',
        aggregateId: 'doc-max',
        businessId: 'biz-1',
        branchId: 'branch-1',
        payload: {},
        occurredAt: new Date(),
        attempts: 4, // 5th attempt will be reached
      },
    ];

    mockPrisma.outboxEvent.findMany.mockResolvedValue(mockEvents);
    mockRedis.publish.mockRejectedValue(new Error('Fatal delivery failure'));

    await service.dispatchPending();

    expect(mockPrisma.outboxEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-max-attempts' },
      data: {
        attempts: { increment: 1 },
        lastError: expect.stringContaining('Fatal delivery failure'),
        availableAt: expect.any(Date),
        status: 'DEAD_LETTER',
      },
    });
  });
});
