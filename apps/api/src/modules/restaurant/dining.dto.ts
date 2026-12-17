import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min, ValidateNested } from 'class-validator';

export class DiningTableQuery {
  @IsUUID() businessId!: string;
  @IsOptional() @IsUUID() branchId?: string;
  @IsOptional() @IsUUID() tableId?: string;
  @IsOptional() @IsString() @Length(1, 40) table?: string;
}
export class DiningLine {
  @IsUUID() variantId!: string;
  @IsInt() @Min(1) @Max(99) quantity!: number;
  @IsOptional() @IsString() @Length(0, 500) note?: string;
}
export class QuoteDiningAddition {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100)
  @ValidateNested({ each: true }) @Type(() => DiningLine) items!: DiningLine[];
}
export class ConfirmDiningAddition extends QuoteDiningAddition {
  @IsString() @Length(64, 64) quoteHash!: string;
}
export class SubmitDiningOrder {
  @IsUUID() businessId!: string;
  @IsUUID() branchId!: string;
  @IsOptional() @IsUUID() tableId?: string;
  @IsOptional() @IsString() @Length(1, 40) table?: string;
  @IsOptional() @IsString() @Length(0, 120) customerName?: string;
  @IsOptional() @IsString() @Length(0, 32) customerPhone?: string;
  @IsOptional() @IsString() @Length(0, 500) notes?: string;
  @IsOptional() @IsString() @Length(1, 64) couponCode?: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100)
  @ValidateNested({ each: true }) @Type(() => DiningLine) items!: DiningLine[];
}
