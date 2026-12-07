import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNumber, Max, Min } from 'class-validator';
import { SetupTaxDto } from './complete-setup.dto';

export class BusinessTaxDto extends SetupTaxDto {
  @ApiProperty({ description: 'Default GST percentage for services', example: 18 })
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(100)
  defaultGstRate!: number;

  @ApiProperty({ description: 'Whether entered service prices already include GST' })
  @IsBoolean()
  priceIncludesTax!: boolean;
}
