import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';

const unwrap = (res) => res?.data ?? res;

/**
 * Places a dine-in order on a table and fires the KOT.
 * Opens the table first when there is no open session.
 * Endpoints: POST tables/:id/open, POST orders (Idempotency-Key added by the HTTP client), POST orders/:id/kot.
 */
export async function placeKitchenOrder({ ctx, tableId, sessionId, existingDocumentId, guestCount, lines }) {
  let activeSessionId = sessionId;
  if (!activeSessionId) {
    const session = unwrap(await restaurantApi.openTable(tableId, guestCount));
    activeSessionId = session.id;
  }
  let documentId = existingDocumentId;
  if (!documentId) {
    try {
      const order = unwrap(
        await restaurantApi.createTableOrder({
          branchId: ctx.branchId,
          terminalId: ctx.terminalId,
          tableSessionId: activeSessionId,
          placeOfSupply: ctx.placeOfSupply,
          lines: lines.map((l) => ({
            variantId: l.variantId,
            unitId: l.unitId,
            quantity: String(l.qty),
          })),
        })
      );
      documentId = order.id;
    } catch (err) {
      if (err && typeof err === 'object') {
        err.recovery = { sessionId: activeSessionId, documentId: null };
      }
      throw err;
    }
  }
  try {
    await restaurantApi.sendKot(documentId);
  } catch (err) {
    if (err && typeof err === 'object') {
      err.recovery = { sessionId: activeSessionId, documentId };
    }
    throw err;
  }
  return { sessionId: activeSessionId, documentId };
}

/** Why an order cannot be placed yet, or an empty string when everything needed is known. */
export function orderBlocker(ctx) {
  if (!ctx.branchId) return 'No active branch. Create or select a branch first.';
  if (ctx.error) return ctx.error;
  if (!ctx.terminalId) return 'Billing terminal not found. Finish the business setup first.';
  if (!ctx.placeOfSupply) return 'Business tax profile (state) is missing. Finish the business setup first.';
  return '';
}
