CREATE TABLE IF NOT EXISTS salon_services (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    gender TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    price NUMERIC NOT NULL,
    offer_price NUMERIC,
    description TEXT NOT NULL,
    status TEXT NOT NULL,
    included_items JSONB NOT NULL,
    popularity_badge TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE salon_services
    ADD COLUMN IF NOT EXISTS image_data BYTEA,
    ADD COLUMN IF NOT EXISTS image_content_type TEXT;

CREATE INDEX IF NOT EXISTS idx_salon_services_business ON salon_services (business_id, created_at DESC);

CREATE TABLE IF NOT EXISTS salon_staff (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    name TEXT NOT NULL,
    gender TEXT NOT NULL,
    age INTEGER NOT NULL,
    phone TEXT NOT NULL,
    role TEXT NOT NULL,
    base_salary NUMERIC NOT NULL,
    joining_date TEXT NOT NULL,
    status TEXT NOT NULL,
    specialties JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS salon_staff_attendance (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    staff_id TEXT NOT NULL,
    month_key TEXT NOT NULL,
    days_data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (business_id, staff_id, month_key)
);

CREATE TABLE IF NOT EXISTS salon_staff_salary_payments (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    staff_id TEXT NOT NULL,
    month_key TEXT NOT NULL,
    paid_amount NUMERIC NOT NULL,
    payment_method TEXT NOT NULL,
    notes TEXT NOT NULL,
    payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
