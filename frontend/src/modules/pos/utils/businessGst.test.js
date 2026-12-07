import test from 'node:test';
import assert from 'node:assert/strict';
import { businessGstSettings, calculateBusinessGst } from './businessGst.js';

test('missing or non-regular business GST defaults to zero', () => {
  for (const profile of [undefined, {}, { registration: 'UNREGISTERED', defaultGstRate: 18 }, { registration: 'COMPOSITION', defaultGstRate: 5 }, { registration: 'REGULAR', defaultGstRate: 'invalid' }]) {
    assert.equal(businessGstSettings(profile).gstRate, 0);
  }
  assert.deepEqual(calculateBusinessGst(762), { base: 762, tax: 0, total: 762 });
});

test('saved exclusive GST applies automatically to the entered price', () => {
  const settings = businessGstSettings({ registration: 'REGULAR', defaultGstRate: '18' });
  assert.deepEqual(calculateBusinessGst(100, settings), { base: 100, tax: 18, total: 118 });
  assert.deepEqual(calculateBusinessGst(90, settings), { base: 90, tax: 16.2, total: 106.2 });
});

test('inclusive GST is extracted without increasing the customer price', () => {
  const settings = businessGstSettings({ registration: 'REGULAR', defaultGstRate: 18, priceIncludesTax: true });
  assert.deepEqual(calculateBusinessGst(118, settings), { base: 100, tax: 18, total: 118 });
  assert.deepEqual(calculateBusinessGst(106.2, settings), { base: 90, tax: 16.2, total: 106.2 });
});
