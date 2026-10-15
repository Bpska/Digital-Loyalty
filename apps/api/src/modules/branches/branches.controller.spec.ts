import { HttpStatus } from '@nestjs/common';
jest.mock('uuid', () => ({ v7: () => '0199f04c-9b7a-7000-8000-000000000001' }));
import { DomainException } from '../../common/errors/domain.exception';
import type { AuthPrincipal } from '../../common/http/request-context';
import { BranchesController } from './branches.controller';
import type { BranchesService } from './branches.service';

describe('BranchesController tenant boundary', () => {
  const list = jest.fn();
  const controller = new BranchesController({ list } as unknown as BranchesService);
  const principal: AuthPrincipal = { userId: 'user', sessionId: 'session', businessId: 'business-a', platformRole: 'NONE' };

  beforeEach(() => jest.clearAllMocks());

  it('uses the business from the authenticated membership', () => {
    list.mockResolvedValueOnce([]);
    controller.list(principal, 'business-a');
    expect(list).toHaveBeenCalledWith('business-a');
  });

  it('rejects a different requested tenant', () => {
    expect(() => controller.list(principal, 'business-b')).toThrow(DomainException);
    try {
      controller.list(principal, 'business-b');
    } catch (error: unknown) {
      expect((error as DomainException).getStatus()).toBe(HttpStatus.FORBIDDEN);
    }
    expect(list).not.toHaveBeenCalled();
  });
});
