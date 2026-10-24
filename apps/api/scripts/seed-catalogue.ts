import { PrismaClient, ItemKind, StockLocationKind } from '@prisma/client';
import { randomUUID } from 'node:crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Catalogue & POS items database seed...');

  const businesses = await prisma.business.findMany({
    select: { id: true, name: true, branches: { select: { id: true, name: true } } },
  });

  if (businesses.length === 0) {
    console.log('No businesses found in database.');
    return;
  }

  const itemsDefinition = [
    { code: '101', name: 'Masala Chai', category: 'Hot Beverages', price: 30, veg: true, unit: 'CUP', tax: 5 },
    { code: '102', name: 'South Filter Coffee', category: 'Hot Beverages', price: 40, veg: true, unit: 'CUP', tax: 5 },
    { code: '103', name: 'Cold Coffee Frappe', category: 'Cold Beverages', price: 120, veg: true, unit: 'CUP', tax: 5 },
    { code: '104', name: 'Fresh Lime Soda', category: 'Cold Beverages', price: 80, veg: true, unit: 'CUP', tax: 5 },
    { code: '105', name: 'Paneer Butter Masala', category: 'Main Course', price: 260, veg: true, unit: 'PLT', tax: 5 },
    { code: '106', name: 'Dal Makhani Dum Pukht', category: 'Main Course', price: 220, veg: true, unit: 'PLT', tax: 5 },
    { code: '107', name: 'Butter Tandoori Naan', category: 'Breads & Rice', price: 50, veg: true, unit: 'PCS', tax: 5 },
    { code: '108', name: 'Steamed Basmati Rice', category: 'Breads & Rice', price: 120, veg: true, unit: 'PLT', tax: 5 },
    { code: '109', name: 'Crispy Veg Spring Rolls', category: 'Quick Snacks', price: 150, veg: true, unit: 'PLT', tax: 5 },
    { code: '110', name: 'Paneer Tikka Kathi Roll', category: 'Quick Snacks', price: 160, veg: true, unit: 'PCS', tax: 5 },
    { code: '111', name: 'Executive Lunch Thali', category: 'Combos', price: 299, veg: true, unit: 'PLT', tax: 5, kind: 'COMBO' },
    { code: '112', name: 'Classic Breakfast Platter', category: 'Combos', price: 199, veg: true, unit: 'PLT', tax: 5, kind: 'COMBO' },
    { code: '113', name: 'Bottled Mineral Water', category: 'Cold Beverages', price: 25, veg: true, unit: 'BTL', tax: 18 },
    { code: '114', name: 'Chocolate Fudge Brownie', category: 'Quick Snacks', price: 140, veg: true, unit: 'PCS', tax: 18 },
  ];

  for (const b of businesses) {
    console.log(`\n📦 Seeding catalogue items for business: ${b.name} (${b.id})`);

    // 1. Ensure branch
    let branchId = b.branches[0]?.id;
    if (!branchId) {
      const newBranch = await prisma.branch.create({
        data: {
          id: randomUUID(),
          businessId: b.id,
          name: 'Main Flagship Branch',
          code: 'MAIN-01',
          city: 'Main City',
          state: 'State',
          addressLine1: 'Main Market Road',
          postalCode: '751001',
          phone: '+919876500000',
          isPrimary: true,
          isActive: true,
        },
      });
      branchId = newBranch.id;
    }

    // 2. Units
    const unitsMap = new Map<string, string>();
    const unitsData = [
      { code: 'PCS', name: 'Piece' },
      { code: 'PLT', name: 'Plate' },
      { code: 'CUP', name: 'Cup' },
      { code: 'BTL', name: 'Bottle' },
    ];
    for (const u of unitsData) {
      const unit = await prisma.unit.upsert({
        where: { businessId_code: { businessId: b.id, code: u.code } },
        create: { id: randomUUID(), businessId: b.id, code: u.code, name: u.name, decimalPlaces: 0 },
        update: { name: u.name },
      });
      unitsMap.set(u.code, unit.id);
    }

    // 3. Tax Rates
    const taxRatesMap = new Map<number, string>();
    const taxesData = [
      { name: 'GST 5% Standard F&B', rate: 5 },
      { name: 'GST 12% Goods', rate: 12 },
      { name: 'GST 18% Standard', rate: 18 },
    ];
    for (const t of taxesData) {
      let tax = await prisma.taxRate.findFirst({
        where: { businessId: b.id, rate: t.rate },
      });
      if (!tax) {
        tax = await prisma.taxRate.create({
          data: {
            id: randomUUID(),
            businessId: b.id,
            name: t.name,
            rate: t.rate,
            effectiveFrom: new Date('2024-01-01'),
          },
        });
      }
      taxRatesMap.set(t.rate, tax.id);
    }

    // 4. Categories
    const categoriesMap = new Map<string, string>();
    const categoriesList = [
      'Hot Beverages',
      'Cold Beverages',
      'Main Course',
      'Breads & Rice',
      'Quick Snacks',
      'Combos',
      'Retail & Care',
    ];
    for (const catName of categoriesList) {
      let cat = await prisma.itemCategory.findFirst({
        where: { businessId: b.id, name: catName },
      });
      if (!cat) {
        cat = await prisma.itemCategory.create({
          data: {
            id: randomUUID(),
            businessId: b.id,
            name: catName,
            isActive: true,
          },
        });
      }
      categoriesMap.set(catName, cat.id);
    }

    // 5. Stock Location
    let location = await prisma.stockLocation.findFirst({
      where: { businessId: b.id, branchId },
    });
    if (!location) {
      location = await prisma.stockLocation.create({
        data: {
          id: randomUUID(),
          businessId: b.id,
          branchId,
          name: 'Main Counter & Kitchen Store',
          kind: StockLocationKind.STORE,
          isSellable: true,
          isActive: true,
        },
      });
    }

    // 6. Default Price List
    let priceList = await prisma.priceList.findFirst({
      where: { businessId: b.id, isDefault: true },
    });
    if (!priceList) {
      priceList = await prisma.priceList.create({
        data: {
          id: randomUUID(),
          businessId: b.id,
          name: 'Standard Dine-In & Counter Menu',
          isDefault: true,
          isActive: true,
        },
      });
    }

    // 7. Seed items
    for (const itemDef of itemsDefinition) {
      const existing = await prisma.item.findFirst({
        where: { businessId: b.id, name: itemDef.name },
      });
      if (!existing) {
        const itemId = randomUUID();
        const variantId = randomUUID();
        const sku = `SKU-${itemDef.code}`;
        const baseUnitId = unitsMap.get(itemDef.unit) || unitsMap.get('PCS')!;
        const taxRateId = taxRatesMap.get(itemDef.tax) || taxRatesMap.get(5)!;
        const categoryId = categoriesMap.get(itemDef.category) ?? null;

        const createdItem = await prisma.item.create({
          data: {
            id: itemId,
            businessId: b.id,
            name: itemDef.name,
            kind: (itemDef.kind as ItemKind) || ItemKind.GOODS,
            baseUnitId,
            taxRateId,
            categoryId,
            mrp: itemDef.price,
            isVeg: itemDef.veg,
            priceIncludesTax: true,
            tracksStock: true,
            isActive: true,
            variants: {
              create: {
                id: variantId,
                businessId: b.id,
                name: 'Standard',
                sku,
                barcode: itemDef.code,
              },
            },
          },
        });

        // Price list entry
        await prisma.priceListItem.create({
          data: {
            id: randomUUID(),
            businessId: b.id,
            priceListId: priceList.id,
            variantId,
            unitId: baseUnitId,
            price: itemDef.price,
            validFrom: new Date('2024-01-01'),
          },
        });

        // 6. Stock balance & batch
        const expiryDate = itemDef.code === '101'
          ? new Date(Date.now() + 20 * 24 * 60 * 60 * 1000) // 20 days (near expiry)
          : itemDef.code === '105'
          ? new Date(Date.now() + 45 * 24 * 60 * 60 * 1000) // 45 days
          : new Date('2027-12-31');

        const batch = await prisma.stockBatch.upsert({
          where: {
            businessId_variantId_batchNo: {
              businessId: b.id,
              variantId,
              batchNo: `LOT-2026-${itemDef.code}`,
            },
          },
          create: {
            id: randomUUID(),
            businessId: b.id,
            variantId,
            batchNo: `LOT-2026-${itemDef.code}`,
            expiryDate,
            mrp: itemDef.price,
            purchaseRate: itemDef.price * 0.4,
          },
          update: {
            expiryDate,
          },
        });

        // Stock balance
        const existingBalance = await prisma.stockBalance.findFirst({
          where: { businessId: b.id, locationId: location.id, variantId },
        });

        if (!existingBalance) {
          await prisma.stockBalance.create({
            data: {
              id: randomUUID(),
              businessId: b.id,
              locationId: location.id,
              variantId,
              batchId: batch.id,
              onHand: 100,
              avgCost: itemDef.price * 0.4,
            },
          });
        }

        console.log(`  + Created item: ${createdItem.name} (#${itemDef.code}) - ₹${itemDef.price}`);
      }

      // 7. Seed Suppliers for this business
      const suppliersData = [
        {
          name: 'Cipla & Sun Pharma Logistics',
          code: 'SUP-CIPLA',
          category: 'Pharmacy',
          contactPerson: 'Ramesh Sharma',
          phone: '+919876543210',
          email: 'orders@cipladist.in',
          gstin: '21AABCC1234D1Z5',
          drugLic: 'DL-20B-78901',
          termsDays: 30,
        },
        {
          name: 'Fresh Dairy & Agro Direct Ltd',
          code: 'SUP-DAIRY',
          category: 'F&B / Dairy',
          contactPerson: 'Sunil Patel',
          phone: '+919812345678',
          email: 'supply@freshagro.com',
          gstin: '21AABFD9876E1Z2',
          drugLic: 'FSSAI-100200210001',
          termsDays: 15,
        },
        {
          name: 'Hindustan FMCG Mega Distributors',
          code: 'SUP-FMCG',
          category: 'General',
          contactPerson: 'Anjali Verma',
          phone: '+919823456789',
          email: 'sales@fmcgdist.com',
          gstin: '21AABHG5432F1Z8',
          drugLic: '',
          termsDays: 45,
        },
      ];

      for (const sup of suppliersData) {
        await prisma.supplier.upsert({
          where: { businessId_code: { businessId: b.id, code: sup.code } },
          create: {
            id: randomUUID(),
            businessId: b.id,
            name: sup.name,
            code: sup.code,
            gstin: sup.gstin,
            stateCode: '21',
            drugLicenceNo: sup.drugLic || null,
            contactName: sup.contactPerson,
            phone: sup.phone,
            email: sup.email,
            address: {
              category: sup.category,
              city: 'Distribution Hub',
            },
            paymentTermsDays: sup.termsDays,
            isActive: true,
          },
          update: {},
        });
      }
      console.log(`  + Seeded 3 verified suppliers for ${b.name}`);
    }
  }

  const finalCount = await prisma.item.count();
  const supplierCount = await prisma.supplier.count();
  console.log(`\n🎉 Done! Total items: ${finalCount}, Total suppliers: ${supplierCount}`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
