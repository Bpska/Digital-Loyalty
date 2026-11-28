import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
  CreditCard,
  UtensilsCrossed,
  Boxes,
  Lock,
  Eye,
  EyeOff,
  Copy,
  CheckCircle2,
  Trash2,
  Edit2,
  LogIn,
  LogOut,
  Sparkles,
  Check,
  X,
  Plus,
  Search,
  KeyRound,
  Mail,
  Phone,
  Layers,
  ChefHat,
  Receipt,
  Settings
} from 'lucide-react';

// Available sections in Cafe Business Panel (matches top bar order)
const ALL_SYSTEM_SECTIONS = [
  {
    id: 'inventory',
    title: '1. Inventory System',
    description: 'Menu categories and café dish & beverage catalogue.',
    icon: Boxes,
    color: 'blue',
    subsections: ['Add Category', 'Add Item']
  },
  {
    id: 'table-management',
    title: '2. Table Management',
    description: 'Visual table management, QR floor plan, Live Orders Board & Kitchen Display (KDS).',
    icon: UtensilsCrossed,
    color: 'amber',
    subsections: ['Table Management', 'Live Orders Board', 'Kitchen Display (KDS)']
  },
  {
    id: 'billing',
    title: '3. POS & Billing System',
    description: 'Table billing, Items counter checkout, Bill payment & Invoices ledger.',
    icon: CreditCard,
    color: 'emerald',
    subsections: ['Tables', 'Items', 'Bill', 'Tax & Invoices Ledger']
  },
  {
    id: 'loyalty',
    title: '4. Customer & Loyalty',
    description: 'Customer directory, membership tiers, loyalty points & promotional offers.',
    icon: Users,
    color: 'purple',
    subsections: ['Customers Directory', 'Membership Tiers', 'Offers & Coupons', 'Broadcasts']
  },
  {
    id: 'staff-roles',
    title: '5. Staff & Roles Management',
    description: 'Create staff panels, configure access matrices & business parameters.',
    icon: Shield,
    color: 'slate',
    subsections: ['Create Staff Panel', 'Staff & Roles Matrix', 'Printers', 'Audit Log']
  }
];

// Initial default staff panels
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
  }
];

export default function CreateStaffPanelPage() {
  const navigate = useNavigate();

  // Stored panels
  const [panels, setPanels] = useState(() => {
    try {
      const stored = localStorage.getItem('heylane_staff_panels');
      if (stored) return JSON.parse(stored);
      localStorage.setItem('heylane_staff_panels', JSON.stringify(DEFAULT_STAFF_PANELS));
      return DEFAULT_STAFF_PANELS;
    } catch {
      return DEFAULT_STAFF_PANELS;
    }
  });

  // Active testing panel (when owner switches to view as staff)
  const [activeStaffPanel, setActiveStaffPanel] = useState(() => {
    try {
      const saved = localStorage.getItem('heylane_active_staff_panel');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPanelId, setEditingPanelId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Form Fields
  const [formData, setFormData] = useState({
    panelName: 'Cashier Panel',
    staffName: '',
    email: '',
    password: '',
    phone: '',
    allowedSections: ['billing']
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync active panel state across storage events
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('heylane_active_staff_panel');
        setActiveStaffPanel(saved ? JSON.parse(saved) : null);
        const storedPanels = localStorage.getItem('heylane_staff_panels');
        if (storedPanels) setPanels(JSON.parse(storedPanels));
      } catch {}
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('heylane_staff_panel_changed', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('heylane_staff_panel_changed', handleSync);
    };
  }, []);

  // Quick Preset Templates
  const handleApplyTemplate = (roleType) => {
    if (roleType === 'CASHIER') {
      setFormData((prev) => ({
        ...prev,
        panelName: 'Cashier Panel',
        allowedSections: ['billing']
      }));
    } else if (roleType === 'KITCHEN') {
      setFormData((prev) => ({
        ...prev,
        panelName: 'Kitchen Chef Panel',
        allowedSections: ['table-management']
      }));
    } else if (roleType === 'CAPTAIN') {
      setFormData((prev) => ({
        ...prev,
        panelName: 'Floor Captain Panel',
        allowedSections: ['billing', 'table-management']
      }));
    } else if (roleType === 'INVENTORY') {
      setFormData((prev) => ({
        ...prev,
        panelName: 'Inventory Clerk Panel',
        allowedSections: ['inventory']
      }));
    } else if (roleType === 'MANAGER') {
      setFormData((prev) => ({
        ...prev,
        panelName: 'Store Manager Panel',
        allowedSections: ['inventory', 'billing', 'loyalty', 'table-management']
      }));
    }
  };

  // Toggle Section Checkbox
  const handleToggleSection = (sectionId) => {
    setFormData((prev) => {
      const exists = prev.allowedSections.includes(sectionId);
      if (exists) {
        return { ...prev, allowedSections: prev.allowedSections.filter((id) => id !== sectionId) };
      } else {
        return { ...prev, allowedSections: [...prev.allowedSections, sectionId] };
      }
    });
  };

  // Select All / Clear All
  const handleSelectAllSections = () => {
    setFormData((prev) => ({
      ...prev,
      allowedSections: ALL_SYSTEM_SECTIONS.map((s) => s.id)
    }));
  };

  const handleClearAllSections = () => {
    setFormData((prev) => ({
      ...prev,
      allowedSections: []
    }));
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingPanelId(null);
    setFormData({
      panelName: 'Cashier Panel',
      staffName: '',
      email: '',
      password: `pass${Math.floor(100 + Math.random() * 900)}`,
      phone: '',
      allowedSections: ['billing']
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (panel) => {
    setEditingPanelId(panel.id);
    setFormData({
      panelName: panel.panelName,
      staffName: panel.staffName,
      email: panel.email,
      password: panel.password,
      phone: panel.phone || '',
      allowedSections: panel.allowedSections || []
    });
    setIsModalOpen(true);
  };

  // Submit Form (Confirm & Create Panel)
  const handleSubmitForm = (e) => {
    e.preventDefault();

    if (!formData.panelName.trim()) {
      alert('Please enter a panel or role name (e.g. Cashier).');
      return;
    }
    if (!formData.staffName.trim()) {
      alert('Please enter the staff member name.');
      return;
    }
    if (!formData.email.trim()) {
      alert('Please provide a login email ID.');
      return;
    }
    if (!formData.password.trim()) {
      alert('Please provide a login password.');
      return;
    }
    if (formData.allowedSections.length === 0) {
      alert('Please select at least 1 section that this staff member is allowed to manage.');
      return;
    }

    let updatedPanels;
    if (editingPanelId) {
      // Edit existing
      updatedPanels = panels.map((p) =>
        p.id === editingPanelId
          ? {
              ...p,
              panelName: formData.panelName.trim(),
              roleTag: formData.panelName.trim().toUpperCase(),
              staffName: formData.staffName.trim(),
              email: formData.email.trim(),
              password: formData.password.trim(),
              phone: formData.phone.trim(),
              allowedSections: formData.allowedSections
            }
          : p
      );
      showToast(`Updated permissions for ${formData.panelName} successfully!`);
    } else {
      // Create new panel
      const activeUser = (() => {
        try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
      })();
      const activeCategory = (localStorage.getItem('klyro_business_category') || activeUser.businessCategory || 'CAFE').toUpperCase();

      const newPanel = {
        id: `panel-${Date.now()}`,
        businessCategory: activeCategory,
        businessEmail: activeUser.email || '',
        businessId: activeUser.businessId || activeUser.business?.id || '',
        panelName: formData.panelName.trim(),
        roleTag: formData.panelName.trim().toUpperCase(),
        staffName: formData.staffName.trim(),
        email: formData.email.trim(),
        password: formData.password.trim(),
        phone: formData.phone.trim(),
        allowedSections: formData.allowedSections,
        status: 'ACTIVE',
        createdAt: new Date().toISOString().slice(0, 10)
      };
      updatedPanels = [newPanel, ...panels];
      showToast(`Created ${newPanel.panelName} for ${newPanel.staffName} successfully!`);
    }

    setPanels(updatedPanels);
    try {
      localStorage.setItem('heylane_staff_panels', JSON.stringify(updatedPanels));
      window.dispatchEvent(new Event('heylane_staff_panels_changed'));
      window.dispatchEvent(new Event('storage'));
    } catch {}

    setIsModalOpen(false);
  };

  // Delete Panel
  const handleDeletePanel = (panelId, panelName) => {
    if (window.confirm(`Are you sure you want to delete "${panelName}"?`)) {
      const filtered = panels.filter((p) => p.id !== panelId);
      setPanels(filtered);
      localStorage.setItem('heylane_staff_panels', JSON.stringify(filtered));
      window.dispatchEvent(new Event('heylane_staff_panels_changed'));
      window.dispatchEvent(new Event('storage'));

      // If active panel is the one being deleted, reset to owner
      if (activeStaffPanel && activeStaffPanel.id === panelId) {
        localStorage.removeItem('heylane_active_staff_panel');
        setActiveStaffPanel(null);
        window.dispatchEvent(new Event('heylane_staff_panel_changed'));
      }
      showToast(`Deleted ${panelName}.`);
    }
  };

  // Switch to Staff Panel (Test View as Cashier, Kitchen, etc.)
  const handleSwitchToPanel = (panel) => {
    localStorage.setItem('heylane_active_staff_panel', JSON.stringify(panel));
    setActiveStaffPanel(panel);
    window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    window.dispatchEvent(new Event('storage'));
    showToast(`Switched view to ${panel.panelName} (${panel.staffName}). Sidebar now only displays assigned sections.`);
  };

  // Switch Back to Owner Mode
  const handleExitToOwnerMode = () => {
    localStorage.removeItem('heylane_active_staff_panel');
    setActiveStaffPanel(null);
    window.dispatchEvent(new Event('heylane_staff_panel_changed'));
    window.dispatchEvent(new Event('storage'));
    showToast('Switched back to Owner Mode. All 5 system sections restored.');
  };

  // Copy Credentials
  const handleCopyCredentials = (panel) => {
    const text = `Panel: ${panel.panelName}\nEmail: ${panel.email}\nPassword: ${panel.password}`;
    navigator.clipboard.writeText(text);
    showToast(`Credentials for ${panel.panelName} copied to clipboard!`);
  };

  // Filter panels by active business category and search
  const activeUser = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  })();
  const activeCategory = (localStorage.getItem('klyro_business_category') || activeUser.businessCategory || 'CAFE').toUpperCase();

  const businessPanels = panels.filter((p) => {
    // If it is a default built-in demo panel, only show it when in CAFE operations
    const isDefaultCafe =
      p.id?.startsWith('panel-cashier') ||
      p.id?.startsWith('panel-kitchen') ||
      p.id?.startsWith('panel-captain') ||
      p.id?.startsWith('panel-manager') ||
      p.email?.toLowerCase().includes('@cafe.com');
    if (isDefaultCafe) {
      return activeCategory === 'CAFE';
    }
    // Any custom staff panel created by the user is ALWAYS visible!
    return true;
  });

  const filteredPanels = businessPanels.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.panelName.toLowerCase().includes(q) ||
      p.staffName.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="w-full pb-20 font-sans select-none antialiased">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1.5">
            <span className="text-[#C25216] font-bold">
              {activeCategory === 'HOTEL'
                ? '🏨 Hotel Operations'
                : activeCategory === 'SALON'
                ? '✂️ Salon Operations'
                : activeCategory === 'KIRANA'
                ? '🛒 Kirana Operations'
                : activeCategory === 'RESTAURANT'
                ? '🍽️ Restaurant Operations'
                : activeCategory === 'PHARMACY'
                ? '💊 Pharmacy Operations'
                : '☕ Café Operations'}
            </span>
            <span>/</span>
            <span>5. Staff & Roles Management</span>
            <span>/</span>
            <span className="text-slate-700 font-bold">Create Staff Panel</span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Staff & Roles Management
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold uppercase">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Role-Based Panels
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Create dedicated staff panels (Cashier, Kitchen Chef, Waiter) and assign only the sections they are authorized to manage.
          </p>
        </div>

        {/* Action Button: Create Staff Panel Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          {activeStaffPanel && (
            <button
              onClick={handleExitToOwnerMode}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold rounded-xl shadow-xs transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Exit to Owner Mode ↩</span>
            </button>
          )}

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-md shadow-emerald-950/20 transition-all transform active:scale-98 uppercase tracking-wide"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Create Staff Panel</span>
          </button>
        </div>
      </div>

      {/* ── TOAST ALERT ── */}
      {toastMessage && (
        <div className="mb-5 p-3.5 bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 text-xs sm:text-sm font-bold shadow-md animate-in fade-in slide-in-from-top-1">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── SIMULATION / ACTIVE STAFF PANEL BANNER (IF ACTIVE) ── */}
      {activeStaffPanel && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 font-black shrink-0">
              <Shield className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Currently Operating As:
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 font-black text-xs">
                  {activeStaffPanel.panelName}
                </span>
              </div>
              <p className="text-xs text-slate-700 mt-0.5">
                Staff: <strong>{activeStaffPanel.staffName}</strong> ({activeStaffPanel.email}). The sidebar navigation is currently locked to show <strong>only</strong> their assigned sections.
              </p>
            </div>
          </div>

          <button
            onClick={handleExitToOwnerMode}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition-colors shrink-0 shadow-xs"
          >
            Switch Back to Owner View ↩
          </button>
        </div>
      )}

      {/* ── METRICS OVERVIEW BAR ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Configured Panels
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-black text-slate-900 font-mono">{panels.length}</span>
              <span className="text-xs font-bold text-emerald-600">Active Roles</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Staff Members
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-black text-slate-900 font-mono">{panels.length} Staff</span>
              <span className="text-xs font-bold text-blue-600">Enrolled</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 font-bold shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Protected Sections
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-black text-slate-900 font-mono">5 Sections</span>
              <span className="text-xs font-bold text-amber-700">Controllable</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700 font-bold shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Active Session Mode
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-sm font-extrabold text-slate-900 truncate">
                {activeStaffPanel ? activeStaffPanel.panelName : '👑 Owner View'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── SEARCH & FILTER BAR ── */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 mb-6 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search panels by title, staff name, or login email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">
            Showing {filteredPanels.length} of {panels.length} Staff Panels
          </span>
        </div>
      </div>

      {/* ── STAFF PANELS CARDS GRID ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPanels.length === 0 && (
          <div className="col-span-full py-16 px-6 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No Sub-Staff Panels Created Yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
              No staff roles have been configured for this business yet. Create your first staff role to provide restricted panel access for cashiers, stewards, or front desk.
            </p>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Staff Panel</span>
            </button>
          </div>
        )}
        {filteredPanels.map((panel) => {
          const isCurrentlyActive = activeStaffPanel?.id === panel.id;

          return (
            <div
              key={panel.id}
              className={`bg-white border-2 rounded-3xl p-5 flex flex-col justify-between transition-all shadow-2xs hover:shadow-sm ${
                isCurrentlyActive
                  ? 'border-amber-400 ring-4 ring-amber-100 bg-amber-50/10'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                {/* Panel Top: Title Badge & Status */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800 font-bold shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                        {panel.roleTag || 'STAFF PANEL'}
                      </span>
                      <h3 className="text-base font-black text-slate-900 leading-tight">
                        {panel.panelName}
                      </h3>
                    </div>
                  </div>

                  {isCurrentlyActive ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black uppercase flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                      Active Now
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-black uppercase">
                      ✓ Ready
                    </span>
                  )}
                </div>

                {/* Staff Details Card */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs mb-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>Staff Name:</span>
                    </span>
                    <span className="font-extrabold text-slate-900">{panel.staffName}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>Login Email:</span>
                    </span>
                    <span className="font-mono text-slate-700 font-bold">{panel.email}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Password:</span>
                    </span>
                    <span className="font-mono text-slate-700 font-bold tracking-wider">
                      ••••••••
                    </span>
                  </div>
                </div>

                {/* Permitted Sections Pills */}
                <div className="space-y-1.5 mb-4">
                  <span className="text-[11px] font-bold text-slate-600 block">
                    Permitted Sections ({panel.allowedSections?.length || 0}):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_SYSTEM_SECTIONS.filter((s) => panel.allowedSections?.includes(s.id)).map((sec) => (
                      <span
                        key={sec.id}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>{sec.title.split('. ')[1] || sec.title}</span>
                      </span>
                    ))}
                    {(!panel.allowedSections || panel.allowedSections.length === 0) && (
                      <span className="text-xs text-rose-600 font-bold">No sections assigned</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                {/* Switch to this Panel (Test View) */}
                {isCurrentlyActive ? (
                  <button
                    onClick={handleExitToOwnerMode}
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors uppercase tracking-wider"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Exit to Owner Mode ↩</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleSwitchToPanel(panel)}
                    className="w-full py-2.5 bg-slate-900 hover:bg-emerald-600 active:bg-slate-950 text-white font-black text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors uppercase tracking-wider"
                    title="Switch to this panel to test exactly what this staff member can see in the sidebar"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Switch to this Panel (Test View)</span>
                  </button>
                )}

                {/* Secondary Actions: Copy, Edit, Delete */}
                <div className="flex items-center justify-between gap-1.5 text-xs font-bold text-slate-600 pt-1">
                  <button
                    onClick={() => handleCopyCredentials(panel)}
                    className="flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 flex items-center justify-center gap-1 transition-colors text-[11px]"
                    title="Copy login email & password"
                  >
                    <Copy className="w-3 h-3 text-slate-500" />
                    <span>Copy Login</span>
                  </button>

                  <button
                    onClick={() => handleOpenEditModal(panel)}
                    className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 flex items-center gap-1 transition-colors text-[11px]"
                    title="Edit panel name and assigned sections"
                  >
                    <Edit2 className="w-3 h-3 text-slate-500" />
                    <span>Edit</span>
                  </button>

                  <button
                    onClick={() => handleDeletePanel(panel.id, panel.panelName)}
                    className="py-1.5 px-2.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 rounded-lg text-slate-400 transition-colors"
                    title="Delete this staff panel"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── CREATE / EDIT STAFF PANEL MODAL FORM ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl p-6 shadow-2xl relative text-slate-900 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800 font-bold shrink-0">
                  <UserPlus className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 leading-tight">
                    {editingPanelId ? 'Edit Staff Panel Permissions' : 'Create New Staff Panel'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Define role details and select which system sections this staff panel can access.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Preset Templates */}
            {!editingPanelId && (
              <div className="mb-5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block mb-2">
                  Quick Role Templates:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Cashier (Billing Only)', type: 'CASHIER' },
                    { label: 'Kitchen Chef (KDS Only)', type: 'KITCHEN' },
                    { label: 'Floor Captain', type: 'CAPTAIN' },
                    { label: 'Store Manager', type: 'MANAGER' },
                    { label: 'Inventory Clerk', type: 'INVENTORY' }
                  ].map((tpl) => (
                    <button
                      key={tpl.type}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl.type)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 transition-colors"
                    >
                      + {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* 1. Panel Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Staff Panel / Role Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cashier Panel, Kitchen Chef, Floor Manager..."
                  value={formData.panelName}
                  onChange={(e) => setFormData({ ...formData, panelName: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                />
              </div>

              {/* 2. Staff Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Staff Member Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={formData.staffName}
                  onChange={(e) => setFormData({ ...formData, staffName: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                />
              </div>

              {/* 3. Email & Password in 2-columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Login Email ID *
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      placeholder="e.g. cashier@cafe.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Panel Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="e.g. cashier123"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. Phone Number (Optional) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mobile Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-colors"
                  />
                </div>
              </div>

              {/* 5. Permitted Sections Selection */}
              <div className="pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <label className="text-xs font-black text-slate-900 block">
                      Select Permitted System Sections *
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Check only the sections this staff member should see in their panel.
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-bold">
                    <button
                      type="button"
                      onClick={handleSelectAllSections}
                      className="text-emerald-700 hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={handleClearAllSections}
                      className="text-slate-500 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Section Checkbox Cards */}
                <div className="space-y-2 mt-2">
                  {ALL_SYSTEM_SECTIONS.map((sec) => {
                    const isChecked = formData.allowedSections.includes(sec.id);
                    const Icon = sec.icon;

                    return (
                      <div
                        key={sec.id}
                        onClick={() => handleToggleSection(sec.id)}
                        className={`p-3 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all ${
                          isChecked
                            ? 'border-emerald-500 bg-emerald-50/25 shadow-2xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 pr-2">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                              isChecked
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 leading-tight">
                              {sec.title}
                            </h4>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {sec.description}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            isChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Form Submit & Cancel Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm rounded-xl transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex-2 py-3 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-950/20 transition-all uppercase tracking-wide flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                  <span>{editingPanelId ? 'Save Changes' : 'Confirm & Create Panel →'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

