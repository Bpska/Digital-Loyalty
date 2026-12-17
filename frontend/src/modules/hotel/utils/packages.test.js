import test from 'node:test';
import assert from 'node:assert/strict';
import { readPropertyPackages, packageCreatePayload } from './packages.js';

test('selected property ids are sent for every package read', async () => {
  const calls = [];
  const client = { get: async (url, config) => { calls.push([url, config]); return { success: true, data: [{ propertyId: config.params.propertyId }] }; } };
  for (const propertyId of ['hotel-a', 'hotel-b', 'hotel-a']) assert.equal((await readPropertyPackages(client, propertyId))[0].propertyId, propertyId);
  assert.deepEqual(calls, ['hotel-a', 'hotel-b', 'hotel-a'].map(propertyId => ['/business/hotel/packages', { params: { propertyId } }]));
});
test('successful empty packages are distinct from genuine errors or an unselected property', async () => {
  assert.deepEqual(await readPropertyPackages({ get: async () => [] }, 'hotel-empty'), []);
  for (const status of [401, 403, 404, 500]) {
    const error = Object.assign(new Error('Not available'), { status });
    await assert.rejects(readPropertyPackages({ get: async () => { throw error; } }, 'hotel'), value => value === error);
  }
  await assert.rejects(readPropertyPackages({ get: async () => ({}) }, 'hotel'), /Could not read packages/);
  await assert.rejects(readPropertyPackages({ get: () => assert.fail('must not fetch') }, ''), /Choose a hotel property/);
});
test('the existing package form submits canonical API price/duration fields', () => {
  const payload = packageCreatePayload({ name: 'Dummy stay', packagePrice: '4200', minStayNights: '2', includedServices: 'Breakfast, , Late checkout', validFrom: '', validTo: '' });
  assert.equal(payload.price, 4200); assert.equal(payload.durationNights, 2);
  assert.deepEqual(payload.includedServices, ['Breakfast', 'Late checkout']);
  assert.equal('packagePrice' in payload, false); assert.equal('minStayNights' in payload, false);
  assert.equal(payload.validFrom, undefined); assert.equal(payload.validTo, undefined);
});
