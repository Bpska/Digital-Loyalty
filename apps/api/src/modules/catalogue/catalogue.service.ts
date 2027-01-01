import type { CategoryDto } from './dto/category.dto';
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import { ItemKind, Prisma, StockMovementType } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CreateItemDto } from './dto/create-item.dto';
import type { ProvisionRetailDto } from './dto/provision-retail.dto';
import type { StockAdjustmentDto } from './dto/stock-adjustment.dto';
import type { StockReceiveDto } from './dto/stock-receive.dto';
import type { UpdateItemDto } from './dto/update-item.dto';
import { packForCategory } from '../setup/industry-pack';

@Injectable()
export class CatalogueService {
  constructor(private readonly tenantDb: TenantPrismaService, @Optional() private readonly cache?: RedisCacheService) {}

  list(businessId: string, search?: string, kind?: ItemKind, categoryId?: string, isActive: boolean | 'all' = true) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const items = await tx.item.findMany({
        where: {
          businessId,
          ...(isActive === 'all' ? {} : { isActive }),
          kind: kind ?? { not: 'RAW_MATERIAL' },
          ...(categoryId ? { categoryId } : {}),
          ...(search ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { hsnSac: { contains: search, mode: 'insensitive' } },
              { variants: { some: { OR: [{ sku: { contains: search, mode: 'insensitive' } }, { barcode: search }] } } },
            ],
          } : {}),
        },
        select: {
          id: true,
          name: true,
          shortName: true,
          kind: true,
          mrp: true,
          hsnSac: true,
          isVeg: true,
          requiresPrescription: true,
          drugSchedule: true,
          priceIncludesTax: true,
          tracksStock: true,
          sellsByWeight: true,
          isActive: true,
          isSwitchEligible: true,
          switchHeadline: true,
          switchCons: true,
          switchPros: true,
          switchApproved: true,
          switchRejectionReason: true,
          switchUpdatedAt: true,
          categoryId: true,
          kitchenStationId: true,
          switchAlternatives: { orderBy: { sortOrder: 'asc' }, select: { alternativeProductId: true, sortOrder: true } },
          category: { select: { id: true, name: true } },
          baseUnit: { select: { id: true, code: true, name: true, decimalPlaces: true } },
          taxRate: { select: { id: true, name: true, rate: true, cess: true, isExempt: true } },
          variants: {
            select: {
              id: true,
              name: true,
              sku: true,
              barcode: true,
              attributes: true,
              prices: { where: { validTo: null, validFrom: { lte: new Date() }, priceList: { isActive: true } }, orderBy: [{ validFrom: 'desc' }, { id: 'asc' }], select: { id: true, price: true, unitId: true, branchId: true, channel: true }, take: 5 },
              balances: { select: { id: true, locationId: true, onHand: true, reserved: true, batchId: true, batch: { select: { batchNo: true, expiryDate: true, mrp: true } } } },
            },
          },
        },
        orderBy: [{ name: 'asc' }],
        take: 1000,
      });

      return items;
    });
  }

  setup(businessId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      return {
        units: await tx.unit.findMany({ where: { businessId }, orderBy: { code: 'asc' } }),
        taxRates: await tx.taxRate.findMany({ where: { OR: [{ businessId }, { businessId: null }], effectiveTo: null }, orderBy: { rate: 'asc' } }),
        categories: await tx.itemCategory.findMany({ where: { businessId, isActive: true }, orderBy: { name: 'asc' } }),
        locations: await tx.stockLocation.findMany({ where: { businessId, isActive: true }, orderBy: { name: 'asc' } }),
        terminals: await tx.billingTerminal.findMany({ where: { businessId, isActive: true }, orderBy: { name: 'asc' } }),
        packs: await tx.businessIndustryPack.findMany({ where: { businessId, enabled: true } }),
      };
    });
  }

  listCategories(businessId: string, includeInactive = false) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      return tx.itemCategory.findMany({
        where: { businessId, ...(includeInactive ? {} : { isActive: true }) },
        include: {
          _count: { select: { items: true } },
        },
        orderBy: { name: 'asc' },
      });

    });
  }

  createCategory(businessId: string, name: string, parentId?: string, extra?: CategoryDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      if (parentId && !await tx.itemCategory.findFirst({ where: { id: parentId, businessId, isActive: true } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Parent category not found', HttpStatus.NOT_FOUND);
      const existing = await tx.itemCategory.findFirst({
        where: { businessId, name: name.trim(), parentId: parentId ?? null },
      });
      if (existing) {
        // Adding a deleted category again brings it back.
        return existing.isActive ? existing : tx.itemCategory.update({ where: { id: existing.id }, data: { isActive: true, ...(extra?.details ? { details: extra.details as Prisma.InputJsonObject } : {}) } });
      }
      return tx.itemCategory.create({
        data: {
          id: randomUUID(),
          businessId,
          name: name.trim(),
          parentId: parentId || null,
          isActive: extra?.isActive ?? true,
          details: extra?.details ? extra.details as Prisma.InputJsonObject : {},
        },
      });
    });
  }

  updateCategory(businessId: string, id: string, name: string, parentId?: string | null, extra?: CategoryDto) {
    const trimmedName = name?.trim();
    if (!trimmedName) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Category name is required', HttpStatus.BAD_REQUEST);
    }
    return this.tenantDb.forTenant(businessId, async tx => {
      if (!await tx.itemCategory.findFirst({ where: { id, businessId } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Category not found', HttpStatus.NOT_FOUND);
      let ancestor = parentId;
      const visited = new Set([id]);
      while (ancestor) {
        if (visited.has(ancestor)) throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Category hierarchy cannot contain a cycle', HttpStatus.CONFLICT);
        visited.add(ancestor);
        const parent = await tx.itemCategory.findFirst({ where: { id: ancestor, businessId, isActive: true } });
        if (!parent) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Parent category not found', HttpStatus.NOT_FOUND);
        ancestor = parent.parentId;
      }
      return tx.itemCategory.update({ where: { id, businessId }, data: { name: trimmedName, ...(parentId === undefined ? {} : { parentId }),
        ...(extra?.isActive === undefined ? {} : { isActive: extra.isActive }), ...(extra?.details === undefined ? {} : { details: extra.details as Prisma.InputJsonObject }) } });
    });
  }

  deleteCategory(businessId: string, id: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      if (!await tx.itemCategory.findFirst({ where: { id, businessId } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Category not found', HttpStatus.NOT_FOUND);
      // Its items stay on the menu, without a category, so they can still be ordered.
      await tx.item.updateMany({ where: { businessId, categoryId: id }, data: { categoryId: null } });
      return tx.itemCategory.update({
        where: { id, businessId },
        data: { isActive: false },
      });
    });
  }

  /** Marks an item to be shown first on the menu in the customer app. */
  setMenuHighlight(businessId: string, itemId: string, highlight: boolean) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const variants = await tx.itemVariant.findMany({ where: { businessId, itemId } });
      if (!variants.length) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Item not found', HttpStatus.NOT_FOUND);
      for (const variant of variants) {
        const attributes = (variant.attributes ?? {}) as Prisma.JsonObject;
        await tx.itemVariant.update({ where: { id: variant.id }, data: { attributes: { ...attributes, menu: { ...((attributes.menu as Prisma.JsonObject) ?? {}), isHighlight: highlight } } } });
      }
      return { highlight };
    });
  }

  create(businessId: string, dto: CreateItemDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      if (dto.kind === 'SERVICE' || dto.kind === 'ROOM_CHARGE' || dto.kind === 'RECIPE' || dto.kind === 'COMBO' || dto.menuDetails) {
        const business = await tx.business.findFirst({ where: { id: businessId }, select: { category: true } });
        const pack = await tx.businessIndustryPack.findUnique({ where: { businessId_pack: { businessId, pack: packForCategory(business?.category) } } });
        const settings = (pack?.settings || {}) as Record<string, any>;
        if (settings.serviceTax?.taxRateId) dto = { ...dto, taxRateId: settings.serviceTax.taxRateId, priceIncludesTax: settings.serviceTax.priceIncludesTax };
      }
      const unit = await tx.unit.findFirst({ where: { id: dto.baseUnitId, businessId }, select: { id: true } });
      if (!unit) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Unit not found', HttpStatus.NOT_FOUND);
      if (dto.taxRateId) {
        const tax = await tx.taxRate.findFirst({ where: { id: dto.taxRateId, OR: [{ businessId }, { businessId: null }] }, select: { id: true } });
        if (!tax) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Tax rate not found', HttpStatus.NOT_FOUND);
      }

      await this.validateItemReferences(tx, businessId, dto);
      const id = randomUUID();
      const variantId = randomUUID();
      const sku = (dto.sku?.trim() || `SKU-${variantId.slice(0, 8)}`).toUpperCase();

      // Check duplicate SKU
      const existingSku = await tx.itemVariant.findUnique({ where: { businessId_sku: { businessId, sku } } });
      if (existingSku) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, `SKU '${sku}' is already in use`, HttpStatus.BAD_REQUEST);
      }

      // Check duplicate Barcode if provided
      if (dto.barcode?.trim()) {
        const existingBarcode = await tx.itemVariant.findFirst({ where: { businessId, barcode: dto.barcode.trim() } });
        if (existingBarcode) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, `Barcode '${dto.barcode}' is already in use`, HttpStatus.BAD_REQUEST);
        }
      }

      const item = await tx.item.create({
        data: {
          id,
          businessId,
          name: dto.name.trim(),
          kind: dto.kind,
          baseUnitId: dto.baseUnitId,
          categoryId: dto.categoryId ?? null,
          taxRateId: dto.taxRateId ?? null,
          hsnSac: dto.hsnSac?.trim() ?? null,
          mrp: dto.mrp ? new Prisma.Decimal(dto.mrp) : null,
          priceIncludesTax: dto.priceIncludesTax ?? false,
          tracksStock: dto.kind === 'SERVICE' ? false : (dto.tracksStock ?? true),
          sellsByWeight: dto.sellsByWeight ?? false,
          isVeg: dto.isVeg ?? null,
          kitchenStationId: dto.kitchenStationId ?? null,
          isActive: dto.isActive ?? true,
          requiresPrescription: dto.requiresPrescription ?? false,
          drugSchedule: dto.drugSchedule?.trim() ?? null,
          tracksBatches: dto.tracksBatches ?? false,
          tracksExpiry: dto.tracksExpiry ?? false,
          variants: {
            create: {
              id: variantId,
              businessId,
              name: 'Default',
              attributes: dto.menuDetails ? { menu: dto.menuDetails as Prisma.InputJsonObject } : {},
              sku,
              barcode: dto.barcode?.trim() || null,
            },
          },
        },
        include: { variants: true, baseUnit: true, taxRate: true, category: true },
      });

      // If a selling price is provided, create a default price list item
      if (dto.sellingPrice) {
        let defaultPriceList = await tx.priceList.findFirst({ where: { businessId, isDefault: true } });
        if (!defaultPriceList) {
          defaultPriceList = await tx.priceList.create({
            data: { id: randomUUID(), businessId, name: 'Standard Prices', isDefault: true, isActive: true },
          });
        }
        await tx.priceListItem.create({
          data: {
            id: randomUUID(),
            businessId,
            priceListId: defaultPriceList.id,
            variantId,
            unitId: dto.baseUnitId,
            price: new Prisma.Decimal(dto.sellingPrice),
            validFrom: new Date(),
          },
        });
      }

      // Handle opening stock if specified
      let targetLocationId = dto.locationId;
      if (!targetLocationId && dto.openingStock && Number(dto.openingStock) > 0) {
        const defaultLoc = await tx.stockLocation.findFirst({ where: { businessId, isActive: true } });
        targetLocationId = defaultLoc?.id;
      }

      if (dto.openingStock && Number(dto.openingStock) > 0 && targetLocationId) {
        const openingQty = new Prisma.Decimal(dto.openingStock);
        let batchId: string | null = null;
        if (dto.batchNo?.trim()) {
          const batch = await tx.stockBatch.create({
            data: {
              id: randomUUID(),
              businessId,
              variantId,
              batchNo: dto.batchNo.trim(),
              expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
              mrp: dto.mrp ? new Prisma.Decimal(dto.mrp) : null,
              purchaseRate: dto.purchaseRate ? new Prisma.Decimal(dto.purchaseRate) : null,
            },
          });
          batchId = batch.id;
        }

        const balanceId = randomUUID();
        const balance = await tx.stockBalance.create({
          data: {
            id: balanceId,
            businessId,
            locationId: targetLocationId,
            variantId,
            batchId,
            onHand: openingQty,
            avgCost: dto.purchaseRate ? new Prisma.Decimal(dto.purchaseRate) : new Prisma.Decimal(0),
          },
        });

        await tx.stockLedger.create({
          data: {
            id: randomUUID(),
            businessId,
            locationId: targetLocationId,
            balanceId: balance.id,
            variantId,
            batchId,
            qtyDelta: openingQty,
            unitCost: dto.purchaseRate ? new Prisma.Decimal(dto.purchaseRate) : new Prisma.Decimal(0),
            movementType: StockMovementType.OPENING,
            refType: 'OPENING_STOCK',
            refId: id,
            actorId: businessId,
          },
        });
      }

      await tx.outboxEvent.create({
        data: {
          id: randomUUID(),
          businessId,
          eventType: 'catalogue.item.created',
          aggregateId: id,
          payload: { itemId: id, variantId, sku },
        },
      });

      return item;
    });
  }

  async update(businessId: string, itemId: string, dto: UpdateItemDto) {
    const savedItem = await this.tenantDb.forTenant(businessId, async (tx) => {
      const item = await tx.item.findFirst({ where: { id: itemId, businessId }, include: { variants: true } });
      if (!item) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Item not found', HttpStatus.NOT_FOUND);

      await this.validateItemReferences(tx, businessId, dto);
      const variant = item.variants[0];
      if (dto.sku && variant && dto.sku.toUpperCase() !== variant.sku) {
        const existing = await tx.itemVariant.findUnique({ where: { businessId_sku: { businessId, sku: dto.sku.toUpperCase() } } });
        if (existing) throw new DomainException(ErrorCode.VALIDATION_FAILED, `SKU '${dto.sku}' is already in use`, HttpStatus.BAD_REQUEST);
      }

      const updateData: Prisma.ItemUncheckedUpdateInput = {};
      if (dto.name !== undefined) updateData.name = dto.name.trim();
      if (dto.kind !== undefined) updateData.kind = dto.kind;
      if (dto.baseUnitId !== undefined) updateData.baseUnitId = dto.baseUnitId;
      if (dto.categoryId !== undefined) updateData.categoryId = dto.categoryId || null;
      if (dto.taxRateId !== undefined) updateData.taxRateId = dto.taxRateId || null;
      if (dto.hsnSac !== undefined) updateData.hsnSac = dto.hsnSac ? dto.hsnSac.trim() : null;
      if (dto.mrp !== undefined) updateData.mrp = dto.mrp ? new Prisma.Decimal(dto.mrp) : null;
      if (dto.priceIncludesTax !== undefined) updateData.priceIncludesTax = dto.priceIncludesTax;
      if (dto.tracksStock !== undefined) updateData.tracksStock = dto.tracksStock;
      if (dto.sellsByWeight !== undefined) updateData.sellsByWeight = dto.sellsByWeight;
      if (dto.isVeg !== undefined) updateData.isVeg = dto.isVeg;
      if (dto.kitchenStationId !== undefined) updateData.kitchenStationId = dto.kitchenStationId || null;
      if (dto.requiresPrescription !== undefined) updateData.requiresPrescription = dto.requiresPrescription;
      if (dto.drugSchedule !== undefined) updateData.drugSchedule = dto.drugSchedule || null;
      if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

      const updated = await tx.item.update({
        where: { id: itemId },
        data: updateData,
        include: { variants: true, baseUnit: true, taxRate: true, category: true },
      });

      if (variant && (dto.sku || dto.barcode !== undefined || dto.menuDetails !== undefined)) {
        const variantUpdate: Prisma.ItemVariantUncheckedUpdateInput = {};
        if (dto.menuDetails !== undefined) {
          // The menu highlight is set on its own, so saving other details must not clear it.
          const current = ((variant.attributes as Record<string, unknown> | null)?.menu ?? {}) as { isHighlight?: boolean; soldOutOn?: string };
          variantUpdate.attributes = { ...(variant.attributes as Prisma.InputJsonObject), menu: { ...(current.soldOutOn ? { soldOutOn: current.soldOutOn } : {}), ...dto.menuDetails, ...(current.isHighlight && dto.menuDetails.isHighlight === undefined ? { isHighlight: true } : {}) } as Prisma.InputJsonObject };
        }
        if (dto.sku) variantUpdate.sku = dto.sku.trim().toUpperCase();
        if (dto.barcode !== undefined) variantUpdate.barcode = dto.barcode ? dto.barcode.trim() : null;

        await tx.itemVariant.update({
          where: { id: variant.id },
          data: variantUpdate,
        });
      }


      if (dto.sellingPrice !== undefined && variant) {
        await tx.priceListItem.updateMany({ where: { businessId, variantId: variant.id, branchId: null, channel: null, validTo: null }, data: { validTo: new Date() } });
        let defaultPriceList = await tx.priceList.findFirst({ where: { businessId, isDefault: true } });
        if (!defaultPriceList) {
          defaultPriceList = await tx.priceList.create({
            data: { id: randomUUID(), businessId, name: 'Standard Prices', isDefault: true, isActive: true },
          });
        }
        await tx.priceListItem.create({
          data: {
            id: randomUUID(),
            businessId,
            priceListId: defaultPriceList.id,
            variantId: variant.id,
            unitId: item.baseUnitId,
            price: new Prisma.Decimal(dto.sellingPrice),
            validFrom: new Date(),
          },
        });
      }

      return updated;
    });
    await this.cache?.del(`product:switch:${itemId}`);
    return savedItem;
  }

  private async validateItemReferences(tx: Prisma.TransactionClient, businessId: string, dto: { categoryId?: string; kitchenStationId?: string; baseUnitId?: string; taxRateId?: string }) {
    if (dto.categoryId && !await tx.itemCategory.findFirst({ where: { id: dto.categoryId, businessId, isActive: true } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Category not found', HttpStatus.NOT_FOUND);
    if (dto.kitchenStationId && !await tx.kitchenStation.findFirst({ where: { id: dto.kitchenStationId, businessId, isActive: true } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Kitchen station not found', HttpStatus.NOT_FOUND);
    if (dto.baseUnitId && !await tx.unit.findFirst({ where: { id: dto.baseUnitId, businessId } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Unit not found', HttpStatus.NOT_FOUND);
    if (dto.taxRateId && !await tx.taxRate.findFirst({ where: { id: dto.taxRateId, OR: [{ businessId }, { businessId: null }] } })) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Tax rate not found', HttpStatus.NOT_FOUND);
  }

  archive(businessId: string, itemId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const item = await tx.item.findFirst({ where: { id: itemId, businessId } });
      if (!item) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Item not found', HttpStatus.NOT_FOUND);
      return tx.item.update({ where: { id: itemId }, data: { isActive: false } });
    });
  }

  duplicate(businessId: string, itemId: string) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const original = await tx.item.findFirst({
        where: { id: itemId, businessId },
        include: { variants: { include: { prices: { where: { validTo: null }, take: 1 } } } },
      });
      if (!original) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Item not found', HttpStatus.NOT_FOUND);

      const id = randomUUID();
      const variantId = randomUUID();
      const newSku = `COPY-${original.variants[0]?.sku || randomUUID().slice(0, 8)}`.toUpperCase();

      const item = await tx.item.create({
        data: {
          id,
          businessId,
          name: `${original.name} (Copy)`,
          kind: original.kind,
          baseUnitId: original.baseUnitId,
          categoryId: original.categoryId,
          taxRateId: original.taxRateId,
          hsnSac: original.hsnSac,
          mrp: original.mrp,
          priceIncludesTax: original.priceIncludesTax,
          tracksStock: original.tracksStock,
          sellsByWeight: original.sellsByWeight,
          isVeg: original.isVeg,
          kitchenStationId: original.kitchenStationId,
          requiresPrescription: original.requiresPrescription,
          drugSchedule: original.drugSchedule,
          variants: {
            create: {
              id: variantId,
              businessId,
              name: 'Default',
              sku: newSku,
              barcode: null,
            },
          },
        },
        include: { variants: true, baseUnit: true, taxRate: true, category: true },
      });

      const originalPrice = original.variants[0]?.prices[0]?.price;
      if (originalPrice) {
        const defaultPriceList = await tx.priceList.findFirst({ where: { businessId, isDefault: true } });
        if (defaultPriceList) {
          await tx.priceListItem.create({
            data: {
              id: randomUUID(),
              businessId,
              priceListId: defaultPriceList.id,
              variantId,
              unitId: original.baseUnitId,
              price: originalPrice,
              validFrom: new Date(),
            },
          });
        }
      }

      return item;
    });
  }

  adjustStock(businessId: string, userId: string, dto: StockAdjustmentDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      let variant = await tx.itemVariant.findFirst({ where: { id: dto.variantId, businessId } });
      if (!variant) {
        variant = await tx.itemVariant.findFirst({ where: { itemId: dto.variantId, businessId } });
      }
      if (!variant) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Variant not found', HttpStatus.NOT_FOUND);

      let locationId: string | undefined = dto.locationId;
      if (!locationId) {
        const defaultLoc = await tx.stockLocation.findFirst({ where: { businessId, isActive: true } });
        locationId = defaultLoc?.id;
      }
      if (!locationId) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'No stock location found', HttpStatus.NOT_FOUND);
      const targetLocationId: string = locationId;

      const location = await tx.stockLocation.findFirst({ where: { id: targetLocationId, businessId } });
      if (!location) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Location not found', HttpStatus.NOT_FOUND);

      const resolvedVariantId = variant.id;
      const delta = new Prisma.Decimal(dto.qtyDelta);
      let balance = await tx.stockBalance.findFirst({
        where: { businessId, locationId: targetLocationId, variantId: resolvedVariantId, batchId: dto.batchId ?? null },
      });

      if (!balance) {
        balance = await tx.stockBalance.create({
          data: {
            id: randomUUID(),
            businessId,
            locationId: targetLocationId,
            variantId: resolvedVariantId,
            batchId: dto.batchId ?? null,
            onHand: delta,
          },
        });
      } else {
        const nextOnHand = balance.onHand.plus(delta);
        if (nextOnHand.isNegative() && !location.allowNegative) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, `Adjustment would cause negative stock (${nextOnHand.toString()})`, HttpStatus.BAD_REQUEST);
        }
        balance = await tx.stockBalance.update({
          where: { id: balance.id },
          data: { onHand: nextOnHand, version: { increment: 1 } },
        });
      }

      const ledgerEntry = await tx.stockLedger.create({
        data: {
          id: randomUUID(),
          businessId,
          locationId: targetLocationId,
          balanceId: balance.id,
          variantId: resolvedVariantId,
          batchId: dto.batchId ?? null,
          qtyDelta: delta,
          unitCost: balance.avgCost,
          movementType: dto.movementType || (delta.isNegative() ? StockMovementType.WASTAGE : StockMovementType.ADJUSTMENT),
          refType: 'MANUAL_ADJUSTMENT',
          refId: randomUUID(),
          actorId: userId,
        },
      });

      return { balance, ledgerEntry };
    });
  }

  receiveStock(businessId: string, userId: string, dto: StockReceiveDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      let variant = await tx.itemVariant.findFirst({ where: { id: dto.variantId, businessId } });
      if (!variant) {
        variant = await tx.itemVariant.findFirst({ where: { itemId: dto.variantId, businessId } });
      }
      if (!variant) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Variant not found', HttpStatus.NOT_FOUND);

      let locationId: string | undefined = dto.locationId;
      if (!locationId) {
        const defaultLoc = await tx.stockLocation.findFirst({ where: { businessId, isActive: true } });
        locationId = defaultLoc?.id;
      }
      if (!locationId) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'No stock location found', HttpStatus.NOT_FOUND);
      const targetLocationId: string = locationId;

      const location = await tx.stockLocation.findFirst({ where: { id: targetLocationId, businessId } });
      if (!location) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Location not found', HttpStatus.NOT_FOUND);

      const resolvedVariantId = variant.id;
      const qty = new Prisma.Decimal(dto.qty);
      const unitCost = dto.unitCost ? new Prisma.Decimal(dto.unitCost) : new Prisma.Decimal(0);

      let batchId: string | null = null;
      if (dto.batchNo?.trim()) {
        const batchUpdate: Prisma.StockBatchUncheckedUpdateInput = { purchaseRate: unitCost };
        if (dto.expiryDate !== undefined) batchUpdate.expiryDate = dto.expiryDate ? new Date(dto.expiryDate) : null;
        if (dto.mrp !== undefined) batchUpdate.mrp = dto.mrp ? new Prisma.Decimal(dto.mrp) : null;

        const batch = await tx.stockBatch.upsert({
          where: { businessId_variantId_batchNo: { businessId, variantId: resolvedVariantId, batchNo: dto.batchNo.trim() } },
          create: {
            id: randomUUID(),
            businessId,
            variantId: resolvedVariantId,
            batchNo: dto.batchNo.trim(),
            expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
            mrp: dto.mrp ? new Prisma.Decimal(dto.mrp) : null,
            purchaseRate: unitCost,
            supplierId: dto.supplierId ?? null,
          },
          update: batchUpdate,
        });
        batchId = batch.id;
      }

      let balance = await tx.stockBalance.findFirst({
        where: { businessId, locationId: targetLocationId, variantId: resolvedVariantId, batchId },
      });

      if (!balance) {
        balance = await tx.stockBalance.create({
          data: {
            id: randomUUID(),
            businessId,
            locationId: targetLocationId,
            variantId: resolvedVariantId,
            batchId,
            onHand: qty,
            avgCost: unitCost,
          },
        });
      } else {
        const totalOldCost = balance.onHand.times(balance.avgCost);
        const totalNewCost = qty.times(unitCost);
        const newTotalQty = balance.onHand.plus(qty);
        const newAvgCost = newTotalQty.isZero() ? new Prisma.Decimal(0) : totalOldCost.plus(totalNewCost).dividedBy(newTotalQty);

        balance = await tx.stockBalance.update({
          where: { id: balance.id },
          data: {
            onHand: newTotalQty,
            avgCost: newAvgCost,
            version: { increment: 1 },
          },
        });
      }

      const ledgerEntry = await tx.stockLedger.create({
        data: {
          id: randomUUID(),
          businessId,
          locationId: targetLocationId,
          balanceId: balance.id,
          variantId: resolvedVariantId,
          batchId,
          qtyDelta: qty,
          unitCost,
          movementType: StockMovementType.PURCHASE,
          refType: 'DIRECT_RECEIPT',
          refId: randomUUID(),
          actorId: userId,
        },
      });

      return { balance, ledgerEntry };
    });
  }

  listBalances(businessId: string, locationId?: string) {
    return this.tenantDb.forTenant(businessId, (tx) => tx.stockBalance.findMany({
      where: { businessId, ...(locationId ? { locationId } : {}) },
      include: {
        location: { select: { id: true, name: true } },
        variant: {
          select: {
            id: true,
            sku: true,
            name: true,
            barcode: true,
            item: { select: { id: true, name: true, kind: true, baseUnit: { select: { code: true } } } },
          },
        },
        batch: { select: { id: true, batchNo: true, expiryDate: true, mrp: true } },
      },
      orderBy: [{ variant: { item: { name: 'asc' } } }],
    }));
  }

  provisionRetail(businessId: string, dto: ProvisionRetailDto) {
    return this.tenantDb.forTenant(businessId, async (tx) => {
      const branch = await tx.branch.findFirst({ where: { id: dto.branchId, businessId, deletedAt: null, isActive: true }, select: { id: true } });
      if (!branch) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Active branch not found', HttpStatus.NOT_FOUND);
      await tx.businessIndustryPack.upsert({ where: { businessId_pack: { businessId, pack: 'RETAIL' } }, create: { id: randomUUID(), businessId, pack: 'RETAIL', settings: {} }, update: { enabled: true } });
      const existingProfile = await tx.businessTaxProfile.findFirst({ where: { businessId, effectiveTo: null }, orderBy: { effectiveFrom: 'desc' } });
      const profile = existingProfile
        ? await tx.businessTaxProfile.update({ where: { id: existingProfile.id }, data: { stateCode: dto.stateCode, defaultPlaceOfSupply: dto.stateCode, registration: dto.registration, gstin: dto.gstin ?? null } })
        : await tx.businessTaxProfile.create({ data: { id: randomUUID(), businessId, stateCode: dto.stateCode, defaultPlaceOfSupply: dto.stateCode, registration: dto.registration, gstin: dto.gstin ?? null, effectiveFrom: new Date() } });
      const unit = await tx.unit.upsert({ where: { businessId_code: { businessId, code: 'PCS' } }, create: { id: randomUUID(), businessId, code: 'PCS', name: 'Piece', decimalPlaces: 0 }, update: {} });
      let location = await tx.stockLocation.findFirst({ where: { businessId, branchId: dto.branchId, name: 'Main Store' } });
      if (!location) location = await tx.stockLocation.create({ data: { id: randomUUID(), businessId, branchId: dto.branchId, name: 'Main Store', kind: 'STORE', isSellable: true } });
      const terminalName = dto.terminalName?.trim() || 'Counter 1';
      let terminal = await tx.billingTerminal.findFirst({ where: { businessId, branchId: dto.branchId, name: terminalName } });
      if (!terminal) terminal = await tx.billingTerminal.create({ data: { id: randomUUID(), businessId, branchId: dto.branchId, defaultLocationId: location.id, name: terminalName, invoiceSeriesPrefix: dto.invoicePrefix?.trim().toUpperCase() || 'INV' } });
      await tx.outboxEvent.create({ data: { id: randomUUID(), businessId, branchId: dto.branchId, eventType: 'billing.retail.provisioned', aggregateId: terminal.id, payload: { branchId: dto.branchId, terminalId: terminal.id, locationId: location.id } } });
      return { profile, unit, location, terminal };
    });
  }

  // --- Bulk CSV Import ---------------------------------------------------------

  /**
   * Bulk-import catalogue items from a CSV string.
   *
   * Required CSV headers: name, kind
   * Optional: sku, barcode, hsnSac, mrp, sellingPrice, taxRate, category, unit, openingStock, batchNo, expiryDate
   *
   * Returns a summary: { imported, skipped, errors[] }
   */
  async bulkImportItems(
    businessId: string,
    userId: string,
    csvContent: string,
    defaultLocationId?: string,
  ) {
    const lines = csvContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim());
    const headerLine = lines[0];
    if (!headerLine || lines.length < 2) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, 'CSV must have a header row and at least one data row', 400);
    }

    const headers = headerLine.split(',').map((h) => h.trim().toLowerCase());
    const rows = lines.slice(1);

    const required: string[] = ['name', 'kind'];
    const missing = required.filter((h) => !headers.includes(h));
    if (missing.length > 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, `CSV is missing required columns: ${missing.join(', ')}`, 400);
    }

    const results = { imported: 0, skipped: 0, errors: [] as string[] };

    for (let i = 0; i < rows.length; i++) {
      const rowNum = i + 2;
      const rowText = rows[i];
      if (!rowText) continue;
      const cols = rowText.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const get = (col: string) => (headers.includes(col) ? cols[headers.indexOf(col)] || undefined : undefined);

      try {
        const name = get('name');
        const kind = get('kind')?.toUpperCase();

        if (!name) { results.errors.push(`Row ${rowNum}: name is required`); results.skipped++; continue; }
        if (!kind || !['PRODUCT', 'SERVICE', 'FOOD', 'MEDICINE'].includes(kind)) {
          results.errors.push(`Row ${rowNum}: kind must be PRODUCT|SERVICE|FOOD|MEDICINE (got: ${kind})`);
          results.skipped++;
          continue;
        }

        await this.create(businessId, {
          name,
          kind: kind as ItemKind,
          sku: get('sku'),
          barcode: get('barcode'),
          hsnSac: get('hsnSac'),
          mrp: get('mrp') ? Number(get('mrp')) : undefined,
          sellingPrice: get('sellingPrice') ? Number(get('sellingPrice')) : undefined,
          openingStock: get('openingStock') ? Number(get('openingStock')) : undefined,
          locationId: defaultLocationId,
          batchNo: get('batchNo'),
          expiryDate: get('expiryDate'),
          // baseUnitId will be resolved to default PCS unit by create()
          baseUnitId: '__auto__',
          tracksStock: kind !== 'SERVICE',
          priceIncludesTax: false,
        } as any);

        results.imported++;
      } catch (err: any) {
        results.errors.push(`Row ${rowNum}: ${err?.message || 'Unknown error'}`);
        results.skipped++;
      }
    }

    return results;
  }

  /**
   * Export all active catalogue items as a CSV string for download.
   */
  async exportItemsCsv(businessId: string): Promise<string> {
    const items = await this.tenantDb.forTenant(businessId, (tx) =>
      tx.item.findMany({
        where: { businessId, isActive: true, kind: { not: 'RAW_MATERIAL' } },
        select: {
          name: true,
          kind: true,
          hsnSac: true,
          mrp: true,
          category: { select: { name: true } },
          baseUnit: { select: { code: true } },
          taxRate: { select: { rate: true } },
          variants: {
            select: { sku: true, barcode: true, prices: { where: { validTo: null }, select: { price: true }, take: 1 } },
            take: 1,
          },
        },
        orderBy: { name: 'asc' },
      }),
    );

    const header = 'name,kind,sku,barcode,hsnSac,mrp,sellingPrice,taxRate,category,unit';
    const rows = items.map((item) => {
      const v = item.variants[0];
      return [
        `"${item.name}"`,
        item.kind,
        v?.sku ?? '',
        v?.barcode ?? '',
        item.hsnSac ?? '',
        item.mrp?.toString() ?? '',
        v?.prices[0]?.price?.toString() ?? '',
        item.taxRate?.rate?.toString() ?? '',
        `"${item.category?.name ?? ''}"`,
        item.baseUnit?.code ?? '',
      ].join(',');
    });

    return [header, ...rows].join('\n');
  }
}
