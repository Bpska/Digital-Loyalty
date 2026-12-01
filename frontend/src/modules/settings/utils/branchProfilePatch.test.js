import test from 'node:test';
import assert from 'node:assert/strict';
import { branchProfilePatch, profileValidationMessage } from './branchProfilePatch.js';
import { ApiError } from '../../../core/api/apiError.js';

test('photo-only save omits unchanged account phone and empty address fields', () => {
  const form = { phone: '+911234567890', addressLine1: '', city: '', state: '', postalCode: '' };
  const metadata = { highlightPhotos: ['/uploads/branches/photo.jpg'] };
  const payload = { ...form, addressLine1: 'Not set', city: 'Not set', state: 'Not set', postalCode: '000000', metadata };
  assert.deepEqual(branchProfilePatch(payload, { ...form }, form), { metadata });
});

test('edited contact and location fields are still sent for validation', () => {
  const initial = { phone: '9876543210', city: 'Pune' };
  const form = { phone: '9123456789', city: 'Mumbai' };
  const payload = { phone: '+919123456789', city: 'Mumbai', metadata: {} };
  assert.deepEqual(branchProfilePatch(payload, form, initial), payload);
  assert.deepEqual(branchProfilePatch(payload, form, null), payload);
});

test('shows validation details after the Axios error is normalized', () => {
  const error = ApiError.from({ response: { status: 400, data: {
    error: { message: 'Request validation failed', details: ['phone must be a valid phone number'] },
  } } });
  assert.equal(profileValidationMessage(error, error.message), 'phone must be a valid phone number');
  assert.equal(profileValidationMessage(new Error('Offline'), 'Offline'), 'Offline');
});
