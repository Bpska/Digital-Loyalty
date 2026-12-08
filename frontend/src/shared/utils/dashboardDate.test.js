import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardDayKey, dashboardPeriodContains, shiftDashboardDay, formatDashboardPeriodLabel } from './dashboardDate.js';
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
test('yesterday, thisMonth, and custom date filters match exact calendar windows', () => {
  assert.equal(shiftDashboardDay('2026-03-01', -1), '2026-02-28');
  assert.equal(dashboardPeriodContains('2026-02-28', '2026-03-01', 'yesterday'), true);
  assert.equal(dashboardPeriodContains('2026-03-01', '2026-03-01', 'yesterday'), false);
  assert.equal(dashboardPeriodContains('2026-12-01', '2026-12-08', 'thisMonth'), true);
  assert.equal(dashboardPeriodContains('2026-11-30', '2026-12-08', 'thisMonth'), false);
  assert.equal(dashboardPeriodContains('2026-12-05', '2026-12-05', 'custom'), true);
  assert.equal(formatDashboardPeriodLabel('yesterday', '', 'Today'), 'Previous Day');
  assert.equal(formatDashboardPeriodLabel('thisMonth', '', 'Today'), 'This Month');
});
