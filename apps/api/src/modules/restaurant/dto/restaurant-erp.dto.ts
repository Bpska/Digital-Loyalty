import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class CreateZReportDto {
  @ApiProperty()
  @IsUUID()
  branchId!: string;

  @ApiProperty({ example: '1000.00' })
  @Matches(/^\d+(\.\d{1,2})?$/)
  openingFloat!: string;

  @ApiProperty({ example: '8540.00' })
  @Matches(/^\d+(\.\d{1,2})?$/)
  countedCash!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

