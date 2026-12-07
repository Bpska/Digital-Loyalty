import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyNutrition, editNutrition, saveNutrition, NUTRIENTS } from './menuNutrition.js';
test('nutrition lists all 13 options and supports empty selections', () => {
  assert.equal(NUTRIENTS.length, 13);
  assert.deepEqual(saveNutrition(emptyNutrition()), { basis: 'PER_SERVING', nutrients: [] });
});
test('nutrition survives editing, including explicit zero and custom units', () => {
  const value = { basis: 'PER_100_G', nutrients: [{ key: 'transFat', amount: 0, unit: 'g' }, { key: 'vitamins', name: 'Vitamin D', amount: 2.5, unit: 'µg' }] };
  assert.deepEqual(saveNutrition(editNutrition(value)), value);
});
test('selected nutrients require valid amounts, units and vitamin/mineral names', () => {
  for (const row of [{ key: 'protein', amount: '', unit: 'g' }, { key: 'protein', amount: '-1', unit: 'g' }, { key: 'protein', amount: '1', unit: '' }, { key: 'minerals', amount: '1', unit: 'mg' }]) {
    assert.throws(() => saveNutrition({ basis: 'PER_SERVING', nutrients: [row] }));
  }
});
