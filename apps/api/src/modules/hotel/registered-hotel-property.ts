import type { Prisma } from '@prisma/client';
import { packForCategory } from '../setup/industry-pack';

/** Link registration data to the PMS without inventing rooms, rates or an address. */
export async function ensureRegisteredHotelProperty(tx: Prisma.TransactionClient, businessId: string) {
  const existing = await tx.hotelProperty.findFirst({ where: { businessId } });
  if (existing) return existing;

  const business = await tx.business.findFirst({
    where: { id: businessId, deletedAt: null },
    include: {
      branches: { where: { deletedAt: null, isActive: true }, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }], take: 1 },
      memberships: { where: { role: 'OWNER', isActive: true, deletedAt: null }, include: { user: true }, orderBy: { createdAt: 'asc' }, take: 1 },
    },
  });
  if (!business || packForCategory(business.category) !== 'HOTEL') return null;
  const branch = business.branches[0];
  const owner = business.memberships[0]?.user;

  // A stable ID makes concurrent registration/first-load requests idempotent.
  return tx.hotelProperty.upsert({
    where: { id: businessId },
    update: {},
    create: {
      id: businessId,
      businessId,
      branchId: branch?.id ?? null,
      name: business.name,
      slug: `hotel-${businessId}`,
      addressLine1: branch?.addressLine1 ?? '',
      addressLine2: branch?.addressLine2 ?? null,
      city: branch?.city ?? '',
      state: branch?.state ?? '',
      postalCode: branch?.postalCode ?? '',
      latitude: branch?.latitude ?? null,
      longitude: branch?.longitude ?? null,
      timeZone: business.timezone,
      contactPhone: branch?.phone || owner?.phone || null,
      contactEmail: owner?.email ?? null,
      gstin: business.gstin,
      status: 'DRAFT',
      listedOnMarketplace: false,
    },
  });
}
