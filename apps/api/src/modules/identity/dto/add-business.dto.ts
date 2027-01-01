import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export const ADDABLE_CATEGORIES = ['CAFE', 'RESTRO_CAFE', 'HOTEL', 'SALON', 'KIRANA', 'PHARMACY'];

export class AddBusinessDto {
  @IsString() @Length(2, 200) businessName!: string;
  @IsIn(ADDABLE_CATEGORIES, { message: 'Choose the type of business' }) category!: string;
  @IsString() @MaxLength(100) planCode!: string;
  @IsOptional() @IsString() @MaxLength(240) address?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
  @IsOptional() @IsString() @MaxLength(100) state?: string;
  @IsOptional() @IsString() @MaxLength(12) postalCode?: string;
}
