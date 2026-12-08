jest.mock('uuid', () => ({ v7: () => '00000000-0000-7000-8000-000000000001' }));

import { BranchesService } from './branches.service';
import { staffCanCall } from '../../common/auth/staff-panel.guard';

describe('Branches highlights management', () => {
  it('adds, deduplicates, removes, and toggles photo URLs while ignoring videos', async () => {
    const branch = {
      id: 'branch-1',
      metadata: {
        tagline: 'Best place',
        highlightPhotos: ['/uploads/branches/existing.jpg'],
      },
    };
    const update = jest.fn(async ({ data }) => {
      branch.metadata = data.metadata;
      return branch;
    });
    const tx = {
      branch: {
        findFirst: jest.fn().mockResolvedValue(branch),
        update,
      },
    };
    const tenantDb = {
      forTenant: jest.fn((_businessId, fn) => fn(tx)),
    } as any;

    const service = new BranchesService(tenantDb);

    const added = await service.updateHighlights('biz-1', {
      urls: ['/uploads/salon-services/hair.jpg', '/uploads/branches/existing.jpg', '/uploads/salon-services/demo.mp4'],
      action: 'add',
    });
    expect(added.highlightPhotos).toEqual([
      '/uploads/branches/existing.jpg',
      '/uploads/salon-services/hair.jpg',
    ]);
    expect(added.added).toEqual(['/uploads/salon-services/hair.jpg']);

    const toggled = await service.updateHighlights('biz-1', {
      urls: ['/uploads/salon-services/hair.jpg'],
      action: 'toggle',
    });
    expect(toggled.highlightPhotos).toEqual(['/uploads/branches/existing.jpg']);
    expect(toggled.removed).toEqual(['/uploads/salon-services/hair.jpg']);
  });

  it('authorizes highlights reads and updates for salon, cafe, and hotel content staff', () => {
    expect(staffCanCall(['salon-services-add'], 'POST', '/branches/highlights')).toBe(true);
    expect(staffCanCall(['inventory-add'], 'POST', '/branches/highlights')).toBe(true);
    expect(staffCanCall(['hotel-rooms'], 'POST', '/branches/highlights')).toBe(true);
    expect(staffCanCall(['hotel-types'], 'POST', '/branches/highlights')).toBe(true);
    expect(staffCanCall(['salon-bookings-new'], 'POST', '/branches/highlights')).toBe(false);
  });
});
