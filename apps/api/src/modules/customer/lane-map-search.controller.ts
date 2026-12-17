import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsDefined, IsIn, IsNumber, IsObject, IsOptional,
  IsString, Matches, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { Body, Controller, Header, HttpCode, Post } from '@nestjs/common';
import { Public } from '../../common/auth/public.decorator';
import { LaneMapSearchService } from './lane-map-search.service';
import type { LaneMapSearchResponse } from './lane-map-search.service';
import type { SearchKind } from './lane-map-area';

export const laneMapCategories = [
  'cafe', 'restaurant', 'stay', 'salon', 'clinic', 'pharmacy', 'grocery', 'ride', 'retail',
];

class MapPointDto {
  @IsNumber() @Min(-90) @Max(90) latitude!: number;
  @IsNumber() @Min(-180) @Max(180) longitude!: number;
}

class MapBoundsDto {
  @IsNumber() @Min(-90) @Max(90) south!: number;
  @IsNumber() @Min(-90) @Max(90) north!: number;
  @IsNumber() @Min(-180) @Max(180) west!: number;
  @IsNumber() @Min(-180) @Max(180) east!: number;
}

export class LaneMapSearchDto {
  @IsIn(['viewport', 'discovery', 'street-expansion']) kind!: SearchKind;
  @IsDefined() @IsObject() @ValidateNested() @Type(() => MapPointDto) center!: MapPointDto;
  @IsNumber() @Min(0) @Max(24) zoom!: number;
  @IsOptional() @IsObject() @ValidateNested() @Type(() => MapBoundsDto) bounds?: MapBoundsDto;
  @IsOptional() @IsArray() @ArrayMinSize(3) @ArrayMaxSize(8)
  @ValidateNested({ each: true }) @Type(() => MapPointDto) footprint?: MapPointDto[];
  @IsOptional() @IsArray() @ArrayMaxSize(9) @IsIn(laneMapCategories, { each: true })
  categories?: string[];
  @IsOptional() @IsString() @MaxLength(100) keyword?: string;
  @IsOptional() @Matches(/^[0-9a-f]{24}:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/)
  cursor?: string;
}

@Controller('customer/lane-maps')
export class LaneMapSearchController {
  constructor(private readonly searchService: LaneMapSearchService) {}

  @Public()
  @Post('search')
  @Header('Cache-Control', 'private, no-store')
  @HttpCode(200)
  search(@Body() request: LaneMapSearchDto): Promise<LaneMapSearchResponse> {
    return this.searchService.search(request);
  }
}
