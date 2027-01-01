import { Prisma } from '@prisma/client';

// Unpaid bills left at checkout. Reading the list drops the ones untouched for a day.

export const BILL_DRAFT_HOURS = 24;

export async function listBillDrafts(tx: Prisma.TransactionClient, businessId: string) {
  await tx.$executeRaw`DELETE FROM bill_drafts WHERE business_id = ${businessId}::uuid AND updated_at < now() - make_interval(hours => ${BILL_DRAFT_HOURS}::int)`;
  return tx.$queryRaw<{ checkoutId: string; payload: unknown; updatedAt: Date }[]>`
    SELECT checkout_id AS "checkoutId", payload, updated_at AS "updatedAt"
      FROM bill_drafts WHERE business_id = ${businessId}::uuid ORDER BY updated_at DESC LIMIT 100`;
}

export async function saveBillDraft(tx: Prisma.TransactionClient, businessId: string, draft: { checkoutId: string; branchId: string; tableId: string; payload: object }) {
  // A table has one open bill at a time, so a newer draft replaces the older one.
  if (draft.tableId !== 'COUNTER') {
    await tx.$executeRaw`DELETE FROM bill_drafts WHERE business_id = ${businessId}::uuid AND table_id = ${draft.tableId} AND checkout_id <> ${draft.checkoutId}`;
  }
  await tx.$executeRaw`
    INSERT INTO bill_drafts (business_id, checkout_id, branch_id, table_id, payload)
    VALUES (${businessId}::uuid, ${draft.checkoutId}, ${draft.branchId}::uuid, ${draft.tableId}, ${JSON.stringify(draft.payload)}::jsonb)
    ON CONFLICT (business_id, checkout_id) DO UPDATE SET payload = EXCLUDED.payload, table_id = EXCLUDED.table_id, branch_id = EXCLUDED.branch_id, updated_at = now()`;
}

export async function removeBillDraft(tx: Prisma.TransactionClient, businessId: string, checkoutId: string, tableId?: string) {
  await tx.$executeRaw`DELETE FROM bill_drafts WHERE business_id = ${businessId}::uuid AND (checkout_id = ${checkoutId} OR table_id = ${tableId && tableId !== 'COUNTER' ? tableId : ''})`;
}
