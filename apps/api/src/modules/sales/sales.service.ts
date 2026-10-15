import { HttpStatus, Injectable } from '@nestjs/common';
import { PaymentStatus, Prisma, SalesDocumentStatus, SalesDocumentType, StockMovementType } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { createHash } from 'node:crypto';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { calculateTax } from '../billing-core/tax-calculator';
import type { FinalizeSaleDto } from './dto/finalize-sale.dto';
import type { CloseCashDrawerDto, OpenCashDrawerDto } from './dto/cash-drawer.dto';
import { earnedPoints } from '../phase7/loyalty.rules';

const money = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
const zero = () => new Prisma.Decimal(0);

@Injectable()
export class SalesService {
  constructor(private readonly tenantDb: TenantPrismaService) {}

  list(businessId: string) {
    return this.tenantDb.forTenant(businessId, (tx) => tx.salesDocument.findMany({ where: { businessId }, include: { lines: true, payments: true }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50 }));
  }

  finalize(businessId: string, actorId: string, idempotencyKey: string, dto: FinalizeSaleDto) {
    if (!idempotencyKey || idempotencyKey.length > 128) throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'A valid Idempotency-Key header is required', HttpStatus.BAD_REQUEST);
    const requestHash = createHash('sha256').update(JSON.stringify(dto)).digest('hex');
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const storedKey = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key: idempotencyKey } } });
      if (storedKey && storedKey.requestHash !== requestHash) throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_CONFLICT, 'Idempotency key was already used with a different request', HttpStatus.CONFLICT);
      const replay = await tx.salesDocument.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey } }, include: { lines: true, payments: true } });
      if (replay) return replay;
      if (!storedKey) await tx.idempotencyKey.create({ data: { id: uuidv7(), businessId, key: idempotencyKey, requestHash, lockedUntil: new Date(Date.now() + 30_000), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });

      const terminal = await tx.billingTerminal.findFirst({ where: { id: dto.terminalId, businessId, branchId: dto.branchId, isActive: true }, include: { defaultLocation: true } });
      if (!terminal) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Active terminal not found for branch', HttpStatus.NOT_FOUND);
      const taxProfile = await tx.businessTaxProfile.findFirst({ where: { businessId, effectiveFrom: { lte: new Date() }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date() } }] }, orderBy: { effectiveFrom: 'desc' } });
      if (!taxProfile) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Business tax profile is required before billing', HttpStatus.CONFLICT);

      const variantIds = [...new Set(dto.lines.map((line) => line.variantId))];
      const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: variantIds } }, include: { item: { include: { taxRate: true, baseUnit: true } }, conversions: true } });
      if (variants.length !== variantIds.length) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'One or more sale items were not found', HttpStatus.NOT_FOUND);
      const byId = new Map(variants.map((variant) => [variant.id, variant]));
      const intraState = taxProfile.stateCode === dto.placeOfSupply;
      const composition = taxProfile.registration === 'COMPOSITION';
      const prepared = dto.lines.map((line) => {
        const variant = byId.get(line.variantId)!;
        const conversion = line.unitId === variant.item.baseUnitId ? new Prisma.Decimal(1) : variant.conversions.find((entry) => entry.unitId === line.unitId)?.factorToBase;
        if (!conversion) throw new DomainException(ErrorCode.VALIDATION_FAILED, `Invalid sales unit for ${variant.item.name}`, HttpStatus.BAD_REQUEST);
        const qty = new Prisma.Decimal(line.quantity);
        const baseQty = qty.mul(conversion).toDecimalPlaces(4);
        const taxRate = variant.item.taxRate;
        const tax = calculateTax({ quantity: qty, unitPrice: line.unitPrice, discount: line.discount ?? '0', taxRate: taxRate?.rate ?? '0', cessRate: taxRate?.cess ?? '0', priceIncludesTax: variant.item.priceIncludesTax, intraState, exempt: composition || (taxRate?.isExempt ?? false) });
        return { input: line, variant, qty, baseQty, tax };
      });

      const subtotal = prepared.reduce((v, line) => v.plus(line.tax.gross), zero());
      const discountTotal = prepared.reduce((v, line) => v.plus(line.tax.discount), zero());
      const taxableTotal = prepared.reduce((v, line) => v.plus(line.tax.taxableValue), zero());
      const cgst = prepared.reduce((v, line) => v.plus(line.tax.cgst), zero());
      const sgst = prepared.reduce((v, line) => v.plus(line.tax.sgst), zero());
      const igst = prepared.reduce((v, line) => v.plus(line.tax.igst), zero());
      const cess = prepared.reduce((v, line) => v.plus(line.tax.cess), zero());
      const unrounded = taxableTotal.plus(cgst).plus(sgst).plus(igst).plus(cess);
      const grandTotal = money(unrounded);
      const roundOff = grandTotal.minus(unrounded);
      const paidTotal = money(dto.payments.reduce((v, payment) => v.plus(payment.amount), zero()));
      if (paidTotal.lt(0) || paidTotal.gt(grandTotal)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Payment total must be between zero and invoice total', HttpStatus.BAD_REQUEST);

      const year = new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1;
      const financialYear = `${year}-${String(year + 1).slice(-2)}`;
      let series = await tx.numberSeries.findFirst({ where: { businessId, branchId: dto.branchId, terminalId: dto.terminalId, docType: SalesDocumentType.INVOICE, financialYear } });
      if (!series) series = await tx.numberSeries.create({ data: { id: uuidv7(), businessId, branchId: dto.branchId, terminalId: dto.terminalId, docType: SalesDocumentType.INVOICE, financialYear, prefix: terminal.invoiceSeriesPrefix } });
      const allocated = await tx.numberSeries.update({ where: { id: series.id }, data: { nextNumber: { increment: 1 }, version: { increment: 1 } } });
      const sequence = allocated.nextNumber - BigInt(1);
      const docNo = `${series.prefix}/${financialYear}/${sequence.toString().padStart(6, '0')}`;
      const documentId = uuidv7();

      type StockRequirement = { variantId: string; batchId: string | null; quantity: Prisma.Decimal; movement: StockMovementType; label: string };
      const requirements: StockRequirement[] = [];
      for (const line of prepared) {
        if (line.variant.item.kind === 'RECIPE') {
          const recipe = await tx.recipe.findFirst({ where: { businessId, itemId: line.variant.item.id, isActive: true } });
          if (!recipe) throw new DomainException(ErrorCode.VALIDATION_FAILED, `Active recipe missing for ${line.variant.item.name}`, HttpStatus.CONFLICT);
          const recipeLines = await tx.recipeLine.findMany({ where: { businessId, recipeId: recipe.id } });
          if (!recipeLines.length) throw new DomainException(ErrorCode.VALIDATION_FAILED, `Recipe has no ingredients for ${line.variant.item.name}`, HttpStatus.CONFLICT);
          const ingredients = await tx.itemVariant.findMany({ where: { businessId, id: { in: recipeLines.map((entry) => entry.ingredientVariantId) } }, include: { item: true, conversions: true } });
          for (const recipeLine of recipeLines) {
            const ingredient = ingredients.find((entry) => entry.id === recipeLine.ingredientVariantId);
            if (!ingredient) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Recipe ingredient is unavailable', HttpStatus.CONFLICT);
            const factor = recipeLine.unitId === ingredient.item.baseUnitId ? new Prisma.Decimal(1) : ingredient.conversions.find((entry) => entry.unitId === recipeLine.unitId)?.factorToBase;
            if (!factor) throw new DomainException(ErrorCode.VALIDATION_FAILED, `Recipe unit conversion missing for ${ingredient.item.name}`, HttpStatus.CONFLICT);
            const quantity = line.baseQty.div(recipe.yieldQty).mul(recipeLine.qty).mul(factor).mul(new Prisma.Decimal(1).plus(recipeLine.wastagePct.div(100))).toDecimalPlaces(4, Prisma.Decimal.ROUND_HALF_UP);
            requirements.push({ variantId: ingredient.id, batchId: null, quantity, movement: StockMovementType.RECIPE_CONSUMPTION, label: ingredient.item.name });
          }
        } else if (line.variant.item.tracksStock) {
          requirements.push({ variantId: line.variant.id, batchId: line.input.batchId ?? null, quantity: line.baseQty, movement: StockMovementType.SALE, label: line.variant.item.name });
        }
      }
      const aggregated = new Map<string, StockRequirement>();
      for (const entry of requirements) {
        const key = `${entry.variantId}:${entry.batchId ?? ''}:${entry.movement}`;
        const current = aggregated.get(key);
        aggregated.set(key, current ? { ...current, quantity: current.quantity.plus(entry.quantity) } : entry);
      }
      for (const requirement of [...aggregated.values()].sort((a, b) => `${a.variantId}:${a.batchId ?? ''}`.localeCompare(`${b.variantId}:${b.batchId ?? ''}`))) {
        const balance = await tx.stockBalance.findFirst({ where: { businessId, locationId: terminal.defaultLocationId, variantId: requirement.variantId, batchId: requirement.batchId } });
        if (!balance) throw new DomainException(ErrorCode.VALIDATION_FAILED, `No stock balance for ${requirement.label}`, HttpStatus.CONFLICT);
        const updated = await tx.stockBalance.updateMany({ where: { id: balance.id, businessId, version: balance.version, ...(terminal.defaultLocation.allowNegative ? {} : { onHand: { gte: requirement.quantity } }) }, data: { onHand: { decrement: requirement.quantity }, version: { increment: 1 } } });
        if (updated.count !== 1) throw new DomainException(ErrorCode.VALIDATION_FAILED, `Insufficient or concurrently changed stock for ${requirement.label}`, HttpStatus.CONFLICT);
        await tx.stockLedger.create({ data: { id: uuidv7(), businessId, locationId: terminal.defaultLocationId, balanceId: balance.id, variantId: requirement.variantId, batchId: requirement.batchId, qtyDelta: requirement.quantity.negated(), unitCost: balance.avgCost, movementType: requirement.movement, refType: 'SalesDocument', refId: documentId, actorId } });
      }

      const status = paidTotal.eq(grandTotal) ? SalesDocumentStatus.PAID : paidTotal.gt(0) ? SalesDocumentStatus.PARTIALLY_PAID : SalesDocumentStatus.FINALIZED;
      const document = await tx.salesDocument.create({ data: { id: documentId, businessId, branchId: dto.branchId, terminalId: dto.terminalId, docType: SalesDocumentType.INVOICE, docNo, channel: dto.channel, status, customerId: dto.customerId ?? null, placeOfSupply: dto.placeOfSupply, subtotal, discountTotal, taxableTotal, cgst, sgst, igst, cess, roundOff, grandTotal, paidTotal, balanceDue: grandTotal.minus(paidTotal), idempotencyKey, createdBy: actorId, finalizedAt: new Date(), lines: { create: prepared.map((line) => ({ id: uuidv7(), businessId, variantId: line.variant.id, batchId: line.input.batchId ?? null, unitId: line.input.unitId, qty: line.qty, baseQty: line.baseQty, mrp: line.variant.item.mrp, unitPrice: new Prisma.Decimal(line.input.unitPrice), discount: line.tax.discount, taxableValue: line.tax.taxableValue, taxRate: line.variant.item.taxRate?.rate ?? zero(), cgst: line.tax.cgst, sgst: line.tax.sgst, igst: line.tax.igst, cess: line.tax.cess, lineTotal: line.tax.lineTotal, hsnSac: line.variant.item.hsnSac })) }, payments: { create: dto.payments.map((payment) => ({ id: uuidv7(), businessId, method: payment.method, amount: new Prisma.Decimal(payment.amount), ...(payment.reference === undefined ? {} : { reference: payment.reference }), status: PaymentStatus.CAPTURED, receivedBy: actorId })) } }, include: { lines: true, payments: true } });
      if (dto.customerId) { const program=await tx.loyaltyProgram.findFirst({where:{businessId,isActive:true}}); if(program){ const points=Math.floor(Number(grandTotal.mul(program.earnPointsPerRupee))); if(points>0){ let wallet=await tx.loyaltyWallet.upsert({where:{businessId_customerId:{businessId,customerId:dto.customerId}},create:{id:uuidv7(),businessId,customerId:dto.customerId},update:{}}); wallet=await tx.loyaltyWallet.update({where:{id:wallet.id},data:{pointsBalance:{increment:points},lifetimeEarned:{increment:points},version:{increment:1}}}); await tx.loyaltyTransaction.create({data:{id:uuidv7(),businessId,walletId:wallet.id,type:'EARN',points,balanceAfter:wallet.pointsBalance,monetaryValue:0,sourceType:'SALES_DOCUMENT',sourceId:documentId,idempotencyKey:'invoice:'+documentId+':earn',...(program.pointsValidityDays?{expiresAt:new Date(Date.now()+program.pointsValidityDays*86400000)}:{})}}); } } }       await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: dto.branchId, eventType: status === SalesDocumentStatus.PAID ? 'invoice.paid' : 'invoice.finalized', aggregateId: documentId, payload: { documentId, docNo, customerId: dto.customerId ?? null, grandTotal: grandTotal.toFixed(2) } } });
      await tx.idempotencyKey.update({ where: { businessId_key: { businessId, key: idempotencyKey } }, data: { statusCode: 201, responseBody: { documentId, docNo }, lockedUntil: null } });
      return document;
    });
  }

  openDrawer(businessId: string, actorId: string, dto: OpenCashDrawerDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const terminal = await tx.billingTerminal.findFirst({ where: { id: dto.terminalId, businessId, isActive: true }, select: { id: true, branchId: true } });
      if (!terminal) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Terminal not found', HttpStatus.NOT_FOUND);
      const existing = await tx.cashDrawerSession.findFirst({ where: { businessId, terminalId: dto.terminalId, status: 'OPEN' } });
      if (existing) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Cash drawer is already open', HttpStatus.CONFLICT);
      const drawer = await tx.cashDrawerSession.create({ data: { id: uuidv7(), businessId, terminalId: dto.terminalId, openingFloat: new Prisma.Decimal(dto.openingFloat), openedBy: actorId } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: terminal.branchId, eventType: 'cash_drawer.opened', aggregateId: drawer.id, payload: { drawerId: drawer.id, terminalId: dto.terminalId } } });
      return drawer;
    });
  }

  closeDrawer(businessId: string, actorId: string, drawerId: string, dto: CloseCashDrawerDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const drawer = await tx.cashDrawerSession.findFirst({ where: { id: drawerId, businessId, status: 'OPEN' }, include: { terminal: true } });
      if (!drawer) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Open cash drawer not found', HttpStatus.NOT_FOUND);
      const cash = await tx.billingPayment.aggregate({ where: { businessId, method: 'CASH', status: 'CAPTURED', createdAt: { gte: drawer.openedAt }, document: { terminalId: drawer.terminalId } }, _sum: { amount: true } });
      const expectedCash = drawer.openingFloat.plus(cash._sum.amount ?? 0);
      const countedCash = new Prisma.Decimal(dto.countedCash);
      const closed = await tx.cashDrawerSession.update({ where: { id: drawer.id }, data: { status: 'CLOSED', expectedCash, countedCash, variance: countedCash.minus(expectedCash), closedBy: actorId, closedAt: new Date() } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: drawer.terminal.branchId, eventType: 'cash_drawer.closed', aggregateId: drawer.id, payload: { drawerId: drawer.id, variance: countedCash.minus(expectedCash).toFixed(2) } } });
      return closed;
    });
  }
  getInvoice(businessId: string, documentId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const invoice = await tx.salesDocument.findFirst({ where: { id: documentId, businessId }, include: { lines: { include: { variant: { include: { item: true } }, unit: true } }, payments: true, terminal: true } });
      if (!invoice) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Invoice not found', HttpStatus.NOT_FOUND);
      const [business, taxProfile] = await Promise.all([
        tx.business.findFirst({ where: { id: businessId }, select: { id: true, name: true, gstin: true, timezone: true } }),
        tx.businessTaxProfile.findFirst({ where: { businessId, effectiveFrom: { lte: invoice.createdAt }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: invoice.createdAt } }] }, orderBy: { effectiveFrom: 'desc' } }),
      ]);
      return { seller: { ...business, taxProfile }, invoice, documentLabel: taxProfile?.registration === 'COMPOSITION' ? 'BILL OF SUPPLY' : 'TAX INVOICE' };
    });
  }}








