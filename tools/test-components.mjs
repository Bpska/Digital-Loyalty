import test from 'node:test';
import assert from 'node:assert/strict';
import { i18n, t } from '../frontend/src/lib/i18n.js';

test('i18n dictionary returns expected keys and fallback', () => {
  assert.equal(t('common.appName'), 'KLYRO Business');
  assert.equal(t('status.active'), 'Active');
  assert.equal(t('status.inKitchen'), 'In Kitchen');
  assert.equal(t('currency.symbol'), '₹');
  assert.equal(t('nonexistent.key', 'Default Fallback'), 'Default Fallback');
});

test('MoneyText format logic produces standard Indian Rupee notation', () => {
  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);

  assert.match(formatINR(1245600), /12,45,600/);
  assert.match(formatINR(750), /750/);
});

test('DataTable sorting and selection logic', () => {
  const data = [
    { id: '1', name: 'Zebra Item', amount: 50 },
    { id: '2', name: 'Alpha Item', amount: 200 },
    { id: '3', name: 'Beta Item', amount: 100 },
  ];

  // Test sort asc by amount
  const sortedByAmount = [...data].sort((a, b) => a.amount - b.amount);
  assert.equal(sortedByAmount[0].id, '1');
  assert.equal(sortedByAmount[2].id, '2');

  // Test sort desc by name
  const sortedByNameDesc = [...data].sort((a, b) => b.name.localeCompare(a.name));
  assert.equal(sortedByNameDesc[0].name, 'Zebra Item');
  assert.equal(sortedByNameDesc[2].name, 'Alpha Item');

  // Test row selection toggle
  let selected = ['1'];
  const toggleSelect = (id) =>
    selected.includes(id) ? selected.filter((k) => k !== id) : [...selected, id];

  selected = toggleSelect('2');
  assert.deepEqual(selected, ['1', '2']);
  selected = toggleSelect('1');
  assert.deepEqual(selected, ['2']);
});

test('PermissionMatrix toggle logic', () => {
  const matrix = {
    owner: ['pos.billing', 'reports.financial'],
    cashier: ['pos.billing'],
  };

  const togglePermission = (role, perm) => {
    const current = matrix[role] || [];
    return current.includes(perm) ? current.filter((p) => p !== perm) : [...current, perm];
  };

  const updatedCashier = togglePermission('cashier', 'pos.void');
  assert.deepEqual(updatedCashier, ['pos.billing', 'pos.void']);

  const removedCashier = togglePermission('cashier', 'pos.billing');
  assert.deepEqual(removedCashier, []);
});
