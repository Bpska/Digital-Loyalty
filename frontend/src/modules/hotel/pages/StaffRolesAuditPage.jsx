import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  UserCheck,
  CheckCircle2,
  FileText,
  KeyRound,
  Users,
  History,
  AlertCircle,
  Save,
  Plus,
  UserPlus,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Edit2,
  LogIn,
  LogOut,
  Sparkles,
  Check,
  X,
  Search,
  Mail,
  Building2,
  BedDouble,
  Hotel,
  TrendingUp,
  Receipt,
  Settings,
  Sliders,
  CalendarDays,
  Tag,
  AlertTriangle,
  Image,
  Award,
  Ticket,
  CreditCard,
  DollarSign,
  Scale,
  Moon,
  Clock,
  Layers,
  Wrench,
  MessageSquare,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  UserCog
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';

// All Hotel Sections & Subsections available to assign to staff
export const HOTEL_AVAILABLE_SECTIONS = [
  {
    groupId: 'rooms-inventory',
    groupTitle: '1. Rooms System',
    groupIcon: BedDouble,
    badgeColor: 'border-blue-200 bg-blue-50 text-blue-800',
    description: 'Room inventory, room types setup, housekeeping status & maintenance tickets.',
    items: [
      { id: 'hotel-rooms', label: 'Add & Manage Rooms', path: '/hotel/rooms-types?tab=rooms', desc: 'Room numbers, floor layout, clean status' },
      { id: 'hotel-types', label: 'Room Types & Amenities', path: '/hotel/rooms-types?tab=types', desc: 'Suite, Deluxe, Standard rates & amenities' },
      { id: 'hotel-housekeeping', label: 'Housekeeping Board', path: '/hotel/housekeeping', desc: 'Room turnaround, cleaning tasks, inspection' },
      { id: 'hotel-maintenance', label: 'Maintenance & OOO', path: '/hotel/operations/maintenance', desc: 'Out-of-order blocks, repair tickets' }
    ]
  },
  {
    groupId: 'front-office',
    groupTitle: '2. Front Office',
    groupIcon: Hotel,
    badgeColor: 'border-teal-200 bg-teal-50 text-teal-800',
    description: 'Guest check-in/out, live rooms grid, bookings list, guest chat & police verification.',
    items: [
      { id: 'hotel-dashboard', label: 'Dashboard & Occupancy', path: '/hotel/dashboard', desc: 'Real-time RevPAR, ADR & today room stats' },
      { id: 'hotel-today', label: 'Front Desk Today', path: '/hotel/front-desk/today', desc: 'Arrivals, departures, stayovers & pending checks' },
      { id: 'hotel-frontdesk', label: 'Front Desk & Rooms Grid', path: '/hotel/front-desk', desc: 'Visual room tape chart & assignment grid' },
      { id: 'hotel-bookings', label: 'Booking List', path: '/hotel/bookings', desc: 'All past, present & advance reservation folios' },
      { id: 'hotel-inbox', label: 'Guest Inbox & Chat', path: '/hotel/inbox', desc: 'Direct guest inquiries & automated concierge' },
      { id: 'hotel-kyc-police', label: 'e-KYC & Police Register', path: '/hotel/kyc-compliance', desc: 'ID proof capture & mandatory police register' }
    ]
  },
  {
    groupId: 'rates-growth',
    groupTitle: '3. Rates & Growth',
    groupIcon: TrendingUp,
    badgeColor: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    description: 'Advance date pricing, rates calendar, offers, promo codes & restriction rules.',
    items: [
      { id: 'hotel-bulk-rates', label: 'Advance / Bulk Rates Update', path: '/hotel/rates/bulk-update', desc: 'Date-to-date advance rate schedules' },
      { id: 'hotel-rates', label: 'Rates & Availability Calendar', path: '/hotel/rates-availability', desc: 'Full month rate calendar & day overrides' },
      { id: 'hotel-promotions', label: 'Offers & Coupons', path: '/hotel/promotions', desc: 'Room offers, checkout promo codes & simulator' },
      { id: 'hotel-restrictions', label: 'Restrictions & Stop-Sell', path: '/hotel/restrictions', desc: 'Min stay (MinLoS), CTA, CTD & stop-sell switches' },
      { id: 'hotel-storefront', label: 'Storefront & Photos', path: '/hotel/storefront', desc: 'Public listing photos, gallery & hotel description' },
      { id: 'hotel-extra-pax', label: 'Extra Pax & Add-ons', path: '/hotel/hourly-stays', desc: 'Day use, hourly booking & extra bed charges' }
    ]
  },
  {
    groupId: 'guests-loyalty',
    groupTitle: '4. Guests & Loyalty',
    groupIcon: Users,
    badgeColor: 'border-purple-200 bg-purple-50 text-purple-800',
    description: 'Guest profile database, VIP tier rewards, coin multiplier & review feedback.',
    items: [
      { id: 'customers-dir', label: 'Guest Directory', path: '/customers', desc: 'Guest CRM, total stays, spend history & contact' },
      { id: 'customers-loyalty', label: 'VIP Guest Loyalty Tiers', path: '/customers/loyalty', desc: 'Silver, Gold & Platinum membership tiers' },
      { id: 'loyalty-settings', label: 'Loyalty Rewards Config', path: '/loyalty/settings', desc: 'Earn & burn loyalty points rules' },
      { id: 'hotel-reviews', label: 'Guest Reviews & Reputation', path: '/hotel/reviews', desc: 'Guest ratings, feedback replies & sentiment' }
    ]
  },
  {
    groupId: 'billing-backoffice',
    groupTitle: '5. Billing & Back Office',
    groupIcon: Receipt,
    badgeColor: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    description: 'Folio billing, counter POS, tax invoices, cash handover, payouts & night audit.',
    items: [
      { id: 'pos-counter', label: 'Front Desk Billing / POS', path: '/pos/counter', desc: 'Counter billing, walk-in billing & restaurant POS' },
      { id: 'hotel-payments', label: 'Folio Settlement & Payments', path: '/hotel/payments', desc: 'Room folio checkout, UPI, Card & Cash ledger' },
      { id: 'invoices', label: 'Tax & Invoices Ledger', path: '/billing/invoices', desc: 'GST compliant invoice slips & receipts' },
      { id: 'hotel-payouts', label: 'Payouts & Commission Ledger', path: '/hotel/payouts', desc: 'OTA commissions, merchant payouts & bank settle' },
      { id: 'hotel-disputes', label: 'Disputes & Damage Claims', path: '/hotel/disputes', desc: 'Security deposit holds, damages & chargebacks' },
      { id: 'hotel-night-audit', label: 'Night Audit & Day-End Close', path: '/hotel/operations/night-audit', desc: 'Daily business rollover & revenue close' },
      { id: 'hotel-shift-handover', label: 'Shift Handover & Cash Float', path: '/hotel/operations/shift-handover', desc: 'Cash drawer reconcile & staff handover' },
      { id: 'hotel-expenses', label: 'Hotel Operational Expenses', path: '/hotel/operations/expenses', desc: 'Vendor bills, maintenance bills & petty cash' },
      { id: 'hotel-performance', label: 'Hotel Performance Report', path: '/reports/hotel', desc: 'RevPAR, ADR, occupancy trends & finance charts' }
    ]
  },
  {
    groupId: 'hotel-config',
    groupTitle: '6. Staff & Role Management',
    groupIcon: ShieldCheck,
    badgeColor: 'border-amber-200 bg-amber-50 text-amber-800',
    description: 'Staff member onboarding, permissions assignment & staff panel management.',
    items: [
      { id: 'hotel-staff', label: 'Staff', path: '/hotel/staff', desc: 'Add new staff members & credentials setup' },
      { id: 'hotel-manage-staff', label: 'Manage Staff', path: '/hotel/staff/manage', desc: 'Manage, edit & delete active staff accounts' }
    ]
  }
];

// Initial Hotel Staff Panels Preset
const DEFAULT_HOTEL_STAFF = [
  {
    id: 'panel-hotel-cashier-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'Cashier Panel',
    roleTag: 'CASHIER',
    staffName: 'Rahul Sharma (Cashier)',
    email: 'cashier@hotel.com',
    password: 'cashier123',
    phone: '+91 98765 11001',
    allowedSections: ['pos-counter', 'hotel-payments', 'invoices', 'hotel-shift-handover', 'billing-backoffice'],
    status: 'ACTIVE',
    createdAt: '2026-11-04',
    description: 'Dedicated cashier panel: Permitted strictly to manage Folio Billing, POS, Invoices and Cash Float Handover.'
  },
  {
    id: 'panel-hotel-frontdesk-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'Front Desk Panel',
    roleTag: 'FRONT_DESK',
    staffName: 'Ananya Verma (Reception)',
    email: 'reception@hotel.com',
    password: 'reception123',
    phone: '+91 98765 11002',
    allowedSections: ['hotel-dashboard', 'hotel-today', 'hotel-frontdesk', 'hotel-bookings', 'hotel-inbox', 'hotel-kyc-police', 'front-office'],
    status: 'ACTIVE',
    createdAt: '2026-11-04',
    description: 'Front Office staff panel: Handles guest check-ins, departures, room grid, bookings list & police e-KYC register.'
  },
  {
    id: 'panel-hotel-housekeeping-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'Housekeeping Supervisor Panel',
    roleTag: 'HOUSEKEEPING',
    staffName: 'Sunita Devi',
    email: 'housekeeping@hotel.com',
    password: 'housekeeping123',
    phone: '+91 98765 11003',
    allowedSections: ['hotel-housekeeping', 'hotel-rooms', 'rooms-inventory'],
    status: 'ACTIVE',
    createdAt: '2026-11-04',
    description: 'Housekeeping panel: Updates clean/dirty room statuses and room maintenance.'
  },
  {
    id: 'panel-hotel-manager-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'General Manager Panel',
    roleTag: 'MANAGER',
    staffName: 'Rajesh Mehra (GM)',
    email: 'manager@hotel.com',
    password: 'manager123',
    phone: '+91 98765 11004',
    allowedSections: ['rooms-inventory', 'front-office', 'rates-growth', 'guests-loyalty', 'billing-backoffice', 'hotel-config'],
    status: 'ACTIVE',
    createdAt: '2026-11-04',
    description: 'Manager panel: Full supervisory access across all hotel PMS sections.'
  }
];

// Presets for quick auto-configuration
const ROLE_PRESETS = [
  {
    name: 'Cashier Panel',
    defaultStaff: 'Cashier Staff',
    prefix: 'cashier',
    desc: 'Only Bill and POS sections permitted',
    sections: ['pos-counter', 'hotel-payments', 'invoices', 'hotel-shift-handover', 'billing-backoffice']
  },
  {
    name: 'Front Desk Panel',
    defaultStaff: 'Front Desk Executive',
    prefix: 'reception',
    desc: 'Dashboard, Arrivals, Grid, Booking List, Chat & e-KYC',
    sections: ['hotel-dashboard', 'hotel-today', 'hotel-frontdesk', 'hotel-bookings', 'hotel-inbox', 'hotel-kyc-police', 'front-office']
  },
  {
    name: 'Housekeeping Panel',
    defaultStaff: 'Housekeeping Staff',
    prefix: 'housekeeping',
    desc: 'Housekeeping Board & Room Inventory',
    sections: ['hotel-housekeeping', 'hotel-rooms', 'rooms-inventory']
  },
  {
    name: 'Night Auditor Panel',
    defaultStaff: 'Night Auditor Staff',
    prefix: 'nightaudit',
    desc: 'Night Audit, Folio Payments, Invoices & Shift Handover',
    sections: ['hotel-night-audit', 'hotel-payments', 'invoices', 'hotel-shift-handover', 'billing-backoffice']
  },
  {
    name: 'General Manager Panel',
    defaultStaff: 'Duty Manager',
    prefix: 'manager',
    desc: 'All Hotel PMS Sections Enabled',
    sections: ['rooms-inventory', 'front-office', 'rates-growth', 'guests-loyalty', 'billing-backoffice', 'hotel-config']
  }
];

export default function StaffRolesAuditPage({ initialTab = 'staff' }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Active Subsection: 'staff' (Subsection 1: Staff) | 'manage' (Subsection 2: Manage Staff)
  const [activeTab, setActiveTab] = useState(() => {
    if (location.pathname.includes('/staff/manage')) return 'manage';
    if (location.pathname.includes('/staff')) return 'staff';
    return initialTab;
  });

  // Keep activeTab in sync with browser URL changes
  useEffect(() => {
    if (location.pathname.includes('/staff/manage')) {
      setActiveTab('manage');
    } else if (location.pathname.endsWith('/staff')) {
      setActiveTab('staff');
    }
  }, [location.pathname]);

  // Stored Hotel Staff List State
  const [staffList, setStaffList] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_staff_panels');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasHotel = parsed.some(p => p.businessCategory === 'HOTEL' || p.email?.includes('hotel.com'));
          if (!hasHotel) {
            const combined = [...parsed, ...DEFAULT_HOTEL_STAFF];
            localStorage.setItem('heylane_staff_panels', JSON.stringify(combined));
            return combined;
          }
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_HOTEL_STAFF;
  });

  // Active staff panel currently impersonated/logged in
  const [activeStaffPanel, setActiveStaffPanel] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_active_staff_panel');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Storage listener for real-time synchronization
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const saved = localStorage.getItem('heylane_staff_panels');
        if (saved) setStaffList(JSON.parse(saved));
        const activeSaved = localStorage.getItem('heylane_active_staff_panel');
        setActiveStaffPanel(activeSaved ? JSON.parse(activeSaved) : null);
      } catch {}
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('heylane_staff_panels_changed', handleStorageChange);
    window.addEventListener('heylane_staff_panel_changed', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('heylane_staff_panels_changed', handleStorageChange);
      window.removeEventListener('heylane_staff_panel_changed', handleStorageChange);
    };
  }, []);

  // Persist staff list
  useEffect(() => {
    try {
      localStorage.setItem('heylane_staff_panels', JSON.stringify(staffList));
    } catch {}
  }, [staffList]);

  // Modal State for Add / Edit Staff
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});

  // Form State for Adding / Editing Staff
  const [form, setForm] = useState({
    panelName: 'Cashier Panel',
    staffName: '',
    email: '',
    password: '',
    phone: '',
    allowedSections: ['pos-counter', 'hotel-payments', 'invoices', 'billing-backoffice'],
    description: 'Cashier staff: Permitted only for Front Desk Billing, Payments, and Invoices.'
  });

  const showNotice = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const togglePasswordReveal = (id) => {
    setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyText = (text, label) => {
    navigator.clipboard.writeText(text);
    showNotice(`Copied ${label} to clipboard: "${text}"`);
  };

  // Filter hotel staff list
  const hotelStaff = useMemo(() => {
    return staffList.filter(p => {
      const isHotel = p.businessCategory === 'HOTEL' ||
        p.email?.toLowerCase().includes('@hotel.com') ||
        p.id?.startsWith('panel-hotel') ||
        p.allowedSections?.some(s => s.startsWith('hotel-') || s === 'pos-counter' || s === 'invoices' || s === 'billing-backoffice');

      if (!isHotel) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.panelName?.toLowerCase().includes(q) ||
        p.staffName?.toLowerCase().includes(q) ||
        p.email?.toLowerCase().includes(q)
      );
    });
  }, [staffList, searchQuery]);

  // Open "Add Staff" Modal
  const handleOpenAddStaff = () => {
    setEditingStaffId(null);
    setShowPassword(false);
    const rand = Math.floor(100 + Math.random() * 900);
    setForm({
      panelName: 'Cashier Panel',
      staffName: '',
      email: `cashier${rand}@hotel.com`,
      password: `pass${Math.floor(1000 + Math.random() * 9000)}`,
      phone: '',
      allowedSections: ['pos-counter', 'hotel-payments', 'invoices', 'hotel-shift-handover', 'billing-backoffice'],
      description: 'Cashier staff: Permitted only for Front Desk Billing, Payments, Invoices and Cash Handover.'
    });
    setIsModalOpen(true);
  };

  // Open "Edit Staff" Modal
  const handleOpenEditStaff = (staff) => {
    setEditingStaffId(staff.id);
    setShowPassword(false);
    setForm({
      panelName: staff.panelName || 'Staff Panel',
      staffName: staff.staffName || '',
      email: staff.email || '',
      password: staff.password || '',
      phone: staff.phone || '',
      allowedSections: Array.isArray(staff.allowedSections) ? staff.allowedSections : [],
      description: staff.description || ''
    });
    setIsModalOpen(true);
  };

  // Apply Quick Preset
  const handleApplyPreset = (preset) => {
    const rand = Math.floor(100 + Math.random() * 900);
    setForm(prev => ({
      ...prev,
      panelName: preset.name,
      staffName: prev.staffName || preset.defaultStaff,
      email: prev.email || `${preset.prefix}${rand}@hotel.com`,
      allowedSections: preset.sections,
      description: preset.desc
    }));
    showNotice(`Applied template: "${preset.name}". Sections auto-configured!`);
  };

  // Toggle individual section/subsection
  const handleToggleSectionItem = (itemId, groupId) => {
    setForm(prev => {
      const exists = prev.allowedSections.includes(itemId);
      let updated = exists
        ? prev.allowedSections.filter(id => id !== itemId)
        : [...prev.allowedSections, itemId];

      // Auto include group ID if any child is active
      const groupDef = HOTEL_AVAILABLE_SECTIONS.find(g => g.groupId === groupId);
      if (groupDef) {
        const hasAny = groupDef.items.some(i => updated.includes(i.id));
        if (hasAny && !updated.includes(groupId)) {
          updated.push(groupId);
        } else if (!hasAny && updated.includes(groupId)) {
          updated = updated.filter(id => id !== groupId);
        }
      }
      return { ...prev, allowedSections: updated };
    });
  };

  // Toggle group
  const handleToggleGroup = (groupDef) => {
    setForm(prev => {
      const itemIds = groupDef.items.map(i => i.id);
      const allSelected = itemIds.every(id => prev.allowedSections.includes(id));
      let updated = [...prev.allowedSections];

      if (allSelected) {
        updated = updated.filter(id => id !== groupDef.groupId && !itemIds.includes(id));
      } else {
        itemIds.forEach(id => {
          if (!updated.includes(id)) updated.push(id);
        });
        if (!updated.includes(groupDef.groupId)) {
          updated.push(groupDef.groupId);
        }
      }
      return { ...prev, allowedSections: updated };
    });
  };

  // Select all sections
  const handleSelectAll = () => {
    const all = [];
    HOTEL_AVAILABLE_SECTIONS.forEach(g => {
      all.push(g.groupId);
      g.items.forEach(i => all.push(i.id));
    });
    setForm(prev => ({ ...prev, allowedSections: all }));
    showNotice('All hotel sections selected!');
  };

  // Clear sections
  const handleClearAll = () => {
    setForm(prev => ({ ...prev, allowedSections: [] }));
  };

  // Generate strong password
  const handleGeneratePassword = () => {
    const prefixes = ['Hotel', 'Staff', 'Front', 'Cashier', 'Host'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    const newPass = `${prefix}@${num}`;
    setForm(prev => ({ ...prev, password: newPass }));
    showNotice(`Generated password: ${newPass}`);
  };

  // Submit Add / Edit Staff
  const handleSaveStaff = (e) => {
    e.preventDefault();

    if (!form.staffName.trim()) {
      alert('Please enter the Staff Member Name.');
      return;
    }
    if (!form.panelName.trim()) {
      alert('Please enter the Staff Role or Panel Name (e.g. Cashier Panel).');
      return;
    }
    if (!form.email.trim()) {
      alert('Please enter the Login Email ID.');
      return;
    }
    if (!form.password.trim()) {
      alert('Please enter a Password for this staff member.');
      return;
    }
    if (form.allowedSections.length === 0) {
      alert('Please select at least ONE section that this staff member is permitted to manage.');
      return;
    }

    const payload = {
      businessCategory: 'HOTEL',
      businessEmail: 'subrajitj44@gmail.com',
      businessId: 'biz-hotel-1',
      panelName: form.panelName.trim(),
      roleTag: form.panelName.toUpperCase().replace(/\s+/g, '_').slice(0, 20),
      staffName: form.staffName.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password.trim(),
      phone: form.phone.trim(),
      allowedSections: form.allowedSections,
      description: form.description.trim(),
      status: 'ACTIVE',
      updatedAt: new Date().toISOString()
    };

    if (editingStaffId) {
      setStaffList(prev => prev.map(p => p.id === editingStaffId ? { ...p, ...payload } : p));
      showNotice(`Staff member "${payload.staffName}" updated successfully!`);
    } else {
      const newStaff = {
        id: `panel-hotel-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      setStaffList(prev => [newStaff, ...prev]);
      showNotice(`🎉 Staff member "${payload.staffName}" added! Credentials saved.`);
    }

    setTimeout(() => {
      window.dispatchEvent(new Event('heylane_staff_panels_changed'));
      window.dispatchEvent(new Event('storage'));
    }, 100);

    setIsModalOpen(false);
  };

  // Delete Staff Member
  const handleDeleteStaff = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete staff member "${name}"? They will no longer be able to log in.`)) return;
    setStaffList(prev => prev.filter(p => p.id !== id));
    showNotice(`Staff member "${name}" has been deleted.`);

    if (activeStaffPanel && activeStaffPanel.id === id) {
      localStorage.removeItem('heylane_active_staff_panel');
      window.dispatchEvent(new Event('heylane_staff_panel_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    window.dispatchEvent(new Event('heylane_staff_panels_changed'));
    window.dispatchEvent(new Event('storage'));
  };

  // Toggle Status (Active / Suspended)
  const handleToggleStatus = (id) => {
    setStaffList(prev => prev.map(p => {
      if (p.id !== id) return p;
      const next = p.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      showNotice(`Staff "${p.staffName}" is now ${next}.`);
      return { ...p, status: next };
    }));
    window.dispatchEvent(new Event('heylane_staff_panels_changed'));
    window.dispatchEvent(new Event('storage'));
  };

  // Log in as Staff Member
  const handleLoginAsStaff = (staff) => {
    if (staff.status === 'SUSPENDED') {
      alert('This staff member is currently suspended. Activate them first to log in.');
      return;
    }

    localStorage.setItem('heylane_active_staff_panel', JSON.stringify(staff));
    setActiveStaffPanel(staff);
    window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    window.dispatchEvent(new Event('storage'));

    showNotice(`Logged in as "${staff.staffName}" (${staff.panelName})! Sidebar now restricted only to permitted sections.`);

    let target = '/hotel/dashboard';
    if (staff.allowedSections.includes('pos-counter')) target = '/pos/counter';
    else if (staff.allowedSections.includes('hotel-payments') || staff.allowedSections.includes('billing-backoffice')) target = '/hotel/payments';
    else if (staff.allowedSections.includes('hotel-dashboard') || staff.allowedSections.includes('front-office')) target = '/hotel/dashboard';
    else if (staff.allowedSections.includes('hotel-housekeeping')) target = '/hotel/housekeeping';
    else if (staff.allowedSections.includes('hotel-rooms') || staff.allowedSections.includes('rooms-inventory')) target = '/hotel/rooms-types?tab=rooms';
    else if (staff.allowedSections.includes('hotel-bulk-rates') || staff.allowedSections.includes('rates-growth')) target = '/hotel/rates/bulk-update';
    else if (staff.allowedSections.includes('customers-dir') || staff.allowedSections.includes('guests-loyalty')) target = '/customers';

    navigate(target);
  };

  // Exit back to Full Owner View
  const handleExitStaff = () => {
    localStorage.removeItem('heylane_active_staff_panel');
    setActiveStaffPanel(null);
    window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    window.dispatchEvent(new Event('storage'));
    showNotice('Returned to Full Hotel Owner Panel with all 6 sections visible.');
  };

  // Total selectable items count
  const totalAvailableSectionsCount = useMemo(() => {
    return HOTEL_AVAILABLE_SECTIONS.reduce((acc, g) => acc + g.items.length, 0);
  }, []);

  return (
    <div className="space-y-6 pb-20 font-sans">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Header Banner */}
      <HotelNavHeader
        title="Staff & Role Management"
        subtitle="Manage hotel staff members, define customized roles (Cashier, Front Desk, Housekeeping), and assign section-level permissions."
        actionSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            {activeStaffPanel ? (
              <button
                type="button"
                onClick={handleExitStaff}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 text-xs shadow-md transition-all active:scale-95"
              >
                <LogOut className="h-4 w-4" />
                <span>Exit {activeStaffPanel.panelName} (Return to Owner)</span>
              </button>
            ) : null}

            {/* Prominent Add Staff Button */}
            <button
              type="button"
              onClick={handleOpenAddStaff}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold px-4 py-2 text-xs shadow-md transition-all active:scale-95"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Staff</span>
            </button>
          </div>
        }
      />

      {/* Active Staff Alert Banner (If Logged In as Staff Member) */}
      {activeStaffPanel && (
        <div className="flex items-center justify-between rounded-2xl bg-amber-500/15 border-2 border-amber-400/50 p-4 text-amber-950 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-black">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-slate-900">
                  Staff View Active: {activeStaffPanel.panelName} ({activeStaffPanel.staffName})
                </span>
                <span className="rounded-md bg-amber-400 text-slate-950 px-2 py-0.5 text-[10px] font-black uppercase">
                  Staff Mode
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                The sidebar is strictly restricted to the <strong>{activeStaffPanel.allowedSections?.length || 0} sections</strong> granted. All other sections are hidden.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExitStaff}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 text-xs shadow-sm transition-all"
          >
            Exit Staff Mode
          </button>
        </div>
      )}

      {/* 2 Exact Subsections Tabs: 1. Staff | 2. Manage Staff */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          {/* Subsection 1: Staff */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('staff');
              navigate('/hotel/staff');
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black transition-all ${
              activeTab === 'staff'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <UserPlus className="h-4 w-4 text-teal-400" />
            <span>Staff</span>
          </button>

          {/* Subsection 2: Manage Staff */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('manage');
              navigate('/hotel/staff/manage');
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black transition-all ${
              activeTab === 'manage'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Users className="h-4 w-4 text-indigo-400" />
            <span>Manage Staff ({hotelStaff.length})</span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          SUBSECTION 1: STAFF (ADD STAFF ONBOARDING & SETUP)
      ═══════════════════════════════════════════════════ */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          {/* Hero Action Card with "+ Add Staff" Button */}
          <div className="rounded-3xl border-2 border-slate-900 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 opacity-10 pointer-events-none">
              <UserPlus className="h-80 w-80 text-white" />
            </div>

            <div className="max-w-2xl space-y-4 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-500/30 text-teal-300 text-xs font-bold">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Hotel Staff Member Onboarding</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Add Hotel Staff & Assign Section Access
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Add staff members like Cashiers, Front Desk Executives, Housekeeping Supervisors, or Duty Managers. Give them login email & password, and select exactly which hotel sections they can manage.
              </p>

              {/* The "Add Staff" Button */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenAddStaff}
                  className="inline-flex items-center gap-2 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-6 py-3 text-sm shadow-lg shadow-teal-500/25 transition-all hover:scale-[1.02] active:scale-95"
                >
                  <Plus className="h-5 w-5 stroke-[3]" />
                  <span>Add Staff Member</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('manage');
                    navigate('/hotel/staff/manage');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold px-5 py-3 text-xs border border-slate-700 transition-all"
                >
                  <span>View All Manage Staff ({hotelStaff.length})</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick Role Guidelines Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">1. Cashier Role</h4>
                  <span className="text-[10px] text-slate-500">POS & Bill Only</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Cashiers only get access to Folio Settlement, Front Desk POS Counter, and Invoices. All rooms and configuration sections remain completely hidden.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 font-bold border border-blue-200">
                  <Hotel className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">2. Front Desk Role</h4>
                  <span className="text-[10px] text-slate-500">Check-in, Grid & Bookings</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Reception staff manage guest check-ins, departures, room tape chart grid, reservation lists and mandatory police e-KYC register.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700 font-bold border border-purple-200">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">3. Housekeeping Role</h4>
                  <span className="text-[10px] text-slate-500">Cleanliness & Turnaround</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Supervisors update room cleanliness status (Clean, Dirty, Inspected) and report maintenance out-of-order blocks.
              </p>
            </div>
          </div>

          {/* Recently Added Staff Snapshot */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Recently Configured Staff Members</h3>
                <p className="text-xs text-slate-500">Current active staff who can log in to their assigned panels.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('manage');
                  navigate('/hotel/staff/manage');
                }}
                className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
              >
                <span>Manage Staff Details</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {hotelStaff.slice(0, 4).map(st => (
                <div key={st.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-slate-900 text-white px-2 py-0.5 text-[10px] font-black">
                      {st.panelName}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600">Active</span>
                  </div>
                  <strong className="text-xs font-bold text-slate-900 block truncate">
                    {st.staffName}
                  </strong>
                  <span className="text-[11px] font-mono text-slate-500 block truncate">
                    {st.email}
                  </span>
                  <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400">
                    <span>{st.allowedSections?.length || 0} sections permitted</span>
                    <button
                      type="button"
                      onClick={() => handleLoginAsStaff(st)}
                      className="font-bold text-teal-700 hover:underline"
                    >
                      Log in ➔
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          SUBSECTION 2: MANAGE STAFF (ALL STAFF LIST, EDIT, DELETE)
      ═══════════════════════════════════════════════════ */}
      {activeTab === 'manage' && (
        <div className="space-y-6">
          {/* Action Bar & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff by name, role, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 hidden sm:inline">
                Total Staff Available: <strong>{hotelStaff.length}</strong>
              </span>

              <button
                type="button"
                onClick={handleOpenAddStaff}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-4 py-2 text-xs shadow-sm transition-all active:scale-95"
              >
                <Plus className="h-4 w-4 stroke-[3]" />
                <span>Add Staff</span>
              </button>
            </div>
          </div>

          {/* Staff List Cards Grid */}
          {hotelStaff.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs space-y-3">
              <Users className="h-10 w-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">No Staff Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No staff members match your search. Click "Add Staff" to configure new staff credentials and role permissions.
              </p>
              <button
                type="button"
                onClick={handleOpenAddStaff}
                className="rounded-xl bg-teal-600 text-white font-bold px-4 py-2 text-xs shadow-sm hover:bg-teal-500"
              >
                + Add Staff
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {hotelStaff.map((staff) => {
                const isCurrentActive = activeStaffPanel?.id === staff.id;
                const isPasswordRevealed = visiblePasswords[staff.id];

                // Permitted sections resolution
                const permittedSections = [];
                HOTEL_AVAILABLE_SECTIONS.forEach(g => {
                  g.items.forEach(item => {
                    if (staff.allowedSections?.includes(item.id) || staff.allowedSections?.includes(g.groupId)) {
                      permittedSections.push({
                        id: item.id,
                        label: item.label,
                        groupTitle: g.groupTitle
                      });
                    }
                  });
                });

                return (
                  <div
                    key={staff.id}
                    className={`rounded-3xl border transition-all flex flex-col justify-between overflow-hidden ${
                      isCurrentActive
                        ? 'border-teal-500 bg-teal-50/20 shadow-md ring-2 ring-teal-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md shadow-xs'
                    }`}
                  >
                    <div className="p-5 space-y-4">
                      {/* Top Header of Card */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="rounded-lg bg-slate-900 text-white px-2.5 py-0.5 text-xs font-black tracking-wide">
                              {staff.panelName}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                              staff.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}>
                              {staff.status}
                            </span>
                            {isCurrentActive && (
                              <span className="rounded-md bg-teal-500 text-slate-950 font-black text-[10px] px-2 py-0.5">
                                Active Panel
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-black text-slate-900 pt-1">
                            Staff: {staff.staffName}
                          </h3>
                        </div>

                        {/* Log In to Panel Button */}
                        <div>
                          {isCurrentActive ? (
                            <button
                              type="button"
                              onClick={handleExitStaff}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 text-xs transition-all shadow-xs"
                            >
                              <LogOut className="h-3.5 w-3.5" />
                              <span>Exit Panel</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleLoginAsStaff(staff)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-3.5 py-1.5 text-xs transition-all shadow-sm active:scale-95"
                              title="Log in to test restricted sidebar view"
                            >
                              <LogIn className="h-3.5 w-3.5" />
                              <span>Log In to Panel</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {staff.description && (
                        <p className="text-xs text-slate-500 line-clamp-2">
                          {staff.description}
                        </p>
                      )}

                      {/* Credentials Box */}
                      <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            Login Email:
                          </span>
                          <div className="flex items-center gap-1.5">
                            <code className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                              {staff.email}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopyText(staff.email, 'Login Email')}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200"
                              title="Copy Email"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                          <span className="text-slate-500 font-bold flex items-center gap-1.5">
                            <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                            Password:
                          </span>
                          <div className="flex items-center gap-1.5">
                            <code className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                              {isPasswordRevealed ? staff.password : '••••••••••••'}
                            </code>
                            <button
                              type="button"
                              onClick={() => togglePasswordReveal(staff.id)}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200"
                              title={isPasswordRevealed ? 'Hide Password' : 'Show Password'}
                            >
                              {isPasswordRevealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyText(staff.password, 'Password')}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200"
                              title="Copy Password"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Permitted Sections Badges */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                          <span>Permitted Sections ({permittedSections.length}):</span>
                          <span className="text-[11px] text-slate-400">
                            {permittedSections.length === totalAvailableSectionsCount ? 'Full Access' : 'Restricted Access'}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-1">
                          {permittedSections.map((sec, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200"
                            >
                              <Check className="h-2.5 w-2.5 text-teal-600" />
                              <span>{sec.label}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions (Edit, Delete, Status Toggle) */}
                    <div className="flex items-center justify-between px-5 py-3 bg-slate-50/70 border-t border-slate-100">
                      <span className="text-[11px] text-slate-400 font-semibold">
                        Added {staff.createdAt || 'Recent'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(staff.id)}
                          className={`rounded-xl px-2.5 py-1.5 text-xs font-bold border transition-colors ${
                            staff.status === 'ACTIVE'
                              ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {staff.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>

                        {/* Edit Staff Details */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditStaff(staff)}
                          className="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>

                        {/* Delete Staff */}
                        <button
                          type="button"
                          onClick={() => handleDeleteStaff(staff.id, staff.staffName)}
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          MODAL: ADD STAFF / EDIT STAFF
      ═══════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200 text-teal-700">
                  <UserPlus className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {editingStaffId ? 'Edit Staff Member Details' : 'Add Staff Member'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Fill in staff credentials and choose the exact hotel sections this staff member can manage.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Role Templates */}
            <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
                  Role Templates (Click to Auto-Fill Permissions):
                </span>
                <span className="text-[11px] font-bold text-teal-700">1-Click Auto Setup</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {ROLE_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-800 transition-all shadow-xs"
                  >
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-5">
              {/* Core Credentials */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Staff Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Staff Member Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma, Ananya Verma"
                    value={form.staffName}
                    onChange={(e) => setForm({ ...form, staffName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                {/* 2. Staff Role / Panel Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Staff Role / Panel Name * <span className="text-slate-400 font-normal">(e.g. Cashier Panel, Manager Panel)</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Cashier Panel, Front Desk Panel, Housekeeping"
                    value={form.panelName}
                    onChange={(e) => setForm({ ...form, panelName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                {/* 3. Mail ID (Login Email) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Staff Login Mail ID (Email) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-mono">@</span>
                    <input
                      type="email"
                      required
                      placeholder="e.g. cashier@hotel.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value.toLowerCase().trim() })}
                      className="w-full rounded-xl border border-slate-200 pl-8 pr-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* 4. Password */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Login Password *
                    </label>
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="text-[10px] font-bold text-teal-700 hover:text-teal-800"
                    >
                      Auto-Generate
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter a secure password for this staff"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2.5 text-xs font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Phone & Description */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Role Description / Shift Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Manages front desk checkout and cash folio"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Sections Checklist */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-teal-600" />
                      Select Hotel Sections Permitted for this Staff
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Unselected sections will be completely hidden from this staff member's panel.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 text-xs font-black">
                      {form.allowedSections.length} of {totalAvailableSectionsCount} Selected
                    </span>
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                  {HOTEL_AVAILABLE_SECTIONS.map((group) => {
                    const selectedInGroup = group.items.filter(i => form.allowedSections.includes(i.id)).length;
                    const isGroupFullySelected = group.items.length > 0 && selectedInGroup === group.items.length;

                    return (
                      <div
                        key={group.groupId}
                        className={`rounded-2xl border p-4 space-y-3 transition-all ${
                          selectedInGroup > 0
                            ? 'border-slate-300 bg-white shadow-xs'
                            : 'border-slate-200 bg-slate-50/60 opacity-80'
                        }`}
                      >
                        {/* Group Header */}
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
                              {React.createElement(group.groupIcon, { className: 'h-4 w-4' })}
                            </div>
                            <div>
                              <strong className="text-xs font-black text-slate-900 block">
                                {group.groupTitle}
                              </strong>
                              <span className="text-[10px] text-slate-400">
                                {selectedInGroup} of {group.items.length} selected
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleGroup(group)}
                            className={`rounded-lg px-2 py-0.5 text-[10px] font-black uppercase transition-all ${
                              isGroupFullySelected
                                ? 'bg-teal-500 text-slate-950 font-black'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {isGroupFullySelected ? 'All Selected ✓' : 'Select All'}
                          </button>
                        </div>

                        {/* Subsections Checklist */}
                        <div className="space-y-1.5">
                          {group.items.map((item) => {
                            const isChecked = form.allowedSections.includes(item.id);

                            return (
                              <label
                                key={item.id}
                                className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                                  isChecked
                                    ? 'bg-teal-50/40 border-teal-300 text-slate-900'
                                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleSectionItem(item.id, group.groupId)}
                                  className="mt-0.5 rounded text-teal-600 focus:ring-teal-500 h-3.5 w-3.5"
                                />
                                <div className="flex-1 min-w-0">
                                  <span className="font-bold block text-xs">
                                    {item.label}
                                  </span>
                                  <span className="text-[10px] text-slate-400 block line-clamp-1">
                                    {item.desc}
                                  </span>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Modal Footer Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  * Staff credentials will be saved and can be edited anytime under "Manage Staff".
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-black px-6 py-2.5 text-xs shadow-md transition-all active:scale-95"
                  >
                    {editingStaffId ? 'Update Staff Member' : 'Confirm & Add Staff'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
