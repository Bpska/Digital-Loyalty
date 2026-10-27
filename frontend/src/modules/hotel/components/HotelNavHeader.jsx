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
}) {
  const { pathname } = useLocation();

  return (
    <div className="space-y-4">
      {/* Top Banner & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-5 md:p-6 text-white shadow-xl shadow-slate-900/10 border border-slate-700/50">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-500/20 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-teal-300 border border-teal-500/30">
              <Hotel className="h-3 w-3" /> KLYRO Hotel PMS Suite
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white mt-1">
            {title || "Hotel Management & Front Desk"}
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl">
            {subtitle || "Property content, room catalogue, policies, rates, front desk & bookings."}
          </p>
        </div>

        {actionSlot && (
          <div className="flex flex-wrap items-center gap-2">
            {actionSlot}
          </div>
        )}
      </div>

      {/* Navigation Tabs Bar */}
      <div className="overflow-x-auto pb-1 scrollbar-thin">
        <div className="inline-flex min-w-full md:min-w-0 p-1.5 bg-white border border-slate-200/80 rounded-2xl shadow-xs gap-1.5">
          {HOTEL_TABS.map((tab) => {
            const isActive = pathname === tab.href || pathname === tab.altHref || (tab.href !== '/hotel/front-desk' && pathname.startsWith(tab.href));
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                to={tab.href}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                  isActive
                    ? "bg-teal-600 text-white shadow-sm font-extrabold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                )}
                title={tab.description}
              >
                <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-slate-500")} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {children}
    </div>
  );
}
