import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { Public } from '../../common/auth/public.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { RequirePlatformPermission } from '../../common/auth/require-platform-permission.decorator';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import type { AuthPrincipal, ContextualRequest } from '../../common/http/request-context';
import {
  BulkSwitchTemplateDto,
  RejectSwitchDto,
  SwitchCategoryQueryDto,
  ToggleSwitchAutoApproveDto,
  UpdateProductSwitchDto,
} from './product-switch.dto';
import { ProductSwitchService } from './product-switch.service';

@ApiTags('product-switch')
@Controller('products')
export class PublicProductSwitchController {
  constructor(private readonly service: ProductSwitchService) {}

  @Public()
  @Get(':id/switch')
  getProductSwitch(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getProductSwitch(id);
  }
}

@ApiTags('product-switch')
@Controller('categories')
export class PublicCategorySwitchController {
  constructor(private readonly service: ProductSwitchService) {}

  @Public()
  @Get(':id/switch-items')
  getCategorySwitchItems(
    @Param('id') categoryId: string,
    @Query() query: SwitchCategoryQueryDto,
  ) {
    if (
      categoryId.toLowerCase() !== 'all' &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId)
    ) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        'Category id must be a UUID or "all"',
        HttpStatus.BAD_REQUEST,
      );
    }
    return this.service.getCategorySwitchItems(categoryId, query.page, query.pageSize);
  }
}

@ApiTags('business-admin-switch')
@ApiBearerAuth()
@Controller('admin/products')
export class BusinessAdminSwitchController {
  constructor(private readonly service: ProductSwitchService) {}

  private requireBusinessId(p: AuthPrincipal): string {
    if (!p.businessId) {
      throw new DomainException(
        ErrorCode.AUTH_FORBIDDEN,
        'Business scope required',
        HttpStatus.FORBIDDEN,
      );
    }
    return p.businessId;
  }

  @Put(':id/switch')
  @RequirePermission('catalogue:manage')
  updateProductSwitch(
    @CurrentPrincipal() p: AuthPrincipal,
    @Req() req: ContextualRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductSwitchDto,
  ) {
    return this.service.updateProductSwitch(
      this.requireBusinessId(p),
      p.userId,
      req.context?.requestId,
      id,
      dto,
    );
  }

  @Post('bulk-switch-template')
  @RequirePermission('catalogue:manage')
  bulkSwitchTemplate(
    @CurrentPrincipal() p: AuthPrincipal,
    @Req() req: ContextualRequest,
    @Body() dto: BulkSwitchTemplateDto,
  ) {
    return this.service.bulkSwitchTemplate(
      this.requireBusinessId(p),
      p.userId,
      req.context?.requestId,
      dto,
    );
  }
}

@ApiTags('super-admin-switch')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@RequirePlatformPermission('moderation:manage')
@Controller('super-admin')
export class SuperAdminSwitchController {
  constructor(private readonly service: ProductSwitchService) {}

  @Get('switch/pending')
  listPending() {
    return this.service.listPending();
  }

  @Post('switch/:id/approve')
  approve(
    @CurrentPrincipal() p: AuthPrincipal,
    @Req() req: ContextualRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.approve(p.userId, req.context?.requestId, id);
  }

  @Post('switch/:id/reject')
  reject(
    @CurrentPrincipal() p: AuthPrincipal,
    @Req() req: ContextualRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectSwitchDto,
  ) {
    return this.service.reject(p.userId, req.context?.requestId, id, dto.reason);
  }

  @Put('businesses/:id/switch-auto-approve')
  toggleAutoApprove(
    @CurrentPrincipal() p: AuthPrincipal,
    @Req() req: ContextualRequest,
    @Param('id', ParseUUIDPipe) businessId: string,
    @Body() dto: ToggleSwitchAutoApproveDto,
  ) {
    return this.service.toggleBusinessAutoApprove(
      p.userId,
      req.context?.requestId,
      businessId,
      dto.enabled,
    );
  }
}
