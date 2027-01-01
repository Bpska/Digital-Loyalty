import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, Length, Matches, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { MenuNutritionDto } from './menu-nutrition.dto';

// Stored with the existing variant attributes, without a separate menu catalogue.
export class MenuDetailsDto {
  @IsOptional() @ValidateNested() @Type(() => MenuNutritionDto) nutrition?: MenuNutritionDto;
  @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) sellingPrice?: string;
  @IsOptional() @Matches(/^\d+(\.\d{1,2})?$/) discountedPrice?: string;
  @IsOptional() @IsString() @Length(0, 2000) description?: string;
  @IsOptional() @IsString() @Length(0, 1500000) image?: string;
  // Extra photos beside the main one: six in total.
  @IsOptional() @IsArray() @ArrayMaxSize(5) @IsString({ each: true }) @MaxLength(1500000, { each: true }) gallery?: string[];
  @IsOptional() @IsBoolean() isHighlight?: boolean;
  @IsOptional() @IsString() @Length(0, 80) itemType?: string;
  @IsOptional() @IsString() @Length(0, 80) servingSize?: string;
  @IsOptional() @IsIn(['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Contains Egg']) foodPreference?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) ingredients?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) customizations?: string[];
  @IsOptional() @IsArray() @IsIn(['Dine-in', 'Takeaway', 'Online Ordering'], { each: true }) availableChannels?: string[];
  @IsOptional() @IsBoolean() isAvailable?: boolean;
  @IsOptional() @IsBoolean() available?: boolean;
  @IsOptional() @IsString() @Length(0, 40) status?: string;
}

export class MenuHighlightDto {
  @IsBoolean() highlight!: boolean;
}
