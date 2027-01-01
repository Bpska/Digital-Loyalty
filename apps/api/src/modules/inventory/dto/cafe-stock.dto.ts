import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsNumber, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import type { CafeUnit } from '../cafe-stock';

const UNITS: CafeUnit[] = ['G', 'KG', 'ML', 'L', 'PCS'];
const MAX = 10_000_000;

class BranchScopedDto {
  @IsOptional() @IsUUID() branchId?: string;
}

export class CreateMaterialDto extends BranchScopedDto {
  @IsString() @Length(1, 120) name!: string;
  @IsIn(UNITS) unit!: CafeUnit;
  @IsOptional() @IsNumber() @Min(0) @Max(MAX) openingQty?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(MAX) minQty?: number;
  /** Vendor the opening quantity was bought from. */
  @IsOptional() @IsUUID() supplierId?: string;
  /** Total amount paid for the opening quantity. */
  @IsOptional() @IsNumber() @Min(0) @Max(MAX) totalCost?: number;
}

export class UpdateMaterialDto extends BranchScopedDto {
  @IsOptional() @IsString() @Length(1, 120) name?: string;
  /** Minimum level in the material's base unit. */
  @IsOptional() @IsNumber() @Min(0) @Max(MAX) minQty?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class StockEntryDto extends BranchScopedDto {
  @IsUUID() requestId!: string;
  @IsIn(['PURCHASE', 'WASTAGE']) type!: 'PURCHASE' | 'WASTAGE';
  @IsNumber() @Min(0.001) @Max(MAX) quantity!: number;
  @IsIn(UNITS) unit!: CafeUnit;
  @IsOptional() @IsNumber() @Min(0) @Max(MAX) totalCost?: number;
  @IsOptional() @IsUUID() supplierId?: string;
}

class RecipeLineDto {
  @IsUUID() materialId!: string;
  @IsNumber() @Min(0.001) @Max(MAX) quantity!: number;
  @IsIn(UNITS) unit!: CafeUnit;
}

export class RecipeDto {
  @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => RecipeLineDto) lines!: RecipeLineDto[];
}

class CountLineDto {
  @IsUUID() materialId!: string;
  @IsNumber() @Min(0) @Max(MAX) counted!: number;
  @IsIn(UNITS) unit!: CafeUnit;
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}

export class CountDto extends BranchScopedDto {
  @IsUUID() requestId!: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(500) @ValidateNested({ each: true }) @Type(() => CountLineDto) lines!: CountLineDto[];
}
