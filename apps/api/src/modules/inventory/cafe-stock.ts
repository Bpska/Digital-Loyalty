import { Prisma, StockMovementType } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { publishBusinessNotification } from '../business-notifications/publish-business-notification';

type Tx = Prisma.TransactionClient;
const ZERO = new Prisma.Decimal(0);

/** Cafe quantities are stored in the small unit; the large one is only an input convenience. */
export const CAFE_UNITS = {
  G: { base: 'G', factor: 1, name: 'Gram', decimals: 2 },
  KG: { base: 'G', factor: 1000, name: 'Kilogram', decimals: 3 },
  ML: { base: 'ML', factor: 1, name: 'Millilitre', decimals: 2 },
  L: { base: 'ML', factor: 1000, name: 'Litre', decimals: 3 },
  PCS: { base: 'PCS', factor: 1, name: 'Piece', decimals: 0 },
} as const;
export type CafeUnit = keyof typeof CAFE_UNITS;

/** Converts an entered quantity to the material's base unit, or null when the units do not match. */
export function toBaseQty(quantity: Prisma.Decimal.Value, unit: string, baseUnit: string): Prisma.Decimal | null {
  const definition = CAFE_UNITS[unit.toUpperCase() as CafeUnit];
  if (!definition || definition.base !== baseUnit.toUpperCase()) return null;
  return new Prisma.Decimal(quantity).mul(definition.factor).toDecimalPlaces(4, Prisma.Decimal.ROUND_HALF_UP);
}

export async function stockLocationFor(tx: Tx, businessId: string, branchId: string) {
  const found = await tx.stockLocation.findFirst({
    where: { businessId, branchId, isActive: true },
    orderBy: [{ isSellable: 'desc' }, { createdAt: 'asc' }],
  });
  if (found) return found;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'stock-location:' + branchId}, 0))`;
  const again = await tx.stockLocation.findFirst({ where: { businessId, branchId, isActive: true } });
  return again ?? tx.stockLocation.create({ data: { id: uuidv7(), businessId, branchId, name: 'Main Store', kind: 'STORE' } });
}

export interface StockChange {
  businessId: string;
  locationId: string;
  variantId: string;
  /** Signed quantity in the base unit. */
  delta: Prisma.Decimal;
  movement: StockMovementType;
  refType: string;
  refId: string;
  actorId: string;
  /** Purchase price per base unit; updates the average cost when stock comes in. */
  unitCost?: Prisma.Decimal | undefined;
  reversalOfId?: string;
  /** Vendor a purchase was made from. */
  supplierId?: string | undefined;
  purchaseAmount?: Prisma.Decimal | undefined;
}

/** The only write path for cafe stock: a balance change always has a matching ledger row. */
export async function applyStockChange(tx: Tx, change: StockChange) {
  const { businessId, locationId, variantId, delta } = change;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`stock:${locationId}:${variantId}`}, 0))`;
  const current = await tx.stockBalance.findFirst({ where: { businessId, locationId, variantId, batchId: null } });
  const before = current?.onHand ?? ZERO;
  const after = before.plus(delta);
  let avgCost = current?.avgCost ?? ZERO;
  if (delta.gt(0) && change.unitCost && change.unitCost.gt(0)) {
    const held = Prisma.Decimal.max(before, ZERO);
    avgCost = held.mul(avgCost).plus(delta.mul(change.unitCost)).div(held.plus(delta)).toDecimalPlaces(4, Prisma.Decimal.ROUND_HALF_UP);
  }
  const balance = current
    ? await tx.stockBalance.update({ where: { id: current.id }, data: { onHand: after, avgCost, version: { increment: 1 } } })
    : await tx.stockBalance.create({ data: { id: uuidv7(), businessId, locationId, variantId, onHand: after, avgCost } });
  await tx.stockLedger.create({
    data: {
      id: uuidv7(), businessId, locationId, balanceId: balance.id, variantId, qtyDelta: delta,
      unitCost: change.unitCost ?? avgCost, movementType: change.movement, refType: change.refType,
      refId: change.refId, actorId: change.actorId, reversalOfId: change.reversalOfId ?? null, supplierId: change.supplierId ?? null, purchaseAmount: change.purchaseAmount ?? null,
    },
  });
  return { before, after };
}

/** Raises one alert per material per day when stock crosses its minimum level. */
export async function alertIfLow(tx: Tx, businessId: string, locationId: string, variantId: string, before: Prisma.Decimal, after: Prisma.Decimal) {
  const rule = await tx.reorderRule.findFirst({ where: { businessId, locationId, variantId, isActive: true } })
    ?? await tx.reorderRule.findFirst({ where: { businessId, variantId, isActive: true }, orderBy: { id: 'desc' } });
  if (!rule || rule.minQty.lte(0) || after.gt(rule.minQty) || before.lte(rule.minQty)) return;
  const variant = await tx.itemVariant.findFirst({ where: { id: variantId, businessId }, include: { item: { include: { baseUnit: true } } } });
  if (!variant) return;
  const unit = variant.item.baseUnit.code.toLowerCase();
  await publishBusinessNotification(tx, {
    businessId,
    sourceKey: `low-stock:${variantId}:${new Date().toISOString().slice(0, 10)}`,
    kind: 'CAFE',
    title: `Low stock: ${variant.item.name}`,
    message: `${variant.item.name} is down to ${after.toDecimalPlaces(2).toString()} ${unit} (minimum ${rule.minQty.toDecimalPlaces(2).toString()} ${unit}).`,
    actionPath: '/cafe/stock/items',
  });
}

export interface SoldLine { variantId: string; qty: Prisma.Decimal; modifiers?: Prisma.JsonValue }

/**
 * Deducts what a set of sold menu lines uses: recipe ingredients, or the item itself when it is
 * a stock-tracked product. Items without a recipe are skipped, so selling never fails on stock.
 * Stock may go negative; the evening count reconciles it.
 */
export async function consumeForSale(tx: Tx, input: { businessId: string; branchId: string; actorId: string; lines: SoldLine[]; refType: string; refId: string }) {
  const { businessId, branchId, lines } = input;
  if (!lines.length) return;
  const variants = await tx.itemVariant.findMany({ where: { businessId, id: { in: lines.map((line) => line.variantId) } }, include: { item: true } });
  const variantById = new Map(variants.map((variant) => [variant.id, variant]));
  const recipes = await tx.recipe.findMany({ where: { businessId, isActive: true, itemId: { in: variants.map((variant) => variant.itemId) } } });
  const recipeLines = recipes.length ? await tx.recipeLine.findMany({ where: { businessId, recipeId: { in: recipes.map((recipe) => recipe.id) } } }) : [];

  const needs = new Map<string, { qty: Prisma.Decimal; movement: StockMovementType }>();
  const need = (variantId: string, qty: Prisma.Decimal, movement: StockMovementType) =>
    needs.set(variantId, { qty: qty.plus(needs.get(variantId)?.qty ?? ZERO), movement });

  for (const line of lines) {
    const variant = variantById.get(line.variantId);
    if (!variant) continue;
    const recipe = recipes.find((entry) => entry.itemId === variant.itemId);
    if (recipe && recipe.yieldQty.gt(0)) {
      for (const ingredient of recipeLines.filter((entry) => entry.recipeId === recipe.id)) {
        const qty = line.qty.div(recipe.yieldQty).mul(ingredient.qty).mul(ingredient.wastagePct.div(100).plus(1));
        need(ingredient.ingredientVariantId, qty.toDecimalPlaces(4, Prisma.Decimal.ROUND_HALF_UP), StockMovementType.RECIPE_CONSUMPTION);
      }
    } else if (variant.item.tracksStock && variant.item.kind === 'GOODS') {
      need(variant.id, line.qty, StockMovementType.SALE);
    }
  }
  // Extras such as an additional shot use their own ingredient.
  const chosen = lines.flatMap((line) => (Array.isArray(line.modifiers) ? line.modifiers : []).map((entry) => ({ id: String((entry as Prisma.JsonObject)?.id ?? ''), qty: line.qty })).filter((entry) => entry.id));
  if (chosen.length) {
    const modifiers = await tx.modifier.findMany({ where: { businessId, id: { in: chosen.map((entry) => entry.id) } } });
    for (const entry of chosen) {
      const modifier = modifiers.find((candidate) => candidate.id === entry.id);
      if (modifier?.ingredientVariantId && modifier.ingredientQty) need(modifier.ingredientVariantId, entry.qty.mul(modifier.ingredientQty).toDecimalPlaces(4), StockMovementType.RECIPE_CONSUMPTION);
    }
  }
  if (!needs.size) return;

  const location = await stockLocationFor(tx, businessId, branchId);
  // Sorted so two orders sharing ingredients take their locks in the same order.
  for (const [variantId, entry] of [...needs].sort(([a], [b]) => a.localeCompare(b))) {
    const { before, after } = await applyStockChange(tx, {
      businessId, locationId: location.id, variantId, delta: entry.qty.negated(), movement: entry.movement,
      refType: input.refType, refId: input.refId, actorId: input.actorId,
    });
    await alertIfLow(tx, businessId, location.id, variantId, before, after);
  }
}

/** Puts back what a reference consumed. Safe to call twice. */
export async function returnConsumed(tx: Tx, businessId: string, refType: string, refId: string, actorId: string) {
  const entries = await tx.stockLedger.findMany({ where: { businessId, refType, refId }, orderBy: { variantId: 'asc' } });
  const reversed = new Set(entries.map((entry) => entry.reversalOfId).filter(Boolean));
  for (const entry of entries) {
    if (entry.reversalOfId || reversed.has(entry.id) || entry.qtyDelta.gte(0)) continue;
    await applyStockChange(tx, {
      businessId, locationId: entry.locationId, variantId: entry.variantId, delta: entry.qtyDelta.negated(),
      movement: entry.movementType, refType, refId, actorId, reversalOfId: entry.id,
    });
  }
}
