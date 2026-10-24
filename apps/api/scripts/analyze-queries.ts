import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runExplain(label: string, query: string, params: any[] = []) {
  console.log(`\n======================================================`);
  console.log(`🔍 EXPLAIN PLAN: ${label}`);
  console.log(`Query: ${query}`);
  console.log(`Params: ${JSON.stringify(params)}`);
  console.log(`------------------------------------------------------`);
  try {
    const rawSql = `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) ${query}`;
    const result = await prisma.$queryRawUnsafe<Array<Record<string, string>>>(rawSql, ...params);
    const plan = result.map((r) => Object.values(r)[0]).join('\n');
    console.log(plan);
  } catch (err) {
    console.error(`Failed to explain: ${(err as Error).message}`);
  }
}

async function main() {
  const customerId = 'c0000000-0000-4000-8000-000000000002';

  // 1. Hotel Properties marketplace list
  await runExplain(
    'Marketplace Hotel Properties (Status LIVE, Listed = true, order by starRating DESC)',
    `SELECT id, name, city, address_line_1, description, star_rating 
     FROM hotel_properties 
     WHERE status = 'LIVE' AND listed_on_marketplace = true 
     ORDER BY star_rating DESC 
     LIMIT 20`
  );

  // 2. Hotel Properties by City
  await runExplain(
    'Marketplace Hotel Properties Filtered by City',
    `SELECT id, name, city, address_line_1, description, star_rating 
     FROM hotel_properties 
     WHERE status = 'LIVE' AND listed_on_marketplace = true AND city = 'Puri' 
     ORDER BY star_rating DESC 
     LIMIT 20`
  );

  // 3. Customer Bookings list
  await runExplain(
    'Customer Hotel Bookings (customer_user_id ordered by created_at DESC)',
    `SELECT id, booking_number, status, payment_mode, check_in, check_out, nights_count, 
            grand_total, paid_amount, balance_amount, created_at 
     FROM hotel_bookings 
     WHERE customer_user_id = $1::uuid 
     ORDER BY created_at DESC 
     LIMIT 20`,
    [customerId]
  );

  // 4. Nearby Active Branches
  await runExplain(
    'Active Branches with Active Business join',
    `SELECT b.id, b.business_id, b.name AS branch_name, b.city, b.latitude, b.longitude, 
            biz.name AS business_name, biz.category 
     FROM branches b 
     JOIN businesses biz ON b.business_id = biz.id 
     WHERE b.is_active = true AND b.deleted_at IS NULL 
       AND biz.status = 'ACTIVE' AND biz.deleted_at IS NULL 
     ORDER BY biz.name ASC, b.name ASC 
     LIMIT 100`
  );

  // 5. Customer Loyalty Wallets
  await runExplain(
    'Customer Loyalty Wallets',
    `SELECT id, business_id, points_balance, lifetime_earned 
     FROM loyalty_wallets 
     WHERE customer_id = $1::uuid`,
    [customerId]
  );

  // 6. Customer Check-ins History (from audit logs)
  await runExplain(
    'Customer Check-in History from Audit Logs',
    `SELECT id, business_id, entity_id, after, created_at 
     FROM audit_logs 
     WHERE actor_id = $1::uuid AND action = 'customer.checkin' 
     ORDER BY created_at DESC 
     LIMIT 25`,
    [customerId]
  );

  await prisma.$disconnect();
}

main().catch(console.error);
