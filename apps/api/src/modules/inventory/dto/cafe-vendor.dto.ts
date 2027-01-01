import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';

const GSTIN = /^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]$/;

class VendorFields {
  @IsOptional() @IsString() @Matches(/^$|^[6-9]\d{9}$/, { message: 'Enter a 10-digit mobile number' }) phone?: string;
  @ValidateIf((dto: VendorFields) => Boolean(dto.gstin)) @Matches(GSTIN, { message: 'Enter a valid 15-character GSTIN' }) gstin?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsString() @MaxLength(200) supplies?: string;
}

export class VendorDto extends VendorFields {
  @IsString() @Length(2, 180) name!: string;
}

export class UpdateVendorDto extends VendorFields {
  @IsOptional() @IsString() @Length(2, 180) name?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class VendorPaymentDto {
  @IsUUID() requestId!: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(10_000_000) amount!: number;
  @IsIn(['CASH', 'UPI', 'OTHER']) method!: 'CASH' | 'UPI' | 'OTHER';
  @IsOptional() @IsString() @MaxLength(160) reference?: string;
}
