import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HotelBookingStatus } from '@prisma/client';
import { IsBoolean, IsEmail, IsEnum, IsNumber, IsOptional, IsPhoneNumber, IsString, IsUUID, Length, Matches } from 'class-validator';

export class CreateHotelHoldDto {
  @ApiProperty() @IsUUID() quoteId!: string;
  @ApiProperty() @IsString() @Length(64, 64) signature!: string;
}

export class ConfirmHotelBookingDto {
  @ApiProperty() @IsString() @Length(2, 160) guestName!: string;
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
  @ApiProperty() @IsUUID() propertyId!: string;
  @ApiProperty() @IsUUID() roomTypeId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() roomId?: string;
  @ApiProperty() @IsString() @Length(2, 160) guestName!: string;
  @ApiProperty() @IsString() guestPhone!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() guestEmail?: string;
  @ApiProperty() @IsString() checkIn!: string;
  @ApiProperty() @IsString() checkOut!: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() adults?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() children?: number;
  @ApiProperty() @IsNumber() totalAmount!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() advanceAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() paymentMode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() channel?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() specialRequests?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() autoCheckIn?: boolean;
}
