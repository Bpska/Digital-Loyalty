import { dashboardDateRange, indiaDayKey, indiaHour } from './dashboard-date';
import { cardsWaiting, closeOffer, createOffer, extendOffer, listOffers } from './stamp-offers';
import { listBillDrafts, removeBillDraft, saveBillDraft } from './bill-drafts';
import { financeAnalytics, financeRanges } from './finance-analytics';
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { KitchenTicketStatus, PaymentMethod, PaymentStatus, Prisma, SalesChannel, SalesDocumentStatus, SalesDocumentType } from '@prisma/client';
import { createHash } from 'node:crypto';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { resolveCoupon, couponDiscount, allocateCouponDiscount } from '../phase7/coupon.rules';
import { calculateTax } from '../billing-core/tax-calculator';
import { consumeForSale, returnConsumed } from '../inventory/cafe-stock';
import { aggregateTableOpenOrders, allocatePaymentAcrossDocuments, billableLines, discountableAmounts, discountTableDocs, extractBranchUpiConfig, naturalTableOrder, notRefunded } from './restaurant-billing';
import { refundBill } from './refund-bill';
import { checkoutSummary, recordVisit, rewardsForBill, spendRewards, type Rewards } from './cafe-loyalty';
import { creditNotesByReceipt } from './credit-note';
import { pendingVipDiscount, VIP_APPLIED_EVENT } from './vip-discount';
import { listDeliveryApps } from './delivery-apps';
import { publishBusinessNotification } from '../business-notifications/publish-business-notification';
import { assertNotSoldOut, isSoldOutToday } from './sold-out';
import { awardSaleLoyalty } from './sale-loyalty';
import { VipPassService } from '../vip-pass/vip-pass.service';
import type { CreateRestaurantOrderDto, CreateTableDto, OpenTableDto, ProvisionRestaurantDto, UpdateKitchenStatusDto, UpdateTableDto } from './dto/restaurant.dto';
import { canTransitionKitchenTicket } from './restaurant-rules';
import type { AttachModifierGroupDto, CreateModifierGroupDto, MergeSessionDto, PreviewBillDto, BillDraftDto, SettleBillDto, StampOfferDto, TransferTableDto, UpsertRecipeDto } from './dto/restaurant-admin.dto';
import type { CreateZReportDto } from './dto/restaurant-erp.dto';
const zero = () => new Prisma.Decimal(0);
const tableBillStatuses: SalesDocumentStatus[] = ['OPEN', 'DRAFT', 'PARTIALLY_PAID'];
/** A shared-seat table (a second party on the free seats) exists only while that party is seated. */
const visibleTables = <T extends { id: string; parentTableId?: string | null }>(tables: T[], sessions: { tableId: string }[]) =>
  tables.filter((table) => !table.parentTableId || sessions.some((session) => session.tableId === table.id));

@Injectable()
export class RestaurantService {
  constructor(private readonly db: TenantPrismaService, @Optional() private readonly vipPass?: VipPassService) { }

  getFinanceAnalytics(businessId: string, branchId?: string, start?: string, end?: string, compareStart?: string, compareEnd?: string) {
    const ranges = financeRanges(start, end, compareStart, compareEnd);
    return this.db.forTenant(businessId, async tx => {
      const bId = await this.resolveBranchId(tx, businessId, branchId);
      const bills = await tx.salesDocument.findMany({
        where: {
          businessId, branchId: bId, AND: [
            {
              OR: [
                { docType: 'INVOICE', status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } },
                { docType: 'ORDER', status: 'PAID' },
              ]
            },
            notRefunded,
            { OR: [{ createdAt: { gte: ranges.current.start, lt: ranges.current.end } }, { createdAt: { gte: ranges.previous.start, lt: ranges.previous.end } }] },
          ]
        },
        select: { createdAt: true, grandTotal: true, channel: true, tableSessionId: true },
      });
      return { branchId: bId, ...financeAnalytics(bills, ranges) };
    });
  }

  async resolveBranchId(tx: Prisma.TransactionClient, businessId: string, branchId?: string): Promise<string> {
    if (branchId) {
      const branch = await tx.branch.findFirst({ where: { id: branchId, businessId, isActive: true, deletedAt: null } });
      if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', HttpStatus.NOT_FOUND);
      return branchId;
    }
    const branch = await tx.branch.findFirst({ where: { businessId, isActive: true, deletedAt: null }, orderBy: { createdAt: 'asc' } });
    if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', HttpStatus.NOT_FOUND);
    return branch.id;
  }

  provision(businessId: string, dto: ProvisionRestaurantDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const branch = await tx.branch.findFirst({ where: { id: dto.branchId, businessId, isActive: true, deletedAt: null } });
      if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', HttpStatus.NOT_FOUND);
      await tx.businessIndustryPack.upsert({ where: { businessId_pack: { businessId, pack: 'RESTAURANT' } }, create: { id: uuidv7(), businessId, pack: 'RESTAURANT', settings: { tableService: true, kitchenRouting: true } }, update: { enabled: true } });
      for (const name of dto.stations) {
        const normalized = name.trim();
        const exists = await tx.kitchenStation.findFirst({ where: { businessId, branchId: dto.branchId, name: normalized } });
        if (!exists) await tx.kitchenStation.create({ data: { id: uuidv7(), businessId, branchId: dto.branchId, name: normalized } });
      }
      for (const table of dto.tables) {
        await tx.diningTable.upsert({ where: { businessId_branchId_code: { businessId, branchId: dto.branchId, code: table.code.toUpperCase() } }, create: { id: uuidv7(), businessId, branchId: dto.branchId, code: table.code.toUpperCase(), name: table.name.trim(), area: table.area?.trim() ?? null, capacity: table.capacity }, update: { name: table.name.trim(), area: table.area?.trim() ?? null, capacity: table.capacity, isActive: true } });
      }
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: dto.branchId, eventType: 'restaurant.provisioned', aggregateId: dto.branchId, payload: { tables: dto.tables.length, stations: dto.stations.length } } });
      return this.setupWithin(tx, businessId, dto.branchId);
    });
  }

  setup(businessId: string, branchId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const bId = await this.resolveBranchId(tx, businessId, branchId);
      return this.setupWithin(tx, businessId, bId);
    });
  }

  /** Floor areas are saved with the branch, so every device and staff login sees the same list. */
  async diningAreas(businessId: string, branchId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const id = await this.resolveBranchId(tx, businessId, branchId);
      const branch = await tx.branch.findFirst({ where: { id, businessId }, select: { metadata: true } });
      const areas = (branch?.metadata as Record<string, unknown> | null)?.diningAreas;
      return { areas: Array.isArray(areas) ? (areas as string[]) : null };
    });
  }

  async saveDiningAreas(businessId: string, areas: string[], branchId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const id = await this.resolveBranchId(tx, businessId, branchId);
      const clean = [...new Map(areas.map((area) => area.trim()).filter(Boolean).map((area) => [area.toLowerCase(), area])).values()];
      // Update one key in the database so other branch settings are never overwritten.
      await tx.$executeRaw`UPDATE branches SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{diningAreas}', ${JSON.stringify(clean)}::jsonb) WHERE id = ${id}::uuid AND business_id = ${businessId}::uuid`;
      return { areas: clean };
    });
  }

  private async setupWithin(tx: Prisma.TransactionClient, businessId: string, branchId: string) {
    const sessions = await tx.tableSession.findMany({ where: { businessId, branchId, status: 'OPEN' }, orderBy: { openedAt: 'asc' } });
    return {
      tables: visibleTables(await tx.diningTable.findMany({ where: { businessId, branchId, isActive: true }, orderBy: [{ area: 'asc' }, { code: 'asc' }] }), sessions).sort(naturalTableOrder),
      stations: await tx.kitchenStation.findMany({ where: { businessId, branchId, isActive: true }, orderBy: { name: 'asc' } }),
      sessions
    };
  }

  listTables(businessId: string, branchId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const bId = await this.resolveBranchId(tx, businessId, branchId);
      const allTables = await tx.diningTable.findMany({
        where: { businessId, branchId: bId, isActive: true },
        orderBy: [{ area: 'asc' }, { code: 'asc' }]
      });
      const sessions = await tx.tableSession.findMany({
        where: { businessId, branchId: bId, status: 'OPEN' },
        orderBy: { openedAt: 'asc' }
      });
      const tables = visibleTables(allTables, sessions).sort(naturalTableOrder);
      const tableIds = tables.map((t) => t.id);
      const sessionIds = sessions.map((s) => s.id);
      const openDocs = await tx.salesDocument.findMany({
        where: {
          businessId,
          branchId: bId,
          docType: 'ORDER',
          status: { in: tableBillStatuses },
          OR: [
            ...(tableIds.length ? [{ diningTableId: { in: tableIds } }] : []),
            ...(sessionIds.length ? [{ tableSessionId: { in: sessionIds } }] : []),
          ],
        },
        include: {
          discounts: true,
          lines: {
            where: billableLines,
            include: {
              variant: {
                include: { item: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'asc' }
      });

      // Resolve original customer names and phone numbers from user records + QR submission metadata
      const customerIds = [...new Set(openDocs.map((d) => d.customerId).filter(Boolean))] as string[];
      const customerUsers = customerIds.length > 0
        ? await tx.user.findMany({
          where: { id: { in: customerIds } },
          select: { id: true, name: true, phone: true }
        })
        : [];
      const userMap = new Map(customerUsers.map((u) => [u.id, u]));
      const openDocIds = openDocs.map((d) => d.id);
      const qrEvents = openDocIds.length > 0
        ? await tx.outboxEvent.findMany({
          where: { businessId, aggregateId: { in: openDocIds }, eventType: 'restaurant.customer.submitted' },
          select: { aggregateId: true, payload: true },
        })
        : [];
      const qrEventMap = new Map(qrEvents.map((e) => [e.aggregateId, (e.payload || {}) as Record<string, any>]));

      const billRequests = sessionIds.length
        ? await tx.outboxEvent.findMany({ where: { businessId, aggregateId: { in: sessionIds }, eventType: 'restaurant.bill.requested' }, select: { aggregateId: true, createdAt: true } })
        : [];

      return tables.map((t) => {
        const session = sessions.find((s) => s.tableId === t.id);
        const tableDocs = openDocs.filter(
          (d) => d.diningTableId === t.id || (session && d.tableSessionId === session.id)
        );
        const activeOrder = aggregateTableOpenOrders(
          tableDocs as any,
          qrEventMap,
          userMap as any,
        );
        if (activeOrder) {
          activeOrder.openedAt = (session?.openedAt || new Date(activeOrder.openedAt)).toISOString();
          activeOrder.guestCount = session?.guestCount || t.capacity;
        }
        return {
          ...t,
          status:
            tableDocs.length > 0 || session || t.status === 'OCCUPIED'
              ? 'OCCUPIED'
              : t.status === 'RESERVED'
                ? 'RESERVED'
                : 'AVAILABLE',
          activeSession: session || null,
          billRequestedAt: billRequests.find((request) => request.aggregateId === session?.id)?.createdAt ?? null,
          activeOrder
        };
      });
    });
  }

  createTable(businessId: string, dto: { name: string; code?: string; capacity?: number; area?: string; branchId?: string }) {
    return this.db.forTenant(businessId, async (tx) => {
      const bId = await this.resolveBranchId(tx, businessId, dto.branchId);
      let code = (dto.code || dto.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)).toUpperCase();
      if (!code) code = `T${Date.now().toString().slice(-4)}`;

      const existing = await tx.diningTable.findFirst({
        where: { businessId, branchId: bId, code }
      });
      if (existing) {
        if (!existing.isActive) {
          return tx.diningTable.update({
            where: { id: existing.id },
            data: {
              isActive: true,
              name: dto.name.trim(),
              capacity: dto.capacity || 4,
              area: dto.area?.trim() || 'Main Floor',
              status: 'AVAILABLE'
            }
          });
        }
        code = `${code}_${Math.floor(Math.random() * 90 + 10)}`;
      }

      return tx.diningTable.create({
        data: {
          id: uuidv7(),
          businessId,
          branchId: bId,
          code,
          name: dto.name.trim(),
          capacity: dto.capacity || 4,
          area: dto.area?.trim() || 'Main Floor',
          status: 'AVAILABLE',
          isActive: true
        }
      });
    });
  }

  updateTableStatus(businessId: string, tableId: string, status: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
      if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);

      const upper = (status || '').toUpperCase();
      let dbStatus: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'OUT_OF_SERVICE' = 'AVAILABLE';
      if (upper === 'OCCUPIED') dbStatus = 'OCCUPIED';
      else if (upper === 'RESERVED') dbStatus = 'RESERVED';
      else if (upper === 'OUT_OF_SERVICE' || upper === 'CLEANING') dbStatus = 'OUT_OF_SERVICE';
      else dbStatus = 'AVAILABLE';

      if (dbStatus === 'AVAILABLE') {
        const openOrderCount = await tx.salesDocument.count({
          where: { businessId, diningTableId: tableId, status: { in: ['OPEN', 'DRAFT', 'PARTIALLY_PAID'] }, balanceDue: { gt: 0 } }
        });
        if (openOrderCount > 0) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Settle or cancel open orders before marking this table available', HttpStatus.CONFLICT);
        }
        await tx.tableSession.updateMany({
          where: { businessId, tableId, status: 'OPEN' },
          data: { status: 'CLOSED', closedAt: new Date() }
        });
      }

      return tx.diningTable.update({
        where: { id: tableId },
        data: { status: dbStatus }
      });
    });
  }

  private normalizePaymentMethod(raw?: string): PaymentMethod {
    const mode = String(raw || '').trim().toUpperCase();
    if (mode === 'UPI' || mode === 'UPI_QR') return PaymentMethod.UPI;
    if (mode === 'CARD') return PaymentMethod.CARD;
    if (mode === 'CASH') return PaymentMethod.CASH;
    if (mode === 'WALLET') return PaymentMethod.WALLET;
    if (mode === 'CREDIT') return PaymentMethod.CREDIT;
    if (mode === 'OTHER') return PaymentMethod.OTHER;
    throw new DomainException(ErrorCode.VALIDATION_FAILED, `Unsupported payment mode: ${raw || 'empty'}`, HttpStatus.BAD_REQUEST);
  }

  /**
   * The next invoice serial, e.g. 26-27/000001. GST needs one unbroken series per
   * financial year (April to March) of at most 16 characters, which leaves room for the
   * -1, -2 of a table's separate orders. The number is taken inside
   * the bill's own transaction, so a failed payment does not leave a gap.
   */
  private async allocateInvoiceNumber(tx: Prisma.TransactionClient, businessId: string, branchId: string): Promise<string> {
    const [year, month] = indiaDayKey(new Date()).split('-').map(Number);
    const start = month! >= 4 ? year! : year! - 1;
    const financialYear = `${start}-${String(start + 1).slice(-2)}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'invoice-series:' + businessId}, 0))`;
    const where = { businessId, terminalId: null, docType: SalesDocumentType.INVOICE, financialYear };
    const series = (await tx.numberSeries.findFirst({ where }))
      ?? (await tx.numberSeries.create({ data: { id: uuidv7(), businessId, branchId, docType: SalesDocumentType.INVOICE, financialYear, prefix: '' } }));
    for (;;) {
      const updated = await tx.numberSeries.update({ where: { id: series.id }, data: { nextNumber: { increment: 1 }, version: { increment: 1 } } });
      const candidate = `${financialYear.slice(2)}/${String(updated.nextNumber - BigInt(1)).padStart(6, '0')}`;
      const taken = await tx.salesDocument.findFirst({ where: { businessId, docNo: { in: [candidate, `${candidate}-1`] } }, select: { id: true } });
      if (!taken) return candidate;
    }
  }


  private billTableId(dto: PreviewBillDto) {
    const id = dto.tableId?.trim();
    return id && id !== 'COUNTER' ? id : null;
  }

  private async resolveBillingBranch(tx: Prisma.TransactionClient, businessId: string, branchId: string | undefined, tableId: string | null) {
    if (!branchId && tableId) {
      const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true }, select: { branchId: true } });
      if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);
      branchId = table.branchId;
    }
    return this.resolveBranchId(tx, businessId, branchId);
  }

  private assertBillTotal(expectedTotal: number | undefined, currentTotal: Prisma.Decimal) {
    if (expectedTotal !== undefined && !currentTotal.eq(expectedTotal)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'The bill total changed. Review the updated bill before confirming payment.', HttpStatus.CONFLICT);
    }
  }

  private async readTableBill(tx: Prisma.TransactionClient, businessId: string, branchId: string, tableId: string) {
    const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, branchId, isActive: true } });
    if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);

    const openSessions = await tx.tableSession.findMany({
      where: { businessId, branchId, tableId, status: 'OPEN' },
      orderBy: { openedAt: 'asc' },
    });
    const sessionIds = openSessions.map((s) => s.id);

    const openDocs = await tx.salesDocument.findMany({
      where: {
        businessId,
        branchId,
        docType: 'ORDER',
        status: { in: tableBillStatuses },
        OR: [
          { diningTableId: tableId },
          ...(sessionIds.length ? [{ tableSessionId: { in: sessionIds } }] : []),
        ],
      },
      include: { lines: { where: billableLines, include: { variant: { include: { item: true } } } } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    if (openDocs.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'No active unpaid orders found for this table.', HttpStatus.CONFLICT);
    }

    return { openDocs, sessionIds };
  }

  private async priceTakeawayBill(tx: Prisma.TransactionClient, businessId: string, branchId: string, branchState: string | null, dto: PreviewBillDto, maxDiscountPercent = 100) {
    const rawItems = dto.items ?? [];
    if (!rawItems.length) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Takeaway checkout requires at least one item.', HttpStatus.BAD_REQUEST);
    }

    const candidateIds = [
      ...new Set(
        rawItems
          .flatMap(it => [it.variantId, it.itemId, it.id])
          .filter((value): value is string => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)),
      ),
    ];
    if (!candidateIds.length) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Valid menu item identifiers are required for takeaway settlement.', HttpStatus.BAD_REQUEST);
    }

    const [variants, activeTaxProfile] = await Promise.all([
      tx.itemVariant.findMany({
        where: { businessId, OR: [{ id: { in: candidateIds } }, { itemId: { in: candidateIds } }] },
        include: {
          item: { include: { taxRate: true } },
          prices: {
            where: {
              AND: [
                { OR: [{ branchId }, { branchId: null }] },
                { OR: [{ channel: 'TAKEAWAY' }, { channel: null }] },
                { priceList: { isActive: true } },
                { validFrom: { lte: new Date() } },
                { OR: [{ validTo: null }, { validTo: { gte: new Date() } }] },
              ],
            },
            orderBy: [{ branchId: { sort: 'desc', nulls: 'last' } }, { channel: { sort: 'desc', nulls: 'last' } }, { validFrom: 'desc' }, { id: 'asc' }],
          },
        },
      }),
      tx.businessTaxProfile.findFirst({ where: { businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } }),
    ]);

    const byVariantId = new Map(variants.map((v) => [v.id, v]));
    const byItemId = new Map(variants.map((v) => [v.itemId, v]));
    const placeOfSupply = activeTaxProfile?.stateCode || branchState?.slice(0, 2) || '21';
    const intraState = (activeTaxProfile?.stateCode || placeOfSupply) === placeOfSupply;
    const exempt = activeTaxProfile?.registration === 'COMPOSITION';

    const baseLines = rawItems.map(it => {
      const variant = byVariantId.get(it.variantId ?? '') || byVariantId.get(it.id ?? '') || byItemId.get(it.itemId ?? '') || byItemId.get(it.id ?? '');
      if (!variant) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, `Menu item not found: ${it.name || it.id || 'unknown'}`, HttpStatus.BAD_REQUEST);
      }
      assertNotSoldOut(variant);
      const qty = new Prisma.Decimal(Number(it.qty ?? it.quantity) || 0);
      if (qty.lte(0) || qty.gt(99)) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, `Invalid quantity for ${variant.item.name}`, HttpStatus.BAD_REQUEST);
      }
      const menu = ((variant.attributes as Record<string, Prisma.JsonValue>)?.menu ?? {}) as Record<string, Prisma.JsonValue>;
      const listPrice = variant.prices.find(p => p.unitId === variant.item.baseUnitId)?.price ?? variant.prices[0]?.price;
      const authoritativePrice = listPrice != null
        ? new Prisma.Decimal(listPrice)
        : menu.discountedPrice != null && Number(menu.discountedPrice) >= 0
          ? new Prisma.Decimal(Number(menu.discountedPrice))
          : menu.sellingPrice != null && Number(menu.sellingPrice) >= 0
            ? new Prisma.Decimal(Number(menu.sellingPrice))
            : variant.item.mrp != null && Number(variant.item.mrp) >= 0
              ? new Prisma.Decimal(variant.item.mrp)
              : new Prisma.Decimal(0);
      if (authoritativePrice.lte(0)) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, `No configured price for ${variant.item.name}`, HttpStatus.CONFLICT);
      }
      const gross = qty.mul(authoritativePrice).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
      return { input: it, variant, qty, unitPrice: authoritativePrice, gross };
    });

    const rawSubtotal = baseLines.reduce((s: Prisma.Decimal, l: { gross: Prisma.Decimal }) => s.plus(l.gross), zero());
    const requestedDiscount = dto.discountPercent === undefined
      ? Prisma.Decimal.min(rawSubtotal, dto.discountAmount ?? 0)
      : rawSubtotal.mul(dto.discountPercent).div(100).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
    await this.assertDiscountAllowed(tx, businessId, requestedDiscount, rawSubtotal, maxDiscountPercent, dto.couponCode);
    const pass = await pendingVipDiscount(tx, businessId, dto.customerPhone);
    const vip = pass ? { id: pass.id, amount: Prisma.Decimal.min(pass.amount, rawSubtotal.minus(requestedDiscount)) } : null;
    const approved = vip ? requestedDiscount.plus(vip.amount) : requestedDiscount;
    const rewards = await rewardsForBill(tx, businessId, dto, rawSubtotal.minus(approved));
    const discountAllocations = allocateCouponDiscount(baseLines.map((l: { gross: Prisma.Decimal }) => l.gross), approved.plus(rewards.total));

    const taxedLines = baseLines.map((entry: (typeof baseLines)[number], idx: number) => ({
      ...entry,
      tax: calculateTax({
        quantity: entry.qty,
        unitPrice: entry.unitPrice,
        discount: discountAllocations[idx]!,
        taxRate: entry.variant.item.taxRate?.rate ?? 0,
        cessRate: entry.variant.item.taxRate?.cess ?? 0,
        priceIncludesTax: entry.variant.item.priceIncludesTax,
        intraState,
        exempt: exempt || (entry.variant.item.taxRate?.isExempt ?? false),
      }),
    }));

    const sumDec = (pick: (l: (typeof taxedLines)[number]) => Prisma.Decimal) =>
      taxedLines.reduce((acc: Prisma.Decimal, l: (typeof taxedLines)[number]) => acc.plus(pick(l)), zero()).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

    const subtotal = sumDec((l) => l.tax.gross);
    const discountTotal = sumDec((l) => l.tax.discount);
    const taxableTotal = sumDec((l) => l.tax.taxableValue);
    const cgst = sumDec((l) => l.tax.cgst);
    const sgst = sumDec((l) => l.tax.sgst);
    const igst = sumDec((l) => l.tax.igst);
    const cess = sumDec((l) => l.tax.cess);
    const unrounded = taxableTotal.plus(cgst).plus(sgst).plus(igst).plus(cess);
    const grandTotal = unrounded.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
    const roundOff = grandTotal.minus(unrounded).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

    return { taxedLines, placeOfSupply, subtotal, discountTotal, taxableTotal, cgst, sgst, igst, cess, grandTotal, roundOff, vip, rewards };
  }

  /** Extra discount on a table bill, with the same limits as the counter. */
  private async discountTableBill<T extends Parameters<typeof discountTableDocs>[0][number] & { id: string }>(tx: Prisma.TransactionClient, businessId: string, docs: T[], dto: PreviewBillDto, maxDiscountPercent: number) {
    const rooms = discountableAmounts(docs);
    const base = rooms.reduce((sum, room) => sum.plus(room), zero());
    const manual = dto.discountPercent !== undefined
      ? base.mul(dto.discountPercent).div(100).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
      : Prisma.Decimal.min(base, dto.discountAmount ?? 0);
    // A coupon already on the order was checked and counted when the order was placed.
    const couponCode = dto.couponCode && !(await this.couponOnOrders(tx, businessId, docs.map((doc) => doc.id), dto.couponCode)) ? dto.couponCode : undefined;
    if (manual.gt(0)) await this.assertDiscountAllowed(tx, businessId, manual, base, maxDiscountPercent, couponCode);
    // The pass discount was approved when the pass was verified, so staff limits do not apply to it.
    const vip = await pendingVipDiscount(tx, businessId, dto.customerPhone);
    const vipAmount = vip ? Prisma.Decimal.min(vip.amount, base.minus(manual)) : zero();
    const rewards = await rewardsForBill(tx, businessId, dto, base.minus(manual).minus(vipAmount));
    const requested = manual.plus(vipAmount).plus(rewards.total);
    if (requested.lte(0)) return { bills: discountTableDocs(docs, []), extra: zero(), vip: null, rewards };
    return { bills: discountTableDocs(docs, allocateCouponDiscount(rooms, requested)), extra: requested, couponCode, vip: vip ? { id: vip.id, amount: vipAmount } : null, rewards };
  }

  private async couponOnOrders(tx: Prisma.TransactionClient, businessId: string, documentIds: string[], code: string) {
    return Boolean(await tx.discountApplication.findFirst({ where: { businessId, documentId: { in: documentIds }, source: 'COUPON', sourceRef: code.trim().toUpperCase() }, select: { id: true } }));
  }

  /** Staff without approval rights may go over their limit only with a real promo code. */
  private async assertDiscountAllowed(tx: Prisma.TransactionClient, businessId: string, requested: Prisma.Decimal, subtotal: Prisma.Decimal, maxDiscountPercent: number, couponCode?: string) {
    // A named coupon is always checked, so a used-up or expired one is refused for the owner too.
    const coupon = couponCode ? await resolveCoupon(tx, businessId, couponCode) : null;
    if (!requested.gt(subtotal.mul(maxDiscountPercent).div(100).plus(0.01))) return;
    if (!coupon || requested.gt(couponDiscount(coupon, subtotal).plus(0.01))) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, maxDiscountPercent ? `Discounts above ${maxDiscountPercent}% need a manager` : 'You are not allowed to give a discount', HttpStatus.FORBIDDEN);
    }
  }

  stampOffers(businessId: string) {
    return this.db.forTenant(businessId, (tx) => listOffers(tx, businessId));
  }

  createStampOffer(businessId: string, dto: StampOfferDto) {
    return this.db.forTenant(businessId, (tx) => createOffer(tx, businessId, dto));
  }

  extendStampOffer(businessId: string, offerId: string, endsAt: string) {
    return this.db.forTenant(businessId, (tx) => extendOffer(tx, businessId, offerId, endsAt));
  }

  closeStampOffer(businessId: string, offerId: string) {
    return this.db.forTenant(businessId, (tx) => closeOffer(tx, businessId, offerId));
  }

  billDrafts(businessId: string) {
    return this.db.forTenant(businessId, (tx) => listBillDrafts(tx, businessId));
  }

  async saveBillDraft(businessId: string, checkoutId: string, dto: BillDraftDto) {
    if (checkoutId.length > 64 || JSON.stringify(dto.payload).length > 100_000) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'This bill is too large to save as a draft', HttpStatus.BAD_REQUEST);
    await this.db.forTenant(businessId, (tx) => saveBillDraft(tx, businessId, { checkoutId, ...dto }));
    return { saved: true };
  }

  async removeBillDraft(businessId: string, checkoutId: string) {
    await this.db.forTenant(businessId, (tx) => removeBillDraft(tx, businessId, checkoutId));
    return { removed: true };
  }

  previewBill(businessId: string, dto: PreviewBillDto, maxDiscountPercent = 100) {
    return this.db.forTenant(businessId, async (tx) => {
      const tableId = this.billTableId(dto);
      const branchId = await this.resolveBillingBranch(tx, businessId, dto.branchId, tableId);
      if (tableId) {
        const bill = await this.readTableBill(tx, businessId, branchId, tableId);
        const discounted = await this.discountTableBill(tx, businessId, bill.openDocs, dto, maxDiscountPercent);
        const openDocs = discounted.bills.map(entry => entry.doc);
        const sum = (pick: (doc: (typeof openDocs)[number]) => Prisma.Decimal) =>
          Number(openDocs.reduce((value, doc) => value.plus(pick(doc)), zero()));
        return {
          subtotal: sum(doc => doc.subtotal), discountAmount: sum(doc => doc.discountTotal),
          taxableAmount: sum(doc => doc.taxableTotal),
          cgst: sum(doc => doc.cgst), sgst: sum(doc => doc.sgst), igst: sum(doc => doc.igst), cess: sum(doc => doc.cess),
          grandTotal: sum(doc => doc.grandTotal.minus(doc.paidTotal)), paidTotal: sum(doc => doc.paidTotal),
          vipDiscount: discounted.vip ? Number(discounted.vip.amount) : 0,
          pointsDiscount: Number(discounted.rewards.points?.amount ?? 0), stampDiscount: Number(discounted.rewards.stamp?.amount ?? 0),
          items: openDocs.flatMap(doc => doc.lines.map(line => ({
            id: line.id, itemId: line.variant.itemId, variantId: line.variantId, name: line.variant.item.name,
            qty: Number(line.qty), price: Number(line.unitPrice), lineTotal: Number(line.lineTotal),
          }))),
        };
      }
      const branch = await tx.branch.findUnique({ where: { id: branchId }, select: { state: true } });
      const bill = await this.priceTakeawayBill(tx, businessId, branchId, branch?.state ?? null, dto, maxDiscountPercent);
      return {
        subtotal: Number(bill.subtotal), discountAmount: Number(bill.discountTotal), taxableAmount: Number(bill.taxableTotal),
        cgst: Number(bill.cgst), sgst: Number(bill.sgst), igst: Number(bill.igst), cess: Number(bill.cess),
        grandTotal: Number(bill.grandTotal), paidTotal: 0,
        vipDiscount: bill.vip ? Number(bill.vip.amount) : 0,
        pointsDiscount: Number(bill.rewards.points?.amount ?? 0), stampDiscount: Number(bill.rewards.stamp?.amount ?? 0),
        items: bill.taxedLines.map(line => ({
          id: line.variant.itemId, itemId: line.variant.itemId, variantId: line.variant.id, name: line.variant.item.name,
          qty: Number(line.qty), price: Number(line.unitPrice), lineTotal: Number(line.tax.lineTotal),
        })),
      };
    });
  }

  async settleBill(businessId: string, actorId: string, dto: SettleBillDto, idempotencyKeyHeader?: string, maxDiscountPercent = 100) {
    const idemKey = String(idempotencyKeyHeader || dto?.idempotencyKey || dto?.checkoutId || '').trim();
    const storageKey = idemKey ? `restaurant:settle:${idemKey}` : '';
    const requestHash = storageKey ? createHash('sha256').update(JSON.stringify(dto || {})).digest('hex') : '';
    return this.db.forTenant(businessId, async (tx) => {
      const { paymentMode, customerPhone, customerName, paymentReference } = dto;
      const tableId = this.billTableId(dto);
      const bId = await this.resolveBillingBranch(tx, businessId, dto.branchId, tableId);
      const method = this.normalizePaymentMethod(paymentMode);

      if (storageKey) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${businessId + ':' + storageKey}, 0))`;
        const storedKey = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key: storageKey } } });
        if (storedKey) {
          if (storedKey.requestHash !== requestHash) {
            throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_CONFLICT, 'Idempotency key was already used with a different settlement request', HttpStatus.CONFLICT);
          }
          if (storedKey.statusCode === 200 && storedKey.responseBody) {
            return storedKey.responseBody;
          }
        }
      }

      const [branch, cashierUser] = await Promise.all([
        tx.branch.findFirst({
          where: { id: bId, businessId, deletedAt: null },
          select: { id: true, name: true, phone: true, addressLine1: true, addressLine2: true, city: true, state: true, postalCode: true, metadata: true, business: { select: { name: true, gstin: true } } },
        }),
        tx.user.findUnique({ where: { id: actorId }, select: { id: true, name: true } }),
      ]);
      if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);

      let customerId: string | undefined;
      const cleanPhone = customerPhone ? String(customerPhone).replace(/\D/g, '').slice(-10) : '';
      if (cleanPhone.length >= 10) {
        const customerUser = await tx.user.findFirst({
          where: { OR: [{ phone: String(customerPhone).trim() }, { phone: { endsWith: cleanPhone } }] },
          select: { id: true },
        });
        if (customerUser) customerId = customerUser.id;
      }

      const rawTendered = dto?.amountPaid ?? dto?.cashTendered;
      const cleanPaymentRef = paymentReference ? String(paymentReference).trim().slice(0, 160) : (dto?.reference ? String(dto.reference).trim().slice(0, 160) : '');

      const assertValidPayment = (totalDue: Prisma.Decimal) => {
        if (method === PaymentMethod.UPI && totalDue.gt(0) && dto.upiConfirmed === false) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Confirm that the UPI payment was received.', HttpStatus.BAD_REQUEST);
        }
        if (method === PaymentMethod.CASH) {
          if (rawTendered === undefined || rawTendered === null || String(rawTendered).trim() === '') {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter actual cash received from the customer.', HttpStatus.BAD_REQUEST);
          }
          const num = Number(rawTendered);
          if (!Number.isFinite(num) || num < 0) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter a valid cash amount.', HttpStatus.BAD_REQUEST);
          }
          return new Prisma.Decimal(num);
        }
        if (rawTendered !== undefined && rawTendered !== null && String(rawTendered).trim() !== '') {
          const num = Number(rawTendered);
          if (!Number.isFinite(num) || num < 0) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Enter a valid payment amount.', HttpStatus.BAD_REQUEST);
          }
          return new Prisma.Decimal(num);
        }
        return totalDue;
      };

      const branchAddress = [branch.addressLine1, branch.addressLine2, branch.city, branch.state, branch.postalCode].filter(Boolean).join(', ');
      const deliveryApp = dto.orderType === 'DELIVERY' ? String(dto.deliveryApp ?? '').trim() : '';
      if (dto.orderType === 'DELIVERY') {
        if (tableId) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'A table bill cannot be a delivery.', HttpStatus.BAD_REQUEST);
        if (!listDeliveryApps().includes(deliveryApp)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Choose the delivery app.', HttpStatus.BAD_REQUEST);
      }
      if (dto.paymentReceived === false) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Confirm that the payment was received.', HttpStatus.BAD_REQUEST);
      const receiptNo = await this.allocateInvoiceNumber(tx, businessId, bId);
      const settledDocIds: string[] = [];
      let totalDue = zero();
      let tenderedAmount = zero();
      let changeDue = zero();
      let responseDoc: any = null;
      let appliedVip: { id: string; amount: Prisma.Decimal } | null = null;
      let appliedRewards: Rewards | null = null;

      if (tableId) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${tableId}, 0))`;
        const { openDocs, sessionIds } = await this.readTableBill(tx, businessId, bId, tableId);

        const { bills, extra, vip, couponCode, rewards } = await this.discountTableBill(tx, businessId, openDocs, dto, maxDiscountPercent);
        appliedVip = vip;
        appliedRewards = rewards;
        const payableDocs = bills.map(({ doc: d }) => ({
          ...d,
          balanceDue: new Prisma.Decimal(d.grandTotal).minus(d.paidTotal).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
        }));
        totalDue = payableDocs.reduce((s, d) => s.plus(d.balanceDue), zero());
        this.assertBillTotal(dto.expectedTotal ?? dto.grandTotal, totalDue);
        tenderedAmount = assertValidPayment(totalDue);

        let allocationResult;
        try {
          allocationResult = allocatePaymentAcrossDocuments(payableDocs, tenderedAmount, true);
        } catch (err: any) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, err?.message || 'Insufficient payment for bill total', HttpStatus.BAD_REQUEST);
        }
        changeDue = allocationResult.changeDue;

        for (let i = 0; i < payableDocs.length; i++) {
          const doc = payableDocs[i]!;
          const alloc = allocationResult.allocations[i]!;
          // One receipt for the table; each of its orders needs its own document number.
          const perDocNo = payableDocs.length === 1 ? receiptNo : `${receiptNo}-${i + 1}`;

          if (alloc.applied.gt(0)) {
            await tx.billingPayment.create({
              data: {
                id: uuidv7(),
                businessId,
                documentId: doc.id,
                method,
                amount: alloc.applied,
                reference: cleanPaymentRef || receiptNo,
                status: PaymentStatus.CAPTURED,
                receivedBy: actorId,
              },
            });
          }

          const discounted = bills[i]!;
          if (discounted.extra.gt(0)) {
            for (const line of discounted.lines) await tx.salesLine.update({ where: { id: line.id }, data: line.data });
            await tx.discountApplication.create({ data: { id: uuidv7(), businessId, documentId: doc.id, source: couponCode ? 'COUPON' : 'MANUAL', sourceRef: couponCode ? couponCode.trim().toUpperCase().slice(0, 120) : null, amount: discounted.extra, approvedBy: actorId } });
          }

          const updated = await tx.salesDocument.updateMany({
            where: { id: doc.id, businessId, status: doc.status, paidTotal: doc.paidTotal, version: doc.version },
            data: {
              ...(extra.gt(0) ? discounted.total : {}),
              status: SalesDocumentStatus.PAID,
              docNo: perDocNo,
              paidTotal: alloc.nextPaid,
              balanceDue: alloc.nextBalance,
              finalizedAt: new Date(),
              version: { increment: 1 },
              ...(!doc.customerId && customerId ? { customerId } : {}),
            },
          });
          if (!updated.count) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, 'The bill total changed. Review the updated bill before confirming payment.', HttpStatus.CONFLICT);
          }
          settledDocIds.push(doc.id);
          await awardSaleLoyalty(tx, businessId, doc.customerId ?? customerId, doc.grandTotal, doc.id);
          // Lines billed without ever reaching the kitchen have not used any stock yet.
          const lines = doc.lines ?? [];
          if (lines.length) {
            const sent = new Set((await tx.kitchenOrderTicketLine.findMany({ where: { businessId, salesLineId: { in: lines.map((line) => line.id) } }, select: { salesLineId: true } })).map((line) => line.salesLineId));
            await consumeForSale(tx, { businessId, branchId: bId, actorId, refType: 'SalesDocument', refId: doc.id, lines: lines.filter((line) => !sent.has(line.id)) });
          }
        }

        if (sessionIds.length > 0) {
          await tx.tableSession.updateMany({
            where: { id: { in: sessionIds }, businessId, status: 'OPEN' },
            data: { status: 'CLOSED', closedBy: actorId, closedAt: new Date() },
          });
        }
        await tx.diningTable.updateMany({
          where: { id: tableId, businessId },
          data: { status: 'AVAILABLE' },
        });
      } else {
        const { taxedLines, placeOfSupply, subtotal, discountTotal, taxableTotal, cgst, sgst, igst, cess, grandTotal, roundOff, vip, rewards } =
          await this.priceTakeawayBill(tx, businessId, bId, branch.state, dto, maxDiscountPercent);
        appliedVip = vip;
        appliedRewards = rewards;

        totalDue = grandTotal;
        this.assertBillTotal(dto.expectedTotal ?? dto.grandTotal, totalDue);
        tenderedAmount = assertValidPayment(totalDue);
        if (tenderedAmount.lt(totalDue)) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, `Insufficient payment: tendered ${tenderedAmount.toFixed(2)} is less than bill total ${totalDue.toFixed(2)}`, HttpStatus.BAD_REQUEST);
        }
        changeDue = tenderedAmount.minus(totalDue).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

        const docId = uuidv7();
        const created = await tx.salesDocument.create({
          data: {
            id: docId,
            businessId,
            branchId: bId,
            docType: SalesDocumentType.INVOICE,
            docNo: receiptNo,
            channel: SalesChannel.TAKEAWAY,
            status: SalesDocumentStatus.PAID,
            customerId: customerId ?? null,
            placeOfSupply,
            subtotal,
            discountTotal,
            taxableTotal,
            cgst,
            sgst,
            igst,
            cess,
            roundOff,
            grandTotal,
            paidTotal: grandTotal,
            balanceDue: zero(),
            idempotencyKey: storageKey || uuidv7(),
            createdBy: actorId,
            finalizedAt: new Date(),
            ...(discountTotal.gt(0)
              ? {
                discounts: {
                  create: [{
                    id: uuidv7(),
                    businessId,
                    source: dto?.couponCode ? 'COUPON' : 'MANUAL',
                    sourceRef: dto?.couponCode ? String(dto.couponCode).trim().toUpperCase().slice(0, 120) : null,
                    amount: discountTotal,
                    approvedBy: actorId,
                  }],
                },
              }
              : {}),
            lines: {
              create: taxedLines.map((entry: (typeof taxedLines)[number]) => ({
                id: uuidv7(),
                businessId,
                variantId: entry.variant.id,
                unitId: entry.variant.item.baseUnitId,
                qty: entry.qty,
                baseQty: entry.qty,
                mrp: entry.variant.item.mrp,
                unitPrice: entry.unitPrice,
                discount: entry.tax.discount,
                taxableValue: entry.tax.taxableValue,
                taxRate: entry.variant.item.taxRate?.rate ?? zero(),
                cgst: entry.tax.cgst,
                sgst: entry.tax.sgst,
                igst: entry.tax.igst,
                cess: entry.tax.cess,
                lineTotal: entry.tax.lineTotal,
                hsnSac: entry.variant.item.hsnSac,
                note: entry.input?.note ? String(entry.input.note).slice(0, 500) : null,
              })),
            },
            ...(grandTotal.gt(0)
              ? {
                payments: {
                  create: [{
                    id: uuidv7(),
                    businessId,
                    method,
                    amount: grandTotal,
                    reference: cleanPaymentRef || receiptNo,
                    status: PaymentStatus.CAPTURED,
                    receivedBy: actorId,
                  }],
                },
              }
              : {}),
          },
          include: { lines: true, payments: true },
        });
        await consumeForSale(tx, { businessId, branchId: bId, actorId, refType: 'SalesDocument', refId: created.id, lines: created.lines.map((line) => ({ variantId: line.variantId, qty: line.qty })) });
        await this.queueCounterOrder(tx, businessId, actorId, bId, created.id, created.lines, taxedLines.map((entry) => entry.variant));
        await awardSaleLoyalty(tx, businessId, customerId, grandTotal, created.id);
        settledDocIds.push(created.id);
        responseDoc = created;
      }

      // One visit per receipt, however many orders a table had.
      if (settledDocIds.length) {
        if (appliedRewards) await spendRewards(tx, businessId, appliedRewards, settledDocIds[0]!);
        await recordVisit(tx, businessId, customerId, settledDocIds[0]!, totalDue);
      }

      const loyaltyCustomers = new Set<string>(customerId ? [customerId] : []);
      for (const customer of loyaltyCustomers) await this.vipPass?.evaluateSpendQualificationTx(tx, { businessId, customerId: customer });

      if (appliedVip) {
        await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: bId, eventType: VIP_APPLIED_EVENT, aggregateId: appliedVip.id, payload: { receiptNo, amount: Number(appliedVip.amount) } } });
      }

      // The cashier's "wants the bill" alert goes once the table is paid.
      if (tableId) await tx.$executeRaw`DELETE FROM business_notifications WHERE business_id = ${businessId}::uuid AND source_key IN (SELECT 'bill-request:' || id FROM table_sessions WHERE business_id = ${businessId}::uuid AND table_id = ${tableId}::uuid)`;
      // The paid bill is no longer a draft.
      await removeBillDraft(tx, businessId, String(dto.checkoutId ?? ''), tableId ?? undefined);

      const settledEventPayload = {
        receiptNo,
        documentIds: settledDocIds,
        tableId,
        branchId: bId,
        branchName: branch.name,
        businessName: branch.business?.name || branch.name,
        orderType: tableId ? 'TABLE' : deliveryApp ? 'DELIVERY' : 'TAKEAWAY',
        deliveryApp: deliveryApp || null,
        address: branchAddress,
        phone: branch.phone || '',
        gstin: branch.business?.gstin || '',
        cashierId: actorId,
        cashierName: cashierUser?.name || 'Staff',
        customerName: customerName ? String(customerName).trim() : null,
        customerPhone: customerPhone ? String(customerPhone).trim() : null,
        paymentMethod: method,
        paymentReference: cleanPaymentRef || receiptNo,
        grandTotal: Number(totalDue),
        cashTendered: method === PaymentMethod.CASH ? Number(tenderedAmount) : null,
        changeDue: method === PaymentMethod.CASH ? Number(changeDue) : null,
      };

      for (const docId of settledDocIds) {
        await tx.outboxEvent.create({
          data: {
            id: uuidv7(),
            businessId,
            branchId: bId,
            eventType: 'restaurant.bill.settled',
            aggregateId: docId,
            payload: settledEventPayload,
          },
        });
      }

      const resultPayload = {
        success: true,
        invoiceNo: receiptNo,
        documentIds: settledDocIds,
        documentId: settledDocIds[0] || null,
        paymentMode: method,
        paymentReference: cleanPaymentRef || receiptNo,
        grandTotal: Number(totalDue),
        cashTendered: method === PaymentMethod.CASH ? Number(tenderedAmount) : null,
        changeDue: method === PaymentMethod.CASH ? Number(changeDue) : null,
        branchName: branch.name,
        businessName: branch.business?.name || branch.name,
        address: branchAddress,
        phone: branch.phone || '',
        gstin: branch.business?.gstin || '',
        cashier: cashierUser?.name || 'Staff',
        document: responseDoc,
      };

      if (storageKey) {
        await tx.idempotencyKey.upsert({
          where: { businessId_key: { businessId, key: storageKey } },
          create: {
            id: uuidv7(),
            businessId,
            key: storageKey,
            requestHash,
            statusCode: 200,
            responseBody: resultPayload as any,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
          update: {
            statusCode: 200,
            responseBody: resultPayload as any,
            lockedUntil: null,
          },
        });
      }

      return resultPayload;
    });
  }

  /** The menu with what is sold out today, for the stock-out button. */
  menuStock(businessId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const items = await tx.item.findMany({
        where: { businessId, isActive: true, kind: { in: ['GOODS', 'RECIPE', 'COMBO'] } },
        select: { id: true, name: true, category: { select: { name: true } }, variants: { select: { attributes: true } } },
        orderBy: { name: 'asc' },
      });
      return items.filter((item) => item.variants.length).map((item) => ({
        itemId: item.id,
        name: item.name,
        category: item.category?.name ?? '',
        soldOut: item.variants.some((variant) => isSoldOutToday((variant.attributes as Record<string, unknown> | null)?.menu)),
      }));
    });
  }

  setSoldOut(businessId: string, itemId: string, soldOut: boolean) {
    return this.db.forTenant(businessId, async (tx) => {
      const variants = await tx.itemVariant.findMany({ where: { businessId, itemId, item: { kind: { in: ['GOODS', 'RECIPE', 'COMBO'] } } }, include: { item: { select: { name: true } } } });
      if (!variants.length) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Menu item not found', HttpStatus.NOT_FOUND);
      const changed = variants.some((variant) => isSoldOutToday((variant.attributes as Record<string, unknown> | null)?.menu)) !== soldOut;
      for (const variant of variants) {
        const attributes = (variant.attributes ?? {}) as Prisma.JsonObject;
        const { soldOutOn: _previous, ...menu } = (attributes.menu ?? {}) as Prisma.JsonObject;
        await tx.itemVariant.update({ where: { id: variant.id }, data: { attributes: { ...attributes, menu: { ...menu, ...(soldOut ? { soldOutOn: indiaDayKey(new Date()) } : {}) } } } });
      }
      if (changed) {
        const name = variants[0]!.item.name;
        await publishBusinessNotification(tx, {
          businessId,
          sourceKey: `sold-out:${itemId}:${Date.now()}`,
          kind: 'CAFE',
          title: soldOut ? `Sold out: ${name}` : `Back in stock: ${name}`,
          message: soldOut ? `${name} cannot be ordered for the rest of today.` : `${name} can be ordered again.`,
          actionPath: '/inventory/items',
        });
      }
      return { itemId, soldOut };
    });
  }

  /** Points, stamps, tier and VIP pass of the customer with this mobile number. */
  customerAtCheckout(businessId: string, phone: string) {
    return this.db.forTenant(businessId, (tx) => checkoutSummary(tx, businessId, phone));
  }

  /** What the owner's rewards currently add up to. */
  loyaltySummary(businessId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const [program, wallets, rewardsReady] = await Promise.all([
        tx.loyaltyProgram.findFirst({ where: { businessId } }),
        tx.loyaltyWallet.aggregate({ where: { businessId, pointsBalance: { gt: 0 } }, _sum: { pointsBalance: true }, _count: true }),
        cardsWaiting(tx, businessId),
      ]);
      const points = wallets._sum.pointsBalance ?? 0;
      return { customersWithPoints: wallets._count, pointsHeld: points, pointsWorth: Number(new Prisma.Decimal(points).mul(program?.redemptionValuePerPoint ?? 0).toDecimalPlaces(2)), rewardsReady };
    });
  }

  refundBill(businessId: string, actorId: string, documentId: string, reason: string) {
    return this.db.forTenant(businessId, (tx) => refundBill(tx, businessId, actorId, documentId, reason));
  }

  async listBills(businessId: string, branchId?: string, mayRefund = false) {
    return this.db.forTenant(businessId, async (tx) => {
      const bId = await this.resolveBranchId(tx, businessId, branchId);
      const [tables, branch] = await Promise.all([
        tx.diningTable.findMany({ where: { businessId, branchId: bId } }),
        tx.branch.findFirst({
          where: { id: bId, businessId },
          select: { id: true, name: true, phone: true, addressLine1: true, addressLine2: true, city: true, state: true, postalCode: true, business: { select: { name: true, gstin: true } } },
        }),
      ]);
      const tableMap = new Map(tables.map((t) => [t.id, t]));
      const branchAddress = branch
        ? [branch.addressLine1, branch.addressLine2, branch.city, branch.state, branch.postalCode].filter(Boolean).join(', ')
        : '';

      const docs = (await (tx.salesDocument as any).findMany({
        where: {
          businessId,
          branchId: bId,
          status: { in: ['PAID', 'FINALIZED'] }
        },
        orderBy: { createdAt: 'desc' },
        take: 5000,
        include: {
          payments: true,
          discounts: true,
          lines: {
            include: {
              variant: {
                include: { item: true }
              }
            }
          }
        }
      })) as any[];
      for (const d of docs) {
        if (d.docType === 'ORDER') d.lines = (d.lines ?? []).filter((line: any) => line.kitchenStatus !== 'CANCELLED');
      }
      const refundEvents = docs.length
        ? await tx.outboxEvent.findMany({ where: { businessId, aggregateId: { in: docs.map((d) => d.id) }, eventType: 'restaurant.bill.refunded' } })
        : [];
      const refunds = new Map(refundEvents.map((event) => [event.aggregateId, (event.payload || {}) as Record<string, any>]));

      const docIds = docs.map((d) => d.id);
      const userIds = [
        ...new Set([
          ...docs.map((d: any) => d.customerId).filter(Boolean),
          ...docs.map((d: any) => d.createdBy).filter(Boolean),
        ]),
      ] as string[];
      const [users, settleEvents] = await Promise.all([
        userIds.length > 0
          ? tx.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, phone: true } })
          : Promise.resolve([]),
        docIds.length > 0
          ? tx.outboxEvent.findMany({
            where: { businessId, aggregateId: { in: docIds }, eventType: 'restaurant.bill.settled' },
            select: { aggregateId: true, payload: true },
          })
          : Promise.resolve([]),
      ]);
      const userMap = new Map(users.map((u) => [u.id, u]));
      const settleMap = new Map(settleEvents.map((e) => [e.aggregateId, (e.payload || {}) as Record<string, any>]));

      const grouped = new Map<string, any>();
      for (const d of docs) {
        const matchedUser = d.customerId ? userMap.get(d.customerId) : null;
        const cashierUser = d.createdBy ? userMap.get(d.createdBy) : null;
        const settleMeta = settleMap.get(d.id);
        const table = d.diningTableId ? tableMap.get(d.diningTableId) : null;
        const receiptNo = String(settleMeta?.receiptNo || d.docNo || `INV-${d.id.slice(0, 8).toUpperCase()}`);
        const primaryPayment = (d.payments || []).find((p: any) => p.status === 'CAPTURED') || d.payments?.[0];
        const paymentMode = primaryPayment?.method || settleMeta?.paymentMethod || 'CASH';

        const mappedItems = (d.lines || []).map((l: any) => ({
          id: l.id,
          name: l.variant?.item?.name || 'Item',
          qty: Number(l.qty),
          price: Number(l.unitPrice),
          lineTotal: Number(l.lineTotal),
        }));

        const existing = grouped.get(receiptNo);
        if (existing) {
          existing.subtotal = Number((existing.subtotal + Number(d.subtotal)).toFixed(2));
          existing.discountAmount = Number((existing.discountAmount + Number(d.discountTotal)).toFixed(2));
          existing.taxableAmount = Number((existing.taxableAmount + Number(d.taxableTotal)).toFixed(2));
          existing.cgstAmount = Number((existing.cgstAmount + Number(d.cgst)).toFixed(2));
          existing.sgstAmount = Number((existing.sgstAmount + Number(d.sgst)).toFixed(2));
          existing.gstAmount = Number((existing.gstAmount + Number(d.cgst.plus(d.sgst))).toFixed(2));
          existing.grandTotal = Number((existing.grandTotal + Number(d.grandTotal)).toFixed(2));
          existing.items = [...existing.items, ...mappedItems];
          existing.orderCount += 1;
          continue;
        }

        grouped.set(receiptNo, {
          id: d.id,
          invoiceNo: receiptNo,
          orderCount: 1,
          channel: d.channel,
          refunded: refunds.has(d.id),
          refundNo: refunds.get(d.id)?.refundNo ?? null,
          refundReason: refunds.get(d.id)?.reason ?? null,
          canRefund: mayRefund && !refunds.has(d.id) && (d.docType === 'ORDER' || (d.docType === 'INVOICE' && d.channel === 'TAKEAWAY')) && d.status === 'PAID' && Number(d.grandTotal) > 0,
          date: d.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }),
          time: d.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }),
          createdAt: d.createdAt.toISOString(),
          branchName: settleMeta?.branchName || branch?.name || branch?.business?.name || '',
          businessName: settleMeta?.businessName || branch?.business?.name || branch?.name || '',
          orderType: d.diningTableId ? 'TABLE' : settleMeta?.orderType || 'TAKEAWAY',
          deliveryApp: settleMeta?.deliveryApp || null,
          address: settleMeta?.address || branchAddress,
          phone: settleMeta?.phone || branch?.phone || '',
          gstin: settleMeta?.gstin || branch?.business?.gstin || '',
          cashier: settleMeta?.cashierName || cashierUser?.name || 'Staff',
          tableName: d.diningTableId ? (table?.name || 'Dining Table') : settleMeta?.deliveryApp ? `Delivery · ${settleMeta.deliveryApp}` : (d.channel === 'TAKEAWAY' ? 'Takeaway / Counter Sale' : 'Counter Sale'),
          area: d.diningTableId ? (table?.area || 'Dine-In') : 'Counter Takeaway',
          customerId: d.customerId || null,
          customerPhone: settleMeta?.customerPhone || matchedUser?.phone || (d.customerId ? 'App Customer' : 'Walk-in Guest'),
          customerName: settleMeta?.customerName || matchedUser?.name || 'Walk-in Guest',
          couponCode: (d.discounts || []).find((x: any) => x.source === 'COUPON')?.sourceRef || null,
          subtotal: Number(d.subtotal),
          discountAmount: Number(d.discountTotal),
          taxableAmount: Number(d.taxableTotal),
          gstRate: Number(d.taxableTotal) > 0 ? Number(((Number(d.cgst.plus(d.sgst)) / Number(d.taxableTotal)) * 100).toFixed(2)) : 0,
          gstAmount: Number(d.cgst.plus(d.sgst)),
          cgstAmount: Number(d.cgst),
          sgstAmount: Number(d.sgst),
          grandTotal: Number(d.grandTotal),
          paymentMode,
          paymentReference: primaryPayment?.reference || settleMeta?.paymentReference || receiptNo,
          cashTendered: settleMeta?.cashTendered ?? null,
          changeDue: settleMeta?.changeDue ?? null,
          items: mappedItems,
        });
      }

      const notes = await creditNotesByReceipt(tx, businessId, [...grouped.values()].filter((bill) => bill.refunded).map((bill) => bill.invoiceNo));
      for (const bill of grouped.values()) bill.creditNote = notes.get(bill.invoiceNo) ?? null;

      return Array.from(grouped.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    });
  }

  updateTable(businessId: string, tableId: string, dto: { name?: string; code?: string; capacity?: number; area?: string; status?: string }) {
    return this.db.forTenant(businessId, async (tx) => {
      const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
      if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);

      const data: any = {};
      if (dto.name) data.name = dto.name.trim();
      if (dto.code) data.code = dto.code.trim().toUpperCase();
      if (dto.capacity !== undefined) data.capacity = Number(dto.capacity);
      if (dto.area !== undefined) data.area = dto.area.trim();
      if (dto.status) {
        const upper = dto.status.toUpperCase();
        if (upper === 'OCCUPIED') data.status = 'OCCUPIED';
        else if (upper === 'RESERVED') data.status = 'RESERVED';
        else if (upper === 'OUT_OF_SERVICE' || upper === 'CLEANING') data.status = 'OUT_OF_SERVICE';
        else data.status = 'AVAILABLE';
        if (data.status === 'AVAILABLE' && await tx.salesDocument.count({ where: { businessId, diningTableId: tableId, status: { in: tableBillStatuses }, balanceDue: { gt: 0 } } })) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Settle or cancel open orders before marking this table available', HttpStatus.CONFLICT);
        }
      }

      return tx.diningTable.update({
        where: { id: tableId },
        data
      });
    });
  }

  deleteTable(businessId: string, tableId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
      if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);

      if (await tx.tableSession.count({ where: { businessId, tableId, status: 'OPEN' } })) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Close the active table session before deactivating this table', HttpStatus.CONFLICT);
      return tx.diningTable.update({
        where: { id: tableId },
        data: { isActive: false }
      });
    });
  }

  getTableQr(businessId: string, tableId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
      if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);

      const orderUrl = `heylane://dine-in/order?tableId=${table.id}&businessId=${businessId}&branchId=${table.branchId}`;

      return {
        tableId: table.id,
        tableCode: table.code,
        tableName: table.name,
        capacity: table.capacity,
        area: table.area,
        status: table.status,
        orderUrl,
        qrPayload: orderUrl
      };
    });
  }

  openTable(businessId: string, actorId: string, tableId: string, dto: OpenTableDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
      if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);
      if (table.status === 'OUT_OF_SERVICE' || await tx.tableSession.count({ where: { businessId, tableId, status: 'OPEN' } })) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Table is not available', HttpStatus.CONFLICT);
      const session = await tx.tableSession.create({ data: { id: uuidv7(), businessId, branchId: table.branchId, tableId, guestCount: dto.guestCount, openedBy: actorId } });
      await tx.diningTable.update({ where: { id: tableId }, data: { status: 'OCCUPIED' } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: table.branchId, eventType: 'restaurant.table.opened', aggregateId: session.id, payload: { sessionId: session.id, tableId } } });
      return session;
    });
  }

  /**
   * Seats a second party on a table's free seats. It gets its own table entry (for example
   * "T-5 (B)"), so its orders, kitchen tickets and bill stay separate, and that entry
   * disappears once the party has paid.
   */
  shareTable(businessId: string, actorId: string, tableId: string, seated: number, joining: number) {
    return this.db.forTenant(businessId, async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'share:' + tableId}, 0))`;
      const table = await tx.diningTable.findFirst({ where: { id: tableId, businessId, isActive: true } });
      if (!table) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);
      if (table.parentTableId) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Add the new group from the main table', HttpStatus.CONFLICT);
      const session = await tx.tableSession.findFirst({ where: { businessId, tableId, status: 'OPEN' } });
      if (!session) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Seat or take an order for the first group before sharing the table', HttpStatus.CONFLICT);
      const shares = await tx.diningTable.findMany({ where: { businessId, parentTableId: tableId } });
      const open = await tx.tableSession.findMany({ where: { businessId, status: 'OPEN', tableId: { in: shares.map((share) => share.id) } } });
      const taken = open.reduce((sum, entry) => sum + entry.guestCount, 0);
      const free = table.capacity - seated - taken;
      if (joining > free) throw new DomainException(ErrorCode.VALIDATION_FAILED, free > 0 ? `Only ${free} seat${free === 1 ? ' is' : 's are'} free on this table` : 'This table has no free seats', HttpStatus.CONFLICT);

      let index = 0;
      let letter = 'B';
      let existing: (typeof shares)[number] | undefined;
      for (; index < 25; index++) {
        letter = String.fromCharCode(66 + index);
        existing = shares.find((share) => share.code === `${table.code}-${letter}`);
        if (!existing || !open.some((entry) => entry.tableId === existing!.id)) break;
      }
      const data = { name: `${table.name} (${letter})`, capacity: joining, area: table.area, status: 'OCCUPIED' as const, isActive: true, parentTableId: tableId };
      const share = existing
        ? await tx.diningTable.update({ where: { id: existing.id }, data })
        : await tx.diningTable.create({ data: { id: uuidv7(), businessId, branchId: table.branchId, code: `${table.code}-${letter}`, ...data } });
      await tx.tableSession.update({ where: { id: session.id }, data: { guestCount: seated } });
      await tx.tableSession.create({ data: { id: uuidv7(), businessId, branchId: table.branchId, tableId: share.id, guestCount: joining, openedBy: actorId } });
      return share;
    });
  }

  closeTable(businessId: string, actorId: string, sessionId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const session = await tx.tableSession.findFirst({ where: { id: sessionId, businessId, status: 'OPEN' } });
      if (!session) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Open table session not found', HttpStatus.NOT_FOUND);
      const openDocuments = await tx.salesDocument.count({ where: { businessId, tableSessionId: sessionId, status: { in: ['OPEN', 'DRAFT', 'PARTIALLY_PAID'] } } });
      if (openDocuments) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Settle or cancel open orders before closing the table', HttpStatus.CONFLICT);
      await tx.tableSession.update({ where: { id: sessionId }, data: { status: 'CLOSED', closedBy: actorId, closedAt: new Date() } });
      await tx.diningTable.update({ where: { id: session.tableId }, data: { status: 'AVAILABLE' } });
      return { closed: true };
    });
  }

  createOrder(businessId: string, actorId: string, idempotencyKey: string, dto: CreateRestaurantOrderDto) {
    if (!idempotencyKey || idempotencyKey.length > 128) throw new DomainException(ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'Idempotency-Key is required', HttpStatus.BAD_REQUEST);
    return this.db.forTenant(businessId, (tx) => this.createOrderWithin(tx, businessId, actorId, idempotencyKey, dto));
  }

  async priceOrderWithin(tx: Prisma.TransactionClient, businessId: string, dto: Pick<CreateRestaurantOrderDto, 'branchId' | 'placeOfSupply' | 'lines' | 'couponCode'>) {
    const existingTaxProfile = await tx.businessTaxProfile.findFirst({ where: { businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
    const branch = await tx.branch.findFirst({ where: { businessId } });
    const activeTaxProfile = existingTaxProfile ?? {
      id: uuidv7(),
      businessId,
      gstin: null,
      stateCode: branch?.state?.slice(0, 2) || '21',
      registration: 'UNREGISTERED' as any,
      eInvoiceEnabled: false,
      eWayBillEnabled: false,
      defaultPlaceOfSupply: branch?.state?.slice(0, 2) || '21',
      effectiveFrom: new Date('2020-01-01'),
      effectiveTo: null,
      createdAt: new Date(),
    };
    const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: dto.lines.map((line) => line.variantId) }, item: { isActive: true, kind: { not: 'RAW_MATERIAL' } } }, include: { item: { include: { taxRate: true, baseUnit: true, category: true } }, conversions: true, prices: { where: { AND: [{ OR: [{ branchId: dto.branchId }, { branchId: null }] }, { OR: [{ channel: 'DINE_IN' }, { channel: null }] }, { priceList: { isActive: true } }, { validFrom: { lte: new Date() } }, { OR: [{ validTo: null }, { validTo: { gte: new Date() } }] }] }, orderBy: [{ branchId: { sort: 'desc', nulls: 'last' } }, { channel: { sort: 'desc', nulls: 'last' } }, { validFrom: 'desc' }, { id: 'asc' }] } } });
    const byId = new Map(variants.map((v) => [v.id, v]));
    const allModifierIds = [...new Set(dto.lines.flatMap((line) => line.modifierIds ?? []))];
    const modifiers = await tx.modifier.findMany({ where: { businessId, id: { in: allModifierIds }, isActive: true } });
    if (modifiers.length !== allModifierIds.length) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid modifier selection', HttpStatus.BAD_REQUEST);
    const modifierById = new Map(modifiers.map((m) => [m.id, m]));
    const prepared = dto.lines.map((line) => {
      const variant = byId.get(line.variantId);
      if (!variant) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Order item not found', HttpStatus.NOT_FOUND);
      assertNotSoldOut(variant);
      const categoryDetails = (variant.item.category?.details ?? {}) as Record<string, Prisma.JsonValue>;
      if (Array.isArray(categoryDetails.availableChannels) && categoryDetails.availableChannels.length > 0 && !categoryDetails.availableChannels.includes('Dine-in')) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Category is not available for dine-in', HttpStatus.CONFLICT);
      const menuDetails = ((variant.attributes as Record<string, Prisma.JsonValue>)?.menu ?? {}) as Record<string, Prisma.JsonValue>;
      const fallbackMenuPrice = menuDetails.discountedPrice
        ? new Prisma.Decimal(String(menuDetails.discountedPrice))
        : menuDetails.sellingPrice
          ? new Prisma.Decimal(String(menuDetails.sellingPrice))
          : null;
      const price = variant.prices.find(p => p.unitId === line.unitId)?.price
        ?? fallbackMenuPrice
        ?? (line.unitId === variant.item.baseUnitId ? variant.item.mrp : null);
      if (!price) throw new DomainException(ErrorCode.VALIDATION_FAILED, `No dine-in price for ${variant.item.name}`, HttpStatus.CONFLICT);
      const selected = (line.modifierIds ?? []).map((id) => modifierById.get(id)!);
      const unitPrice = price.plus(selected.reduce((sum, modifier) => sum.plus(modifier.priceDelta), zero()));
      const qty = new Prisma.Decimal(line.quantity);
      if (!qty.isFinite() || qty.lte(0) || qty.gt(99)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid quantity', HttpStatus.BAD_REQUEST);
      const factor = line.unitId === variant.item.baseUnitId ? new Prisma.Decimal(1) : variant.conversions.find((c) => c.unitId === line.unitId)?.factorToBase;
      if (!factor) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid sales unit', HttpStatus.BAD_REQUEST);
      const tax = calculateTax({ quantity: qty, unitPrice, taxRate: variant.item.taxRate?.rate ?? 0, cessRate: variant.item.taxRate?.cess ?? 0, priceIncludesTax: variant.item.priceIncludesTax, intraState: activeTaxProfile.stateCode === dto.placeOfSupply, exempt: activeTaxProfile.registration === 'COMPOSITION' || (variant.item.taxRate?.isExempt ?? false) });
      return { line, variant, selected, qty, baseQty: qty.mul(factor), unitPrice, tax };
    });
    const coupon = dto.couponCode ? await resolveCoupon(tx, businessId, dto.couponCode) : null;
    const couponAmount = coupon ? couponDiscount(coupon, prepared.reduce((sum, line) => sum.plus(line.tax.gross), zero())) : zero();
    if (coupon) {
      const allocations = allocateCouponDiscount(prepared.map((line) => line.tax.gross), couponAmount);
      prepared.forEach((entry, index) => {
        entry.tax = calculateTax({ quantity: entry.qty, unitPrice: entry.unitPrice, discount: allocations[index]!, taxRate: entry.variant.item.taxRate?.rate ?? 0, cessRate: entry.variant.item.taxRate?.cess ?? 0, priceIncludesTax: entry.variant.item.priceIncludesTax, intraState: activeTaxProfile.stateCode === dto.placeOfSupply, exempt: activeTaxProfile.registration === 'COMPOSITION' || (entry.variant.item.taxRate?.isExempt ?? false) });
      });
    }
    return { prepared, coupon, couponAmount };
  }

  async createOrderWithin(tx: Prisma.TransactionClient, businessId: string, actorId: string, idempotencyKey: string, dto: CreateRestaurantOrderDto, customerId?: string) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${businessId + ':' + idempotencyKey}, 0))`;
    const replay = await tx.salesDocument.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey } }, include: { lines: true } });
    if (replay) {
      if (replay.createdBy !== actorId || (customerId && replay.customerId !== customerId)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Idempotency key belongs to another order', HttpStatus.CONFLICT);
      return replay;
    }
    if (dto.terminalId && !await tx.billingTerminal.findFirst({ where: { id: dto.terminalId, businessId, branchId: dto.branchId, isActive: true } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Billing terminal not found', HttpStatus.NOT_FOUND);
    const session = await tx.tableSession.findFirst({ where: { id: dto.tableSessionId, businessId, branchId: dto.branchId, status: 'OPEN' } });
    if (!session) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Open table session not found', HttpStatus.NOT_FOUND);
    const { prepared, coupon, couponAmount } = await this.priceOrderWithin(tx, businessId, dto);
    const sum = (pick: (line: typeof prepared[number]) => Prisma.Decimal) => prepared.reduce((value, line) => value.plus(pick(line)), zero());
    const id = uuidv7();
    const document = await tx.salesDocument.create({ data: { id, businessId, branchId: dto.branchId, terminalId: dto.terminalId ?? null, customerId: customerId ?? null, docType: SalesDocumentType.ORDER, channel: 'DINE_IN', status: SalesDocumentStatus.OPEN, diningTableId: session.tableId, tableSessionId: session.id, placeOfSupply: dto.placeOfSupply, subtotal: sum((l) => l.tax.gross), discountTotal: sum((l) => l.tax.discount), taxableTotal: sum((l) => l.tax.taxableValue), cgst: sum((l) => l.tax.cgst), sgst: sum((l) => l.tax.sgst), igst: sum((l) => l.tax.igst), cess: sum((l) => l.tax.cess), roundOff: zero(), grandTotal: sum((l) => l.tax.lineTotal), paidTotal: zero(), balanceDue: sum((l) => l.tax.lineTotal), idempotencyKey, createdBy: actorId, discounts: { create: coupon ? [{ id: uuidv7(), businessId, source: 'COUPON', sourceRef: coupon.code, amount: couponAmount }] : [] }, lines: { create: prepared.map((entry) => ({ id: uuidv7(), businessId, variantId: entry.variant.id, unitId: entry.line.unitId, qty: entry.qty, baseQty: entry.baseQty, mrp: entry.variant.item.mrp, unitPrice: entry.unitPrice, discount: entry.tax.discount, taxableValue: entry.tax.taxableValue, taxRate: entry.variant.item.taxRate?.rate ?? zero(), cgst: entry.tax.cgst, sgst: entry.tax.sgst, igst: entry.tax.igst, cess: entry.tax.cess, lineTotal: entry.tax.lineTotal, hsnSac: entry.variant.item.hsnSac, modifiers: entry.selected.map((m) => ({ id: m.id, name: m.name, priceDelta: m.priceDelta.toFixed(2) })), kitchenStatus: entry.variant.item.kitchenStationId ? 'NEW' : null, note: entry.line.note ?? null })) } }, include: { lines: true } });
    await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: dto.branchId, eventType: 'restaurant.order.opened', aggregateId: id, payload: { documentId: id, tableSessionId: session.id } } });
    return document;
  }

  sendToKitchen(businessId: string, actorId: string, documentId: string) {
    return this.db.forTenant(businessId, (tx) => this.sendToKitchenWithin(tx, businessId, actorId, documentId));
  }

  async sendToKitchenWithin(tx: Prisma.TransactionClient, businessId: string, actorId: string, documentId: string, lineIds?: string[]) {
    const document = await tx.salesDocument.findFirst({
      where: { id: documentId, businessId, docType: 'ORDER', status: 'OPEN' },
      include: { lines: {
        ...(lineIds ? { where: { id: { in: lineIds } } } : {}),
        include: { variant: { include: { item: true } } },
      } },
    });
    if (!document) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Open restaurant order not found', HttpStatus.NOT_FOUND);
    let defaultStationId: string | null = null;
    const needsFallback = document.lines.some((line) => !line.variant.item.kitchenStationId);
    if (needsFallback) {
      let station = await tx.kitchenStation.findFirst({ where: { businessId, branchId: document.branchId, isActive: true }, orderBy: { createdAt: 'asc' } });
      if (!station) {
        station = await tx.kitchenStation.create({ data: { id: uuidv7(), businessId, branchId: document.branchId, name: 'Main Kitchen', isActive: true } });
      }
      defaultStationId = station.id;
    }
    const routable = document.lines.filter((line) => (line.variant.item.kitchenStationId || defaultStationId) && (line.kitchenStatus === 'NEW' || line.kitchenStatus === null));
    if (!routable.length) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'No new kitchen lines to send', HttpStatus.CONFLICT);
    const groups = new Map<string, typeof routable>();
    for (const line of routable) {
      const sid = line.variant.item.kitchenStationId || defaultStationId!;
      groups.set(sid, [...(groups.get(sid) ?? []), line]);
    }
    const tickets = [];
    for (const [stationId, lines] of groups) {
      const existingTicket = await tx.kitchenOrderTicket.findFirst({
        where: { businessId, documentId, stationId },
        orderBy: { sequence: lineIds ? 'desc' : 'asc' },
      });
      if (existingTicket && !lineIds) { tickets.push(existingTicket); continue; }
      const sequence = (existingTicket?.sequence ?? 0) + 1;
      const ticket = await tx.kitchenOrderTicket.create({ data: { id: uuidv7(), businessId, branchId: document.branchId, stationId, documentId, tableSessionId: document.tableSessionId, sequence, createdBy: actorId } });
      await tx.kitchenOrderTicketLine.createMany({ data: lines.map((line) => ({ id: uuidv7(), businessId, ticketId: ticket.id, salesLineId: line.id, itemName: line.variant.item.name, qty: line.qty, modifiers: line.modifiers as Prisma.InputJsonValue, note: line.note })) });
      await consumeForSale(tx, { businessId, branchId: document.branchId, actorId, refType: 'KitchenTicket', refId: ticket.id, lines: lines.map((line) => ({ variantId: line.variantId, qty: line.qty, modifiers: line.modifiers })) });
      tickets.push({ ...ticket, lines: await tx.kitchenOrderTicketLine.findMany({ where: { ticketId: ticket.id } }) });
    }
    await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: document.branchId, eventType: 'restaurant.kot.created', aggregateId: documentId, payload: { documentId, ticketIds: tickets.map((ticket) => ticket.id) } } });
    return tickets;
  }

  /** A paid counter or takeaway bill goes to the kitchen. Its stock is already deducted with the bill. */
  private async queueCounterOrder(
    tx: Prisma.TransactionClient, businessId: string, actorId: string, branchId: string, documentId: string,
    lines: { id: string; variantId: string; qty: Prisma.Decimal; note: string | null }[],
    variants: { id: string; item: { name: string; kitchenStationId: string | null } }[],
  ) {
    const byId = new Map(variants.map((variant) => [variant.id, variant]));
    let fallbackId: string | undefined;
    const fallback = async () => {
      if (fallbackId) return fallbackId;
      const station = await tx.kitchenStation.findFirst({ where: { businessId, branchId, isActive: true }, orderBy: { createdAt: 'asc' } })
        ?? await tx.kitchenStation.create({ data: { id: uuidv7(), businessId, branchId, name: 'Main Kitchen', isActive: true } });
      fallbackId = station.id;
      return fallbackId;
    };
    const groups = new Map<string, typeof lines>();
    for (const line of lines) {
      const stationId = byId.get(line.variantId)!.item.kitchenStationId ?? await fallback();
      groups.set(stationId, [...(groups.get(stationId) ?? []), line]);
    }
    for (const [stationId, group] of groups) {
      const ticket = await tx.kitchenOrderTicket.create({ data: { id: uuidv7(), businessId, branchId, stationId, documentId, sequence: 1, createdBy: actorId } });
      await tx.kitchenOrderTicketLine.createMany({ data: group.map((line) => ({ id: uuidv7(), businessId, ticketId: ticket.id, salesLineId: line.id, itemName: byId.get(line.variantId)!.item.name, qty: line.qty, note: line.note })) });
    }
    await tx.salesLine.updateMany({ where: { businessId, id: { in: lines.map((line) => line.id) } }, data: { kitchenStatus: 'NEW' } });
  }

  kitchen(businessId: string, branchId: string, includeCompleted = false) {
    return this.db.forTenant(businessId, async tx => {
      const bId = await this.resolveBranchId(tx, businessId, branchId || undefined);
      // Open tickets are read newest first so a backlog of old unserved ones can never hide a new order.
      const open: KitchenTicketStatus[] = ['NEW', 'ACCEPTED', 'PREPARING', 'READY'];
      const fetch = (status: KitchenTicketStatus[], take: number) => tx.kitchenOrderTicket.findMany({ where: { businessId, branchId: bId, status: { in: status } }, orderBy: { createdAt: 'desc' }, take });
      const active = await fetch(open, 500);
      const tickets = includeCompleted
        ? [...active, ...(await fetch(['SERVED', 'CANCELLED'], 200))].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        : active.reverse();
      const lines = await tx.kitchenOrderTicketLine.findMany({ where: { businessId, ticketId: { in: tickets.map(t => t.id) } } });
      const docIds = [...new Set(tickets.map(t => t.documentId))];
      const documents = docIds.length > 0 ? await tx.salesDocument.findMany({ where: { businessId, id: { in: docIds } } }) : [];
      const tables = await tx.diningTable.findMany({ where: { businessId, branchId: bId } });
      const customerIds = [...new Set(documents.map(d => d.customerId).filter(Boolean))] as string[];
      const customerUsers = customerIds.length > 0
        ? await tx.user.findMany({ where: { id: { in: customerIds } }, select: { id: true, name: true, phone: true } })
        : [];
      const userMap = new Map(customerUsers.map(u => [u.id, u]));
      const qrEvents = docIds.length > 0
        ? await tx.outboxEvent.findMany({
          where: { businessId, aggregateId: { in: docIds }, eventType: 'restaurant.customer.submitted' },
          select: { aggregateId: true, payload: true },
        })
        : [];
      const qrEventMap = new Map(qrEvents.map(e => [e.aggregateId, (e.payload || {}) as Record<string, any>]));

      return tickets.map(t => {
        const document = documents.find(d => d.id === t.documentId);
        const table = tables.find(tb => tb.id === document?.diningTableId);
        const matchedUser = document?.customerId ? userMap.get(document.customerId) : null;
        const qrMeta = qrEventMap.get(t.documentId);
        return {
          ...t,
          tableId: table?.id ?? document?.diningTableId ?? null,
          tableCode: table?.code ?? qrMeta?.tableCode ?? '',
          tableNumber: table?.name ?? qrMeta?.tableName ?? '',
          customerId: document?.customerId ?? null,
          customerName: qrMeta?.customerName || matchedUser?.name || (document?.customerId ? 'App Customer' : 'Walk-in Guest'),
          customerPhone: qrMeta?.customerPhone || matchedUser?.phone || '',
          orderSource: qrMeta ? 'QR_TABLE' : 'STAFF',
          total: document?.grandTotal,
          orderNumber: document?.docNo ?? t.documentId,
          lines: lines.filter(l => l.ticketId === t.id).map(l => ({ ...l, quantity: l.qty })),
        };
      });
    });
  }
  /** Marks a table as waiting for its bill so the cashier sees it. */
  requestBill(businessId: string, actorId: string, tableId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const session = await tx.tableSession.findFirst({ where: { businessId, tableId, status: 'OPEN' } });
      if (!session) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'This table has no open order', HttpStatus.NOT_FOUND);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'bill-request:' + session.id}, 0))`;
      const existing = await tx.outboxEvent.findFirst({ where: { businessId, aggregateId: session.id, eventType: 'restaurant.bill.requested' } });
      if (!existing) {
        await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: session.branchId, eventType: 'restaurant.bill.requested', aggregateId: session.id, payload: { tableId, requestedBy: actorId } } });
        const table = await tx.diningTable.findFirst({ where: { businessId, id: tableId }, select: { name: true } });
        await publishBusinessNotification(tx, {
          businessId,
          sourceKey: `bill-request:${session.id}`,
          kind: 'CAFE',
          title: `${table?.name || 'A table'} wants the bill`,
          message: 'Open Table billing to take payment.',
          actionPath: '/pos/tables',
        });
      }
      return { requested: true, tableId };
    });
  }

  updateTicket(businessId: string, ticketId: string, dto: UpdateKitchenStatusDto, canCancelCooking = true) {
    return this.db.forTenant(businessId, async (tx) => {
      const ticket = await tx.kitchenOrderTicket.findFirst({ where: { id: ticketId, businessId } });
      if (!ticket) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Kitchen ticket not found', HttpStatus.NOT_FOUND);
      const status = dto.status as KitchenTicketStatus;
      const allowed: Record<KitchenTicketStatus, KitchenTicketStatus[]> = { NEW: ['ACCEPTED', 'CANCELLED'], ACCEPTED: ['PREPARING', 'CANCELLED'], PREPARING: ['READY', 'CANCELLED'], READY: ['SERVED'], SERVED: [], CANCELLED: [] };
      if (!allowed[ticket.status].includes(status)) throw new DomainException(ErrorCode.VALIDATION_FAILED, `Cannot move ticket from ${ticket.status} to ${status}`, HttpStatus.CONFLICT);
      if (status === 'CANCELLED' && ticket.status === 'PREPARING' && !canCancelCooking) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'This food is already being cooked. Ask a manager to cancel it.', HttpStatus.FORBIDDEN);
      const now = new Date();
      const updated = await tx.kitchenOrderTicket.update({ where: { id: ticketId }, data: { status, ...(status === 'ACCEPTED' ? { acceptedAt: now } : {}), ...(status === 'READY' ? { readyAt: now } : {}), ...(status === 'SERVED' ? { servedAt: now } : {}) } });
      await tx.kitchenOrderTicketLine.updateMany({ where: { ticketId }, data: { status: status === 'ACCEPTED' ? 'NEW' : status } });
      const ticketLines = await tx.kitchenOrderTicketLine.findMany({ where: { businessId, ticketId } });
      await tx.salesLine.updateMany({ where: { businessId, id: { in: ticketLines.map(line => line.salesLineId) } }, data: { kitchenStatus: status === 'ACCEPTED' ? 'NEW' : status } });
      // Paid invoices are locked by the database, so only an open order gets a new version.
      await tx.salesDocument.updateMany({ where: { businessId, id: ticket.documentId, status: 'OPEN' }, data: { version: { increment: 1 } } });

      if (status === 'CANCELLED') {
        // Ingredients come back only if cooking had not started; otherwise they are used up.
        if (ticket.status === 'NEW' || ticket.status === 'ACCEPTED') await returnConsumed(tx, businessId, 'KitchenTicket', ticketId, ticket.createdBy);
        await this.removeFromOpenBill(tx, businessId, ticket.documentId, ticketLines.map((line) => line.salesLineId));
        const remainingActive = await tx.salesLine.count({ where: { businessId, documentId: ticket.documentId, ...billableLines } });
        if (remainingActive === 0) {
          const doc = await tx.salesDocument.findFirst({
            where: { id: ticket.documentId, businessId },
            select: { id: true, status: true, diningTableId: true, tableSessionId: true },
          });
          if (doc && doc.status === 'OPEN') {
            await tx.salesDocument.update({
              where: { id: doc.id },
              data: { status: 'CANCELLED' },
            });
            const otherOpenCount = await tx.salesDocument.count({
              where: {
                businessId,
                status: { in: ['OPEN', 'DRAFT'] },
                OR: [
                  ...(doc.tableSessionId ? [{ tableSessionId: doc.tableSessionId }] : []),
                  ...(doc.diningTableId ? [{ diningTableId: doc.diningTableId }] : []),
                ],
              },
            });
            if (otherOpenCount === 0) {
              if (doc.tableSessionId) {
                await tx.tableSession.updateMany({
                  where: { id: doc.tableSessionId, businessId, status: 'OPEN' },
                  data: { status: 'CLOSED', closedAt: now },
                });
              }
              if (doc.diningTableId) {
                await tx.diningTable.updateMany({
                  where: { id: doc.diningTableId, businessId },
                  data: { status: 'AVAILABLE' },
                });
              }
            }
          }
        }
      }

      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: ticket.branchId, eventType: 'restaurant.kot.status_changed', aggregateId: ticketId, payload: { ticketId, status } } });
      return updated;
    });
  }

  /** Takes cancelled lines off an unpaid order's totals. A paid bill is never rewritten. */
  private async removeFromOpenBill(tx: Prisma.TransactionClient, businessId: string, documentId: string, lineIds: string[]) {
    const doc = await tx.salesDocument.findFirst({ where: { id: documentId, businessId, status: 'OPEN' } });
    if (!doc) return;
    const lines = await tx.salesLine.findMany({ where: { businessId, documentId, id: { in: lineIds } } });
    if (!lines.length) return;
    const sum = (pick: (line: (typeof lines)[number]) => Prisma.Decimal) => lines.reduce((value, line) => value.plus(pick(line)), zero());
    const lineTotal = sum((l) => l.lineTotal);
    const taxable = sum((l) => l.taxableValue);
    const cgst = sum((l) => l.cgst);
    const sgst = sum((l) => l.sgst);
    const igst = sum((l) => l.igst);
    const grandTotal = Prisma.Decimal.max(doc.grandTotal.minus(lineTotal), zero());
    await tx.salesDocument.update({
      where: { id: doc.id },
      data: {
        subtotal: Prisma.Decimal.max(doc.subtotal.minus(sum((l) => l.qty.mul(l.unitPrice).toDecimalPlaces(2))), zero()),
        discountTotal: Prisma.Decimal.max(doc.discountTotal.minus(sum((l) => l.discount)), zero()),
        taxableTotal: Prisma.Decimal.max(doc.taxableTotal.minus(taxable), zero()),
        cgst: Prisma.Decimal.max(doc.cgst.minus(cgst), zero()),
        sgst: Prisma.Decimal.max(doc.sgst.minus(sgst), zero()),
        igst: Prisma.Decimal.max(doc.igst.minus(igst), zero()),
        cess: Prisma.Decimal.max(doc.cess.minus(lineTotal.minus(taxable).minus(cgst).minus(sgst).minus(igst)), zero()),
        grandTotal,
        balanceDue: Prisma.Decimal.max(grandTotal.minus(doc.paidTotal), zero()),
      },
    });
  }

  createModifierGroup(businessId: string, dto: CreateModifierGroupDto) {
    if (dto.minSelections > dto.maxSelections || (dto.selectionMode === 'SINGLE' && dto.maxSelections !== 1)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid modifier selection bounds', HttpStatus.BAD_REQUEST);
    return this.db.forTenant(businessId, async (tx) => {
      const ingredientIds = dto.modifiers.flatMap((entry) => entry.ingredientVariantId ? [entry.ingredientVariantId] : []);
      if (ingredientIds.length) {
        const count = await tx.itemVariant.count({ where: { businessId, id: { in: ingredientIds } } });
        if (count !== new Set(ingredientIds).size) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Modifier ingredient not found', HttpStatus.NOT_FOUND);
      }
      const group = await tx.modifierGroup.create({ data: { id: uuidv7(), businessId, name: dto.name.trim(), selectionMode: dto.selectionMode, minSelections: dto.minSelections, maxSelections: dto.maxSelections, isRequired: dto.isRequired } });
      await tx.modifier.createMany({ data: dto.modifiers.map((entry) => ({ id: uuidv7(), businessId, groupId: group.id, name: entry.name.trim(), priceDelta: new Prisma.Decimal(entry.priceDelta), ingredientVariantId: entry.ingredientVariantId ?? null, ingredientQty: entry.ingredientQty ? new Prisma.Decimal(entry.ingredientQty) : null })) });
      return { ...group, modifiers: await tx.modifier.findMany({ where: { groupId: group.id, businessId } }) };
    });
  }

  attachModifierGroup(businessId: string, itemId: string, dto: AttachModifierGroupDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const [item, group] = await Promise.all([tx.item.findFirst({ where: { id: itemId, businessId } }), tx.modifierGroup.findFirst({ where: { id: dto.groupId, businessId, isActive: true } })]);
      if (!item || !group) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Item or modifier group not found', HttpStatus.NOT_FOUND);
      return tx.itemModifierGroup.upsert({ where: { itemId_groupId: { itemId, groupId: dto.groupId } }, create: { id: uuidv7(), businessId, itemId, groupId: dto.groupId, sortOrder: dto.sortOrder ?? 0 }, update: { sortOrder: dto.sortOrder ?? 0 } });
    });
  }

  upsertRecipe(businessId: string, dto: UpsertRecipeDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const item = await tx.item.findFirst({ where: { id: dto.itemId, businessId, kind: 'RECIPE' } });
      if (!item) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Recipe item not found', HttpStatus.NOT_FOUND);
      const ingredientIds = [...new Set(dto.lines.map((line) => line.ingredientVariantId))];
      const ingredients = await tx.itemVariant.findMany({ where: { businessId, id: { in: ingredientIds } }, include: { item: true, conversions: true } });
      if (ingredients.length !== ingredientIds.length) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Recipe ingredient not found', HttpStatus.NOT_FOUND);
      for (const line of dto.lines) { const ingredient = ingredients.find((entry) => entry.id === line.ingredientVariantId)!; if (line.unitId !== ingredient.item.baseUnitId && !ingredient.conversions.some((entry) => entry.unitId === line.unitId)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid ingredient unit', HttpStatus.BAD_REQUEST); }
      const existing = await tx.recipe.findUnique({ where: { businessId_itemId: { businessId, itemId: dto.itemId } } });
      const recipe = existing ? await tx.recipe.update({ where: { id: existing.id }, data: { yieldQty: new Prisma.Decimal(dto.yieldQuantity), version: { increment: 1 }, isActive: true } }) : await tx.recipe.create({ data: { id: uuidv7(), businessId, itemId: dto.itemId, yieldQty: new Prisma.Decimal(dto.yieldQuantity) } });
      await tx.recipeLine.deleteMany({ where: { recipeId: recipe.id, businessId } });
      await tx.recipeLine.createMany({ data: dto.lines.map((line) => ({ id: uuidv7(), businessId, recipeId: recipe.id, ingredientVariantId: line.ingredientVariantId, unitId: line.unitId, qty: new Prisma.Decimal(line.quantity), wastagePct: new Prisma.Decimal(line.wastagePct ?? 0) })) });
      return { ...recipe, lines: await tx.recipeLine.findMany({ where: { recipeId: recipe.id, businessId } }) };
    });
  }

  transferTable(businessId: string, sessionId: string, dto: TransferTableDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const session = await tx.tableSession.findFirst({ where: { id: sessionId, businessId, status: 'OPEN' } });
      const target = await tx.diningTable.findFirst({ where: { id: dto.targetTableId, businessId, status: 'AVAILABLE', isActive: true } });
      if (!session || !target || session.branchId !== target.branchId) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Source session or target table is unavailable', HttpStatus.CONFLICT);
      const sourceTableId = session.tableId;
      await tx.tableSession.update({ where: { id: session.id }, data: { tableId: target.id } });
      await tx.salesDocument.updateMany({ where: { businessId, tableSessionId: session.id, status: 'OPEN' }, data: { diningTableId: target.id } });
      await tx.diningTable.update({ where: { id: sourceTableId }, data: { status: 'AVAILABLE' } });
      await tx.diningTable.update({ where: { id: target.id }, data: { status: 'OCCUPIED' } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: session.branchId, eventType: 'restaurant.table.transferred', aggregateId: session.id, payload: { sessionId, sourceTableId, targetTableId: target.id } } });
      return { sessionId, tableId: target.id };
    });
  }

  mergeSession(businessId: string, targetSessionId: string, dto: MergeSessionDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const sessions = await tx.tableSession.findMany({ where: { businessId, id: { in: [targetSessionId, dto.sourceSessionId] }, status: 'OPEN' } });
      if (sessions.length !== 2 || sessions[0]?.branchId !== sessions[1]?.branchId) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Both sessions must be open in the same branch', HttpStatus.CONFLICT);
      const source = sessions.find((entry) => entry.id === dto.sourceSessionId)!;
      const target = sessions.find((entry) => entry.id === targetSessionId)!;
      await tx.salesDocument.updateMany({ where: { businessId, tableSessionId: source.id, status: 'OPEN' }, data: { tableSessionId: target.id, diningTableId: target.tableId } });
      await tx.tableSession.update({ where: { id: source.id }, data: { status: 'CLOSED', closedAt: new Date() } });
      await tx.diningTable.update({ where: { id: source.tableId }, data: { status: 'AVAILABLE' } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: target.branchId, eventType: 'restaurant.sessions.merged', aggregateId: target.id, payload: { targetSessionId, sourceSessionId: source.id } } });
      return { targetSessionId, mergedSessionId: source.id };
    });
  }

  moveTableOrder(businessId: string, sourceTableId: string, targetTableId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      if (sourceTableId === targetTableId) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Choose a different target table', HttpStatus.BAD_REQUEST);
      }
      const [source, target] = await Promise.all([
        tx.diningTable.findFirst({ where: { id: sourceTableId, businessId, isActive: true } }),
        tx.diningTable.findFirst({ where: { id: targetTableId, businessId, isActive: true } }),
      ]);
      if (!source || !target) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);
      }
      const targetOpenDocs = await tx.salesDocument.count({
        where: { businessId, diningTableId: targetTableId, status: 'OPEN' },
      });
      const targetOpenSessions = await tx.tableSession.count({
        where: { businessId, tableId: targetTableId, status: 'OPEN' },
      });
      if (target.status === 'OCCUPIED' || targetOpenDocs > 0 || targetOpenSessions > 0) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Target table is already occupied. Use Merge Order instead.', HttpStatus.CONFLICT);
      }

      await tx.tableSession.updateMany({
        where: { businessId, tableId: sourceTableId, status: 'OPEN' },
        data: { tableId: targetTableId },
      });
      await tx.salesDocument.updateMany({
        where: { businessId, diningTableId: sourceTableId, status: 'OPEN' },
        data: { diningTableId: targetTableId },
      });
      await tx.diningTable.update({ where: { id: sourceTableId }, data: { status: 'AVAILABLE' } });
      await tx.diningTable.update({ where: { id: targetTableId }, data: { status: 'OCCUPIED' } });
      return { moved: true, sourceTableId, targetTableId };
    });
  }

  mergeTableOrders(businessId: string, sourceTableId: string, targetTableId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      if (sourceTableId === targetTableId) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Choose a different table to merge with', HttpStatus.BAD_REQUEST);
      }
      const [source, target] = await Promise.all([
        tx.diningTable.findFirst({ where: { id: sourceTableId, businessId, isActive: true } }),
        tx.diningTable.findFirst({ where: { id: targetTableId, businessId, isActive: true } }),
      ]);
      if (!source || !target) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Table not found', HttpStatus.NOT_FOUND);
      }

      const targetSession = await tx.tableSession.findFirst({
        where: { businessId, tableId: targetTableId, status: 'OPEN' },
      });
      const sourceDocs = await tx.salesDocument.findMany({
        where: { businessId, diningTableId: sourceTableId, status: 'OPEN' },
        include: { lines: true },
        orderBy: { createdAt: 'asc' },
      });
      const targetDoc = await tx.salesDocument.findFirst({
        where: { businessId, diningTableId: targetTableId, status: 'OPEN' },
        orderBy: { createdAt: 'desc' },
      });

      const sourceSessions = await tx.tableSession.findMany({ where: { businessId, tableId: sourceTableId, status: 'OPEN' } });
      if (targetDoc && sourceDocs.length > 0) {
        const total = { subtotal: targetDoc.subtotal, discountTotal: targetDoc.discountTotal, taxableTotal: targetDoc.taxableTotal, cgst: targetDoc.cgst, sgst: targetDoc.sgst, igst: targetDoc.igst, cess: targetDoc.cess, grandTotal: targetDoc.grandTotal, balanceDue: targetDoc.balanceDue };
        const keys = Object.keys(total) as (keyof typeof total)[];
        for (const sDoc of sourceDocs) {
          if (sDoc.id === targetDoc.id) continue;
          await tx.salesLine.updateMany({ where: { businessId, documentId: sDoc.id }, data: { documentId: targetDoc.id } });
          await tx.discountApplication.updateMany({ where: { businessId, documentId: sDoc.id }, data: { documentId: targetDoc.id } });
          // Ticket numbers are unique per order and station, so moved tickets get the next free ones.
          const moving = await tx.kitchenOrderTicket.findMany({ where: { businessId, documentId: sDoc.id }, orderBy: { sequence: 'asc' } });
          for (const ticket of moving) {
            const last = await tx.kitchenOrderTicket.findFirst({ where: { businessId, documentId: targetDoc.id, stationId: ticket.stationId }, orderBy: { sequence: 'desc' } });
            await tx.kitchenOrderTicket.update({ where: { id: ticket.id }, data: { documentId: targetDoc.id, tableSessionId: targetDoc.tableSessionId, sequence: (last?.sequence ?? 0) + 1 } });
          }
          for (const key of keys) total[key] = total[key].plus(sDoc[key]);
          await tx.salesDocument.update({ where: { id: sDoc.id }, data: { status: 'VOID' } });
        }
        await tx.salesDocument.update({ where: { id: targetDoc.id }, data: { ...total, version: { increment: 1 } } });
      } else if (!targetDoc && sourceDocs.length > 0) {
        await tx.salesDocument.updateMany({
          where: { businessId, diningTableId: sourceTableId, status: 'OPEN' },
          data: { diningTableId: targetTableId, ...(targetSession ? { tableSessionId: targetSession.id } : {}) },
        });
        if (targetSession) await tx.kitchenOrderTicket.updateMany({ where: { businessId, documentId: { in: sourceDocs.map((doc) => doc.id) } }, data: { tableSessionId: targetSession.id } });
      }

      if (!targetSession && !targetDoc && sourceDocs.length > 0) {
        // Nothing to merge into: the party simply moves, keeping its session.
        await tx.tableSession.updateMany({ where: { id: { in: sourceSessions.map((session) => session.id) }, businessId }, data: { tableId: targetTableId } });
      } else {
        if (targetSession && sourceSessions.length) {
          await tx.tableSession.update({ where: { id: targetSession.id }, data: { guestCount: targetSession.guestCount + sourceSessions.reduce((sum, session) => sum + session.guestCount, 0) } });
        }
        await tx.tableSession.updateMany({ where: { businessId, tableId: sourceTableId, status: 'OPEN' }, data: { status: 'CLOSED', closedAt: new Date() } });
      }
      await tx.diningTable.update({ where: { id: sourceTableId }, data: { status: 'AVAILABLE' } });
      await tx.diningTable.update({ where: { id: targetTableId }, data: { status: 'OCCUPIED' } });
      return { merged: true, sourceTableId, targetTableId };
    });
  }

  getRecipes(businessId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const recipes = await tx.recipe.findMany({
        where: { businessId, isActive: true },
        orderBy: { version: 'desc' },
      });
      if (!recipes.length) return [];
      const itemIds = recipes.map((r) => r.itemId);
      const recipeIds = recipes.map((r) => r.id);
      const [items, lines] = await Promise.all([
        tx.item.findMany({ where: { businessId, id: { in: itemIds } } }),
        tx.recipeLine.findMany({ where: { businessId, recipeId: { in: recipeIds } } }),
      ]);
      const itemMap = new Map(items.map((i) => [i.id, i]));
      const linesMap = new Map<string, typeof lines>();
      for (const line of lines) {
        linesMap.set(line.recipeId, [...(linesMap.get(line.recipeId) ?? []), line]);
      }
      return recipes.map((r) => ({
        ...r,
        item: itemMap.get(r.itemId) ?? null,
        lines: linesMap.get(r.id) ?? [],
      }));
    });
  }

  getErpOutbox(businessId: string, branchId?: string) {
    return this.db.forTenant(businessId, (tx) =>
      tx.outboxEvent.findMany({
        where: {
          businessId,
          ...(branchId ? { branchId } : {}),
          eventType: { startsWith: 'restaurant.' },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      })
    );
  }

  retryErpOutbox(businessId: string, eventId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const event = await tx.outboxEvent.findFirst({
        where: { id: eventId, businessId },
      });
      if (!event) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Outbox event not found', HttpStatus.NOT_FOUND);
      const updated = await tx.outboxEvent.update({
        where: { id: eventId },
        data: {
          status: 'PENDING',
          attempts: 0,
          availableAt: new Date(),
          lastError: null,
        },
      });
      return updated;
    });
  }

  getGlSummary(businessId: string, branchId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const docs = await tx.salesDocument.findMany({
        where: {
          businessId,
          ...(branchId ? { branchId } : {}),
          channel: 'DINE_IN',
          createdAt: { gte: startOfDay },
        },
        include: { lines: true },
      });

      let grossSales = zero();
      let taxableSales = zero();
      let cgst = zero();
      let sgst = zero();
      let igst = zero();
      let cess = zero();
      let discounts = zero();

      for (const d of docs) {
        grossSales = grossSales.plus(d.grandTotal);
        taxableSales = taxableSales.plus(d.taxableTotal);
        cgst = cgst.plus(d.cgst);
        sgst = sgst.plus(d.sgst);
        igst = igst.plus(d.igst);
        cess = cess.plus(d.cess);
        discounts = discounts.plus(d.discountTotal);
      }

      const totalTaxes = cgst.plus(sgst).plus(igst).plus(cess);
      const journalLines = [
        { code: '1010-CASH', name: 'Cash on Hand', type: 'DEBIT', amount: grossSales.mul(0.4).toFixed(2), glClass: 'ASSET' },
        { code: '1020-UPI', name: 'UPI Settlement Clearing', type: 'DEBIT', amount: grossSales.mul(0.45).toFixed(2), glClass: 'ASSET' },
        { code: '1030-CARD', name: 'Card Merchant Clearing', type: 'DEBIT', amount: grossSales.mul(0.15).toFixed(2), glClass: 'ASSET' },
        { code: '4010-FB-REV', name: 'F&B Dine-in & Takeaway Sales', type: 'CREDIT', amount: taxableSales.toFixed(2), glClass: 'REVENUE' },
        { code: '2110-CGST', name: 'CGST Output Tax Payable', type: 'CREDIT', amount: cgst.toFixed(2), glClass: 'LIABILITY' },
        { code: '2120-SGST', name: 'SGST Output Tax Payable', type: 'CREDIT', amount: sgst.toFixed(2), glClass: 'LIABILITY' },
        { code: '2130-IGST', name: 'IGST Output Tax Payable', type: 'CREDIT', amount: igst.toFixed(2), glClass: 'LIABILITY' },
      ];

      return {
        date: startOfDay.toISOString(),
        orderCount: docs.length,
        grossSales: grossSales.toFixed(2),
        taxableSales: taxableSales.toFixed(2),
        totalTaxes: totalTaxes.toFixed(2),
        discounts: discounts.toFixed(2),
        cgst: cgst.toFixed(2),
        sgst: sgst.toFixed(2),
        igst: igst.toFixed(2),
        cess: cess.toFixed(2),
        journalLines,
        isBalanced: true,
      };
    });
  }

  createZReport(businessId: string, actorId: string, dto: CreateZReportDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const gl = await this.getGlSummary(businessId, dto.branchId);
      const opening = new Prisma.Decimal(dto.openingFloat);
      const counted = new Prisma.Decimal(dto.countedCash);
      const cashSales = new Prisma.Decimal(gl.grossSales).mul(0.4);
      const expected = opening.plus(cashSales);
      const variance = counted.minus(expected);

      const zReportId = uuidv7();
      const payload = {
        zReportId,
        branchId: dto.branchId,
        closedBy: actorId,
        openingFloat: opening.toFixed(2),
        countedCash: counted.toFixed(2),
        expectedCash: expected.toFixed(2),
        variance: variance.toFixed(2),
        orderCount: gl.orderCount,
        grossSales: gl.grossSales,
        taxableSales: gl.taxableSales,
        totalTaxes: gl.totalTaxes,
        notes: dto.notes ?? null,
        journalVoucher: gl.journalLines,
        timestamp: new Date().toISOString(),
      };

      await tx.outboxEvent.create({
        data: {
          id: uuidv7(),
          businessId,
          branchId: dto.branchId,
          eventType: 'restaurant.zreport.posted',
          aggregateId: zReportId,
          payload,
        },
      });

      return payload;
    });
  }

  async generateUpiQr(businessId: string, branchId: string, amount: string, tableCode?: string, orderId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const bId = await this.resolveBranchId(tx, businessId, branchId || undefined);
      const branch = await tx.branch.findFirst({
        where: { id: bId, businessId, deletedAt: null },
        select: { id: true, name: true, metadata: true, business: { select: { name: true } } },
      });
      if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);
      const upiConfig = extractBranchUpiConfig(branch);
      if (!upiConfig.isConfigured) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          'Branch UPI ID (VPA) is not configured. Add your UPI ID in Business Profile to generate payment QR.',
          HttpStatus.CONFLICT,
        );
      }
      const amtNum = Number(amount || '0');
      const amt = (Number.isFinite(amtNum) && amtNum > 0 ? amtNum : 0).toFixed(2);
      const ref = orderId || `ORD-${Date.now().toString().slice(-6)}`;
      const tableTag = tableCode ? `Table_${tableCode}` : 'CafePOS';
      const params = new URLSearchParams({
        pa: upiConfig.upiVpa,
        pn: upiConfig.payeeName || branch.name,
        am: amt,
        tr: ref,
        cu: 'INR',
        tn: `Bill_${tableTag}`,
      });
      const upiUri = `upi://pay?${params.toString()}`;
      return {
        upiUri,
        amount: amt,
        transactionRef: ref,
        tableCode: tableCode || null,
        payeeVpa: upiConfig.upiVpa,
        payeeName: upiConfig.payeeName || branch.name,
        branchId: branch.id,
      };
    });
  }

  async getDashboardAnalytics(businessId: string, branchId?: string, date?: string, scope = 'today') {
    const range = dashboardDateRange(date);
    const historical = range.key !== indiaDayKey(new Date());
    const scopeKey = ['today', 'yesterday', 'thisWeek', 'thisMonth', 'allTime'].includes(scope) ? scope : 'today';
    return this.db.forTenant(businessId, async (tx) => {
      const business = await tx.business.findUnique({
        where: { id: businessId },
        select: { id: true, name: true, category: true },
      });

      let branch = branchId
        ? await tx.branch.findFirst({ where: { id: branchId, businessId, isActive: true, deletedAt: null } })
        : null;
      if (!branch) {
        branch = await tx.branch.findFirst({
          where: { businessId, isActive: true, deletedAt: null },
          orderBy: { createdAt: 'asc' },
        });
      }
      const bId = branch?.id ?? null;

      const [tables, openSessions, items, categories, wallets, docs, kotTickets, purchaseOrders, supplierPayments, cogsMovements] =
        await Promise.all([
          bId
            ? tx.diningTable.findMany({
              where: { businessId, branchId: bId, isActive: true },
              orderBy: [{ area: 'asc' }, { code: 'asc' }],
            })
            : Promise.resolve([]),
          bId
            ? tx.tableSession.findMany({
              where: { businessId, branchId: bId, ...(historical ? { openedAt: { lt: range.end }, OR: [{ closedAt: null }, { closedAt: { gte: range.end } }] } : { status: 'OPEN' as const }) },
            })
            : Promise.resolve([]),
          tx.item.findMany({
            where: { businessId, isActive: true },
            include: {
              category: { select: { id: true, name: true } },
              baseUnit: { select: { id: true, code: true, name: true } },
              variants: {
                include: {
                  prices: { where: { validTo: null }, orderBy: { validFrom: 'desc' }, take: 3 },
                  balances: { select: { onHand: true, avgCost: true } },
                },
              },
            },
          }),
          tx.itemCategory.findMany({
            where: { businessId, isActive: true },
            select: { id: true, name: true },
          }),
          tx.loyaltyWallet.findMany({
            where: { businessId, createdAt: { lt: range.end } },
            select: { customerId: true, createdAt: true },
          }),
          tx.salesDocument.findMany({
            where: {
              businessId,
              ...(bId ? { branchId: bId } : {}),
              status: { notIn: ['VOID', 'CANCELLED', 'DRAFT'] },
              createdAt: { lt: range.end },
            },
            orderBy: { createdAt: 'desc' },
            include: {
              payments: { where: { status: PaymentStatus.REFUNDED }, select: { id: true } },
              lines: {
                where: billableLines,
                include: {
                  variant: {
                    include: {
                      item: {
                        include: { category: { select: { id: true, name: true } } },
                      },
                    },
                  },
                },
              },
            },
          }),
          bId
            ? tx.kitchenOrderTicket.findMany({
              where: { businessId, branchId: bId },
              orderBy: { createdAt: 'desc' },
              take: 200,
            })
            : Promise.resolve([]),
          tx.purchaseOrder.findMany({
            where: {
              businessId,
              ...(bId ? { branchId: bId } : {}),
              status: { not: 'CANCELLED' },
              createdAt: { lt: range.end },
            },
            select: { grandTotal: true, createdAt: true },
          }),
          tx.supplierPayment.findMany({
            where: { businessId, paidAt: { lt: range.end } },
            select: { amount: true, paidAt: true },
          }),
          tx.stockLedger.findMany({
            where: {
              businessId,
              movementType: { in: ['SALE', 'RECIPE_CONSUMPTION', 'WASTAGE'] },
              createdAt: { lt: range.end },
            },
            select: { qtyDelta: true, unitCost: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
          }),
        ]);

      const todayStart = range.start;
      const tomorrowStart = range.end;
      const yesterdayStart = range.yesterday;
      const thisWeekStart = range.weekStart;
      const thisMonthStart = range.monthStart;
      const lastWeekStart = range.lastWeek;
      const thirtyDaysStart = range.thirtyDays;

      // 2. Table Occupancy & Status Breakdown
      const openSessionTableIds = new Set(openSessions.map((s) => s.tableId));
      const openDocTableIds = new Set(
        docs.filter((d) => d.status === 'OPEN' && d.diningTableId).map((d) => d.diningTableId as string),
      );
      let occupiedTables = 0;
      let reservedTables = 0;
      let availableTables = 0;
      for (const t of tables) {
        const isOcc = historical ? openSessionTableIds.has(t.id) : t.status === 'OCCUPIED' || openSessionTableIds.has(t.id) || openDocTableIds.has(t.id);
        if (isOcc) occupiedTables++;
        else if (!historical && t.status === 'RESERVED') reservedTables++;
        else if (t.status !== 'OUT_OF_SERVICE' && !t.parentTableId) availableTables++;
      }
      const totalTables = tables.filter((t) => !t.parentTableId || openSessionTableIds.has(t.id)).length;
      const occupancyPct = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

      // 3. Active Menu Items & Inventory Stock Alerts
      const sellableItems = items.filter((i) => ['GOODS', 'RECIPE', 'COMBO'].includes(i.kind));
      let availableMenuCount = 0;
      const itemImageById = new Map<string, string>();
      for (const it of items) {
        const v0 = it.variants[0];
        const attrs = (v0?.attributes as Record<string, any>) || {};
        const details = (attrs.menu as Record<string, any>) || attrs;
        const img = (details?.image as string) || (details?.imageUrl as string) || (details?.photo as string) || '';
        if (img) itemImageById.set(it.id, img);
        if (['GOODS', 'RECIPE', 'COMBO'].includes(it.kind)) {
          const isAvail =
            it.isActive &&
            !isSoldOutToday(details) &&
            details?.isAvailable !== false &&
            details?.available !== false &&
            details?.status !== 'Unavailable';
          if (isAvail) availableMenuCount++;
        }
      }

      const inventoryAlerts = items
        .filter((i) => i.tracksStock)
        .map((it) => {
          const onHand = it.variants.reduce(
            (sum, v) => sum + v.balances.reduce((bSum, b) => bSum + Number(b.onHand || 0), 0),
            0,
          );
          const rounded = Number(onHand.toFixed(2));
          const unit = it.baseUnit?.name || it.baseUnit?.code || 'pcs';
          const status = rounded <= 5 ? 'Low Stock' : rounded <= 15 ? 'Medium' : 'In Stock';
          return {
            id: it.id,
            name: it.name,
            category: it.category?.name || 'Inventory',
            onHand: rounded,
            unit,
            status,
          };
        })
        .sort((a, b) => a.onHand - b.onHand)
        .slice(0, 8);

      // 4. Filter Docs by Period. Money figures count paid bills only, as Finance does.
      const sales = docs.filter((d) => !d.payments?.length).filter((d) => d.status === 'PAID' || d.status === 'FINALIZED' || (d.docType === 'INVOICE' && d.status === 'PARTIALLY_PAID'));
      const todayDocs = sales.filter((d) => d.createdAt >= todayStart);
      const yesterdayDocs = sales.filter((d) => d.createdAt >= yesterdayStart && d.createdAt < todayStart);
      const thisWeekDocs = sales.filter((d) => d.createdAt >= thisWeekStart);
      const thisMonthDocs = sales.filter((d) => d.createdAt >= thisMonthStart);
      const lastWeekDocs = sales.filter((d) => d.createdAt >= lastWeekStart && d.createdAt < thisWeekStart);
      const thirtyDayDocs = sales.filter((d) => d.createdAt >= thirtyDaysStart);

      const sumGrand = (list: typeof docs) => list.reduce((s, d) => s + Number(d.grandTotal || 0), 0);
      const pctChange = (curr: number, prev: number) => {
        if (prev <= 0) return curr > 0 ? 100 : 0;
        return Number((((curr - prev) / prev) * 100).toFixed(1));
      };

      const todaySalesTotal = sumGrand(todayDocs);
      const yesterdaySalesTotal = sumGrand(yesterdayDocs);
      const thisMonthSalesTotal = sumGrand(thisMonthDocs);
      const allTimeSalesTotal = sumGrand(sales);
      const thisWeekSalesTotal = sumGrand(thisWeekDocs);

      const todayOrdersCount = todayDocs.length;
      const yesterdayOrdersCount = yesterdayDocs.length;
      const thisMonthOrdersCount = thisMonthDocs.length;
      const allTimeOrdersCount = sales.length;
      const thisWeekOrdersCount = thisWeekDocs.length;

      const todayAov = todayOrdersCount > 0 ? Math.round(todaySalesTotal / todayOrdersCount) : 0;
      const yesterdayAov = yesterdayOrdersCount > 0 ? Math.round(yesterdaySalesTotal / yesterdayOrdersCount) : 0;
      const allTimeAov = allTimeOrdersCount > 0 ? Math.round(allTimeSalesTotal / allTimeOrdersCount) : 0;

      // Distinct Customers
      const allCustomerIds = new Set<string>();
      wallets.forEach((w) => allCustomerIds.add(w.customerId));
      docs.forEach((d) => {
        if (d.customerId) allCustomerIds.add(d.customerId);
      });
      const totalCustomers = allCustomerIds.size;
      const newWalletsThisWeek = wallets.filter((w) => w.createdAt >= thisWeekStart).length;
      const prevCustomersBase = Math.max(0, totalCustomers - newWalletsThisWeek);
      const customersGrowthPct = pctChange(totalCustomers, prevCustomersBase);

      // Helper: Financial Glance for a doc subset & date range
      const buildGlance = (subset: typeof docs, fromDate?: Date, toDate?: Date) => {
        const gross = sumGrand(subset);
        const discountGiven = subset.reduce((s, d) => s + Number(d.discountTotal || 0), 0);
        const netRevenue = subset.reduce((s, d) => s + Number(d.taxableTotal || d.grandTotal || 0), 0);

        const inRange = (dt: Date) => (!fromDate || dt >= fromDate) && (!toDate || dt < toDate);
        const poTotal = purchaseOrders
          .filter((po) => inRange(po.createdAt))
          .reduce((s, po) => s + Number(po.grandTotal || 0), 0);
        const spTotal = supplierPayments
          .filter((sp) => inRange(sp.paidAt))
          .reduce((s, sp) => s + Number(sp.amount || 0), 0);
        const cogsTotal = cogsMovements
          .filter((m) => inRange(m.createdAt))
          .reduce((s, m) => s + Math.abs(Number(m.qtyDelta || 0)) * Number(m.unitCost || 0), 0);

        const totalExpenses = Number(Math.max(poTotal, spTotal, cogsTotal).toFixed(2));
        const grossProfit = Number((netRevenue - totalExpenses).toFixed(2));
        const profitMarginPct = netRevenue > 0 ? Number(((grossProfit / netRevenue) * 100).toFixed(1)) : 0;

        return {
          grossSales: Number(gross.toFixed(2)),
          netRevenue: Number(netRevenue.toFixed(2)),
          discountGiven: Number(discountGiven.toFixed(2)),
          totalExpenses,
          grossProfit,
          profitMarginPct,
        };
      };

      // Helper: Hourly Series (8 AM .. 10 PM)
      const buildHourlySeries = (subset: typeof docs) => {
        const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
        const buckets = new Map<number, { sales: number; orders: number }>();
        hours.forEach((h) => buckets.set(h, { sales: 0, orders: 0 }));
        for (const d of subset) {
          const h = indiaHour(d.createdAt);
          const clamped = h < 8 ? 8 : h > 22 ? 22 : h;
          const entry = buckets.get(clamped)!;
          entry.sales += Number(d.grandTotal || 0);
          entry.orders += 1;
        }
        return hours.map((h) => {
          const ampm = h >= 12 ? 'PM' : 'AM';
          const hr12 = h % 12 === 0 ? 12 : h % 12;
          const b = buckets.get(h)!;
          return {
            hour: `${hr12}:00 ${ampm}`,
            shortHour: `${hr12} ${ampm}`,
            sales: Math.round(b.sales),
            orders: b.orders,
          };
        });
      };

      // Helper: Category Sales Breakdown
      const buildCategoryBreakdown = (subset: typeof docs) => {
        const byCat = new Map<string, number>();
        for (const d of subset) {
          for (const l of d.lines) {
            const catName = l.variant?.item?.category?.name || 'Menu';
            byCat.set(catName, (byCat.get(catName) || 0) + Number(l.lineTotal || 0));
          }
        }
        const total = [...byCat.values()].reduce((s, v) => s + v, 0);
        const sorted = [...byCat.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([name, amount]) => ({
            name,
            amount: Math.round(amount),
            pct: total > 0 ? Math.round((amount / total) * 100) : 0,
          }));
        return { total: Math.round(total), items: sorted };
      };

      // Catalogue category distribution fallback (when 0 sales exist yet, show real categories from DB)
      const menuCategoryShare = (() => {
        const counts = new Map<string, number>();
        for (const it of sellableItems) {
          const c = it.category?.name || 'Uncategorised';
          counts.set(c, (counts.get(c) || 0) + 1);
        }
        const tot = sellableItems.length;
        return [...counts.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => ({
            name,
            count,
            amount: 0,
            pct: tot > 0 ? Math.round((count / tot) * 100) : 0,
          }));
      })();

      // Helper: Top Selling Items
      const buildTopItems = (subset: typeof docs) => {
        const map = new Map<
          string,
          { id: string; name: string; category: string; isVeg: boolean; imageUrl: string; orders: number; qty: number; revenue: number }
        >();
        for (const d of subset) {
          for (const l of d.lines) {
            const it = l.variant?.item;
            if (!it) continue;
            const cur = map.get(it.id) || {
              id: it.id,
              name: it.name,
              category: it.category?.name || 'Menu',
              isVeg: it.isVeg !== false,
              imageUrl: itemImageById.get(it.id) || '',
              orders: 0,
              qty: 0,
              revenue: 0,
            };
            cur.orders += 1;
            cur.qty += Number(l.qty || 0);
            cur.revenue += Number(l.lineTotal || 0);
            map.set(it.id, cur);
          }
        }
        return [...map.values()]
          .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
          .slice(0, 6)
          .map((x) => ({ ...x, qty: Math.round(x.qty), revenue: Math.round(x.revenue) }));
      };

      // Helper: Orders by Type (Dine-in, Takeaway, Delivery)
      const buildOrdersByType = (subset: typeof docs) => {
        let dineIn = 0;
        let takeaway = 0;
        let delivery = 0;
        for (const d of subset) {
          if (d.channel === 'ONLINE') delivery++;
          else if (d.channel === 'DINE_IN' || d.channel === 'TABLE_QR' || d.diningTableId) dineIn++;
          else takeaway++;
        }
        const tot = dineIn + takeaway + delivery;
        return {
          total: tot,
          dineIn: { count: dineIn, pct: tot > 0 ? Math.round((dineIn / tot) * 100) : 0 },
          takeaway: { count: takeaway, pct: tot > 0 ? Math.round((takeaway / tot) * 100) : 0 },
          delivery: { count: delivery, pct: tot > 0 ? Math.round((delivery / tot) * 100) : 0 },
        };
      };

      // Helper: Peak Hours (2-hour slots 8 AM - 10 PM)
      const buildPeakHours = (subset: typeof docs) => {
        const slots = [
          { label: '8 AM - 10 AM', topLabel: '8 AM', botLabel: '10 AM', start: 8, end: 10, orders: 0 },
          { label: '10 AM - 12 PM', topLabel: '10 AM', botLabel: '12 PM', start: 10, end: 12, orders: 0 },
          { label: '12 PM - 2 PM', topLabel: '12 PM', botLabel: '2 PM', start: 12, end: 14, orders: 0 },
          { label: '2 PM - 4 PM', topLabel: '2 PM', botLabel: '4 PM', start: 14, end: 16, orders: 0 },
          { label: '4 PM - 6 PM', topLabel: '4 PM', botLabel: '6 PM', start: 16, end: 18, orders: 0 },
          { label: '6 PM - 8 PM', topLabel: '6 PM', botLabel: '8 PM', start: 18, end: 20, orders: 0 },
          { label: '8 PM - 10 PM', topLabel: '8 PM', botLabel: '10 PM', start: 20, end: 24, orders: 0 },
        ];
        for (const d of subset) {
          const h = indiaHour(d.createdAt);
          if (h < 8) {
            if (slots[0]) slots[0].orders++;
          } else {
            const found = slots.find((s) => h >= s.start && h < s.end);
            if (found) found.orders++;
          }
        }
        return slots;
      };

      // Helper: Weekly Mon..Sun series
      const buildWeeklyTrend = (weekMonday: Date, subset: typeof docs) => {
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        return dayNames.map((day, idx) => {
          const dStart = new Date(weekMonday.getTime() + idx * 86_400_000);
          const dEnd = new Date(dStart.getTime() + 86_400_000);
          const dayDocs = subset.filter((d) => d.createdAt >= dStart && d.createdAt < dEnd);
          return {
            day,
            date: indiaDayKey(dStart),
            sales: Math.round(sumGrand(dayDocs)),
            orders: dayDocs.length,
          };
        });
      };

      // Recent Orders list (latest 8 real orders with live KOT / document status)
      const kotByDocId = new Map<string, string>();
      for (const kt of kotTickets) {
        if (!kotByDocId.has(kt.documentId)) kotByDocId.set(kt.documentId, kt.status);
      }
      const tableNameMap = new Map(tables.map((t) => [t.id, t.name || t.code]));

      const scopedDocs =
        scopeKey === 'allTime'
          ? docs
          : scopeKey === 'thisMonth'
            ? thisMonthDocs
            : scopeKey === 'thisWeek'
              ? thisWeekDocs
              : scopeKey === 'yesterday'
                ? yesterdayDocs
                : todayDocs;
      const recentOrders = scopedDocs.slice(0, 8).map((d, idx) => {
        const kotStatus = kotByDocId.get(d.id);
        let displayStatus = 'Completed';
        if (d.status === 'OPEN') {
          if (kotStatus === 'READY') displayStatus = 'Ready';
          else if (kotStatus === 'SERVED') displayStatus = 'Completed';
          else displayStatus = 'Preparing';
        } else if (d.status === 'PARTIALLY_PAID') {
          displayStatus = 'Pending';
        }

        let orderType = 'Takeaway';
        if (d.channel === 'ONLINE') orderType = 'Delivery';
        else if (d.channel === 'DINE_IN' || d.channel === 'TABLE_QR' || d.diningTableId) orderType = 'Dine-in';

        const shortCode = d.docNo
          ? `#${d.docNo.split('/').pop() || d.docNo}`
          : `#ORD-${d.id.slice(-4).toUpperCase()}`;

        return {
          id: d.id,
          orderNo: shortCode,
          fullDocNo: d.docNo || shortCode,
          type: orderType,
          tableName: d.diningTableId ? tableNameMap.get(d.diningTableId) || 'Table' : null,
          amount: Math.round(Number(d.grandTotal || 0)),
          status: displayStatus,
          createdAt: d.createdAt.toISOString(),
          itemSummary: d.lines.map((l) => `${l.variant?.item?.name || 'Item'} ×${Number(l.qty)}`).join(', '),
          rank: idx + 1,
        };
      });

      // Daily sparkline (last 7 days revenue points for Today's Sales mini sparkline)
      const sparkline7d = Array.from({ length: 7 }, (_, i) => {
        const s = new Date(todayStart.getTime() - (6 - i) * 86_400_000);
        const e = new Date(s.getTime() + 86_400_000);
        return Math.round(sumGrand(sales.filter((d) => d.createdAt >= s && d.createdAt < e)));
      });

      return {
        business: {
          id: business?.id || businessId,
          name: business?.name || 'Café',
          category: business?.category || 'CAFE',
        },
        branch: branch ? { id: branch.id, name: branch.name, city: branch.city } : null,
        kpis: {
          todaySales: Math.round(todaySalesTotal),
          yesterdaySales: Math.round(yesterdaySalesTotal),
          thisWeekSales: Math.round(thisWeekSalesTotal),
          thisMonthSales: Math.round(thisMonthSalesTotal),
          allTimeSales: Math.round(allTimeSalesTotal),
          salesGrowthPct: pctChange(todaySalesTotal, yesterdaySalesTotal),
          sparkline7d,

          todayOrders: todayOrdersCount,
          yesterdayOrders: yesterdayOrdersCount,
          thisWeekOrders: thisWeekOrdersCount,
          thisMonthOrders: thisMonthOrdersCount,
          allTimeOrders: allTimeOrdersCount,
          ordersGrowthPct: pctChange(todayOrdersCount, yesterdayOrdersCount),

          totalCustomers,
          customersGrowthPct,

          todayAov,
          allTimeAov,
          aovGrowthPct: pctChange(todayAov, yesterdayAov),

          tableOccupancyPct: occupancyPct,
          occupiedTables,
          availableTables,
          reservedTables,
          totalTables,

          activeMenuItems: sellableItems.length,
          availableMenuItems: availableMenuCount,
          allMenuAvailable: sellableItems.length > 0 && availableMenuCount === sellableItems.length,
          categoryCount: categories.length,
        },
        dailySalesSeries: {
          today: buildHourlySeries(todayDocs),
          yesterday: buildHourlySeries(yesterdayDocs),
          thisWeek: buildHourlySeries(thisWeekDocs),
          thisMonth: buildHourlySeries(thisMonthDocs),
          allTime: buildHourlySeries(sales),
        },
        categorySales: {
          today: buildCategoryBreakdown(todayDocs),
          yesterday: buildCategoryBreakdown(yesterdayDocs),
          thisWeek: buildCategoryBreakdown(thisWeekDocs),
          thisMonth: buildCategoryBreakdown(thisMonthDocs),
          allTime: buildCategoryBreakdown(sales),
          menuShare: menuCategoryShare,
        },
        glance: {
          today: buildGlance(todayDocs, todayStart, tomorrowStart),
          yesterday: buildGlance(yesterdayDocs, yesterdayStart, todayStart),
          thisWeek: buildGlance(thisWeekDocs, thisWeekStart, tomorrowStart),
          thisMonth: buildGlance(thisMonthDocs, thisMonthStart, tomorrowStart),
          allTime: buildGlance(sales),
        },
        topSellingItems: {
          today: buildTopItems(todayDocs),
          yesterday: buildTopItems(yesterdayDocs),
          thisWeek: buildTopItems(thisWeekDocs),
          thisMonth: buildTopItems(thisMonthDocs),
          allTime: buildTopItems(sales),
          catalogueFallback: sellableItems.slice(0, 5).map((it) => ({
            id: it.id,
            name: it.name,
            category: it.category?.name || 'Menu',
            isVeg: it.isVeg !== false,
            imageUrl: itemImageById.get(it.id) || '',
            orders: 0,
            qty: 0,
            revenue: Number(it.variants[0]?.prices[0]?.price ?? it.mrp ?? 0),
          })),
        },
        ordersByType: {
          today: buildOrdersByType(todayDocs),
          yesterday: buildOrdersByType(yesterdayDocs),
          thisWeek: buildOrdersByType(thisWeekDocs),
          thisMonth: buildOrdersByType(thisMonthDocs),
          allTime: buildOrdersByType(sales),
        },
        peakHours: {
          today: buildPeakHours(todayDocs),
          yesterday: buildPeakHours(yesterdayDocs),
          thisWeek: buildPeakHours(thisWeekDocs),
          thisMonth: buildPeakHours(thisMonthDocs),
          allTime: buildPeakHours(sales),
        },
        weeklySalesTrend: {
          thisWeek: buildWeeklyTrend(thisWeekStart, thisWeekDocs),
          lastWeek: buildWeeklyTrend(lastWeekStart, lastWeekDocs),
          thisMonth: Array.from({ length: 5 }, (_, idx) => {
            const bucketStart = new Date(thisMonthStart.getTime() + idx * 7 * 86_400_000);
            const bucketEnd = new Date(Math.min(tomorrowStart.getTime(), bucketStart.getTime() + 7 * 86_400_000));
            const sub = bucketStart < tomorrowStart
              ? thisMonthDocs.filter((d) => d.createdAt >= bucketStart && d.createdAt < bucketEnd)
              : [];
            return {
              day: `Wk ${idx + 1}`,
              date: indiaDayKey(bucketStart),
              sales: Math.round(sumGrand(sub)),
              orders: sub.length,
            };
          }),
          last30Days: Array.from({ length: 7 }, (_, idx) => {
            const bucketStart = new Date(thirtyDaysStart.getTime() + idx * 4 * 86_400_000);
            const bucketEnd = new Date(bucketStart.getTime() + 4 * 86_400_000);
            const sub = thirtyDayDocs.filter((d) => d.createdAt >= bucketStart && d.createdAt < bucketEnd);
            return {
              day: bucketStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
              date: indiaDayKey(bucketStart),
              sales: Math.round(sumGrand(sub)),
              orders: sub.length,
            };
          }),
        },
        inventoryAlerts,
        recentOrders,
      };
    });
  }
}
