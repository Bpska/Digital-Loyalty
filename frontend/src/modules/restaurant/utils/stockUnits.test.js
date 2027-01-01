import test from 'node:test';
import assert from 'node:assert/strict';
import { formatQty, toBase } from './stockUnits.js';

test('large gram and millilitre amounts read as kg and litres', () => {
  assert.equal(formatQty(1500, 'G'), '1.5 kg');
  assert.equal(formatQty(200, 'ML'), '200 ml');
  assert.equal(formatQty(-2000, 'ML'), '-2 L');
});

test('entered units convert to the stored unit', () => {
  assert.equal(toBase('2', 'KG'), 2000);
  assert.equal(toBase(18, 'G'), 18);
});
