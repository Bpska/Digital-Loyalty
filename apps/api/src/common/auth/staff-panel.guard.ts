import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import type { ContextualRequest } from '../http/request-context';
import { getStaffPanelAccess } from '../../modules/staff-panels/staff-panel-access';
import { staffPanelCatalog } from '../../modules/staff-panels/staff-panel-catalog';

export function staffCanCall(items: string[], method: string, url: string, body?: Record<string, unknown>): boolean {
  const path = url.replace(/^\/api\/v1/, '').split('?')[0]!.replace(/^\/business\/workforce(?=\/)/, '/business/salon');
  items = items.map(id => id.replace(/^(cafe|hotel)-staff-(add|all|attendance|salary)$/, 'salon-staff-$2'));
  const read = method === 'GET' || method === 'HEAD';
  const has = (...ids: string[]) => ids.some(id => items.includes(id));
  if (/^\/business\/(salon|restaurant)\/weekly-report(?:\/|$)/.test(path)) return false;
  if (/^\/(auth|identity)\/(me(?:\/photo)?|sessions(?:\/[^/]+)?|logout|logout-all|logout-everywhere)$/.test(path)) return true;
  if (read && /^\/(branches|tenancy\/(current|memberships|modules)|business\/setup\/status|app-config)(\/|$)/.test(path)) return true;
  // Checking a guest's rewards or VIP pass is part of taking payment.
  if (path === '/business/restaurant/loyalty/customer') return read && has('billing-tables', 'billing-items', 'billing-bill');
  if (/^\/business\/vip-pass\/(lookup|verify\/send-otp|redeem)$/.test(path)) return method === 'POST' && has('billing-tables', 'billing-items', 'billing-bill', 'loyalty-vip-pass');
  // The cashier's alert that a table wants the bill; the controller gives staff nothing else.
  if (/^\/business\/notifications(\/read|\/[^/]+\/dismiss)?$/.test(path)) return (read || method === 'POST') && has('billing-tables', 'billing-bill');
  // Search returns only what the panel's own screens could show.
  if (read && path === '/business/search') return true;
  if (path === '/branches/highlights') return has('salon-services-add', 'salon-services-all', 'inventory-add', 'hotel-rooms', 'hotel-types');
  if (path.startsWith('/tenancy/staff-panels')) return has('create-staff-panel');
  if (path.startsWith('/business/salon/')) {
    const resource = path.slice('/business/salon/'.length);
    if (resource === 'all-data' || resource === 'services/all') return false;
    if (resource === 'checkout/bookings') return read && has('salon-counter-pos');
    if (/^bookings\/[^/]+\/checkout$/.test(resource)) return method === 'POST' && has('salon-counter-pos', 'salon-bookings-all');
    if (read && has('salon-dashboard')) return true;
    if (resource === 'services/media/upload') return has('salon-services-add', 'salon-services-all');
    if (resource === 'services') return read ? has('salon-services-add', 'salon-services-all', 'salon-bookings-new') : has('salon-services-add');
    if (resource.startsWith('services/')) return has('salon-services-all');
    if (resource === 'staff') return read ? has('salon-staff-all', 'salon-staff-add', 'salon-staff-attendance', 'salon-staff-salary', 'salon-bookings-new') : has('salon-staff-add');
    if (resource.startsWith('staff/')) return has('salon-staff-all') || (method === 'PATCH' && has('salon-staff-salary') && !!body && Object.keys(body).length === 1 && typeof body.baseSalary === 'number');
    if (resource === 'attendance') return has('salon-staff-attendance') || (read && has('salon-staff-salary'));
    if (resource === 'salaries' || resource.startsWith('salaries/')) return has('salon-staff-salary');
    if (resource === 'bookings') return read ? has('salon-bookings-all', 'salon-bookings-new') : method === 'POST' && has('salon-bookings-new');
    if (resource === 'slots') return read && has('salon-bookings-new', 'salon-bookings-all');
    if (resource === 'slots/settings') return method === 'PATCH' && has('salon-bookings-all', 'salon-bookings-new');
    if (resource.startsWith('bookings/')) return has('salon-bookings-all');
    if (resource === 'payments') return has('salon-payments-all') || (!read && has('salon-bookings-all', 'salon-bookings-new'));
    if (resource.startsWith('loyalty/members')) return has('salon-loyalty-members');
    if (resource.startsWith('loyalty/coupons')) return has('salon-loyalty-coupons');
    return false;
  }
  if (read && path === '/business/setup') return has('waiter-floor', 'tables-floor', 'live-orders', 'kds', 'billing-tables', 'billing-items', 'billing-bill', 'billing-history', 'inventory-add', 'inventory-categories');
  if (path.startsWith('/business/setup/tax')) return read && has('salon-services-add', 'salon-services-all', 'salon-counter-pos', 'billing-bill', 'billing-items', 'billing-tables');
  if (path.startsWith('/tenancy/staff')) return read && has('settings-staff', 'hotel-staff', 'hotel-manage-staff');
  if (path.startsWith('/tenancy/audit')) return read && has('settings-audit');
  if (/^\/(catalogue|business\/catalogue|inventory|sales|billing|business\/billing|business\/sales)(\/|$)/.test(path)) {
    if (read && path.startsWith('/business/sales') && has('salon-loyalty-members', 'customers-dir', 'customers-loyalty')) return true;
    const pos = has('salon-counter-pos', 'billing-tables', 'billing-items', 'billing-bill');
    if (/\/(catalogue|inventory)(\/|$)/.test(path)) {
      if (read) return pos || has('billing-history', 'inventory-add', 'inventory-categories', 'waiter-floor', 'tables-floor', 'live-orders', 'kds');
      return path.includes('/categories') ? has('inventory-categories') : has('inventory-add');
    }
    return pos || (read && has('billing-history'));
  }
  if (path === '/business/cafe-stock' || path.startsWith('/business/cafe-stock/')) return has('stock-manage');
  if (path.startsWith('/business/restaurant')) {
    if (/^\/business\/restaurant\/stamp-offers(\/|$)/.test(path)) return has('loyalty-settings', 'loyalty-rewards') || (read && has('billing-tables', 'billing-items', 'billing-bill'));
    if (path === '/business/restaurant/delivery-apps') return read && has('billing-tables', 'billing-items', 'billing-bill');
    if (path === '/business/restaurant/finance') return read && has('cafe-finance-revenue', 'cafe-finance-aov');
    if (read && has('cafe-dashboard')) return true;
    const resource = path.slice('/business/restaurant'.length);
    if (path.includes('/kitchen')) {
      if (read) return has('kds', 'live-orders', 'waiter-floor', 'tables-floor');
      // Cooking steps belong to the kitchen; floor staff may only serve or cancel.
      if (['ACCEPTED', 'PREPARING', 'READY'].includes(String(body?.status))) return has('kds') || (has('live-orders') && !has('tables-floor', 'waiter-floor'));
      return has('kds', 'live-orders', 'waiter-floor');
    }
    // Saving a menu item reads the kitchen stations.
    if (read && resource === '/setup' && has('inventory-add')) return true;
    if (/^\/menu-stock(\/|$)/.test(resource)) {
      // The kitchen and the counter run out first; waiters can see but not change it.
      const marks = has('kds', 'live-orders', 'inventory-add', 'billing-items', 'billing-tables', 'billing-bill', 'tables-floor');
      return read ? marks || has('waiter-floor') : marks;
    }
    if (/^\/tables\/[^/]+\/share$/.test(resource)) return has('billing-tables', 'billing-bill') || (has('tables-floor') && has('act-manage-tables'));
    if (/^\/tables\/[^/]+\/bill-request$/.test(resource)) return has('waiter-floor', 'tables-floor', 'billing-tables');
    if (!read && /^\/(tables(\/[^/]+(\/(move|merge))?)?|sessions\/[^/]+\/(transfer|merge))$/.test(resource)) return has('tables-floor') && has('act-manage-tables');
    if (has('waiter-floor')) {
      if (read && /^\/(setup|tables|orders)(\/|$)/.test(resource)) return true;
      if (method === 'POST' && (/^\/tables\/[^/]+\/open$/.test(resource) || resource === '/orders' || /^\/orders\/[^/]+\/kot$/.test(resource))) return true;
    }
    if (path.includes('/orders')) return has('tables-floor', 'live-orders', 'billing-tables', 'billing-items', 'billing-bill') || (read && has('kds'));
    if (path.includes('/tables') || path.includes('/setup')) return has('tables-floor') || (read && has('live-orders', 'kds', 'billing-tables', 'billing-items', 'billing-bill'));
    if (path.includes('/sessions')) return has('tables-floor', 'billing-tables', 'billing-bill');
    if (/^\/bills\/[^/]+\/refund$/.test(resource)) return has('act-refund');
    if (path.includes('/bills')) return has('billing-tables', 'billing-items', 'billing-bill') || (read && has('billing-history'));
    if (path.endsWith('/upi-qr')) return has('billing-tables', 'billing-items', 'billing-bill');
    if (path.includes('/recipes') || path.includes('/menu')) return has('inventory-add');
    return false;
  }
  if (path.startsWith('/business/hotel')) {
    const resource = path.slice('/business/hotel'.length);
    if (/^\/private-media\/[^/]+$/.test(resource)) return read && has('hotel-rooms', 'hotel-types', 'hotel-dashboard', 'hotel-frontdesk-bookings', 'hotel-room-pricing');
    if (/^\/weekly-report(?:\/|$)/.test(resource)) return false;
    if (resource === '/room-setup/options') return read && has('hotel-rooms', 'hotel-types');
    if (/^\/properties\/[^/]+\/availability-status$/.test(resource)) return read && has('hotel-dashboard', 'hotel-availability', 'hotel-rooms', 'hotel-types', 'hotel-frontdesk-bookings', 'hotel-room-pricing');
    if (/^\/properties\/[^/]+\/category-setup$/.test(resource)) return method === 'POST' && has('hotel-types');
    if (/^\/properties\/[^/]+\/copy-room$/.test(resource)) return method === 'POST' && has('hotel-rooms');
    if (resource === '/storefront/upload') return method === 'POST' && has('hotel-rooms', 'hotel-types');
    if (/^\/properties\/[^/]+\/room-setup$/.test(resource)) return method === 'POST' && (body?.mode === 'EDIT_ROOM' ? has('hotel-rooms') : has('hotel-rooms', 'hotel-types'));
    if (resource.endsWith('/assign-rooms')) return has('hotel-frontdesk-allocation', 'hotel-frontdesk-bookings');
    if (resource.endsWith('/check-in')) return has('hotel-frontdesk-bookings', 'hotel-frontdesk-checkin');
    if (resource.endsWith('/check-out')) return has('hotel-frontdesk-checkout');
    if (method === 'POST' && (/^\/operations\/bookings\/[^/]+\/folio\/payments$/.test(resource) || resource === '/grc') && has('hotel-frontdesk-bookings')) return true;
    if (/\/folio(?:\/|$)|\/folios$/.test(resource)) return has('finance-guest-bills', 'hotel-frontdesk-checkout') || (read && has('hotel-frontdesk-bookings', 'hotel-frontdesk-checkin'));
    if (/\/housekeeping(?:\/|$)/.test(resource)) return read ? has('hotel-housekeeping', 'hotel-inspection', 'hotel-rooms', 'hotel-frontdesk-allocation', 'hotel-frontdesk-checkin') : has('hotel-housekeeping');
    if (/\/maintenance(?:\/|$)/.test(resource)) return read ? has('hotel-maintenance', 'hotel-rooms', 'hotel-housekeeping', 'hotel-frontdesk-allocation', 'hotel-availability') : has('hotel-maintenance');
    if (/\/operations\/expenses(?:\/|$)/.test(resource)) return has('hotel-expenses');
    if (/\/bookings(?:\/|$)/.test(resource)) return read ? has('hotel-dashboard', 'hotel-frontdesk-dashboard', 'hotel-frontdesk-bookings', 'hotel-frontdesk-checkin', 'hotel-frontdesk-checkout', 'hotel-frontdesk-allocation', 'hotel-frontdesk-calendar', 'hotel-frontdesk-guests', 'hotel-frontdesk-police', 'hotel-frontdesk-revenue-dash', 'hotel-frontdesk-revenue-reports', 'hotel-tape-chart', 'finance-guest-bills', 'finance-refunds-damage') : has('hotel-frontdesk-bookings');
    if (/\/operations\/dashboard$/.test(resource)) return read && has('hotel-dashboard', 'hotel-frontdesk-dashboard', 'hotel-frontdesk-revenue-dash', 'hotel-frontdesk-revenue-reports');
    if (/\/payments(?:\/|$)/.test(resource)) return read && has('finance-guest-bills', 'finance-daily-closing', 'hotel-frontdesk-revenue-dash', 'hotel-frontdesk-revenue-reports', 'hotel-dashboard');
    if (/\/pricing\/promotions$/.test(resource)) return has('hotel-promotions', 'hotel-discounts-packages');
    if (/^\/properties\/[^/]+\/pricing\/preview-hourly-availability$/.test(resource)) return read;
    if (/^\/properties\/[^/]+\/pricing\/preview-quote$/.test(resource)) return method === 'POST';
    if (/\/ari(?:\/|$)/.test(resource)) return read ? has('hotel-availability', 'hotel-frontdesk-bookings', 'hotel-frontdesk-allocation', 'hotel-frontdesk-calendar') : has('hotel-availability');
    if (/\/room-types(?:\/|$)/.test(resource)) return read || has('hotel-types');
    if (/\/rate-plans(?:\/|$)/.test(resource)) return read || has('hotel-room-pricing');
    if (method === 'PATCH' && /^\/rooms\/[^/]+$/.test(resource) && body?.housekeepingStatus === 'INSPECTED' && Object.keys(body).length === 1) return has('hotel-inspection');
    if (method === 'PATCH' && /^\/rooms\/[^/]+$/.test(resource) && Boolean(body && ['CLEAN', 'DIRTY'].includes(String(body.housekeepingStatus || '')) && Object.keys(body).length === 1)) return has('hotel-housekeeping');
    if (/\/rooms(?:\/|$)/.test(resource)) return read || has('hotel-rooms');
    if (read && /^\/(properties(?:\/[^/]+)?|amenities)$/.test(resource)) return true;
    if (/^\/properties(?:\/[^/]+)?$/.test(resource)) return false;
    if (/\/inbox\//.test(resource)) return has('lane-chat');
    if (/\/(police-register|kyc|grc)(?:\/|$)/.test(resource)) return has('hotel-frontdesk-police') || (read && has('hotel-frontdesk-checkin', 'hotel-frontdesk-bookings'));
    if (/\/(room-pricing|dynamic-pricing)(?:\/|$)/.test(resource)) return has('hotel-room-pricing') || (read && has('hotel-rooms', 'hotel-types', 'hotel-frontdesk-bookings', 'hotel-frontdesk-checkin'));
    if (/\/packages(?:\/|$)/.test(resource)) return read ? has('hotel-discounts-packages', 'hotel-frontdesk-bookings', 'hotel-frontdesk-checkin', 'hotel-frontdesk-dashboard') : has('hotel-discounts-packages');
    if (/\/(hourly-stays|extra-pax)(?:\/|$)/.test(resource)) return has('hotel-extra-pax', 'hotel-room-pricing');
    if (resource === '/front-desk/revenue-analytics') return read && has('hotel-frontdesk-revenue-dash', 'hotel-frontdesk-revenue-reports', 'hotel-revenue-dashboard');
    if (/\/revenue-analytics(?:\/|$)/.test(resource)) return read && has('hotel-revenue-dashboard');
    if (read && has('hotel-dashboard')) return true;
    const segments = path.split('/');
    return staffPanelCatalog.HOTEL.some(group => group.items.some(item => items.includes(item.id) && item.path.startsWith('/hotel/') && segments.includes(item.path.split('/').at(-1)!)));
  }
  if (path.startsWith('/business/phase7/')) {
    if (/\/loyalty\//.test(path)) {
      if (read) return has('salon-loyalty-members', 'salon-loyalty-rules', 'salon-loyalty-coupons', 'salon-loyalty-qr', 'customers-dir', 'customers-loyalty', 'loyalty-settings', 'loyalty-rewards', 'loyalty-coupons', 'loyalty-checkins');
      if (path.includes('/qr/')) return has('salon-loyalty-qr', 'loyalty-checkins');
      if (path.endsWith('/program')) {
        const config = body?.config as Record<string, unknown> | undefined;
        const canEditCoupons = has('salon-loyalty-coupons', 'loyalty-coupons');
        if (has('salon-loyalty-rules', 'loyalty-settings', 'loyalty-rewards')) return canEditCoupons || config?.coupons === undefined;
        return canEditCoupons && Boolean(body && Object.keys(body).every(key => key === 'config') && config && Array.isArray(config.coupons) && Object.keys(config).every(key => key === 'coupons'));
      }
      if (path.endsWith('/adjust')) return has('salon-loyalty-members', 'customers-loyalty');
      if (path.endsWith('/redeem')) return has('salon-counter-pos', 'billing-bill');
      return false;
    }
    if (/\/customers(\/|$)/.test(path)) return has('salon-loyalty-members', 'customers-dir', 'customers-loyalty');
    if (/\/chat(\/|$)/.test(path)) return has('salon-lane-chat', 'lane-chat');
    if (/\/vibe\//.test(path)) return has('lane-vibe-global', 'lane-vibe');
    if (/\/campaigns(?:\/|$)/.test(path)) return has('marketing-campaigns');
  }
  // Lane Chat, Lane Vibe and campaigns are served from /customer/... . Sign-in is enforced by AuthGuard.
  if (path.startsWith('/customer/')) {
    const resource = path.slice('/customer'.length);
    // Anyone signed in may ask HeyLane for help.
    if (resource === '/support/feedback') return true;
    if (resource === '/chat/campaigns') return method === 'POST' && has('marketing-campaigns');
    if (/^\/vibe\/reviews\/[^/]+\/(reply|report)$/.test(resource)) return method === 'POST' && has('lane-vibe-global', 'lane-vibe');
    const chat = has('salon-lane-chat', 'lane-chat');
    if (resource === '/chat/badges') return read && (chat || has('lane-vibe', 'lane-vibe-global', 'salon-lane-vibe'));
    if (resource === '/chat' || /^\/chat\/threads\/[^/]+$/.test(resource)) return read && chat;
    if (/^\/chat\/(threads(\/[^/]+\/(messages|seen))?|media|statuses(\/upload)?)$/.test(resource)) return method === 'POST' && chat;
    if (/^\/chat\/statuses\/[^/]+$/.test(resource)) return method === 'DELETE' && chat;
  }
  return false;
}

@Injectable()
export class StaffPanelGuard implements CanActivate {
  constructor(private readonly db: PrismaService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<ContextualRequest>();
    const p = request.context.principal;
    if (!p?.businessId || p.membershipRole !== 'STAFF') return true;
    const panel = await getStaffPanelAccess(this.db, p.userId, p.businessId);
    if (!panel) return true;
    p.staffPanel = panel;
    const query = request.query as Record<string, unknown> | undefined;
    const body = request.body as Record<string, unknown> | undefined;
    if ((query?.businessId && query.businessId !== p.businessId) || (body?.businessId && body.businessId !== p.businessId)) throw new ForbiddenException('This staff panel belongs to another business.');
    if (!staffCanCall(panel.allowedItems, request.method, request.url, body)) throw new ForbiddenException('This feature is not assigned to your staff panel.');
    if (!['GET', 'HEAD'].includes(request.method) && (/\/business\/(salon|workforce)\//.test(request.url))) {
      for (const [field, table] of [['staffId', 'salon_staff'], ['bookingId', 'salon_bookings'], ['serviceId', 'salon_services']] as const) {
        if (typeof body?.[field] !== 'string' || !body[field]) continue;
        const rows = await this.db.$queryRawUnsafe<any[]>(`SELECT business_id FROM ${table} WHERE id=$1`, body[field]);
        if (!rows[0] || rows[0].business_id !== p.businessId) throw new ForbiddenException('This record does not belong to your business.');
      }
    }
    return true;
  }
}
