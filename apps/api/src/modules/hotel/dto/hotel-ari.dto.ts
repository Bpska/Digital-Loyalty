import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsDateString, IsInt, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class AriCalendarQueryDto {
  @ApiProperty() @IsDateString() from!: string;
  @ApiProperty() @IsDateString() to!: string;
}

export class GenerateAriDto {
  @ApiPropertyOptional({ default: 400 }) @IsOptional() @IsInt() @Min(1) @Max(400) days?: number;
}

export class BulkUpdateAriDto {
  @ApiProperty() @IsDateString() from!: string;
  @ApiProperty() @IsDateString() to!: string;
  @ApiProperty({ type: [String] }) @IsArray() @IsUUID('4', { each: true }) roomTypeIds!: string[];
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsUUID('4', { each: true }) ratePlanIds?: string[];
  @ApiPropertyOptional({ type: [Number], description: 'ISO weekdays: Monday=1, Sunday=7' }) @IsOptional() @IsArray() @IsInt({ each: true }) @Min(1, { each: true }) @Max(7, { each: true }) weekdays?: number[];
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) total?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) blocked?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) outOfOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() inventoryStopSell?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) basePrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) extraAdultPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) extraChildPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) singleOccupancyPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) minStay?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) maxStay?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() closedToArrival?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() closedToDeparture?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() restrictionStopSell?: boolean;
}
