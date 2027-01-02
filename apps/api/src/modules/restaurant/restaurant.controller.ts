import { ForbiddenException, Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../../common/auth/current-principal.decorator';
import { RequirePermission } from '../../common/auth/require-permission.decorator';
import { RequirePack } from '../../common/auth/require-pack.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateRestaurantOrderDto, CreateTableDto, OpenTableDto, ProvisionRestaurantDto, UpdateKitchenStatusDto, UpdateTableDto, UpdateTableStatusDto } from './dto/restaurant.dto';
import { listDeliveryApps } from './delivery-apps';
import { RestaurantService } from './restaurant.service';
import { BusinessWeeklyReportService } from '../reports/business-weekly-report.service';
import { AttachModifierGroupDto, CreateModifierGroupDto, MergeSessionDto, PreviewBillDto, BillDraftDto, SettleBillDto, TransferTableDto, UpsertRecipeDto, SaveDiningAreasDto, ShareTableDto, RefundBillDto, SoldOutDto, StampOfferDto, ExtendStampOfferDto } from './dto/restaurant-admin.dto';
import { CreateZReportDto } from './dto/restaurant-erp.dto';

/** Kitchen-only logins never receive prices or phone numbers. */
const seesMoney = (p: AuthPrincipal) => !p.staffPanel || p.staffPanel.allowedItems.some((id) => ['billing-items', 'billing-tables', 'billing-bill', 'billing-history', 'cafe-dashboard', 'tables-floor', 'waiter-floor'].includes(id));
const discountLimit = (p: AuthPrincipal) => {
  if (p.staffPanel) return p.staffPanel.allowedItems.includes('act-discount-high') ? 100 : p.staffPanel.allowedItems.includes('act-discount') ? 10 : 0;
  return ['CASHIER', 'STAFF', 'KITCHEN'].includes(p.membershipRole ?? '') ? 10 : 100;
};
/** Giving money back is for the owner, a manager, or a login the owner has ticked for it. */
const canRefund = (p: AuthPrincipal) => (p.staffPanel ? p.staffPanel.allowedItems.includes('act-refund') : ['OWNER', 'ADMIN', 'MANAGER'].includes(p.membershipRole ?? ''));
const canCancelCooking = (p: AuthPrincipal) => (p.staffPanel ? p.staffPanel.allowedItems.includes('act-cancel-cooking') : !['CASHIER', 'STAFF'].includes(p.membershipRole ?? ''));

@ApiTags('business-restaurant')
@ApiBearerAuth()
@RequirePack('RESTAURANT', 'CAFE')
@Controller('business/restaurant')
export class RestaurantController {
  constructor(private readonly service: RestaurantService, private readonly weeklyReports: BusinessWeeklyReportService) {}

  @Get('weekly-report')
  @RequirePermission('settings:manage')
  weeklyReport(@CurrentPrincipal() p: AuthPrincipal, @Query('date') date?: string) {
    return this.weeklyReports.get(p.businessId!, 'CAFE', date);
  }

  @Post('setup')
  @RequirePack()
  @RequirePermission('settings:manage')
  provision(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: ProvisionRestaurantDto) {
    return this.service.provision(p.businessId!, dto);
  }

  @Get('setup')
  @RequirePermission('orders:read')
  setup(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) {
    return this.service.setup(p.businessId!, branchId);
  }

  @Get('dashboard')
  @RequirePermission('billing:read')
  dashboard(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string, @Query('date') date?: string, @Query('scope') scope?: string) {
    return this.service.getDashboardAnalytics(p.businessId!, branchId, date, scope);
  }

  @Get('tables')
  @RequirePermission('orders:read')
  listTables(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) {
    return this.service.listTables(p.businessId!, branchId).then((tables) => (seesMoney(p) ? tables : tables.map((table) => ({ ...table, activeOrder: null }))));
  }

  @Get('finance')
  @RequirePermission('orders:read')
  finance(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string, @Query('start') start?: string, @Query('end') end?: string, @Query('compareStart') compareStart?: string, @Query('compareEnd') compareEnd?: string) {
    return this.service.getFinanceAnalytics(p.businessId!, branchId, start, end, compareStart, compareEnd);
  }

  @Get('menu-stock')
  menuStock(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.menuStock(p.businessId!);
  }

  @Put('menu-stock/:itemId')
  setSoldOut(@CurrentPrincipal() p: AuthPrincipal, @Param('itemId', new ParseUUIDPipe()) id: string, @Body() dto: SoldOutDto) {
    return this.service.setSoldOut(p.businessId!, id, dto.soldOut);
  }

  @Get('tables/areas')
  @RequirePermission('orders:read')
  diningAreas(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) {
    return this.service.diningAreas(p.businessId!, branchId);
  }

  @Put('tables/areas')
  @RequirePermission('orders:update')
  saveDiningAreas(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: SaveDiningAreasDto) {
    return this.service.saveDiningAreas(p.businessId!, dto.areas, dto.branchId);
  }

  @Post('tables')
  @RequirePermission('orders:update')
  createTable(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateTableDto) {
    return this.service.createTable(p.businessId!, dto);
  }

  @Patch('tables/:tableId/status')
  @RequirePermission('orders:update')
  updateTableStatus(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('tableId', new ParseUUIDPipe()) tableId: string,
    @Body() dto: UpdateTableStatusDto,
  ) {
    return this.service.updateTableStatus(p.businessId!, tableId, dto.status);
  }

  @Patch('tables/:tableId')
  @RequirePermission('orders:update')
  updateTable(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('tableId', new ParseUUIDPipe()) tableId: string,
    @Body() dto: UpdateTableDto,
  ) {
    return this.service.updateTable(p.businessId!, tableId, dto);
  }

  @Delete('tables/:tableId')
  @RequirePermission('orders:update')
  deleteTable(@CurrentPrincipal() p: AuthPrincipal, @Param('tableId', new ParseUUIDPipe()) tableId: string) {
    return this.service.deleteTable(p.businessId!, tableId);
  }

  @Get('tables/:tableId/qr')
  @RequirePermission('orders:read')
  getTableQr(@CurrentPrincipal() p: AuthPrincipal, @Param('tableId', new ParseUUIDPipe()) tableId: string) {
    return this.service.getTableQr(p.businessId!, tableId);
  }

  @Post('tables/:tableId/open')
  @RequirePermission('orders:update')
  open(@CurrentPrincipal() p: AuthPrincipal, @Param('tableId', new ParseUUIDPipe()) tableId: string, @Body() dto: OpenTableDto) {
    return this.service.openTable(p.businessId!, p.userId, tableId, dto);
  }

  @Post('tables/:tableId/share')
  share(@CurrentPrincipal() p: AuthPrincipal, @Param('tableId', new ParseUUIDPipe()) tableId: string, @Body() dto: ShareTableDto) {
    return this.service.shareTable(p.businessId!, p.userId, tableId, dto.seated, dto.joining);
  }

  @Post('sessions/:sessionId/close')
  @RequirePermission('orders:update')
  close(@CurrentPrincipal() p: AuthPrincipal, @Param('sessionId', new ParseUUIDPipe()) sessionId: string) {
    return this.service.closeTable(p.businessId!, p.userId, sessionId);
  }

  @Get('loyalty/customer')
  @RequirePermission('billing:read')
  loyaltyCustomer(@CurrentPrincipal() p: AuthPrincipal, @Query('phone') phone: string) {
    return this.service.customerAtCheckout(p.businessId!, phone);
  }

  @Get('loyalty/summary')
  @RequirePermission('reports:view')
  loyaltySummary(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.loyaltySummary(p.businessId!);
  }

  @Get('stamp-offers')
  @RequirePermission('billing:read')
  stampOffers(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.stampOffers(p.businessId!);
  }

  @Post('stamp-offers')
  @RequirePermission('catalogue:manage')
  createStampOffer(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: StampOfferDto) {
    return this.service.createStampOffer(p.businessId!, dto);
  }

  @Put('stamp-offers/:id/extend')
  @RequirePermission('catalogue:manage')
  extendStampOffer(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string, @Body() dto: ExtendStampOfferDto) {
    return this.service.extendStampOffer(p.businessId!, id, dto.endsAt);
  }

  @Post('stamp-offers/:id/close')
  @RequirePermission('catalogue:manage')
  closeStampOffer(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.closeStampOffer(p.businessId!, id);
  }

  @Get('delivery-apps')
  @RequirePermission('billing:create')
  deliveryApps() {
    return listDeliveryApps().map((name) => ({ name }));
  }

  @Post('bills/preview')
  @RequirePermission('billing:create')
  previewBill(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: PreviewBillDto) {
    return this.service.previewBill(p.businessId!, dto, discountLimit(p));
  }

  @Post('bills/settle')
  @RequirePermission('billing:create')
  settleBill(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string | undefined, @Body() dto: SettleBillDto) {
    return this.service.settleBill(p.businessId!, p.userId, dto, key, discountLimit(p));
  }

  @Get('bills')
  @RequirePermission('billing:read')
  listBills(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) {
    return this.service.listBills(p.businessId!, branchId, canRefund(p));
  }

  @Get('bills/drafts')
  @RequirePermission('billing:create')
  billDrafts(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.billDrafts(p.businessId!);
  }

  @Put('bills/drafts/:checkoutId')
  @RequirePermission('billing:create')
  saveBillDraft(@CurrentPrincipal() p: AuthPrincipal, @Param('checkoutId') checkoutId: string, @Body() dto: BillDraftDto) {
    return this.service.saveBillDraft(p.businessId!, checkoutId, dto);
  }

  @Delete('bills/drafts/:checkoutId')
  @RequirePermission('billing:create')
  removeBillDraft(@CurrentPrincipal() p: AuthPrincipal, @Param('checkoutId') checkoutId: string) {
    return this.service.removeBillDraft(p.businessId!, checkoutId);
  }

  @Post('bills/:documentId/refund')
  refund(@CurrentPrincipal() p: AuthPrincipal, @Param('documentId', new ParseUUIDPipe()) id: string, @Body() dto: RefundBillDto) {
    if (!canRefund(p)) throw new ForbiddenException('Only the owner or a manager can refund a bill.');
    return this.service.refundBill(p.businessId!, p.userId, id, dto.reason.trim());
  }

  @Post('orders')
  @RequirePermission('orders:update')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  order(@CurrentPrincipal() p: AuthPrincipal, @Headers('idempotency-key') key: string, @Body() dto: CreateRestaurantOrderDto) {
    return this.service.createOrder(p.businessId!, p.userId, key, dto);
  }

  @Post('orders/:documentId/kot')
  @RequirePermission('orders:update')
  kot(@CurrentPrincipal() p: AuthPrincipal, @Param('documentId', new ParseUUIDPipe()) id: string) {
    return this.service.sendToKitchen(p.businessId!, p.userId, id);
  }

  @Post('tables/:tableId/bill-request')
  @RequirePermission('orders:read')
  billRequest(@CurrentPrincipal() p: AuthPrincipal, @Param('tableId', new ParseUUIDPipe()) tableId: string) {
    return this.service.requestBill(p.businessId!, p.userId, tableId);
  }

  @Get('kitchen')
  @RequirePermission('orders:read')
  kitchen(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string, @Query('includeCompleted') includeCompleted?: string) {
    return this.service.kitchen(p.businessId!, branchId || '', includeCompleted === 'true').then((tickets) => (seesMoney(p) ? tickets : tickets.map(({ total: _total, customerPhone: _phone, ...ticket }) => ticket)));
  }

  @Post('kitchen/:ticketId/status')
  @RequirePermission('orders:update')
  status(@CurrentPrincipal() p: AuthPrincipal, @Param('ticketId', new ParseUUIDPipe()) id: string, @Body() dto: UpdateKitchenStatusDto) {
    return this.service.updateTicket(p.businessId!, id, dto, canCancelCooking(p));
  }

  @Post('modifier-groups')
  @RequirePermission('catalogue:manage')
  modifierGroup(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateModifierGroupDto) {
    return this.service.createModifierGroup(p.businessId!, dto);
  }

  @Post('items/:itemId/modifier-groups')
  @RequirePermission('catalogue:manage')
  attachGroup(@CurrentPrincipal() p: AuthPrincipal, @Param('itemId', new ParseUUIDPipe()) itemId: string, @Body() dto: AttachModifierGroupDto) {
    return this.service.attachModifierGroup(p.businessId!, itemId, dto);
  }

  @Get('recipes')
  @RequirePermission('catalogue:manage')
  recipes(@CurrentPrincipal() p: AuthPrincipal) {
    return this.service.getRecipes(p.businessId!);
  }

  @Post('recipes')
  @RequirePermission('catalogue:manage')
  recipe(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: UpsertRecipeDto) {
    return this.service.upsertRecipe(p.businessId!, dto);
  }

  @Post('sessions/:sessionId/transfer')
  @RequirePermission('orders:update')
  transfer(@CurrentPrincipal() p: AuthPrincipal, @Param('sessionId', new ParseUUIDPipe()) sessionId: string, @Body() dto: TransferTableDto) {
    return this.service.transferTable(p.businessId!, sessionId, dto);
  }

  @Post('sessions/:sessionId/merge')
  @RequirePermission('orders:update')
  merge(@CurrentPrincipal() p: AuthPrincipal, @Param('sessionId', new ParseUUIDPipe()) sessionId: string, @Body() dto: MergeSessionDto) {
    return this.service.mergeSession(p.businessId!, sessionId, dto);
  }

  @Post('tables/:tableId/move')
  @RequirePermission('orders:update')
  moveTableOrder(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('tableId', new ParseUUIDPipe()) tableId: string,
    @Body() dto: TransferTableDto,
  ) {
    return this.service.moveTableOrder(p.businessId!, tableId, dto.targetTableId);
  }

  @Post('tables/:tableId/merge')
  @RequirePermission('orders:update')
  mergeTableOrders(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param('tableId', new ParseUUIDPipe()) tableId: string,
    @Body() dto: TransferTableDto,
  ) {
    return this.service.mergeTableOrders(p.businessId!, tableId, dto.targetTableId);
  }

  // ── ERP Integration, Outbox & Z-Report Endpoints ─────────────────────────
  @Get('erp/outbox')
  @RequirePermission('orders:read')
  erpOutbox(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) {
    return this.service.getErpOutbox(p.businessId!, branchId);
  }

  @Post('erp/outbox/:id/retry')
  @RequirePermission('settings:manage')
  retryOutbox(@CurrentPrincipal() p: AuthPrincipal, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.retryErpOutbox(p.businessId!, id);
  }

  @Get('erp/gl-summary')
  @RequirePermission('orders:read')
  glSummary(@CurrentPrincipal() p: AuthPrincipal, @Query('branchId') branchId?: string) {
    return this.service.getGlSummary(p.businessId!, branchId);
  }

  @Post('erp/z-report')
  @RequirePermission('orders:update')
  zReport(@CurrentPrincipal() p: AuthPrincipal, @Body() dto: CreateZReportDto) {
    return this.service.createZReport(p.businessId!, p.userId, dto);
  }

  @Get('upi-qr')
  @RequirePermission('orders:read')
  upiQr(
    @CurrentPrincipal() p: AuthPrincipal,
    @Query('amount') amount: string,
    @Query('branchId') branchId?: string,
    @Query('tableCode') tableCode?: string,
    @Query('orderId') orderId?: string,
  ) {
    return this.service.generateUpiQr(p.businessId!, branchId || '', amount, tableCode, orderId);
  }
}
