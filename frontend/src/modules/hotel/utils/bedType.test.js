import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBedType, bedTypePresets } from './bedType.js';

test('custom bed types trim whitespace and preserve the entered name', () => {
  assert.equal(normalizeBedType('  Bunk Bed  '), 'Bunk Bed');
  assert.equal(normalizeBedType('Family bunk + sofa'), 'Family bunk + sofa');
});
test('every existing category preset remains accepted', () => {
  for (const [key] of bedTypePresets) assert.equal(normalizeBedType(key), key);
});
test('blank and oversized values have actionable errors', () => {
  for (const value of ['', ' \t ', null, undefined]) assert.throws(() => normalizeBedType(value), /Enter a custom bed type/);
  assert.equal(normalizeBedType('x'.repeat(80)).length, 80);
  assert.throws(() => normalizeBedType('x'.repeat(81)), /80 characters/);
});
