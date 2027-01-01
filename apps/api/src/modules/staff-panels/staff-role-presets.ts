import { isHotelStayCategory } from '../setup/industry-pack';

export function staffRolePresets(category: string) {
  const kind = /SALON|SPA|BEAUTY|PARLOUR/i.test(category) ? 'SALON' : isHotelStayCategory(category) ? 'HOTEL' : 'CAFE';
  const common = { MANAGER: [] as string[], STAFF: [] as string[] };
  const presets: Record<string, Record<string, string[]>> = {
    SALON: { RECEPTIONIST: ['salon-bookings-new', 'salon-bookings-all', 'salon-services-all'], CASHIER: ['salon-payments-all', 'salon-counter-pos'], STYLIST: ['salon-bookings-all', 'salon-services-all'], THERAPIST: ['salon-bookings-all', 'salon-services-all'], ACCOUNTANT: ['salon-payments-all', 'salon-staff-salary'], ...common },
    CAFE: { CASHIER: ['billing-tables', 'billing-items', 'billing-history'], BARISTA: ['kds'], CHEF: ['kds'], WAITER: ['waiter-floor'], STORE_KEEPER: ['stock-manage'], ACCOUNTANT: ['billing-history', 'cafe-staff-salary', 'cafe-finance-revenue', 'cafe-finance-aov'], HR: ['cafe-staff-all', 'cafe-staff-add', 'cafe-staff-attendance', 'cafe-staff-salary'], ...common },
    HOTEL: { RECEPTIONIST: ['hotel-frontdesk-dashboard', 'hotel-frontdesk-bookings', 'hotel-frontdesk-allocation'], HOUSEKEEPING: ['hotel-housekeeping'], CONCIERGE: ['lane-chat'], CASHIER: ['finance-guest-bills'], ACCOUNTANT: ['finance-guest-bills', 'hotel-payouts', 'hotel-staff-salary'], MAINTENANCE: ['hotel-maintenance'], CHEF: [], ...common },
  };
  return { kind, presets: presets[kind]! };
}
