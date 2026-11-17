import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore, ROLES } from '@/shared/store/mockSessionStore';
import {
  Store,
  CreditCard,
  Hotel,
  Award,
  ArrowRight,
  ShieldCheck,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  FileCheck2,
  ArrowLeft,
  Users,
  Shield,
  LogIn
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';
import { marketingHomeUrl } from '@/config/siteUrls';
import { getCategoryLandingRoute, getStaffPrimaryRoute } from '@/config/sidebarConfig';
import { setAuthAccessToken } from '@/core/api/httpClient';

const DEFAULT_STAFF_PANELS = [
  {
    id: 'panel-cashier-1',
    businessCategory: 'CAFE',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-cafe-1',
    panelName: 'Cashier Panel',
    roleTag: 'CASHIER',
    staffName: 'Rahul Sharma',
    email: 'cashier@cafe.com',
    password: 'cashier123',
    phone: '+91 98765 11223',
    allowedSections: ['billing'],
    status: 'ACTIVE',
    createdAt: '2026-11-01'
  },
  {
    id: 'panel-kitchen-1',
    businessCategory: 'CAFE',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-cafe-1',
    panelName: 'Kitchen Chef Panel',
    roleTag: 'KITCHEN CHEF',
    staffName: 'Chef Vikram',
    email: 'kitchen@cafe.com',
    password: 'chef123',
    phone: '+91 98765 44556',
    allowedSections: ['table-management'],
    status: 'ACTIVE',
    createdAt: '2026-11-01'
  },
  {
    id: 'panel-captain-1',
    businessCategory: 'CAFE',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-cafe-1',
    panelName: 'Floor Captain Panel',
    roleTag: 'FLOOR CAPTAIN',
    staffName: 'Amit Verma',
    email: 'captain@cafe.com',
    password: 'captain123',
    phone: '+91 98765 77889',
    allowedSections: ['billing', 'table-management'],
    status: 'ACTIVE',
    createdAt: '2026-11-01'
  },
  {
    id: 'panel-manager-1',
    businessCategory: 'CAFE',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-cafe-1',
    panelName: 'Store Manager Panel',
    roleTag: 'MANAGER',
    staffName: 'Priya Patel',
    email: 'manager@cafe.com',
    password: 'manager123',
    phone: '+91 98765 99001',
    allowedSections: ['inventory', 'billing', 'loyalty', 'table-management'],
    status: 'ACTIVE',
    createdAt: '2026-10-28'
  },
  {
    id: 'panel-hotel-cashier-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'Cashier Panel',
    roleTag: 'CASHIER',
    staffName: 'Vikram Joshi (Cashier)',
    email: 'cashier@hotel.com',
    password: 'cashier123',
    phone: '+91 98765 11001',
    allowedSections: ['pos-counter', 'hotel-payments', 'invoices', 'hotel-shift-handover'],
    status: 'ACTIVE',
    createdAt: '2026-11-04'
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
    allowedSections: ['hotel-today', 'hotel-frontdesk', 'hotel-bookings', 'hotel-inbox', 'hotel-kyc-police'],
    status: 'ACTIVE',
    createdAt: '2026-11-04'
  },
  {
    id: 'panel-hotel-housekeeping-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'Housekeeping Panel',
    roleTag: 'HOUSEKEEPING',
    staffName: 'Sunita Bai',
    email: 'housekeeping@hotel.com',
    password: 'housekeeping123',
    phone: '+91 98765 11003',
    allowedSections: ['hotel-housekeeping', 'hotel-rooms'],
    status: 'ACTIVE',
    createdAt: '2026-11-04'
  },
  {
    id: 'panel-hotel-manager-1',
    businessCategory: 'HOTEL',
    businessEmail: 'subrajitj44@gmail.com',
    businessId: 'biz-hotel-1',
    panelName: 'Hotel General Manager Panel',
    roleTag: 'MANAGER',
    staffName: 'Rajesh Mehra (GM)',
    email: 'manager@hotel.com',
    password: 'manager123',
    phone: '+91 98765 11004',
    allowedSections: ['rooms-inventory', 'front-office', 'rates-growth', 'guests-loyalty', 'billing-backoffice'],
    status: 'ACTIVE',
    createdAt: '2026-11-04'
  }
];

export const getStoredStaffPanels = () => {
  if (typeof window === 'undefined') return DEFAULT_STAFF_PANELS;
  try {
    const raw = localStorage.getItem('heylane_staff_panels');
    if (raw === null) {
      localStorage.setItem('heylane_staff_panels', JSON.stringify(DEFAULT_STAFF_PANELS));
      return DEFAULT_STAFF_PANELS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_STAFF_PANELS;
  }
};

export const getStaffPanelsForBusiness = (category, ownerEmail, businessId) => {
  const panels = getStoredStaffPanels();
  const normCat = String(category || '').trim().toUpperCase();
  const normEmail = String(ownerEmail || '').trim().toLowerCase();

  return panels.filter((p) => {
    // 1. If explicit businessId matches
    if (businessId && p.businessId && p.businessId === businessId) return true;
    // 2. If explicit business email matches and category matches
    if (p.businessEmail && normEmail && p.businessEmail.toLowerCase().trim() === normEmail) {
      if (!p.businessCategory || p.businessCategory.toUpperCase() === normCat) return true;
    }
    // 3. If explicit business category matches (and not a default cafe/hotel panel belonging to another category)
    if (p.businessCategory && p.businessCategory.toUpperCase() === normCat) {
      if (normCat !== 'CAFE' && (p.id?.startsWith('panel-cashier') || p.id?.startsWith('panel-kitchen') || p.id?.startsWith('panel-captain') || p.id?.startsWith('panel-manager'))) {
        return false;
      }
      return true;
    }

    // 4. Default demo staff panels belong ONLY to CAFE
    const isDefaultCafeStaff =
      p.id?.startsWith('panel-cashier') ||
      p.id?.startsWith('panel-kitchen') ||
      p.id?.startsWith('panel-captain') ||
      p.id?.startsWith('panel-manager') ||
      p.email?.toLowerCase().includes('@cafe.com');

    if (isDefaultCafeStaff) {
      return normCat === 'CAFE' || normEmail.includes('cafe');
    }

    // 5. Default demo staff panels for HOTEL
    const isDefaultHotelStaff =
      p.id?.startsWith('panel-hotel') ||
      p.email?.toLowerCase().includes('@hotel.com');

    if (isDefaultHotelStaff) {
      return normCat === 'HOTEL' || normEmail.includes('hotel');
    }

    return false;
  });
};

export default function LoginPage() {
  const navigate = useNavigate();
  const { setRole } = useMockSessionStore();
  const { loginWithPassword, verifyOtp, sendOtp, clearError } = useAuthStore();

  const [authMode, setAuthMode] = useState('password'); // 'phone' | 'password'
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedRole, setSelectedRole] = useState('OWNER');

  // Sub-staff stored panels state with storage listener
  const [staffPanels, setStaffPanels] = useState(() => getStoredStaffPanels());

  React.useEffect(() => {
    const handleSync = () => {
      setStaffPanels(getStoredStaffPanels());
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('heylane_staff_panels_changed', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('heylane_staff_panels_changed', handleSync);
    };
  }, []);

  // Multi-step workspace selection (Owner vs Staff)
  const [loginStep, setLoginStep] = useState('CREDENTIALS'); // 'CREDENTIALS' | 'CHOOSE_PANEL' | 'STAFF_LOGIN'
  const [pendingOwnerData, setPendingOwnerData] = useState(null);

  // Staff Login Form state
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffError, setStaffError] = useState('');

  const handleOtpChange = (index, val) => {
    if (val.length > 1) val = val[0];
    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);
    // Auto focus next
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    clearError();
    try {
      await sendOtp(phone);
      setOtpSent(true);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const activateStaffAndNavigate = (matchedStaff) => {
    localStorage.setItem('heylane_active_staff_panel', JSON.stringify(matchedStaff));
    window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    window.dispatchEvent(new Event('storage'));

    const targetRoute = getStaffPrimaryRoute(matchedStaff, '/pos/counter');
    navigate(targetRoute, { replace: true });
  };

  const executeOwnerLogin = async (ownerEmail, ownerPassword, explicitLanding) => {
    try {
      setRole('OWNER');
      localStorage.removeItem('heylane_active_staff_panel');
      if (pendingOwnerData?.businessCategory) {
        localStorage.setItem('klyro_business_category', pendingOwnerData.businessCategory);
      }
      window.dispatchEvent(new Event('heylane_staff_panel_changed'));
      window.dispatchEvent(new Event('storage'));

      const target = explicitLanding || pendingOwnerData?.businessLanding || getCategoryLandingRoute(pendingOwnerData?.businessCategory || 'CAFE');
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMessage(err?.message || 'Authentication error.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOwnerPanel = () => {
    const landing = pendingOwnerData?.businessLanding || getCategoryLandingRoute(pendingOwnerData?.businessCategory || 'CAFE');
    executeOwnerLogin(pendingOwnerData?.email, pendingOwnerData?.password, landing);
  };

  const handleStaffLoginSubmit = (e) => {
    e.preventDefault();
    setStaffError('');

    const activeCat = pendingOwnerData?.businessCategory || 'CAFE';
    const allowedStaff = pendingOwnerData?.staffPanels || getStaffPanelsForBusiness(activeCat, pendingOwnerData?.email);

    const matched = allowedStaff.find(
      (p) =>
        (p.email.toLowerCase().trim() === staffEmail.toLowerCase().trim() ||
         p.panelName.toLowerCase().trim() === staffEmail.toLowerCase().trim()) &&
        p.password === staffPassword &&
        p.status !== 'SUSPENDED'
    );

    if (!matched) {
      setStaffError('Invalid staff email or password for this business. Please verify credentials created by the owner in Staff & Roles Management.');
      return;
    }

    activateStaffAndNavigate(matched);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    clearError();

    const allStoredPanels = getStoredStaffPanels();

    try {
      if (authMode === 'password') {
        const inputEmail = email.trim();
        if (!inputEmail || !password) {
          setErrorMessage('Please enter both business email and password.');
          setLoading(false);
          return;
        }

        // Check: If someone enters a staff account directly on the main owner form, block direct login
        const isStaffAccount = allStoredPanels.some(
          (p) => p.email.toLowerCase().trim() === inputEmail.toLowerCase()
        );
        if (isStaffAccount) {
          setErrorMessage('Staff accounts cannot sign in here directly. The Business Owner must sign in first with their owner ID and password.');
          setLoading(false);
          return;
        }

        // 1. Authenticate owner with backend or mock store
        let isSuccess = false;
        let authUser = null;
        try {
          isSuccess = await loginWithPassword(inputEmail, password);
          if (isSuccess) {
            authUser = useAuthStore.getState().user;
          }
        } catch (err) {
          isSuccess = false;
        }

        if (!isSuccess) {
          // Dynamic offline / demo fallback based on entered email
          const lower = inputEmail.toLowerCase();
          let cat = 'CAFE';
          let ownerName = 'Business Owner';
          let storeName = 'Business Store';

          if (lower.includes('hotel') || lower.includes('stay') || lower.includes('resort') || lower.includes('lodge')) {
            cat = 'HOTEL';
            ownerName = 'Kalinga Residency Owner';
            storeName = 'Hotel Business Panel';
          } else if (lower.includes('restaurant') || lower.includes('dine') || lower.includes('kitchen') || lower.includes('chef')) {
            cat = 'RESTAURANT';
            ownerName = 'Restaurant Owner';
            storeName = 'Restaurant Business Panel';
          } else if (lower.includes('pharmacy') || lower.includes('med') || lower.includes('chemist') || lower.includes('drug')) {
            cat = 'PHARMACY';
            ownerName = 'Sanjeevani MedStore Owner';
            storeName = 'Pharmacy Business Panel';
          } else if (lower.includes('kirana') || lower.includes('retail') || lower.includes('grocery') || lower.includes('supermarket')) {
            cat = 'KIRANA';
            ownerName = 'Kirana Store Owner';
            storeName = 'Retail Business Panel';
          } else if (lower.includes('custom') || lower.includes('costume')) {
            cat = 'CUSTOM';
            ownerName = 'Custom Store Owner';
            storeName = 'Custom Business Panel';
          } else if (lower.includes('salon') || lower.includes('spa') || lower.includes('parlour') || lower.includes('beauty')) {
            cat = 'SALON';
            ownerName = 'Salon Business Owner';
            storeName = 'Luxe Salon & Spa Panel';
          } else {
            cat = 'CAFE';
            ownerName = 'Vikramaditya Mohapatra (Café Owner)';
            storeName = 'Café Business Panel';
          }

          authUser = {
            id: `user-${cat.toLowerCase()}-owner`,
            email: inputEmail,
            name: ownerName,
            role: 'BUSINESS_ADMIN',
            membershipRole: 'OWNER',
            businessId: `biz-${cat.toLowerCase()}-1`,
            businessCategory: cat,
            business: {
              id: `biz-${cat.toLowerCase()}-1`,
              name: storeName,
              role: 'OWNER',
              category: cat
            }
          };

          localStorage.setItem('user', JSON.stringify(authUser));
          localStorage.setItem('accessToken', 'mock-owner-token');
          localStorage.setItem('klyro_business_category', cat);
          setAuthAccessToken('mock-owner-token');
          useAuthStore.setState({ user: authUser, accessToken: 'mock-owner-token', initialized: true });
        }

        const activeCat = (
          authUser?.businessCategory ||
          authUser?.business?.category ||
          authUser?.memberships?.[0]?.business?.category ||
          (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
          'CAFE'
        ).toUpperCase();
        localStorage.setItem('klyro_business_category', activeCat);
        const landingRoute = getCategoryLandingRoute(activeCat);

        // 2. Check if sub-staff panels actually exist for THIS specific business
        const businessStaff = getStaffPanelsForBusiness(
          activeCat,
          authUser?.email,
          authUser?.businessId || authUser?.business?.id
        );

        if (!businessStaff || businessStaff.length === 0) {
          // NO SUB-STAFF CREATED YET (e.g. Hotel ID or any business where no staff was created)
          // DIRECTLY OPEN THE MAIN BUSINESS OWNER DASHBOARD!
          setRole('OWNER');
          localStorage.removeItem('heylane_active_staff_panel');
          window.dispatchEvent(new Event('heylane_staff_panel_changed'));
          window.dispatchEvent(new Event('storage'));
          navigate(landingRoute, { replace: true });
          return;
        }

        // SUB-STAFF EXISTS FOR THIS BUSINESS (e.g. Café where staff was configured)
        // Show choice screen for this business!
        setPendingOwnerData({
          user: authUser,
          email: authUser.email || inputEmail,
          name: authUser.name || 'Business Owner',
          businessName: authUser.business?.name || `${activeCat} Business Panel`,
          businessCategory: activeCat,
          businessLanding: landingRoute,
          staffPanels: businessStaff
        });
        setLoginStep('CHOOSE_PANEL');
      } else {
        // OTP login flow
        const otpCode = otp.join('');
        if (otpCode.length < 6) {
          setErrorMessage('Please enter all 6 digits of the OTP code.');
          setLoading(false);
          return;
        }

        let isSuccess = false;
        let authUser = null;
        try {
          isSuccess = await verifyOtp(phone, otpCode);
          if (isSuccess) {
            authUser = useAuthStore.getState().user;
          }
        } catch (err) {
          isSuccess = false;
        }

        if (!isSuccess) {
          const cat = 'CAFE';
          authUser = {
            id: `user-${phone}`,
            email: `phone_${phone}@klyro.local`,
            phone,
            name: 'Store Owner',
            role: 'BUSINESS_ADMIN',
            membershipRole: 'OWNER',
            businessId: 'biz-phone-1',
            businessCategory: cat,
            business: {
              id: 'biz-phone-1',
              name: 'Store Panel',
              role: 'OWNER',
              category: cat
            }
          };
          localStorage.setItem('user', JSON.stringify(authUser));
          localStorage.setItem('accessToken', 'mock-owner-token');
          localStorage.setItem('klyro_business_category', cat);
          setAuthAccessToken('mock-owner-token');
          useAuthStore.setState({ user: authUser, accessToken: 'mock-owner-token', initialized: true });
        }

        const activeCat = (
          authUser?.businessCategory ||
          authUser?.business?.category ||
          authUser?.memberships?.[0]?.business?.category ||
          (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : null) ||
          'CAFE'
        ).toUpperCase();
        localStorage.setItem('klyro_business_category', activeCat);
        const landingRoute = getCategoryLandingRoute(activeCat);

        const businessStaff = getStaffPanelsForBusiness(
          activeCat,
          authUser?.email,
          authUser?.businessId || authUser?.business?.id
        );

        if (!businessStaff || businessStaff.length === 0) {
          setRole('OWNER');
          localStorage.removeItem('heylane_active_staff_panel');
          window.dispatchEvent(new Event('heylane_staff_panel_changed'));
          window.dispatchEvent(new Event('storage'));
          navigate(landingRoute, { replace: true });
          return;
        }

        setPendingOwnerData({
          user: authUser,
          phone,
          email: authUser.email,
          name: authUser.name || 'Business Owner',
          businessName: authUser.business?.name || `${activeCat} Business Panel`,
          businessCategory: activeCat,
          businessLanding: landingRoute,
          staffPanels: businessStaff
        });
        setLoginStep('CHOOSE_PANEL');
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden font-sans text-slate-800 grid grid-cols-1 lg:grid-cols-12 min-h-[620px] animate-in fade-in duration-200">
      {/* ── LEFT PANEL: Hero & Value Proposition (6 cols) ── */}
      <div className="lg:col-span-6 bg-gradient-to-br from-[#0B3328] via-[#004D39] to-[#007F5F] text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        {/* Background Decorative Rings */}
        <div className="absolute inset-0 pointer-events-none opacity-10">
          <svg className="w-full h-full object-cover" fill="none" viewBox="0 0 800 800">
            <circle cx="400" cy="400" r="320" stroke="currentColor" strokeDasharray="8 8" strokeWidth="1.5" />
            <circle cx="400" cy="400" r="220" stroke="currentColor" strokeWidth="1" />
            <path d="M0 400H800M400 0V800" stroke="currentColor" strokeWidth="1.5" />
            <rect height="300" rx="40" stroke="currentColor" strokeWidth="2" width="300" x="250" y="250" />
          </svg>
        </div>
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-[#007F5F]/30 blur-3xl pointer-events-none" />

        {/* Top Branding Pill */}
        <div className="relative z-10 space-y-4">
          <a href={marketingHomeUrl} className="flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" aria-label="Back to HeyLane home">
            <div className="h-10 w-10 rounded-xl bg-[#004D39] border border-white/20 p-1 flex items-center justify-center shrink-0 shadow-lg">
              <img
                src="/brand/01-SVG/HeyLane-Symbol.svg"
                alt="HeyLane"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <img
                src="/brand/01-SVG/HeyLane-Business-Reverse.svg"
                alt="HeyLane Business"
                className="h-6 w-auto object-contain"
              />
              <div className="text-[10px] text-emerald-200 font-semibold tracking-wider uppercase mt-0.5">
                Unified Commercial ERP & POS
              </div>
            </div>
          </a>

          <div className="pt-2">
            <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-widest block mb-1">
              Next-Gen POS & Hospitality Suite
            </span>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-snug">
              All-in-one operating platform for modern Indian businesses.
            </h1>
            <p className="text-xs lg:text-sm text-white/85 mt-2 leading-relaxed max-w-md">
              Purpose-built for resilient 16-hour shifts. Powering high-speed billing counters, multi-tier hotel room grids, GST e-invoicing, and customer retention.
            </p>
          </div>
        </div>

        {/* 3 High-Impact Value Proposition Cards */}
        <div className="relative z-10 space-y-3 my-6">
          {/* Item 1 */}
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-start gap-3">
            <div className="p-2 rounded-xl bg-white/15 text-white shrink-0 mt-0.5">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white">Fast Billing & Inventory</h3>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#F59E0B]/20 text-[#F59E0B] font-semibold border border-[#F59E0B]/30">
                  F2 Blitz
                </span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5 leading-relaxed">
                Sub-second thermal bill generation, GST e-invoicing auto-sync, kitchen display routing, and low-stock replenishment alerts.
              </p>
            </div>
          </div>

          {/* Item 2 */}
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-start gap-3">
            <div className="p-2 rounded-xl bg-white/15 text-white shrink-0 mt-0.5">
              <Hotel className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white">Hotel PMS & Room Grid</h3>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-400/20 text-emerald-200 font-semibold border border-emerald-400/30">
                  Live Tape Chart
                </span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5 leading-relaxed">
                Real-time room occupancy matrix, 45-second guest check-in with digital Aadhaar scan, and consolidated checkout folios.
              </p>
            </div>
          </div>

          {/* Item 3 */}
          <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-start gap-3">
            <div className="p-2 rounded-xl bg-white/15 text-white shrink-0 mt-0.5">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-white">Automated WhatsApp Loyalty</h3>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#F59E0B]/20 text-[#F59E0B] font-semibold border border-[#F59E0B]/30">
                  3.8x Retention
                </span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5 leading-relaxed">
                Zero-friction digital bill receipts on WhatsApp, points accrual, and festive rewards driving repeat footfalls.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Proof Metrics */}
        <div className="relative z-10 pt-2 border-t border-white/20 flex items-center justify-between text-xs text-white/70">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span className="text-[11px] text-white/80">GST Ready · ISO 27001 Certified</span>
          </div>
          <div className="text-[11px] font-mono text-white/70">
            HeyLane Core v4.2
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL: Sign In Form (6 cols) ── */}
      <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-between bg-white">
        <div>
          {loginStep === 'CREDENTIALS' && (
            <>
              {/* Header Title */}
              <div className="space-y-1 mb-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl lg:text-2xl font-black text-[#1F2937] tracking-tight">
                    Sign in to your store
                  </h2>
                  <span className="text-[11px] font-semibold text-[#004D39] bg-[#E8F5E9] border border-[#007F5F]/20 px-2.5 py-1 rounded-full">
                    Business Admin
                  </span>
                </div>
                <p className="text-xs text-[#4B5563]">
                  Access your POS terminals, inventory ledger, and multi-vertical analytics.
                </p>
              </div>

              {/* Error Banner */}
              {errorMessage && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-[#DC2626] text-xs font-medium flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-[#DC2626] shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Mode Switcher Tabs (Phone OTP vs Password) */}
              <div className="flex rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] p-1 mb-6 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('phone');
                    setOtpSent(false);
                    setErrorMessage('');
                  }}
                  className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${
                    authMode === 'phone'
                      ? 'bg-white text-[#1F2937] shadow-xs border border-[#E5E7EB]'
                      : 'text-[#4B5563] hover:text-[#1F2937]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Instant OTP (WhatsApp / SMS)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('password');
                    setErrorMessage('');
                  }}
                  className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${
                    authMode === 'password'
                      ? 'bg-white text-[#1F2937] shadow-xs border border-[#E5E7EB]'
                      : 'text-[#4B5563] hover:text-[#1F2937]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email & Password</span>
                </button>
              </div>

              {/* Form Area */}
              {authMode === 'phone' ? (
                !otpSent ? (
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Registered Mobile Number
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs font-bold text-slate-400 border-r border-slate-200 pr-2">
                          +91
                        </span>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="98450 12345"
                          className="w-full pl-14 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition-all"
                          required
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        An OTP will be delivered to your registered WhatsApp and SMS.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs tracking-wide shadow-md shadow-teal-700/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                    >
                      <span>{loading ? 'Sending Verification Code...' : 'Get OTP Code'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold text-slate-700">
                          Enter 6-Digit OTP Code
                        </label>
                        <button
                          type="button"
                          onClick={() => setOtpSent(false)}
                          className="text-[11px] text-teal-700 font-semibold hover:underline"
                        >
                          Change (+91 {phone})
                        </button>
                      </div>
                      <div className="flex gap-2 justify-between">
                        {otp.map((digit, i) => (
                          <input
                            key={i}
                            id={`otp-${i}`}
                            type="text"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleOtpChange(i, e.target.value)}
                            className="w-11 h-12 text-center font-mono font-bold text-lg rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-600 shadow-xs"
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-xs text-slate-500">
                        <span>Enter 6-digit verification code</span>
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          className="text-[11px] text-teal-700 hover:underline font-semibold"
                        >
                          Resend code
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs tracking-wide shadow-md shadow-teal-700/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                    >
                      <span>{loading ? 'Verifying...' : 'Sign In'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                      Business Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-3" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="owner@chaiandmore.in"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E5E7EB] text-sm text-[#1F2937] placeholder-[#4B5563]/60 focus:outline-none focus:ring-2 focus:ring-[#007F5F]/20 focus:border-[#007F5F] transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        Password
                      </label>
                      <Link to="/forgot-password" className="text-[11px] text-[#007F5F] hover:underline font-medium">
                        Forgot?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#E5E7EB] text-sm text-[#1F2937] placeholder-[#4B5563]/60 focus:outline-none focus:ring-2 focus:ring-[#007F5F]/20 focus:border-[#007F5F] transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3 text-[#4B5563] hover:text-[#1F2937]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-lg bg-[#007F5F] hover:bg-[#00664C] text-white font-semibold text-xs tracking-wide shadow-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                  >
                    <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {/* 1-Click Demo Industry Switcher */}
                  <div className="pt-3 border-t border-[#E5E7EB]">
                    <p className="text-[10px] font-bold text-[#4B5563] uppercase tracking-wider mb-2 text-center">
                      Quick Demo Industry Logins
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('owner@kirana.com');
                          setPassword('kirana123');
                        }}
                        className="p-2 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#E8F5E9] hover:border-[#007F5F]/40 text-[#1F2937] font-medium flex items-center gap-1.5 transition-all"
                      >
                        <span>🛒 Kirana Store</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('owner@hotel.com');
                          setPassword('hotel123');
                        }}
                        className="p-2 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#E8F5E9] hover:border-[#007F5F]/40 text-[#1F2937] font-medium flex items-center gap-1.5 transition-all"
                      >
                        <span>🏨 Hotel PMS</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('owner@restaurant.com');
                          setPassword('rest123');
                        }}
                        className="p-2 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#E8F5E9] hover:border-[#007F5F]/40 text-[#1F2937] font-medium flex items-center gap-1.5 transition-all"
                      >
                        <span>🍽️ Restaurant</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('owner@pharmacy.com');
                          setPassword('pharm123');
                        }}
                        className="p-2 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#E8F5E9] hover:border-[#007F5F]/40 text-[#1F2937] font-medium flex items-center gap-1.5 transition-all"
                      >
                        <span>💊 Pharmacy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('salon@heylane.com');
                          setPassword('salon123');
                        }}
                        className="col-span-2 p-2 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#E8F5E9] hover:border-[#007F5F]/40 text-[#1F2937] font-medium flex items-center justify-center gap-1.5 transition-all"
                      >
                        <span>✨ Salon & Spa Owner</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}

          {/* ── STEP 2: CHOOSE PANEL (Owner Dashboard vs Staff Panel Login) ── */}
          {loginStep === 'CHOOSE_PANEL' && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-2 duration-200">
              <div>
                <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Store Authenticated
                </span>
                <h2 className="text-xl lg:text-2xl font-black text-slate-900 tracking-tight">
                  Select Login Workspace
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Staff panels are active for this business. Choose where you want to proceed:
                </p>
              </div>

              {/* Options Cards */}
              <div className="space-y-3">
                {/* 1. Main Business Owner Dashboard */}
                <div className="p-3.5 sm:p-4 rounded-2xl bg-orange-50/80 border-2 border-orange-200 hover:border-orange-300 flex items-center justify-between gap-3 text-xs transition-all shadow-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl shrink-0">
                      {pendingOwnerData?.businessCategory === 'HOTEL' ? '🏨' : pendingOwnerData?.businessCategory === 'RESTAURANT' ? '🍽️' : pendingOwnerData?.businessCategory === 'PHARMACY' ? '💊' : pendingOwnerData?.businessCategory === 'KIRANA' ? '🛍️' : pendingOwnerData?.businessCategory === 'SALON' ? '✨' : '☕'}
                    </span>
                    <div className="text-left truncate">
                      <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                        {pendingOwnerData?.name || 'Business Owner'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono truncate">
                        {pendingOwnerData?.email || email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSelectOwnerPanel}
                    className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-xs tracking-wide shadow-xs transition-colors shrink-0 flex items-center gap-1.5"
                  >
                    <span>Owner Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 2. Staff Panel Login */}
                <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/90 border-2 border-emerald-200 hover:border-emerald-300 flex items-center justify-between gap-3 text-xs transition-all shadow-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4 text-emerald-700" />
                    </div>
                    <div className="text-left truncate">
                      <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                        {(pendingOwnerData?.staffPanels?.length || staffPanels?.length || 1)} Sub-Staff Roles Configured
                      </p>
                      <p className="text-[11px] text-slate-600 truncate">
                        Cashier, Kitchen Chef, etc. can log in to their restricted panel
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginStep('STAFF_LOGIN');
                      setStaffError('');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white font-bold text-xs tracking-wide shadow-xs transition-colors shrink-0 flex items-center gap-1.5"
                  >
                    <span>Staff Login</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Back to credentials */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setLoginStep('CREDENTIALS');
                    setPendingOwnerData(null);
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Switch Business Account</span>
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3: STAFF PANEL LOGIN FORM ── */}
          {loginStep === 'STAFF_LOGIN' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-2 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setLoginStep(pendingOwnerData ? 'CHOOSE_PANEL' : 'CREDENTIALS');
                    setStaffError('');
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{pendingOwnerData ? 'Back to Selection' : 'Back to Owner Login'}</span>
                </button>

                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  Staff Authentication
                </span>
              </div>

              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  Staff Panel Login
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter the staff user ID and password created by the owner in <strong>Staff & Roles Management</strong>.
                </p>
              </div>

              {/* Staff Error Alert */}
              {staffError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                  <span>{staffError}</span>
                </div>
              )}

              {/* Staff Login Form */}
              <form onSubmit={handleStaffLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Staff User ID / Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="e.g. cashier@cafe.com or kitchen@cafe.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-mono"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Staff Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showStaffPassword ? 'text' : 'password'}
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-mono"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowStaffPassword(!showStaffPassword)}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showStaffPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Quick Select Configured Staff */}
                {(() => {
                  try {
                    const activeCat = pendingOwnerData?.businessCategory || 'CAFE';
                    const panels = pendingOwnerData?.staffPanels || getStaffPanelsForBusiness(activeCat, pendingOwnerData?.email);
                    if (!panels || panels.length === 0) return null;
                    return (
                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                        <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">
                          Quick Fill Active Staff:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {panels.slice(0, 4).map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setStaffEmail(p.email);
                                setStaffPassword(p.password);
                                setStaffError('');
                              }}
                              className="px-2.5 py-1 bg-white hover:bg-emerald-50 hover:border-emerald-300 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 transition-colors flex items-center gap-1 shadow-2xs"
                            >
                              <span>+ {p.panelName}</span>
                              <span className="text-[10px] text-slate-400 font-normal">({p.staffName})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  } catch {
                    return null;
                  }
                })()}

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm tracking-wide shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all uppercase"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login to Staff Panel →</span>
                </button>

                <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                  🛡️ Upon login, only the sections assigned to this staff member will be shown in the navigation sidebar.
                </p>
              </form>
            </div>
          )}

          {/* New to KLYRO Onboarding Link */}
          <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Looking for Customer App / Stays & Dining?</span>
              <Link
                to="/register"
                className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
              >
                <span>Sign Up as Customer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="flex items-center justify-between border-t border-slate-50 pt-2">
              <span className="text-slate-500">Need a new business account?</span>
              <div className="flex items-center gap-3">
                <Link
                  to="/register-business"
                  className="text-teal-700 font-bold hover:underline flex items-center gap-1"
                >
                  <span>Register Store</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-slate-300">|</span>
                <Link
                  to="/onboarding/create-business"
                  className="text-slate-600 font-medium hover:underline"
                >
                  Onboarding Wizard
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Support Notice */}
        <div className="pt-6 flex items-center justify-between text-[11px] text-slate-400">
          <span>Need setup help? Call 1800-KLYRO-99</span>
          <Link to="/onboarding/getting-started" className="hover:text-slate-600">
            Hardware Checklist
          </Link>
        </div>
      </div>
    </div>
  );
}
