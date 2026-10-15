import { ApiProperty } from '@nestjs/swagger';
import { ClientPlatform } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'owner@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @Length(8, 128)
  password!: string;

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
