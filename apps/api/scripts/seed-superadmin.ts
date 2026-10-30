import * as dotenv from 'dotenv';
dotenv.config({ path: 'apps/api/.env' });
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const hash = await argon2.hash('AdminPassword123!', { type: argon2.argon2id });
  const user = await prisma.user.upsert({
    where: { email: 'admin@heylane.in' },
    create: {
      id: 'a0000000-0000-4000-8000-000000000001',
      email: 'admin@heylane.in',
      phone: '+919999999999',
      name: 'HeyLane Super Admin',
      platformRole: 'SUPER_ADMIN',
      personRole: 'CREATOR',
      passwordHash: hash,
    },
    update: {
      platformRole: 'SUPER_ADMIN',
      passwordHash: hash,
    },
  });
  console.log('✅ Super Admin account configured:', user.email, 'Role:', user.platformRole);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

