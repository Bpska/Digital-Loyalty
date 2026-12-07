import test from 'node:test';
import assert from 'node:assert/strict';
import { financePeriod } from './financeDates.js';

test('day and custom ranges compare equal-length previous periods', () => {
  assert.deepEqual(financePeriod('day', '2026-12-04'), { start: '2026-12-04', end: '2026-12-04', compareStart: '2026-12-03', compareEnd: '2026-12-03' });
  assert.deepEqual(financePeriod('custom', '2026-12-01', '2026-12-07'), { start: '2026-12-01', end: '2026-12-07', compareStart: '2026-11-24', compareEnd: '2026-11-30' });
});
test('week uses Monday–Sunday, including year boundaries', () => {
  assert.deepEqual(financePeriod('week', '2026-01-01'), { start: '2025-12-29', end: '2026-01-04', compareStart: '2025-12-22', compareEnd: '2025-12-28' });
});
test('month compares complete calendar months, including leap February', () => {
  assert.deepEqual(financePeriod('month', '2024-03-10'), { start: '2024-03-01', end: '2024-03-31', compareStart: '2024-02-01', compareEnd: '2024-02-29' });
  assert.equal(financePeriod('custom', '2026-12-04', '2026-12-01'), null);
});
