import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportWeek, shiftReportDate, reportDate, reportMoney } from './weeklyReport.js';
test('weekly selector uses full Monday–Sunday weeks across year boundaries', () => {
  assert.deepEqual(reportWeek('2026-01-01'), { start: '2025-12-29', end: '2026-01-04' });
  assert.equal(shiftReportDate('2026-01-01', -7), '2025-12-25');
});
test('weekly selector handles leap years and preserves complete report dates', () => {
  assert.deepEqual(reportWeek('2024-02-29'), { start: '2024-02-26', end: '2024-03-03' });
  assert.equal(reportDate('2026-12-06'), '06 Dec 2026');
  assert.equal(reportMoney(-1200.5), '-₹1,200.50');
});
