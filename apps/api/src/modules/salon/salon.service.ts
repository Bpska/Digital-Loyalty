import { publishBusinessNotification } from '../business-notifications/publish-business-notification';
import { withSchemaLock } from '../../database/schema-lock';
import { salonServiceTableSql, salonServiceMediaColumnSql, salonServiceBusinessIndexSql } from './service-schema';
import { salonOperatingSchema } from './operating-schema';
import { checkoutSalonBooking } from './salon-checkout';
import type { CheckoutSalonBookingDto } from './salon.dto';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { decodeServiceMedia, validateServiceMedia } from './service-media';
import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { serviceTax, serviceWithTax } from './service-tax';
import {
  CreateSalonBookingDto,
  CreateSalonLoyaltyCouponDto,
  CreateSalonLoyaltyMemberDto,
  CreateSalonPaymentDto,
  CreateSalonServiceDto,
  CreateSalonStaffDto,
  RecordSalonSalaryPaymentDto,
  SaveSalonAttendanceDto,
  UpdateSalonServiceDto,
  UpdateSalonStaffDto,
} from './salon.dto';

export const SALON_STANDARD_TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM',
];

@Injectable()
export class SalonService implements OnModuleInit {
  private readonly logger = new Logger(SalonService.name);
  private readonly defaultBusinessId = 'b0000000-0000-4000-8000-000000000099';

  constructor(private readonly prisma: PrismaService) { }

  private async resolveBusinessName(businessId: string, db: Pick<PrismaService, '$queryRawUnsafe'> = this.prisma): Promise<string> {
    if (!businessId) return 'Salon';
    const rows = await db.$queryRawUnsafe<Array<{ name: string }>>(
      `SELECT name FROM businesses WHERE id::text = $1 LIMIT 1`,
      businessId,
    ).catch(() => []);
    return rows[0]?.name?.trim() || 'Salon';
  }

  private async getSlotCapacityLimit(businessId: string, db: Pick<PrismaService, '$queryRawUnsafe'> = this.prisma): Promise<number> {
    const rows = await db.$queryRawUnsafe<Array<{ slot_capacity: number }>>(
      `SELECT slot_capacity FROM salon_booking_settings WHERE business_id = $1 LIMIT 1`,
      businessId,
    ).catch(() => []);
    const cap = Number(rows[0]?.slot_capacity);
    return Number.isInteger(cap) && cap >= 1 ? cap : 5;
  }

  async updateSlotCapacityLimit(businessId: string, slotCapacity: number) {
    const cap = Math.max(1, Math.min(100, Math.trunc(Number(slotCapacity) || 5)));
    await this.prisma.$executeRawUnsafe(
      `INSERT INTO salon_booking_settings (business_id, slot_capacity, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (business_id) DO UPDATE SET slot_capacity = EXCLUDED.slot_capacity, updated_at = NOW()`,
      businessId,
      cap,
    );
    return { businessId, slotCapacity: cap };
  }

  async getSlotAvailability(businessId?: string, bookingDate?: string) {
    const bizId = businessId?.trim() || this.defaultBusinessId;
    const date = bookingDate?.trim() || new Date().toISOString().split('T')[0]!;
    const [slotCapacity, bookedRows] = await Promise.all([
      this.getSlotCapacityLimit(bizId),
      this.prisma.$queryRawUnsafe<Array<{ bookingTime: string; cnt: number }>>(
        `SELECT booking_time as "bookingTime", COUNT(*)::int as cnt
         FROM salon_bookings
         WHERE business_id = $1 AND booking_date = $2 AND status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS')
         GROUP BY booking_time`,
        bizId,
        date,
      ),
    ]);
    const counts = new Map(bookedRows.map((row) => [row.bookingTime, Number(row.cnt) || 0]));
    const slots = SALON_STANDARD_TIME_SLOTS.map((slot) => {
      const bookedCount = counts.get(slot) || 0;
      const remainingSeats = Math.max(0, slotCapacity - bookedCount);
      return {
        slot,
        maxCapacity: slotCapacity,
        bookedCount,
        remainingSeats,
        isFull: bookedCount >= slotCapacity,
      };
    });
    return {
      businessId: bizId,
      bookingDate: date,
      slotCapacity,
      slots,
    };
  }

  private async taxConfig(businessId: string) {
    const now = new Date();
    const [profile, pack] = await Promise.all([
      this.prisma.businessTaxProfile.findFirst({ where: { businessId, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }] }, orderBy: { effectiveFrom: 'desc' } }),
      this.prisma.businessIndustryPack.findUnique({ where: { businessId_pack: { businessId, pack: 'RETAIL' } } }),
    ]);
    const settings = (pack?.settings || {}) as Record<string, any>;
    return { registration: profile?.registration ?? 'UNREGISTERED', defaultGstRate: Number(settings.serviceTax?.defaultGstRate ?? 0), priceIncludesTax: settings.serviceTax?.priceIncludesTax ?? false };
  }

  async onModuleInit() {
    await withSchemaLock(this.prisma, async (tx) => {
    for (const statement of salonOperatingSchema) await tx.$executeRawUnsafe(statement);
    await tx.$executeRawUnsafe(salonServiceTableSql);
    await tx.$executeRawUnsafe(salonServiceMediaColumnSql);
    await tx.$executeRawUnsafe(salonServiceBusinessIndexSql);
    try {
      await tx.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS customer_notifications (
          id VARCHAR(64) PRIMARY KEY,
          customer_phone VARCHAR(32) NOT NULL,
          business_id VARCHAR(64),
          business_name VARCHAR(128),
          booking_id VARCHAR(64),
          booking_number VARCHAR(64),
          title VARCHAR(255) NOT NULL,
          message TEXT NOT NULL,
          type VARCHAR(64) NOT NULL,
          status VARCHAR(64) NOT NULL,
          is_read BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
      `);
      await tx.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_customer_notifications_phone ON customer_notifications(customer_phone)
      `);
      await tx.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_customer_notifications_created ON customer_notifications(created_at DESC)
      `);
      this.logger.log('customer_notifications table initialized successfully');
      await tx.$executeRaw`SELECT install_business_audit_triggers()`;
    } catch (e) {
      this.logger.warn('Failed to ensure customer_notifications table:', e);
    }
    });
  }

  // ── CUSTOMER NOTIFICATIONS HELPER ──

  async createCustomerNotification(params: {
    customerPhone: string;
    businessId?: string;
    businessName?: string;
    bookingId?: string;
    bookingNumber?: string;
    title: string;
    message: string;
    type: string;
    status: string;
  }) {
    try {
      const id = `notif-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
      const cleanPhone = (params.customerPhone || '').replace(/\s+/g, '');
      await this.prisma.$executeRawUnsafe(
        `
        INSERT INTO customer_notifications (
          id, customer_phone, business_id, business_name, booking_id, booking_number,
          title, message, type, status, is_read, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW()
        )
        `,
        id,
        cleanPhone,
        params.businessId || this.defaultBusinessId,
        params.businessName || (params.businessId ? await this.resolveBusinessName(params.businessId) : 'Salon'),
        params.bookingId || null,
        params.bookingNumber || null,
        params.title,
        params.message,
        params.type,
        params.status,
      );
      this.logger.log(`Created customer notification for ${cleanPhone}: ${params.title}`);
    } catch (e) {
      this.logger.warn('Failed to save customer notification:', e);
    }
  }

  async listCustomerNotifications(phone?: string) {
    if (!phone) {
      return this.prisma.$queryRawUnsafe<any[]>(
        `SELECT id, customer_phone as "customerPhone", business_id as "businessId", 
                business_name as "businessName", booking_id as "bookingId", 
                booking_number as "bookingNumber", title, message, type, status, 
                is_read as "isRead", created_at as "createdAt"
         FROM customer_notifications
         ORDER BY created_at DESC LIMIT 50`,
      );
    }
    const clean = phone.replace(/\s+/g, '');
    const cleanNoCountry = clean.replace(/^\+91/, '');
    return this.prisma.$queryRawUnsafe<any[]>(
      `SELECT id, customer_phone as "customerPhone", business_id as "businessId", 
              business_name as "businessName", booking_id as "bookingId", 
              booking_number as "bookingNumber", title, message, type, status, 
              is_read as "isRead", created_at as "createdAt"
       FROM customer_notifications
       WHERE customer_phone = $1 OR customer_phone = $2 OR customer_phone LIKE '%' || $2
       ORDER BY created_at DESC LIMIT 50`,
      clean,
      cleanNoCountry,
    );
  }

  async markNotificationRead(id: string) {
    await this.prisma.$executeRawUnsafe(
      `UPDATE customer_notifications SET is_read = true WHERE id = $1`,
      id,
    );
    return { success: true, id };
  }

  async listActiveCustomerBookings(phone?: string) {
    const bizId = this.defaultBusinessId;
    let query = `
      SELECT 
        id, 
        booking_number as "bookingNumber", 
        business_id as "businessId", 
        customer_name as "customerName", 
        customer_phone as "customerPhone", 
        service_id as "serviceId", 
        service_name as "serviceName", 
        service_category as "serviceCategory", 
        duration_minutes as "durationMinutes", 
        CAST(amount AS FLOAT) as amount, 
        COALESCE(services_json, '[]'::jsonb) as services,
        booking_date as "bookingDate", 
        booking_time as "bookingTime", 
        staff_id as "staffId", 
        staff_name as "staffName", 
        status, 
        payment_method as "paymentMethod", 
        payment_status as "paymentStatus", 
        notes, 
        source, 
        created_at as "createdAt", 
        completed_at as "completedAt"
      FROM salon_bookings
      WHERE status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED')
    `;
    if (phone) {
      const clean = phone.replace(/\s+/g, '');
      const cleanNoCountry = clean.replace(/^\+91/, '');
      query += ` AND (customer_phone = '${clean}' OR customer_phone = '${cleanNoCountry}' OR customer_phone LIKE '%${cleanNoCountry}')`;
    }
    query += ` ORDER BY created_at DESC LIMIT 20`;
    return this.prisma.$queryRawUnsafe<any[]>(query);
  }

  // ── SALON DIRECTORY (REGISTERED BUSINESSES IN DB) ──

  async listSalonDirectory() {
    const query = `
      SELECT 
        b.id,
        b.name,
        b.category,
        COALESCE(br.address_line_1, '') as address,
        COALESCE(br.city, '') as city,
        COALESCE(br.phone, '') as phone
      FROM businesses b
      LEFT JOIN branches br ON b.id = br.business_id AND br.is_primary = true
      WHERE b.category = 'SALON' AND b.status = 'ACTIVE'
      ORDER BY b.created_at ASC
    `;
    const rows = await this.prisma.$queryRawUnsafe<any[]>(query);
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category || 'Salon & Spa',
      area: [r.address, r.city].filter(Boolean).join(', '),
      city: r.city || '',
      address: [r.address, r.city].filter(Boolean).join(', '),
      phone: r.phone || '',
      rating: null,
      reviewsCount: 0,
      isOpen: true,
    }));
  }

  // ── SERVICES ──

  async listServices(businessId?: string, onlyAvailable = false) {
    const bizId = businessId || this.defaultBusinessId;
    let query = `
      SELECT 
        id, 
        business_id as "businessId", 
        name, 
        category, 
        gender, 
        duration_minutes as "durationMinutes", 
        CAST(price AS FLOAT) as price, 
        CAST(offer_price AS FLOAT) as "offerPrice", 
        description, 
        status, 
        media, included_items as "includedItems",
        popularity_badge as "popularityBadge", 
        created_at as "createdAt", 
        updated_at as "updatedAt"
      FROM salon_services 
      WHERE business_id = $1
    `;

    if (onlyAvailable) {
      query += ` AND status = 'AVAILABLE'`;
    }
    query += ` ORDER BY created_at DESC`;

    const rows = await this.prisma.$queryRawUnsafe<any[]>(query, bizId);
    const config = await this.taxConfig(bizId);
    return rows.map((r) => serviceWithTax({
      ...r,
      includedItems: Array.isArray(r.includedItems) ? r.includedItems : (typeof r.includedItems === 'string' ? JSON.parse(r.includedItems) : []),
    }, config, onlyAvailable));
  }

  async createService(dto: CreateSalonServiceDto) {
    const bizId = dto.businessId!;
    if (!dto.name.trim()) throw new BadRequestException('Service name is required');
    const newId = `srv-${randomUUID()}`;
    const media = await this.checkedMedia(dto.media ?? [], bizId);
    const itemsJson = JSON.stringify(Array.isArray(dto.includedItems) ? dto.includedItems : ['Consultation', 'Service Delivery']);

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO salon_services (
        id, business_id, name, category, gender, duration_minutes, price, offer_price, description, status, included_items, popularity_badge, media, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13::jsonb, NOW(), NOW()
      )
      RETURNING 
        id, business_id as "businessId", name, category, gender, duration_minutes as "durationMinutes", 
        CAST(price AS FLOAT) as price, CAST(offer_price AS FLOAT) as "offerPrice", description, status, 
        media, included_items as "includedItems", popularity_badge as "popularityBadge", created_at as "createdAt", updated_at as "updatedAt"
      `,
      newId,
      bizId,
      dto.name.trim(),
      dto.category || 'Hair Care & Styling',
      dto.gender || 'Unisex',
      Number(dto.durationMinutes) || 45,
      Number(dto.price),
      null,
      dto.description ? dto.description.trim() : '',
      dto.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE',
      itemsJson,
      dto.popularityBadge || null,
      JSON.stringify(media),
    );

    const r = rows[0];
    return serviceWithTax({
      ...r,
      includedItems: Array.isArray(r.includedItems) ? r.includedItems : [],
    }, await this.taxConfig(bizId));
  }

  async updateService(id: string, dto: UpdateSalonServiceDto, businessId: string) {
    const existing = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM salon_services WHERE id = $1 AND business_id = $2`,
      id, businessId,
    );
    if (!existing?.length) throw new NotFoundException('Service not found');
    const cur = existing[0];

    const name = dto.name !== undefined ? dto.name.trim() : cur.name;
    if (!name) throw new BadRequestException('Service name is required');
    const category = dto.category !== undefined ? dto.category : cur.category;
    const gender = dto.gender !== undefined ? dto.gender : cur.gender;
    const durationMinutes = dto.durationMinutes !== undefined ? Number(dto.durationMinutes) : cur.duration_minutes;
    const price = dto.price !== undefined ? Number(dto.price) : Number(cur.price);
    const offerPrice = null;
    const media = await this.checkedMedia(dto.media ?? cur.media ?? [], businessId);
    const description = dto.description !== undefined ? dto.description.trim() : cur.description;
    const status = dto.status !== undefined ? dto.status : cur.status;
    const itemsJson = dto.includedItems !== undefined ? JSON.stringify(dto.includedItems) : JSON.stringify(cur.included_items);
    const popularityBadge = dto.popularityBadge !== undefined ? dto.popularityBadge : cur.popularity_badge;

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      UPDATE salon_services SET 
        name = $1, category = $2, gender = $3, duration_minutes = $4, price = $5, offer_price = $6, 
        description = $7, status = $8, included_items = $9::jsonb, popularity_badge = $10, media = $12::jsonb, updated_at = NOW()
      WHERE id = $11 AND business_id = $13
      RETURNING 
        id, business_id as "businessId", name, category, gender, duration_minutes as "durationMinutes", 
        CAST(price AS FLOAT) as price, CAST(offer_price AS FLOAT) as "offerPrice", description, status, 
        media, included_items as "includedItems", popularity_badge as "popularityBadge", created_at as "createdAt", updated_at as "updatedAt"
      `,
      name,
      category,
      gender,
      durationMinutes,
      price,
      offerPrice,
      description,
      status,
      itemsJson,
      popularityBadge,
      id, JSON.stringify(media), businessId,
    );

    return rows[0] ? serviceWithTax(rows[0], await this.taxConfig(cur.business_id)) : null;
  }

  async toggleServiceStatus(id: string, businessId: string) {
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT status FROM salon_services WHERE id = $1 AND business_id = $2`, id, businessId);
    if (!rows[0]) throw new NotFoundException('Service not found');
    return this.updateService(id, { status: rows[0].status === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE' }, businessId);
  }

  async deleteService(id: string, businessId: string) {
    const count = await this.prisma.$executeRawUnsafe(`DELETE FROM salon_services WHERE id = $1 AND business_id = $2`, id, businessId);
    if (!count) throw new NotFoundException('Service not found');
    return { success: true };
  }

  async uploadServiceMedia(businessId: string, dataUrl: string, fileName?: string) {
    validateServiceMedia([], businessId);
    const decoded = decodeServiceMedia(dataUrl);
    const directory = join(process.cwd(), 'uploads', 'salon-services', businessId);
    await mkdir(directory, { recursive: true });
    const filename = `${randomUUID()}.${decoded.extension}`;
    await writeFile(join(directory, filename), decoded.buffer, { flag: 'wx' });
    return { url: `/uploads/salon-services/${businessId}/${filename}`, kind: decoded.kind, name: fileName?.slice(0, 200) || filename };
  }

  private async checkedMedia(media: any[], businessId: string) {
    const assets = validateServiceMedia(media, businessId);
    for (const asset of assets) {
      try { await access(join(process.cwd(), asset.url)); }
      catch { throw new BadRequestException('An uploaded service file is missing. Please upload it again.'); }
    }
    return assets;
  }

  async clearAllServices(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    await this.prisma.$executeRawUnsafe(
      `DELETE FROM salon_services WHERE business_id = $1 AND business_id = $2`,
      bizId,
      bizId,
    );
    return { success: true };
  }

  async clearAllSalonData(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_services WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_staff WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_staff_attendance WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_staff_salary_payments WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_bookings WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_payments WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_loyalty_members WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_loyalty_coupons WHERE business_id = $1 AND business_id = $2`, bizId, bizId);
    return { success: true, message: 'All salon data cleared from database' };
  }

  // ── STAFF ──

  async listStaff(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        id, 
        business_id as "businessId", 
        name, 
        gender, 
        age, 
        phone, 
        role, 
        CAST(base_salary AS FLOAT) as "baseSalary", 
        joining_date as "joiningDate", 
        status, 
        specialties, 
        created_at as "createdAt", 
        updated_at as "updatedAt"
      FROM salon_staff 
      WHERE (business_id = $1 AND business_id = $2) AND COALESCE(status, '') <> 'REMOVED'
      ORDER BY created_at DESC
      `,
      bizId,
      bizId,
    );
    return rows.map((r) => ({
      ...r,
      specialties: Array.isArray(r.specialties) ? r.specialties : (typeof r.specialties === 'string' ? JSON.parse(r.specialties) : []),
    }));
  }

  async createStaff(dto: CreateSalonStaffDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = dto.id && dto.id.trim() ? dto.id.trim() : `staff-${randomUUID()}`;
    const specJson = JSON.stringify(Array.isArray(dto.specialties) ? dto.specialties : []);

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO salon_staff (
        id, business_id, name, gender, age, phone, role, base_salary, joining_date, status, specialties, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, NOW(), NOW()
      )
      RETURNING 
        id, business_id as "businessId", name, gender, age, phone, role, 
        CAST(base_salary AS FLOAT) as "baseSalary", joining_date as "joiningDate", status, 
        specialties, created_at as "createdAt", updated_at as "updatedAt"
      `,
      newId,
      bizId,
      dto.name.trim(),
      dto.gender || 'Female',
      Number(dto.age) || 25,
      dto.phone.trim(),
      dto.role.trim(),
      Number(dto.baseSalary) || 0,
      dto.joiningDate.trim(),
      dto.status || 'ACTIVE',
      specJson,
    );

    return rows[0];
  }

  async updateStaff(id: string, dto: UpdateSalonStaffDto, businessId: string) {
    const existing = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM salon_staff WHERE id = $1 AND business_id = $2`,
      id, businessId,
    );
    if (!existing || existing.length === 0) return null;
    const cur = existing[0];

    const name = dto.name !== undefined ? dto.name.trim() : cur.name;
    const gender = dto.gender !== undefined ? dto.gender : cur.gender;
    const age = dto.age !== undefined ? Number(dto.age) : cur.age;
    const phone = dto.phone !== undefined ? dto.phone.trim() : cur.phone;
    const role = dto.role !== undefined ? dto.role.trim() : cur.role;
    const baseSalary = dto.baseSalary !== undefined ? Number(dto.baseSalary) : Number(cur.base_salary);
    const joiningDate = dto.joiningDate !== undefined ? dto.joiningDate : cur.joining_date;
    const status = dto.status !== undefined ? dto.status : cur.status;
    const specJson = dto.specialties !== undefined ? JSON.stringify(dto.specialties) : JSON.stringify(cur.specialties);

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      UPDATE salon_staff SET 
        name = $1, gender = $2, age = $3, phone = $4, role = $5, base_salary = $6, 
        joining_date = $7, status = $8, specialties = $9::jsonb, updated_at = NOW()
      WHERE id = $10
      RETURNING 
        id, business_id as "businessId", name, gender, age, phone, role, 
        CAST(base_salary AS FLOAT) as "baseSalary", joining_date as "joiningDate", status, 
        specialties, created_at as "createdAt", updated_at as "updatedAt"
      `,
      name,
      gender,
      age,
      phone,
      role,
      baseSalary,
      joiningDate,
      status,
      specJson,
      id,
    );

    return rows[0] || null;
  }

  async deleteStaff(id: string, businessId: string) {
    // Their login must stop working too: the one linked to this record, or one with the same mobile.
    const logins = await this.prisma.$queryRawUnsafe<{ membershipId: string; userId: string }[]>(
      `SELECT m.id AS "membershipId", m.user_id AS "userId" FROM salon_staff s
         JOIN memberships m ON m.business_id::text = s.business_id::text AND m.role::text = 'STAFF' AND m.deleted_at IS NULL
         JOIN users u ON u.id = m.user_id
         LEFT JOIN business_staff_panels p ON p.membership_id = m.id
        WHERE s.id = $1 AND s.business_id = $2
          AND (p.staff_record_id = s.id
            OR (length(regexp_replace(COALESCE(s.phone,''), '\\D', '', 'g')) >= 10
              AND right(regexp_replace(COALESCE(u.phone,''), '\\D', '', 'g'), 10) = right(regexp_replace(s.phone, '\\D', '', 'g'), 10)))`,
      id, businessId,
    ) ?? [];
    for (const login of logins) {
      await this.prisma.membership.update({ where: { id: login.membershipId }, data: { isActive: false, deletedAt: new Date() } });
      await this.prisma.authSession.updateMany({ where: { userId: login.userId, revokedAt: null }, data: { revokedAt: new Date(), revokeReason: 'STAFF_REMOVED' } });
    }
    // Kept, marked removed, so salary and attendance history stay intact.
    await this.prisma.$executeRawUnsafe(`UPDATE salon_staff SET status = 'REMOVED' WHERE id = $1 AND business_id = $2`, id, businessId);
    // An admin login, or an unlinked one in the same name, is reported for the owner to decide.
    const loginsStillOpen = await this.prisma.$queryRawUnsafe<{ panelId: string; name: string; email: string }[]>(
      `SELECT p.id AS "panelId", u.name, u.email FROM salon_staff s
         JOIN business_staff_panels p ON p.business_id::text = s.business_id::text
         JOIN memberships m ON m.id = p.membership_id AND m.is_active = true AND m.deleted_at IS NULL
         JOIN users u ON u.id = m.user_id
        WHERE s.id = $1 AND s.business_id = $2
          AND (p.staff_record_id = s.id OR (p.staff_record_id IS NULL AND lower(btrim(u.name)) = lower(btrim(s.name))))`,
      id, businessId,
    ) ?? [];
    return { success: true, loginsStillOpen };
  }

  // ── ATTENDANCE & SALARY PAYMENTS ──

  async getStaffAttendance(businessId: string | undefined, monthKey: string) {
    const bizId = businessId || this.defaultBusinessId;
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT staff_id as "staffId", month_key as "monthKey", days_data as "daysData"
      FROM salon_staff_attendance
      WHERE (business_id = $1 AND business_id = $2) AND month_key = $3
      `,
      bizId,
      bizId,
      monthKey,
    );
    const result: Record<string, Record<string, string>> = {};
    rows.forEach((r) => {
      result[r.staffId] = typeof r.daysData === 'string' ? JSON.parse(r.daysData) : (r.daysData || {});
    });
    return result;
  }

  async saveStaffAttendance(dto: SaveSalonAttendanceDto) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(dto.monthKey)) throw new BadRequestException('Choose a valid attendance month.');
    const [year, month] = dto.monthKey.split('-').map(Number);
    const days = new Date(year!, month!, 0).getDate();
    if (!dto.daysData || typeof dto.daysData !== 'object' || Array.isArray(dto.daysData) || Object.entries(dto.daysData).some(([day, status]) => !/^\d+$/.test(day) || Number(day) < 1 || Number(day) > days || !['PRESENT', 'ABSENT', 'HALF_DAY', 'OFF', 'UNMARKED'].includes(status))) throw new BadRequestException('Choose valid attendance days and statuses.');

    const bizId = dto.businessId || this.defaultBusinessId;
    const staff = await this.prisma.$queryRawUnsafe<any[]>('SELECT id FROM salon_staff WHERE id=$1 AND business_id=$2', dto.staffId, bizId);
    if (!staff.length) throw new NotFoundException('Staff member not found in this business.');
    const daysJson = JSON.stringify(dto.daysData || {});

    await this.prisma.$executeRawUnsafe(
      `
      INSERT INTO salon_staff_attendance (business_id, staff_id, month_key, days_data, updated_at)
      VALUES ($1, $2, $3, $4::jsonb, NOW())
      ON CONFLICT (staff_id, month_key)
      DO UPDATE SET days_data = EXCLUDED.days_data, updated_at = NOW()
      WHERE salon_staff_attendance.business_id = EXCLUDED.business_id
      `,
      bizId,
      dto.staffId,
      dto.monthKey,
      daysJson,
    );
    return { success: true, staffId: dto.staffId, monthKey: dto.monthKey };
  }

  async recordSalaryPayment(dto: RecordSalonSalaryPaymentDto) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(dto.monthKey) || !Number.isFinite(dto.paidAmount) || dto.paidAmount < 0) throw new BadRequestException('Choose a valid payroll month and amount.');
    const bizId = dto.businessId || this.defaultBusinessId;
    const staff = await this.prisma.$queryRawUnsafe<any[]>('SELECT id FROM salon_staff WHERE id=$1 AND business_id=$2', dto.staffId, bizId);
    if (!staff.length) throw new NotFoundException('Staff member not found in this business.');
    return this.prisma.$transaction(async tx => {
      await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', `${bizId}:${dto.staffId}:${dto.monthKey}`);
      const existing = await tx.$queryRawUnsafe<any[]>(`SELECT id, business_id as "businessId", staff_id as "staffId", month_key as "monthKey", CAST(paid_amount AS FLOAT) as "paidAmount", payment_method as "paymentMethod", notes, payment_date as "paymentDate" FROM salon_staff_salary_payments WHERE business_id=$1 AND staff_id=$2 AND month_key=$3 ORDER BY payment_date DESC LIMIT 1`, bizId, dto.staffId, dto.monthKey);
      if (existing.length) return existing[0];
      const newId = `sal-${randomUUID()}`;

      const rows = await tx.$queryRawUnsafe<any[]>(
        `
      INSERT INTO salon_staff_salary_payments (
        id, business_id, staff_id, month_key, paid_amount, payment_method, notes, payment_date, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, NOW(), NOW()
      )
      RETURNING id, business_id as "businessId", staff_id as "staffId", month_key as "monthKey", 
                CAST(paid_amount AS FLOAT) as "paidAmount", payment_method as "paymentMethod", 
                notes, payment_date as "paymentDate"
      `,
        newId,
        bizId,
        dto.staffId,
        dto.monthKey,
        Number(dto.paidAmount),
        dto.paymentMethod || 'BANK_TRANSFER',
        dto.notes || '',
      );
      return rows[0];
    });
  }

  async revertSalaryPayment(businessId: string, staffId: string, monthKey: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) throw new BadRequestException('Choose a valid payroll month.');
    await this.prisma.$executeRawUnsafe('DELETE FROM salon_staff_salary_payments WHERE business_id=$1 AND staff_id=$2 AND month_key=$3', businessId, staffId, monthKey);
    return { success: true };
  }

  async listSalaryPayments(businessId?: string, staffId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    let query = `
      SELECT 
        p.id, 
        p.business_id as "businessId", 
        p.staff_id as "staffId", 
        s.name as "staffName",
        p.month_key as "monthKey", 
        CAST(p.paid_amount AS FLOAT) as "paidAmount", 
        p.payment_method as "paymentMethod", 
        p.notes, 
        p.payment_date as "paymentDate"
      FROM salon_staff_salary_payments p
      LEFT JOIN salon_staff s ON s.id = p.staff_id
      WHERE (p.business_id = $1 AND p.business_id = $2)
    `;
    const params = [bizId, bizId];
    if (staffId) { query += ` AND p.staff_id = $3`; params.push(staffId); }
    query += ` ORDER BY p.payment_date DESC`;

    return this.prisma.$queryRawUnsafe<any[]>(query, ...params);
  }

  // ── BOOKINGS ──

  async listCheckoutBookings(businessId: string) {
    const [bookings, paid] = await Promise.all([
      this.listBookings(businessId),
      this.prisma.$queryRawUnsafe<any[]>(`SELECT DISTINCT booking_id FROM salon_payments WHERE business_id=$1 AND status='SUCCESS' AND booking_id IS NOT NULL`, businessId),
    ]);
    const receipts = new Set(paid.map(row => row.booking_id));
    return bookings.filter(booking => booking.status !== 'CANCELLED').map(booking => ({
      ...booking, hasReceipt: receipts.has(booking.id), paymentStatus: receipts.has(booking.id) ? 'PAID' : booking.paymentStatus,
    }));
  }

  async checkoutBooking(businessId: string, id: string, dto: CheckoutSalonBookingDto) {
    const result = await checkoutSalonBooking(this.prisma, businessId, id, dto);
    if (result.created && result.booking.customerPhone) {
      await this.createCustomerNotification({
        customerPhone: result.booking.customerPhone, businessId, bookingId: id,
        bookingNumber: result.booking.bookingNumber, title: 'Payment received',
        message: `Payment of INR ${result.payment.amount} received for ${result.booking.serviceName}. Receipt: ${result.payment.receiptNumber}.`,
        type: 'visit', status: 'COMPLETED',
      }).catch(() => this.logger.warn('Checkout saved; customer notification could not be delivered.'));
    }
    return result;
  }

  async createBooking(dto: CreateSalonBookingDto, source: 'MOBILE_APP' | 'WALK_IN' = 'MOBILE_APP') {
    const cleanCustomerName = (dto.customerName || '').trim();
    if (cleanCustomerName.length < 2 || /\d/.test(cleanCustomerName) || !/^[\p{L}\s.'-]+$/u.test(cleanCustomerName)) {
      throw new BadRequestException('Customer full name must use letters only and cannot contain numbers');
    }
    const rawPhone = (dto.customerPhone || '').trim();
    if (!rawPhone || /[a-zA-Z]/.test(rawPhone)) {
      throw new BadRequestException('Customer phone number must contain digits only');
    }
    const localPhone = /^\+91[\s-]?\d{10}$/.test(rawPhone)
      ? rawPhone.replace(/\D/g, '').slice(-10)
      : rawPhone.replace(/\D/g, '');
    if (localPhone.length < 10 || localPhone.length > 11 || /^0+$/.test(localPhone)) {
      throw new BadRequestException('Customer phone number must be 10 or 11 digits');
    }

    const requestedIds = Array.from(
      new Set([
        ...(Array.isArray(dto.serviceIds) ? dto.serviceIds : []),
        ...(dto.serviceId && dto.serviceId !== 'srv-custom' ? [dto.serviceId] : []),
      ].map((id) => String(id).trim()).filter(Boolean)),
    );

    let resolvedServices: Array<{
      id: string;
      business_id: string;
      name: string;
      category: string | null;
      duration_minutes: number | null;
      price: any;
      offer_price: any;
      status: string;
    }> = [];

    if (requestedIds.length > 0) {
      const placeholders = requestedIds.map((_, i) => `$${i + 1}`).join(', ');
      const fetched = await this.prisma.$queryRawUnsafe<any[]>(
        `SELECT id, business_id, name, category, duration_minutes, price, offer_price, status
         FROM salon_services
         WHERE id IN (${placeholders})`,
        ...requestedIds,
      );
      const byId = new Map(fetched.map((row) => [row.id, row]));
      if (requestedIds.length === 1 && fetched.length === 1 && fetched[0] && fetched[0].id == null) {
        resolvedServices = [{ ...fetched[0], id: requestedIds[0] }];
      } else {
        resolvedServices = requestedIds.map((id) => byId.get(id)).filter(Boolean);
      }
      if (resolvedServices.length !== requestedIds.length) {
        throw new NotFoundException('One or more selected salon services were not found');
      }
      for (const srv of resolvedServices) {
        if (dto.businessId && srv.business_id !== dto.businessId) {
          throw new BadRequestException(
            resolvedServices.length === 1
              ? 'This service belongs to a different salon'
              : 'Selected services belong to a different salon',
          );
        }
        if (srv.status !== 'AVAILABLE') {
          throw new BadRequestException(`Service "${srv.name || dto.serviceName || 'Selected'}" is currently unavailable`);
        }
      }
    }

    const bizId = dto.businessId || resolvedServices[0]?.business_id || this.defaultBusinessId;
    const basePrice = resolvedServices.length > 0
      ? resolvedServices.reduce((sum, srv) => sum + Number(srv.price), 0)
      : Number(dto.amount);
    if (!Number.isFinite(basePrice) || basePrice < 0) {
      throw new BadRequestException('Service price must be a non-negative amount');
    }

    const combinedServiceName = resolvedServices.length > 0
      ? resolvedServices.map((srv) => srv.name || dto.serviceName || '').filter(Boolean).join(', ')
      : (dto.serviceName || '').trim();
    if (!combinedServiceName) {
      throw new BadRequestException('Please select at least one salon service');
    }
    const combinedCategory = resolvedServices.length > 0
      ? Array.from(new Set(resolvedServices.map((srv) => srv.category).filter(Boolean))).join(', ').slice(0, 128) || 'Salon Service'
      : (dto.serviceCategory || 'Hair Care & Styling').slice(0, 128);
    const totalDuration = resolvedServices.length > 0
      ? resolvedServices.reduce((sum, srv) => sum + (Number(srv.duration_minutes) || 45), 0)
      : Number(dto.durationMinutes) || 45;
    const servicesSnapshot = resolvedServices.map((srv) => ({
      id: srv.id,
      name: srv.name || dto.serviceName || 'Salon Service',
      category: srv.category || 'Salon Service',
      durationMinutes: Number(srv.duration_minutes) || Number(dto.durationMinutes) || 45,
      price: Number(srv.price),
    }));

    // Calculate on the server from the catalogue price, never from a client tax total.
    const tax = serviceTax(basePrice, await this.taxConfig(bizId));
    const bookingId = `BK-${randomUUID()}`;

    const createdBooking = await this.prisma.$transaction(async (tx) => {
      const slotLockKey = `salon-slot:${bizId}:${dto.bookingDate}:${dto.bookingTime}`;
      if (typeof (tx as any).$executeRawUnsafe === 'function') {
        await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(hashtext($1))`, slotLockKey);
      } else if (typeof (tx as any).$executeRaw === 'function') {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${slotLockKey}))`;
      }

      const slotStatsRows = await tx.$queryRawUnsafe<
        Array<{ slot_capacity?: number; slot_booked_count?: number; cnt?: number }>
      >(
        `SELECT
           COALESCE((SELECT slot_capacity FROM salon_booking_settings WHERE business_id = $1 LIMIT 1), 5) AS slot_capacity,
           COALESCE((
             SELECT COUNT(*)::int
             FROM salon_bookings
             WHERE business_id = $1 AND booking_date = $2 AND booking_time = $3
               AND status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS')
           ), 0) AS slot_booked_count,
           COUNT(*)::int AS cnt
         FROM salon_bookings
         WHERE business_id = $1`,
        bizId,
        dto.bookingDate,
        dto.bookingTime,
      );
      const slotStats = slotStatsRows[0] || {};
      const slotCapacityRaw = Number(slotStats.slot_capacity);
      const slotCapacity = Number.isInteger(slotCapacityRaw) && slotCapacityRaw >= 1 ? slotCapacityRaw : 5;
      const activeCount = Number(slotStats.slot_booked_count ?? slotStats.cnt ?? 0);
      if (activeCount >= slotCapacity) {
        throw new BadRequestException(
          `No seats available in ${dto.bookingTime} (${activeCount}/${slotCapacity} seats booked). Please choose another time slot.`,
        );
      }

      const nextNum = 1000 + (Number(slotStats.cnt) || 0) + 1;
      const bookingNumber = `SLN-BK-${nextNum}-${bookingId.slice(-4).toUpperCase()}`;

      const rows = await tx.$queryRawUnsafe<any[]>(
        `
        INSERT INTO salon_bookings (
          id, booking_number, business_id, customer_name, customer_phone, service_id, service_name, 
          service_category, duration_minutes, amount, services_json, booking_date, booking_time, staff_id, staff_name, 
          status, payment_method, payment_status, notes, source, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14, $15, $16, $17, $18, $19, $20, NOW()
        )
        RETURNING 
          id, booking_number as "bookingNumber", business_id as "businessId", customer_name as "customerName", 
          customer_phone as "customerPhone", service_id as "serviceId", service_name as "serviceName", 
          service_category as "serviceCategory", duration_minutes as "durationMinutes", CAST(amount AS FLOAT) as amount, 
          COALESCE(services_json, '[]'::jsonb) as services,
          booking_date as "bookingDate", booking_time as "bookingTime", staff_id as "staffId", staff_name as "staffName", 
          status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes, source, 
          created_at as "createdAt", completed_at as "completedAt"
        `,
        bookingId,
        bookingNumber,
        bizId,
        dto.customerName.trim(),
        dto.customerPhone.trim(),
        resolvedServices[0]?.id || dto.serviceId || 'srv-custom',
        combinedServiceName,
        combinedCategory,
        totalDuration,
        tax.payableAmount,
        JSON.stringify(servicesSnapshot),
        dto.bookingDate,
        dto.bookingTime,
        dto.staffId || null,
        dto.staffName || 'Any Available Stylist',
        dto.paymentMethod === 'ONLINE_QR' ? 'CONFIRMED' : 'PENDING',
        dto.paymentMethod || 'CASH_ON_SHOP',
        dto.paymentMethod === 'ONLINE_QR' ? 'PAID' : 'PENDING',
        dto.notes ? dto.notes.trim() : source === 'WALK_IN' ? 'Walk-in appointment created by the business' : 'Booked via HeyLane Customer Mobile App',
        source,
      );

      const created = rows[0];
      if (created && source === 'MOBILE_APP') {
        await publishBusinessNotification(tx, {
          businessId: bizId,
          sourceKey: `salon-booking:${created.id}`,
          kind: 'SALON',
          title: 'New app salon booking',
          message: `${created.customerName} booked ${created.serviceName} for ${created.bookingDate} at ${created.bookingTime}. Booking ${created.bookingNumber}.`,
          actionPath: '/salon/bookings',
        });
      }
      return created;
    });
    if (createdBooking) {
      await this.createCustomerNotification({
        customerPhone: createdBooking.customerPhone,
        businessId: createdBooking.businessId,
        bookingId: createdBooking.id,
        bookingNumber: createdBooking.bookingNumber,
        title: 'Appointment Booked ⏳',
        message: `Your booking request #${createdBooking.bookingNumber} for ${createdBooking.serviceName} has been received. Waiting for salon approval.`,
        type: 'visit',
        status: createdBooking.status,
      });
    }
    return createdBooking ? { ...createdBooking, ...tax } : createdBooking;
  }

  async listBookings(businessId?: string, phone?: string) {
    const params: any[] = [];
    const conditions: string[] = [];

    if (businessId && businessId.trim().length > 0) {
      params.push(businessId.trim(), this.defaultBusinessId);
      conditions.push(`(sb.business_id = $1 OR sb.business_id = $2)`);
    } else if (!phone || phone.trim().length === 0) {
      params.push(this.defaultBusinessId);
      conditions.push(`sb.business_id = $1`);
    }

    if (phone && phone.trim().length > 0) {
      const clean = phone.replace(/\s+/g, '');
      const cleanNoCountry = clean.replace(/^\+91/, '');
      const digitsOnly = cleanNoCountry.replace(/[^0-9]/g, '');
      const p1 = params.length + 1;
      const p2 = params.length + 2;
      const p3 = params.length + 3;
      params.push(clean, cleanNoCountry, `%${digitsOnly || cleanNoCountry}%`);
      conditions.push(
        `(sb.customer_phone = $${p1} OR sb.customer_phone = $${p2} OR REGEXP_REPLACE(sb.customer_phone, '[^0-9]', '', 'g') LIKE $${p3})`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT 
        sb.id, 
        sb.booking_number as "bookingNumber", 
        sb.business_id as "businessId", 
        COALESCE(b.name, 'Salon') as "businessName",
        sb.customer_name as "customerName", 
        sb.customer_phone as "customerPhone", 
        sb.service_id as "serviceId", 
        sb.service_name as "serviceName", 
        sb.service_category as "serviceCategory", 
        sb.duration_minutes as "durationMinutes", 
        CAST(sb.amount AS FLOAT) as amount, 
        COALESCE(sb.services_json, '[]'::jsonb) as services,
        sb.booking_date as "bookingDate", 
        sb.booking_time as "bookingTime", 
        sb.staff_id as "staffId", 
        sb.staff_name as "staffName", 
        sb.status, 
        sb.payment_method as "paymentMethod", 
        sb.payment_status as "paymentStatus", 
        sb.notes, 
        sb.source, 
        sb.created_at as "createdAt", 
        sb.completed_at as "completedAt"
      FROM salon_bookings sb
      LEFT JOIN businesses b ON b.id::text = sb.business_id::text
      ${whereClause}
      ORDER BY sb.created_at DESC
    `;
    return this.prisma.$queryRawUnsafe<any[]>(query, ...params);
  }

  async getBookingById(id: string) {
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        id, 
        booking_number as "bookingNumber", 
        business_id as "businessId", 
        customer_name as "customerName", 
        customer_phone as "customerPhone", 
        service_id as "serviceId", 
        service_name as "serviceName", 
        service_category as "serviceCategory", 
        duration_minutes as "durationMinutes", 
        CAST(amount AS FLOAT) as amount, 
        COALESCE(services_json, '[]'::jsonb) as services,
        booking_date as "bookingDate", 
        booking_time as "bookingTime", 
        staff_id as "staffId", 
        staff_name as "staffName", 
        status, 
        payment_method as "paymentMethod", 
        payment_status as "paymentStatus", 
        notes, 
        source, 
        created_at as "createdAt", 
        completed_at as "completedAt"
      FROM salon_bookings
      WHERE id = $1 OR booking_number = $1
      LIMIT 1
      `,
      id,
    );
    return rows[0] || null;
  }

  async updateBookingStatus(id: string, status: string, businessId: string) {
    const normalizedStatus = status.toUpperCase();
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      UPDATE salon_bookings SET 
        status = $1,
        payment_status = CASE WHEN $1 = 'COMPLETED' THEN 'PAID' ELSE payment_status END,
        completed_at = CASE WHEN $1 = 'COMPLETED' THEN NOW() ELSE completed_at END
      WHERE (id = $2 OR booking_number = $2) AND business_id = $3
      RETURNING 
        id, booking_number as "bookingNumber", business_id as "businessId", customer_name as "customerName", 
        customer_phone as "customerPhone", service_id as "serviceId", service_name as "serviceName", 
        service_category as "serviceCategory", duration_minutes as "durationMinutes", CAST(amount AS FLOAT) as amount, 
        booking_date as "bookingDate", booking_time as "bookingTime", staff_id as "staffId", staff_name as "staffName", 
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes, source, 
        created_at as "createdAt", completed_at as "completedAt"
      `,
      normalizedStatus,
      id, businessId,
    );

    const updated = rows[0] || null;
    if (updated) {
      const businessName = await this.resolveBusinessName(updated.businessId);
      let notifTitle = '';
      let notifMsg = '';
      let notifType = 'visit';

      if (normalizedStatus === 'CONFIRMED' || normalizedStatus === 'APPROVED') {
        notifTitle = '🎉 Appointment Approved!';
        notifMsg = `${businessName} approved your booking #${updated.bookingNumber} (${updated.serviceName}). Stylist ${updated.staffName} is assigned!`;
        notifType = 'visit';
      } else if (normalizedStatus === 'IN_PROGRESS' || normalizedStatus === 'STARTED') {
        notifTitle = '✂️ Service Started!';
        notifMsg = `Your salon service (${updated.serviceName}) has officially started at ${businessName}. Relax and enjoy your appointment!`;
        notifType = 'visit';
      } else if (normalizedStatus === 'COMPLETED') {
        notifTitle = '✨ Service Completed!';
        notifMsg = `Your service #${updated.bookingNumber} is completed. Thank you for visiting ${businessName}!`;
        notifType = 'visit';
      } else if (normalizedStatus === 'CANCELLED' || normalizedStatus === 'REJECTED') {
        notifTitle = 'Appointment Cancelled ❌';
        notifMsg = `Your appointment #${updated.bookingNumber} was cancelled by the salon.`;
        notifType = 'system';
      }

      if (notifTitle) {
        await this.createCustomerNotification({
          customerPhone: updated.customerPhone,
          businessId: updated.businessId,
          businessName,
          bookingId: updated.id,
          bookingNumber: updated.bookingNumber,
          title: notifTitle,
          message: notifMsg,
          type: notifType,
          status: normalizedStatus,
        });
      }
    }

    return updated;
  }

  // ── PAYMENTS LEDGER ──

  async recordPayment(dto: CreateSalonPaymentDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const countRows = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT count(*)::int as cnt FROM salon_payments WHERE business_id = $1 AND business_id = $2`,
      bizId,
      bizId,
    );
    const nextRecNum = 1000 + (countRows[0]?.cnt || 0) + 1;
    const payId = `PAY-${randomUUID()}`;
    const now = new Date();
    const paymentDate = now.toISOString().split('T')[0] ?? '2026-11-09';
    const paymentTime = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO salon_payments (
        id, receipt_number, business_id, booking_id, booking_number, customer_name, customer_phone, 
        service_name, service_category, staff_name, amount, payment_method, transaction_ref, 
        payment_date, payment_time, status, notes, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'SUCCESS', $16, NOW()
      )
      RETURNING 
        id, receipt_number as "receiptNumber", business_id as "businessId", booking_id as "bookingId", 
        booking_number as "bookingNumber", customer_name as "customerName", customer_phone as "customerPhone", 
        service_name as "serviceName", service_category as "serviceCategory", staff_name as "staffName", 
        CAST(amount AS FLOAT) as amount, payment_method as "paymentMethod", transaction_ref as "transactionRef", 
        payment_date as "paymentDate", payment_time as "paymentTime", status, notes, created_at as "createdAt"
      `,
      payId,
      `SLN-REC-${nextRecNum}`,
      bizId,
      dto.bookingId || null,
      dto.bookingNumber || 'DIRECT-WALKIN',
      dto.customerName.trim(),
      dto.customerPhone ? dto.customerPhone.trim() : '',
      dto.serviceName.trim(),
      dto.serviceCategory || 'Grooming',
      dto.staffName || 'Salon Specialist',
      Number(dto.amount) || 0,
      dto.paymentMethod || 'CASH',
      dto.transactionRef || (dto.paymentMethod === 'CASH' ? 'CASH' : `TXN-${Date.now().toString().slice(-6)}`),
      paymentDate,
      paymentTime,
      dto.notes || '',
    );

    const payment = rows[0];
    if (payment && payment.customerPhone) {
      await this.createCustomerNotification({
        customerPhone: payment.customerPhone,
        businessId: payment.businessId,
        bookingId: payment.bookingId,
        bookingNumber: payment.bookingNumber,
        title: '💳 Payment Received!',
        message: `Payment of ₹${payment.amount} confirmed via ${payment.paymentMethod}. 50 VIP loyalty coins credited to your wallet!`,
        type: 'reward',
        status: 'PAID',
      });
    }
    return payment;
  }

  async listPayments(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    return this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        id, 
        receipt_number as "receiptNumber", 
        business_id as "businessId", 
        booking_id as "bookingId", 
        booking_number as "bookingNumber", 
        customer_name as "customerName", 
        customer_phone as "customerPhone", 
        service_name as "serviceName", 
        service_category as "serviceCategory", 
        staff_name as "staffName", 
        CAST(amount AS FLOAT) as amount, 
        payment_method as "paymentMethod", 
        transaction_ref as "transactionRef", 
        payment_date as "paymentDate", 
        payment_time as "paymentTime", 
        status, 
        notes, 
        created_at as "createdAt"
      FROM salon_payments
      WHERE (business_id = $1 AND business_id = $2)
      ORDER BY created_at DESC
      `,
      bizId,
      bizId,
    );
  }

  // ── LOYALTY ──

  async listLoyaltyMembers(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    return this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        id, 
        business_id as "businessId", 
        customer_name as "customerName", 
        phone, 
        email, 
        tier, 
        points_balance as "pointsBalance", 
        lifetime_earned as "lifetimeEarned", 
        lifetime_redeemed as "lifetimeRedeemed", 
        total_visits as "totalVisits", 
        CAST(total_spend AS FLOAT) as "totalSpend", 
        joined_date as "joinedDate", 
        last_visit_date as "lastVisitDate", 
        created_at as "createdAt"
      FROM salon_loyalty_members
      WHERE (business_id = $1 AND business_id = $2)
      ORDER BY created_at DESC
      `,
      bizId,
      bizId,
    );
  }

  async createLoyaltyMember(dto: CreateSalonLoyaltyMemberDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = `mem-${randomUUID()}`;
    const today = new Date().toISOString().split('T')[0] ?? '2026-11-09';

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO salon_loyalty_members (
        id, business_id, customer_name, phone, email, tier, points_balance, lifetime_earned, 
        lifetime_redeemed, total_visits, total_spend, joined_date, last_visit_date, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $7, 0, 1, 0, $8, $8, NOW(), NOW()
      )
      RETURNING 
        id, business_id as "businessId", customer_name as "customerName", phone, email, tier, 
        points_balance as "pointsBalance", lifetime_earned as "lifetimeEarned", lifetime_redeemed as "lifetimeRedeemed", 
        total_visits as "totalVisits", CAST(total_spend AS FLOAT) as "totalSpend", joined_date as "joinedDate", 
        last_visit_date as "lastVisitDate", created_at as "createdAt"
      `,
      newId,
      bizId,
      dto.customerName.trim(),
      dto.phone.trim(),
      dto.email ? dto.email.trim() : null,
      dto.tier || 'Silver Classic',
      Number(dto.pointsBalance) || 50,
      today,
    );
    return rows[0];
  }

  async listLoyaltyCoupons(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    return this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT 
        id, 
        business_id as "businessId", 
        code, 
        discount_type as "discountType", 
        CAST(discount_value AS FLOAT) as "discountValue", 
        CAST(min_spend AS FLOAT) as "minSpend", 
        CAST(max_discount AS FLOAT) as "maxDiscount", 
        valid_till as "validTill", 
        status, 
        used_count as "usedCount", 
        description, 
        created_at as "createdAt"
      FROM salon_loyalty_coupons
      WHERE (business_id = $1 AND business_id = $2)
      ORDER BY created_at DESC
      `,
      bizId,
      bizId,
    );
  }

  async createLoyaltyCoupon(dto: CreateSalonLoyaltyCouponDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = `cpn-${randomUUID()}`;

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO salon_loyalty_coupons (
        id, business_id, code, discount_type, discount_value, min_spend, max_discount, valid_till, status, used_count, description, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, 'ACTIVE', 0, $9, NOW()
      )
      RETURNING 
        id, business_id as "businessId", code, discount_type as "discountType", 
        CAST(discount_value AS FLOAT) as "discountValue", CAST(min_spend AS FLOAT) as "minSpend", 
        CAST(max_discount AS FLOAT) as "maxDiscount", valid_till as "validTill", status, used_count as "usedCount", 
        description, created_at as "createdAt"
      `,
      newId,
      bizId,
      dto.code.trim().toUpperCase(),
      dto.discountType || 'PERCENT',
      Number(dto.discountValue) || 10,
      Number(dto.minSpend) || 500,
      dto.maxDiscount !== undefined && dto.maxDiscount !== null ? Number(dto.maxDiscount) : null,
      dto.validTill,
      dto.description || '',
    );
    return rows[0];
  }
}
