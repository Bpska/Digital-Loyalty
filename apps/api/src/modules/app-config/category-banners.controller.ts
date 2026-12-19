import { Body, Controller, Get, Header, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsISO8601, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Public } from '../../common/auth/public.decorator';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { CategoryBannersService } from './category-banners.service';

class BannerSlideDto {
  @IsString()
  @MaxLength(240)
  imageUrl!: string;

  @IsString()
  @MaxLength(160)
  alt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  headline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  subtitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  ctaLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  ctaDestination?: string;

  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED', 'DISABLED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'DISABLED';

  @IsOptional()
  @IsISO8601()
  startAt?: string;

  @IsOptional()
  @IsISO8601()
  endAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;
}

class SaveBannersDto {
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => BannerSlideDto)
  slides!: BannerSlideDto[];
}

class UploadBannerDto {
  @IsString()
  image!: string;
}

@ApiTags('app')
@Controller('app')
export class CategoryBannersController {
  constructor(private readonly banners: CategoryBannersService) {}

  @Public()
  @Get('category-banners/:category')
  get(@Param('category') category: string) {
    return this.banners.get(category);
  }

  @Public()
  @Get('category-banner-images/:file')
  @Header('Cache-Control', 'public, max-age=86400')
  image(@Param('file') file: string) {
    return this.banners.starterImage(file);
  }
}

@ApiTags('super-admin')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('admin/category-banners')
export class AdminCategoryBannersController {
  constructor(private readonly banners: CategoryBannersService) {}

  @Get(':category')
  get(@Param('category') category: string) {
    return this.banners.getAdmin(category);
  }

  @Put(':category')
  save(@Param('category') category: string, @Body() body: SaveBannersDto) {
    return this.banners.save(category, body.slides);
  }

  @Post('images')
  upload(@Body() body: UploadBannerDto) {
    return this.banners.upload(body.image);
  }
}
