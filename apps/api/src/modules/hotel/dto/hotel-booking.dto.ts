import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HotelBookingStatus } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsPhoneNumber, IsString, IsUUID, Length, Matches } from 'class-validator';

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
