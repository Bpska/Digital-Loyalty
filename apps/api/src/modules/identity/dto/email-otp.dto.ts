import { ClientPlatform } from '@prisma/client';
import { IsEmail, IsEnum, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class RequestEmailOtpDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsIn(['register', 'login'])
  purpose!: 'register' | 'login';
}

export class VerifyEmailOtpDto {
  @IsUUID()
  challengeId!: string;

  @Matches(/^\d{6}$/)
  code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  deviceId?: string;

  @IsOptional()
  @IsEnum(ClientPlatform)
  platform?: ClientPlatform;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  appVersion?: string;
}
