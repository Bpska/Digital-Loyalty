CREATE TABLE IF NOT EXISTS salon_bookings (
    id TEXT PRIMARY KEY,
    booking_number TEXT NOT NULL,
    business_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    service_id TEXT NOT NULL,
    service_name TEXT NOT NULL,
    service_category TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    amount NUMERIC NOT NULL,
    booking_date TEXT NOT NULL,
    booking_time TEXT NOT NULL,
    staff_id TEXT,
    staff_name TEXT NOT NULL,
    status TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    notes TEXT NOT NULL,
    source TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

ALTER TABLE salon_bookings ADD COLUMN IF NOT EXISTS customer_user_id UUID;

CREATE INDEX IF NOT EXISTS idx_salon_bookings_business ON salon_bookings (business_id, created_at DESC);
