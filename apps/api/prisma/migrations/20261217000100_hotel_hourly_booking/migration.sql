ALTER TABLE hotel_bookings
  ADD COLUMN stay_mode VARCHAR(8) NOT NULL DEFAULT 'NIGHTLY',
  ADD COLUMN scheduled_check_in TIMESTAMPTZ(3),
  ADD COLUMN scheduled_check_out TIMESTAMPTZ(3),
  ADD COLUMN hourly_pack_hours INTEGER,
  ADD COLUMN hourly_buffer_minutes INTEGER;

CREATE TABLE hotel_hourly_hold_rooms (
  hold_id UUID NOT NULL REFERENCES hotel_booking_holds(id) ON DELETE CASCADE ON UPDATE CASCADE,
  room_id UUID NOT NULL REFERENCES hotel_rooms(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  starts_at TIMESTAMPTZ(3) NOT NULL,
  blocks_until TIMESTAMPTZ(3) NOT NULL,
  PRIMARY KEY (hold_id, room_id),
  CHECK (starts_at < blocks_until)
);

CREATE INDEX hotel_hourly_hold_rooms_room_id_starts_at_blocks_until_idx
  ON hotel_hourly_hold_rooms(room_id, starts_at, blocks_until);

UPDATE hotel_bookings AS booking
SET stay_mode = 'HOURLY'
FROM hotel_quotes AS quote
WHERE booking.quote_id = quote.id AND quote.request->>'stayMode' = 'HOURLY';

WITH verified AS (
  SELECT booking.id, (quote.request->>'packHours')::int AS hours,
    ((booking.check_in + (quote.request->>'checkInTime')::time) AT TIME ZONE property.time_zone) AS begins
  FROM hotel_bookings AS booking
  JOIN hotel_quotes AS quote ON quote.id = booking.quote_id
  JOIN hotel_properties AS property ON property.id = booking.property_id
  WHERE booking.stay_mode = 'HOURLY'
    AND quote.request->>'checkInTime' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    AND quote.request->>'packHours' IN ('3', '6', '12')
    AND property.time_zone IN (SELECT name FROM pg_timezone_names)
)
UPDATE hotel_bookings AS booking
SET hourly_pack_hours = verified.hours,
    scheduled_check_in = verified.begins,
    scheduled_check_out = verified.begins + make_interval(hours => verified.hours)
FROM verified WHERE booking.id = verified.id;

ALTER TABLE hotel_room_assignments ADD COLUMN hourly BOOLEAN NOT NULL DEFAULT false;
UPDATE hotel_room_assignments AS assignment SET hourly = true
FROM hotel_bookings AS booking WHERE assignment.booking_id = booking.id AND booking.stay_mode = 'HOURLY';
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE hotel_room_assignments DROP CONSTRAINT IF EXISTS hotel_room_assignments_no_overlap;
ALTER TABLE hotel_room_assignments ADD CONSTRAINT hotel_room_assignments_no_overlap
  EXCLUDE USING gist (room_id WITH =, daterange(check_in, check_out, '[)') WITH &&)
  WHERE (status = 'ACTIVE' AND NOT hourly);
