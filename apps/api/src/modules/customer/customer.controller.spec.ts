jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import type { AuthPrincipal } from '../../common/http/request-context';
import { CustomerController } from './customer.controller';
import type { CustomerService } from './customer.service';

describe('CustomerController mobile contracts', () => {
  const dashboard = jest.fn();
  const profile = jest.fn();
  const emptyItems = jest.fn(() => ({ items: [] }));
  const service = { dashboard, profile, emptyItems } as unknown as CustomerService;
  const controller = new CustomerController(service);
  const principal: AuthPrincipal = { userId: 'customer-id', sessionId: 'session-id', platformRole: 'NONE' };

  beforeEach(() => jest.clearAllMocks());

  it('loads dashboard for the authenticated user', async () => {
    dashboard.mockResolvedValueOnce({ customerName: 'Customer' });
    await expect(controller.dashboard(principal)).resolves.toEqual({ customerName: 'Customer' });
    expect(dashboard).toHaveBeenCalledWith('customer-id');
  });

  it('loads profile for the authenticated user', async () => {
    profile.mockResolvedValueOnce({ id: 'customer-id' });
    await expect(controller.profile(principal)).resolves.toEqual({ id: 'customer-id' });
    expect(profile).toHaveBeenCalledWith('customer-id');
  });

  it('uses the authenticated business for analytics even when another is requested', async () => {
    (service as any).getLoyaltyFrequencyAnalytics = jest.fn().mockResolvedValue({});
    await controller.loyaltyFrequency({ ...principal, businessId: 'own-business' }, { businessId: 'other-business', timeRange: '7D' });
    expect(service.getLoyaltyFrequencyAnalytics).toHaveBeenCalledWith('own-business', '7D');
  });

  it('returns stable collection envelopes for rewards, coupons, and notifications', async () => {
    (service as any).getCustomerRewards = jest.fn().mockResolvedValue({ items: [] });
    (service as any).getCustomerCoupons = jest.fn().mockResolvedValue({ items: [] });
    (service as any).getCustomerNotifications = jest.fn().mockResolvedValue({ items: [] });

    await expect(controller.rewards(principal)).resolves.toEqual({ items: [] });
    await expect(controller.coupons(principal)).resolves.toEqual({ items: [] });
    await expect(controller.notifications(undefined, principal)).resolves.toEqual({ items: [] });
  });
});
