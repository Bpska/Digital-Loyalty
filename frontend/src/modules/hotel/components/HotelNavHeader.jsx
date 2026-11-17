import React from 'react';
import { Link, useLocation } from 'react-router-dom';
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
import { cn } from '@/shared/lib/utils';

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
    label: 'Room Tape Chart',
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

export default function HotelNavHeader({
  title,
  subtitle,
  children,
  actionSlot,
  showTabs = false,
}) {
  const { pathname } = useLocation();

  return (
    <div className="space-y-4">
      {/* Top Banner & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#0B3328] via-[#004D39] to-[#007F5F] p-5 md:p-6 text-white shadow-xl shadow-emerald-950/20 border border-emerald-900/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-emerald-100 border border-white/20">
              <Hotel className="h-3 w-3" /> HeyLane Hotel PMS Suite
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white mt-1">
            {title || "Hotel Management & Front Desk"}
          </h1>
          <p className="text-xs md:text-sm text-emerald-100/90 max-w-2xl">
            {subtitle || "Property content, room catalogue, policies, rates, front desk & bookings."}
          </p>
        </div>

        {actionSlot && (
          <div className="flex flex-wrap items-center gap-2">
            {actionSlot}
          </div>
        )}
      </div>

      {children}
    </div>
  );
}
