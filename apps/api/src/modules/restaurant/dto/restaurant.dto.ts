import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsInt, IsIn, IsOptional, IsString, IsUUID, Length, Max, Min, ValidateNested } from 'class-validator';

class RestaurantTableDto {
  @ApiProperty() @IsString() @Length(1,40) code!: string;
  @ApiProperty() @IsString() @Length(1,100) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,100) area?: string;
  @ApiProperty() @IsInt() @Min(1) @Max(50) capacity!: number;
}

export class ProvisionRestaurantDto {
  @ApiProperty() @IsUUID() branchId!: string;
  @ApiProperty({ type:[String] }) @IsArray() @ArrayMinSize(1) @IsString({ each:true }) stations!: string[];
  @ApiProperty({ type:[RestaurantTableDto] }) @IsArray() @ValidateNested({ each:true }) @Type(() => RestaurantTableDto) tables!: RestaurantTableDto[];
}

export class OpenTableDto {
  @ApiProperty() @IsInt() @Min(1) @Max(100) guestCount!: number;
}

export class CreateTableDto {
  @ApiProperty() @IsString() @Length(1, 100) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 40) code?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(100) capacity?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 100) area?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() branchId?: string;
}

export class UpdateTableDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 100) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 40) code?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(100) capacity?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 100) area?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'OUT_OF_SERVICE', 'CLEANING']) status?: string;
}

export class UpdateTableStatusDto {
  @ApiProperty() @IsIn(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'OUT_OF_SERVICE', 'CLEANING']) status!: string;
}

class RestaurantOrderLineDto {
  @ApiProperty() @IsUUID() variantId!: string;
  @ApiProperty() @IsUUID() unitId!: string;
  @ApiProperty() @IsString() quantity!: string;
  @ApiPropertyOptional({ type:[String] }) @IsOptional() @IsArray() @IsUUID('4',{ each:true }) modifierIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,500) note?: string;
}

export class CreateRestaurantOrderDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) couponCode?: string;
  @ApiProperty() @IsUUID() branchId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() terminalId?: string;
  @ApiProperty() @IsUUID() tableSessionId!: string;
  @ApiProperty() @IsString() @Length(2,2) placeOfSupply!: string;
  @ApiProperty({ type:[RestaurantOrderLineDto] }) @IsArray() @ArrayMinSize(1) @ValidateNested({ each:true }) @Type(() => RestaurantOrderLineDto) lines!: RestaurantOrderLineDto[];
}

export class UpdateKitchenStatusDto {
  @ApiProperty() @IsIn(['ACCEPTED', 'PREPARING', 'READY', 'SERVED', 'CANCELLED']) status!: 'ACCEPTED'|'PREPARING'|'READY'|'SERVED'|'CANCELLED';
}
