import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SourceTextModule, SyntheticModule } from 'node:vm';

async function client(path, apiClient) {
  const dependency = new SyntheticModule(['apiClient', 'safeApiCall'], function () {
    this.setExport('apiClient', apiClient);
    this.setExport('safeApiCall', async fn => fn());
  });
  const module = new SourceTextModule(await readFile(new URL(path, import.meta.url), 'utf8'));
  await module.link(() => dependency);
  await module.evaluate();
  return module.namespace;
}

test('menu editor uses catalogue setup envelope and sends saved menu details and availability', async () => {
  const calls = [];
  const { inventoryApi } = await client('../frontend/src/modules/inventory/api/inventoryApi.js', {
    get: async () => ({ data: { units: [{ id: 'unit', code: 'PCS' }] } }),
    post: async (path, body) => { calls.push({ path, body }); return { data: { id: 'item' } }; },
  });
  await inventoryApi.addItem({ name: 'Coffee', sellingPrice: 150, discountedPrice: 125, foodPreference: 'Vegetarian', kitchenStationId: 'kitchen', categoryId: 'drinks', status: 'Unavailable', description: 'Fresh', availableChannels: ['Dine-in'] });
  assert.equal(calls[0].path, '/business/catalogue/items');
  assert.equal(calls[0].body.baseUnitId, 'unit');
  assert.equal(calls[0].body.sellingPrice, '125');
  assert.equal(calls[0].body.isActive, false);
  assert.equal(calls[0].body.kitchenStationId, 'kitchen');
  assert.equal(calls[0].body.menuDetails.description, 'Fresh');
  assert.equal(calls[0].body.menuDetails.sellingPrice, '150');
});

test('category edit preserves parent, details and inactive state in the API contract', async () => {
  let sent;
  const { inventoryApi } = await client('../frontend/src/modules/inventory/api/inventoryApi.js', {
    put: async (path, body) => { sent = { path, body }; return { data: { id: 'drinks' } }; },
  });
  await inventoryApi.updateCategory('drinks', { name: 'Drinks', parentId: 'parent', isActive: false, code: 'DRINKS', icon: 'coffee', description: 'Hot drinks', displayOrder: 2, availableChannels: ['Dine-in'] });
  assert.equal(sent.path, '/business/catalogue/categories/drinks');
  assert.equal(sent.body.parentId, 'parent');
  assert.equal(sent.body.isActive, false);
  assert.equal(sent.body.details.description, 'Hot drinks');
});

test('restaurant floor and kitchen requests always send a branch query object', async () => {
  const calls = [];
  const { restaurantApi } = await client('../frontend/src/modules/restaurant/api/restaurantApi.js', {
    get: async (path, config) => { calls.push({ path, config }); return []; },
  });
  await restaurantApi.getFloorPlan('branch');
  await restaurantApi.getKitchenTickets('branch');
  assert.deepEqual(calls.map(c => c.config.params), [{ branchId: 'branch' }, { branchId: 'branch' }]);
});
