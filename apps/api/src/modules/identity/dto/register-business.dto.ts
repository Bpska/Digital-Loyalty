import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ClientPlatform } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class RegisterBusinessDto {
  @ApiProperty({ example: 'Asha Sharma' })
  @IsString()
  @Length(2, 160)
  name!: string;

  @ApiProperty({ example: 'asha@example.com' })
  @IsEmail()
  @Matches(/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/, {
    message: 'Email cannot contain spaces or special characters (only letters, numbers, ., _, -, and @).',
  })
  email!: string;

  @ApiProperty({ example: '9861043210' })
  // Accepts +91 / 91 prefixes, spaces and dashes; the ten digits are what is stored.
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$))/, '') : value))
  @IsString()
  @Length(10, 10, { message: 'Mobile number must be exactly 10 digits.' })
  @Matches(/^[0-9]{10}$/, { message: 'Mobile number must contain only 10 digits (0-9).' })
  phone!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @Length(8, 128)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,128}$/, {
    message:
      'Password must be at least 8 characters and include at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.',
  })
  password!: string;

  @ApiProperty({ example: 'Asha Cafe' })
  @IsString()
  @Length(2, 200)
  businessName!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  address?: string;

  @ApiProperty({ example: 'cafe' })
  @IsString()
  @Length(2, 100)
  category!: string;

  @ApiProperty({ example: 'android-installation-id' })
  @IsString()
  @MaxLength(255)
  deviceId!: string;

  @ApiProperty({ enum: ClientPlatform })
  @IsEnum(ClientPlatform)
  platform!: ClientPlatform;

  @ApiProperty({ required: false, example: '1.0.0' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  appVersion?: string;

  @IsOptional() @IsUUID() emailChallengeId?: string;
  @IsOptional() @Matches(/^\d{6}$/) emailCode?: string;

  @ApiProperty({ required: false, description: 'Selected software plan ID' })
  @IsOptional()
  @IsUUID()
  planId?: string;

  @ApiProperty({ required: false, description: 'Selected software plan code' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  planCode?: string;

  @ApiProperty({ required: false, description: 'Optional 15-character Indian business GSTIN' })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  @Matches(/^(0[1-9]|1[0-9]|2[0-4]|26|27|29|3[0-8]|97|99)[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, {
    message: 'Invalid GSTIN format. Must be 15 characters with a valid state code, PAN, and "Z" at position 14.',
  })
  gstin?: string;

  @ApiProperty({ required: false, description: 'Business pin latitude for Lane Map' })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiProperty({ required: false, description: 'Business pin longitude for Lane Map' })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiProperty({ required: false, description: 'City from address/map picker' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiProperty({ required: false, description: 'State from address/map picker' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiProperty({ required: false, description: 'Postal code from address/map picker' })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  postalCode?: string;
}
