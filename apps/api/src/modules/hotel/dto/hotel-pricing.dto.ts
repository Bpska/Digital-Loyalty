import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HotelPromotionStatus, HotelPromotionType } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsDateString, IsEmail, IsEnum, IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Max, Min, ValidateNested } from 'class-validator';

export class QuoteRoomDto {
  @ApiProperty() @IsUUID() roomTypeId!: string;
  @ApiProperty() @IsUUID() ratePlanId!: string;
  @ApiProperty({ default: 1 }) @IsInt() @Min(1) @Max(10) count!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(20) adults!: number;
  @ApiProperty({ type: [Number] }) @IsArray() @IsInt({ each: true }) @Min(0, { each: true }) @Max(17, { each: true }) childAges!: number[];
}
export class CreateHotelQuoteDto {
  @ApiProperty() @IsDateString() checkIn!: string;
  @ApiProperty() @IsDateString() checkOut!: string;
  @ApiProperty({ type: [QuoteRoomDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => QuoteRoomDto) rooms!: QuoteRoomDto[];
  @ApiPropertyOptional() @IsOptional() @IsString() couponCode?: string;
}
export class VerifyHotelQuoteDto { @ApiProperty() @IsString() @Length(64,64) signature!: string; }
export class CreatePromotionDto {
  @ApiProperty() @IsString() @Length(2,160) name!: string;
  @ApiProperty({ enum: HotelPromotionType }) @IsEnum(HotelPromotionType) type!: HotelPromotionType;
  @ApiProperty() @IsNumber() @Min(0) value!: number;
  @ApiProperty() @IsDateString() stayFrom!: string;
  @ApiProperty() @IsDateString() stayTo!: string;
  @ApiProperty() @IsDateString() bookingFrom!: string;
  @ApiProperty() @IsDateString() bookingTo!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) minNights?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) earlyBirdDays?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) lastMinuteDays?: number;
  @ApiProperty({ type:[String] }) @IsArray() @IsUUID('4',{each:true}) roomTypeIds!: string[];
  @ApiProperty({ type:[String] }) @IsArray() @IsUUID('4',{each:true}) ratePlanIds!: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() platformFunded?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() stackable?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() priority?: number;
  @ApiPropertyOptional({enum:HotelPromotionStatus}) @IsOptional() @IsEnum(HotelPromotionStatus) status?: HotelPromotionStatus;
}
export class CreateTaxSlabDto {
  @ApiProperty() @IsString() @Length(2,120) name!: string;
  @ApiProperty() @IsNumber() @Min(0) minTariff!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) maxTariff?: number;
  @ApiProperty() @IsNumber() @Min(0) @Max(100) taxRate!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(100) cessRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() priceIncludesTax?: boolean;
  @ApiProperty() @IsDateString() effectiveFrom!: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() effectiveTo?: string;
}

export class PublicBookHotelDto {
  @ApiProperty() @IsString() guestName!: string;
  @ApiProperty() @IsString() guestPhone!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() guestEmail?: string;
  @ApiProperty() @IsDateString() checkIn!: string;
  @ApiProperty() @IsDateString() checkOut!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomTypeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ratePlanId?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) adults?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() tariff?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() specialRequests?: string;
}
