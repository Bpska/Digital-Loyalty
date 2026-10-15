import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength } from 'class-validator';

export class BulkImportItemsDto {
  @ApiProperty({
    description:
      'CSV text content. First row must be headers. ' +
      'Required columns: name, kind (PRODUCT|SERVICE|FOOD|MEDICINE). ' +
      'Optional: sku, barcode, hsnSac, mrp, sellingPrice, taxRate, category, unit, openingStock, batchNo, expiryDate',
    example:
      'name,kind,sku,barcode,mrp,sellingPrice,taxRate,category,unit\n' +
      'Paracetamol 500mg,MEDICINE,PARA500,8901234567890,12.50,10.00,5,Medicines,PCS',
  })
  @IsString()
  csvContent!: string;

  @ApiProperty({ description: 'ID of the stock location to credit opening stock to', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(36)
  defaultLocationId?: string;
}
