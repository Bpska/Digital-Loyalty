import test from 'node:test';
import assert from 'node:assert/strict';
import { readPropertySeasonalPrices, seasonalAdjustmentValue, seasonalRuleStatus } from './seasonalPricing.js';

test('uses each selected property and unwraps saved seasonal data', async () => {
  const calls = [];
  const client = { get: async (url, config) => { calls.push([url, config]); return { success: true, data: [{ propertyId: config.params.propertyId }] }; } };
  for (const propertyId of ['hotel-a', 'hotel-b', 'hotel-a']) assert.equal((await readPropertySeasonalPrices(client, propertyId))[0].propertyId, propertyId);
  assert.deepEqual(calls, ['hotel-a', 'hotel-b', 'hotel-a'].map(propertyId => ['/business/hotel/seasonal-pricing', { params: { propertyId } }]));
});

test('seasonal status uses the property date and inclusive boundaries', () => {
  const rule = { startDate: '2030-01-02', endDate: '2030-01-02', isActive: true };
  const midnightInIndia = new Date('2030-01-01T18:30:00Z');
  assert.equal(seasonalRuleStatus(rule, 'Asia/Kolkata', midnightInIndia), 'Live Now');
  assert.equal(seasonalRuleStatus(rule, 'UTC', midnightInIndia), 'Scheduled');
  assert.equal(seasonalRuleStatus(rule, 'Asia/Kolkata', new Date('2030-01-02T18:30:00Z')), 'Expired');
  assert.equal(seasonalRuleStatus({ ...rule, isActive: false }, 'Asia/Kolkata', midnightInIndia), 'Paused');
});

test('multipliers use the existing percentage adjustment without changing fixed values', () => {
  assert.equal(seasonalAdjustmentValue('1.5', true), 50);
  assert.equal(seasonalAdjustmentValue('2.0', true), 100);
  assert.equal(seasonalAdjustmentValue('1.01', true), 1);
  assert.equal(seasonalAdjustmentValue('6.0', true), 500);
  assert.equal(seasonalAdjustmentValue('4500.50'), 4500.5);
});
test('successful empty results stay empty, unavailable/error results stay errors', async () => {
  assert.deepEqual(await readPropertySeasonalPrices({ get: async () => [] }, 'empty-property'), []);
  for (const status of [401, 403, 404, 500]) {
    const error = Object.assign(new Error('Unavailable'), { status });
    await assert.rejects(readPropertySeasonalPrices({ get: async () => { throw error; } }, 'hotel'), value => value === error);
  }
  await assert.rejects(readPropertySeasonalPrices({ get: async () => null }, 'hotel'), /Could not read seasonal pricing/);
  await assert.rejects(readPropertySeasonalPrices({ get: () => assert.fail('must not fetch') }, ''), /Choose a hotel property/);
});
