jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { additionBlockReason, applyDiningAddition } from './dining-additions';
import { ConfirmDiningAddition } from './dining.dto';
import { DiningService } from './dining.service';

describe('Customer dining additions policy and replay', () => {
  const doc = { status: 'OPEN', channel: 'DINE_IN', paidTotal: new Prisma.Decimal(0), balanceDue: new Prisma.Decimal(100), grandTotal: new Prisma.Decimal(100) } as const;
  it.each(['NEW', 'ACCEPTED', 'PREPARING'] as const)('allows unpaid OPEN orders with %s kitchen work', status => {
    expect(additionBlockReason(doc, [{ status }], true)).toBeNull();
  });
  it.each(['READY', 'SERVED', 'CANCELLED'] as const)('blocks %s even if another kitchen batch is NEW', status => {
    expect(additionBlockReason(doc, [{ status: 'NEW' }, { status }], true)).not.toBeNull();
  });
  it.each(['PAID', 'FINALIZED', 'CANCELLED', 'VOID', 'DRAFT'] as const)('blocks document state %s', status => {
    expect(additionBlockReason({ ...doc, status }, [{ status: 'NEW' }], true)).not.toBeNull();
  });
  it('blocks closed sessions, partial payment, and missing kitchen work', () => {
    expect(additionBlockReason(doc, [{ status: 'NEW' }], false)).not.toBeNull();
    expect(additionBlockReason({ ...doc, paidTotal: new Prisma.Decimal(1) }, [{ status: 'NEW' }], true)).toMatch(/prepaid/);
    expect(additionBlockReason(doc, [], true)).not.toBeNull();
  });
  it.each([0, -1, 100, 1.5, '2'])('rejects invalid quantity %s at the API boundary', quantity => {
    const dto = plainToInstance(ConfirmDiningAddition, { quoteHash: 'a'.repeat(64), items: [{ variantId: '10000000-0000-4000-8000-000000000001', quantity }] });
    expect(validateSync(dto).length).toBeGreaterThan(0);
  });
  it('rejects client price and business overrides', () => {
    const dto = plainToInstance(ConfirmDiningAddition, { businessId: 'foreign', quoteHash: 'a'.repeat(64), items: [{ variantId: '10000000-0000-4000-8000-000000000001', quantity: 1, price: 1 }] });
    expect(validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length).toBeGreaterThan(0);
  });
  it('returns a committed receipt before rechecking a now-ineligible order', async () => {
    const dto = { items: [{ variantId: 'v1', quantity: 1 }], quoteHash: 'a'.repeat(64) };
    const sha = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const tx = { $executeRaw: jest.fn(), outboxEvent: { findMany: jest.fn(async () => [{ payload: { requestKey: sha(['user', 'order', 'key']), fingerprint: sha(dto) } }]) },
      salesDocument: { findFirst: jest.fn() }, salesLine: { createMany: jest.fn() } };
    await applyDiningAddition(tx as never, {} as never, 'user', 'business', 'order', 'key', dto);
    expect(tx.salesDocument.findFirst).not.toHaveBeenCalled();
    expect(tx.salesLine.createMany).not.toHaveBeenCalled();
    await expect(applyDiningAddition(tx as never, {} as never, 'user', 'business', 'order', 'key', { ...dto, items: [{ variantId: 'v1', quantity: 2 }] })).rejects.toThrow('different additions');
  });
  it('does not allow a customer to quote or alter another customer order', async () => {
    const tenant = { forCustomer: jest.fn(async () => null), forTenant: jest.fn() };
    const service = new DiningService({} as never, tenant as never, {} as never);
    await expect(service.quoteAddition('user', 'foreign-order', { items: [{ variantId: 'v1', quantity: 1 }] })).rejects.toThrow('Order not found');
    await expect(service.addItems('user', 'foreign-order', 'key', { items: [{ variantId: 'v1', quantity: 1 }], quoteHash: 'a'.repeat(64) })).rejects.toThrow('Order not found');
    expect(tenant.forTenant).not.toHaveBeenCalled();
  });
});
