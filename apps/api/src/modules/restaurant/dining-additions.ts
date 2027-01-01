import { publishBusinessNotification } from '../business-notifications/publish-business-notification';
import { isSoldOutToday } from './sold-out';
import { HttpStatus } from '@nestjs/common';
import { Prisma, type SalesDocument, type KitchenOrderTicket } from '@prisma/client';
import { createHash } from 'node:crypto';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { RestaurantService } from './restaurant.service';
import type { DiningLine, ConfirmDiningAddition } from './dining.dto';

const conflict = (message: string): never => { throw new DomainException(ErrorCode.VALIDATION_FAILED, message, HttpStatus.CONFLICT); };
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function additionBlockReason(doc: Pick<SalesDocument, 'status' | 'channel' | 'paidTotal' | 'balanceDue' | 'grandTotal'>,
  tickets: Pick<KitchenOrderTicket, 'status'>[], sessionOpen: boolean): string | null {
  if (doc.paidTotal.gt(0) || doc.status === 'PAID' || doc.status === 'PARTIALLY_PAID') return 'Additions to prepaid or partially paid orders are not supported. Please contact the venue.';
  if (doc.status !== 'OPEN' || doc.channel !== 'DINE_IN' || !sessionOpen || !doc.balanceDue.equals(doc.grandTotal)) return 'This order is closed or settled and cannot accept more items.';
  if (!tickets.length || tickets.some(t => !['NEW', 'ACCEPTED', 'PREPARING'].includes(t.status))) return 'More items can only be added while the order is new, accepted or preparing.';
  return null;
}

async function state(tx: Prisma.TransactionClient, userId: string, businessId: string, id: string) {
  const doc = await tx.salesDocument.findFirst({ where: { id, businessId, customerId: userId, docType: 'ORDER' } });
  if (!doc) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
  const tickets = await tx.kitchenOrderTicket.findMany({ where: { businessId, documentId: id }, orderBy: { id: 'asc' } });
  const session = doc.tableSessionId ? await tx.tableSession.findFirst({ where: { id: doc.tableSessionId, businessId, status: 'OPEN' } }) : null;
  const reason = additionBlockReason(doc, tickets, Boolean(session));
  if (reason) conflict(reason);
  return { doc, tickets };
}

async function price(tx: Prisma.TransactionClient, restaurant: RestaurantService, doc: SalesDocument, items: DiningLine[]) {
  const variants = await tx.itemVariant.findMany({ where: { businessId: doc.businessId,
    id: { in: items.map(i => i.variantId) }, item: { isActive: true } }, include: { item: true } });
  const stations = await tx.kitchenStation.findMany({ where: { businessId: doc.businessId, branchId: doc.branchId, isActive: true } });
  if (variants.length !== new Set(items.map(i => i.variantId)).size || variants.some(v => {
    const menu = ((v.attributes as Record<string, Prisma.JsonValue>)?.menu ?? {}) as Record<string, Prisma.JsonValue>;
    return !v.item.isActive || isSoldOutToday(menu) || menu.isAvailable === false || menu.available === false || menu.status === 'Unavailable'
      || (Array.isArray(menu.availableChannels) && menu.availableChannels.length > 0 && !menu.availableChannels.includes('Dine-in'))
      || (v.item.kitchenStationId && !stations.some(s => s.id === v.item.kitchenStationId));
  })) conflict('One or more selected items are no longer available. Review the menu and try again.');
  // Existing order/coupon snapshots stay unchanged; additions use current menu
  // prices and the same Decimal tax/unit calculation as a new dining order.
  return restaurant.priceOrderWithin(tx, doc.businessId, { branchId: doc.branchId, placeOfSupply: doc.placeOfSupply,
    lines: items.map(i => ({ variantId: i.variantId, unitId: variants.find(v => v.id === i.variantId)!.item.baseUnitId,
      quantity: String(i.quantity), ...(i.note ? { note: i.note } : {}) })) });
}

async function preview(tx: Prisma.TransactionClient, restaurant: RestaurantService, userId: string, businessId: string, id: string, items: DiningLine[]) {
  const { doc, tickets } = await state(tx, userId, businessId, id);
  const priced = await price(tx, restaurant, doc, items);
  const sum = (field: 'gross' | 'taxableValue' | 'discount' | 'cgst' | 'sgst' | 'igst' | 'cess' | 'lineTotal') => priced.prepared.reduce((total, p) => total.plus(p.tax[field]), new Prisma.Decimal(0));
  const additionTotal = sum('lineTotal');
  const result = { orderId: id, orderVersion: doc.version, originalTotal: doc.grandTotal.toFixed(2),
    additionSubtotal: sum('gross').toFixed(2), additionTax: sum('cgst').plus(sum('sgst')).plus(sum('igst')).plus(sum('cess')).toFixed(2),
    additionTotal: additionTotal.toFixed(2), updatedTotal: doc.grandTotal.plus(additionTotal).toFixed(2), paymentMode: 'PAY_AT_VENUE',
    items: priced.prepared.map(p => ({ variantId: p.variant.id, name: p.variant.item.name, quantity: Number(p.qty), unitPrice: p.unitPrice.toFixed(2), total: p.tax.lineTotal.toFixed(2) })) };
  const quoteHash = hash({ ...result, itemsRequested: items, stages: tickets.map(t => [t.id, t.status]),
    taxes: priced.prepared.map(p => p.tax), units: priced.prepared.map(p => p.line.unitId) });
  return { result: { ...result, quoteHash }, doc, priced, sum };
}

export async function quoteDiningAddition(tx: Prisma.TransactionClient, restaurant: RestaurantService, userId: string, businessId: string, id: string, items: DiningLine[]) {
  return (await preview(tx, restaurant, userId, businessId, id, items)).result;
}

export async function applyDiningAddition(tx: Prisma.TransactionClient, restaurant: RestaurantService, userId: string, businessId: string, id: string, key: string, dto: ConfirmDiningAddition) {
  const requestKey = hash([userId, id, key]);
  const fingerprint = hash(dto);
  // Serialize all additions to this order, including concurrent retries. A
  // committed outbox record is the durable receipt, in the same transaction.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`addition:${id}`}, 0))`;
  const receipts = await tx.outboxEvent.findMany({ where: { businessId, aggregateId: id, eventType: 'restaurant.order.items_added' } });
  const replay = receipts.find(r => (r.payload as Record<string, unknown>)['requestKey'] === requestKey);
  if (replay) {
    if ((replay.payload as Record<string, unknown>)['fingerprint'] !== fingerprint) conflict('This request key was already used for different additions.');
    return;
  }
  const target = await tx.salesDocument.findFirst({ where: { id, businessId, customerId: userId, docType: 'ORDER' }, select: { diningTableId: true } });
  if (target?.diningTableId) await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${target.diningTableId}, 0))`;
  await tx.$queryRaw`SELECT id FROM sales_documents WHERE id = ${id}::uuid AND business_id = ${businessId}::uuid FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM kitchen_order_tickets WHERE document_id = ${id}::uuid AND business_id = ${businessId}::uuid ORDER BY id FOR UPDATE`;
  const { result, doc, priced, sum } = await preview(tx, restaurant, userId, businessId, id, dto.items);
  if (result.quoteHash !== dto.quoteHash) conflict('The order or menu prices changed. Review the updated amounts before confirming again.');
  const lineIds = priced.prepared.map(() => uuidv7());
  await tx.salesLine.createMany({ data: priced.prepared.map((p, index) => ({ id: lineIds[index]!, businessId, documentId: id,
    variantId: p.variant.id, unitId: p.line.unitId, qty: p.qty, baseQty: p.baseQty, mrp: p.variant.item.mrp,
    unitPrice: p.unitPrice, discount: p.tax.discount, taxableValue: p.tax.taxableValue, taxRate: p.variant.item.taxRate?.rate ?? new Prisma.Decimal(0),
    cgst: p.tax.cgst, sgst: p.tax.sgst, igst: p.tax.igst, cess: p.tax.cess, lineTotal: p.tax.lineTotal,
    hsnSac: p.variant.item.hsnSac, modifiers: [], kitchenStatus: 'NEW', note: p.line.note ?? null })) });
  const updated = await tx.salesDocument.updateMany({ where: { id, businessId, customerId: userId, version: doc.version, status: 'OPEN', paidTotal: 0 },
    data: { subtotal: { increment: sum('gross') }, discountTotal: { increment: sum('discount') }, taxableTotal: { increment: sum('taxableValue') },
      cgst: { increment: sum('cgst') }, sgst: { increment: sum('sgst') }, igst: { increment: sum('igst') }, cess: { increment: sum('cess') },
      grandTotal: { increment: sum('lineTotal') }, balanceDue: { increment: sum('lineTotal') }, version: { increment: 1 } } });
  if (updated.count !== 1) conflict('The order changed and could not accept these items. Please refresh.');
  await restaurant.sendToKitchenWithin(tx, businessId, userId, id, lineIds);
  await publishBusinessNotification(tx, { businessId, sourceKey: `cafe-addition:${requestKey.slice(0, 100)}`, kind: 'CAFE', title: 'Items added to an app order', message: `${lineIds.length} item(s) added, INR ${result.additionTotal}.`, actionPath: '/restaurant/live-orders' });
  await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: doc.branchId, aggregateId: id,
    eventType: 'restaurant.order.items_added', payload: { requestKey, fingerprint, lineIds,
      additionTotal: result.additionTotal, updatedTotal: result.updatedTotal } } });
}
