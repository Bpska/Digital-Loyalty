// Legacy salon operations use SQL tables. Bootstrap empty tables, never demo rows.
export const salonOperatingSchema = [
  `CREATE TABLE IF NOT EXISTS salon_staff (
    id VARCHAR(64) PRIMARY KEY, business_id VARCHAR(64) NOT NULL, name VARCHAR(160) NOT NULL,
    gender VARCHAR(32), age INTEGER, phone VARCHAR(32), role VARCHAR(100), base_salary NUMERIC(12,2) NOT NULL DEFAULT 0,
    joining_date VARCHAR(20), status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', specialties JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS salon_staff_attendance (
    business_id VARCHAR(64) NOT NULL, staff_id VARCHAR(64) NOT NULL, month_key VARCHAR(10) NOT NULL,
    days_data JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(staff_id, month_key)
  )`,
  `CREATE TABLE IF NOT EXISTS salon_staff_salary_payments (
    id VARCHAR(64) PRIMARY KEY, business_id VARCHAR(64) NOT NULL, staff_id VARCHAR(64) NOT NULL,
    month_key VARCHAR(10) NOT NULL, paid_amount NUMERIC(12,2) NOT NULL, payment_method VARCHAR(32), notes TEXT,
    payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS salon_bookings (
    id VARCHAR(64) PRIMARY KEY, booking_number VARCHAR(64) NOT NULL, business_id VARCHAR(64) NOT NULL,
    customer_name VARCHAR(160) NOT NULL, customer_phone VARCHAR(32) NOT NULL, service_id VARCHAR(64), service_name TEXT NOT NULL,
    service_category VARCHAR(128), duration_minutes INTEGER NOT NULL DEFAULT 45, amount NUMERIC(12,2) NOT NULL,
    services_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    booking_date VARCHAR(20) NOT NULL, booking_time VARCHAR(32) NOT NULL, staff_id VARCHAR(64), staff_name VARCHAR(160),
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING', payment_method VARCHAR(32), payment_status VARCHAR(32), notes TEXT,
    source VARCHAR(32), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), completed_at TIMESTAMPTZ,
    UNIQUE(business_id,booking_number)
  )`,
  `CREATE TABLE IF NOT EXISTS salon_booking_settings (
    business_id VARCHAR(64) PRIMARY KEY,
    slot_capacity INTEGER NOT NULL DEFAULT 5 CHECK (slot_capacity >= 1 AND slot_capacity <= 100),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `ALTER TABLE salon_bookings ADD COLUMN IF NOT EXISTS services_json JSONB NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE salon_bookings ALTER COLUMN service_name TYPE TEXT`,
  `CREATE TABLE IF NOT EXISTS salon_payments (
    id VARCHAR(64) PRIMARY KEY, receipt_number VARCHAR(64) NOT NULL, business_id VARCHAR(64) NOT NULL,
    booking_id VARCHAR(64), booking_number VARCHAR(64), customer_name VARCHAR(160) NOT NULL, customer_phone VARCHAR(32),
    service_name TEXT NOT NULL, service_category VARCHAR(128), staff_name VARCHAR(160), amount NUMERIC(12,2) NOT NULL,
    payment_method VARCHAR(32), transaction_ref VARCHAR(128), payment_date VARCHAR(20), payment_time VARCHAR(32),
    status VARCHAR(32) NOT NULL DEFAULT 'SUCCESS', notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(business_id,receipt_number)
  )`,
  `ALTER TABLE salon_payments ALTER COLUMN service_name TYPE TEXT`,
  `CREATE TABLE IF NOT EXISTS salon_loyalty_members (
    id VARCHAR(64) PRIMARY KEY, business_id VARCHAR(64) NOT NULL, customer_name VARCHAR(160) NOT NULL, phone VARCHAR(32) NOT NULL,
    email VARCHAR(320), tier VARCHAR(80), points_balance INTEGER NOT NULL DEFAULT 0, lifetime_earned INTEGER NOT NULL DEFAULT 0,
    lifetime_redeemed INTEGER NOT NULL DEFAULT 0, total_visits INTEGER NOT NULL DEFAULT 0, total_spend NUMERIC(12,2) NOT NULL DEFAULT 0,
    joined_date VARCHAR(20), last_visit_date VARCHAR(20), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS salon_loyalty_coupons (
    id VARCHAR(64) PRIMARY KEY, business_id VARCHAR(64) NOT NULL, code VARCHAR(100) NOT NULL, discount_type VARCHAR(32),
    discount_value NUMERIC(12,2), min_spend NUMERIC(12,2), max_discount NUMERIC(12,2), valid_till VARCHAR(32),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', used_count INTEGER NOT NULL DEFAULT 0, description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  ...['salon_staff', 'salon_staff_attendance', 'salon_staff_salary_payments', 'salon_bookings', 'salon_payments', 'salon_loyalty_members', 'salon_loyalty_coupons']
    .map(table => `CREATE INDEX IF NOT EXISTS idx_${table}_business ON ${table}(business_id)`),
];
