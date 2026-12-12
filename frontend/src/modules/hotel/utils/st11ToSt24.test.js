import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractValidationDetails,
  extractFieldErrors,
  safeErrorMessage,
} from '../../../core/api/apiError.js';
import { staffLanding, staffCanNavigate } from '../../../shared/auth/staffAccess.js';

test('apiError extracts field-level validation messages cleanly', () => {
  const err = {
    response: {
      data: {
        error: {
          message: 'Request validation failed',
          details: [
            'oooEndDate must not be less than oooStartDate',
            'price must be a positive number',
          ],
        },
      },
    },
  };
  assert.deepEqual(extractValidationDetails(err), [
    'oooEndDate must not be less than oooStartDate',
    'price must be a positive number',
  ]);
  const map = extractFieldErrors(err, ['oooEndDate', 'price']);
  assert.equal(map.oooEndDate, 'oooEndDate must not be less than oooStartDate');
  assert.equal(map.price, 'price must be a positive number');
  assert.equal(
    safeErrorMessage(err, 'Fallback'),
    'oooEndDate must not be less than oooStartDate. price must be a positive number',
  );
});

test('ST-20: Manager with Hotel Dashboard access lands on /hotel/dashboard instead of Lane Map', () => {
  const managerPanel = {
    roleTag: 'MANAGER',
    allowedItems: ['lane-map-global', 'hotel-dashboard', 'hotel-frontdesk-bookings'],
    allowedPaths: ['/hotel/lane-map', '/hotel/dashboard', '/hotel/front-desk/bookings'],
    routeCatalog: [
      { id: 'hotel-dashboard', path: '/hotel/dashboard' },
      { id: 'lane-map-global', path: '/hotel/lane-map' },
    ],
  };
  assert.equal(staffLanding(managerPanel), '/hotel/dashboard');
  assert.equal(staffCanNavigate(managerPanel, '/hotel/dashboard'), true);
});

test('ST-20: Staff without dashboard permission falls back safely to permitted route', () => {
  const hkPanel = {
    roleTag: 'HOUSEKEEPING',
    allowedItems: ['hotel-housekeeping'],
    allowedPaths: ['/hotel/housekeeping'],
    routeCatalog: [{ id: 'hotel-housekeeping', path: '/hotel/housekeeping' }],
  };
  assert.equal(staffLanding(hkPanel), '/hotel/housekeeping');
  assert.equal(staffCanNavigate(hkPanel, '/hotel/dashboard'), false);
});
