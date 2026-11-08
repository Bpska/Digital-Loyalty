import { ApiPropertyOptional } from '@nestjs/swagger';
import { ItemKind } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString, IsUUID, Length, Matches, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { MenuDetailsDto } from './menu-details.dto';

export class UpdateItemDto {
  @IsOptional() @ValidateNested() @Type(() => MenuDetailsDto) menuDetails?: MenuDetailsDto;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 200) name?: string;
  @ApiPropertyOptional({ enum: ItemKind }) @IsOptional() @IsEnum(ItemKind) kind?: ItemKind;
  @ApiPropertyOptional() @IsOptional() @IsUUID() baseUnitId?: string;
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
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}
