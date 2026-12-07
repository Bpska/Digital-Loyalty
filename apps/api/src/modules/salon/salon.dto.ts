import { ArrayMaxSize, IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

// ── BOOKINGS ──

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

export class CheckoutSalonBookingDto {
  @IsIn(['CASH', 'UPI_QR', 'CARD']) paymentMethod!: 'CASH' | 'UPI_QR' | 'CARD';
  @IsOptional() @IsString() @MaxLength(128) transactionRef?: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

// ── SERVICES ──

export class SalonServiceMediaDto {
  @IsString() @IsNotEmpty() @MaxLength(500) url!: string;
  @IsIn(['IMAGE', 'VIDEO']) kind!: 'IMAGE' | 'VIDEO';
  @IsOptional() @IsString() @MaxLength(200) name?: string;
}

export class UploadSalonServiceMediaDto {
  @IsString() @MaxLength(35_000_000) dataUrl!: string;
  @IsOptional() @IsString() @MaxLength(200) fileName?: string;
}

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
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => SalonServiceMediaDto)
  media?: SalonServiceMediaDto[];

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  durationMinutes?: number;

  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price!: number;

  @IsOptional()
  @IsNumber()
  offerPrice?: number | null;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(['AVAILABLE', 'UNAVAILABLE'])
  status?: string;

  @IsOptional()
  @IsArray()
  includedItems?: string[];

  @IsOptional()
  @IsString()
  popularityBadge?: string | null;
}

export class UpdateSalonServiceDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => SalonServiceMediaDto)
  media?: SalonServiceMediaDto[];

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  durationMinutes?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price?: number;

  @IsOptional()
  @IsNumber()
  offerPrice?: number | null;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(['AVAILABLE', 'UNAVAILABLE'])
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
  @IsString()
  monthKey!: string;

  @IsNotEmpty()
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
  @IsString()
  monthKey!: string;

  @IsNotEmpty()
  @IsNumber()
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
