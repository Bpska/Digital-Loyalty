import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StockMovementType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';

export class StockAdjustmentDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() locationId?: string;
  @ApiProperty() @IsUUID() variantId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() batchId?: string;
  @ApiProperty({ description: 'Positive or negative quantity adjustment' })
  @Matches(/^-?\d+(\.\d{1,4})?$/)
  qtyDelta!: string;
  @ApiPropertyOptional({ enum: StockMovementType, default: StockMovementType.ADJUSTMENT })
  @IsOptional()
  @IsEnum(StockMovementType)
  movementType?: StockMovementType;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 500) reason?: string;
}
