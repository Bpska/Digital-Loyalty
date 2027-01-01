import { HttpStatus, Injectable } from '@nestjs/common';
import { GoodsReceiptStatus, PaymentMethod, Prisma, PurchaseOrderStatus, StockMovementType } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateGoodsReceiptDto } from './dto/create-goods-receipt.dto';
import type { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import type { CreateSupplierDto } from './dto/create-supplier.dto';
import type { RecordSupplierPaymentDto } from './dto/record-supplier-payment.dto';
import type { UpdatePurchaseOrderStatusDto } from './dto/update-purchase-order-status.dto';
import type { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly tenantDb: TenantPrismaService) {}

  // ==========================================
  // 1. SUPPLIERS MASTER
  // ==========================================

  async listSuppliers(businessId: string, search?: string, category?: string, isActive = true) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const suppliers = await tx.supplier.findMany({
        where: {
          businessId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(search ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
              { gstin: { contains: search, mode: 'insensitive' } },
              { contactName: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          } : {}),
        },
        orderBy: [{ name: 'asc' }],
      });

      // Calculate payables and order summaries for each supplier
      const supplierIds = suppliers.map((s) => s.id);
      if (supplierIds.length === 0) return [];

      const [payments, pos, bills] = await Promise.all([
        tx.supplierPayment.findMany({
          where: { businessId, supplierId: { in: supplierIds } },
          select: { supplierId: true, amount: true },
        }),
        tx.purchaseOrder.findMany({
          where: { businessId, supplierId: { in: supplierIds } },
          select: { supplierId: true, grandTotal: true, status: true },
        }),
        tx.purchaseBill.findMany({
          where: { businessId, supplierId: { in: supplierIds } },
          select: { supplierId: true, grandTotal: true, paidTotal: true, balanceDue: true, status: true },
        }),
      ]);

      const paymentMap = new Map<string, number>();
      for (const p of payments) {
        paymentMap.set(p.supplierId, (paymentMap.get(p.supplierId) || 0) + Number(p.amount));
      }

      const poMap = new Map<string, { totalSpend: number; count: number }>();
      for (const po of pos) {
        const cur = poMap.get(po.supplierId) || { totalSpend: 0, count: 0 };
        cur.totalSpend += Number(po.grandTotal);
        cur.count += 1;
        poMap.set(po.supplierId, cur);
      }

      const billMap = new Map<string, { totalBilled: number; outstanding: number; overdueCount: number }>();
      for (const b of bills) {
        const cur = billMap.get(b.supplierId) || { totalBilled: 0, outstanding: 0, overdueCount: 0 };
        cur.totalBilled += Number(b.grandTotal);
        const due = Number(b.balanceDue || (Number(b.grandTotal) - Number(b.paidTotal || 0)));
        cur.outstanding += Math.max(0, due);
        if (due > 0) cur.overdueCount += 1;
        billMap.set(b.supplierId, cur);
      }

      return suppliers.map((s) => {
        const poInfo = poMap.get(s.id) || { totalSpend: 0, count: 0 };
        const bInfo = billMap.get(s.id) || { totalBilled: 0, outstanding: 0, overdueCount: 0 };
        const paid = paymentMap.get(s.id) || 0;
        const addr = (s.address as any) || {};
        const openingBalance = Math.max(0, Number(addr.openingBalance) || 0);
        const operationalBalance = bInfo.outstanding > 0 ? bInfo.outstanding : poInfo.totalSpend;
        const totalOutstanding = Math.max(0, openingBalance + operationalBalance - paid);
        return {
          id: s.id,
          name: s.name,
          code: s.code,
          gstin: s.gstin || '',
          stateCode: s.stateCode || '',
          drugLicense: s.drugLicenceNo || '',
          contactPerson: s.contactName || '',
          phone: s.phone || '',
          email: s.email || '',
          hub: addr.city ? `${addr.city} Distribution Hub` : 'Main Distribution Center',
          category: (s.address as any)?.category || category || 'General',
          creditTerms: s.paymentTermsDays ? `Net ${s.paymentTermsDays} Days` : 'Immediate',
          creditTermsDays: s.paymentTermsDays,
          creditLimit: 250000,
          outstandingBalance: totalOutstanding,
          openingBalance,
          overdueAmount: bInfo.overdueCount > 0 ? totalOutstanding : 0,
          totalSpendYear: poInfo.totalSpend,
          purchaseOrderCount: poInfo.count,
          status: s.isActive ? 'ACTIVE' : 'INACTIVE',
          bankDetails: addr.bankDetails || {
            bankName: 'HDFC Bank',
            accNo: '502000000000',
            ifsc: 'HDFC0000001',
          },
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
        };
      });
    });
  }

  async createSupplier(businessId: string, dto: CreateSupplierDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const code = (dto.code?.trim() || `SUP-${Date.now().toString().slice(-5)}`).toUpperCase();

      const existing = await tx.supplier.findFirst({
        where: { businessId, OR: [{ code }, ...(dto.name ? [{ name: dto.name.trim() }] : [])] },
      });
      if (existing) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, `Supplier with name or code '${code}' already exists`, HttpStatus.BAD_REQUEST);
      }

      const id = randomUUID();
      const addressJson = {
        ...(dto.address || {}),
        category: dto.category || 'General',
      };

      const supplier = await tx.supplier.create({
        data: {
          id,
          businessId,
          name: dto.name.trim(),
          code,
          gstin: dto.gstin?.trim() || null,
          stateCode: dto.stateCode?.trim() || null,
          drugLicenceNo: dto.drugLicenceNo?.trim() || null,
          contactName: dto.contactName?.trim() || null,
          phone: dto.phone?.trim() || null,
          email: dto.email?.trim() || null,
          address: addressJson,
          paymentTermsDays: dto.paymentTermsDays ?? 30,
          isActive: dto.isActive ?? true,
        },
      });

      return supplier;
    });
  }

  async getSupplier(businessId: string, supplierId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const supplier = await tx.supplier.findFirst({
        where: { id: supplierId, businessId },
      });
      if (!supplier) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Supplier not found', HttpStatus.NOT_FOUND);
      }

      const [payments, orders] = await Promise.all([
        tx.supplierPayment.findMany({
          where: { businessId, supplierId },
          orderBy: { paidAt: 'desc' },
          take: 50,
        }),
        tx.purchaseOrder.findMany({
          where: { businessId, supplierId },
          orderBy: { createdAt: 'desc' },
          take: 20,
        }),
      ]);

      return {
        ...supplier,
        payments,
        purchaseOrders: orders,
      };
    });
  }

  async updateSupplier(businessId: string, supplierId: string, dto: UpdateSupplierDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const supplier = await tx.supplier.findFirst({ where: { id: supplierId, businessId } });
      if (!supplier) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Supplier not found', HttpStatus.NOT_FOUND);
      }

      const currentAddress = (supplier.address as Record<string, unknown> | null) || {};
      const address = dto.address || dto.category
        ? {
            ...currentAddress,
            ...(dto.address || {}),
            ...(dto.category ? { category: dto.category } : {}),
          }
        : undefined;

      const updated = await tx.supplier.update({
        where: { id: supplierId },
        data: {
          ...(dto.name && { name: dto.name.trim() }),
          ...(dto.code && { code: dto.code.trim().toUpperCase() }),
          ...(dto.gstin !== undefined && { gstin: dto.gstin ? dto.gstin.trim() : null }),
          ...(dto.stateCode !== undefined && { stateCode: dto.stateCode ? dto.stateCode.trim() : null }),
          ...(dto.drugLicenceNo !== undefined && { drugLicenceNo: dto.drugLicenceNo ? dto.drugLicenceNo.trim() : null }),
          ...(dto.contactName !== undefined && { contactName: dto.contactName ? dto.contactName.trim() : null }),
          ...(dto.phone !== undefined && { phone: dto.phone ? dto.phone.trim() : null }),
          ...(dto.email !== undefined && { email: dto.email ? dto.email.trim() : null }),
          ...(dto.paymentTermsDays !== undefined && { paymentTermsDays: dto.paymentTermsDays }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          ...(address && { address }),
        },
      });

      return updated;
    });
  }

  async deleteSupplier(businessId: string, supplierId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const supplier = await tx.supplier.findFirst({ where: { id: supplierId, businessId } });
      if (!supplier) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Supplier not found', HttpStatus.NOT_FOUND);

      return tx.supplier.update({
        where: { id: supplierId },
        data: { isActive: false },
      });
    });
  }

  async recordSupplierPayment(businessId: string, userId: string, supplierId: string, dto: RecordSupplierPaymentDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const supplier = await tx.supplier.findFirst({ where: { id: supplierId, businessId } });
      if (!supplier) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Supplier not found', HttpStatus.NOT_FOUND);

      const amount = new Prisma.Decimal(dto.amount);
      const payment = await tx.supplierPayment.create({
        data: {
          id: randomUUID(),
          businessId,
          supplierId,
          billId: dto.billId || null,
          amount,
          method: dto.method || PaymentMethod.UPI,
          reference: dto.reference?.trim() || null,
          paidAt: new Date(),
          createdBy: userId,
        },
      });

      return payment;
    });
  }

  async listSupplierPayments(businessId: string, supplierId?: string) {
    return this.tenantDb.forTenant(businessId, (tx) =>
      tx.supplierPayment.findMany({
        where: { businessId, ...(supplierId ? { supplierId } : {}) },
        orderBy: { paidAt: 'desc' },
      }),
    );
  }

  // ==========================================
  // 2. PURCHASE ORDERS
  // ==========================================

  async listPurchaseOrders(businessId: string, status?: PurchaseOrderStatus, search?: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const pos = await tx.purchaseOrder.findMany({
        where: {
          businessId,
          ...(status ? { status } : {}),
          ...(search ? {
            OR: [
              { orderNo: { contains: search, mode: 'insensitive' } },
            ],
          } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      if (pos.length === 0) return [];

      const supplierIds = [...new Set(pos.map((p) => p.supplierId))];
      const poIds = pos.map((p) => p.id);

      const [suppliers, lines] = await Promise.all([
        tx.supplier.findMany({
          where: { businessId, id: { in: supplierIds } },
          select: { id: true, name: true, contactName: true, paymentTermsDays: true },
        }),
        tx.purchaseOrderLine.findMany({
          where: { businessId, orderId: { in: poIds } },
        }),
      ]);

      const supplierMap = new Map(suppliers.map((s) => [s.id, s]));
      const linesMap = new Map<string, typeof lines>();
      for (const line of lines) {
        const cur = linesMap.get(line.orderId) || [];
        cur.push(line);
        linesMap.set(line.orderId, cur);
      }

      // Variant names
      const variantIds = [...new Set(lines.map((l) => l.variantId))];
      const variants = await tx.itemVariant.findMany({
        where: { businessId, id: { in: variantIds } },
        select: { id: true, name: true, sku: true, item: { select: { name: true, baseUnit: { select: { code: true } } } } },
      });
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      return pos.map((p) => {
        const sup = supplierMap.get(p.supplierId);
        const poLines = (linesMap.get(p.id) || []).map((l) => {
          const v = variantMap.get(l.variantId);
          return {
            id: l.id,
            variantId: l.variantId,
            sku: v?.sku || 'SKU-001',
            name: v?.item?.name || v?.name || 'Inventory Item',
            uom: v?.item?.baseUnit?.code || 'units',
            orderedQty: Number(l.orderedQty),
            receivedQty: Number(l.receivedQty),
            freeQty: Number(l.freeQty),
            unitPrice: Number(l.unitCost),
            taxRate: Number(l.taxRate),
            taxAmount: Number(l.taxAmount),
            total: Number(l.lineTotal),
          };
        });

        return {
          id: p.id,
          orderNo: p.orderNo,
          supplierId: p.supplierId,
          supplierName: sup?.name || 'Direct Procurement',
          contactPerson: sup?.contactName || '',
          orderDate: p.createdAt.toISOString().slice(0, 10),
          expectedDelivery: p.expectedAt ? p.expectedAt.toISOString().slice(0, 10) : 'Immediate',
          status: p.status,
          destination: 'Main Store / Warehouse',
          destinationId: p.branchId,
          subtotal: Number(p.subtotal),
          gstTotal: Number(p.taxTotal),
          totalAmount: Number(p.grandTotal),
          paymentTerms: sup?.paymentTermsDays ? `Net ${sup.paymentTermsDays}` : 'Net 30',
          notes: p.notes || '',
          items: poLines,
        };
      });
    });
  }

  async createPurchaseOrder(businessId: string, userId: string, dto: CreatePurchaseOrderDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const supplier = await tx.supplier.findFirst({ where: { id: dto.supplierId, businessId } });
      if (!supplier) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Supplier not found', HttpStatus.NOT_FOUND);

      let branchId = dto.branchId;
      if (!branchId) {
        const branch = await tx.branch.findFirst({ where: { businessId, isActive: true, deletedAt: null } });
        branchId = branch?.id;
      }
      if (!branchId) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Branch not found', HttpStatus.NOT_FOUND);

      const orderNo = dto.orderNo?.trim() || `PO-${Date.now().toString().slice(-6)}`;
      const existing = await tx.purchaseOrder.findUnique({ where: { businessId_orderNo: { businessId, orderNo } } });
      if (existing) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, `Purchase order number '${orderNo}' already exists`, HttpStatus.BAD_REQUEST);
      }

      if (!dto.lines || dto.lines.length === 0) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Purchase order must have at least one line item', HttpStatus.BAD_REQUEST);
      }

      const orderId = randomUUID();
      let subtotal = new Prisma.Decimal(0);
      let taxTotal = new Prisma.Decimal(0);

      // Pre-fetch all line variants in a single batch query to eliminate N+1 loops
      const lineVariantIds = [...new Set(dto.lines.map((l) => l.variantId))];
      const batchVariants = await tx.itemVariant.findMany({
        where: {
          businessId,
          OR: [
            { id: { in: lineVariantIds } },
            { itemId: { in: lineVariantIds } },
          ],
        },
        include: { item: true },
      });
      const variantMap = new Map<string, typeof batchVariants[0]>();
      for (const v of batchVariants) {
        variantMap.set(v.id, v);
        if (!variantMap.has(v.itemId)) {
          variantMap.set(v.itemId, v);
        }
      }

      const lineCreates: Prisma.PurchaseOrderLineCreateManyInput[] = [];

      for (const line of dto.lines) {
        const variant = variantMap.get(line.variantId);
        if (!variant) {
          throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, `Item variant '${line.variantId}' not found`, HttpStatus.NOT_FOUND);
        }

        const unitId = line.unitId || variant.item.baseUnitId;
        const orderedQty = new Prisma.Decimal(line.orderedQty);
        const freeQty = line.freeQty ? new Prisma.Decimal(line.freeQty) : new Prisma.Decimal(0);
        const unitCost = new Prisma.Decimal(line.unitCost);
        const taxRate = line.taxRate ? new Prisma.Decimal(line.taxRate) : new Prisma.Decimal(12);

        const taxableValue = orderedQty.times(unitCost);
        const taxAmount = taxableValue.times(taxRate).dividedBy(100);
        const lineTotal = taxableValue.plus(taxAmount);

        subtotal = subtotal.plus(taxableValue);
        taxTotal = taxTotal.plus(taxAmount);

        lineCreates.push({
          id: randomUUID(),
          businessId,
          orderId,
          variantId: variant.id,
          unitId,
          orderedQty,
          freeQty,
          receivedQty: new Prisma.Decimal(0),
          unitCost,
          taxableValue,
          taxRate,
          taxAmount,
          lineTotal,
        });
      }

      const grandTotal = subtotal.plus(taxTotal);

      const po = await tx.purchaseOrder.create({
        data: {
          id: orderId,
          businessId,
          branchId,
          supplierId: dto.supplierId,
          orderNo,
          status: PurchaseOrderStatus.SENT,
          expectedAt: dto.expectedAt ? new Date(dto.expectedAt) : null,
          subtotal,
          taxTotal,
          grandTotal,
          notes: dto.notes || null,
          createdBy: userId,
        },
      });

      await tx.purchaseOrderLine.createMany({
        data: lineCreates,
      });

      return {
        ...po,
        linesCount: lineCreates.length,
      };
    });
  }

  async getPurchaseOrder(businessId: string, orderId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const po = await tx.purchaseOrder.findFirst({
        where: { id: orderId, businessId },
      });
      if (!po) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Purchase order not found', HttpStatus.NOT_FOUND);

      const [supplier, lines, receipts] = await Promise.all([
        tx.supplier.findFirst({ where: { id: po.supplierId, businessId } }),
        tx.purchaseOrderLine.findMany({ where: { orderId, businessId } }),
        tx.goodsReceipt.findMany({ where: { purchaseOrderId: orderId, businessId } }),
      ]);

      const variantIds = lines.map((l) => l.variantId);
      const variants = await tx.itemVariant.findMany({
        where: { id: { in: variantIds }, businessId },
        include: { item: { include: { baseUnit: true } } },
      });
      const varMap = new Map(variants.map((v) => [v.id, v]));

      return {
        ...po,
        supplier,
        receipts,
        lines: lines.map((l) => {
          const v = varMap.get(l.variantId);
          return {
            ...l,
            itemName: v?.item?.name || 'Product',
            sku: v?.sku,
            unitCode: v?.item?.baseUnit?.code || 'units',
          };
        }),
      };
    });
  }

  async updatePurchaseOrderStatus(businessId: string, orderId: string, dto: UpdatePurchaseOrderStatusDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const po = await tx.purchaseOrder.findFirst({ where: { id: orderId, businessId } });
      if (!po) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Purchase order not found', HttpStatus.NOT_FOUND);

      return tx.purchaseOrder.update({
        where: { id: orderId },
        data: { status: dto.status, version: { increment: 1 } },
      });
    });
  }

  // ==========================================
  // 3. GOODS RECEIPTS (GRN)
  // ==========================================

  async listGoodsReceipts(businessId: string, supplierId?: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const receipts = await tx.goodsReceipt.findMany({
        where: { businessId, ...(supplierId ? { supplierId } : {}) },
        orderBy: { receivedAt: 'desc' },
        take: 50,
      });

      if (receipts.length === 0) return [];

      const supplierIds = [...new Set(receipts.map((r) => r.supplierId))];
      const receiptIds = receipts.map((r) => r.id);

      const [suppliers, lines] = await Promise.all([
        tx.supplier.findMany({
          where: { businessId, id: { in: supplierIds } },
          select: { id: true, name: true, gstin: true },
        }),
        tx.goodsReceiptLine.findMany({
          where: { businessId, receiptId: { in: receiptIds } },
        }),
      ]);

      const supMap = new Map(suppliers.map((s) => [s.id, s]));
      const linesMap = new Map<string, typeof lines>();
      for (const line of lines) {
        const cur = linesMap.get(line.receiptId) || [];
        cur.push(line);
        linesMap.set(line.receiptId, cur);
      }

      return receipts.map((r) => ({
        ...r,
        supplierName: supMap.get(r.supplierId)?.name || 'Direct Procurement',
        supplierGstin: supMap.get(r.supplierId)?.gstin || '',
        linesCount: (linesMap.get(r.id) || []).length,
        lines: linesMap.get(r.id) || [],
      }));
    });
  }

  async createGoodsReceipt(businessId: string, userId: string, dto: CreateGoodsReceiptDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const supplier = await tx.supplier.findFirst({ where: { id: dto.supplierId, businessId } });
      if (!supplier) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Supplier not found', HttpStatus.NOT_FOUND);

      const location = await tx.stockLocation.findFirst({ where: { id: dto.locationId, businessId } });
      if (!location) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Location not found', HttpStatus.NOT_FOUND);

      if (dto.purchaseOrderId && !await tx.purchaseOrder.findFirst({ where: { id: dto.purchaseOrderId, businessId, supplierId: dto.supplierId } })) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Purchase order not found', HttpStatus.NOT_FOUND);
      }

      let branchId = dto.branchId || location.branchId;
      if (!branchId) {
        const branch = await tx.branch.findFirst({ where: { businessId, isActive: true, deletedAt: null } });
        branchId = branch?.id || location.branchId;
      }

      const grnNo = dto.grnNo?.trim() || `GRN-${Date.now().toString().slice(-6)}`;
      const idempotencyKey = randomUUID();
      const receiptId = randomUUID();

      const grn = await tx.goodsReceipt.create({
        data: {
          id: receiptId,
          businessId,
          branchId,
          locationId: dto.locationId,
          supplierId: dto.supplierId,
          purchaseOrderId: dto.purchaseOrderId || null,
          grnNo,
          supplierDocumentNo: dto.supplierDocumentNo?.trim() || null,
          status: GoodsReceiptStatus.POSTED,
          receivedAt: dto.receivedAt ? new Date(dto.receivedAt) : new Date(),
          postedAt: new Date(),
          idempotencyKey,
          createdBy: userId,
        },
      });

      const processedLines = [];

      // Pre-fetch all line variants in a single batch query to eliminate N+1 loops
      const lineVariantIds = [...new Set(dto.lines.map((l) => l.variantId))];
      const batchVariants = await tx.itemVariant.findMany({
        where: {
          businessId,
          OR: [
            { id: { in: lineVariantIds } },
            { itemId: { in: lineVariantIds } },
          ],
        },
        include: { item: true },
      });
      const variantMap = new Map<string, typeof batchVariants[0]>();
      for (const v of batchVariants) {
        variantMap.set(v.id, v);
        if (!variantMap.has(v.itemId)) {
          variantMap.set(v.itemId, v);
        }
      }

      for (const line of dto.lines) {
        const variant = variantMap.get(line.variantId);
        if (!variant) continue;

        const resolvedVariantId = variant.id;
        const unitId = line.unitId || variant.item.baseUnitId;
        const receivedQty = new Prisma.Decimal(line.receivedQty);
        const freeQty = line.freeQty ? new Prisma.Decimal(line.freeQty) : new Prisma.Decimal(0);
        const totalUnits = receivedQty.plus(freeQty);
        const unitCost = line.unitCost ? new Prisma.Decimal(line.unitCost) : new Prisma.Decimal(0);

        // 1. Create or update StockBatch if batchNo is provided
        let batchId: string | null = null;
        if (line.batchNo?.trim()) {
          const batch = await tx.stockBatch.upsert({
            where: {
              businessId_variantId_batchNo: {
                businessId,
                variantId: resolvedVariantId,
                batchNo: line.batchNo.trim(),
              },
            },
            create: {
              id: randomUUID(),
              businessId,
              variantId: resolvedVariantId,
              batchNo: line.batchNo.trim(),
              expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
              mrp: line.mrp ? new Prisma.Decimal(line.mrp) : null,
              purchaseRate: unitCost,
              supplierId: dto.supplierId,
            },
            update: {
              purchaseRate: unitCost,
              ...(line.expiryDate ? { expiryDate: new Date(line.expiryDate) } : {}),
              ...(line.mrp ? { mrp: new Prisma.Decimal(line.mrp) } : {}),
            },
          });
          batchId = batch.id;
        }

        // 2. Create GoodsReceiptLine
        const grnLineId = randomUUID();
        await tx.goodsReceiptLine.create({
          data: {
            id: grnLineId,
            businessId,
            receiptId,
            purchaseOrderLineId: line.purchaseOrderLineId || null,
            variantId: resolvedVariantId,
            unitId,
            batchId,
            receivedQty,
            freeQty,
            baseQty: totalUnits,
            unitCost,
            landedUnitCost: unitCost,
          },
        });

        // 3. Update or create StockBalance
        let balance = await tx.stockBalance.findFirst({
          where: { businessId, locationId: dto.locationId, variantId: resolvedVariantId, batchId },
        });

        if (!balance) {
          balance = await tx.stockBalance.create({
            data: {
              id: randomUUID(),
              businessId,
              locationId: dto.locationId,
              variantId: resolvedVariantId,
              batchId,
              onHand: totalUnits,
              avgCost: unitCost,
            },
          });
        } else {
          const totalOldCost = balance.onHand.times(balance.avgCost);
          const totalNewCost = totalUnits.times(unitCost);
          const newOnHand = balance.onHand.plus(totalUnits);
          const newAvgCost = newOnHand.isZero()
            ? new Prisma.Decimal(0)
            : totalOldCost.plus(totalNewCost).dividedBy(newOnHand);

          balance = await tx.stockBalance.update({
            where: { id: balance.id },
            data: {
              onHand: newOnHand,
              avgCost: newAvgCost,
              version: { increment: 1 },
            },
          });
        }

        // 4. Record StockLedger Entry
        await tx.stockLedger.create({
          data: {
            id: randomUUID(),
            businessId,
            locationId: dto.locationId,
            balanceId: balance.id,
            variantId: resolvedVariantId,
            batchId,
            qtyDelta: totalUnits,
            unitCost,
            movementType: StockMovementType.PURCHASE,
            refType: 'GOODS_RECEIPT',
            refId: receiptId,
            actorId: userId,
          },
        });

        // 5. If this is linked to a PO line, increment receivedQty
        if (line.purchaseOrderLineId) {
          const counted = await tx.purchaseOrderLine.updateMany({
            where: { id: line.purchaseOrderLineId, businessId, orderId: dto.purchaseOrderId ?? '' },
            data: { receivedQty: { increment: receivedQty } },
          });
          if (!counted.count) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Purchase order line not found', HttpStatus.NOT_FOUND);
        }

        processedLines.push({
          variantId: resolvedVariantId,
          batchNo: line.batchNo,
          totalUnits: totalUnits.toNumber(),
          newBalance: balance.onHand.toNumber(),
        });
      }

      // If linked to PO, check whether all PO lines are fulfilled
      if (dto.purchaseOrderId) {
        const poLines = await tx.purchaseOrderLine.findMany({
          where: { orderId: dto.purchaseOrderId, businessId },
        });
        const allReceived = poLines.every((l) => l.receivedQty.gte(l.orderedQty));
        const someReceived = poLines.some((l) => l.receivedQty.gt(0));

        await tx.purchaseOrder.update({
          where: { id: dto.purchaseOrderId },
          data: {
            status: allReceived
              ? PurchaseOrderStatus.RECEIVED
              : (someReceived ? PurchaseOrderStatus.PARTIALLY_RECEIVED : PurchaseOrderStatus.SENT),
          },
        });
      }

      return {
        receipt: grn,
        lines: processedLines,
      };
    });
  }

  // ==========================================
  // 4. BATCHES & EXPIRY TRACKING
  // ==========================================

  async listBatches(businessId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const batches = await tx.stockBatch.findMany({
        where: { businessId },
        include: {
          variant: {
            include: {
              item: { include: { baseUnit: true } },
            },
          },
          balances: {
            include: { location: true },
          },
        },
        orderBy: [{ expiryDate: 'asc' }],
      });

      const now = new Date();

      return batches.map((b, idx) => {
        const onHand = b.balances.reduce((sum, bal) => sum + Number(bal.onHand || 0), 0);
        const cost = Number(b.purchaseRate || 80);
        const expDate = b.expiryDate ? b.expiryDate.toISOString().slice(0, 10) : '2028-12-31';

        let diffDays = 999;
        let bucket = '61_90_DAYS';
        if (b.expiryDate) {
          diffDays = Math.ceil((b.expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays <= 0) bucket = 'EXPIRED';
          else if (diffDays <= 30) bucket = '0_30_DAYS';
          else if (diffDays <= 60) bucket = '31_60_DAYS';
          else bucket = '61_90_DAYS';
        }

        const primaryLocation = b.balances[0]?.location?.name || 'Main Dispensary';

        return {
          id: b.id,
          variantId: b.variantId,
          itemId: b.variant?.itemId,
          drugName: b.variant?.item?.name || b.variant?.name || 'Item',
          sku: b.variant?.sku || `SKU-${idx + 1}`,
          scheduleType: b.variant?.item?.drugSchedule || (b.variant?.item?.requiresPrescription ? 'Schedule H' : 'General OTC'),
          batchNo: b.batchNo,
          expiryDate: expDate,
          mfgDate: b.mfgDate ? b.mfgDate.toISOString().slice(0, 10) : null,
          bucket,
          daysRemaining: diffDays,
          units: onHand,
          stockUnits: onHand,
          uom: b.variant?.item?.baseUnit?.code || 'Units',
          mrpUnit: Number(b.mrp || cost * 1.25),
          unitCost: cost,
          atRiskValuation: onHand * cost,
          location: primaryLocation,
          supplierName: 'Direct Inward Procurement',
          rtvStatus: 'ELIGIBLE_FOR_RTV',
          fefoRank: idx + 1,
        };
      });
    });
  }

  async quarantineBatch(businessId: string, batchId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const batch = await tx.stockBatch.findFirst({ where: { id: batchId, businessId } });
      if (!batch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Batch not found', HttpStatus.NOT_FOUND);

      return {
        batchId,
        status: 'QUARANTINED',
        location: 'Quarantine Bay Q-1',
      };
    });
  }

  async rtvBatch(businessId: string, userId: string, batchId: string, qty: number, reason: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const batch = await tx.stockBatch.findFirst({
        where: { id: batchId, businessId },
        include: { balances: true },
      });
      if (!batch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Batch not found', HttpStatus.NOT_FOUND);

      const bal = batch.balances[0];
      if (!bal) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'No stock balance found for batch', HttpStatus.NOT_FOUND);

      const delta = new Prisma.Decimal(-Math.abs(qty));
      const nextOnHand = bal.onHand.plus(delta);

      await tx.stockBalance.update({
        where: { id: bal.id },
        data: { onHand: nextOnHand.isNegative() ? new Prisma.Decimal(0) : nextOnHand, version: { increment: 1 } },
      });

      const ledger = await tx.stockLedger.create({
        data: {
          id: randomUUID(),
          businessId,
          locationId: bal.locationId,
          balanceId: bal.id,
          variantId: batch.variantId,
          batchId: batch.id,
          qtyDelta: delta,
          unitCost: bal.avgCost,
          movementType: StockMovementType.WASTAGE,
          refType: 'RETURN_TO_VENDOR',
          refId: randomUUID(),
          actorId: userId,
        },
      });

      return {
        batchId,
        returnedQty: qty,
        remainingQty: Math.max(0, Number(nextOnHand)),
        reason,
        ledgerEntryId: ledger.id,
      };
    });
  }
}
