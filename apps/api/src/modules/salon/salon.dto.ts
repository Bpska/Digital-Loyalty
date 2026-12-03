import { IsArray, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, IsUUID, Length, Matches, MaxLength, Min } from 'class-validator';

// ── BOOKINGS ──

export class CreateSalonAppointmentDto {
  @IsUUID()
  businessId!: string;

  @IsString()
  @Length(1, 64)
  serviceId!: string;

  @IsString()
  @Length(2, 160)
  customerName!: string;

  @Matches(/^\+?\d{7,15}$/)
  customerPhone!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  bookingDate!: string;

  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  bookingTime!: string;
}

export class CreateSalonBookingDto {
  @IsOptional()
  @IsString()
  businessId?: string;

  @IsNotEmpty()
  @IsString()
  customerName!: string;

  @IsNotEmpty()
  @IsString()
  customerPhone!: string;

  @IsOptional()
  @IsString()
  serviceId?: string;

  @IsNotEmpty()
  @IsString()
  serviceName!: string;

  @IsOptional()
  @IsString()
  serviceCategory?: string;

  @IsOptional()
  @IsNumber()
  durationMinutes?: number;

  @IsNotEmpty()
  @IsNumber()
  amount!: number;

  @IsNotEmpty()
  @IsString()
  bookingDate!: string;

  @IsNotEmpty()
  @IsString()
  bookingTime!: string;

  @IsOptional()
  @IsString()
  staffId?: string;

  @IsOptional()
  @IsString()
  staffName?: string;

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateSalonBookingStatusDto {
  @IsNotEmpty()
  @IsString()
  status!: string;
}

// ── SERVICES ──

export class CreateSalonServiceDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  businessId?: string;

  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsNumber()
  durationMinutes?: number;

  @IsNotEmpty()
  @IsNumber()
  price!: number;

  @IsOptional()
  @IsNumber()
  offerPrice?: number | null;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsArray()
  includedItems?: string[];

  @IsOptional()
  @IsString()
  popularityBadge?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(6_990_540)
  imageDataUrl?: string;
}

export class UpdateSalonServiceDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsNumber()
  durationMinutes?: number;

  @IsOptional()
  @IsNumber()
  price?: number;

  @IsOptional()
  @IsNumber()
  offerPrice?: number | null;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsArray()
  includedItems?: string[];

  @IsOptional()
  @IsString()
  popularityBadge?: string | null;

  @IsOptional()
  @IsString()
  createdAt?: string;

  @IsOptional()
  @IsString()
  updatedAt?: string;
}

// ── STAFF ──

export class CreateSalonStaffDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  businessId?: string;

  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsNumber()
  age?: number;

  @IsNotEmpty()
  @IsString()
  phone!: string;

  @IsNotEmpty()
  @IsString()
  role!: string;

  @IsNotEmpty()
  @IsNumber()
  baseSalary!: number;

  @IsNotEmpty()
  @IsString()
  joiningDate!: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsArray()
  specialties?: string[];

  @IsOptional()
  @IsString()
  createdAt?: string;

  @IsOptional()
  @IsString()
  updatedAt?: string;
}

export class UpdateSalonStaffDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsNumber()
  age?: number;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsNumber()
  baseSalary?: number;

  @IsOptional()
  @IsString()
  joiningDate?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsArray()
  specialties?: string[];
}

// ── ATTENDANCE & SALARY ──

export class SaveSalonAttendanceDto {
  @IsOptional()
  @IsString()
  businessId?: string;

  @IsNotEmpty()
  @IsString()
  staffId!: string;

  @IsNotEmpty()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  monthKey!: string;

  @IsObject()
  daysData!: Record<string, string>;
}

export class RecordSalonSalaryPaymentDto {
  @IsOptional()
  @IsString()
  businessId?: string;

  @IsNotEmpty()
  @IsString()
  staffId!: string;

  @IsNotEmpty()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  monthKey!: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  paidAmount!: number;

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

// ── PAYMENTS LEDGER ──

export class CreateSalonPaymentDto {
  @IsOptional()
  @IsString()
  businessId?: string;

  @IsOptional()
  @IsString()
  bookingId?: string;

  @IsOptional()
  @IsString()
  bookingNumber?: string;

  @IsNotEmpty()
  @IsString()
  customerName!: string;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsNotEmpty()
  @IsString()
  serviceName!: string;

  @IsOptional()
  @IsString()
  serviceCategory?: string;

  @IsOptional()
  @IsString()
  staffName?: string;

  @IsNotEmpty()
  @IsNumber()
  amount!: number;

  @IsNotEmpty()
  @IsString()
  paymentMethod!: string;

  @IsOptional()
  @IsString()
  transactionRef?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

// ── LOYALTY ──

export class CreateSalonLoyaltyMemberDto {
  @IsOptional()
  @IsString()
  businessId?: string;

  @IsNotEmpty()
  @IsString()
  customerName!: string;

  @IsNotEmpty()
  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  tier?: string;

  @IsOptional()
  @IsNumber()
  pointsBalance?: number;
}

export class CreateSalonLoyaltyCouponDto {
  @IsOptional()
  @IsString()
  businessId?: string;

  @IsNotEmpty()
  @IsString()
  code!: string;

  @IsNotEmpty()
  @IsString()
  discountType!: string;

  @IsNotEmpty()
  @IsNumber()
  discountValue!: number;

  @IsOptional()
  @IsNumber()
  minSpend?: number;

  @IsOptional()
  @IsNumber()
  maxDiscount?: number;

  @IsNotEmpty()
  @IsString()
  validTill!: string;

  @IsOptional()
  @IsString()
  description?: string;
}
