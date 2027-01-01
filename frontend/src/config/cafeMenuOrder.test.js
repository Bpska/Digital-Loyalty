import test from 'node:test';
import assert from 'node:assert/strict';
import { orderCafeMenus } from './cafeMenuOrder.js';

test('cafe menus are ordered from most to least used without losing anything', () => {
  const menus = [
    { id: 'discovery-explore', items: [{ id: 'lane-map-global' }, { id: 'lane-vibe-global' }] },
    { id: 'custom', items: [{ id: 'z' }] },
    { id: 'billing', items: [{ id: 'billing-history' }, { id: 'billing-items' }] },
    { id: 'cafe-overview', items: [{ id: 'cafe-dashboard' }] },
  ];
  const ordered = orderCafeMenus(menus);
  assert.deepEqual(ordered.map((group) => group.id), ['cafe-overview', 'billing', 'discovery-explore', 'custom']);
  assert.deepEqual(ordered[1].items.map((item) => item.id), ['billing-items', 'billing-history']);
  assert.deepEqual(ordered[2].items.map((item) => item.id), ['lane-vibe-global', 'lane-map-global']);
});
