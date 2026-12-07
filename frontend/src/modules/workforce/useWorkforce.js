import { useAuthStore } from '@/shared/store/authStore';
import { workforceConfig } from './workforceConfig';
export function useWorkforce() {
  const user = useAuthStore(state => state.user);
  const run = async action => { try { return await action(); } catch (error) { window.alert(error?.message || 'Could not save this change. Please try again.'); } };
  return { run, ...workforceConfig(user?.business?.category || user?.businessCategory || user?.category || ''), businessName: user?.business?.name || user?.businessName || 'Business', businessPhone: user?.business?.phone || '' };
}
