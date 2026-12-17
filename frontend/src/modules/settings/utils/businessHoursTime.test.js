import test from 'node:test';
import assert from 'node:assert/strict';
import {
  to12HourParts,
  from12HourParts,
  formatTimeByMode,
  formatHoursRangeByMode,
} from './businessHoursTime.js';

test('converts between 24-hour HH:mm and 12-hour AM/PM time parts accurately', () => {
  assert.deepEqual(to12HourParts('00:15'), { hour12: '12', minute: '15', period: 'AM' });
  assert.deepEqual(to12HourParts('09:30'), { hour12: '09', minute: '30', period: 'AM' });
  assert.deepEqual(to12HourParts('12:00'), { hour12: '12', minute: '00', period: 'PM' });
  assert.deepEqual(to12HourParts('21:45'), { hour12: '09', minute: '45', period: 'PM' });

  assert.equal(from12HourParts({ hour12: '12', minute: '00', period: 'AM' }), '00:00');
  assert.equal(from12HourParts({ hour12: '12', minute: '30', period: 'PM' }), '12:30');
  assert.equal(from12HourParts({ hour12: '09', minute: '00', period: 'PM' }), '21:00');
  assert.equal(from12HourParts({ hour12: '07', minute: '15', period: 'AM' }), '07:15');
});

test('formats business hours ranges strictly by 12h or 24h mode', () => {
  const entry = { open: '07:00', close: '23:00', closed: false };
  assert.equal(formatTimeByMode('07:00', '12h'), '7:00 AM');
  assert.equal(formatTimeByMode('23:00', '12h'), '11:00 PM');
  assert.equal(formatTimeByMode('7:00 AM', '24h'), '07:00');
  assert.equal(formatTimeByMode('11:00 PM', '24h'), '23:00');
  assert.equal(formatHoursRangeByMode(entry, '12h'), '7:00 AM – 11:00 PM');
  assert.equal(formatHoursRangeByMode(entry, '24h'), '07:00 – 23:00');
  assert.equal(formatHoursRangeByMode({ ...entry, closed: true }, '24h'), 'Closed today');
});
