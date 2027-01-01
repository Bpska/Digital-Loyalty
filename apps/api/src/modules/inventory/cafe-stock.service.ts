import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, StockMovementType } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { alertIfLow, applyStockChange, CAFE_UNITS, stockLocationFor, toBaseQty } from './cafe-stock';
import type { CountDto, CreateMaterialDto, RecipeDto, StockEntryDto, UpdateMaterialDto } from './dto/cafe-stock.dto';

type Tx = Prisma.TransactionClient;
const dec = (value: number) => new Prisma.Decimal(value);
const ZERO = new Prisma.Decimal(0);
/** The table requires max >= min and a positive reorder quantity. */
const reorderLevels = (minQty: Prisma.Decimal) => ({ minQty, maxQty: minQty.mul(2), reorderQty: minQty.gt(0) ? minQty : new Prisma.Decimal(1) });
const invalid = (message: string): never => { throw new DomainException(ErrorCode.VALIDATION_FAILED, message, HttpStatus.BAD_REQUEST); };
const notFound = (message: string): never => { throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, message, HttpStatus.NOT_FOUND); };

@Injectable()
export class CafeStockService {
  constructor(private readonly tenants: TenantPrismaService) {}

  private run<T>(businessId: string, branchId: string | undefined, work: (tx: Tx, locationId: string, branch: string) => Promise<T>) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const branch = await tx.branch.findFirst({
        where: { businessId, deletedAt: null, ...(branchId ? { id: branchId } : {}) },
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        select: { id: true },
      }) ?? notFound('Branch not found');
      const location = await stockLocationFor(tx, businessId, branch.id);
      return work(tx, location.id, branch.id);
    });
  }

  private async material(tx: Tx, businessId: string, id: string) {
    return await tx.itemVariant.findFirst({ where: { id, businessId, item: { kind: 'RAW_MATERIAL' } }, include: { item: { include: { baseUnit: true } } } })
      ?? notFound('Raw material not found');
  }

  private quantity(value: number, unit: string, baseUnit: string) {
    return toBaseQty(value, unit, baseUnit) ?? invalid(`Unit ${unit} cannot be used for a material measured in ${baseUnit.toLowerCase()}`);
  }

  overview(businessId: string, branchId?: string) {
    return this.run(businessId, branchId, async (tx, locationId, branch) => {
      const variants = await tx.itemVariant.findMany({
        where: { businessId, item: { kind: 'RAW_MATERIAL', isActive: true } },
        include: { item: { include: { baseUnit: true } }, balances: { where: { locationId } } },
        orderBy: { item: { name: 'asc' } },
      });
      const rules = await tx.reorderRule.findMany({ where: { businessId, locationId } });
      const otherRules = await tx.reorderRule.findMany({ where: { businessId, isActive: true }, orderBy: { id: 'desc' } });
      const materials = variants.map((variant) => {
        const onHand = variant.balances.reduce((total, balance) => total.plus(balance.onHand), ZERO);
        const avgCost = variant.balances[0]?.avgCost ?? ZERO;
        const minQty = (rules.find((rule) => rule.variantId === variant.id) ?? otherRules.find((rule) => rule.variantId === variant.id))?.minQty ?? ZERO;
        return {
          id: variant.id,
          name: variant.item.name,
          unit: variant.item.baseUnit.code,
          onHand: Number(onHand),
          minQty: Number(minQty),
          avgCost: Number(avgCost),
          value: Number(Prisma.Decimal.max(onHand, ZERO).mul(avgCost).toDecimalPlaces(2)),
          status: onHand.lte(0) ? 'OUT' : minQty.gt(0) && onHand.lte(minQty) ? 'LOW' : 'OK',
        };
      });
      return {
        branchId: branch,
        materials,
        lowCount: materials.filter((material) => material.status !== 'OK').length,
        totalValue: Number(materials.reduce((total, material) => total + material.value, 0).toFixed(2)),
      };
    });
  }

  createMaterial(businessId: string, actorId: string, dto: CreateMaterialDto) {
    return this.run(businessId, dto.branchId, async (tx, locationId) => {
      if (dto.supplierId) {
        if (!await tx.supplier.findFirst({ where: { id: dto.supplierId, businessId, isActive: true } })) notFound('Vendor not found');
        if (!dto.openingQty || !dto.totalCost) invalid('Enter the quantity and amount bought from the vendor');
      }
      const definition = CAFE_UNITS[dto.unit];
      const base = CAFE_UNITS[definition.base];
      const name = dto.name.trim();
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`material:${businessId}`}, 0))`;
      if (await tx.item.findFirst({ where: { businessId, kind: 'RAW_MATERIAL', isActive: true, name: { equals: name, mode: 'insensitive' } } })) invalid(`${name} already exists`);
      const unit = await tx.unit.upsert({
        where: { businessId_code: { businessId, code: definition.base } },
        create: { id: uuidv7(), businessId, code: definition.base, name: base.name, decimalPlaces: base.decimals },
        update: {},
      });
      const itemId = uuidv7();
      const variantId = uuidv7();
      await tx.item.create({ data: { id: itemId, businessId, baseUnitId: unit.id, name, kind: 'RAW_MATERIAL', tracksStock: true } });
      await tx.itemVariant.create({ data: { id: variantId, businessId, itemId, name: 'Default', sku: `RM-${variantId.replaceAll('-', '').slice(-12)}` } });
      if (dto.minQty) {
        await tx.reorderRule.create({ data: { id: uuidv7(), businessId, locationId, variantId, ...reorderLevels(this.quantity(dto.minQty, dto.unit, definition.base)) } });
      }
      if (dto.openingQty) {
        const qty = this.quantity(dto.openingQty, dto.unit, definition.base);
        await applyStockChange(tx, {
          businessId, locationId, variantId, delta: qty, movement: dto.supplierId ? StockMovementType.PURCHASE : StockMovementType.OPENING, refType: 'Material', refId: variantId, actorId,
          supplierId: dto.supplierId,
          purchaseAmount: dto.supplierId ? dec(dto.totalCost!) : undefined,
          unitCost: dto.totalCost ? dec(dto.totalCost).div(qty).toDecimalPlaces(4) : undefined,
        });
      }
      return { id: variantId };
    });
  }

  updateMaterial(businessId: string, id: string, dto: UpdateMaterialDto) {
    return this.run(businessId, dto.branchId, async (tx, locationId) => {
      const material = await this.material(tx, businessId, id);
      if (dto.name !== undefined || dto.isActive !== undefined) {
        if (dto.isActive === false) {
          const used = await tx.recipeLine.findFirst({ where: { businessId, ingredientVariantId: id } });
          if (used) invalid('This material is used in a recipe. Remove it from the recipe first.');
        }
        await tx.item.update({ where: { id: material.itemId }, data: { ...(dto.name !== undefined ? { name: dto.name.trim() } : {}), ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}) } });
      }
      if (dto.minQty !== undefined) {
        const levels = reorderLevels(dec(dto.minQty));
        await tx.reorderRule.upsert({
          where: { businessId_locationId_variantId: { businessId, locationId, variantId: id } },
          create: { id: uuidv7(), businessId, locationId, variantId: id, ...levels },
          update: { ...levels, isActive: true },
        });
      }
      return { id };
    });
  }

  addEntry(businessId: string, actorId: string, id: string, dto: StockEntryDto) {
    return this.run(businessId, dto.branchId, async (tx, locationId) => {
      const material = await this.material(tx, businessId, id);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${dto.requestId}, 0))`;
      // A retried or double-clicked submission carries the same request id and is ignored.
      if (await tx.stockLedger.findFirst({ where: { businessId, refType: 'StockEntry', refId: dto.requestId } })) return { id, duplicate: true };
      const qty = this.quantity(dto.quantity, dto.unit, material.item.baseUnit.code);
      const purchase = dto.type === 'PURCHASE';
      if (purchase && dto.supplierId) {
        if (!await tx.supplier.findFirst({ where: { id: dto.supplierId, businessId, isActive: true } })) notFound('Vendor not found');
        // Without the price there is nothing to add to what is owed.
        if (!dto.totalCost) invalid('Enter the amount for a purchase from a vendor');
      }
      const { before, after } = await applyStockChange(tx, {
        businessId, locationId, variantId: id, delta: purchase ? qty : qty.negated(),
        movement: purchase ? StockMovementType.PURCHASE : StockMovementType.WASTAGE,
        refType: 'StockEntry', refId: dto.requestId, actorId,
        supplierId: purchase ? dto.supplierId : undefined,
        purchaseAmount: purchase && dto.totalCost ? dec(dto.totalCost) : undefined,
        unitCost: purchase && dto.totalCost ? dec(dto.totalCost).div(qty).toDecimalPlaces(4) : undefined,
      });
      await alertIfLow(tx, businessId, locationId, id, before, after);
      return { id, onHand: Number(after) };
    });
  }

  recipes(businessId: string) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const items = await tx.item.findMany({ where: { businessId, kind: { in: ['RECIPE', 'GOODS'] }, isActive: true }, select: { id: true, name: true, category: { select: { name: true } } }, orderBy: { name: 'asc' } });
      const recipes = await tx.recipe.findMany({ where: { businessId, isActive: true } });
      const lines = recipes.length ? await tx.recipeLine.findMany({ where: { businessId, recipeId: { in: recipes.map((recipe) => recipe.id) } } }) : [];
      return items.map((item) => {
        const recipe = recipes.find((entry) => entry.itemId === item.id);
        return {
          itemId: item.id,
          name: item.name,
          category: item.category?.name ?? '',
          lines: recipe ? lines.filter((line) => line.recipeId === recipe.id).map((line) => ({ materialId: line.ingredientVariantId, quantity: Number(line.qty.div(recipe.yieldQty).toDecimalPlaces(4)) })) : [],
        };
      });
    });
  }

  saveRecipe(businessId: string, itemId: string, dto: RecipeDto) {
    return this.tenants.forTenant(businessId, async (tx) => {
      if (!await tx.item.findFirst({ where: { id: itemId, businessId, kind: { in: ['RECIPE', 'GOODS'] } } })) notFound('Menu item not found');
      if (new Set(dto.lines.map((line) => line.materialId)).size !== dto.lines.length) invalid('Each material can appear only once in a recipe');
      const rows: { ingredientVariantId: string; unitId: string; qty: Prisma.Decimal }[] = [];
      for (const line of dto.lines) {
        const material = await this.material(tx, businessId, line.materialId);
        rows.push({ ingredientVariantId: material.id, unitId: material.item.baseUnitId, qty: this.quantity(line.quantity, line.unit, material.item.baseUnit.code) });
      }
      const recipe = await tx.recipe.upsert({
        where: { businessId_itemId: { businessId, itemId } },
        create: { id: uuidv7(), businessId, itemId },
        update: { yieldQty: dec(1), version: { increment: 1 }, isActive: rows.length > 0 },
      });
      await tx.recipeLine.deleteMany({ where: { businessId, recipeId: recipe.id } });
      if (rows.length) await tx.recipeLine.createMany({ data: rows.map((row) => ({ id: uuidv7(), businessId, recipeId: recipe.id, ...row })) });
      return { itemId, lines: rows.length };
    });
  }

  submitCount(businessId: string, actorId: string, dto: CountDto) {
    return this.run(businessId, dto.branchId, async (tx, locationId) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${dto.requestId}, 0))`;
      if (await tx.stockCount.findFirst({ where: { id: dto.requestId, businessId } })) return { id: dto.requestId, duplicate: true };
      if (new Set(dto.lines.map((line) => line.materialId)).size !== dto.lines.length) invalid('Each material can be counted only once');
      const now = new Date();
      await tx.stockCount.create({ data: { id: dto.requestId, businessId, locationId, countNo: `SC-${dto.requestId}`, status: 'POSTED', createdBy: actorId, submittedAt: now, postedAt: now } });
      // Sorted to share the lock order used by sales.
      for (const line of [...dto.lines].sort((a, b) => a.materialId.localeCompare(b.materialId))) {
        const material = await this.material(tx, businessId, line.materialId);
        const counted = this.quantity(line.counted, line.unit, material.item.baseUnit.code);
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`stock:${locationId}:${material.id}`}, 0))`;
        const balance = await tx.stockBalance.findFirst({ where: { businessId, locationId, variantId: material.id, batchId: null } });
        const system = balance?.onHand ?? ZERO;
        const variance = counted.minus(system);
        await tx.stockCountLine.create({ data: { id: uuidv7(), businessId, countId: dto.requestId, variantId: material.id, systemQty: system, countedQty: counted, varianceQty: variance, reason: line.reason?.trim() || null } });
        if (variance.isZero()) continue;
        const { before, after } = await applyStockChange(tx, { businessId, locationId, variantId: material.id, delta: variance, movement: StockMovementType.COUNT_VARIANCE, refType: 'StockCount', refId: dto.requestId, actorId });
        await alertIfLow(tx, businessId, locationId, material.id, before, after);
      }
      return { id: dto.requestId };
    });
  }

  counts(businessId: string, branchId?: string) {
    return this.run(businessId, branchId, async (tx, locationId) => {
      const counts = await tx.stockCount.findMany({ where: { businessId, locationId }, orderBy: { createdAt: 'desc' }, take: 30 });
      const lines = counts.length ? await tx.stockCountLine.findMany({ where: { businessId, countId: { in: counts.map((count) => count.id) } } }) : [];
      const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: [...new Set(lines.map((line) => line.variantId))] } }, include: { item: { include: { baseUnit: true } } } });
      const users = await tx.user.findMany({ where: { id: { in: [...new Set(counts.map((count) => count.createdBy))] } }, select: { id: true, name: true } });
      return counts.map((count) => ({
        id: count.id,
        createdAt: count.createdAt,
        countedBy: users.find((user) => user.id === count.createdBy)?.name ?? 'Staff',
        lines: lines.filter((line) => line.countId === count.id).map((line) => {
          const variant = variants.find((entry) => entry.id === line.variantId);
          return {
            materialId: line.variantId,
            name: variant?.item.name ?? 'Removed material',
            unit: variant?.item.baseUnit.code ?? '',
            system: Number(line.systemQty),
            counted: Number(line.countedQty),
            variance: Number(line.varianceQty),
            reason: line.reason ?? '',
          };
        }),
      }));
    });
  }
}
