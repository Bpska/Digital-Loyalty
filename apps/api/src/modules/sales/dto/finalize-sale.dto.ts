import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod, SalesChannel } from '@prisma/client';
import { ArrayMinSize, IsArray, IsEnum, IsOptional, IsString, IsUUID, Length, Matches, ValidateNested } from 'class-validator';

export class FinalizeSalesLineDto {
  @ApiProperty() @IsUUID() variantId!: string;
  @ApiProperty() @IsUUID() unitId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() batchId?: string;
  @ApiProperty({ example: '1.0000' }) @Matches(/^\d+(\.\d{1,4})?$/) quantity!: string;
  @ApiProperty({ example: '100.00' }) @Matches(/^\d+(\.\d{1,2})?$/) unitPrice!: string;
  @ApiPropertyOptional({ example: '0.00' }) @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) discount?: string;
}
export class FinalizePaymentDto {
  @ApiProperty({ enum: PaymentMethod }) @IsEnum(PaymentMethod) method!: PaymentMethod;
  @ApiProperty() @Matches(/^-?\d+(\.\d{1,2})?$/) amount!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 160) reference?: string;
}
export class FinalizeSaleDto {
  @ApiProperty() @IsUUID() branchId!: string;
  @ApiProperty() @IsUUID() terminalId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() customerId?: string;
  @ApiProperty({ enum: SalesChannel }) @IsEnum(SalesChannel) channel!: SalesChannel;
  @ApiProperty({ example: '29' }) @Matches(/^\d{2}$/) placeOfSupply!: string;
  @ApiProperty({ type: [FinalizeSalesLineDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => FinalizeSalesLineDto) lines!: FinalizeSalesLineDto[];
  @ApiProperty({ type: [FinalizePaymentDto] }) @IsArray() @ValidateNested({ each: true }) @Type(() => FinalizePaymentDto) payments!: FinalizePaymentDto[];
}

