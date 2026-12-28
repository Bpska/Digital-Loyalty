import { ApiProperty } from '@nestjs/swagger';
import { ClientPlatform } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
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

  @ApiProperty({ required: false, description: 'Optional 15-character business GSTIN' })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  gstin?: string;
}
