import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString } from 'class-validator';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { AuthPrincipal } from '../../common/http/request-context';
import { BranchesService } from './branches.service';
import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';

class UploadBranchMediaDto {
  @IsString()
  dataUrl!: string;
  @IsOptional()
  @IsIn(['cafe-photo'])
  purpose?: 'cafe-photo';
}

class UpdateBranchHighlightsDto {
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  urls!: string[];

  @IsOptional()
  @IsIn(['add', 'remove', 'toggle'])
  action?: 'add' | 'remove' | 'toggle';

  @IsOptional()
  @IsString()
  branchId?: string;
}

@ApiTags('branches')
@ApiBearerAuth()
@Controller('branches')
export class BranchesController {
  constructor(private readonly branches: BranchesService) {}

  @Post('upload-media')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Upload an image or video data URL for branch profile/highlights' })
  uploadMedia(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: UploadBranchMediaDto) {
    return this.branches.uploadMedia(this.business(principal), dto.dataUrl, dto.purpose);
  }

  @Get('highlights')
  @ApiOperation({ summary: 'Get highlight photo URLs for the business storefront' })
  getHighlights(@CurrentPrincipal() principal: AuthPrincipal, @Query('branchId') branchId?: string) {
    return this.branches.getHighlights(this.business(principal), branchId);
  }

  @Post('highlights')
  @RequirePermission('settings:manage')
  @ApiOperation({ summary: 'Add, remove, or toggle photos in branch storefront highlights' })
  updateHighlights(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: UpdateBranchHighlightsDto) {
    return this.branches.updateHighlights(this.business(principal), dto);
  }

  @Get()
  @ApiOperation({ summary: 'List branches for the authenticated business' })
  listCurrent(@CurrentPrincipal() principal: AuthPrincipal) {
    return this.branches.list(this.business(principal));
  }

  @Get('business/:businessId')
  @ApiOperation({ summary: 'List branches for the authenticated business' })
  list(@CurrentPrincipal() principal: AuthPrincipal, @Param('businessId') businessId: string) {
    return this.branches.list(this.business(principal, businessId));
  }

  @Get(':branchId')
  get(@CurrentPrincipal() principal: AuthPrincipal, @Param('branchId', new ParseUUIDPipe()) branchId: string) {
    return this.branches.get(this.business(principal), branchId);
  }

  @Post()
  @RequirePermission('settings:manage')
  create(@CurrentPrincipal() principal: AuthPrincipal, @Body() dto: CreateBranchDto) {
    return this.branches.create(this.business(principal), dto);
  }

  @Patch(':branchId')
  @RequirePermission('settings:manage')
  update(@CurrentPrincipal() principal: AuthPrincipal, @Param('branchId', new ParseUUIDPipe()) branchId: string, @Body() dto: UpdateBranchDto) {
    return this.branches.update(this.business(principal), branchId, dto);
  }

  @Delete(':branchId')
  @HttpCode(204)
  @RequirePermission('settings:manage')
  remove(@CurrentPrincipal() principal: AuthPrincipal, @Param('branchId', new ParseUUIDPipe()) branchId: string): Promise<void> {
    return this.branches.remove(this.business(principal), branchId);
  }

  private business(principal: AuthPrincipal, requested?: string): string {
    if (!principal.businessId || (requested !== undefined && requested !== principal.businessId)) {
      throw new DomainException(ErrorCode.AUTH_FORBIDDEN, 'Authenticated business does not match requested business', HttpStatus.FORBIDDEN);
    }
    return principal.businessId;
  }
}
