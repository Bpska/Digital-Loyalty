import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpsertVipPassConfigDto {
  @IsBoolean()
  enabled!: boolean;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  passName?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(10000000)
  minSpendThreshold!: number;

  @Type(() => Number)
  @IsInt()
  @Min(7)
  @Max(1825)
  validityDays!: number;

  @IsIn(['FLAT', 'PERCENT'])
  discountType!: 'FLAT' | 'PERCENT';

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(1000000)
  discountValue!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000000)
  maxDiscountPerVisit?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10000000)
  minBillAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  maxVisitsPerPass?: number | null;

  @IsOptional()
  @IsBoolean()
  requireOtpVerification?: boolean;

  @IsOptional()
  @IsBoolean()
  requireIdMatch?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  termsText?: string;
}

export class UpdateVipPassStatusDto {
  @IsIn(['REVOKE', 'RENEW', 'EXTEND', 'ACTIVATE'])
  action!: 'REVOKE' | 'RENEW' | 'EXTEND' | 'ACTIVATE';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1825)
  extendDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class LookupVipPassDto {
  @IsString()
  @MinLength(4)
  @MaxLength(32)
  passNumber!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  billAmount?: number;
}

export class SendVipPassOtpDto {
  @IsString()
  @MinLength(4)
  @MaxLength(32)
  passNumber!: string;
}

export class RedeemVipPassDto {
  @IsString()
  @MinLength(4)
  @MaxLength(32)
  passNumber!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  billAmount!: number;

  @IsOptional()
  @IsUUID()
  bookingId?: string;

  @IsOptional()
  @IsUUID()
  folioId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  otpCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  idLast4?: string;

  @IsOptional()
  @IsBoolean()
  staffConfirmedIdentity?: boolean;
}
