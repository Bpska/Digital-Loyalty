import { PrismaClient } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial SaaS plans into database...');

  const plans = [
    {
      id: uuidv7(),
      code: 'FREE',
      name: 'Free Trial',
      priceMonthly: 0,
      priceYearly: 0,
      limits: { max_branches: 1, max_staff: 2, max_items: 50, max_terminals: 1 },
      features: ['loyalty_basic', 'pos_counter', 'qr_checkin'],
      isActive: true,
    },
    {
      id: uuidv7(),
      code: 'STARTER',
      name: 'Starter Plan',
      priceMonthly: 999,
      priceYearly: 9990,
      limits: { max_branches: 2, max_staff: 5, max_items: 500, max_terminals: 2 },
      features: ['loyalty_basic', 'pos_counter', 'qr_checkin', 'inventory_basic', 'reports_basic'],
      isActive: true,
    },
    {
      id: uuidv7(),
      code: 'GROWTH',
      name: 'Growth Business',
      priceMonthly: 2499,
      priceYearly: 24990,
      limits: { max_branches: 5, max_staff: 20, max_items: 5000, max_terminals: 5 },
      features: ['loyalty_advanced', 'pos_multi', 'qr_checkin', 'inventory_full', 'fnb_kitchen', 'hotel_basic', 'marketing_campaigns'],
      isActive: true,
    },
    {
      id: uuidv7(),
      code: 'ENTERPRISE',
      name: 'Enterprise Multi-Chain',
      priceMonthly: 7999,
      priceYearly: 79990,
      limits: { max_branches: 50, max_staff: 200, max_items: 50000, max_terminals: 50 },
      features: ['loyalty_advanced', 'pos_multi', 'qr_checkin', 'inventory_full', 'fnb_kitchen', 'hotel_full', 'marketing_campaigns', 'api_access', 'custom_domain'],
      isActive: true,
    },
  ];

  for (const p of plans) {
    await prisma.plan.upsert({
      where: { code: p.code },
      create: p,
      update: {
        name: p.name,
        priceMonthly: p.priceMonthly,
        priceYearly: p.priceYearly,
        limits: p.limits,
        features: p.features,
        isActive: p.isActive,
      },
    });
  }

  console.log('Seeded 4 default plans successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding plans:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
