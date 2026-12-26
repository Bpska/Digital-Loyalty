import { ApiProperty } from '@nestjs/swagger';
import { ClientPlatform } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, IsUUID, Length, Matches, MaxLength } from 'class-validator';

export class RegisterCustomerDto {
  @ApiProperty({ example: 'Asha Sharma' })
  @IsString() @Length(2, 160) name!: string;
  @ApiProperty({ example: 'asha@example.com' })
  @IsEmail() email!: string;
  @ApiProperty({ example: '+919876543210' })
  @Matches(/^\+[1-9]\d{7,14}$/) phone!: string;
  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString() @Length(8, 128) password!: string;
  @ApiProperty({ example: 'android-installation-id' })
  @IsString() @MaxLength(255) deviceId!: string;
  @ApiProperty({ enum: ClientPlatform })
  @IsEnum(ClientPlatform) platform!: ClientPlatform;
  @ApiProperty({ required: false, example: '0.1.0' })
  @IsOptional() @IsString() @MaxLength(40) appVersion?: string;
  @IsOptional() @IsUUID() emailChallengeId?: string;
  @IsOptional() @Matches(/^\d{6}$/) emailCode?: string;
}
