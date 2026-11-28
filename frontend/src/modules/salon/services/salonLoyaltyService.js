import { loyaltyApi } from '@/modules/loyalty/api/loyaltyApi';
import { loadCustomerDirectory } from '@/modules/customers/api/customersApi';
import { useAuthStore } from '@/store/authStore';

let scope;
let members = [];
let coupons = [];
const checkScope = () => {
  const user = useAuthStore.getState().user;
  const next = `${user?.id || ''}:${user?.businessId || user?.business?.id || user?.memberships?.[0]?.business?.id || ''}`;
  if (scope !== next) { scope = next; members = []; coupons = []; }
  return next;
};

export const salonLoyaltyService = {
  async fetchLiveMembers() {
    const current = checkScope();
    const live = await loadCustomerDirectory();
    if (checkScope() === current) members = live;
    return live;
  },
  async fetchLiveCoupons() {
    const current = checkScope();
    const program = await loyaltyApi.getLoyaltyProgram();
    const live = program?.config?.coupons || [];
    if (checkScope() === current) coupons = live;
    return live;
  },
  getLoyaltySummaryStats() {
    checkScope();
    return {
      totalMembers: members.length,
      totalPointsEarned: members.reduce((sum, m) => sum + m.lifetimeEarned, 0),
      totalPointsRedeemed: members.reduce((sum, m) => sum + m.lifetimeRedeemed, 0),
      totalActiveCoupons: coupons.filter((c) => (!c.status || c.status === 'ACTIVE') && (!c.expiry || Date.parse(`${c.expiry}T23:59:59Z`) >= Date.now())).length,
      platinumCount: 0,
      goldCount: 0,
    };
  },
  async issuePoints({ phone, orderAmount, bookingNumber, reason }) {
    const [program, directory] = await Promise.all([loyaltyApi.getLoyaltyProgram(), loadCustomerDirectory()]);
    if (!program?.isActive || program.config?.enableAutoPointsOnPayment === false) return 0;
    const points = Math.floor(Number(orderAmount) * Number(program.earnPointsPerRupee));
    if (points <= 0) return 0;
    const normalizePhone = (value) => String(value || '').replace(/\D/g, '').slice(-10);
    const member = directory.find((m) => m.phone && normalizePhone(m.phone) === normalizePhone(phone));
    if (!member) throw new Error('Customer has no linked loyalty account.');
    await loyaltyApi.adjustLoyalty({ customerId: member.id, points, reason: reason || 'Salon service payment' }, `salon-booking:${bookingNumber}`);
    return points;
  },
};
