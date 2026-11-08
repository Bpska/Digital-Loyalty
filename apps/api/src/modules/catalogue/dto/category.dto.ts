import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Min, ValidateNested } from 'class-validator';

export class CategoryDetailsDto {
  @IsOptional() @IsString() @Length(0, 40) code?: string;
  @IsOptional() @IsString() @Length(0, 80) icon?: string;
  @IsOptional() @IsString() @Length(0, 1500000) image?: string;
  @IsOptional() @IsString() @Length(0, 2000) description?: string;
  @IsOptional() @IsInt() @Min(0) displayOrder?: number;
  @IsOptional() @IsArray() @IsIn(['Dine-in', 'Takeaway', 'Online Ordering'], { each: true }) availableChannels?: string[];
}
export class CategoryDto {
  @IsString() @Length(1, 120) name!: string;
  @IsOptional() @IsUUID() parentId?: string | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @ValidateNested() @Type(() => CategoryDetailsDto) details?: CategoryDetailsDto;
}
