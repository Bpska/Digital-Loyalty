import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ description: 'The 6-digit OTP sent to the user email' })
  @IsString()
  @Length(6, 8)
  otp!: string;

  @ApiProperty({ description: 'The reset token returned by the forgot-password endpoint' })
  @IsString()
  @MinLength(16)
  resetToken!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString()
  @Length(8, 128)
  newPassword!: string;
}
