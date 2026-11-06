import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';

// Browser drafts from legacy POS screens must never cross an account or branch.
export function tenantStorageKey(name) {
  const user = useAuthStore.getState().user;
  const businessId = user?.businessId || user?.business?.id || 'signed-out';
  const branchId = useMockSessionStore.getState().getActiveBranch()?.id || 'no-branch';
  return `${name}:${businessId}:${branchId}`;
}
