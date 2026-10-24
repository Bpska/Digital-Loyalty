import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, IsUUID, Matches, ValidateNested } from 'class-validator';

export class GoodsReceiptItemDto {
  @ApiProperty()
  @IsUUID()
  variantId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  purchaseOrderLineId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  unitId?: string;

  @ApiProperty()
  @Matches(/^\d+(\.\d{1,4})?$/, { message: 'receivedQty must be a valid numeric quantity' })
  receivedQty!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^\d+(\.\d{1,4})?$/)
  freeQty?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^\d+(\.\d{1,4})?$/)
  unitCost?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^\d+(\.\d{1,2})?$/)
  mrp?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  batchNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  expiryDate?: string;
}

export class CreateGoodsReceiptDto {
  @ApiProperty()
  @IsUUID()
  supplierId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  purchaseOrderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty()
  @IsUUID()
  locationId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  grnNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierDocumentNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  receivedAt?: string;

  @ApiProperty({ type: [GoodsReceiptItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GoodsReceiptItemDto)
  lines!: GoodsReceiptItemDto[];
}
