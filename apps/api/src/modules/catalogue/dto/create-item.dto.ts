import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ItemKind } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString, IsUUID, Length, Matches, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { MenuDetailsDto } from './menu-details.dto';

export class CreateItemDto {
  @IsOptional() @ValidateNested() @Type(() => MenuDetailsDto) menuDetails?: MenuDetailsDto;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @ApiProperty() @IsString() @Length(1, 200) name!: string;
  @ApiProperty({ enum: ItemKind }) @IsEnum(ItemKind) kind!: ItemKind;
  @ApiProperty() @IsUUID() baseUnitId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() taxRateId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 80) sku?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 80) barcode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 16) hsnSac?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) mrp?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) sellingPrice?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() priceIncludesTax?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() tracksStock?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() sellsByWeight?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isVeg?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsUUID() kitchenStationId?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requiresPrescription?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 16) drugSchedule?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() tracksBatches?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() tracksExpiry?: boolean;
  // Opening stock initialization
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,4})?$/) openingStock?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() locationId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 80) batchNo?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() expiryDate?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) purchaseRate?: string;
}
