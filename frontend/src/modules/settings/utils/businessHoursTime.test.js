import test from 'node:test';
import assert from 'node:assert/strict';
import { to12HourParts, from12HourParts } from './businessHoursTime.js';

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
