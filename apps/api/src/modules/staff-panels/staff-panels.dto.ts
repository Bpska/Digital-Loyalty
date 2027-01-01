import { IsUUID, Matches } from 'class-validator';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class SaveStaffPanelDto {
  @IsString() @MinLength(2) @MaxLength(120) panelName!: string;
  @IsString() @MinLength(2) @MaxLength(160) staffName!: string;
  @IsEmail() @MaxLength(320) email!: string;
  @IsOptional() @IsString() @MinLength(8) @MaxLength(128) password?: string;
  @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @IsOptional() @IsString() @MaxLength(80) staffRecordId?: string;
  @IsIn(['CASHIER', 'MANAGER', 'RECEPTIONIST', 'STYLIST', 'THERAPIST', 'ACCOUNTANT', 'STAFF', 'KITCHEN', 'BARISTA', 'CHEF', 'WAITER', 'STORE_KEEPER', 'HR', 'HOUSEKEEPING', 'CONCIERGE', 'MAINTENANCE']) roleTag!: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @ArrayUnique() @IsString({ each: true }) allowedItems!: string[];
}

export class MakeAdminDto {
  @IsUUID() challengeId!: string;
  @Matches(/^\d{6}$/) code!: string;
}
