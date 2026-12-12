import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';
import { filterStaffMenus, staffCanNavigate } from '@/shared/auth/staffAccess';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  X,
  LayoutDashboard,
  CreditCard,
  UtensilsCrossed,
  ChefHat,
  Hotel,
  BedDouble,
  Boxes,
  Users,
  Award,
  Ticket,
  FileText,
  Sparkles,
  ArrowRight,
  PlusCircle,
  CalendarCheck,
  UserPlus,
  Loader2,
  Receipt,
  Coffee,
  Scissors,
  CalendarDays,
  Layers,
  ShoppingBag,
  ClipboardList,
  Truck,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { CAFE_NAV_MENUS, SALON_NAV_MENUS, KIRANA_NAV_MENUS, HOTEL_NAV_MENUS } from './CafeOwnerTopBar';
import { brandFoodPanelText, isFoodDiningCategory, isHotelStayCategory } from '@/shared/utils/businessPanel';
import { salonServiceService } from '@/modules/salon/services/salonServiceService';
import { salonBookingService } from '@/modules/salon/services/salonBookingService';
import { salonStaffService } from '@/modules/salon/services/salonStaffService';
import { salonLoyaltyService } from '@/modules/salon/services/salonLoyaltyService';
import { kiranaInventoryService } from '@/modules/kirana/services/kiranaInventoryService';
import { kiranaOrderService } from '@/modules/kirana/services/kiranaOrderService';
import { kiranaSupplierService } from '@/modules/kirana/services/kiranaSupplierService';
import { hotelApi } from '@/modules/hotel/api/hotelApi';

// Café-only quick action shortcuts
const CAFE_QUICK_ACTIONS = [
  { title: 'Quick Café POS', path: '/pos/items', icon: ShoppingBag, shortcut: 'F2' },
  { title: 'Table Billing', path: '/pos/tables', icon: UtensilsCrossed, shortcut: 'F3' },
  { title: 'Add Menu Item', path: '/inventory/items/new', icon: Coffee, shortcut: 'F7' },
  { title: 'Live Orders & KDS', path: '/restaurant/live-orders', icon: ChefHat, shortcut: 'F8' },
  { title: 'Table Management', path: '/restaurant/tables', icon: PlusCircle, shortcut: 'F9' },
];

// Salon-only quick action shortcuts
const SALON_QUICK_ACTIONS = [
  { title: 'New Appointment', path: '/salon/book', icon: CalendarDays, shortcut: 'F2' },
  { title: 'All Bookings', path: '/salon/bookings', icon: CalendarCheck, shortcut: 'F3' },
  { title: 'Add Service', path: '/salon/services/new', icon: Scissors, shortcut: 'F7' },
  { title: 'Payments Ledger', path: '/salon/payments', icon: Receipt, shortcut: 'F8' },
  { title: 'Add Stylist', path: '/salon/staff/new', icon: UserPlus, shortcut: 'F9' },
];

// Kirana-only quick action shortcuts
const KIRANA_QUICK_ACTIONS = [
  { title: 'Instant Counter Bill', path: '/kirana/instant-bill', icon: Zap, shortcut: 'F2' },
  { title: 'Mobile App Bills', path: '/kirana/mobile-bill', icon: ShoppingBag, shortcut: 'F3' },
  { title: 'Add New Product', path: '/kirana/items/new', icon: PlusCircle, shortcut: 'F7' },
  { title: 'Low Stock Alerts', path: '/kirana/low-stock', icon: AlertTriangle, shortcut: 'F8' },
  { title: 'Purchase Entry', path: '/kirana/purchases', icon: Truck, shortcut: 'F9' },
];

// Hotel-only quick action shortcuts
const HOTEL_QUICK_ACTIONS = [
  { title: 'Front Desk', path: '/hotel/front-desk/dashboard', icon: Hotel, shortcut: 'F2' },
  { title: 'Bookings List', path: '/hotel/front-desk/bookings', icon: BedDouble, shortcut: 'F3' },
  { title: 'Manage Rooms', path: '/hotel/rooms', icon: Layers, shortcut: 'F7' },
  { title: 'Housekeeping', path: '/hotel/housekeeping', icon: Sparkles, shortcut: 'F8' },
  { title: 'Guest Bills', path: '/hotel/finance/guest-bills', icon: Receipt, shortcut: 'F9' },
];

// Vertical-specific fallback navigation for non-café panels so verticals never mix
const VERTICAL_SCREENS = {
  HOTEL: [
    { type: 'screen', title: 'Hotel Control Dashboard', path: '/hotel/dashboard', section: 'Hotel PMS', icon: Hotel },
    { type: 'screen', title: 'Front Desk & Room Chart', path: '/hotel/front-desk', section: 'Hotel PMS', icon: BedDouble },
    { type: 'screen', title: 'Rates & Availability', path: '/hotel/rates-availability', section: 'Hotel PMS', icon: CalendarCheck },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
    { type: 'screen', title: 'Tax & Invoices Ledger', path: '/billing/invoices', section: 'Billing', icon: FileText },
  ],
  KIRANA: [
    { type: 'screen', title: 'Kirana Store Dashboard', path: '/kirana/dashboard', section: 'Kirana', icon: LayoutDashboard },
    { type: 'screen', title: 'Instant Counter Bill', path: '/kirana/billing/instant', section: 'Billing', icon: CreditCard },
    { type: 'screen', title: 'Product Categories', path: '/kirana/categories', section: 'Inventory', icon: Layers },
    { type: 'screen', title: 'All Products & Stock', path: '/kirana/products', section: 'Inventory', icon: Boxes },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
  ],
  PHARMACY: [
    { type: 'screen', title: 'Pharmacy Dashboard', path: '/pharmacy/dashboard', section: 'Pharmacy', icon: LayoutDashboard },
    { type: 'screen', title: 'Pharmacy Retail POS', path: '/pos/pharmacy', section: 'Billing', icon: CreditCard },
    { type: 'screen', title: 'Stock & Batch Ledger', path: '/inventory/stock', section: 'Inventory', icon: Boxes },
    { type: 'screen', title: 'Expiry Alerts (FEFO)', path: '/inventory/expiry', section: 'Inventory', icon: ClipboardList },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
  ],
  SALON: [
    { type: 'screen', title: 'Salon & Spa Dashboard', path: '/salon/dashboard', section: 'Salon', icon: LayoutDashboard },
    { type: 'screen', title: 'Quick Counter Billing', path: '/pos/counter', section: 'Billing', icon: CreditCard },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
  ],
};

const CAFE_FILTER_TABS = [
  { id: 'all', label: 'All Café' },
  { id: 'screen', label: 'Screens' },
  { id: 'item', label: 'Menu Items' },
  { id: 'category', label: 'Categories' },
  { id: 'table', label: 'Tables & Orders' },
  { id: 'customer', label: 'Customers' },
];

const SALON_FILTER_TABS = [
  { id: 'all', label: 'All Salon' },
  { id: 'screen', label: 'Screens' },
  { id: 'item', label: 'Services' },
  { id: 'table', label: 'Appointments' },
  { id: 'staff', label: 'Stylists' },
  { id: 'customer', label: 'VIP Clients' },
];

const KIRANA_FILTER_TABS = [
  { id: 'all', label: 'All Kirana' },
  { id: 'screen', label: 'Screens' },
  { id: 'item', label: 'Products' },
  { id: 'table', label: 'Bills & Orders' },
  { id: 'supplier', label: 'Suppliers' },
  { id: 'customer', label: 'Customers' },
];

const HOTEL_FILTER_TABS = [
  { id: 'all', label: 'All Hotel' },
  { id: 'screen', label: 'Screens' },
  { id: 'item', label: 'Rooms & Types' },
  { id: 'table', label: 'Reservations' },
  { id: 'category', label: 'Housekeeping' },
  { id: 'customer', label: 'Guests' },
];

export default function CommandPalette({ isOpen, onClose }) {
  const { panelRef, close: closePanel } = useRightSlideExit(onClose);
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [liveEntities, setLiveEntities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const { businessCategory } = useMockSessionStore();

  const rawCategory = useMemo(
    () =>
      String(
        user?.businessCategory ||
          user?.business?.category ||
          user?.memberships?.[0]?.business?.category ||
          businessCategory ||
          (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
          'CAFE',
      )
        .trim()
        .toUpperCase(),
    [user, businessCategory],
  );

  // Determine active business vertical
  const activeVertical = useMemo(() => {
    if (pathname.startsWith('/hotel')) return 'HOTEL';
    if (pathname.startsWith('/kirana')) return 'KIRANA';
    if (pathname.startsWith('/pharmacy') || pathname.startsWith('/pos/pharmacy')) return 'PHARMACY';
    if (pathname.startsWith('/salon')) return 'SALON';
    if (isHotelStayCategory(rawCategory)) return 'HOTEL';
    if (isFoodDiningCategory(rawCategory)) return 'CAFE';
    if (rawCategory.includes('KIRANA') || rawCategory.includes('GROCERY') || rawCategory.includes('RETAIL')) return 'KIRANA';
    if (rawCategory.includes('PHARM') || rawCategory.includes('CHEMIST') || rawCategory.includes('CLINIC')) return 'PHARMACY';
    if (rawCategory.includes('SALON') || rawCategory.includes('SPA') || rawCategory.includes('PARLOUR')) return 'SALON';
    return 'CAFE';
  }, [pathname, rawCategory]);

  const isCafeMode = activeVertical === 'CAFE' || activeVertical === 'RESTAURANT';
  const isSalonMode = activeVertical === 'SALON';
  const isKiranaMode = activeVertical === 'KIRANA';
  const isHotelMode = activeVertical === 'HOTEL';
  const isThemedOwnerMode = isCafeMode || isSalonMode || isKiranaMode || isHotelMode;

  // Respect staff panel restrictions if active
  const cafeScreens = useMemo(() => {
    const source = isSalonMode ? SALON_NAV_MENUS : isKiranaMode ? KIRANA_NAV_MENUS : isHotelMode ? HOTEL_NAV_MENUS : CAFE_NAV_MENUS;
    return filterStaffMenus(source, user?.staffPanel).flatMap(group => {
      const groupLabel = isCafeMode ? brandFoodPanelText(group.label, rawCategory) : group.label;
      return group.items.map(item => {
        const itemLabel = isCafeMode ? brandFoodPanelText(item.label, rawCategory) : item.label;
        const itemDesc = isCafeMode && item.description ? brandFoodPanelText(item.description, rawCategory) : item.description;
        return {
          type: 'screen', title: itemLabel, subtitle: `${groupLabel} \u00b7 ${itemDesc}`,
          path: item.path, section: groupLabel, icon: item.icon || group.icon || Coffee,
        };
      });
    });
  }, [isCafeMode, isSalonMode, isKiranaMode, isHotelMode, rawCategory, user?.staffPanel]);

  const baseScreens = useMemo(() => {
    if (isCafeMode || isSalonMode || isKiranaMode || isHotelMode) return cafeScreens;
    return VERTICAL_SCREENS[activeVertical] || cafeScreens;
  }, [isCafeMode, isSalonMode, isKiranaMode, isHotelMode, activeVertical, cafeScreens]);

  // Reset and auto-focus when opened, and load real live Café / Salon / Kirana database records
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveFilter('all');
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);

    if (isHotelMode) {
      let alive = true;
      const loadHotelEntities = async () => {
        setLoading(true);
        try {
          const propsRes = await hotelApi.getProperties();
          const propList = Array.isArray(propsRes) ? propsRes : propsRes?.properties || [];
          const propId = propList[0]?.id;
          const [opsRes, bookingsRes, roomTypesRes] = await Promise.all([
            propId ? hotelApi.getOperationsDashboard(propId) : Promise.resolve(null),
            propId ? hotelApi.getBookings({ propertyId: propId }) : hotelApi.getBookings(),
            propId ? hotelApi.getRoomTypes(propId) : Promise.resolve([]),
          ]);
          if (!alive) return;
          const entities = [];

          // 1. Rooms & Room Types
          const rTypes = Array.isArray(roomTypesRes) ? roomTypesRes : [];
          rTypes.forEach((rt) => {
            const rate = rt.basePrice || rt.pricePerNight || rt.tariff || 0;
            entities.push({
              type: 'item',
              title: rt.name || rt.title || 'Room Category',
              subtitle: `Room Type · Max ${rt.maxOccupancy || rt.capacity || 2} Pax · ₹${Number(rate).toLocaleString('en-IN')}/night`,
              path: '/hotel/room-types',
              section: 'Rooms & Types',
              icon: Layers,
            });
          });

          const rooms = Array.isArray(opsRes?.rooms) ? opsRes.rooms : [];
          rooms.forEach((rm) => {
            const roomNo = rm.roomNumber || rm.number || rm.name || 'Room';
            const status = rm.housekeepingStatus || rm.status || 'VACANT';
            const isHk = String(status).toUpperCase().includes('DIRTY') || String(status).toUpperCase().includes('CLEAN') || String(status).toUpperCase().includes('MAINT');
            entities.push({
              type: isHk ? 'category' : 'item',
              title: `Room ${roomNo}${rm.roomTypeName ? ` · ${rm.roomTypeName}` : ''}`,
              subtitle: `Floor ${rm.floor ?? 'G'} · Status: ${status}${rm.guestName ? ` · Guest: ${rm.guestName}` : ''}`,
              path: isHk ? '/hotel/housekeeping' : '/hotel/rooms',
              section: isHk ? 'Housekeeping' : 'Rooms & Types',
              icon: isHk ? Sparkles : BedDouble,
            });
          });

          // 2. Bookings & Guests
          const bList = Array.isArray(bookingsRes)
            ? bookingsRes
            : Array.isArray(bookingsRes?.bookings)
            ? bookingsRes.bookings
            : Array.isArray(opsRes?.recentBookings)
            ? opsRes.recentBookings
            : [];

          const seenGuests = new Set();
          bList.slice(0, 60).forEach((bk) => {
            const ref = bk.bookingReference || bk.bookingNumber || `RES-${String(bk.id || '').slice(0, 6).toUpperCase()}`;
            const guest = bk.guestName || bk.customer?.name || bk.primaryGuestName || 'Hotel Guest';
            const amt = Number(bk.totalAmount ?? bk.grandTotal ?? bk.amount ?? 0);
            entities.push({
              type: 'table',
              title: `${ref} — ${guest}`,
              subtitle: `${bk.roomTypeName || bk.roomType?.name || 'Room Stay'} · ${bk.status || 'CONFIRMED'} · ₹${amt.toLocaleString('en-IN')}`,
              path: bk.id ? `/hotel/bookings/${bk.id}` : '/hotel/front-desk/bookings',
              section: 'Reservations',
              icon: CalendarCheck,
            });

            const gKey = `${guest}-${bk.guestPhone || ''}`.toLowerCase();
            if (guest && guest !== 'Hotel Guest' && !seenGuests.has(gKey)) {
              seenGuests.add(gKey);
              entities.push({
                type: 'customer',
                title: guest,
                subtitle: `Hotel Guest${bk.guestPhone ? ` · ${bk.guestPhone}` : ''}${bk.roomNumber ? ` · Room ${bk.roomNumber}` : ''}`,
                path: '/hotel/front-desk/bookings',
                section: 'Guests',
                icon: Users,
              });
            }
          });

          setLiveEntities(entities);
        } catch {
          // Keep base screens if offline
        } finally {
          if (alive) setLoading(false);
        }
      };
      loadHotelEntities();
      return () => {
        alive = false;
      };
    }

    if (isKiranaMode) {
      let alive = true;
      const loadKiranaEntities = async () => {
        setLoading(true);
        try {
          const bizId = user?.business?.id || user?.businessId;
          const [ordersRes, custRes, dbSupRes, dbProdRes] = await Promise.all([
            kiranaOrderService.getOrders(bizId),
            kiranaOrderService.getCustomers(bizId),
            kiranaOrderService.getSuppliers(bizId),
            kiranaOrderService.getProducts(bizId),
          ]);
          if (!alive) return;
          if (Array.isArray(dbProdRes) && dbProdRes.length > 0) {
            kiranaInventoryService.syncBackendItems(dbProdRes);
          }
          const prods = kiranaInventoryService.getProducts() || [];
          const localSups = kiranaSupplierService.getSuppliersWithFinancials() || [];
          const entities = [];

          prods.forEach((p) => {
            entities.push({
              type: 'item',
              title: p.name,
              subtitle: `${p.category || 'Grocery'} · Stock: ${p.stock ?? 0} ${p.unitType || 'PCS'} · ₹${Number(p.sellingPrice || p.mrp || 0).toLocaleString('en-IN')}`,
              path: '/kirana/products',
              section: 'Products',
              icon: Boxes,
            });
          });

          (ordersRes || []).slice(0, 40).forEach((o) => {
            const ref = o.billNumber || o.orderNumber || `INV-${String(o.id || '').slice(0, 5)}`;
            const isPending = o.status === 'PENDING' || (!o.billNumber && o.status !== 'CANCELLED');
            entities.push({
              type: 'table',
              title: `${ref} — ${o.customerName || 'Walk-in Customer'}`,
              subtitle: `${isPending ? 'Pending Mobile Order' : 'Settled Bill'} · ₹${Number(o.totalAmount || 0).toLocaleString('en-IN')}`,
              path: isPending ? '/kirana/mobile-bill' : '/kirana/bill-history',
              section: 'Bills & Orders',
              icon: Receipt,
            });
          });

          const supMap = new Map();
          [...(dbSupRes || []), ...localSups].forEach((s) => {
            const key = String(s.id || s.name);
            if (!supMap.has(key)) {
              supMap.set(key, s);
              entities.push({
                type: 'supplier',
                title: s.name,
                subtitle: `Supplier · ${s.mobileNumber || s.phone || ''} · Due: ₹${Number(s.outstandingDue ?? s.outstandingBalance ?? 0).toLocaleString('en-IN')}`,
                path: '/kirana/suppliers',
                section: 'Suppliers',
                icon: Truck,
              });
            }
          });

          (custRes || []).forEach((c) => {
            entities.push({
              type: 'customer',
              title: c.customerName || 'Store Customer',
              subtitle: `Kirana Buyer · ${c.customerPhone || ''} · ₹${Number(c.totalSpent || 0).toLocaleString('en-IN')} spent`,
              path: '/customers',
              section: 'Customers',
              icon: Users,
            });
          });

          setLiveEntities(entities);
        } catch {
          // Fallback cleanly to base screens
        } finally {
          if (alive) setLoading(false);
        }
      };
      loadKiranaEntities();
      return () => {
        alive = false;
      };
    }

    if (isSalonMode) {
      let alive = true;
      const loadSalonEntities = async () => {
        setLoading(true);
        try {
          const [srvs, bks, stfs, mems] = await Promise.all([
            salonServiceService.fetchLiveServices(),
            salonBookingService.fetchLiveBookings(),
            salonStaffService.fetchLiveStaff(),
            salonLoyaltyService.fetchLiveMembers(),
          ]);
          if (!alive) return;
          const entities = [];
          (srvs || []).forEach((s) => {
            entities.push({
              type: 'item',
              title: s.name,
              subtitle: `Salon Service · ${s.category || 'Grooming'} · ₹${Number(s.offerPrice || s.price || 0).toLocaleString('en-IN')} · ${s.durationMinutes || 30} min`,
              path: '/salon/services',
              section: 'Services',
              icon: Scissors,
            });
          });
          (bks || []).forEach((b) => {
            entities.push({
              type: 'table',
              title: `${b.bookingNumber || 'Booking'} — ${b.customerName || 'Client'}`,
              subtitle: `${b.serviceName || 'Service'} · ${b.bookingDate || ''} ${b.bookingTime || ''} · ${b.status || 'PENDING'}`,
              path: '/salon/bookings',
              section: 'Appointments',
              icon: CalendarDays,
            });
          });
          (stfs || []).forEach((st) => {
            entities.push({
              type: 'staff',
              title: st.name,
              subtitle: `Stylist / Staff · ${st.role || 'Specialist'} · ${st.phone || ''}`,
              path: '/salon/staff',
              section: 'Stylists',
              icon: Users,
            });
          });
          (mems || []).forEach((m) => {
            entities.push({
              type: 'customer',
              title: m.customerName || m.name || 'VIP Client',
              subtitle: `Salon Loyalty · ${m.tier || 'Silver Classic'} · ${m.pointsBalance ?? 0} pts`,
              path: '/salon/loyalty/members',
              section: 'VIP Clients',
              icon: Award,
            });
          });
          setLiveEntities(entities);
        } catch {
          // Keep base screens if offline
        } finally {
          if (alive) setLoading(false);
        }
      };
      loadSalonEntities();
      return () => {
        alive = false;
      };
    }

    if (!isCafeMode) {
      setLiveEntities([]);
      return;
    }

    let alive = true;
    const loadCafeEntities = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!token || token.startsWith('mock-')) return;
      setLoading(true);
      try {
        const [itemsRes, catsRes, tablesRes, dashRes, custRes] = await Promise.allSettled([
          httpClient.get('/business/catalogue/items'),
          httpClient.get('/business/catalogue/categories'),
          httpClient.get('/business/restaurant/tables'),
          httpClient.get('/business/restaurant/dashboard'),
          httpClient.get('/business/loyalty/accounts'),
        ]);

        if (!alive) return;
        const entities = [];

        // 1. Live Café Menu Items
        if (itemsRes.status === 'fulfilled') {
          const raw = itemsRes.value?.data ?? itemsRes.value;
          const items = Array.isArray(raw) ? raw : raw?.items || [];
          items.forEach((it) => {
            const price =
              it.variants?.[0]?.attributes?.menu?.sellingPrice ||
              it.variants?.[0]?.prices?.[0]?.price ||
              it.mrp ||
              0;
            const catName = it.category?.name || 'Menu Item';
            entities.push({
              type: 'item',
              title: it.name,
              subtitle: `Menu Item · ${catName} · ₹${Number(price).toLocaleString('en-IN')}`,
              path: it.categoryId ? `/inventory/items?categoryId=${it.categoryId}` : '/inventory/items',
              section: 'Menu Items',
              icon: Coffee,
            });
          });
        }

        // 2. Live Café Categories
        if (catsRes.status === 'fulfilled') {
          const raw = catsRes.value?.data ?? catsRes.value;
          const cats = Array.isArray(raw) ? raw : raw?.categories || [];
          cats.forEach((c) => {
            entities.push({
              type: 'category',
              title: c.name,
              subtitle: brandFoodPanelText(`Café Menu Category · ${c.isActive === false ? 'Hidden' : 'Active'}`, rawCategory),
              path: `/inventory/items?categoryId=${c.id}`,
              section: 'Categories',
              icon: Layers,
            });
          });
        }

        // 3. Live Café Tables
        if (tablesRes.status === 'fulfilled') {
          const raw = tablesRes.value?.data ?? tablesRes.value;
          const tables = Array.isArray(raw) ? raw : raw?.tables || [];
          tables.forEach((t) => {
            const code = t.code || t.tableNumber || t.name || 'Table';
            entities.push({
              type: 'table',
              title: `Table ${code}`,
              subtitle: `Floor Table · ${t.capacity || 4} Seats · ${t.status || 'AVAILABLE'}`,
              path: '/restaurant/tables',
              section: 'Tables',
              icon: UtensilsCrossed,
            });
          });
        }

        // 4. Live Café Recent Orders
        if (dashRes.status === 'fulfilled') {
          const dash = dashRes.value?.data ?? dashRes.value;
          const orders = Array.isArray(dash?.recentOrders) ? dash.recentOrders : [];
          orders.forEach((o) => {
            entities.push({
              type: 'table',
              title: `${o.orderNo} (${o.type})`,
              subtitle: `Order · ₹${Number(o.amount || 0).toLocaleString('en-IN')} · ${o.status}`,
              path: o.status === 'Completed' ? '/pos/history' : '/restaurant/live-orders',
              section: 'Orders',
              icon: Receipt,
            });
          });
        }

        // 5. Live Café Customers
        if (custRes.status === 'fulfilled') {
          const raw = custRes.value?.data ?? custRes.value;
          const list = Array.isArray(raw) ? raw : raw?.accounts || raw?.members || [];
          list.forEach((acc) => {
            const name = acc.customer?.name || acc.user?.name || acc.name;
            const phone = acc.customer?.phone || acc.user?.phone || acc.phone || '';
            if (name) {
              entities.push({
                type: 'customer',
                title: name,
                subtitle: brandFoodPanelText(`Café Customer${phone ? ` · ${phone}` : ''} · ${acc.pointsBalance ?? 0} pts`, rawCategory),
                path: '/customers',
                section: 'Customers',
                icon: Users,
              });
            }
          });
        }

        setLiveEntities(entities);
      } catch {
        // Keep base screens if offline
      } finally {
        if (alive) setLoading(false);
      }
    };

    loadCafeEntities();
    return () => {
      alive = false;
    };
  }, [isOpen, isCafeMode, isSalonMode, isKiranaMode, isHotelMode, user]);

  // Escape handler
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePanel();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, closePanel]);

  const results = useMemo(() => {
    const combined = [...baseScreens, ...liveEntities];
    const clean = query.trim().toLowerCase();

    const filtered = combined.filter((item) => {
      if (!staffCanNavigate(user?.staffPanel, item.path || '')) return false;
      if (activeFilter !== 'all' && item.type !== activeFilter) return false;
      if (!clean) return activeFilter === 'all' ? item.type === 'screen' : true;
      return (
        item.title?.toLowerCase().includes(clean) ||
        item.subtitle?.toLowerCase().includes(clean) ||
        item.section?.toLowerCase().includes(clean)
      );
    });

    return filtered.slice(0, 30);
  }, [baseScreens, liveEntities, query, activeFilter, user?.staffPanel]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeFilter]);

  useEffect(() => {
    const list = resultsRef.current;
    const option = list?.querySelector(`[data-result-index="${selectedIndex}"]`);
    if (!isOpen || !list || !option) return;
    // Scroll only the results, so focusing a panel during its entrance cannot move it.
    const bounds = list.getBoundingClientRect();
    const selected = option.getBoundingClientRect();
    if (selected.top < bounds.top) list.scrollTop += selected.top - bounds.top;
    else if (selected.bottom > bounds.bottom) list.scrollTop += selected.bottom - bounds.bottom;
  }, [isOpen, selectedIndex, results]);

  const handleSelect = (item) => {
    if (!item?.path) return;
    closePanel(() => navigate(item.path));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % Math.max(1, results.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      }
    }
  };

  const getItemIcon = (item) => {
    if (item.icon) return item.icon;
    if (item.type === 'customer') return Users;
    if (item.type === 'item') return Coffee;
    if (item.type === 'category') return Layers;
    if (item.type === 'table') return UtensilsCrossed;
    return Sparkles;
  };

  if (!isOpen) return null;

  const placeholderText = isCafeMode
    ? brandFoodPanelText("Search café screens, menu items, categories, tables, orders or customers (e.g. 'cappuccino', 'tables', 'kds', 'pos')...", rawCategory)
    : isSalonMode
    ? "Search salon screens, services, appointments, stylists or VIP clients (e.g. 'facial', 'bookings', 'stylist')..."
    : isKiranaMode
    ? "Search kirana screens, products, bills, suppliers or customers (e.g. 'atta', 'instant bill', 'low stock', 'supplier')..."
    : isHotelMode
    ? "Search hotel screens, rooms, reservations, check-in, housekeeping or guests (e.g. 'deluxe', 'room 101', 'night audit')..."
    : `Search ${activeVertical.toLowerCase()} screens, records or customers...`;

  const quickActions = isCafeMode
    ? CAFE_QUICK_ACTIONS.map((a) => ({ ...a, title: brandFoodPanelText(a.title, rawCategory) }))
    : isSalonMode
    ? SALON_QUICK_ACTIONS
    : isKiranaMode
    ? KIRANA_QUICK_ACTIONS
    : isHotelMode
    ? HOTEL_QUICK_ACTIONS
    : baseScreens.slice(0, 4).map((s) => ({ title: s.title, path: s.path, icon: s.icon }));

  const activeTabs = isSalonMode
    ? SALON_FILTER_TABS
    : isKiranaMode
    ? KIRANA_FILTER_TABS
    : isHotelMode
    ? HOTEL_FILTER_TABS
    : CAFE_FILTER_TABS.map((t) => ({ ...t, label: brandFoodPanelText(t.label, rawCategory) }));


  const allowedQuickActions = quickActions.filter(action => staffCanNavigate(user?.staffPanel, action.path));
  function handleDialogKeyDown(event) {
    const shortcut = allowedQuickActions.find(action => action.shortcut === event.key);
    if (shortcut) { event.preventDefault(); handleSelect(shortcut); return; }
    if (event.key !== 'Tab') return;
    const controls = Array.from(event.currentTarget.querySelectorAll('input, button:not([tabindex="-1"])')).filter(element => !element.disabled);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return (
    <div className="business-command-palette" data-business={activeVertical} onClick={closePanel}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Search your business panel" className="command-panel" onClick={event => event.stopPropagation()} onKeyDown={handleDialogKeyDown}>
        <div className="command-search">
          {loading ? <Loader2 aria-hidden="true" className="command-search-icon animate-spin" /> : <Search aria-hidden="true" className="command-search-icon" />}
          <input ref={inputRef} type="text" role="combobox" aria-label="Search screens and records" aria-autocomplete="list" aria-expanded="true" aria-controls="business-command-results" aria-activedescendant={results.length ? `business-command-result-${selectedIndex}` : undefined} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={handleKeyDown} placeholder={placeholderText} />
          <button type="button" onClick={closePanel} className="command-close" aria-label="Close search"><X aria-hidden="true" className="h-4 w-4" /><KeyHint shortcut="Esc" /></button>
        </div>
        {isThemedOwnerMode && <div className="command-filters" role="group" aria-label="Filter search results">
          {activeTabs.map(tab => <button key={tab.id} type="button" aria-pressed={activeFilter === tab.id} onClick={() => setActiveFilter(tab.id)} className="command-tab">{tab.label}</button>)}
        </div>}
        {!query && activeFilter === 'all' && allowedQuickActions.length > 0 && <section className="command-shortcuts" aria-label="Quick actions">
          <p className="command-section-label">Quick actions</p>
          <div className="command-shortcut-grid">{allowedQuickActions.map(action => <button key={action.title} type="button" onClick={() => handleSelect(action)} className="command-shortcut">
            <action.icon aria-hidden="true" className="command-shortcut-icon" /><span>{action.title}</span>{action.shortcut && <KeyHint shortcut={action.shortcut} />}
          </button>)}</div>
        </section>}
        <div id="business-command-results" ref={resultsRef} role="listbox" aria-label="Search results" className="command-results">
          {!results.length ? <div className="command-empty"><Search aria-hidden="true" className="mx-auto mb-3 h-7 w-7" /><p>No matching {isSalonMode ? 'salon' : isKiranaMode ? 'kirana' : isHotelMode ? 'hotel' : isCafeMode ? 'café' : 'business'} records or screens found.</p>{query && <p className="mt-2">Try a different name or search term.</p>}</div>
            : results.map((item, index) => {
              const Icon = getItemIcon(item);
              return <button key={`${item.type}-${item.path}-${item.title}-${index}`} id={`business-command-result-${index}`} data-result-index={index} type="button" role="option" aria-selected={index === selectedIndex} tabIndex={-1} onClick={() => handleSelect(item)} onMouseEnter={() => setSelectedIndex(index)} className="command-result">
                <span className="command-result-icon"><Icon aria-hidden="true" className="h-4 w-4" /></span>
                <span className="command-result-copy"><span className="command-result-title">{item.title}</span><span className="command-result-subtitle">{item.subtitle || `${item.section} ? ${item.path}`}</span></span>
                <span className="command-result-end">{item.shortcut && <KeyHint shortcut={item.shortcut} />}<ArrowRight aria-hidden="true" className="h-4 w-4" /></span>
              </button>;
            })}
        </div>
        <div className="command-footer"><div className="command-keyboard-hints"><span><KeyHint shortcut="↑ ↓" />Navigate</span><span><KeyHint shortcut="Enter" />Open</span></div><span role="status" className="command-status">{loading ? 'Updating results…' : `${results.length} results`}</span></div>
      </div>
    </div>
  );
}
