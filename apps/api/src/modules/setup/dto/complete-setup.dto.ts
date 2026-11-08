import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDefined, IsEnum, IsInt, IsOptional, IsString, Length, Matches, Max, Min, ValidateNested } from 'class-validator';
import { TaxRegistration } from '@prisma/client';

export class SetupBranchDto {
  @ApiProperty({ example: 'Main Branch' }) @IsString() @Length(2, 160) name!: string;
  @ApiPropertyOptional({ example: '+919876543210' }) @IsOptional() @Matches(/^\+?[0-9]{8,15}$/) phone?: string;
  @ApiProperty({ example: '12 MG Road' }) @IsString() @Length(2, 240) addressLine1!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0, 240) addressLine2?: string;
  @ApiProperty({ example: 'Bhubaneswar' }) @IsString() @Length(2, 100) city!: string;
  @ApiProperty({ example: 'Odisha' }) @IsString() @Length(2, 100) state!: string;
  @ApiProperty({ example: '751001' }) @Matches(/^[0-9]{6}$/) postalCode!: string;
}

export class SetupTaxDto {
  @ApiProperty({ example: '21', description: 'Two-digit GST state code' }) @Matches(/^\d{2}$/) stateCode!: string;
  @ApiProperty({ enum: TaxRegistration }) @IsEnum(TaxRegistration) registration!: TaxRegistration;
  @ApiPropertyOptional() @IsOptional() @Matches(/^[0-9A-Z]{15}$/) gstin?: string;
}

export class SetupTablesDto {
  @ApiProperty({ example: 10 }) @IsInt() @Min(1) @Max(200) count!: number;
  @ApiPropertyOptional({ example: 'Main Hall' }) @IsOptional() @IsString() @Length(1, 100) area?: string;
  @ApiPropertyOptional({ example: 4 }) @IsOptional() @IsInt() @Min(1) @Max(50) capacity?: number;
}

export class CompleteSetupDto {
  @ApiProperty({ type: SetupBranchDto }) @IsDefined() @ValidateNested() @Type(() => SetupBranchDto) branch!: SetupBranchDto;
  @ApiProperty({ type: SetupTaxDto }) @IsDefined() @ValidateNested() @Type(() => SetupTaxDto) tax!: SetupTaxDto;
  @ApiPropertyOptional({ type: SetupTablesDto, description: 'Restaurant / cafe only' }) @IsOptional() @ValidateNested() @Type(() => SetupTablesDto) tables?: SetupTablesDto;
  @ApiPropertyOptional({ type: [String], example: ['Kitchen'], description: 'Restaurant / cafe kitchen stations' }) @IsOptional() @IsArray() @IsString({ each: true }) @Length(1, 80, { each: true }) stations?: string[];
  @ApiPropertyOptional({ example: 'INV' }) @IsOptional() @IsString() @Length(1, 24) invoicePrefix?: string;
}
