import { Prisma } from '@prisma/client';
import type { PrismaService } from '../../database/prisma.service';

// Lane Chat and Lane Vibe reviews, stored in their own tables. Every write touches only its own
// rows, so two messages or reviews arriving together can no longer overwrite each other.

export interface ChatMessage {
  id: string; sender: string; senderName: string | null; text: string; type: string;
  metadata: Record<string, unknown>; createdAt: string; seen: boolean; seenAt: string | null;
}
export interface ChatThread {
  id: string; businessId: string; businessName: string; customerId: string | null; customerName: string;
  customerPhone: string | null; channel: string; type?: string | undefined; unreadCount: number;
  lastMessage: string; updatedAt: string; messages: ChatMessage[];
}
export type ChatStatus = Record<string, any> & { id: string };
export type VibeReview = Record<string, any> & { id: string };

const THREAD_LIMIT = 200;
const MESSAGES_IN_LIST = 100;
const MESSAGES_IN_THREAD = 1000;

const digits = (phone: unknown) => String(phone ?? '').replace(/\D/g, '').slice(-10) || null;

export class LaneStore {
  constructor(private readonly db: PrismaService) {}

  // ── Chat threads ──

  private async loadThreads(where: Prisma.Sql, messages: number, limit = THREAD_LIMIT): Promise<ChatThread[]> {
    const rows = await this.db.$queryRaw<any[]>(Prisma.sql`
      SELECT t.id, t.business_id AS "businessId", coalesce(b.name, 'Business') AS "businessName", t.customer_id AS "customerId",
             t.customer_name AS "customerName", t.customer_phone AS "customerPhone", t.channel, t.type,
             t.unread_count AS "unreadCount", t.last_message AS "lastMessage", t.updated_at AS "updatedAt"
        FROM lane_chat_threads t JOIN businesses b ON b.id = t.business_id
       WHERE ${where} ORDER BY t.updated_at DESC LIMIT ${limit}`);
    if (!rows.length) return [];
    // The newest messages of each thread, returned oldest first.
    // Each thread reads only its newest rows from the index, however long the conversation is.
    const found = await this.db.$queryRaw<any[]>(Prisma.sql`
      SELECT * FROM (VALUES ${Prisma.join(rows.map((row) => Prisma.sql`(${row.id})`))}) AS t(thread)
       CROSS JOIN LATERAL (
        SELECT m.thread_id AS "threadId", m.id, m.sender, m.sender_name AS "senderName", m.text, m.type, m.metadata,
               m.created_at AS "createdAt", m.seen, m.seen_at AS "seenAt"
          FROM lane_chat_messages m WHERE m.thread_id = t.thread
         ORDER BY m.created_at DESC, m.id DESC LIMIT ${messages}
      ) x ORDER BY "createdAt", id`);
    const byThread = new Map<string, ChatMessage[]>();
    for (const { thread: _thread, threadId, createdAt, seenAt, ...message } of found) {
      const list = byThread.get(threadId) ?? byThread.set(threadId, []).get(threadId)!;
      list.push({ ...message, createdAt: new Date(createdAt).toISOString(), seenAt: seenAt ? new Date(seenAt).toISOString() : null });
    }
    return rows.map((row) => ({ ...row, type: row.type ?? undefined, updatedAt: new Date(row.updatedAt).toISOString(), messages: byThread.get(row.id) ?? [] }));
  }

  threadsForBusiness(businessId: string) {
    return this.loadThreads(Prisma.sql`t.business_id = ${businessId}::uuid`, MESSAGES_IN_LIST);
  }

  threadsForCustomer(customerId?: string, phone?: string) {
    const wanted = digits(phone);
    if (!customerId && !wanted) return Promise.resolve([] as ChatThread[]);
    const mine = [
      ...(customerId ? [Prisma.sql`t.customer_id = ${customerId}`] : []),
      ...(wanted && wanted.length === 10 ? [Prisma.sql`t.phone_digits = ${wanted}`] : []),
    ];
    if (!mine.length) return Promise.resolve([] as ChatThread[]);
    return this.loadThreads(Prisma.sql`b.status = 'ACTIVE' AND b.deleted_at IS NULL AND (${Prisma.join(mine, ' OR ')})`, MESSAGES_IN_LIST);
  }

  async thread(id: string): Promise<ChatThread | null> {
    return (await this.loadThreads(Prisma.sql`t.id = ${id}`, MESSAGES_IN_THREAD, 1))[0] ?? null;
  }

  /** The conversation a business already has with this person, if any. */
  async findThread(businessId: string, who: { customerId?: string | undefined; phone?: string | undefined; name: string }): Promise<string | null> {
    const match = [
      ...(who.customerId ? [Prisma.sql`customer_id = ${who.customerId}`] : []),
      ...(who.phone ? [Prisma.sql`customer_phone = ${who.phone}`] : []),
    ];
    const where = match.length ? Prisma.sql`(${Prisma.join(match, ' OR ')})` : Prisma.sql`lower(customer_name) = lower(${who.name})`;
    const rows = await this.db.$queryRaw<{ id: string }[]>(Prisma.sql`SELECT id FROM lane_chat_threads WHERE business_id = ${businessId}::uuid AND ${where} ORDER BY updated_at DESC LIMIT 1`);
    return rows[0]?.id ?? null;
  }

  async createThread(thread: { id: string; businessId: string; customerId: string | null; customerName: string; customerPhone: string | null; channel: string }) {
    await this.db.$executeRaw`INSERT INTO lane_chat_threads (id, business_id, customer_id, customer_name, customer_phone, phone_digits, channel)
      VALUES (${thread.id}, ${thread.businessId}::uuid, ${thread.customerId}, ${thread.customerName}, ${thread.customerPhone}, ${digits(thread.customerPhone)}, ${thread.channel})`;
  }

  async claimThread(id: string, customerId: string) {
    await this.db.$executeRaw`UPDATE lane_chat_threads SET customer_id = ${customerId} WHERE id = ${id} AND customer_id IS NULL`;
  }

  async addMessage(threadId: string, businessId: string, message: ChatMessage) {
    await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`INSERT INTO lane_chat_messages (id, thread_id, business_id, sender, sender_name, text, type, metadata, seen, created_at)
        VALUES (${message.id}, ${threadId}, ${businessId}::uuid, ${message.sender}, ${message.senderName}, ${message.text}, ${message.type},
          ${JSON.stringify(message.metadata ?? {})}::jsonb, false, ${new Date(message.createdAt)})`;
      const preview = message.text || (message.type === 'image' ? 'Photo' : 'Booking update');
      // A customer's message adds to the business's unread count; a reply from the business clears it.
      await tx.$executeRaw`UPDATE lane_chat_threads SET last_message = ${preview}, updated_at = ${new Date(message.createdAt)},
          type = CASE WHEN ${message.type} = 'booking_card' THEN 'booking' ELSE type END,
          unread_count = CASE WHEN ${message.sender} = 'CUSTOMER' THEN unread_count + 1 ELSE 0 END
        WHERE id = ${threadId}`;
    });
  }

  async markSeen(threadId: string, reader: 'BUSINESS' | 'CUSTOMER') {
    const other = reader === 'CUSTOMER' ? 'BUSINESS' : 'CUSTOMER';
    let updated = await this.db.$executeRaw`UPDATE lane_chat_messages SET seen = true, seen_at = now() WHERE thread_id = ${threadId} AND sender = ${other} AND NOT seen`;
    if (reader === 'BUSINESS') updated += await this.db.$executeRaw`UPDATE lane_chat_threads SET unread_count = 0 WHERE id = ${threadId} AND unread_count > 0`;
    return updated;
  }

  deleteThread(id: string, businessId: string) {
    return this.db.$executeRaw`DELETE FROM lane_chat_threads WHERE id = ${id} AND business_id = ${businessId}::uuid`;
  }

  async unreadTotal(businessId: string) {
    const rows = await this.db.$queryRaw<{ total: number }[]>`SELECT coalesce(sum(unread_count), 0)::int AS total FROM lane_chat_threads WHERE business_id = ${businessId}::uuid`;
    return rows[0]?.total ?? 0;
  }

  async threadCount(businessId: string) {
    const rows = await this.db.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM lane_chat_threads WHERE business_id = ${businessId}::uuid`;
    return rows[0]?.total ?? 0;
  }

  async threadCustomerIds(businessId: string) {
    const rows = await this.db.$queryRaw<{ id: string }[]>`SELECT DISTINCT customer_id AS id FROM lane_chat_threads WHERE business_id = ${businessId}::uuid AND customer_id IS NOT NULL LIMIT 500`;
    return rows.map((row) => row.id);
  }

  async phoneHasThreadWithSomeoneElse(phone: string, userId: string) {
    const rows = await this.db.$queryRaw<unknown[]>`SELECT 1 FROM lane_chat_threads WHERE phone_digits = ${digits(phone)} AND customer_id IS DISTINCT FROM ${userId} LIMIT 1`;
    return rows.length > 0;
  }

  // ── Statuses and campaigns ──

  /** Statuses still live at `now`, newest first; for one business or all active ones. */
  async statuses(now: Date, businessId?: string): Promise<ChatStatus[]> {
    const only = businessId ? Prisma.sql`AND s.business_id = ${businessId}::uuid` : Prisma.empty;
    const rows = await this.db.$queryRaw<{ data: ChatStatus; businessId: string; businessName: string; logo: string | null }[]>(Prisma.sql`
      SELECT s.data, s.business_id AS "businessId", b.name AS "businessName",
             (SELECT metadata->>'logoUrl' FROM branches WHERE business_id = b.id AND deleted_at IS NULL ORDER BY is_primary DESC, created_at LIMIT 1) AS logo
        FROM lane_chat_statuses s JOIN businesses b ON b.id = s.business_id AND b.status = 'ACTIVE' AND b.deleted_at IS NULL
       WHERE s.expires_at > ${now} ${only} ORDER BY s.created_at DESC LIMIT 500`);
    return rows.map((row) => ({ ...row.data, businessId: row.data.businessId || row.businessId, businessName: row.data.businessName || row.businessName, businessLogo: row.data.businessLogo || row.logo }));
  }

  async addStatus(businessId: string, status: ChatStatus) {
    await this.db.$executeRaw`INSERT INTO lane_chat_statuses (id, business_id, media_url, expires_at, created_at, data)
      VALUES (${status.id}, ${businessId}::uuid, ${status.mediaUrl ?? null}, ${new Date(status.expiresAt)}, ${new Date(status.createdAt)}, ${JSON.stringify(status)}::jsonb)`;
  }

  /** Removes expired statuses and returns their photo addresses, so the files can be deleted. */
  async removeExpiredStatuses(now: Date) {
    const rows = await this.db.$queryRaw<{ media: string | null }[]>`DELETE FROM lane_chat_statuses WHERE expires_at <= ${now} RETURNING media_url AS media`;
    return rows.map((row) => row.media);
  }

  async liveStatusMedia() {
    const rows = await this.db.$queryRaw<{ media: string }[]>`SELECT media_url AS media FROM lane_chat_statuses WHERE media_url IS NOT NULL`;
    return rows.map((row) => row.media);
  }

  async removeStatus(id: string, businessId: string) {
    const rows = await this.db.$queryRaw<{ media: string | null }[]>`DELETE FROM lane_chat_statuses WHERE id = ${id} AND business_id = ${businessId}::uuid RETURNING media_url AS media`;
    return rows.map((row) => row.media);
  }

  async mediaUsedByAnotherBusiness(url: string, businessId: string) {
    const rows = await this.db.$queryRaw<unknown[]>`
      SELECT 1 FROM lane_chat_statuses WHERE media_url = ${url} AND business_id <> ${businessId}::uuid
      UNION ALL SELECT 1 FROM lane_chat_messages WHERE metadata->>'imageUrl' = ${url} AND business_id <> ${businessId}::uuid
      LIMIT 1`;
    return rows.length > 0;
  }

  async campaigns(businessId?: string): Promise<Record<string, any>[]> {
    const only = businessId ? Prisma.sql`c.business_id = ${businessId}::uuid` : Prisma.sql`true`;
    const rows = await this.db.$queryRaw<{ data: Record<string, any>; businessId: string; businessName: string }[]>(Prisma.sql`
      SELECT c.data, c.business_id AS "businessId", b.name AS "businessName"
        FROM lane_chat_campaigns c JOIN businesses b ON b.id = c.business_id WHERE ${only} ORDER BY c.created_at DESC LIMIT 100`);
    return rows.map((row) => ({ ...row.data, businessId: row.data.businessId || row.businessId, businessName: row.data.businessName || row.businessName }));
  }

  async addCampaign(businessId: string, campaign: Record<string, any>) {
    await this.db.$executeRaw`INSERT INTO lane_chat_campaigns (id, business_id, data) VALUES (${campaign.id}, ${businessId}::uuid, ${JSON.stringify(campaign)}::jsonb)`;
  }

  // ── Reviews ──

  async addReview(tx: Prisma.TransactionClient, branch: { id: string; businessId: string }, review: VibeReview) {
    await tx.$executeRaw`INSERT INTO lane_vibe_reviews (id, business_id, branch_id, user_id, rating, created_at, data)
      VALUES (${review.id}, ${branch.businessId}::uuid, ${branch.id}::uuid, ${review.userId ?? null}, ${review.rating}, ${new Date(review.createdAt)}, ${JSON.stringify(review)}::jsonb)`;
  }

  private async loadReviews(where: Prisma.Sql, limit: number): Promise<VibeReview[]> {
    const rows = await this.db.$queryRaw<any[]>(Prisma.sql`
      SELECT r.data, r.id, r.created_at AS "createdAt", r.business_id AS "businessId", r.branch_id AS "branchId",
             br.name AS "branchName", br.city, b.name AS "businessName", b.category AS "businessCategory"
        FROM lane_vibe_reviews r
        JOIN branches br ON br.id = r.branch_id AND br.deleted_at IS NULL
        JOIN businesses b ON b.id = r.business_id AND b.status = 'ACTIVE' AND b.deleted_at IS NULL
       WHERE ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ${limit}`);
    return rows.map(({ data, createdAt, ...row }) => ({ ...data, ...row, createdAt: data.createdAt ?? new Date(createdAt).toISOString() }));
  }

  reviews(businessId?: string, limit = 500) {
    return this.loadReviews(businessId ? Prisma.sql`r.business_id = ${businessId}::uuid` : Prisma.sql`true`, limit);
  }

  reviewsBy(userId: string) {
    return this.loadReviews(Prisma.sql`r.user_id = ${userId}`, 500);
  }

  async reviewCountBy(userId: string, name: string) {
    // Reviews left before sign-in was required are matched by name, as before.
    const rows = await this.db.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM lane_vibe_reviews
      WHERE user_id = ${userId} OR (user_id IS NULL AND ${name} <> '' AND lower(btrim(data->>'guestName')) = ${name})`;
    return rows[0]?.total ?? 0;
  }

  async reviewExists(id: string) {
    const rows = await this.db.$queryRaw<unknown[]>`SELECT 1 FROM lane_vibe_reviews r JOIN businesses b ON b.id = r.business_id AND b.status = 'ACTIVE' AND b.deleted_at IS NULL WHERE r.id = ${id} LIMIT 1`;
    return rows.length > 0;
  }

  /** Returns false when the review is not this business's. */
  async replyToReview(id: string, businessId: string | undefined, patch: Record<string, unknown>) {
    const only = businessId ? Prisma.sql`AND business_id = ${businessId}::uuid` : Prisma.empty;
    const updated = await this.db.$executeRaw(Prisma.sql`UPDATE lane_vibe_reviews SET replied = true, data = data || ${JSON.stringify(patch)}::jsonb WHERE id = ${id} ${only}`);
    return updated > 0;
  }

  async unansweredCount(businessId: string) {
    const rows = await this.db.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM lane_vibe_reviews WHERE business_id = ${businessId}::uuid AND NOT replied`;
    return rows[0]?.total ?? 0;
  }
}

/** Review count and average per branch, for listings that show only the score. */
export async function reviewScores(db: Pick<Prisma.TransactionClient, '$queryRaw'>, branchIds: string[]) {
  const scores = new Map<string, { count: number; average: number }>();
  if (!branchIds.length) return scores;
  const rows = await db.$queryRaw<{ branchId: string; count: number; average: number }[]>(Prisma.sql`
    SELECT branch_id AS "branchId", count(*)::int AS count, round(avg(rating), 1)::float8 AS average
      FROM lane_vibe_reviews WHERE branch_id IN (${Prisma.join(branchIds.map((id) => Prisma.sql`${id}::uuid`))}) GROUP BY branch_id`);
  for (const row of rows ?? []) scores.set(row.branchId, { count: row.count, average: Number(row.average) });
  return scores;
}
