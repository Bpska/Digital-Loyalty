import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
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

@Injectable()
export class SalonService implements OnModuleInit {
  private readonly logger = new Logger(SalonService.name);
  private readonly defaultBusinessId = 'b0000000-0000-4000-8000-000000000099';

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      await this.prisma.$executeRawUnsafe(`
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
      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_customer_notifications_phone ON customer_notifications(customer_phone)
      `);
      await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_customer_notifications_created ON customer_notifications(created_at DESC)
      `);
      this.logger.log('customer_notifications table initialized successfully');
      await this.prisma.$executeRaw`SELECT install_business_audit_triggers()`;
    } catch (e) {
      this.logger.warn('Failed to ensure customer_notifications table:', e);
    }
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
        params.businessName || 'Luxe Salon & Spa',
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
        COALESCE(br.address_line_1, 'Patia, Bhubaneswar') as address,
        COALESCE(br.city, 'Bhubaneswar') as city,
        COALESCE(br.phone, '+91 98765 43299') as phone,
        4.9 as rating,
        312 as "reviewsCount",
        0.8 as "distanceKm",
        'Open till 09:30 PM' as "openTiming",
        true as "isOpen",
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80' as "coverUrl",
        '20% OFF FIRST VISIT' as "offerBadge",
        'Earn 10 coins per ₹100 • 5th Visit Free Scalp Spa' as "loyaltyPerk"
      FROM businesses b
      LEFT JOIN branches br ON b.id = br.business_id AND br.is_primary = true
      WHERE b.category = 'SALON' AND b.status = 'ACTIVE'
      ORDER BY b.created_at ASC
    `;
    const rows = await this.prisma.$queryRawUnsafe<any[]>(query);
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: 'Luxury Unisex Salon & Spa',
      genderTarget: 'Unisex',
      area: `${r.address}, ${r.city}`,
      city: r.city,
      address: `${r.address}, ${r.city}`,
      phone: r.phone,
      rating: Number(r.rating) || 4.9,
      reviewsCount: Number(r.reviewsCount) || 312,
      distanceKm: Number(r.distanceKm) || 0.8,
      openTiming: r.openTiming,
      isOpen: r.isOpen,
      coverUrl: r.coverUrl,
      tags: ['Hair Care', 'Beard & Grooming', 'Facial & Skin', 'Spa & Massage'],
      offerBadge: r.offerBadge,
      loyaltyPerk: r.loyaltyPerk,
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
        included_items as "includedItems", 
        popularity_badge as "popularityBadge", 
        created_at as "createdAt", 
        updated_at as "updatedAt"
      FROM salon_services 
      WHERE (business_id = $1 OR business_id = $2)
    `;

    if (onlyAvailable) {
      query += ` AND status = 'AVAILABLE'`;
    }
    query += ` ORDER BY created_at DESC`;

    const rows = await this.prisma.$queryRawUnsafe<any[]>(query, bizId, this.defaultBusinessId);
    return rows.map((r) => ({
      ...r,
      includedItems: Array.isArray(r.includedItems) ? r.includedItems : (typeof r.includedItems === 'string' ? JSON.parse(r.includedItems) : []),
    }));
  }

  async createService(dto: CreateSalonServiceDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = `srv-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
    const itemsJson = JSON.stringify(Array.isArray(dto.includedItems) ? dto.includedItems : ['Consultation', 'Service Delivery']);

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO salon_services (
        id, business_id, name, category, gender, duration_minutes, price, offer_price, description, status, included_items, popularity_badge, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, NOW(), NOW()
      )
      RETURNING 
        id, business_id as "businessId", name, category, gender, duration_minutes as "durationMinutes", 
        CAST(price AS FLOAT) as price, CAST(offer_price AS FLOAT) as "offerPrice", description, status, 
        included_items as "includedItems", popularity_badge as "popularityBadge", created_at as "createdAt", updated_at as "updatedAt"
      `,
      newId,
      bizId,
      dto.name.trim(),
      dto.category || 'Hair Care & Styling',
      dto.gender || 'Unisex',
      Number(dto.durationMinutes) || 45,
      Number(dto.price),
      dto.offerPrice !== undefined && dto.offerPrice !== null ? Number(dto.offerPrice) : null,
      dto.description ? dto.description.trim() : '',
      dto.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE',
      itemsJson,
      dto.popularityBadge || null,
    );

    const r = rows[0];
    return {
      ...r,
      includedItems: Array.isArray(r.includedItems) ? r.includedItems : [],
    };
  }

  async updateService(id: string, dto: UpdateSalonServiceDto) {
    const existing = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM salon_services WHERE id = $1`,
      id,
    );
    if (!existing || existing.length === 0) return null;
    const cur = existing[0];

    const name = dto.name !== undefined ? dto.name.trim() : cur.name;
    const category = dto.category !== undefined ? dto.category : cur.category;
    const gender = dto.gender !== undefined ? dto.gender : cur.gender;
    const durationMinutes = dto.durationMinutes !== undefined ? Number(dto.durationMinutes) : cur.duration_minutes;
    const price = dto.price !== undefined ? Number(dto.price) : Number(cur.price);
    const offerPrice = dto.offerPrice !== undefined ? (dto.offerPrice === null ? null : Number(dto.offerPrice)) : (cur.offer_price ? Number(cur.offer_price) : null);
    const description = dto.description !== undefined ? dto.description.trim() : cur.description;
    const status = dto.status !== undefined ? dto.status : cur.status;
    const itemsJson = dto.includedItems !== undefined ? JSON.stringify(dto.includedItems) : JSON.stringify(cur.included_items);
    const popularityBadge = dto.popularityBadge !== undefined ? dto.popularityBadge : cur.popularity_badge;

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      UPDATE salon_services SET 
        name = $1, category = $2, gender = $3, duration_minutes = $4, price = $5, offer_price = $6, 
        description = $7, status = $8, included_items = $9::jsonb, popularity_badge = $10, updated_at = NOW()
      WHERE id = $11
      RETURNING 
        id, business_id as "businessId", name, category, gender, duration_minutes as "durationMinutes", 
        CAST(price AS FLOAT) as price, CAST(offer_price AS FLOAT) as "offerPrice", description, status, 
        included_items as "includedItems", popularity_badge as "popularityBadge", created_at as "createdAt", updated_at as "updatedAt"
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
      id,
    );

    return rows[0] || null;
  }

  async toggleServiceStatus(id: string) {
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      UPDATE salon_services SET 
        status = CASE WHEN status = 'AVAILABLE' THEN 'UNAVAILABLE' ELSE 'AVAILABLE' END,
        updated_at = NOW()
      WHERE id = $1
      RETURNING 
        id, business_id as "businessId", name, category, gender, duration_minutes as "durationMinutes", 
        CAST(price AS FLOAT) as price, CAST(offer_price AS FLOAT) as "offerPrice", description, status, 
        included_items as "includedItems", popularity_badge as "popularityBadge", created_at as "createdAt", updated_at as "updatedAt"
      `,
      id,
    );
    return rows[0] || null;
  }

  async deleteService(id: string) {
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_services WHERE id = $1`, id);
    return { success: true };
  }

  async clearAllServices(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    await this.prisma.$executeRawUnsafe(
      `DELETE FROM salon_services WHERE business_id = $1 OR business_id = $2`,
      bizId,
      this.defaultBusinessId,
    );
    return { success: true };
  }

  async clearAllSalonData(businessId?: string) {
    const bizId = businessId || this.defaultBusinessId;
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_services WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_staff WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_staff_attendance WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_staff_salary_payments WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_bookings WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_payments WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_loyalty_members WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_loyalty_coupons WHERE business_id = $1 OR business_id = $2`, bizId, this.defaultBusinessId);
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
      WHERE (business_id = $1 OR business_id = $2)
      ORDER BY created_at DESC
      `,
      bizId,
      this.defaultBusinessId,
    );
    return rows.map((r) => ({
      ...r,
      specialties: Array.isArray(r.specialties) ? r.specialties : (typeof r.specialties === 'string' ? JSON.parse(r.specialties) : []),
    }));
  }

  async createStaff(dto: CreateSalonStaffDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = dto.id && dto.id.trim() ? dto.id.trim() : `staff-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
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
      Number(dto.baseSalary) || 20000,
      dto.joiningDate.trim(),
      dto.status || 'ACTIVE',
      specJson,
    );

    return rows[0];
  }

  async updateStaff(id: string, dto: UpdateSalonStaffDto) {
    const existing = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM salon_staff WHERE id = $1`,
      id,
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

  async deleteStaff(id: string) {
    await this.prisma.$executeRawUnsafe(`DELETE FROM salon_staff WHERE id = $1`, id);
    return { success: true };
  }

  // ── ATTENDANCE & SALARY PAYMENTS ──

  async getStaffAttendance(businessId: string | undefined, monthKey: string) {
    const bizId = businessId || this.defaultBusinessId;
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      SELECT staff_id as "staffId", month_key as "monthKey", days_data as "daysData"
      FROM salon_staff_attendance
      WHERE (business_id = $1 OR business_id = $2) AND month_key = $3
      `,
      bizId,
      this.defaultBusinessId,
      monthKey,
    );
    const result: Record<string, Record<string, string>> = {};
    rows.forEach((r) => {
      result[r.staffId] = typeof r.daysData === 'string' ? JSON.parse(r.daysData) : (r.daysData || {});
    });
    return result;
  }

  async saveStaffAttendance(dto: SaveSalonAttendanceDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = `att-${dto.staffId}-${dto.monthKey}`;
    const daysJson = JSON.stringify(dto.daysData || {});

    await this.prisma.$executeRawUnsafe(
      `
      INSERT INTO salon_staff_attendance (id, business_id, staff_id, month_key, days_data, updated_at)
      VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
      ON CONFLICT (business_id, staff_id, month_key)
      DO UPDATE SET days_data = EXCLUDED.days_data, updated_at = NOW()
      `,
      newId,
      bizId,
      dto.staffId,
      dto.monthKey,
      daysJson,
    );
    return { success: true, staffId: dto.staffId, monthKey: dto.monthKey };
  }

  async recordSalaryPayment(dto: RecordSalonSalaryPaymentDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = `sal-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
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
      WHERE (p.business_id = $1 OR p.business_id = $2)
    `;
    if (staffId) {
      query += ` AND p.staff_id = '${staffId}'`;
    }
    query += ` ORDER BY p.payment_date DESC`;

    return this.prisma.$queryRawUnsafe<any[]>(query, bizId, this.defaultBusinessId);
  }

  // ── BOOKINGS ──

  async createBooking(dto: CreateSalonBookingDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const countRows = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT count(*)::int as cnt FROM salon_bookings WHERE business_id = $1 OR business_id = $2`,
      bizId,
      this.defaultBusinessId,
    );
    const nextNum = 1000 + (countRows[0]?.cnt || 0) + 1;
    const bookingId = `BK-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      INSERT INTO salon_bookings (
        id, booking_number, business_id, customer_name, customer_phone, service_id, service_name, 
        service_category, duration_minutes, amount, booking_date, booking_time, staff_id, staff_name, 
        status, payment_method, payment_status, notes, source, created_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, NOW()
      )
      RETURNING 
        id, booking_number as "bookingNumber", business_id as "businessId", customer_name as "customerName", 
        customer_phone as "customerPhone", service_id as "serviceId", service_name as "serviceName", 
        service_category as "serviceCategory", duration_minutes as "durationMinutes", CAST(amount AS FLOAT) as amount, 
        booking_date as "bookingDate", booking_time as "bookingTime", staff_id as "staffId", staff_name as "staffName", 
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes, source, 
        created_at as "createdAt", completed_at as "completedAt"
      `,
      bookingId,
      `SLN-BK-${nextNum}`,
      bizId,
      dto.customerName.trim(),
      dto.customerPhone.trim(),
      dto.serviceId || 'srv-custom',
      dto.serviceName.trim(),
      dto.serviceCategory || 'Hair Care & Styling',
      Number(dto.durationMinutes) || 45,
      Number(dto.amount) || 0,
      dto.bookingDate,
      dto.bookingTime,
      dto.staffId || null,
      dto.staffName || 'Any Available Stylist',
      dto.paymentMethod === 'ONLINE_QR' ? 'CONFIRMED' : 'PENDING',
      dto.paymentMethod || 'CASH_ON_SHOP',
      dto.paymentMethod === 'ONLINE_QR' ? 'PAID' : 'PENDING',
      dto.notes ? dto.notes.trim() : 'Booked via HeyLane Customer Mobile App',
      'MOBILE_APP',
    );

    const createdBooking = rows[0];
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
    return createdBooking;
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

  async updateBookingStatus(id: string, status: string) {
    const normalizedStatus = status.toUpperCase();
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `
      UPDATE salon_bookings SET 
        status = $1,
        payment_status = CASE WHEN $1 = 'COMPLETED' THEN 'PAID' ELSE payment_status END,
        completed_at = CASE WHEN $1 = 'COMPLETED' THEN NOW() ELSE completed_at END
      WHERE id = $2 OR booking_number = $2
      RETURNING 
        id, booking_number as "bookingNumber", business_id as "businessId", customer_name as "customerName", 
        customer_phone as "customerPhone", service_id as "serviceId", service_name as "serviceName", 
        service_category as "serviceCategory", duration_minutes as "durationMinutes", CAST(amount AS FLOAT) as amount, 
        booking_date as "bookingDate", booking_time as "bookingTime", staff_id as "staffId", staff_name as "staffName", 
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes, source, 
        created_at as "createdAt", completed_at as "completedAt"
      `,
      normalizedStatus,
      id,
    );

    const updated = rows[0] || null;
    if (updated) {
      let notifTitle = '';
      let notifMsg = '';
      let notifType = 'visit';

      if (normalizedStatus === 'CONFIRMED' || normalizedStatus === 'APPROVED') {
        notifTitle = '🎉 Appointment Approved!';
        notifMsg = `Luxe Salon & Spa approved your booking #${updated.bookingNumber} (${updated.serviceName}). Stylist ${updated.staffName} is assigned!`;
        notifType = 'visit';
      } else if (normalizedStatus === 'IN_PROGRESS' || normalizedStatus === 'STARTED') {
        notifTitle = '✂️ Service Started!';
        notifMsg = `Your salon service (${updated.serviceName}) has officially started at Luxe Salon & Spa. Relax and enjoy your appointment!`;
        notifType = 'visit';
      } else if (normalizedStatus === 'COMPLETED') {
        notifTitle = '✨ Service Completed!';
        notifMsg = `Your service #${updated.bookingNumber} is completed. Thank you for visiting Luxe Salon & Spa!`;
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
      `SELECT count(*)::int as cnt FROM salon_payments WHERE business_id = $1 OR business_id = $2`,
      bizId,
      this.defaultBusinessId,
    );
    const nextRecNum = 1000 + (countRows[0]?.cnt || 0) + 1;
    const payId = `PAY-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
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
      WHERE (business_id = $1 OR business_id = $2)
      ORDER BY created_at DESC
      `,
      bizId,
      this.defaultBusinessId,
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
      WHERE (business_id = $1 OR business_id = $2)
      ORDER BY created_at DESC
      `,
      bizId,
      this.defaultBusinessId,
    );
  }

  async createLoyaltyMember(dto: CreateSalonLoyaltyMemberDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = `mem-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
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
      WHERE (business_id = $1 OR business_id = $2)
      ORDER BY created_at DESC
      `,
      bizId,
      this.defaultBusinessId,
    );
  }

  async createLoyaltyCoupon(dto: CreateSalonLoyaltyCouponDto) {
    const bizId = dto.businessId || this.defaultBusinessId;
    const newId = `cpn-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;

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
