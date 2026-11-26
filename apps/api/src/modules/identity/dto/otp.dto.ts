import { ApiProperty } from '@nestjs/swagger';
import { ClientPlatform } from '@prisma/client';
import { IsEnum, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class SendOtpDto {
  @ApiProperty({ example: '9861043210' })
  @IsString()
  @Length(1, 20)
  phone!: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '9861043210' })
  @IsString()
  @Length(1, 20)
  phone!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  otp!: string;

  @ApiProperty({ required: false, example: 'web-client' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  deviceId?: string;

  @ApiProperty({ required: false, enum: ClientPlatform })
  @IsOptional()
  @IsEnum(ClientPlatform)
  platform?: ClientPlatform;

  @ApiProperty({ required: false, example: '1.0.0' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  appVersion?: string;
}
