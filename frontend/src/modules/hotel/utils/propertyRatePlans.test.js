import test from 'node:test';
import assert from 'node:assert/strict';
import { readPropertyRatePlans } from './propertyRatePlans.js';

test('uses the selected property id on every request and displays no other property data', async () => {
  const requests = [];
  const client = { get: async url => { requests.push(url); return { success: true, data: [{ name: url.includes('/hotel-a/') ? 'A plan' : 'B plan' }] }; } };
  assert.equal((await readPropertyRatePlans(client, 'hotel-a'))[0].name, 'A plan');
  assert.equal((await readPropertyRatePlans(client, 'hotel-b'))[0].name, 'B plan');
  assert.equal((await readPropertyRatePlans(client, 'hotel-a'))[0].name, 'A plan');
  assert.deepEqual(requests, ['hotel-a', 'hotel-b', 'hotel-a'].map(id => `/business/hotel/properties/${id}/rate-plans`));
});
test('accepts a successful empty result and refuses to request an unselected property', async () => {
  assert.deepEqual(await readPropertyRatePlans({ get: async () => [] }, 'hotel-empty'), []);
  await assert.rejects(readPropertyRatePlans({ get: () => assert.fail('must not fetch') }, ''), /Choose a hotel property/);
});
test('preserves unavailable-property and authentication failures instead of converting them to empty plans', async () => {
  for (const status of [401, 403, 404, 500]) {
    const error = Object.assign(new Error('Could not load property'), { status });
    await assert.rejects(readPropertyRatePlans({ get: async () => { throw error; } }, 'hotel'), value => value === error);
  }
  await assert.rejects(readPropertyRatePlans({ get: async () => ({}) }, 'hotel'), /Could not read/);
});
