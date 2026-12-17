import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import HotelAvailabilityStatus from './HotelAvailabilityStatus';
import { 
  Building2, 
  CalendarDays, 
  ClipboardCheck, 
  BedDouble, 
  ReceiptIndianRupee, 
  CreditCard,
  Sparkles,
  Layers,
  TrendingUp,
  Sliders,
  Hotel
} from 'lucide-react';


export const HOTEL_TABS = [
  {
    id: 'front-desk',
    label: 'Front Desk & Rooms',
    href: '/hotel/front-desk',
    altHref: '/dashboard/business/hotel',
    icon: Hotel,
    description: 'Multi-floor room grid matrix, live occupancy, and desk operations'
  },
  {
    id: 'today',
    label: 'Front Desk Today',
    href: '/hotel/front-desk/today',
    altHref: '/dashboard/business/hotel/operations',
    icon: ClipboardCheck,
    description: 'Arrival queues, departures inspection, fast check-in & shift collections'
  },
  {
    id: 'rooms-types',
    label: 'Rooms & Types',
    href: '/hotel/rooms-types',
    icon: Layers,
    description: 'Room categories, photo strips, capacity, and unit manifest'
  },
  {
    id: 'rates',
    label: 'Rates & Availability',
    href: '/hotel/rates-availability',
    altHref: '/dashboard/business/hotel/calendar',
    icon: CalendarDays,
    description: 'ARI calendar grid, in-cell rate editor, and bulk update rules'
  },
  {
    id: 'bookings',
    label: 'Bookings List',
    href: '/hotel/bookings',
    altHref: '/dashboard/business/hotel/bookings',
    icon: BedDouble,
    description: 'Master reservation records, OTA channels, balance due & KYC dossiers'
  },
  {
    id: 'housekeeping',
    label: 'Housekeeping Board',
    href: '/hotel/housekeeping',
    icon: Sparkles,
    description: 'Room turn-down board, clean/dirty toggles, and attendant assignments'
  },
  {
    id: 'tape-chart',
    label: 'Full Booking Calendar',
    href: '/hotel/tape-chart',
    icon: Sliders,
    description: 'Gantt-style 14-day timeline reservation tape chart'
  },
  {
    id: 'payments',
    label: 'Payments & Settlement',
    href: '/hotel/payments',
    icon: CreditCard,
    description: 'Advance collections, gateway transactions, and processed refunds'
  },
  {
    id: 'settings',
    label: 'Property Settings',
    href: '/hotel/settings',
    altHref: '/dashboard/business/hotel/pricing',
    icon: Building2,
    description: 'Property policies, check-in schedules, GSTIN, and keycard credentials'
  },
  {
    id: 'profile',
    label: 'Hotel & Admin Profile',
    href: '/hotel/profile',
    altHref: '/account/profile',
    icon: Building2,
    description: 'Property credentials, contact details, GSTIN, and admin security'
  },
  {
    id: 'reports',
    label: 'Hotel Performance',
    href: '/reports/hotel',
    icon: TrendingUp,
    description: 'RevPAR, ADR, occupancy trend charts, and channel mix analytics'
  }
];

export default function HotelNavHeader({ title, subtitle, children, actionSlot, availabilityPropertyId, availabilityRevision }) {
  const staffPanel = useAuthStore(state => state.user?.staffPanel);
  return (
    <div className="space-y-4">
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-3.5 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#EFE2D3] print:hidden">
        <div className="min-w-0">
          <PageBreadcrumbTrail aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#6F5444] font-semibold mb-1 leading-none">
            <Link to="/hotel/dashboard" className="inline-flex items-center hover:text-[#C25216] transition-colors">Hotel Business Panel</Link>
            <span aria-hidden="true" className="inline-flex items-center opacity-60">/</span>
            <span aria-current="page" className="inline-flex items-center text-[#3B1A0B] font-bold">{title || 'Hotel Management'}</span>
          </PageBreadcrumbTrail>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#331507]">{title || 'Hotel Management'}</h1>
          {subtitle && <p className="text-[13px] text-[#6F5444] font-medium mt-0.5 max-w-2xl">{subtitle}</p>}
        </div>
        {(actionSlot || availabilityPropertyId) && (
          <div className="flex flex-wrap items-center gap-2.5 max-w-full [&>div]:flex-wrap [&_select]:max-w-full">
            {availabilityPropertyId && <HotelAvailabilityStatus key={availabilityPropertyId} propertyId={availabilityPropertyId} canManage={!staffPanel} revision={availabilityRevision} />}
            {actionSlot}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
