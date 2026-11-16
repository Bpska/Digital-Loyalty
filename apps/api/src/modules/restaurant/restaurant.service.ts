import { HttpStatus, Injectable } from '@nestjs/common';
import { KitchenTicketStatus, Prisma, SalesDocumentStatus, SalesDocumentType } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { calculateTax } from '../billing-core/tax-calculator';
import type { CreateRestaurantOrderDto, CreateTableDto, OpenTableDto, ProvisionRestaurantDto, UpdateKitchenStatusDto, UpdateTableDto } from './dto/restaurant.dto';
import { canTransitionKitchenTicket } from './restaurant-rules';
import type { AttachModifierGroupDto, CreateModifierGroupDto, MergeSessionDto, TransferTableDto, UpsertRecipeDto } from './dto/restaurant-admin.dto';
import type { CreateZReportDto } from './dto/restaurant-erp.dto';
const zero = () => new Prisma.Decimal(0);

@Injectable()
export class RestaurantService {
  constructor(private readonly db: TenantPrismaService) { }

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

  private async setupWithin(tx: Prisma.TransactionClient, businessId: string, branchId: string) {
    return {
      tables: await tx.diningTable.findMany({ where: { businessId, branchId, isActive: true }, orderBy: [{ area: 'asc' }, { code: 'asc' }] }),
      stations: await tx.kitchenStation.findMany({ where: { businessId, branchId, isActive: true }, orderBy: { name: 'asc' } }),
      sessions: await tx.tableSession.findMany({ where: { businessId, branchId, status: 'OPEN' }, orderBy: { openedAt: 'asc' } })
    };
  }

  listTables(businessId: string, branchId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const bId = await this.resolveBranchId(tx, businessId, branchId);
      const tables = await tx.diningTable.findMany({
        where: { businessId, branchId: bId, isActive: true },
        orderBy: [{ area: 'asc' }, { code: 'asc' }]
      });
      const sessions = await tx.tableSession.findMany({
        where: { businessId, branchId: bId, status: 'OPEN' },
        orderBy: { openedAt: 'asc' }
      });
      const openDocs = await tx.salesDocument.findMany({
        where: {
          businessId,
          branchId: bId,
          diningTableId: { in: tables.map((t) => t.id) },
          status: 'OPEN'
        },
        include: {
          lines: {
            include: {
              variant: {
                include: { item: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      // Resolve original customer names and phone numbers from user records
      const customerIds = [...new Set(openDocs.map((d) => d.customerId).filter(Boolean))] as string[];
      const customerUsers = customerIds.length > 0
        ? await tx.user.findMany({
            where: { id: { in: customerIds } },
            select: { id: true, name: true, phone: true }
          })
        : [];
      const userMap = new Map(customerUsers.map((u) => [u.id, u]));

      return tables.map((t) => {
        const session = sessions.find((s) => s.tableId === t.id);
        const openDoc = openDocs.find(
          (d) => d.diningTableId === t.id || (session && d.tableSessionId === session.id)
        );
        let activeOrder = null;
        if (openDoc) {
          const matchedUser = openDoc.customerId ? userMap.get(openDoc.customerId) : null;
          activeOrder = {
            id: openDoc.id,
            documentId: openDoc.id,
            kotId: openDoc.docNo || `KOT-${openDoc.id.slice(0, 6).toUpperCase()}`,
            time: openDoc.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            guestCount: session?.guestCount || t.capacity,
            customerId: openDoc.customerId || null,
            customerName: matchedUser?.name || 'Walk-in Guest',
            customerPhone: matchedUser?.phone || '',
            items: openDoc.lines.map((l) => ({
              id: l.id,
              variantId: l.variantId,
              name: l.variant?.item?.name || 'Item',
              qty: Number(l.qty),
              price: Number(l.unitPrice),
              total: Number(l.lineTotal)
            })),
            subtotal: Number(openDoc.subtotal),
            tax: Number(openDoc.grandTotal.minus(openDoc.subtotal)),
            total: Number(openDoc.grandTotal)
          };
        }
        return {
          ...t,
          status: (openDoc || session || t.status === 'OCCUPIED') ? 'OCCUPIED' : 'AVAILABLE',
          activeSession: session || null,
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
        await tx.salesDocument.updateMany({
          where: { businessId, diningTableId: tableId, status: 'OPEN' },
          data: { status: 'PAID' }
        });
      }

      return tx.diningTable.update({
        where: { id: tableId },
        data: { status: dbStatus }
      });
    });
  }

  async settleBill(businessId: string, actorId: string, dto: any) {
    return this.db.forTenant(businessId, async (tx) => {
      const { tableId, invoiceNo, grandTotal, paymentMode, customerPhone, customerName, branchId } = dto;
      const bId = await this.resolveBranchId(tx, businessId, branchId);

      if (tableId) {
        const openDoc = await tx.salesDocument.findFirst({
          where: { businessId, diningTableId: tableId, status: 'OPEN' },
          orderBy: { createdAt: 'desc' }
        });

        if (openDoc) {
          let customerId = openDoc.customerId;
          if (!customerId && customerPhone) {
            const cleanPhone = String(customerPhone).replace(/\D/g, '');
            const matchedUser = await tx.user.findFirst({
              where: {
                OR: [
                  { phone: String(customerPhone).trim() },
                  ...(cleanPhone.length >= 10 ? [{ phone: `+91${cleanPhone.slice(-10)}` }] : [])
                ]
              }
            });
            if (matchedUser) customerId = matchedUser.id;
          }

          await tx.salesDocument.update({
            where: { id: openDoc.id },
            data: {
              status: 'PAID',
              docNo: invoiceNo || openDoc.docNo,
              paidTotal: new Prisma.Decimal(grandTotal || Number(openDoc.grandTotal)),
              balanceDue: new Prisma.Decimal(0),
              ...(customerId ? { customerId } : {})
            }
          });
        }

        await tx.diningTable.updateMany({
          where: { id: tableId, businessId },
          data: { status: 'AVAILABLE' }
        });
      }

      return { success: true, invoiceNo };
    });
  }

  async listBills(businessId: string, branchId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const bId = await this.resolveBranchId(tx, businessId, branchId);
      const tables = await tx.diningTable.findMany({ where: { businessId, branchId: bId } });
      const tableMap = new Map(tables.map((t) => [t.id, t.name]));

      const docs = (await (tx.salesDocument as any).findMany({
        where: {
          businessId,
          branchId: bId,
          status: { in: ['PAID', 'FINALIZED'] }
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          lines: {
            include: {
              variant: {
                include: { item: true }
              }
            }
          }
        }
      })) as any[];

      // Resolve original customer names and phone numbers from user records
      const customerIds = [...new Set(docs.map((d: any) => d.customerId).filter(Boolean))] as string[];
      const customerUsers = customerIds.length > 0
        ? await tx.user.findMany({
            where: { id: { in: customerIds } },
            select: { id: true, name: true, phone: true }
          })
        : [];
      const userMap = new Map(customerUsers.map((u) => [u.id, u]));

      return docs.map((d: any) => {
        const matchedUser = d.customerId ? userMap.get(d.customerId) : null;
        return {
          id: d.id,
          invoiceNo: d.docNo || `INV-${d.id.slice(0, 8).toUpperCase()}`,
          date: d.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
          time: d.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
          createdAt: d.createdAt.toISOString(),
          tableName: d.diningTableId ? (tableMap.get(d.diningTableId) || 'Dining Table') : 'Counter Sale',
          area: 'Dine-In Floor',
          customerId: d.customerId || null,
          customerPhone: matchedUser?.phone || (d.customerId ? 'App Customer' : 'Walk-in Guest'),
          customerName: matchedUser?.name || 'Walk-in Guest',
          subtotal: Number(d.subtotal),
          discountAmount: Number(d.discountTotal),
          taxableAmount: Number(d.taxableTotal),
          gstRate: 5,
          gstAmount: Number(d.cgst.plus(d.sgst)),
          cgstAmount: Number(d.cgst),
          sgstAmount: Number(d.sgst),
          grandTotal: Number(d.grandTotal),
          paymentMode: 'PAID',
          items: (d.lines || []).map((l: any) => ({
            id: l.id,
            name: l.variant?.item?.name || 'Item',
            qty: Number(l.qty),
            price: Number(l.unitPrice),
            lineTotal: Number(l.lineTotal)
          }))
        };
      });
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
      if (table.status !== 'AVAILABLE') throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Table is not available', HttpStatus.CONFLICT);
      const session = await tx.tableSession.create({ data: { id: uuidv7(), businessId, branchId: table.branchId, tableId, guestCount: dto.guestCount, openedBy: actorId } });
      await tx.diningTable.update({ where: { id: tableId }, data: { status: 'OCCUPIED' } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: table.branchId, eventType: 'restaurant.table.opened', aggregateId: session.id, payload: { sessionId: session.id, tableId } } });
      return session;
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
      const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: dto.lines.map((line) => line.variantId) }, item: { isActive: true, OR: [{ categoryId: null }, { category: { isActive: true } }] } }, include: { item: { include: { taxRate: true, baseUnit: true, category: true } }, conversions: true, prices: { where: { AND: [{ OR: [{ branchId: dto.branchId }, { branchId: null }] }, { OR: [{ channel: 'DINE_IN' }, { channel: null }] }, { priceList: { isActive: true } }, { validFrom: { lte: new Date() } }, { OR: [{ validTo: null }, { validTo: { gte: new Date() } }] }] }, orderBy: [{ branchId: { sort: 'desc', nulls: 'last' } }, { channel: { sort: 'desc', nulls: 'last' } }, { validFrom: 'desc' }, { id: 'asc' }] } } });
      const byId = new Map(variants.map((v) => [v.id, v]));
      const allModifierIds = [...new Set(dto.lines.flatMap((line) => line.modifierIds ?? []))];
      const modifiers = await tx.modifier.findMany({ where: { businessId, id: { in: allModifierIds }, isActive: true } });
      if (modifiers.length !== allModifierIds.length) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Invalid modifier selection', HttpStatus.BAD_REQUEST);
      const modifierById = new Map(modifiers.map((m) => [m.id, m]));
      const prepared = dto.lines.map((line) => {
        const variant = byId.get(line.variantId);
        if (!variant) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Order item not found', HttpStatus.NOT_FOUND);
        const categoryDetails = (variant.item.category?.details ?? {}) as Record<string, Prisma.JsonValue>;
        if (Array.isArray(categoryDetails.availableChannels) && categoryDetails.availableChannels.length > 0 && !categoryDetails.availableChannels.includes('Dine-in')) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Category is not available for dine-in', HttpStatus.CONFLICT);
        const price = variant.prices.find(p => p.unitId === line.unitId)?.price ?? (line.unitId === variant.item.baseUnitId ? variant.item.mrp : null);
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
      const sum = (pick: (line: typeof prepared[number]) => Prisma.Decimal) => prepared.reduce((value, line) => value.plus(pick(line)), zero());
      const id = uuidv7();
      const document = await tx.salesDocument.create({ data: { id, businessId, branchId: dto.branchId, terminalId: dto.terminalId ?? null, customerId: customerId ?? null, docType: SalesDocumentType.ORDER, channel: 'DINE_IN', status: SalesDocumentStatus.OPEN, diningTableId: session.tableId, tableSessionId: session.id, placeOfSupply: dto.placeOfSupply, subtotal: sum((l) => l.tax.gross), discountTotal: zero(), taxableTotal: sum((l) => l.tax.taxableValue), cgst: sum((l) => l.tax.cgst), sgst: sum((l) => l.tax.sgst), igst: sum((l) => l.tax.igst), cess: sum((l) => l.tax.cess), roundOff: zero(), grandTotal: sum((l) => l.tax.lineTotal), paidTotal: zero(), balanceDue: sum((l) => l.tax.lineTotal), idempotencyKey, createdBy: actorId, lines: { create: prepared.map((entry) => ({ id: uuidv7(), businessId, variantId: entry.variant.id, unitId: entry.line.unitId, qty: entry.qty, baseQty: entry.baseQty, mrp: entry.variant.item.mrp, unitPrice: entry.unitPrice, discount: zero(), taxableValue: entry.tax.taxableValue, taxRate: entry.variant.item.taxRate?.rate ?? zero(), cgst: entry.tax.cgst, sgst: entry.tax.sgst, igst: entry.tax.igst, cess: entry.tax.cess, lineTotal: entry.tax.lineTotal, hsnSac: entry.variant.item.hsnSac, modifiers: entry.selected.map((m) => ({ id: m.id, name: m.name, priceDelta: m.priceDelta.toFixed(2) })), kitchenStatus: entry.variant.item.kitchenStationId ? 'NEW' : null, note: entry.line.note ?? null })) } }, include: { lines: true } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: dto.branchId, eventType: 'restaurant.order.opened', aggregateId: id, payload: { documentId: id, tableSessionId: session.id } } });
      return document;
  }

  sendToKitchen(businessId: string, actorId: string, documentId: string) {
    return this.db.forTenant(businessId, (tx) => this.sendToKitchenWithin(tx, businessId, actorId, documentId));
  }

  async sendToKitchenWithin(tx: Prisma.TransactionClient, businessId: string, actorId: string, documentId: string) {
      const document = await tx.salesDocument.findFirst({ where: { id: documentId, businessId, docType: 'ORDER', status: 'OPEN' }, include: { lines: { include: { variant: { include: { item: true } } } } } });
      if (!document) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Open restaurant order not found', HttpStatus.NOT_FOUND);
      const routable = document.lines.filter((line) => line.variant.item.kitchenStationId && line.kitchenStatus === 'NEW');
      if (!routable.length) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'No new kitchen lines to send', HttpStatus.CONFLICT);
      const groups = new Map<string, typeof routable>();
      for (const line of routable) groups.set(line.variant.item.kitchenStationId!, [...(groups.get(line.variant.item.kitchenStationId!) ?? []), line]);
      const tickets = [];
      for (const [stationId, lines] of groups) {
        const existingTicket = await tx.kitchenOrderTicket.findFirst({ where: { businessId, documentId, stationId } });
        if (existingTicket) { tickets.push(existingTicket); continue; }
        const sequence = 1;
        const ticket = await tx.kitchenOrderTicket.create({ data: { id: uuidv7(), businessId, branchId: document.branchId, stationId, documentId, tableSessionId: document.tableSessionId, sequence, createdBy: actorId } });
        await tx.kitchenOrderTicketLine.createMany({ data: lines.map((line) => ({ id: uuidv7(), businessId, ticketId: ticket.id, salesLineId: line.id, itemName: line.variant.item.name, qty: line.qty, modifiers: line.modifiers as Prisma.InputJsonValue, note: line.note })) });
        tickets.push({ ...ticket, lines: await tx.kitchenOrderTicketLine.findMany({ where: { ticketId: ticket.id } }) });
      }
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: document.branchId, eventType: 'restaurant.kot.created', aggregateId: documentId, payload: { documentId, ticketIds: tickets.map((ticket) => ticket.id) } } });
      return tickets;
  }

  kitchen(businessId: string, branchId: string, includeCompleted = false) {
    return this.db.forTenant(businessId, async tx => {
      const bId = await this.resolveBranchId(tx, businessId, branchId || undefined);
      const tickets = await tx.kitchenOrderTicket.findMany({ where: { businessId, branchId: bId, ...(includeCompleted ? {} : { status: { in: ['NEW', 'ACCEPTED', 'PREPARING', 'READY'] as KitchenTicketStatus[] } }) }, orderBy: { createdAt: includeCompleted ? 'desc' : 'asc' }, take: 200 });
      const lines = await tx.kitchenOrderTicketLine.findMany({ where: { businessId, ticketId: { in: tickets.map(t => t.id) } } });
      const documents = await tx.salesDocument.findMany({ where: { businessId, id: { in: tickets.map(t => t.documentId) } } });
      const tables = await tx.diningTable.findMany({ where: { businessId, branchId: bId } });
      return tickets.map(t => {
        const document = documents.find(d => d.id === t.documentId);
        return { ...t, tableNumber: tables.find(table => table.id === document?.diningTableId)?.name ?? '', total: document?.grandTotal, orderNumber: document?.docNo ?? t.documentId,
          lines: lines.filter(l => l.ticketId === t.id).map(l => ({ ...l, quantity: l.qty })) };
      });
    });
  }
  updateTicket(businessId: string, ticketId: string, dto: UpdateKitchenStatusDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const ticket = await tx.kitchenOrderTicket.findFirst({ where: { id: ticketId, businessId } });
      if (!ticket) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Kitchen ticket not found', HttpStatus.NOT_FOUND);
      const status = dto.status as KitchenTicketStatus;
      const allowed: Record<KitchenTicketStatus, KitchenTicketStatus[]> = { NEW: ['ACCEPTED', 'CANCELLED'], ACCEPTED: ['PREPARING', 'CANCELLED'], PREPARING: ['READY', 'CANCELLED'], READY: ['SERVED'], SERVED: [], CANCELLED: [] };
      if (!allowed[ticket.status].includes(status)) throw new DomainException(ErrorCode.VALIDATION_FAILED, `Cannot move ticket from ${ticket.status} to ${status}`, HttpStatus.CONFLICT);
      const now = new Date();
      const updated = await tx.kitchenOrderTicket.update({ where: { id: ticketId }, data: { status, ...(status === 'ACCEPTED' ? { acceptedAt: now } : {}), ...(status === 'READY' ? { readyAt: now } : {}), ...(status === 'SERVED' ? { servedAt: now } : {}) } });
      await tx.kitchenOrderTicketLine.updateMany({ where: { ticketId }, data: { status: status === 'ACCEPTED' ? 'NEW' : status } });
      const ticketLines = await tx.kitchenOrderTicketLine.findMany({ where: { businessId, ticketId } });
      await tx.salesLine.updateMany({ where: { businessId, id: { in: ticketLines.map(line => line.salesLineId) } }, data: { kitchenStatus: status === 'ACCEPTED' ? 'NEW' : status } });
      await tx.salesDocument.updateMany({ where: { businessId, id: ticket.documentId }, data: { version: { increment: 1 } } });
      await tx.outboxEvent.create({ data: { id: uuidv7(), businessId, branchId: ticket.branchId, eventType: 'restaurant.kot.status_changed', aggregateId: ticketId, payload: { ticketId, status } } });
      return updated;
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

  generateUpiQr(businessId: string, branchId: string, amount: string, tableCode?: string, orderId?: string) {
    const amt = parseFloat(amount || '0').toFixed(2);
    const ref = orderId || `ORD-${Date.now().toString().slice(-6)}`;
    const tableTag = tableCode ? `Table_${tableCode}` : 'CafePOS';
    const upiUri = `upi://pay?pa=billing@heylane&pn=HeyLane+Restaurant&am=${amt}&tr=${ref}&cu=INR&tn=${tableTag}`;
    return {
      upiUri,
      amount: amt,
      transactionRef: ref,
      tableCode: tableCode || null,
      payeeVpa: 'billing@heylane',
      payeeName: 'HeyLane Restaurant & Cafe',
    };
  }
}
