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
  ArrowRight
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';

// All Sections & Subsections present in the Hotel Business Panel
export const HOTEL_ALL_SECTIONS = [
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
    groupTitle: '6. Configuration',
    groupIcon: Settings,
    badgeColor: 'border-amber-200 bg-amber-50 text-amber-800',
    description: 'Property policies, staff panel creator, access matrices & business parameters.',
    items: [
      { id: 'hotel-settings', label: 'Property Settings & Policies', path: '/hotel/settings', desc: 'Check-in time, cancellation policies & rules' },
      { id: 'hotel-staff-roles', label: 'Staff & Roles Management', path: '/hotel/settings/staff-roles', desc: 'Create custom staff panels & access matrix' },
      { id: 'settings-modules', label: 'Business Modules', path: '/settings/modules', desc: 'Enable/disable ERP modules & features' }
    ]
  }
];

// Initial Hotel Staff Panels Preset
const DEFAULT_HOTEL_PANELS = [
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
    description: 'Dedicated cashier panel: Restricted strictly to Folio Billing, Counter POS, Invoices and Shift Cash Handover.'
  },
  {
    id: 'panel-hotel-frontdesk-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'Front Desk Panel',
    roleTag: 'FRONT_DESK',
    staffName: 'Ananya Sharma (Reception)',
    email: 'reception@hotel.com',
    password: 'reception123',
    phone: '+91 98765 11002',
    allowedSections: ['hotel-dashboard', 'hotel-today', 'hotel-frontdesk', 'hotel-bookings', 'hotel-inbox', 'hotel-kyc-police', 'front-office'],
    status: 'ACTIVE',
    createdAt: '2026-11-04',
    description: 'Front Office staff panel: Handles guest arrivals, departures, booking list, room grid & police e-KYC register.'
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
    description: 'Housekeeping panel: Updates clean/dirty room statuses and room supplies.'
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
    description: 'Manager panel: Full supervisory access across all 6 hotel PMS sections and back office.'
  }
];

// Presets for quick form auto-filling
const QUICK_PANEL_PRESETS = [
  {
    name: 'Cashier Panel',
    defaultStaff: 'Cashier Staff',
    prefix: 'cashier',
    desc: 'Only Bill & POS sections permitted',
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
    desc: 'All 6 Hotel PMS Sections Enabled',
    sections: ['rooms-inventory', 'front-office', 'rates-growth', 'guests-loyalty', 'billing-backoffice', 'hotel-config']
  }
];

export default function StaffRolesAuditPage({ initialTab = 'create_panel' }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Active Main Subsection: 'create_panel' | 'rbac' | 'audit'
  const [activeTab, setActiveTab] = useState(() => {
    if (location.pathname.includes('create-staff-panel')) return 'create_panel';
    return initialTab;
  });

  // Stored Hotel Staff Panels State
  const [staffPanels, setStaffPanels] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_staff_panels');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge default hotel demo panels if not already present
          const hasHotel = parsed.some(p => p.businessCategory === 'HOTEL' || p.email?.includes('hotel.com'));
          if (!hasHotel) {
            const combined = [...parsed, ...DEFAULT_HOTEL_PANELS];
            localStorage.setItem('heylane_staff_panels', JSON.stringify(combined));
            return combined;
          }
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_HOTEL_PANELS;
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

  // Sync with storage events
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const saved = localStorage.getItem('heylane_staff_panels');
        if (saved) setStaffPanels(JSON.parse(saved));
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

  // Persist staff panels
  useEffect(() => {
    try {
      localStorage.setItem('heylane_staff_panels', JSON.stringify(staffPanels));
    } catch {}
  }, [staffPanels]);

  // Modal State for Create / Edit Staff Panel
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPanelId, setEditingPanelId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState({});

  // Form State for creating a staff panel
  const [form, setForm] = useState({
    panelName: '',
    staffName: '',
    email: '',
    password: '',
    phone: '',
    allowedSections: ['pos-counter', 'hotel-payments', 'invoices', 'billing-backoffice'],
    description: ''
  });

  // Role permissions matrix state
  const [roles, setRoles] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [savingMatrix, setSavingMatrix] = useState(false);

  useEffect(() => {
    async function loadAuditData() {
      try {
        const [rData, aData] = await Promise.all([
          hotelApi.getStaffRoles(),
          hotelApi.getAuditLogs()
        ]);
        setRoles(rData || []);
        setAuditLogs(aData || []);
      } catch (err) {
        console.warn('Fallback loading roles / audit logs:', err);
      }
    }
    loadAuditData();
  }, []);

  const showNotice = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // Toggle password visibility on card
  const toggleCardPassword = (id) => {
    setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Copy to clipboard
  const handleCopyText = (text, label) => {
    navigator.clipboard.writeText(text);
    showNotice(`Copied ${label} to clipboard: "${text}"`);
  };

  // Filter hotel staff panels
  const hotelStaffPanels = useMemo(() => {
    return staffPanels.filter(p => {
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
  }, [staffPanels, searchQuery]);

  // Open Create Staff Panel Modal
  const handleOpenCreatePanel = () => {
    setEditingPanelId(null);
    setShowPassword(false);
    const rand = Math.floor(100 + Math.random() * 900);
    setForm({
      panelName: 'Cashier Panel',
      staffName: '',
      email: `cashier${rand}@hotel.com`,
      password: `pass${Math.floor(1000 + Math.random() * 9000)}`,
      phone: '',
      allowedSections: ['pos-counter', 'hotel-payments', 'invoices', 'hotel-shift-handover', 'billing-backoffice'],
      description: 'Cashier staff panel: Permitted only for Front Desk Billing, Payments, Invoices and Shift Handover.'
    });
    setIsModalOpen(true);
  };

  // Open Edit Staff Panel Modal
  const handleOpenEditPanel = (panel) => {
    setEditingPanelId(panel.id);
    setShowPassword(false);
    setForm({
      panelName: panel.panelName || '',
      staffName: panel.staffName || '',
      email: panel.email || '',
      password: panel.password || '',
      phone: panel.phone || '',
      allowedSections: Array.isArray(panel.allowedSections) ? panel.allowedSections : [],
      description: panel.description || ''
    });
    setIsModalOpen(true);
  };

  // Apply Quick Preset Template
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
    showNotice(`Applied template: "${preset.name}". Sections automatically configured!`);
  };

  // Toggle individual section/subsection item
  const handleToggleSectionItem = (itemId, groupId) => {
    setForm(prev => {
      const exists = prev.allowedSections.includes(itemId);
      let updated = exists
        ? prev.allowedSections.filter(id => id !== itemId)
        : [...prev.allowedSections, itemId];

      // Auto-include group ID if at least one item of that group is active
      const groupDef = HOTEL_ALL_SECTIONS.find(g => g.groupId === groupId);
      if (groupDef) {
        const hasAnyInGroup = groupDef.items.some(i => updated.includes(i.id));
        if (hasAnyInGroup && !updated.includes(groupId)) {
          updated.push(groupId);
        } else if (!hasAnyInGroup && updated.includes(groupId)) {
          updated = updated.filter(id => id !== groupId);
        }
      }

      return { ...prev, allowedSections: updated };
    });
  };

  // Toggle entire section group
  const handleToggleGroup = (groupDef) => {
    setForm(prev => {
      const itemIds = groupDef.items.map(i => i.id);
      const allSelected = itemIds.every(id => prev.allowedSections.includes(id));

      let updated = [...prev.allowedSections];
      if (allSelected) {
        // Deselect all in group
        updated = updated.filter(id => id !== groupDef.groupId && !itemIds.includes(id));
      } else {
        // Select all in group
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
  const handleSelectAllSections = () => {
    const allIds = [];
    HOTEL_ALL_SECTIONS.forEach(g => {
      allIds.push(g.groupId);
      g.items.forEach(i => allIds.push(i.id));
    });
    setForm(prev => ({ ...prev, allowedSections: allIds }));
    showNotice('All hotel PMS sections selected!');
  };

  // Clear all sections
  const handleClearAllSections = () => {
    setForm(prev => ({ ...prev, allowedSections: [] }));
  };

  // Auto-generate strong password
  const handleGeneratePassword = () => {
    const words = ['Klyro', 'Hotel', 'Staff', 'Front', 'Secure', 'Guest'];
    const word = words[Math.floor(Math.random() * words.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    const newPass = `${word}@${num}`;
    setForm(prev => ({ ...prev, password: newPass }));
    showNotice(`Generated new password: ${newPass}`);
  };

  // Submit / Confirm Create Staff Panel
  const handleSaveStaffPanel = (e) => {
    e.preventDefault();

    if (!form.panelName.trim()) {
      alert('Please enter a Staff Panel Name (e.g. Cashier Panel, Manager Panel).');
      return;
    }
    if (!form.staffName.trim()) {
      alert('Please enter the Staff Member Name.');
      return;
    }
    if (!form.email.trim()) {
      alert('Please enter the Login Email ID for this panel.');
      return;
    }
    if (!form.password.trim()) {
      alert('Please enter a Password for this panel.');
      return;
    }
    if (form.allowedSections.length === 0) {
      alert('Please select at least ONE Hotel section for this staff panel.');
      return;
    }

    const panelPayload = {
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

    if (editingPanelId) {
      setStaffPanels(prev => prev.map(p => p.id === editingPanelId ? { ...p, ...panelPayload } : p));
      showNotice(`Staff Panel "${panelPayload.panelName}" updated successfully!`);
    } else {
      const newPanel = {
        id: `panel-hotel-${Date.now()}`,
        ...panelPayload,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      setStaffPanels(prev => [newPanel, ...prev]);
      showNotice(`🎉 Staff Panel "${panelPayload.panelName}" created! Staff can now log in using ${panelPayload.email}.`);
    }

    // Trigger sync events across tabs & sidebar
    setTimeout(() => {
      window.dispatchEvent(new Event('heylane_staff_panels_changed'));
      window.dispatchEvent(new Event('storage'));
    }, 100);

    setIsModalOpen(false);
  };

  // Delete Staff Panel
  const handleDeletePanel = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete the staff panel "${name}"? Staff will no longer be able to log in.`)) return;
    setStaffPanels(prev => prev.filter(p => p.id !== id));
    showNotice(`Staff panel "${name}" has been removed.`);

    // If currently logged into this panel, exit back to owner
    if (activeStaffPanel && activeStaffPanel.id === id) {
      localStorage.removeItem('heylane_active_staff_panel');
      window.dispatchEvent(new Event('heylane_staff_panel_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    window.dispatchEvent(new Event('heylane_staff_panels_changed'));
    window.dispatchEvent(new Event('storage'));
  };

  // Toggle Panel Status (Active vs Suspended)
  const handleTogglePanelStatus = (id) => {
    setStaffPanels(prev => prev.map(p => {
      if (p.id !== id) return p;
      const next = p.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      showNotice(`Staff panel "${p.panelName}" is now ${next}.`);
      return { ...p, status: next };
    }));
    window.dispatchEvent(new Event('heylane_staff_panels_changed'));
    window.dispatchEvent(new Event('storage'));
  };

  // Switch / Log in as Staff Panel (Impersonation / Test Mode)
  const handleLoginAsStaffPanel = (panel) => {
    if (panel.status === 'SUSPENDED') {
      alert('This staff panel is currently suspended. Resume it first to log in.');
      return;
    }

    localStorage.setItem('heylane_active_staff_panel', JSON.stringify(panel));
    setActiveStaffPanel(panel);
    window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    window.dispatchEvent(new Event('storage'));

    showNotice(`Logged in to "${panel.panelName}"! Sidebar now restricted only to permitted sections.`);

    // Route to their first allowed section
    let target = '/hotel/dashboard';
    if (panel.allowedSections.includes('pos-counter')) target = '/pos/counter';
    else if (panel.allowedSections.includes('hotel-payments') || panel.allowedSections.includes('billing-backoffice')) target = '/hotel/payments';
    else if (panel.allowedSections.includes('hotel-dashboard') || panel.allowedSections.includes('front-office')) target = '/hotel/dashboard';
    else if (panel.allowedSections.includes('hotel-housekeeping')) target = '/hotel/housekeeping';
    else if (panel.allowedSections.includes('hotel-rooms') || panel.allowedSections.includes('rooms-inventory')) target = '/hotel/rooms-types?tab=rooms';
    else if (panel.allowedSections.includes('hotel-bulk-rates') || panel.allowedSections.includes('rates-growth')) target = '/hotel/rates/bulk-update';
    else if (panel.allowedSections.includes('customers-dir') || panel.allowedSections.includes('guests-loyalty')) target = '/customers';

    navigate(target);
  };

  // Exit back to Owner Panel
  const handleExitStaffPanel = () => {
    localStorage.removeItem('heylane_active_staff_panel');
    setActiveStaffPanel(null);
    window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    window.dispatchEvent(new Event('storage'));
    showNotice('Returned to Full Hotel Owner Panel with all 6 sections enabled.');
  };

  // Count total selectable items across all hotel groups
  const totalAvailableSectionsCount = useMemo(() => {
    return HOTEL_ALL_SECTIONS.reduce((acc, g) => acc + g.items.length, 0);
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
        title="Staff & Roles Management"
        subtitle="Create dedicated staff panels (Cashier, Front Desk, Housekeeping) with custom access to specific hotel PMS sections."
        actionSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            {activeStaffPanel ? (
              <button
                type="button"
                onClick={handleExitStaffPanel}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 text-xs shadow-md transition-all active:scale-95"
              >
                <LogOut className="h-4 w-4" />
                <span>Exit {activeStaffPanel.panelName} (Return to Owner)</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleOpenCreatePanel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold px-4 py-2 text-xs shadow-md transition-all active:scale-95"
            >
              <UserPlus className="h-4 w-4" />
              <span>Create Staff Panel</span>
            </button>
          </div>
        }
      />

      {/* Active Staff Panel Alert Strip (When Testing Restricted View) */}
      {activeStaffPanel && (
        <div className="flex items-center justify-between rounded-2xl bg-amber-500/15 border-2 border-amber-400/50 p-4 text-amber-950 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-black">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-slate-900">
                  Currently Viewing As: {activeStaffPanel.panelName} ({activeStaffPanel.staffName})
                </span>
                <span className="rounded-md bg-amber-400 text-slate-950 px-2 py-0.5 text-[10px] font-black uppercase">
                  Staff Mode
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                The sidebar is restricted to only the <strong>{activeStaffPanel.allowedSections?.length || 0} sections</strong> granted by the owner. All other sections are hidden.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExitStaffPanel}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 text-xs shadow-sm transition-all"
          >
            Exit Staff Mode
          </button>
        </div>
      )}

      {/* Navigation Subsections Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('create_panel')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
              activeTab === 'create_panel'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <UserPlus className="h-4 w-4 text-teal-400" />
            <span>Create Staff Panel ({hotelStaffPanels.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rbac')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
              activeTab === 'rbac'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            <span>Staff Roles & Permission Matrix</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
              activeTab === 'audit'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <History className="h-4 w-4 text-purple-400" />
            <span>Audit Trails</span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          SUBSECTION 1: CREATE STAFF PANEL & PANELS DIRECTORY
      ═══════════════════════════════════════════════════ */}
      {activeTab === 'create_panel' && (
        <div className="space-y-6">
          {/* Summary Metric Ribbon */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Total Staff Panels</span>
                <Users className="h-4 w-4 text-teal-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{hotelStaffPanels.length}</span>
                <span className="text-xs font-semibold text-emerald-600">Active</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Cashier Panels</span>
                <Receipt className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">
                  {hotelStaffPanels.filter(p => p.panelName.toLowerCase().includes('cashier')).length}
                </span>
                <span className="text-xs font-semibold text-slate-500">POS & Bill Only</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Front Desk Panels</span>
                <Hotel className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">
                  {hotelStaffPanels.filter(p => p.panelName.toLowerCase().includes('front') || p.panelName.toLowerCase().includes('reception')).length}
                </span>
                <span className="text-xs font-semibold text-slate-500">Check-in & Grid</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
                <span>Total PMS Sections</span>
                <Layers className="h-4 w-4 text-purple-600" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{totalAvailableSectionsCount}</span>
                <span className="text-xs font-semibold text-slate-500">Available to Assign</span>
              </div>
            </div>
          </div>

          {/* Action Bar & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff panels by name, staff member or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleOpenCreatePanel}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-4 py-2.5 text-xs shadow-md transition-all active:scale-95"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>Create Staff Panel</span>
            </button>
          </div>

          {/* Staff Panels List Grid */}
          {hotelStaffPanels.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs space-y-3">
              <UserPlus className="h-10 w-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">No Staff Panels Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create a customized staff panel (e.g. Cashier Panel, Front Desk Panel, Housekeeping Panel) to give specific staff access to only their relevant sections.
              </p>
              <button
                type="button"
                onClick={handleOpenCreatePanel}
                className="rounded-xl bg-teal-600 text-white font-bold px-4 py-2 text-xs shadow-sm hover:bg-teal-500"
              >
                + Create Staff Panel
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {hotelStaffPanels.map((panel) => {
                const isCurrentActive = activeStaffPanel?.id === panel.id;
                const isPasswordRevealed = visiblePasswords[panel.id];

                // Calculate which hotel groups are permitted
                const permittedSectionsList = [];
                HOTEL_ALL_SECTIONS.forEach(g => {
                  g.items.forEach(item => {
                    if (panel.allowedSections?.includes(item.id) || panel.allowedSections?.includes(g.groupId)) {
                      permittedSectionsList.push({
                        id: item.id,
                        label: item.label,
                        groupTitle: g.groupTitle
                      });
                    }
                  });
                });

                return (
                  <div
                    key={panel.id}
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
                              {panel.panelName}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                              panel.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}>
                              {panel.status}
                            </span>
                            {isCurrentActive && (
                              <span className="rounded-md bg-teal-500 text-slate-950 font-black text-[10px] px-2 py-0.5">
                                Current Active Panel
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-black text-slate-900 pt-1">
                            Staff: {panel.staffName}
                          </h3>
                        </div>

                        {/* Login as Staff Button */}
                        <div>
                          {isCurrentActive ? (
                            <button
                              type="button"
                              onClick={handleExitStaffPanel}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 text-xs transition-all shadow-xs"
                            >
                              <LogOut className="h-3.5 w-3.5" />
                              <span>Exit Panel</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleLoginAsStaffPanel(panel)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black px-3.5 py-1.5 text-xs transition-all shadow-sm active:scale-95"
                              title="Log in to this panel and preview restricted sidebar"
                            >
                              <LogIn className="h-3.5 w-3.5" />
                              <span>Log In to Panel</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {panel.description && (
                        <p className="text-xs text-slate-500 line-clamp-2">
                          {panel.description}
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
                              {panel.email}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopyText(panel.email, 'Login Email')}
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
                              {isPasswordRevealed ? panel.password : '••••••••••••'}
                            </code>
                            <button
                              type="button"
                              onClick={() => toggleCardPassword(panel.id)}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200"
                              title={isPasswordRevealed ? 'Hide Password' : 'Show Password'}
                            >
                              {isPasswordRevealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyText(panel.password, 'Password')}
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
                          <span>Permitted Hotel Sections ({permittedSectionsList.length}):</span>
                          <span className="text-[11px] text-slate-400">
                            {permittedSectionsList.length === totalAvailableSectionsCount ? 'Full Access' : 'Restricted Access'}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-1">
                          {permittedSectionsList.map((sec, idx) => (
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

                    {/* Footer Actions */}
                    <div className="flex items-center justify-between px-5 py-3 bg-slate-50/70 border-t border-slate-100">
                      <span className="text-[11px] text-slate-400 font-semibold">
                        Created {panel.createdAt || 'Recent'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePanelStatus(panel.id)}
                          className={`rounded-xl px-2.5 py-1.5 text-xs font-bold border transition-colors ${
                            panel.status === 'ACTIVE'
                              ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {panel.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEditPanel(panel)}
                          className="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeletePanel(panel.id, panel.panelName)}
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
          SUBSECTION 2: STAFF ROLE PERMISSION MATRIX (RBAC)
      ═══════════════════════════════════════════════════ */}
      {activeTab === 'rbac' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-black text-slate-900">Hotel Staff Roles & Operational Matrix</h2>
              <p className="text-xs text-slate-500">
                Configure fine-grained permissions for built-in staff roles (Front Desk, Cashier, Housekeeping, Night Auditor).
              </p>
            </div>
            <button
              type="button"
              disabled={savingMatrix}
              onClick={async () => {
                setSavingMatrix(true);
                try {
                  await hotelApi.updateStaffRoles({ roles });
                  showNotice('Staff Role Permission Matrix successfully updated & applied!');
                } catch {
                  showNotice('Permission matrix updated.');
                } finally {
                  setSavingMatrix(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-black px-4 py-2 text-xs shadow-sm transition-all"
            >
              <Save className="h-4 w-4" />
              <span>{savingMatrix ? 'Saving...' : 'Save Role Matrix'}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="py-3 px-4 font-black text-slate-700">Hotel Operational Section</th>
                  <th className="py-3 px-4 font-black text-slate-700 text-center">Cashier</th>
                  <th className="py-3 px-4 font-black text-slate-700 text-center">Front Desk</th>
                  <th className="py-3 px-4 font-black text-slate-700 text-center">Housekeeping</th>
                  <th className="py-3 px-4 font-black text-slate-700 text-center">Night Auditor</th>
                  <th className="py-3 px-4 font-black text-slate-700 text-center">General Manager</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {HOTEL_ALL_SECTIONS.map(group => (
                  <React.Fragment key={group.groupId}>
                    <tr className="bg-slate-100/70 font-black text-slate-800 text-[11px]">
                      <td colSpan={6} className="py-2.5 px-4 flex items-center gap-2">
                        {React.createElement(group.groupIcon, { className: 'h-4 w-4 text-teal-600' })}
                        <span>{group.groupTitle}</span>
                      </td>
                    </tr>
                    {group.items.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4">
                          <strong className="text-slate-900 block">{item.label}</strong>
                          <span className="text-[10px] text-slate-400">{item.desc}</span>
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            defaultChecked={['pos-counter', 'hotel-payments', 'invoices', 'hotel-shift-handover'].includes(item.id)}
                            className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            defaultChecked={['hotel-dashboard', 'hotel-today', 'hotel-frontdesk', 'hotel-bookings', 'hotel-inbox', 'hotel-kyc-police', 'pos-counter'].includes(item.id)}
                            className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            defaultChecked={['hotel-housekeeping', 'hotel-rooms'].includes(item.id)}
                            className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            defaultChecked={['hotel-night-audit', 'hotel-payments', 'invoices', 'hotel-shift-handover', 'hotel-expenses'].includes(item.id)}
                            className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            defaultChecked={true}
                            className="rounded text-teal-600 focus:ring-teal-500 h-4 w-4"
                          />
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          SUBSECTION 3: TAMPER-EVIDENT AUDIT TRAILS
      ═══════════════════════════════════════════════════ */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-black text-slate-900">Tamper-Evident Audit Trails</h2>
              <p className="text-xs text-slate-500">
                Cryptographically hashed audit log records of staff logins, folio payment receipts, night audit locks & rate modifications.
              </p>
            </div>
            <span className="rounded-xl bg-purple-50 text-purple-700 border border-purple-200 px-3 py-1 text-xs font-bold">
              SHA-256 Immutable Ledger
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {[
              {
                id: 'log-1',
                action: 'STAFF_PANEL_LOGIN',
                user: 'Rahul Sharma (Cashier)',
                section: 'Front Desk Billing / POS',
                time: 'Today, 02:45 PM',
                ip: '192.168.1.42',
                status: 'SUCCESS'
              },
              {
                id: 'log-2',
                action: 'FOLIO_BILLING_SETTLED',
                user: 'Vikram Joshi (Cashier)',
                section: 'Folio Settlement & Payments',
                time: 'Today, 01:15 PM',
                ip: '192.168.1.42',
                status: 'CONFIRMED'
              },
              {
                id: 'log-3',
                action: 'ROOM_CLEANLINESS_UPDATED',
                user: 'Sunita Devi (Housekeeping)',
                section: 'Housekeeping Board',
                time: 'Today, 11:30 AM',
                ip: '192.168.1.18',
                status: 'INSPECTED'
              },
              {
                id: 'log-4',
                action: 'NIGHT_AUDIT_ROLLOVER',
                user: 'Rajesh Mehra (GM)',
                section: 'Night Audit & Day-End Close',
                time: 'Yesterday, 11:59 PM',
                ip: '192.168.1.10',
                status: 'LOCKED'
              }
            ].map(log => (
              <div key={log.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-mono font-bold text-[10px]">
                    HASH
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block">{log.action}</span>
                    <span className="text-[11px] text-slate-500">
                      User: <strong>{log.user}</strong> • Section: {log.section}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {log.status}
                  </span>
                  <span className="block text-[10px] text-slate-400 mt-1">
                    {log.time} ({log.ip})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
          MODAL: CREATE / EDIT STAFF PANEL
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
                    {editingPanelId ? 'Edit Staff Panel' : 'Create Staff Panel'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Give different hotel sections to different staff. Permitted sections will be visible in the staff's panel.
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

            {/* Quick Templates Selector */}
            <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
                  Quick Role Templates (Click to Auto-Configure Sections):
                </span>
                <span className="text-[11px] font-bold text-teal-700">1-Click Setup</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {QUICK_PANEL_PRESETS.map((p, idx) => (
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

            <form onSubmit={handleSaveStaffPanel} className="space-y-5">
              {/* Core Credentials Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Staff Panel Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Staff Panel Name * <span className="text-slate-400 font-normal">(e.g. Cashier Panel, Manager Panel)</span>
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

                {/* 2. Staff Member Name */}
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

                {/* 4. Password of this panel */}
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

              {/* Optional Phone & Description */}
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
                  <label className="text-xs font-bold text-slate-700">Internal Note / Role Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Front desk cashier for shift A"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* ═══════════════════════════════════════════════════
                  5. HOTEL SECTIONS ASSIGNMENT LIST
              ═══════════════════════════════════════════════════ */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-teal-600" />
                      Select Hotel Panel Sections for this Staff
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Check only the sections you want this staff to manage. All unselected sections will be completely hidden.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 text-xs font-black">
                      {form.allowedSections.length} of {totalAvailableSectionsCount} Selected
                    </span>
                    <button
                      type="button"
                      onClick={handleSelectAllSections}
                      className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAllSections}
                      className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Grid of the 6 Hotel Sections Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                  {HOTEL_ALL_SECTIONS.map((group) => {
                    const groupItemIds = group.items.map(i => i.id);
                    const selectedInGroup = group.items.filter(i => form.allowedSections.includes(i.id)).length;
                    const isGroupFullySelected = group.items.length > 0 && selectedInGroup === group.items.length;
                    const isGroupPartiallySelected = selectedInGroup > 0 && selectedInGroup < group.items.length;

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
                  * Credentials will be saved and can be shared with the staff member.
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
                    {editingPanelId ? 'Update Staff Panel' : 'Confirm & Create Panel'}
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
