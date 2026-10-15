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

  it('returns stable empty collection envelopes', () => {
    expect(controller.rewards()).toEqual({ items: [] });
    expect(controller.coupons()).toEqual({ items: [] });
    expect(controller.notifications()).toEqual({ items: [] });
  });
});
