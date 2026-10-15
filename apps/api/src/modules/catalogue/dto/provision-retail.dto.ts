import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaxRegistration } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';

export class ProvisionRetailDto {
  @ApiProperty() @IsUUID() branchId!: string;
  @ApiProperty({ example: '29' }) @Matches(/^\d{2}$/) stateCode!: string;
  @ApiProperty({ enum: TaxRegistration }) @IsEnum(TaxRegistration) registration!: TaxRegistration;
  @ApiPropertyOptional() @IsOptional() @Matches(/^[0-9A-Z]{15}$/) gstin?: string;
  @ApiPropertyOptional({ default: 'Counter 1' }) @IsOptional() @IsString() @Length(1, 120) terminalName?: string;
  @ApiPropertyOptional({ default: 'INV' }) @IsOptional() @IsString() @Length(1, 24) invoicePrefix?: string;
}
