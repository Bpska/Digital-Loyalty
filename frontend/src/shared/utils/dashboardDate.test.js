import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardDayKey, dashboardPeriodContains } from './dashboardDate.js';
test('dashboard dates use India time and preserve date-only appointment values', () => {
  assert.equal(dashboardDayKey('2026-12-01T20:00:00Z'), '2026-12-02');
  assert.equal(dashboardDayKey('2026-12-01'), '2026-12-01');
  assert.equal(dashboardPeriodContains('2026-12-01T20:00:00Z', '2026-12-02'), true);
  assert.equal(dashboardPeriodContains('2026-12-02T18:30:00Z', '2026-12-02'), false);
  assert.equal(dashboardPeriodContains(undefined, dashboardDayKey()), false);
  assert.equal(dashboardPeriodContains(null, dashboardDayKey()), false);
});
test('selected weeks include Monday to Sunday across month and year boundaries', () => {
  assert.equal(dashboardPeriodContains('2025-12-29', '2026-01-01', 'thisWeek'), true);
  assert.equal(dashboardPeriodContains('2026-01-04', '2026-01-01', 'thisWeek'), true);
  assert.equal(dashboardPeriodContains('2026-01-05', '2026-01-01', 'thisWeek'), false);
  assert.equal(dashboardPeriodContains('2024-02-29', '2024-02-29'), true);
});
