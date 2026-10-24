import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';

export class StockReceiveDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() locationId?: string;
  @ApiProperty() @IsUUID() variantId!: string;
  @ApiProperty() @Matches(/^\d+(\.\d{1,4})?$/) qty!: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) unitCost?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 80) batchNo?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() expiryDate?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) mrp?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() supplierId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 100) supplierDocNo?: string;
}
