/** Legacy salon catalogue is managed through SQL rather than Prisma models. */
export const salonServiceTableSql = `CREATE TABLE IF NOT EXISTS salon_services (
  id VARCHAR(64) PRIMARY KEY,
  business_id VARCHAR(64) NOT NULL,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(128) NOT NULL DEFAULT 'Hair Care & Styling',
  gender VARCHAR(32) NOT NULL DEFAULT 'Unisex',
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  price NUMERIC(12,2) NOT NULL,
  offer_price NUMERIC(12,2),
  description TEXT NOT NULL DEFAULT '',
  status VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
  included_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  popularity_badge VARCHAR(128),
  media JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;

export const salonServiceMediaColumnSql = `ALTER TABLE salon_services ADD COLUMN IF NOT EXISTS media JSONB NOT NULL DEFAULT '[]'::jsonb`;
export const salonServiceBusinessIndexSql = `CREATE INDEX IF NOT EXISTS idx_salon_services_business_created ON salon_services (business_id, created_at DESC)`;
