import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HotelBookingChannel, HotelBookingStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsPhoneNumber, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';

export class CreateHotelHoldDto {
  @ApiProperty() @IsUUID() quoteId!: string;
  @ApiProperty() @IsString() @Length(64, 64) signature!: string;
}

export class ConfirmHotelBookingDto {
  @ApiProperty() @IsString() @Length(2, 160) @Matches(/^[\p{L}\s.'-]+$/u, { message: 'Guest name cannot contain numbers' }) guestName!: string;
  @ApiProperty() @IsPhoneNumber('IN') guestPhone!: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() guestEmail?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) arrivalTime?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0, 2000) specialRequests?: string;
}

export class UpdateHotelBookingStatusDto {
  @ApiProperty({ enum: HotelBookingStatus }) @IsEnum(HotelBookingStatus) status!: HotelBookingStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(2, 500) reason?: string;
}

export class HotelExtensionQuoteDto {
  @ApiProperty() @Matches(/^\d{4}-\d{2}-\d{2}$/) checkOut!: string;
}

export class ExtendHotelBookingDto extends HotelExtensionQuoteDto {
  @ApiProperty() @Matches(/^\d{4}-\d{2}-\d{2}$/) expectedCheckOut!: string;
  @ApiProperty() @IsUUID() quoteId!: string;
  @ApiProperty() @IsString() @Length(64, 64) signature!: string;
}

export class CreateBusinessHotelBookingDto {
  @ApiPropertyOptional({ enum: ['NIGHTLY', 'HOURLY'] }) @IsOptional() @IsIn(['NIGHTLY', 'HOURLY']) stayMode?: 'NIGHTLY' | 'HOURLY';
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) checkInTime?: string;
  @ApiPropertyOptional({ enum: [3, 6, 12] }) @IsOptional() @Type(() => Number) @IsInt() @IsIn([3, 6, 12]) packHours?: number;
  @ApiProperty() @IsUUID() propertyId!: string;
  @ApiProperty() @IsUUID() roomTypeId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() roomId?: string;
  @ApiProperty() @IsString() @Length(2, 160) @Matches(/^[\p{L}\s.'-]+$/u, { message: 'Guest name cannot contain numbers' }) guestName!: string;
  @ApiProperty() @IsString() @Matches(/^(\+91[\s-]?)?[0-9]{10,11}$/, { message: 'Guest phone must be 10 or 11 digits' }) guestPhone!: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() guestEmail?: string;
  @ApiProperty() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) checkIn!: string;
  @ApiProperty() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) checkOut!: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) adults?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) children?: number;
  @ApiProperty() @IsNumber() @Min(0) totalAmount!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) advanceAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() paymentMode?: string;
  @ApiPropertyOptional({ enum: HotelBookingChannel }) @IsOptional() @IsEnum(HotelBookingChannel) channel?: HotelBookingChannel;
  @ApiPropertyOptional() @IsOptional() @IsString() specialRequests?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() autoCheckIn?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() identityVerified?: boolean;
}

export class PublicHourlyAvailabilityDto {
  @IsUUID() roomTypeId!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) checkIn!: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) roomCount?: number;
  @ApiPropertyOptional({ enum: [3, 6, 12] }) @IsOptional() @Type(() => Number) @IsInt() @IsIn([3, 6, 12]) packHours?: number;
}

export class BusinessHourlyAvailabilityDto extends PublicHourlyAvailabilityDto {
  @IsUUID() propertyId!: string;
  @IsOptional() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) checkInTime?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(20) adults?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(20) children?: number;
}

export class UpdateHotelBookingGuestDto {
  @ApiProperty() @IsString() @Length(2, 160) @Matches(/^[\p{L}\s.'-]+$/u) guestName!: string;
  @ApiProperty() @IsString() @Matches(/^(\+91[\s-]?)?[0-9]{10,11}$/) guestPhone!: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsEmail() @Length(3, 254) guestEmail?: string | null;
}
