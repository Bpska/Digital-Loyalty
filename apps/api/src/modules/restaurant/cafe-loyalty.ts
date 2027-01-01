import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';

// The owner's loyalty rules for cafe bills: stamp cards, tiers, visit bonus and spending points.
// Everything is worked out here, so the counter, table billing and refunds cannot disagree.

const refuse = (message: string): never => {
  throw new DomainException(ErrorCode.VALIDATION_FAILED, message, HttpStatus.CONFLICT);
};
const money = (value: Prisma.Decimal.Value) => new Prisma.Decimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
const whole = (value: unknown, fallback: number, min = 0) => (Number.isFinite(Number(value)) && Number(value) >= min ? Math.floor(Number(value)) : fallback);

export const indiaDay = (date = new Date()) => new Date(date.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

export interface Tier { tier: string; threshold: number; multiplier: number; perks: string }

export function loyaltyRules(config: unknown) {
  const raw = (config && typeof config === 'object' ? config : {}) as Record<string, any>;
  const card = (raw.stampCard && typeof raw.stampCard === 'object' ? raw.stampCard : {}) as Record<string, any>;
  const tiers: Tier[] = (Array.isArray(raw.tiers) ? raw.tiers : [])
    .filter((entry) => entry && typeof entry.tier === 'string' && entry.tier.trim())
    .map((entry) => ({ tier: String(entry.tier), threshold: whole(entry.threshold, 0), multiplier: Number(entry.multiplier) > 0 ? Number(entry.multiplier) : 1, perks: String(entry.perks ?? '') }))
    .sort((a, b) => a.threshold - b.threshold);
  return {
    stamp: {
      enabled: card.enabled === true && Boolean(String(card.reward ?? '').trim()),
      required: whole(card.stampsRequired, 6, 2),
      reward: String(card.reward ?? '').trim(),
      /** Most that the reward takes off a bill, in rupees. */
      rewardValue: Number(card.rewardValue) > 0 ? Number(card.rewardValue) : 0,
      oncePerDay: card.perBill !== true,
      minBill: Number(card.minBill) > 0 ? Number(card.minBill) : 0,
    },
    tiers,
    // Points earned in this many days decide the tier; 0 means a tier is never lost.
    tierPeriodDays: whole(raw.tierPeriodDays, 365),
    visitBonus: whole(raw.visitBonusPoints, 0),
  };
}

export async function activeProgram(tx: Prisma.TransactionClient, businessId: string) {
  return tx.loyaltyProgram.findFirst({ where: { businessId, isActive: true } });
}

export async function tierFor(tx: Prisma.TransactionClient, businessId: string, walletId: string | undefined, rules: ReturnType<typeof loyaltyRules>) {
  if (!rules.tiers.length || !walletId) return { current: null as Tier | null, points: 0 };
  const since = rules.tierPeriodDays ? new Date(Date.now() - rules.tierPeriodDays * 86400000) : new Date(0);
  const sum = await tx.loyaltyTransaction.aggregate({
    // Refunds take their points back out of the count.
    where: { businessId, walletId, createdAt: { gte: since }, OR: [{ type: 'EARN' }, { type: 'ADJUST', points: { gt: 0 } }, { type: 'REVERSE', sourceType: 'SALES_DOCUMENT' }] },
    _sum: { points: true },
  });
  const points = Math.max(0, sum._sum.points ?? 0);
  return { current: [...rules.tiers].reverse().find((tier) => points >= tier.threshold) ?? null, points };
}

/** The HeyLane account for a ten-digit mobile number. */
export async function customerByPhone(tx: Prisma.TransactionClient, phone: string | undefined) {
  const digits = String(phone ?? '').replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) return null;
  return tx.user.findFirst({ where: { phone: { in: [digits, `+91${digits}`, `91${digits}`] }, deletedAt: null }, select: { id: true, name: true, phone: true } });
}

export async function openStamps(tx: Prisma.TransactionClient, businessId: string, customerId: string) {
  const rows = await tx.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM loyalty_stamps WHERE business_id = ${businessId}::uuid AND customer_id = ${customerId}::uuid AND used_document_id IS NULL`;
  return rows?.[0]?.total ?? 0;
}

/** Once per paid bill: the visit bonus on the first bill of the day, and a stamp. */
export async function recordVisit(tx: Prisma.TransactionClient, businessId: string, customerId: string | null | undefined, documentId: string, total: Prisma.Decimal) {
  if (!customerId || total.lte(0)) return;
  const program = await activeProgram(tx, businessId);
  if (!program) return;
  const rules = loyaltyRules(program.config);
  const day = indiaDay();

  if (rules.visitBonus > 0) {
    const key = `visit:${customerId}:${day}`;
    if (!await tx.loyaltyTransaction.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey: key } } })) {
      const found = await tx.loyaltyWallet.upsert({ where: { businessId_customerId: { businessId, customerId } }, create: { id: uuidv7(), businessId, customerId }, update: {} });
      const wallet = await tx.loyaltyWallet.update({ where: { id: found.id }, data: { pointsBalance: { increment: rules.visitBonus }, lifetimeEarned: { increment: rules.visitBonus }, version: { increment: 1 } } });
      await tx.loyaltyTransaction.create({
        data: {
          id: uuidv7(), businessId, walletId: wallet.id, type: 'EARN', points: rules.visitBonus, balanceAfter: wallet.pointsBalance, monetaryValue: 0,
          sourceType: 'VISIT_BONUS', sourceId: documentId, idempotencyKey: key,
          ...(program.pointsValidityDays ? { expiresAt: new Date(Date.now() + program.pointsValidityDays * 86400000) } : {}),
        },
      });
    }
  }

  if (rules.stamp.enabled && total.gte(rules.stamp.minBill)) {
    const taken = rules.stamp.oncePerDay
      ? await tx.$queryRaw<unknown[]>`SELECT 1 FROM loyalty_stamps WHERE business_id = ${businessId}::uuid AND customer_id = ${customerId}::uuid AND stamp_day = ${day}::date LIMIT 1`
      : [];
    if (!taken?.length) {
      await tx.$executeRaw`INSERT INTO loyalty_stamps (id, business_id, customer_id, document_id, stamp_day)
        VALUES (${uuidv7()}::uuid, ${businessId}::uuid, ${customerId}::uuid, ${documentId}::uuid, ${day}::date) ON CONFLICT (business_id, document_id) DO NOTHING`;
    }
  }
}

export interface RewardRequest { redeemPoints?: number | undefined; useStampReward?: boolean | undefined; customerPhone?: string | undefined }
export interface Rewards {
  total: Prisma.Decimal;
  points: { customerId: string; walletId: string; points: number; amount: Prisma.Decimal } | null;
  stamp: { customerId: string; stamps: number; amount: Prisma.Decimal } | null;
}

/** What the customer chose to spend on this bill, checked against the owner's limits. */
export async function rewardsForBill(tx: Prisma.TransactionClient, businessId: string, request: RewardRequest, base: Prisma.Decimal): Promise<Rewards> {
  const none: Rewards = { total: new Prisma.Decimal(0), points: null, stamp: null };
  const wantPoints = whole(request.redeemPoints, 0);
  if (!wantPoints && !request.useStampReward) return none;
  const customer = await customerByPhone(tx, request.customerPhone) ?? refuse('Enter the mobile number of a HeyLane account to use rewards');
  const program = await activeProgram(tx, businessId) ?? refuse('Loyalty rewards are switched off');
  // Two counters must not spend the same points or stamps.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`reward:${businessId}:${customer.id}`}, 0))`;
  const result: Rewards = { ...none };
  let left = base;

  if (request.useStampReward) {
    const rules = loyaltyRules(program.config);
    if (!rules.stamp.enabled || rules.stamp.rewardValue <= 0) refuse('Set the stamp reward and its value in Loyalty Settings first');
    if (await openStamps(tx, businessId, customer.id) < rules.stamp.required) refuse('The stamp card is not full yet');
    const amount = Prisma.Decimal.min(money(rules.stamp.rewardValue), left);
    result.stamp = { customerId: customer.id, stamps: rules.stamp.required, amount };
    left = left.minus(amount);
  }

  if (wantPoints) {
    const wallet = await tx.loyaltyWallet.findUnique({ where: { businessId_customerId: { businessId, customerId: customer.id } } });
    if (!wallet || wallet.pointsBalance < wantPoints) refuse('The customer does not have that many points');
    if (wantPoints < program.minRedeemPoints) refuse(`At least ${program.minRedeemPoints} points are needed to redeem`);
    const amount = money(new Prisma.Decimal(wantPoints).mul(program.redemptionValuePerPoint));
    const most = money(base.mul(program.maxRedeemPercent).div(100));
    if (amount.gt(most) || amount.gt(left)) refuse(`Points can pay at most ₹${Prisma.Decimal.min(most, left).toFixed(2)} of this bill`);
    result.points = { customerId: customer.id, walletId: wallet!.id, points: wantPoints, amount };
  }

  result.total = (result.stamp?.amount ?? none.total).plus(result.points?.amount ?? 0);
  return result;
}

/** Takes the points and stamps once the bill is paid. Same transaction as the payment. */
export async function spendRewards(tx: Prisma.TransactionClient, businessId: string, rewards: Rewards, documentId: string) {
  if (rewards.points) {
    const { walletId, points, amount } = rewards.points;
    const changed = await tx.loyaltyWallet.updateMany({ where: { id: walletId, businessId, pointsBalance: { gte: points } }, data: { pointsBalance: { decrement: points }, lifetimeRedeemed: { increment: points }, version: { increment: 1 } } });
    if (changed.count !== 1) refuse('The points balance changed. Review the bill again.');
    const wallet = await tx.loyaltyWallet.findUniqueOrThrow({ where: { id: walletId } });
    await tx.loyaltyTransaction.create({
      data: { id: uuidv7(), businessId, walletId, type: 'REDEEM', points: -points, balanceAfter: wallet.pointsBalance, monetaryValue: amount, sourceType: 'SALES_DOCUMENT', sourceId: documentId, idempotencyKey: `redeem:${documentId}` },
    });
  }
  if (rewards.stamp) {
    const { customerId, stamps } = rewards.stamp;
    await tx.$executeRaw`UPDATE loyalty_stamps SET used_document_id = ${documentId}::uuid WHERE id IN (
      SELECT id FROM loyalty_stamps WHERE business_id = ${businessId}::uuid AND customer_id = ${customerId}::uuid AND used_document_id IS NULL ORDER BY created_at LIMIT ${stamps})`;
  }
}

/** A refunded bill gives back what was spent on it and takes back its stamp and visit bonus. */
export async function undoRewards(tx: Prisma.TransactionClient, businessId: string, documentId: string) {
  const spent = await tx.loyaltyTransaction.findUnique({ where: { businessId_idempotencyKey: { businessId, idempotencyKey: `redeem:${documentId}` } } });
  if (spent) {
    const points = -spent.points;
    const wallet = await tx.loyaltyWallet.update({ where: { id: spent.walletId }, data: { pointsBalance: { increment: points }, lifetimeRedeemed: { decrement: points }, version: { increment: 1 } } });
    await tx.loyaltyTransaction.create({
      data: { id: uuidv7(), businessId, walletId: wallet.id, type: 'REVERSE', points, balanceAfter: wallet.pointsBalance, monetaryValue: spent.monetaryValue, sourceType: 'REDEEM_RETURN', sourceId: documentId, idempotencyKey: `unredeem:${documentId}`, expiresAt: new Date(Date.now() + 90 * 86400000) },
    });
  }
  const bonus = await tx.loyaltyTransaction.findFirst({ where: { businessId, sourceType: 'VISIT_BONUS', sourceId: documentId, type: 'EARN' } });
  if (bonus) {
    const wallet = await tx.loyaltyWallet.findUnique({ where: { id: bonus.walletId } });
    const points = Math.min(bonus.points, wallet?.pointsBalance ?? 0);
    if (wallet && points > 0) {
      const updated = await tx.loyaltyWallet.update({ where: { id: wallet.id }, data: { pointsBalance: { decrement: points }, lifetimeEarned: { decrement: points }, version: { increment: 1 } } });
      await tx.loyaltyTransaction.create({
        data: { id: uuidv7(), businessId, walletId: wallet.id, type: 'REVERSE', points: -points, balanceAfter: updated.pointsBalance, monetaryValue: 0, sourceType: 'SALES_DOCUMENT', sourceId: documentId, idempotencyKey: `unvisit:${documentId}` },
      });
    }
  }
  await tx.$executeRaw`DELETE FROM loyalty_stamps WHERE business_id = ${businessId}::uuid AND document_id = ${documentId}::uuid AND used_document_id IS NULL`;
  await tx.$executeRaw`UPDATE loyalty_stamps SET used_document_id = NULL WHERE business_id = ${businessId}::uuid AND used_document_id = ${documentId}::uuid`;
}

/** What the cashier needs to see after typing a customer's mobile number. */
export async function checkoutSummary(tx: Prisma.TransactionClient, businessId: string, phone: string | undefined) {
  const customer = await customerByPhone(tx, phone);
  if (!customer) return { found: false as const };
  const [program, wallet, pass, config] = await Promise.all([
    activeProgram(tx, businessId),
    tx.loyaltyWallet.findUnique({ where: { businessId_customerId: { businessId, customerId: customer.id } } }),
    tx.customerVipPass.findFirst({ where: { businessId, customerId: customer.id, status: 'ACTIVE', validUntil: { gt: new Date() } }, orderBy: { validUntil: 'desc' } }),
    tx.vipPassConfig.findUnique({ where: { businessId } }),
  ]);
  const rules = loyaltyRules(program?.config);
  const tier = await tierFor(tx, businessId, wallet?.id, rules);
  const stamps = rules.stamp.enabled ? await openStamps(tx, businessId, customer.id) : 0;
  const points = wallet?.pointsBalance ?? 0;
  return {
    found: true as const,
    name: customer.name,
    points: program
      ? { balance: points, worth: Number(money(new Prisma.Decimal(points).mul(program.redemptionValuePerPoint))), minRedeem: program.minRedeemPoints, maxPercent: Number(program.maxRedeemPercent), valuePerPoint: Number(program.redemptionValuePerPoint) }
      : null,
    tier: tier.current ? { name: tier.current.tier, perks: tier.current.perks, multiplier: tier.current.multiplier } : null,
    stamps: rules.stamp.enabled ? { have: stamps, need: rules.stamp.required, reward: rules.stamp.reward, rewardValue: rules.stamp.rewardValue, ready: stamps >= rules.stamp.required && rules.stamp.rewardValue > 0 } : null,
    vipPass: pass
      ? {
        passNumber: pass.passNumber, passName: pass.passName, discountType: pass.discountType, discountValue: Number(pass.discountValue),
        validUntil: pass.validUntil.toISOString(), visitsLeft: pass.maxVisits === null ? null : Math.max(0, pass.maxVisits - pass.visitsUsed),
        requireOtp: config?.requireOtpVerification ?? true, requireIdMatch: config?.requireIdMatch ?? true,
      }
      : null,
  };
}
