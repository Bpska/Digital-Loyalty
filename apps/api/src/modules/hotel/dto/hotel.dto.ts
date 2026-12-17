import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { HotelChannelVisibility, HotelRoomStatus, HousekeepingStatus, MealPlanCode, PropertyStatus } from '@prisma/client';
import { IsArray, IsBoolean, IsEmail, IsEnum, IsInt, IsNumber, IsObject, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';

export class CreatePropertyDto {
  @ApiProperty() @IsString() @Length(2, 200) name!: string;
  @ApiProperty() @IsString() @Length(2, 140) slug!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() branchId?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(5) starRating?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @IsString() @Length(2, 240) addressLine1!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() addressLine2?: string;
  @ApiProperty() @IsString() @Length(2, 100) city!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() locality?: string;
  @ApiProperty() @IsString() @Length(2, 100) state!: string;
  @ApiProperty() @IsString() @Length(4, 12) postalCode!: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() latitude?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() longitude?: number;
  @ApiPropertyOptional({ default: 'Asia/Kolkata' }) @IsOptional() @IsString() timeZone?: string;
  @ApiPropertyOptional({ default: '14:00' }) @IsOptional() @IsString() checkInTime?: string;
  @ApiPropertyOptional({ default: '11:00' }) @IsOptional() @IsString() checkOutTime?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contactPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() contactEmail?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() gstin?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(18) minGuestAge?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() petPolicy?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() coupleFriendly?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() localIdAllowed?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() houseRules?: string;
}
export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {
  @ApiPropertyOptional({ enum: PropertyStatus }) @IsOptional() @IsEnum(PropertyStatus) status?: PropertyStatus;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() listedOnMarketplace?: boolean;
}

export class SetAmenitiesDto { @ApiProperty({ type: [String] }) @IsArray() @IsUUID('4', { each: true }) amenityIds!: string[]; }

export class CreatePolicyDto {
  @ApiProperty() @IsString() @Length(2, 120) name!: string;
  @ApiProperty() @IsObject() cancellation!: Record<string, unknown>;
  @ApiProperty() @IsObject() childPolicy!: Record<string, unknown>;
  @ApiProperty() @IsObject() extraBedPolicy!: Record<string, unknown>;
  @ApiProperty() @IsObject() paymentPolicy!: Record<string, unknown>;
  @ApiProperty() @IsObject() idRequirements!: Record<string, unknown>;
}

export class CreateRoomTypeDto {
  @ApiProperty() @IsString() @Length(2, 160) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @IsInt() @Min(1) maxAdults!: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) maxChildren?: number;
  @ApiProperty() @IsInt() @Min(1) maxOccupancy!: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) baseOccupancy?: number;
  @ApiProperty({ maxLength: 80, description: 'Preset or custom bed type' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @Length(1, 80, { message: 'Bed type must contain 1 to 80 characters.' }) bedType!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) sizeSqft?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() view?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() smoking?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) sort?: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsUUID('4', { each: true }) amenityIds?: string[];
}
export class UpdateRoomTypeDto extends PartialType(CreateRoomTypeDto) { @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean; }

export class CreateRoomDto {
  @ApiProperty() @IsUUID() roomTypeId!: string;
  @ApiProperty() @IsString() @Length(1, 40) number!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() floor?: string;
}
export class UpdateRoomDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 40) number?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() roomTypeId?: string;
  @ApiPropertyOptional({ enum: HotelRoomStatus }) @IsOptional() @IsEnum(HotelRoomStatus) status?: HotelRoomStatus;
  @ApiPropertyOptional({ enum: HousekeepingStatus }) @IsOptional() @IsEnum(HousekeepingStatus) housekeepingStatus?: HousekeepingStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() floor?: string;
}

export class CreateRatePlanDto {
  @ApiProperty() @IsString() @Length(2, 160) name!: string;
  @ApiProperty({ enum: MealPlanCode }) @IsEnum(MealPlanCode) mealPlan!: MealPlanCode;
  @ApiProperty() @IsUUID() cancellationPolicyId!: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() refundable?: boolean;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() prepaymentRequired?: boolean;
  @ApiPropertyOptional({ default: 20 }) @IsOptional() @IsNumber() @Min(0) @Max(100) advancePercent?: number;
  @ApiPropertyOptional({ enum: HotelChannelVisibility }) @IsOptional() @IsEnum(HotelChannelVisibility) channelVisibility?: HotelChannelVisibility;
  @ApiPropertyOptional() @IsOptional() @IsUUID() derivedFromRatePlanId?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() adjustmentPercent?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() adjustmentAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) minStayDefault?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) maxStayDefault?: number;
  @ApiProperty({ type: [String] }) @IsArray() @IsUUID('4', { each: true }) roomTypeIds!: string[];
}
export class UpdateRatePlanDto extends PartialType(CreateRatePlanDto) { @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean; }
