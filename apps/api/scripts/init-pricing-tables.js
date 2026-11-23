const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log('Connecting to DB via Prisma...');
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS seasonal_pricing_rules (
      id UUID PRIMARY KEY,
      property_id UUID NOT NULL REFERENCES hotel_properties(id) ON DELETE CASCADE,
      name VARCHAR(160) NOT NULL,
      description TEXT,
      room_type_id UUID,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      adjustment_type VARCHAR(30) NOT NULL DEFAULT 'PERCENT_INCREASE',
      adjustment_value DECIMAL(12, 2) NOT NULL,
      min_stay_days INT NOT NULL DEFAULT 1,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_seasonal_pricing_prop_dates ON seasonal_pricing_rules(property_id, start_date, end_date)
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS dynamic_pricing_rules (
      id UUID PRIMARY KEY,
      property_id UUID NOT NULL REFERENCES hotel_properties(id) ON DELETE CASCADE,
      name VARCHAR(160) NOT NULL,
      room_type_id UUID,
      min_occupancy_pct INT NOT NULL DEFAULT 0,
      max_occupancy_pct INT NOT NULL DEFAULT 100,
      adjustment_type VARCHAR(30) NOT NULL DEFAULT 'PERCENT_INCREASE',
      adjustment_value DECIMAL(12, 2) NOT NULL,
      min_allowed_price DECIMAL(12, 2),
      max_allowed_price DECIMAL(12, 2),
      start_date DATE,
      end_date DATE,
      priority INT NOT NULL DEFAULT 1,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_dynamic_pricing_prop_active ON dynamic_pricing_rules(property_id, is_active)
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS hotel_packages (
      id UUID PRIMARY KEY,
      property_id UUID NOT NULL REFERENCES hotel_properties(id) ON DELETE CASCADE,
      name VARCHAR(160) NOT NULL,
      description TEXT,
      room_type_id UUID,
      price DECIMAL(12, 2) NOT NULL,
      duration_nights INT NOT NULL DEFAULT 1,
      included_services JSONB NOT NULL DEFAULT '[]'::jsonb,
      valid_from DATE,
      valid_to DATE,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_hotel_packages_prop_active ON hotel_packages(property_id, is_active)
  `);

  console.log('Successfully created seasonal_pricing_rules, dynamic_pricing_rules, and hotel_packages tables!');
  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('Error creating pricing tables:', err);
  process.exit(1);
});
