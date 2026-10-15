import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, Matches } from 'class-validator';
export class OpenCashDrawerDto { @ApiProperty() @IsUUID() terminalId!: string; @ApiProperty() @Matches(/^\d+(\.\d{1,2})?$/) openingFloat!: string; }
export class CloseCashDrawerDto { @ApiProperty() @Matches(/^\d+(\.\d{1,2})?$/) countedCash!: string; }
