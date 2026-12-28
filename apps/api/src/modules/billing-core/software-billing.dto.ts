import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from "class-validator";

export class SoftwareOrderDto {
  @IsUUID() businessId!: string;
  @IsUUID() planId!: string;
  @IsIn(["MONTHLY", "YEARLY"]) billingCycle!: "MONTHLY" | "YEARLY";
}
export class SoftwareVerifyDto {
  @IsUUID() businessId!: string;
  @IsString() @Matches(/^order_[a-zA-Z0-9]+$/) razorpayOrderId!: string;
  @IsString() @Matches(/^pay_[a-zA-Z0-9]+$/) razorpayPaymentId!: string;
  @IsString() @Matches(/^[a-f0-9]{64}$/i) razorpaySignature!: string;
}
export class SoftwarePaymentQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @IsString() @Length(0, 160) search?: string;
  @IsOptional() @IsIn(["PENDING", "CAPTURED", "FAILED", "REFUNDED"]) status?:
    "PENDING" | "CAPTURED" | "FAILED" | "REFUNDED";
  @IsOptional() @IsUUID() businessId?: string;
}
export class SoftwareManualPaymentDto extends SoftwareOrderDto {
  @IsString() @Length(6, 160) reference!: string;
  @IsIn(["BANK_TRANSFER", "UPI", "CASH", "CHEQUE", "OTHER"]) method!: string;
  @IsString() @Length(10, 500) note!: string;
}

export class CreateSoftwarePlanDto {
  @IsString() @Length(2, 100) name!: string;
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(21474836)
  priceMonthly!: number;
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(21474836)
  priceYearly?: number;
  @IsOptional() @IsArray() @IsString({ each: true }) features?: string[];
  @IsOptional() @IsObject() limits?: Record<string, unknown>;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class UpdateSoftwarePlanDto {
  @IsOptional() @IsString() @Length(2, 100) name?: string;
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(21474836)
  priceMonthly?: number;
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(21474836)
  priceYearly?: number | null;
  @IsOptional() @IsArray() @IsString({ each: true }) features?: string[];
  @IsOptional() @IsObject() limits?: Record<string, unknown>;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
