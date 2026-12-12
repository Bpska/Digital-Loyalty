import { PrismaClient, IndustryPack } from '@prisma/client';
import * as argon2 from 'argon2';
import { v7 as uuidv7 } from 'uuid';

const prisma = new PrismaClient();

interface DemoBusinessSpec {
  email: string;
  password: string;
  name: string;
  phone: string;
  businessName: string;
  category: string;
  pack: IndustryPack;
}

const DEMO_BUSINESSES: DemoBusinessSpec[] = [
  {
    email: 'owner@kirana.com',
    password: 'kirana123',
    name: 'Ramesh Kirana Owner',
    phone: '+919900000001',
    businessName: 'Asha Kirana & Mart',
    category: 'KIRANA',
    pack: 'RETAIL',
  },
  {
    email: 'owner@hotel.com',
    password: 'hotel123',
    name: 'Vikram Hotel Owner',
    phone: '+919900000002',
    businessName: 'Kalinga Grand Hotel',
    category: 'HOTEL',
    pack: 'HOTEL',
  },
  {
    email: 'owner@restaurant.com',
    password: 'restaurant123',
    name: 'Arjun Café & Bistro',
    phone: '+919900000003',
    businessName: 'Masala Brew Bistro',
    category: 'RESTAURANT',
    pack: 'RESTAURANT',
  },
  {
    email: 'owner@pharmacy.com',
    password: 'pharm123',
    name: 'Dr. Meera Pharmacy',
    phone: '+919900000004',
    businessName: 'CarePlus Pharmacy',
    category: 'PHARMACY',
    pack: 'PHARMACY',
  },
  {
    email: 'salon@heylane.com',
    password: 'salon123',
    name: 'Ananya Salon & Spa',
    phone: '+919900000005',
    businessName: 'Aura Studio & Spa',
    category: 'SALON',
    pack: 'RETAIL',
  },
  {
    email: 'owner@custom.com',
    password: 'custom123',
    name: 'Kiran Custom Owner',
    phone: '+919900000006',
    businessName: 'Custom Workspace Store',
    category: 'CUSTOM',
    pack: 'RETAIL',
  },
];

async function upsertUser(
  email: string,
  name: string,
  phone: string,
  password: string,
  platformRole: 'NONE' | 'SUPER_ADMIN' = 'NONE',
) {
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { name, passwordHash, platformRole, isActive: true, deletedAt: null },
    });
  }
  return prisma.user.create({
    data: {
      id: uuidv7(),
      email,
      name,
      phone,
      passwordHash,
      platformRole,
      isActive: true,
    },
  });
}

async function ensureBusinessDefaults(businessId: string, pack: IndustryPack) {
  let branch = await prisma.branch.findFirst({
    where: { businessId, deletedAt: null },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  });
  if (!branch) {
    branch = await prisma.branch.create({
      data: {
        id: uuidv7(),
        businessId,
        name: 'Main Branch',
        code: 'MAIN',
        addressLine1: 'MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        isPrimary: true,
      },
    });
  }

  const isFoodService = pack === 'RESTAURANT' || pack === 'CAFE';
  await prisma.businessIndustryPack.upsert({
    where: { businessId_pack: { businessId, pack } },
    create: {
      id: uuidv7(),
      businessId,
      pack,
      settings: isFoodService ? { tableService: true, kitchenRouting: true } : {},
    },
    update: { enabled: true },
  });

  await prisma.unit.upsert({
    where: { businessId_code: { businessId, code: 'PCS' } },
    create: { id: uuidv7(), businessId, code: 'PCS', name: 'Piece', decimalPlaces: 0 },
    update: {},
  });

  let location = await prisma.stockLocation.findFirst({
    where: { businessId, branchId: branch.id, isSellable: true },
  });
  if (!location) {
    location = await prisma.stockLocation.create({
      data: {
        id: uuidv7(),
        businessId,
        branchId: branch.id,
        name: 'Main Store',
        kind: 'STORE',
        isSellable: true,
      },
    });
  }

  const terminal = await prisma.billingTerminal.findFirst({
    where: { businessId, branchId: branch.id, isActive: true },
  });
  if (!terminal) {
    await prisma.billingTerminal.create({
      data: {
        id: uuidv7(),
        businessId,
        branchId: branch.id,
        defaultLocationId: location.id,
        name: 'Counter 1',
        invoiceSeriesPrefix: 'INV',
      },
    });
  }

  if (isFoodService) {
    const station = await prisma.kitchenStation.findFirst({
      where: { businessId, branchId: branch.id },
    });
    if (!station) {
      await prisma.kitchenStation.create({
        data: { id: uuidv7(), businessId, branchId: branch.id, name: 'Kitchen' },
      });
    }
  }
}

async function seedDemoPanels() {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed demo credentials outside explicit ALLOW_DEMO_SEED=true non-production environments.');
  }
  for (const spec of DEMO_BUSINESSES) {
    const user = await upsertUser(spec.email, spec.name, spec.phone, spec.password, 'NONE');

    let membership = await prisma.membership.findFirst({
      where: { userId: user.id, isActive: true, deletedAt: null },
      include: { business: true },
    });

    if (!membership) {
      const businessId = uuidv7();
      const slug = `demo-${spec.category.toLowerCase()}-${businessId.slice(0, 8)}`;
      await prisma.business.create({
        data: {
          id: businessId,
          name: spec.businessName,
          slug,
          category: spec.category,
          status: 'ACTIVE',
        },
      });
      membership = await prisma.membership.create({
        data: { id: uuidv7(), userId: user.id, businessId, role: 'OWNER', isActive: true },
        include: { business: true },
      });
    } else {
      await prisma.business.update({
        where: { id: membership.businessId },
        data: { category: spec.category, status: 'ACTIVE', deletedAt: null },
      });
    }

    await ensureBusinessDefaults(membership.businessId, spec.pack);
    console.log(`Seeded ${spec.category}: ${spec.email}`);
  }

  // Super Admin demo account
  await upsertUser('admin@heylane.in', 'HeyLane Super Admin', '+919900000007', 'admin123', 'SUPER_ADMIN');
  console.log('Seeded SUPER_ADMIN: admin@heylane.in');

  // Customer demo account
  await upsertUser('customer@heylane.com', 'Demo Customer', '+919900000008', 'customer123', 'NONE');
  console.log('Seeded CUSTOMER: customer@heylane.com');
}

seedDemoPanels()
  .catch((err) => {
    console.error('Demo panel seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
