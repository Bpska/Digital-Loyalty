import { Type, Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsNumber, IsString, Length, Max, Min, ValidateIf, ValidateNested } from 'class-validator';
import { NUTRIENTS, NUTRITION_BASES } from '../menu-nutrition';

export class NutrientDto {
  @IsIn(Object.keys(NUTRIENTS)) key!: string;
  @IsNumber({ maxDecimalPlaces: 4, allowInfinity: false, allowNaN: false }) @Min(0) @Max(10000000) amount!: number;
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value) @IsString() @Length(1, 16) unit!: string;
  @ValidateIf(value => ['vitamins', 'minerals'].includes(value.key) || value.name !== undefined)
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value) @IsString() @Length(1, 60) name?: string;
}
export class MenuNutritionDto {
  @IsIn(NUTRITION_BASES) basis!: string;
  @IsArray() @ArrayMaxSize(40)
  @ArrayUnique((entry: NutrientDto) => `${entry.key}:${['vitamins', 'minerals'].includes(entry.key) ? entry.name?.trim().toLowerCase() : ''}`)
  @ValidateNested({ each: true }) @Type(() => NutrientDto) nutrients!: NutrientDto[];
}
