import test from 'node:test';
import assert from 'node:assert/strict';
import { readCheckoutDraft } from './checkoutDraft.js';
import { staffCanNavigate } from '../../../shared/auth/staffAccess.js';

const valid = { tableId: 'COUNTER', items: [{ name: 'Coffee', qty: 2, price: 80 }] };
const read = (value, tableId) => readCheckoutDraft({ getItem: () => value }, 'draft', tableId);

test('checkout accepts the confirmed counter or table draft', () => {
  assert.deepEqual(read(JSON.stringify(valid), 'COUNTER'), valid);
  const table = { ...valid, tableId: 'table-1' };
  assert.deepEqual(read(JSON.stringify(table), 'table-1'), table);
});

test('checkout rejects missing, corrupted, empty or mismatched selections', () => {
  for (const value of [null, '{', '{}', JSON.stringify({ ...valid, items: [] }), JSON.stringify({ ...valid, items: [{ name: 'Coffee', qty: -1, price: 80 }] })]) {
    assert.equal(read(value), null);
  }
  assert.equal(read(JSON.stringify(valid), 'another-table'), null);
});

test('internal checkout follows staff billing access without its own menu grant', () => {
  for (const id of ['billing-items', 'billing-tables', 'billing-bill']) {
    assert.equal(staffCanNavigate({ allowedItems: [id] }, '/pos/bill?tableId=COUNTER'), true);
  }
  assert.equal(staffCanNavigate({ allowedItems: ['inventory'] }, '/pos/bill'), false);
});
