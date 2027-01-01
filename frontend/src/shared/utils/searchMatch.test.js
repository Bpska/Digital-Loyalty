import test from 'node:test';
import assert from 'node:assert/strict';
import { searchItems, searchScore } from './searchMatch.js';

const coffee = { title: 'Cappuccino', subtitle: 'Menu Item · Hot Coffee · ₹120' };
const revenue = { title: 'Revenue', section: 'Finance' };
const table = { title: 'Table 1', subtitle: 'Floor Table', keywords: 'K1' };

test('finds words in any order and across title and section', () => {
  assert.ok(searchScore(coffee, 'coffee hot'));
  assert.ok(searchScore(revenue, 'finance revenue'));
});

test('forgives one typing slip in a longer word', () => {
  for (const typed of ['cappucino', 'capuccino', 'cappuccinno', 'cappucicno']) assert.ok(searchScore(coffee, typed), typed);
  assert.equal(searchScore(coffee, 'latte'), 0);
});

test('finds a table by name or code, and never guesses numbers', () => {
  assert.ok(searchScore(table, 'table 1'));
  assert.ok(searchScore(table, 'k1'));
  assert.equal(searchScore({ title: 'INV-2027-4A7BD18A' }, '4a7bd19a'), 0);
});

test('puts the closest titles first', () => {
  const list = [{ title: 'Add Staff', subtitle: 'salary' }, { title: 'Staff Salary & Payslips' }];
  assert.equal(searchItems(list, 'staff salary')[0].title, 'Staff Salary & Payslips');
});
