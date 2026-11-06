import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsPhoneNumber, IsString, IsLatitude, IsLongitude, Length, Max, Min } from 'class-validator';

export class CreateBranchDto {
  @ApiPropertyOptional() @IsOptional() @IsLatitude() latitude?: number;
  @ApiPropertyOptional() @IsOptional() @IsLongitude() longitude?: number;
  @ApiProperty({ example: 'Indiranagar' })
  @IsString()
  @Length(2, 160)
  name!: string;

  @ApiProperty({ example: 'IND-01' })
  @IsString()
  @Length(1, 40)
  code!: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsPhoneNumber()
  phone?: string;

  @ApiProperty()
  @IsString()
  @Length(2, 240)
  addressLine1!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 240)
  addressLine2?: string;

  @ApiProperty()
  @IsString()
  @Length(2, 100)
  city!: string;

  @ApiProperty()
  @IsString()
  @Length(2, 100)
  state!: string;

  @ApiProperty()
  @IsString()
  @Length(4, 12)
  postalCode!: string;

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(5000)
  geofenceRadiusMeters?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
