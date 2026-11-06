const path = require('path');
const baseDir = 'C:/Users/sjena/Downloads/loyality/Digital-Loyalty';
const { PrismaClient } = require(path.join(baseDir, 'node_modules/@prisma/client'));
const argon2 = require(path.join(baseDir, 'node_modules/argon2'));
const { randomUUID } = require('crypto');

async function main() {
  const prisma = new PrismaClient();
  const passwordHash = await argon2.hash('salon123', { type: argon2.argon2id });

  // 1. Create or update Business
  const businessSlug = 'luxe-salon-spa';
  let business = await prisma.business.findFirst({
    where: { slug: businessSlug }
  });

  if (!business) {
    business = await prisma.business.create({
      data: {
        id: 'b0000000-0000-4000-8000-000000000099',
        name: 'Luxe Salon & Spa',
        legalName: 'Luxe Salon & Spa Pvt Ltd',
        slug: businessSlug,
        category: 'SALON',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        status: 'ACTIVE',
      }
    });
    console.log('Created business:', business.name, business.id);
  } else {
    console.log('Business exists:', business.name, business.id);
  }

  // 2. Create or update User for salon@heylane.com
  const email = 'salon@heylane.com';
  let user = await prisma.user.findFirst({
    where: { email }
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        id: 'c0000000-0000-4000-8000-000000000099',
        name: 'Salon Business Owner',
        email,
        phone: '+919876543299',
        platformRole: 'NONE',
        personRole: 'CUSTOMER',
        passwordHash,
      }
    });
    console.log('Created user:', user.email, user.id);
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash }
    });
    console.log('Updated user password:', user.email);
  }

  // Also support owner@salon.com
  const altEmail = 'owner@salon.com';
  let altUser = await prisma.user.findFirst({ where: { email: altEmail } });
  if (!altUser) {
    altUser = await prisma.user.create({
      data: {
        id: 'c0000000-0000-4000-8000-000000000098',
        name: 'Salon Business Owner',
        email: altEmail,
        phone: '+919876543298',
        platformRole: 'NONE',
        personRole: 'CUSTOMER',
        passwordHash,
      }
    });
    console.log('Created alt user:', altUser.email);
  } else {
    await prisma.user.update({
      where: { id: altUser.id },
      data: { passwordHash }
    });
  }

  // 3. Connect Membership as OWNER
  for (const u of [user, altUser]) {
    const existingMembership = await prisma.membership.findFirst({
      where: {
        userId: u.id,
        businessId: business.id
      }
    });

    if (!existingMembership) {
      await prisma.membership.create({
        data: {
          id: randomUUID(),
          userId: u.id,
          businessId: business.id,
          role: 'OWNER',
          isActive: true
        }
      });
      console.log('Created OWNER membership for:', u.email);
    }
  }

  // 4. Ensure a primary branch exists for the business
  const branch = await prisma.branch.findFirst({
    where: { businessId: business.id }
  });
  if (!branch) {
    await prisma.branch.create({
      data: {
        id: 'b0000000-0000-4000-8000-000000000097',
        businessId: business.id,
        name: 'Main Salon & Spa Branch',
        code: 'SLN-01',
        isPrimary: true,
        isActive: true,
        addressLine1: 'Indiranagar 100ft Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038'
      }
    });
    console.log('Created main branch for Salon');
  }

  await prisma.$disconnect();
  console.log('Seeding completed successfully!');
}

main().catch(console.error);
