import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { AdminService } from './admin.service';
import { BusinessStatus } from '@prisma/client';

@ApiTags('super-admin')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Platform Executive KPIs from real database' })
  getStats() {
    return this.admin.getStats();
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Platform growth and industry distribution' })
  getAnalytics(@Query('timeframe') timeframe?: string) {
    return this.admin.getAnalytics(timeframe);
  }

  @Get('businesses')
  @ApiOperation({ summary: 'List real businesses with pagination and search' })
  getBusinesses(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.admin.getBusinesses({ page, limit, search, status });
  }

  @Patch('businesses/:id/status')
  @ApiOperation({ summary: 'Update business tenant status' })
  updateBusinessStatus(
    @Param('id') id: string,
    @Body() body: { status: BusinessStatus; reason?: string },
  ) {
    return this.admin.updateBusinessStatus(id, body.status, body.reason);
  }

  @Post('businesses')
  @ApiOperation({ summary: 'Provision new commercial tenant' })
  createBusiness(@Body() body: { name: string; category?: string; email?: string; phone?: string; address?: string }) {
    return this.admin.createBusiness(body);
  }

  @Get('users')
  @ApiOperation({ summary: 'List real users from database' })
  getUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return this.admin.getUsers({ page, limit, search, role });
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Update user account active state' })
  updateUserStatus(
    @Param('id') id: string,
    @Body() body: { isActive: boolean; reason?: string },
  ) {
    return this.admin.updateUserStatus(id, body.isActive, body.reason);
  }

  @Get('subscriptions/plans')
  @ApiOperation({ summary: 'List real billing plans from database' })
  getPlans() {
    return this.admin.getPlans();
  }

  @Post('subscriptions/plans')
  @ApiOperation({ summary: 'Create new billing plan' })
  createPlan(@Body() body: { name: string; priceMonthly: number; tier?: string; features?: any }) {
    return this.admin.createPlan(body);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'List active business subscriptions' })
  getSubscriptions() {
    return this.admin.getSubscriptions();
  }

  @Get('transactions')
  @ApiOperation({ summary: 'List real financial transactions from database' })
  getTransactions(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getTransactions({ page, limit });
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'List real immutable audit logs' })
  getAuditLogs(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
  ) {
    return this.admin.getAuditLogs({ page, limit, action });
  }
}
