import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, IsUUID, Matches, ValidateNested } from 'class-validator';

export class PurchaseOrderItemDto {
  @ApiProperty()
  @IsUUID()
  variantId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  unitId?: string;

  @ApiProperty()
  @Matches(/^\d+(\.\d{1,4})?$/, { message: 'orderedQty must be a valid numeric quantity' })
  orderedQty!: string;

  @ApiProperty()
  @Matches(/^\d+(\.\d{1,4})?$/, { message: 'unitCost must be a valid numeric unit cost' })
  unitCost!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^\d+(\.\d{1,4})?$/)
  freeQty?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^\d+(\.\d{1,4})?$/)
  taxRate?: string;
}

export class CreatePurchaseOrderDto {
  @ApiProperty()
  @IsUUID()
  supplierId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  orderNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  expectedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ type: [PurchaseOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PurchaseOrderItemDto)
  lines!: PurchaseOrderItemDto[];
}
