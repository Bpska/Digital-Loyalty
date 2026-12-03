import { ApiProperty } from '@nestjs/swagger';
import { ClientPlatform } from '@prisma/client';
import {
  IsEmail,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsEnum,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

export class RegisterBusinessDto {
  @ApiProperty({ example: 'Asha Sharma' })
  @IsString()
  @Length(2, 160)
  name!: string;

  @ApiProperty({ example: 'asha@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '9861043210' })
  @IsString()
  @Length(1, 20)
  phone!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @Length(8, 128)
  password!: string;

  @ApiProperty({ example: 'Asha Cafe' })
  @IsString()
  @Length(2, 200)
  businessName!: string;

  @ApiProperty({ example: 'cafe' })
  @IsString()
  @Length(2, 100)
  category!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  address?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @IsLongitude()
  longitude?: number;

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
}
