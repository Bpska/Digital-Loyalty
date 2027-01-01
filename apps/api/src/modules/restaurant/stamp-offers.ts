import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';

// Stamp offers: a business publishes one, a guest claims it, each qualifying paid bill stamps the
// claim, and the reward is given on the bill that completes it. Every panel bills through these
// same rules.

/** A full card that was not used gets this long after its deadline. */
export const FULL_CARD_GRACE_DAYS = 30;

type Tx = Prisma.TransactionClient;
export type RewardType = 'AMOUNT' | 'PERCENT' | 'ITEM';

export interface StampOffer {
  id: string; businessId: string; title: string; stampsRequired: number; rewardType: RewardType; rewardText: string;
  rewardValue: number; minBill: number; oncePerDay: boolean; claimLimit: number | null; endsAt: Date;
  daysToComplete: number; closedAt: Date | null; createdAt: Date;
}
export interface GuestCard {
  claimId: string; offerId: string; businessId: string; title: string; have: number; need: number; rewardType: RewardType;
  rewardText: string; rewardValue: number; minBill: number; oncePerDay: boolean; stampedToday: boolean;
  claimedAt: Date; expiresAt: Date; redeemedAt: Date | null;
}
export interface OfferInput {
  title: string; stampsRequired: number; rewardType: RewardType; rewardText: string; rewardValue?: number | undefined;
  minBill?: number | undefined; oncePerDay?: boolean | undefined; claimLimit?: number | null | undefined; endsAt: string; daysToComplete: number;
}

const refuse = (message: string, status = HttpStatus.CONFLICT): never => {
  throw new DomainException(ErrorCode.VALIDATION_FAILED, message, status);
};
const indiaDay = (date = new Date()) => new Date(date.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
export const isOpen = (offer: Pick<StampOffer, 'closedAt' | 'endsAt'>, now = new Date()) => !offer.closedAt && offer.endsAt > now;

const OFFER = Prisma.sql`o.id, o.business_id AS "businessId", o.title, o.stamps_required AS "stampsRequired", o.reward_type AS "rewardType",
  o.reward_text AS "rewardText", o.reward_value::float8 AS "rewardValue", o.min_bill::float8 AS "minBill", o.once_per_day AS "oncePerDay",
  o.claim_limit AS "claimLimit", o.ends_at AS "endsAt", o.days_to_complete AS "daysToComplete", o.closed_at AS "closedAt", o.created_at AS "createdAt"`;

export function listOffers(tx: Tx, businessId: string) {
  return tx.$queryRaw<(StampOffer & { claimed: number; used: number })[]>`
    SELECT ${OFFER},
      (SELECT count(*)::int FROM stamp_claims c WHERE c.offer_id = o.id) AS claimed,
      (SELECT count(*)::int FROM stamp_claims c WHERE c.offer_id = o.id AND c.redeemed_at IS NOT NULL) AS used
    FROM stamp_offers o WHERE o.business_id = ${businessId}::uuid ORDER BY o.created_at DESC LIMIT 50`;
}

async function offerById(tx: Tx, offerId: string) {
  const rows = await tx.$queryRaw<StampOffer[]>`SELECT ${OFFER} FROM stamp_offers o WHERE o.id = ${offerId}::uuid`;
  return rows[0] ?? refuse('That stamp offer does not exist', HttpStatus.NOT_FOUND);
}

/** Serialises changes to a business's offers, so two can never be open together. */
const lockOffers = (tx: Tx, businessId: string) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'stamp-offers:' + businessId}, 0))`;

async function assertNoOtherOpen(tx: Tx, businessId: string, exceptId = '00000000-0000-0000-0000-000000000000') {
  const rows = await tx.$queryRaw<unknown[]>`SELECT 1 FROM stamp_offers WHERE business_id = ${businessId}::uuid AND id <> ${exceptId}::uuid AND closed_at IS NULL AND ends_at > now() LIMIT 1`;
  if (rows.length) refuse('A stamp offer is already running. Close it, or wait for it to end.');
}

export async function createOffer(tx: Tx, businessId: string, input: OfferInput) {
  const endsAt = new Date(input.endsAt);
  if (!(endsAt > new Date())) refuse('The last date to claim must be in the future', HttpStatus.BAD_REQUEST);
  const value = input.rewardType === 'ITEM' ? 0 : Number(input.rewardValue ?? 0);
  if (input.rewardType !== 'ITEM' && !(value > 0)) refuse('Enter how much the discount takes off', HttpStatus.BAD_REQUEST);
  if (input.rewardType === 'PERCENT' && value > 100) refuse('A discount cannot be more than 100%', HttpStatus.BAD_REQUEST);
  await lockOffers(tx, businessId);
  await assertNoOtherOpen(tx, businessId);
  const id = uuidv7();
  await tx.$executeRaw`
    INSERT INTO stamp_offers (id, business_id, title, stamps_required, reward_type, reward_text, reward_value, min_bill, once_per_day, claim_limit, ends_at, days_to_complete)
    VALUES (${id}::uuid, ${businessId}::uuid, ${input.title.trim()}, ${input.stampsRequired}, ${input.rewardType}, ${input.rewardText.trim()},
      ${value}, ${Number(input.minBill ?? 0)}, ${input.oncePerDay !== false}, ${input.claimLimit ?? null}, ${endsAt}, ${input.daysToComplete})`;
  return offerById(tx, id);
}

/** Only the business moves the last date to claim, and only later. */
export async function extendOffer(tx: Tx, businessId: string, offerId: string, endsAt: string) {
  await lockOffers(tx, businessId);
  const offer = await offerById(tx, offerId);
  if (offer.businessId !== businessId) refuse('That stamp offer does not exist', HttpStatus.NOT_FOUND);
  const next = new Date(endsAt);
  if (!(next > offer.endsAt && next > new Date())) refuse('Choose a later date than the present one', HttpStatus.BAD_REQUEST);
  await assertNoOtherOpen(tx, businessId, offerId);
  await tx.$executeRaw`UPDATE stamp_offers SET ends_at = ${next}, closed_at = NULL WHERE id = ${offerId}::uuid AND business_id = ${businessId}::uuid`;
  return offerById(tx, offerId);
}

/** Stops new claims now. Cards already claimed carry on to their own deadline. */
export async function closeOffer(tx: Tx, businessId: string, offerId: string) {
  await tx.$executeRaw`UPDATE stamp_offers SET closed_at = coalesce(closed_at, now()) WHERE id = ${offerId}::uuid AND business_id = ${businessId}::uuid`;
  return { closed: true };
}

export async function claimOffer(tx: Tx, offerId: string, customerId: string) {
  const found = await offerById(tx, offerId);
  // The claim limit and the guest's own claims are counted under one lock.
  await lockOffers(tx, found.businessId);
  const offer = await offerById(tx, offerId);
  if (!isOpen(offer)) refuse('This offer is no longer open');
  const [counts] = await tx.$queryRaw<{ total: number; mine: number }[]>`
    SELECT count(*)::int AS total,
      (count(*) FILTER (WHERE customer_id = ${customerId}::uuid AND redeemed_at IS NULL AND expires_at > now()))::int AS mine
    FROM stamp_claims WHERE offer_id = ${offerId}::uuid`;
  if (counts!.mine) refuse('You have already claimed this offer');
  if (offer.claimLimit !== null && counts!.total >= offer.claimLimit) refuse('All cards for this offer have been claimed');
  const id = uuidv7();
  await tx.$executeRaw`
    INSERT INTO stamp_claims (id, business_id, offer_id, customer_id, expires_at)
    VALUES (${id}::uuid, ${offer.businessId}::uuid, ${offerId}::uuid, ${customerId}::uuid, now() + make_interval(days => ${offer.daysToComplete}::int))`;
  return { claimId: id };
}

/** A guest's cards. With no business, every business's (for the customer app). */
export function guestCards(tx: Tx, customerId: string, businessId?: string, includeFinished = false) {
  const forBusiness = businessId ? Prisma.sql`AND c.business_id = ${businessId}::uuid` : Prisma.empty;
  const open = includeFinished ? Prisma.empty : Prisma.sql`AND c.redeemed_at IS NULL AND c.expires_at > now()`;
  return tx.$queryRaw<GuestCard[]>`
    SELECT c.id AS "claimId", o.id AS "offerId", c.business_id AS "businessId", o.title, o.stamps_required AS need,
      o.reward_type AS "rewardType", o.reward_text AS "rewardText", o.reward_value::float8 AS "rewardValue",
      o.min_bill::float8 AS "minBill", o.once_per_day AS "oncePerDay", c.claimed_at AS "claimedAt", c.expires_at AS "expiresAt", c.redeemed_at AS "redeemedAt",
      (SELECT count(*)::int FROM loyalty_stamps s WHERE s.claim_id = c.id) AS have,
      EXISTS (SELECT 1 FROM loyalty_stamps s WHERE s.claim_id = c.id AND s.stamp_day = ${indiaDay()}::date) AS "stampedToday"
    FROM stamp_claims c JOIN stamp_offers o ON o.id = c.offer_id
    WHERE c.customer_id = ${customerId}::uuid ${forBusiness} ${open}
    ORDER BY c.claimed_at LIMIT 100`;
}

const canStamp = (card: GuestCard) => card.have < card.need && !(card.oncePerDay && card.stampedToday);
/** Full already, or this visit's stamp fills it: the reward goes on this bill. */
export const rewardReady = (card: GuestCard) => card.have >= card.need || (card.have === card.need - 1 && canStamp(card));

export const cardStatus = (card: GuestCard, now = new Date()) =>
  card.redeemedAt ? 'USED' : card.expiresAt <= now ? 'EXPIRED' : card.have >= card.need ? 'READY' : 'ACTIVE';

async function addStamp(tx: Tx, businessId: string, customerId: string, card: GuestCard, documentId: string) {
  const added = await tx.$executeRaw`
    INSERT INTO loyalty_stamps (id, business_id, customer_id, document_id, stamp_day, claim_id)
    VALUES (${uuidv7()}::uuid, ${businessId}::uuid, ${customerId}::uuid, ${documentId}::uuid, ${indiaDay()}::date, ${card.claimId}::uuid)
    ON CONFLICT (business_id, document_id, claim_id) DO NOTHING`;
  if (added && card.have + 1 === card.need) {
    await tx.$executeRaw`UPDATE stamp_claims SET completed_at = now(), expires_at = expires_at + make_interval(days => ${FULL_CARD_GRACE_DAYS}::int) WHERE id = ${card.claimId}::uuid AND completed_at IS NULL`;
  }
}

/** One stamp on every open card the paid bill qualifies for. */
export async function stampVisit(tx: Tx, businessId: string, customerId: string, documentId: string, total: Prisma.Decimal) {
  for (const card of await guestCards(tx, customerId, businessId)) {
    if (canStamp(card) && total.gte(card.minBill)) await addStamp(tx, businessId, customerId, card, documentId);
  }
}

/** What the chosen card takes off a bill of `base`, after checking it really can be used. */
export async function rewardFromCard(tx: Tx, businessId: string, customerId: string, claimId: string, base: Prisma.Decimal) {
  const card = (await guestCards(tx, customerId, businessId)).find((entry) => entry.claimId === claimId)
    ?? refuse('This stamp card has expired or was already used');
  if (!rewardReady(card)) refuse('The stamp card is not full yet');
  if (card.have < card.need && base.lt(card.minBill)) refuse(`This bill is below ₹${card.minBill}, so it does not earn the last stamp`);
  const off = card.rewardType === 'AMOUNT' ? new Prisma.Decimal(card.rewardValue)
    : card.rewardType === 'PERCENT' ? base.mul(card.rewardValue).div(100) : new Prisma.Decimal(0);
  return { card, amount: Prisma.Decimal.min(off.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP), base) };
}

/** Marks the card claimed once the bill is paid, filling its last stamp from this bill. */
export async function redeemCard(tx: Tx, businessId: string, customerId: string, card: GuestCard, documentId: string) {
  if (card.have < card.need) await addStamp(tx, businessId, customerId, card, documentId);
  const done = await tx.$executeRaw`UPDATE stamp_claims SET redeemed_at = now(), redeemed_document_id = ${documentId}::uuid WHERE id = ${card.claimId}::uuid AND business_id = ${businessId}::uuid AND redeemed_at IS NULL`;
  if (done !== 1) refuse('This stamp card was just used on another bill');
}

/** A refunded bill gives back the reward and takes back the stamps it added. */
export async function undoStamps(tx: Tx, businessId: string, documentId: string) {
  await tx.$executeRaw`UPDATE stamp_claims SET redeemed_at = NULL, redeemed_document_id = NULL WHERE business_id = ${businessId}::uuid AND redeemed_document_id = ${documentId}::uuid`;
  const touched = await tx.$queryRaw<{ claimId: string }[]>`DELETE FROM loyalty_stamps WHERE business_id = ${businessId}::uuid AND document_id = ${documentId}::uuid AND claim_id IS NOT NULL RETURNING claim_id AS "claimId"`;
  for (const { claimId } of touched) {
    await tx.$executeRaw`
      UPDATE stamp_claims c SET completed_at = NULL, expires_at = c.expires_at - make_interval(days => ${FULL_CARD_GRACE_DAYS}::int)
      FROM stamp_offers o WHERE c.id = ${claimId}::uuid AND o.id = c.offer_id AND c.completed_at IS NOT NULL
        AND (SELECT count(*) FROM loyalty_stamps s WHERE s.claim_id = c.id) < o.stamps_required`;
  }
}

/** Full cards still waiting for their reward, for the owner's overview. */
export async function cardsWaiting(tx: Tx, businessId: string) {
  const rows = await tx.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM stamp_claims WHERE business_id = ${businessId}::uuid AND completed_at IS NOT NULL AND redeemed_at IS NULL AND expires_at > now()`;
  return rows[0]?.total ?? 0;
}
