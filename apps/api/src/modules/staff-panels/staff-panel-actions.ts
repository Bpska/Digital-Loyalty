/**
 * Individual cafe actions an owner can tick for any staff login, on top of the screens they get.
 * `act-set` marks a panel saved with these ticks; older panels get the defaults below.
 */
export const ACTION_SET_MARKER = 'act-set';

export const cafeStaffActions = [
  { id: 'act-manage-tables', label: 'Manage tables', description: 'Add, edit, delete, move and merge tables' },
  { id: 'act-discount', label: 'Discount up to 10%', description: 'Give a manual discount of up to 10% on a bill' },
  { id: 'act-discount-high', label: 'Discount above 10%', description: 'Approve any larger manual discount' },
  { id: 'act-refund', label: 'Cancel and refund bills', description: 'Cancel a paid counter bill and give the money back' },
  { id: 'act-cancel-cooking', label: 'Cancel food being cooked', description: 'Cancel a ticket after preparation has started' },
];

const ALL = cafeStaffActions.map((action) => action.id);
const BILLING = ['billing-items', 'billing-tables', 'billing-bill'];

export function defaultStaffActions(roleTag: string, items: string[]): string[] {
  if (roleTag === 'MANAGER') return ALL;
  const actions: string[] = [];
  if (items.some((id) => BILLING.includes(id))) actions.push('act-discount');
  if (items.includes('tables-floor') && roleTag !== 'WAITER') actions.push('act-manage-tables');
  if (items.includes('kds') || ['CHEF', 'BARISTA', 'KITCHEN'].includes(roleTag)) actions.push('act-cancel-cooking');
  return actions;
}

export function effectiveStaffItems(roleTag: string, items: string[]): string[] {
  return items.includes(ACTION_SET_MARKER) ? items : [...new Set([...items, ...defaultStaffActions(roleTag, items)])];
}
