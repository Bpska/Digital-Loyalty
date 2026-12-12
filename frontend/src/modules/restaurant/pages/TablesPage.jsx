import CountBadge from '@/shared/components/ui/CountBadge';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Plus,
  Search,
  AlertCircle,
  X,
  Download,
  Receipt,
  Layers,
  ChefHat,
  Users,
  QrCode,
  Home,
  ChevronRight,
  ChevronDown,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  Tag,
  Clock,
  ShoppingCart,
  FileText,
  RefreshCw,
  ArrowLeftRight,
  GitMerge,
  Info,
  Edit3,
  Trash2,
  Check,
  CheckCircle2,
  CalendarCheck,
  Radio,
  Building2,
  Umbrella,
  User,
  Printer,
} from 'lucide-react';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { restaurantApi } from '../api/restaurantApi';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText, getFoodPanelBrand } from '@/shared/utils/businessPanel';
import httpClient from '@/core/api/httpClient';

// Custom Dining Table Emblem SVG
function DiningTableEmblem({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3 9.5C3 8.67 3.67 8 4.5 8H19.5C20.33 8 21 8.67 21 9.5V11H3V9.5Z"
        fill="currentColor"
      />
      <path
        d="M6.5 11H8.5L7.5 19H5.5L6.5 11ZM15.5 11H17.5L18.5 19H16.5L15.5 11Z"
        fill="currentColor"
      />
      <path
        d="M4 14.5H20"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

// Sofa / Lounge Available Icon matching the green KPI card in reference image
function SofaSeatIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M5 10V7.5C5 6.12 6.12 5 7.5 5H16.5C17.88 5 19 6.12 19 7.5V10"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M3.5 10C2.67 10 2 10.67 2 11.5V16C2 16.83 2.67 17.5 3.5 17.5H20.5C21.33 17.5 22 16.83 22 16V11.5C22 10.67 21.33 10 20.5 10H18.5V13.5H5.5V10H3.5Z"
        fill="currentColor"
      />
      <path
        d="M5 17.5V19.5M19 17.5V19.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Top-Down Architectural Dining Table + Dynamic Plush Chairs SVG
 * - Renders the exact number of chairs (`capacity`) around the table!
 * - Alternates natural round & square wooden table shapes for 2/4-seat tables,
 *   and uses generous round/banquet tables for 1, 3, 5, 6, 7+ seats so every single seat
 *   is visibly arranged around the perimeter.
 * - Chair & tabletop colors match each status indicator color harmoniously:
 *   - AVAILABLE: Warm Honey-Oak tabletop + Lush Emerald-Green cushioned chairs (#16A34A)
 *   - OCCUPIED: Warm Golden-Amber tabletop + Vibrant Amber-Orange cushioned chairs (#EA580C / #F59E0B)
 *   - RESERVED: Refined Royal-Violet tabletop + Plush Royal-Purple cushioned chairs (#7C3AED / #8B5CF6)
 */
function RealisticFloorTable({ table, index, isSelected, showAreaBadge = false, onClick, onContextMenu }) {
  const statusUpper = String(
    table.activeSession || table.activeOrder || table.status === 'OCCUPIED'
      ? 'OCCUPIED'
      : table.status === 'RESERVED'
      ? 'RESERVED'
      : 'AVAILABLE',
  ).toUpperCase();

  const isOccupied = statusUpper === 'OCCUPIED';
  const isReserved = statusUpper === 'RESERVED';

  const rawSeats = Math.max(1, Number(table.capacity) || 4);
  const renderedChairCount = Math.min(rawSeats, 14);
  const displayCode =
    table.code ||
    (table.name?.match(/\d+/) ? `T-${table.name.match(/\d+/)[0]}` : table.name?.slice(0, 5) || `T-${index + 1}`);

  // Choose natural table geometry matching the reference floor plan
  const useSquareShape =
    (rawSeats === 4 && index % 2 === 1) || (rawSeats === 2 && index % 3 === 1);
  const squareParallel = rawSeats === 4 && index % 4 === 3;

  // Cohesive 3D color palette strictly aligned with Available (Green), Occupied (Amber/Orange), Reserved (Purple)
  const palette = isOccupied
    ? {
        uid: `occ-${table.id}`,
        topLight: '#FCE0B6',
        topMid: '#E8923A',
        topDark: '#B85612',
        topStroke: '#8A3B08',
        topInnerRing: '#FFF0D6',
        medallionFill: 'rgba(122, 46, 6, 0.24)',
        chairLight: '#FDBA4D',
        chairMid: '#F5821F',
        chairDark: '#D9580A',
        chairBack: '#9A3412',
        chairArm: '#B4430E',
        chairGlow: 'rgba(234, 88, 12, 0.20)',
        textMain: '#FFFDF9',
        textSub: '#FFF0DB',
        cardIdle: 'bg-white/90 border-[#F6DFC2] hover:bg-[#FFF9F0] hover:border-[#F59E0B]/60',
        cardSelected: 'bg-[#FFF6E6] border-[#EA580C] shadow-[0_10px_24px_rgba(234,88,12,0.18)] ring-2 ring-[#F59E0B]/25',
        pillBg: 'bg-[#FFF1D6] border-[#F7D394] text-[#B45309]',
        dotBg: 'bg-[#EA580C]',
        statusLabel: 'Occupied',
      }
    : isReserved
    ? {
        uid: `res-${table.id}`,
        topLight: '#EFE9FF',
        topMid: '#9B7BF7',
        topDark: '#6D3CE0',
        topStroke: '#4C1D95',
        topInnerRing: '#F5F0FF',
        medallionFill: 'rgba(59, 7, 100, 0.24)',
        chairLight: '#B79CFF',
        chairMid: '#8B5CF6',
        chairDark: '#6D28D9',
        chairBack: '#4C1D95',
        chairArm: '#5B21B6',
        chairGlow: 'rgba(124, 58, 237, 0.20)',
        textMain: '#FFFDF9',
        textSub: '#EFE8FF',
        cardIdle: 'bg-white/90 border-[#E5DCFA] hover:bg-[#F9F6FF] hover:border-[#8B5CF6]/60',
        cardSelected: 'bg-[#F5F0FF] border-[#7C3AED] shadow-[0_10px_24px_rgba(124,58,237,0.18)] ring-2 ring-[#8B5CF6]/25',
        pillBg: 'bg-[#EFE8FF] border-[#D7C6FF] text-[#6D28D9]',
        dotBg: 'bg-[#7C3AED]',
        statusLabel: 'Reserved',
      }
    : {
        uid: `avl-${table.id}`,
        topLight: '#FCF0DA',
        topMid: '#ECC289',
        topDark: '#CE9654',
        topStroke: '#9E682B',
        topInnerRing: '#FFF8EC',
        medallionFill: 'rgba(255, 250, 240, 0.42)',
        chairLight: '#5CE085',
        chairMid: '#22C55E',
        chairDark: '#15803D',
        chairBack: '#14532D',
        chairArm: '#166534',
        chairGlow: 'rgba(22, 163, 74, 0.16)',
        textMain: '#2D1407',
        textSub: '#5A3419',
        cardIdle: 'bg-white/90 border-[#DCEFE2] hover:bg-[#F4FCF7] hover:border-[#22C55E]/60',
        cardSelected: 'bg-[#EFFBF3] border-[#16A34A] shadow-[0_10px_24px_rgba(22,163,74,0.18)] ring-2 ring-[#22C55E]/25',
        pillBg: 'bg-[#E5F7EC] border-[#B6E8C8] text-[#15803D]',
        dotBg: 'bg-[#16A34A]',
        statusLabel: 'Available',
      };

  // Compute exact chair transforms [{ x, y, rot }] around center (80, 80) in 160x160 viewBox
  const chairs = useMemo(() => {
    const cx = 80;
    const cy = 80;

    if (useSquareShape && rawSeats === 2) {
      return [
        { x: cx, y: 23, rot: 0 },
        { x: cx, y: 137, rot: 180 },
      ];
    }

    if (useSquareShape && rawSeats === 4) {
      if (squareParallel) {
        return [
          { x: cx - 19, y: 23, rot: 0 },
          { x: cx + 19, y: 23, rot: 0 },
          { x: cx - 19, y: 137, rot: 180 },
          { x: cx + 19, y: 137, rot: 180 },
        ];
      }
      return [
        { x: cx, y: 22, rot: 0 },
        { x: 138, y: cy, rot: 90 },
        { x: cx, y: 138, rot: 180 },
        { x: 22, y: cy, rot: 270 },
      ];
    }

    // Radial chairs around round table for ANY seat count (1..14)
    const orbitRadius = renderedChairCount >= 8 ? 58 : 55;
    return Array.from({ length: renderedChairCount }).map((_, idx) => {
      const deg = (360 / renderedChairCount) * idx - 90;
      const rad = (deg * Math.PI) / 180;
      return {
        x: cx + orbitRadius * Math.cos(rad),
        y: cy + orbitRadius * Math.sin(rad),
        rot: deg + 90,
      };
    });
  }, [useSquareShape, squareParallel, rawSeats, renderedChairCount]);

  // Scale chair width slightly when 9+ chairs sit around one table so they never overlap
  const chairScale = renderedChairCount >= 10 ? 0.72 : renderedChairCount >= 7 ? 0.85 : 1;
  const roundRadius = renderedChairCount >= 8 ? 44 : 42;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(table)}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu(e, table);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(table);
        }
      }}
      title={`${table.name} (${rawSeats} Seats · ${palette.statusLabel}) — Click for details, Right-click for actions`}
      className={`w-full max-w-[178px] relative rounded-2xl px-2.5 py-2.5 flex flex-col items-center justify-between transition-all duration-200 cursor-pointer select-none group border ${
        isSelected ? `${palette.cardSelected} scale-[1.02]` : `${palette.cardIdle} shadow-2xs hover:-translate-y-0.5 hover:shadow-md`
      }`}
    >
      {/* Top-Down SVG Table & Plush Status-Colored Chairs */}
      <svg
        viewBox="0 0 160 160"
        className="w-[134px] h-[134px] sm:w-[140px] sm:h-[140px] overflow-visible drop-shadow-[0_6px_10px_rgba(45,20,7,0.14)] group-hover:scale-[1.03] transition-transform duration-200"
      >
        <defs>
          <radialGradient id={`topGrad-${palette.uid}`} cx="34%" cy="30%" r="72%">
            <stop offset="0%" stopColor={palette.topLight} />
            <stop offset="48%" stopColor={palette.topMid} />
            <stop offset="100%" stopColor={palette.topDark} />
          </radialGradient>
          <linearGradient id={`chairGrad-${palette.uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={palette.chairLight} />
            <stop offset="52%" stopColor={palette.chairMid} />
            <stop offset="100%" stopColor={palette.chairDark} />
          </linearGradient>
        </defs>

        {/* Soft Ambient Status Floor Halo */}
        <circle cx="80" cy="82" r="56" fill={palette.chairGlow} />

        {/* Render Every Plush Armchair Around the Table */}
        {chairs.map((ch, idx) => (
          <g
            key={idx}
            transform={`translate(${ch.x}, ${ch.y}) rotate(${ch.rot}) scale(${chairScale})`}
          >
            {/* Chair Side Armrests */}
            <rect
              x="-16.5"
              y="-5.5"
              width="4.2"
              height="14"
              rx="2.1"
              fill={palette.chairArm}
            />
            <rect
              x="12.3"
              y="-5.5"
              width="4.2"
              height="14"
              rx="2.1"
              fill={palette.chairArm}
            />

            {/* Main Tufted Seat Cushion */}
            <rect
              x="-13.5"
              y="-8.5"
              width="27"
              height="20"
              rx="7.5"
              fill={`url(#chairGrad-${palette.uid})`}
              stroke={palette.chairBack}
              strokeWidth="1.35"
            />

            {/* Inner Soft Cushion Highlight Pad */}
            <rect
              x="-10"
              y="-2.5"
              width="20"
              height="10.5"
              rx="4.5"
              fill="#FFFFFF"
              fillOpacity="0.16"
            />

            {/* Sculpted Curved Outer Backrest */}
            <path
              d="M-14.5 -3.5 C-14.5 -13, 14.5 -13, 14.5 -3.5 L11.8 -0.5 C11.8 -7.2, -11.8 -7.2, -11.8 -0.5 Z"
              fill={palette.chairBack}
            />
            {/* Backrest Top Specular Rim */}
            <path
              d="M-10.5 -7.5 C-5 -10.2, 5 -10.2, 10.5 -7.5"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.35"
              strokeWidth="1.1"
              strokeLinecap="round"
            />

            {/* Cushion Stitch Seam */}
            <line
              x1="-7.5"
              y1="3"
              x2="7.5"
              y2="3"
              stroke="#FFFFFF"
              strokeOpacity="0.32"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Tabletop Surface (Square/Rounded-Rect or Circular) */}
        {useSquareShape ? (
          <g>
            {/* Subtle Drop Shadow Under Tabletop */}
            <rect
              x="36"
              y="38.5"
              width="88"
              height="88"
              rx="18"
              fill="rgba(35, 16, 6, 0.18)"
            />
            <rect
              x="36"
              y="36"
              width="88"
              height="88"
              rx="18"
              fill={`url(#topGrad-${palette.uid})`}
              stroke={palette.topStroke}
              strokeWidth="2.5"
            />
            {/* Inner Inlay Bevel */}
            <rect
              x="42.5"
              y="42.5"
              width="75"
              height="75"
              rx="13"
              fill="none"
              stroke={palette.topInnerRing}
              strokeOpacity="0.58"
              strokeWidth="1.3"
            />
            {/* Center Medallion Plate */}
            <rect
              x="53"
              y="58"
              width="54"
              height="44"
              rx="11"
              fill={palette.medallionFill}
            />
          </g>
        ) : (
          <g>
            {/* Subtle Drop Shadow Under Tabletop */}
            <circle
              cx="80"
              cy="82.5"
              r={roundRadius}
              fill="rgba(35, 16, 6, 0.18)"
            />
            <circle
              cx="80"
              cy="80"
              r={roundRadius}
              fill={`url(#topGrad-${palette.uid})`}
              stroke={palette.topStroke}
              strokeWidth="2.5"
            />
            {/* Inner Inlay Bevel */}
            <circle
              cx="80"
              cy="80"
              r={roundRadius - 5.5}
              fill="none"
              stroke={palette.topInnerRing}
              strokeOpacity="0.6"
              strokeWidth="1.3"
            />
            {/* Top-Left Lacquer Sheen Arc */}
            <path
              d="M 54 62 A 32 32 0 0 1 92 50"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.28"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Center Medallion Plate */}
            <circle
              cx="80"
              cy="80"
              r="25"
              fill={palette.medallionFill}
            />
          </g>
        )}

        {/* Tabletop Center Code & Seat Count */}
        <text
          x="80"
          y="77"
          textAnchor="middle"
          fill={palette.textMain}
          fontSize="15.5"
          fontWeight="900"
          style={{ fontFamily: 'inherit' }}
        >
          {displayCode}
        </text>
        <text
          x="80"
          y="93.5"
          textAnchor="middle"
          fill={palette.textSub}
          fontSize="10.5"
          fontWeight="800"
          style={{ fontFamily: 'inherit' }}
        >
          {rawSeats} Seat{rawSeats === 1 ? '' : 's'}
        </text>
      </svg>

      {/* Status Pill Underneath Table */}
      <div
        className={`mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border text-[11px] font-extrabold shadow-2xs ${palette.pillBg}`}
      >
        <span className={`w-2 h-2 rounded-full ${palette.dotBg}`} />
        <span>{palette.statusLabel}</span>
      </div>
      {showAreaBadge && (
        <span className="mt-1 text-[10px] font-bold text-[#7D5E49] truncate max-w-[132px]">
          {table.area || 'Ground Floor'}
        </span>
      )}
    </div>
  );
}

const DEFAULT_PRESET_AREAS = ['Ground Floor', 'Balcony', 'Terrace'];

export default function TablesPage() {
  const businessId = useAuthStore((s) => s.user?.businessId || s.user?.business?.id);
  const branchId = useMockSessionStore((s) => s.getActiveBranch()?.id);
  return <ScopedTableManagementHub key={`${businessId || 'biz'}:${branchId || 'main'}`} />;
}

function ScopedTableManagementHub() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const branch = useMockSessionStore((s) => s.getActiveBranch());
  const businessCategory = useMockSessionStore((s) => s.businessCategory) || user?.businessCategory || user?.business?.category || '';
  const foodBrand = getFoodPanelBrand(businessCategory);

  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveOutletLabel, setLiveOutletLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters & View Modes
  const [selectedArea, setSelectedArea] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('FLOOR'); // 'FLOOR' | 'LIST'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const floorScrollRef = useRef(null);

  useEffect(() => {
    if (floorScrollRef.current) {
      floorScrollRef.current.scrollTop = 0;
    }
  }, [selectedArea, statusFilter, searchQuery, viewMode]);

  // Custom saved dining areas (persisted per business so newly added empty areas also show immediately)
  const areaStorageKey = `heylane_cafe_areas_${user?.businessId || user?.business?.id || 'default'}`;
  const [savedAreas, setSavedAreas] = useState(() => {
    try {
      const raw = localStorage.getItem(areaStorageKey);
      return raw ? JSON.parse(raw) : DEFAULT_PRESET_AREAS;
    } catch {
      return DEFAULT_PRESET_AREAS;
    }
  });

  // Selected Table & Collapsible Side Panels (Hidden by default so Floor expands full width)
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [detailsStatusOpen, setDetailsStatusOpen] = useState(false);
  const [showAreasSidebar, setShowAreasSidebar] = useState(false);
  const [showDetailsSidebar, setShowDetailsSidebar] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);

  // Right-Click Floating Context Menu State
  const [contextMenu, setContextMenu] = useState(null); // { x, y, table }
  const [contextStatusSubmenu, setContextStatusSubmenu] = useState(false);

  // Bottom Inline Create Form State (Strictly for creating new tables)
  const emptyForm = { name: '', code: '', capacity: '', area: '' };
  const [form, setForm] = useState(emptyForm);
  const createFormRef = useRef(null);
  const nameInputRef = useRef(null);

  // In-Place Inline Edit State (Edits right inside the List View row or Table Details card)
  const [inlineEditId, setInlineEditId] = useState(null);
  const [detailsEditMode, setDetailsEditMode] = useState(false);
  const [editDraft, setEditDraft] = useState({
    name: '',
    code: '',
    capacity: '4',
    area: 'Ground Floor',
    status: 'AVAILABLE',
  });

  // Modals: Manage Areas, Order Details, Move Order, Merge Order, QR Stand
  const [areasModalOpen, setAreasModalOpen] = useState(false);
  const [newAreaInput, setNewAreaInput] = useState('');
  const [orderDetailsTable, setOrderDetailsTable] = useState(null);
  const [moveModalTable, setMoveModalTable] = useState(null);
  const [moveTargetId, setMoveTargetId] = useState('');
  const [mergeModalTable, setMergeModalTable] = useState(null);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [qrModal, setQrModal] = useState(null);

  // Persist custom areas list
  useEffect(() => {
    try {
      localStorage.setItem(areaStorageKey, JSON.stringify(savedAreas));
    } catch {}
  }, [savedAreas, areaStorageKey]);

  const loadTables = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = branch?.id ? { branchId: branch.id } : {};
      const response = await restaurantApi.getTables(params);
      const list = Array.isArray(response) ? response : response?.data || [];
      setTables(list);
      setError('');
    } catch (e) {
      if (!silent) setError(e?.message || 'Could not load tables from database.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [branch?.id]);

  // Initial load + 6-second live polling + outlet badge resolution
  useEffect(() => {
    let alive = true;
    loadTables(false);
    const interval = setInterval(() => loadTables(true), 6000);

    (async () => {
      try {
        const [branchesRes, tenantRes] = await Promise.allSettled([
          httpClient.get('/branches'),
          httpClient.get('/tenancy/current'),
        ]);
        if (!alive) return;
        const branchList =
          branchesRes.status === 'fulfilled'
            ? Array.isArray(branchesRes.value)
              ? branchesRes.value
              : branchesRes.value?.data || []
            : [];
        const primary =
          (branch?.id && branchList.find((b) => b.id === branch.id)) ||
          branchList.find((b) => b.isPrimary) ||
          branchList[0];
        const tenant =
          tenantRes.status === 'fulfilled'
            ? tenantRes.value?.data || tenantRes.value
            : null;
        const branchName = primary?.name?.trim();
        const isGeneric =
          !branchName ||
          ['main branch', 'primary branch', 'default branch'].includes(branchName.toLowerCase());
        setLiveOutletLabel(
          (!isGeneric ? branchName : null) ||
            tenant?.name ||
            user?.business?.name ||
            branchName ||
            `${foodBrand.shortName} Floor`,
        );
      } catch {}
    })();

    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, [branch?.id, loadTables, user?.business?.name]);

  // Auto-select first table (or first occupied table) for Right Details Panel
  useEffect(() => {
    if (tables.length === 0) {
      setSelectedTableId(null);
      return;
    }
    if (!selectedTableId || !tables.some((t) => t.id === selectedTableId)) {
      const firstOcc = tables.find(
        (t) => t.status === 'OCCUPIED' || t.activeSession || t.activeOrder,
      );
      setSelectedTableId((firstOcc || tables[0]).id);
    }
  }, [tables, selectedTableId]);

  // Close floating context menu / header quick menu on outside click / Escape
  useEffect(() => {
    if (!contextMenu && !detailsStatusOpen && !headerMenuOpen) return;
    const closeAll = () => {
      setContextMenu(null);
      setContextStatusSubmenu(false);
      setDetailsStatusOpen(false);
      setHeaderMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') closeAll();
    };
    window.addEventListener('click', closeAll);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', closeAll);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu, detailsStatusOpen]);

  // Normalize effective status helper
  const getEffectiveStatus = useCallback((t) => {
    if (!t) return 'AVAILABLE';
    if (t.activeSession || t.activeOrder || t.status === 'OCCUPIED') return 'OCCUPIED';
    if (t.status === 'RESERVED') return 'RESERVED';
    return 'AVAILABLE';
  }, []);

  // All Dining Areas combining DB areas + saved areas
  const allDiningAreas = useMemo(() => {
    const map = new Map();
    // First register DB areas with actual counts
    tables.forEach((t) => {
      const areaName = (t.area || 'Ground Floor').trim();
      const key = areaName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { name: areaName, count: 0 });
      }
      map.get(key).count += 1;
    });
    // Also include saved custom areas even if count is currently 0
    savedAreas.forEach((a) => {
      const clean = String(a || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { name: clean, count: 0 });
      }
    });
    return Array.from(map.values());
  }, [tables, savedAreas]);

  // Live 5 KPI Counts
  const stats = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let reserved = 0;
    const activeAreas = new Set();

    tables.forEach((t) => {
      const st = getEffectiveStatus(t);
      if (st === 'OCCUPIED') occupied += 1;
      else if (st === 'RESERVED') reserved += 1;
      else available += 1;

      const areaName = (t.area || 'Ground Floor').trim();
      if (areaName) activeAreas.add(areaName.toLowerCase());
    });

    return {
      total: tables.length,
      available,
      occupied,
      reserved,
      areasCount: Math.max(activeAreas.size, tables.length > 0 ? activeAreas.size : allDiningAreas.length),
    };
  }, [tables, getEffectiveStatus, allDiningAreas.length]);

  // Filtered tables
  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tables.filter((t) => {
      const tArea = (t.area || 'Ground Floor').trim();
      if (selectedArea !== 'ALL' && tArea.toLowerCase() !== selectedArea.toLowerCase()) {
        return false;
      }
      const eff = getEffectiveStatus(t);
      if (statusFilter !== 'ALL' && eff !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (t.name || '').toLowerCase().includes(q) ||
        (t.code || '').toLowerCase().includes(q) ||
        tArea.toLowerCase().includes(q) ||
        String(t.capacity || '').includes(q)
      );
    });
  }, [tables, selectedArea, statusFilter, searchQuery, getEffectiveStatus]);

  // Group filtered tables by Dining Area for Floor View banners
  const groupedByArea = useMemo(() => {
    const groups = new Map();
    filteredTables.forEach((t) => {
      const areaName = (t.area || 'Ground Floor').trim();
      if (!groups.has(areaName)) groups.set(areaName, []);
      groups.get(areaName).push(t);
    });
    return Array.from(groups.entries()).map(([areaName, list]) => ({
      areaName,
      tables: list,
    }));
  }, [filteredTables]);

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) || null,
    [tables, selectedTableId],
  );

  // Compute live "Occupied For" duration for selectedTable
  const selectedOccupiedDuration = useMemo(() => {
    if (!selectedTable || getEffectiveStatus(selectedTable) !== 'OCCUPIED') return '—';
    const ts =
      selectedTable.activeOrder?.openedAt ||
      selectedTable.activeSession?.openedAt ||
      selectedTable.updatedAt;
    if (!ts) return 'Just seated';
    const mins = Math.max(1, Math.floor((Date.now() - new Date(ts).getTime()) / 60000));
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  }, [selectedTable, getEffectiveStatus]);

  const runAction = async (fn, successMsg = '') => {
    if (busy) return;
    setBusy(true);
    setError('');
    if (successMsg) setSuccess('');
    try {
      await fn();
      await loadTables(true);
      if (successMsg) {
        setSuccess(successMsg);
        setTimeout(() => setSuccess(''), 4000);
      }
    } catch (e) {
      setError(e?.response?.data?.error?.message || e?.message || 'Action could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  // Focus & scroll to Create Table form
  const focusCreateForm = () => {
    setForm({
      name: '',
      code: '',
      capacity: '',
      area: selectedArea !== 'ALL' ? selectedArea : '',
    });
    createFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => nameInputRef.current?.focus(), 220);
  };

  // Create New Table (Bottom Bar — Strictly Create Only)
  const handleSaveTable = (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (cleanName.length < 1 || cleanName.length > 60) {
      setError('Table Name is required (1 to 60 characters).');
      return;
    }
    if (form.code.trim().length > 24) {
      setError('Table Code must be at most 24 characters.');
      return;
    }
    const seats = Number(form.capacity);
    if (!Number.isInteger(seats) || seats < 1 || seats > 50) {
      setError('Please enter a valid Capacity (1 to 50 seats).');
      return;
    }
    const areaChosen = (form.area || 'Ground Floor').trim();

    if (areaChosen && !savedAreas.some((a) => a.toLowerCase() === areaChosen.toLowerCase())) {
      setSavedAreas((prev) => [...prev, areaChosen]);
    }

    const payload = {
      name: form.name.trim(),
      ...(form.code.trim() ? { code: form.code.trim() } : {}),
      capacity: seats,
      area: areaChosen,
    };

    runAction(async () => {
      const created = await restaurantApi.createTable({
        ...payload,
        ...(branch?.id ? { branchId: branch.id } : {}),
      });
      const newObj = created?.data ?? created;
      if (newObj?.id) setSelectedTableId(newObj.id);
      setForm(emptyForm);
    }, `Table "${payload.name}" created with ${seats} chairs in ${areaChosen}.`);
  };

  // Start In-Place Edit (Right inside List Row when in List View, or right inside Table Details when in Floor View)
  const handleStartEdit = (table, source = 'auto') => {
    setContextMenu(null);
    setSelectedTableId(table.id);
    const draft = {
      name: table.name || '',
      code: table.code || '',
      capacity: String(table.capacity || 4),
      area: (table.area || 'Ground Floor').trim(),
      status: getEffectiveStatus(table),
    };
    setEditDraft(draft);

    if (source === 'list' || (source === 'auto' && viewMode === 'LIST')) {
      setDetailsEditMode(false);
      setInlineEditId(table.id);
    } else {
      setInlineEditId(null);
      setDetailsEditMode(true);
      setShowDetailsSidebar(true);
    }
  };

  const handleCancelInlineEdit = () => {
    setInlineEditId(null);
    setDetailsEditMode(false);
  };

  const handleSaveInlineEdit = (tableId) => {
    const cleanName = editDraft.name.trim();
    if (cleanName.length < 1 || cleanName.length > 60) {
      setError('Table Name must be 1 to 60 characters.');
      return;
    }
    const seats = Number(editDraft.capacity);
    if (!Number.isInteger(seats) || seats < 1 || seats > 50) {
      setError('Capacity must be between 1 and 50 seats.');
      return;
    }
    const areaChosen = (editDraft.area || 'Ground Floor').trim();
    if (areaChosen && !savedAreas.some((a) => a.toLowerCase() === areaChosen.toLowerCase())) {
      setSavedAreas((prev) => [...prev, areaChosen]);
    }

    const payload = {
      name: editDraft.name.trim(),
      ...(editDraft.code.trim() ? { code: editDraft.code.trim() } : {}),
      capacity: seats,
      area: areaChosen,
      ...(editDraft.status ? { status: editDraft.status } : {}),
    };

    runAction(async () => {
      await restaurantApi.updateTable(tableId, payload);
      setInlineEditId(null);
      setDetailsEditMode(false);
    }, `Table "${payload.name}" updated.`);
  };

  const handleDeleteTable = (table) => {
    setContextMenu(null);
    if (getEffectiveStatus(table) === 'OCCUPIED') {
      setError(`Close or settle the active order on "${table.name}" before deleting.`);
      return;
    }
    if (!window.confirm(`Are you sure you want to delete "${table.name}"?`)) return;
    runAction(async () => {
      await restaurantApi.deleteTable(table.id);
      if (inlineEditId === table.id) setInlineEditId(null);
      if (selectedTableId === table.id) setDetailsEditMode(false);
    }, `Table "${table.name}" deleted.`);
  };

  const handleChangeStatus = (table, nextStatus) => {
    setContextMenu(null);
    setContextStatusSubmenu(false);
    setDetailsStatusOpen(false);
    runAction(
      () => restaurantApi.updateTableStatus(table.id, nextStatus),
      `${table.name} status updated to ${nextStatus.charAt(0) + nextStatus.slice(1).toLowerCase()}.`,
    );
  };

  const handleOpenContextMenu = (e, table) => {
    setSelectedTableId(table.id);
    setContextStatusSubmenu(false);
    const menuWidth = 215;
    const menuHeight = 325;
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 16);
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 16);
    setContextMenu({ x: Math.max(12, x), y: Math.max(12, y), table });
  };

  const handleShowQr = async (table) => {
    setContextMenu(null);
    try {
      const response = await restaurantApi.getTableQr(table.id);
      const data = response?.data ?? response;
      const image = await QRCode.toDataURL(data.qrPayload);
      setQrModal({ ...data, image });
    } catch (e) {
      setError(e?.message || 'Could not generate QR code for this table.');
    }
  };

  const handleAddDiningArea = (e) => {
    e.preventDefault();
    const trimmed = newAreaInput.trim();
    if (!trimmed) return;
    if (!savedAreas.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      setSavedAreas((prev) => [...prev, trimmed]);
    }
    setSelectedArea(trimmed);
    setForm((f) => ({ ...f, area: trimmed }));
    setNewAreaInput('');
    setSuccess(`Dining area "${trimmed}" added. You can now assign tables to "${trimmed}".`);
    setTimeout(() => setSuccess(''), 3500);
  };

  const handleConfirmMoveOrder = (e) => {
    e.preventDefault();
    if (!moveModalTable || !moveTargetId) return;
    const src = moveModalTable;
    const target = tables.find((t) => t.id === moveTargetId);
    setMoveModalTable(null);
    setMoveTargetId('');
    runAction(async () => {
      await restaurantApi.moveTableOrder(src.id, target.id);
      setSelectedTableId(target.id);
    }, `Moved order from ${src.name} to ${target?.name || 'target table'}.`);
  };

  const handleConfirmMergeOrder = (e) => {
    e.preventDefault();
    if (!mergeModalTable || !mergeTargetId) return;
    const src = mergeModalTable;
    const target = tables.find((t) => t.id === mergeTargetId);
    setMergeModalTable(null);
    setMergeTargetId('');
    runAction(async () => {
      await restaurantApi.mergeTableOrders(src.id, target.id);
      setSelectedTableId(target.id);
    }, `Merged order from ${src.name} into ${target?.name || 'target table'}.`);
  };

  const getAreaIcon = (areaName) => {
    const lower = String(areaName || '').toLowerCase();
    if (lower.includes('balcony') || lower.includes('first') || lower.includes('upper')) {
      return Building2;
    }
    if (lower.includes('terrace') || lower.includes('outdoor') || lower.includes('patio') || lower.includes('roof')) {
      return Umbrella;
    }
    return Layers;
  };

  const availableTablesForMove = useMemo(
    () => tables.filter((t) => getEffectiveStatus(t) === 'AVAILABLE' && t.id !== moveModalTable?.id),
    [tables, getEffectiveStatus, moveModalTable?.id],
  );

  const occupiedTablesForMerge = useMemo(
    () =>
      tables.filter(
        (t) =>
          t.id !== mergeModalTable?.id &&
          (getEffectiveStatus(t) === 'OCCUPIED' || getEffectiveStatus(t) === 'AVAILABLE'),
      ),
    [tables, getEffectiveStatus, mergeModalTable?.id],
  );

  const outletDisplay = liveOutletLabel || branch?.name || user?.business?.name || `${foodBrand.shortName} Floor`;
  const selectedStatus = selectedTable ? getEffectiveStatus(selectedTable) : 'AVAILABLE';
  const selectedCode = selectedTable
    ? selectedTable.code ||
      (selectedTable.name?.match(/\d+/)
        ? `T-${selectedTable.name.match(/\d+/)[0]}`
        : selectedTable.name)
    : '—';

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#FAF4EC] p-4 sm:p-6 overflow-y-auto'
          : 'w-full pb-12'
      } text-[#2B1409] font-sans select-none space-y-4`}
    >
      {/* ── ROW 1: BREADCRUMB & HERO ACTION HEADER ── */}
      <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-3 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm border-b border-[#EFE2D3]/80 space-y-2.5">
        <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252]">
          <Link
            to="/restaurant/dashboard"
            className="inline-flex items-center gap-1.5 font-bold text-[#4A200D] hover:text-[#B84A14] transition-colors"
          >
            <Home className="w-3.5 h-3.5 text-[#5A2912]" />
            <span>{brandFoodPanelText('Café Operations', businessCategory)}</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-extrabold text-[#2B1409]">Table Management</span>
        </PageBreadcrumbTrail>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          {/* Left Title + Outlet Badge */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-[0_6px_16px_rgba(234,88,12,0.28)] flex items-center justify-center shrink-0">
              <DiningTableEmblem className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#4A1D0A] leading-tight">
                  Table Management
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EC] border border-[#C0E7CE] text-[#146C3B] text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                  <span className="truncate max-w-[200px]">{outletDisplay}</span>
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#6F5444] font-medium mt-0.5">
                Create, configure, and manage dining tables, floor areas, orders, and live table occupancy in one place.
              </p>
            </div>
          </div>

          {/* Right Top Action Bar: Always-Visible "+ Create Table" + Compact "Menu" Button */}
          <div
            className="relative flex flex-wrap items-center gap-1.5 self-start xl:self-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Primary Action: Always Visible */}
            <button
              type="button"
              onClick={focusCreateForm}
              className="h-8 px-3 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#7A350E] hover:to-[#592306] text-white text-[11.5px] font-extrabold shadow-xs inline-flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Create Table</span>
            </button>

            {/* Collapsible Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setHeaderMenuOpen((v) => !v)}
              className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                headerMenuOpen
                  ? 'bg-[#FFF3E4] border-[#C87941] text-[#6E2E0B] shadow-2xs'
                  : 'bg-[#FFFDFB] hover:bg-[#FFF3E6] border-[#E5D2C0] text-[#4A200D] shadow-2xs'
              }`}
              title="Open table operations menu"
            >
              <List className="w-3.5 h-3.5 text-[#8B3E12]" />
              <span>Menu</span>
              <ChevronDown
                className={`w-3 h-3 text-[#7D5E49] transition-transform duration-150 ${
                  headerMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Compact Popover Menu showing the 4 operations on click */}
            {headerMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 rounded-2xl bg-[#FFFDFB] border border-[#E6D3C1] shadow-[0_14px_34px_rgba(45,20,7,0.16)] p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100">
                <button
                  type="button"
                  onClick={() => {
                    setHeaderMenuOpen(false);
                    setAreasModalOpen(true);
                  }}
                  className="w-full h-8 px-2.5 rounded-xl hover:bg-[#FAF1E6] text-[#3B1A0B] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors cursor-pointer text-left"
                >
                  <Layers className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="truncate">Manage Dining Areas</span>
                </button>

                <Link
                  to="/pos/tables"
                  onClick={() => setHeaderMenuOpen(false)}
                  className="w-full h-8 px-2.5 rounded-xl bg-[#FDF2E6] hover:bg-[#F9E3CC] text-[#7A350E] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors"
                >
                  <Receipt className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="truncate">Table Billing Desk</span>
                </Link>

                <Link
                  to="/restaurant/live-orders"
                  onClick={() => setHeaderMenuOpen(false)}
                  className="w-full h-8 px-2.5 rounded-xl hover:bg-[#FAF1E6] text-[#3B1A0B] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors"
                >
                  <Radio className="w-3.5 h-3.5 text-[#D95D1E] shrink-0" />
                  <span className="truncate">Live Orders</span>
                </Link>

                <Link
                  to="/restaurant/kds"
                  onClick={() => setHeaderMenuOpen(false)}
                  className="w-full h-8 px-2.5 rounded-xl hover:bg-[#FAF1E6] text-[#3B1A0B] text-[11.5px] font-extrabold flex items-center gap-2 transition-colors"
                >
                  <ChefHat className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />
                  <span className="truncate">Kitchen KDS</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── ALERTS / TOASTS ── */}
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-xs font-bold flex items-center justify-between shadow-2xs"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#E11D48]" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="p-1 rounded-lg hover:bg-rose-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-2xl bg-[#EAF8EE] border border-[#BFE8CB] text-[#14532D] text-xs font-bold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16A34A]" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="p-1 rounded-lg hover:bg-emerald-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── ROW 2: 5 LIVE KPI SUMMARY CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* 1. Total Tables */}
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFDF9] to-[#FDF2E7] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'ALL' ? 'border-[#D98245] ring-1 ring-[#D98245]/25' : 'border-[#EFE0D0]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FCE5CE] text-[#B84A14] flex items-center justify-center shrink-0">
              <DiningTableEmblem className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#6E4932]">Total Tables</div>
              <div className="text-xl font-black text-[#3B1A0B] leading-tight">
                {stats.total}
              </div>
            </div>
          </div>
        </button>

        {/* 2. Available */}
        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'AVAILABLE' ? 'ALL' : 'AVAILABLE'))}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#ECFBF1] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'AVAILABLE' ? 'border-[#16A34A] ring-2 ring-[#16A34A]/20' : 'border-[#D1EEDB]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D7F5E1] text-[#15803D] flex items-center justify-center shrink-0">
              <SofaSeatIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#1E4D31]">Available</div>
              <div className="text-xl font-black text-[#122B1C] leading-tight">
                {stats.available}
              </div>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] shrink-0" />
        </button>

        {/* 3. Occupied / Seated */}
        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'OCCUPIED' ? 'ALL' : 'OCCUPIED'))}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#FFF6E5] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'OCCUPIED' ? 'border-[#EA580C] ring-2 ring-[#EA580C]/20' : 'border-[#F5E1BA]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FDE7C2] text-[#C2520A] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#6E4418]">Occupied</div>
              <div className="text-xl font-black text-[#3B1A0B] leading-tight">
                {stats.occupied}
              </div>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C] shrink-0" />
        </button>

        {/* 4. Reserved */}
        <button
          type="button"
          onClick={() => setStatusFilter((s) => (s === 'RESERVED' ? 'ALL' : 'RESERVED'))}
          className={`text-left rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#F4EEFF] border px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all ${
            statusFilter === 'RESERVED' ? 'border-[#7C3AED] ring-2 ring-[#7C3AED]/20' : 'border-[#E3D7FA]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E8DCFF] text-[#6D28D9] flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#462E75]">Reserved</div>
              <div className="text-xl font-black text-[#2B1409] leading-tight">
                {stats.reserved}
              </div>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED] shrink-0" />
        </button>

        {/* 5. Dining Areas */}
        <button
          type="button"
          onClick={() => setAreasModalOpen(true)}
          className="col-span-2 sm:col-span-1 text-left rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#EEF2FF] border border-[#DCE3FD] px-3.5 py-2.5 flex items-center justify-between shadow-2xs cursor-pointer hover:-translate-y-0.5 hover:shadow-sm transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#DFE6FF] text-[#4F46E5] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#33386E]">Dining Areas</div>
              <div className="text-xl font-black text-[#2B1409] leading-tight">
                {stats.areasCount}
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* ── ROW 3: COLLAPSIBLE 3-COLUMN INTERACTIVE FLOOR WORKSPACE ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start transition-all">
        {/* LEFT COLUMN (Collapsible): Dining Areas & Table Status */}
        {showAreasSidebar && (
          <aside className="lg:col-span-3 xl:col-span-2 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-5">
            {/* Dining Areas List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 text-[14px] font-extrabold text-[#4A1D0A]">
                  <Layers className="w-4 h-4 text-[#8B3E12] shrink-0" />
                  <span>Dining Areas</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAreasModalOpen(true)}
                    className="px-2 py-1 rounded-lg bg-[#FAF2E8] hover:bg-[#F3E2CE] border border-[#E6D1BC] text-[10.5px] font-extrabold text-[#5A2912] inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAreasSidebar(false)}
                    className="p-1 rounded-lg text-[#8C6D5B] hover:text-[#2B1409] hover:bg-[#FAF1E6] cursor-pointer"
                    title="Hide Dining Areas panel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            <div className="space-y-1.5">
              {/* All Tables Button */}
              <button
                type="button"
                onClick={() => setSelectedArea('ALL')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  selectedArea === 'ALL'
                    ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-sm'
                    : 'bg-[#FAF3EB] hover:bg-[#F4E6D6] text-[#3B1A0B]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">All Tables</span>
                </span>
                <CountBadge count={stats.total}
                  className={`text-xs font-black ${
                    selectedArea === 'ALL' ? 'text-white' : 'text-[#5A2912]'
                  }`}
                 />
              </button>

              {/* Scrollable Dynamic Area Buttons (Stays compact even with many areas) */}
              <div
                className="space-y-1.5 max-h-[215px] overflow-y-auto overscroll-contain pr-1 scroll-smooth"
                style={{ scrollbarWidth: 'thin', scrollbarColor: 'var(--cafe-accent, #111111) var(--cafe-page-bg, #F6F7F8)' }}
              >
                {allDiningAreas.map((area) => {
                  const AreaIcon = getAreaIcon(area.name);
                  const isSelected = selectedArea.toLowerCase() === area.name.toLowerCase();
                  return (
                    <button
                      key={area.name}
                      type="button"
                      onClick={() => setSelectedArea(area.name)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-sm font-extrabold'
                          : 'bg-[#FAF3EB]/85 hover:bg-[#F3E4D4] text-[#3B1A0B]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <AreaIcon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? 'text-white' : 'text-[#8B3E12]'
                          }`}
                        />
                        <span className="truncate">{area.name}</span>
                      </span>
                      <CountBadge count={area.count}
                        className={`text-xs font-black shrink-0 ${
                          isSelected ? 'text-white' : 'text-[#3B1A0B]'
                        }`}
                       />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-[#F2E5D7]" />

          {/* Table Status Legend & Quick Filter */}
          <div className="space-y-2.5">
            <h3 className="text-[14px] font-extrabold text-[#4A1D0A]">Table Status</h3>
            <div className="space-y-1.5 text-xs">
              {[
                { id: 'AVAILABLE', label: 'Available', count: stats.available, dot: 'bg-[#16A34A]' },
                { id: 'OCCUPIED', label: 'Occupied', count: stats.occupied, dot: 'bg-[#EA580C]' },
                { id: 'RESERVED', label: 'Reserved', count: stats.reserved, dot: 'bg-[#8B5CF6]' },
              ].map((st) => {
                const active = statusFilter === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter((prev) => (prev === st.id ? 'ALL' : st.id))}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-colors cursor-pointer ${
                      active ? 'bg-[#FFF0E2] border border-[#EAB88F] font-extrabold' : 'hover:bg-[#FAF3EB] font-bold'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-[#3B1A0B]">
                      <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
                      <span>{st.label}</span>
                    </span>
                    <CountBadge count={st.count} className="font-black text-[#2B1409]" />
                  </button>
                );
              })}
            </div>
            </div>
          </aside>
        )}

        {/* CENTER COLUMN: Expands to Full Width when Side Panels are Hidden */}
        <section
          className={`${
            showAreasSidebar && showDetailsSidebar
              ? 'lg:col-span-6 xl:col-span-7'
              : showAreasSidebar
              ? 'lg:col-span-9 xl:col-span-10'
              : showDetailsSidebar
              ? 'lg:col-span-9'
              : 'lg:col-span-12'
          } rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-3.5 min-h-[510px] flex flex-col transition-all duration-200`}
        >
          {/* Left Panel Button + Search + View Toggle + Area Dropdown + Fullscreen + Right Panel Button */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Left Side: Dining Areas Panel Toggle Button + Search Input */}
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <button
                type="button"
                onClick={() => setShowAreasSidebar((v) => !v)}
                className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                  showAreasSidebar
                    ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] border-[#6E2E0B] text-white shadow-xs'
                    : 'bg-[#FFFDFB] hover:bg-[#FAF1E6] border-[#E5D3C1] text-[#4A200D]'
                }`}
                title={showAreasSidebar ? 'Hide Dining Areas & Status panel' : 'Open Dining Areas & Status panel'}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Dining Areas</span>
                <CountBadge count={stats.areasCount}
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                    showAreasSidebar ? 'bg-white/20 text-white' : 'bg-[#FAF1E6] text-[#8B3E12]'
                  }`}
                 />
              </button>

              <div className="relative flex-1 min-w-[150px] max-w-md">
                <Search className="w-3.5 h-3.5 text-[#8C6D5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search table (e.g. T-1, Table-5)..."
                  className="w-full h-8 pl-8 pr-7 rounded-xl bg-[#FAF6F0] border border-[#E6D5C4] text-[11.5px] font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C6D5B] hover:text-[#2B1409]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Floor View / List View Segmented Toggle */}
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[#F5ECE2] border border-[#E5D3C1] h-8">
                <button
                  type="button"
                  onClick={() => setViewMode('FLOOR')}
                  className={`inline-flex items-center gap-1.5 px-2.5 h-full rounded-lg text-[11.5px] font-extrabold transition-all cursor-pointer ${
                    viewMode === 'FLOOR'
                      ? 'bg-[#7C360E] text-white shadow-2xs'
                      : 'text-[#5A3419] hover:text-[#2B1409]'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>Floor View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('LIST')}
                  className={`inline-flex items-center gap-1.5 px-2.5 h-full rounded-lg text-[11.5px] font-extrabold transition-all cursor-pointer ${
                    viewMode === 'LIST'
                      ? 'bg-[#7C360E] text-white shadow-2xs'
                      : 'text-[#5A3419] hover:text-[#2B1409]'
                  }`}
                >
                  <List className="w-3 h-3" />
                  <span>List View</span>
                </button>
              </div>

              {/* Area Dropdown */}
              <div className="relative">
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="h-8 pl-2.5 pr-7 rounded-xl bg-[#FFFDFB] border border-[#E5D3C1] text-[11.5px] font-extrabold text-[#2B1409] appearance-none cursor-pointer focus:outline-none focus:border-[#B85219]"
                >
                  <option value="ALL">All Areas</option>
                  {allDiningAreas.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-[#5A2912] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Expand Fullscreen Button */}
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="h-8 w-8 rounded-xl bg-[#FFFDFB] hover:bg-[#FAF1E6] border border-[#E5D3C1] text-[#5A2912] flex items-center justify-center transition-colors cursor-pointer"
                title={isFullscreen ? 'Exit Fullscreen' : 'Expand Floor View'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>

              {/* Right Side: Table Details Panel Toggle Button */}
              <button
                type="button"
                onClick={() => setShowDetailsSidebar((v) => !v)}
                className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                  showDetailsSidebar
                    ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] border-[#6E2E0B] text-white shadow-xs'
                    : 'bg-[#FFFDFB] hover:bg-[#FAF1E6] border-[#E5D3C1] text-[#4A200D]'
                }`}
                title={showDetailsSidebar ? 'Hide Table Details panel' : 'Open Table Details panel'}
              >
                <DiningTableEmblem className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table Details</span>
                {selectedTable && (
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                      showDetailsSidebar ? 'bg-white/20 text-white' : 'bg-[#FDEBD8] text-[#B4460E]'
                    }`}
                  >
                    {selectedCode}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Top Horizontal Dining Area Tabs Strip Inside Table Section */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-[#F2E5D7]"
          >
            <button
              type="button"
              onClick={() => setSelectedArea('ALL')}
              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11.5px] font-extrabold transition-all cursor-pointer ${
                selectedArea === 'ALL'
                  ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-xs'
                  : 'bg-[#FAF3EB] hover:bg-[#F3E3D2] text-[#4A200D] border border-[#EAD7C4]'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span>All Areas</span>
              <CountBadge count={stats.total}
                className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                  selectedArea === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-[#6E391B]'
                }`}
               />
            </button>

            {allDiningAreas.map((area) => {
              const AreaIcon = getAreaIcon(area.name);
              const active = selectedArea.toLowerCase() === area.name.toLowerCase();
              return (
                <button
                  key={area.name}
                  type="button"
                  onClick={() => setSelectedArea(area.name)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11.5px] font-extrabold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-xs'
                      : 'bg-[#FAF3EB] hover:bg-[#F3E3D2] text-[#4A200D] border border-[#EAD7C4]'
                  }`}
                >
                  <AreaIcon className="w-3 h-3" />
                  <span>{area.name}</span>
                  <CountBadge count={area.count}
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-[#6E391B]'
                    }`}
                   />
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setAreasModalOpen(true)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white hover:bg-[#FAF1E6] border border-dashed border-[#D8BEA6] text-[11px] font-extrabold text-[#7C360E] cursor-pointer"
              title="Add or manage dining areas"
            >
              <Plus className="w-3 h-3" />
              <span>Area</span>
            </button>
          </div>

          {/* Floor Canvas or List Table */}
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 text-[#8C6D5B] gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[#B85219]" />
              <span className="text-xs font-semibold">{brandFoodPanelText('Loading live café floor plan...', businessCategory)}</span>
            </div>
          ) : filteredTables.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4 rounded-2xl border border-dashed border-[#E5D3C1] bg-[#FAF4EC]/55 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F7E6D5] text-[#8B3E12] flex items-center justify-center">
                <DiningTableEmblem className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#3B1A0B]">
                  {tables.length === 0
                    ? 'No dining tables created yet'
                    : selectedArea !== 'ALL'
                    ? `No tables in "${selectedArea}" yet`
                    : 'No tables match your filter'}
                </h3>
                <p className="text-xs text-[#7D6252] mt-0.5 max-w-sm">
                  {tables.length === 0 || selectedArea !== 'ALL'
                    ? `Click "+ Create Table" below to add a dining table${
                        selectedArea !== 'ALL' ? ` to ${selectedArea}` : ''
                      }.`
                    : 'Clear your search or switch Status back to All Tables.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={focusCreateForm}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {selectedArea !== 'ALL' ? `Add Table to ${selectedArea}` : 'Create First Table'}
                  </span>
                </button>
                {(statusFilter !== 'ALL' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#FAF1E6] border border-[#E5D2C0] text-[#5A2912] text-xs font-extrabold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          ) : viewMode === 'FLOOR' ? (
            <div className="space-y-2.5 flex-1 flex flex-col">
              {/* Single Unified Active Area Floor Box with 2-Row Scroll Criteria */}
              <div className="rounded-2xl bg-[#FDF8F2] border border-[#F0E2D3] overflow-hidden flex flex-col">
                <div className="px-4 py-2.5 bg-[#F8ECDE] border-b border-[#EFE0CF] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-[13px]">
                    <Layers className="w-4 h-4 text-[#8B3E12]" />
                    <span className="font-extrabold text-[#3B1A0B]">
                      {selectedArea === 'ALL' ? 'All Dining Areas' : selectedArea}
                    </span>
                    <span className="text-[#7D5E49] font-semibold">
                      ({filteredTables.length} Table{filteredTables.length === 1 ? '' : 's'})
                    </span>
                  </div>
                  {filteredTables.length > 8 && (
                    <span className="text-[11px] font-bold text-[#8B3E12]">
                      Scroll inside floor to view more ↓
                    </span>
                  )}
                </div>

                {/* 2-Row Scrollable Tables Viewport */}
                <div
                  ref={floorScrollRef}
                  className={`overflow-y-auto overscroll-contain p-4 scroll-smooth ${
                    isFullscreen ? 'max-h-[calc(100vh-290px)]' : 'max-h-[438px]'
                  }`}
                  style={{ scrollbarWidth: 'thin', scrollbarColor: 'var(--cafe-accent, #111111) var(--cafe-page-bg, #F6F7F8)' }}
                >
                  <div
                    className={`grid gap-3 justify-items-center ${
                      !showAreasSidebar && !showDetailsSidebar
                        ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
                        : !showAreasSidebar || !showDetailsSidebar
                        ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'
                        : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
                    }`}
                  >
                    {filteredTables.map((table, idx) => (
                      <RealisticFloorTable
                        key={table.id}
                        table={table}
                        index={idx}
                        isSelected={selectedTableId === table.id}
                        showAreaBadge={selectedArea === 'ALL'}
                        onClick={(t) => {
                          setSelectedTableId(t.id);
                          setDetailsEditMode(false);
                          setShowDetailsSidebar(true);
                        }}
                        onContextMenu={handleOpenContextMenu}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#8C6D5B] text-center pt-0.5">
                Tip: Select any <strong>Dining Area</strong> tab above, <strong>click</strong> a table for details, or <strong>right-click</strong> a table for quick actions.
              </p>
            </div>
          ) : (
            /* LIST VIEW DIRECTORY (Also Scroll-Capped so Page Never Grows Long) */
            <div
              ref={floorScrollRef}
              className={`overflow-x-auto overflow-y-auto overscroll-contain flex-1 rounded-xl border border-[#F2E5D7] ${
                isFullscreen ? 'max-h-[calc(100vh-290px)]' : 'max-h-[438px]'
              }`}
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'var(--cafe-accent, #111111) var(--cafe-page-bg, #F6F7F8)' }}
            >
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[#F9EDE0] text-[#5C2B10] text-xs font-extrabold shadow-2xs">
                    <th className="py-2.5 px-3 rounded-l-xl">#</th>
                    <th className="py-2.5 px-3">Table Name</th>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Area</th>
                    <th className="py-2.5 px-3">Capacity</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 rounded-r-xl text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3E6D8] text-xs">
                  {filteredTables.map((table, idx) => {
                    const eff = getEffectiveStatus(table);
                    const isOcc = eff === 'OCCUPIED';
                    const isRes = eff === 'RESERVED';
                    const isRowEditing = inlineEditId === table.id;

                    const onInlineKeyDown = (e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveInlineEdit(table.id);
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        handleCancelInlineEdit();
                      }
                    };

                    return (
                      <tr
                        key={table.id}
                        onClick={() => {
                          setSelectedTableId(table.id);
                          setDetailsEditMode(false);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          handleOpenContextMenu(e, table);
                        }}
                        className={`transition-colors ${
                          isRowEditing
                            ? 'bg-[#FFF3E3] ring-1 ring-[#D97736]/40'
                            : selectedTableId === table.id
                            ? 'bg-[#FFF5E8] cursor-pointer'
                            : 'hover:bg-[#FDF7F0] cursor-pointer'
                        }`}
                      >
                        <td className="py-3 px-3 font-extrabold text-[#6E391B]">
                          {String(idx + 1).padStart(2, '0')}
                        </td>

                        {/* Table Name (In-Place Input when Editing) */}
                        <td className="py-2.5 px-3 font-extrabold text-[#2B1409]">
                          {isRowEditing ? (
                            <input
                              type="text"
                              autoFocus
                              value={editDraft.name}
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={onInlineKeyDown}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, name: e.target.value }))
                              }
                              className="w-full min-w-[110px] h-8 px-2.5 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none focus:ring-2 focus:ring-[#C87941]/25"
                            />
                          ) : (
                            table.name
                          )}
                        </td>

                        {/* Table Code (In-Place Input when Editing) */}
                        <td className="py-2.5 px-3">
                          {isRowEditing ? (
                            <input
                              type="text"
                              value={editDraft.code}
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={onInlineKeyDown}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, code: e.target.value }))
                              }
                              placeholder="e.g. T-1"
                              className="w-20 h-8 px-2 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none focus:ring-2 focus:ring-[#C87941]/25"
                            />
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-md bg-white border border-[#E2D2C3] font-bold text-[#3B1A0B]">
                              {table.code || `T-${idx + 1}`}
                            </span>
                          )}
                        </td>

                        {/* Area (In-Place Select when Editing) */}
                        <td className="py-2.5 px-3 font-semibold text-[#5A3419]">
                          {isRowEditing ? (
                            <select
                              value={editDraft.area}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, area: e.target.value }))
                              }
                              className="h-8 px-2 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none"
                            >
                              {allDiningAreas.map((a) => (
                                <option key={a.name} value={a.name}>
                                  {a.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            table.area || 'Ground Floor'
                          )}
                        </td>

                        {/* Capacity (In-Place Number Input when Editing) */}
                        <td className="py-2.5 px-3 font-bold text-[#3B1A0B]">
                          {isRowEditing ? (
                            <div
                              className="inline-flex items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="number"
                                min="1"
                                max="50"
                                value={editDraft.capacity}
                                onKeyDown={onInlineKeyDown}
                                onChange={(e) =>
                                  setEditDraft((d) => ({ ...d, capacity: e.target.value }))
                                }
                                className="w-16 h-8 px-2 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none"
                              />
                              <span className="text-[11px] text-[#6E391B]">Seats</span>
                            </div>
                          ) : (
                            `${table.capacity || 4} Seats`
                          )}
                        </td>

                        {/* Status (In-Place Select when Editing) */}
                        <td className="py-2.5 px-3">
                          {isRowEditing ? (
                            <select
                              disabled={Boolean(table.activeOrder || table.activeSession)}
                              value={editDraft.status}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, status: e.target.value }))
                              }
                              className="h-8 px-2 rounded-lg bg-white border border-[#C87941] text-xs font-bold text-[#2B1409] focus:outline-none disabled:opacity-60"
                            >
                              <option value="AVAILABLE">Available</option>
                              <option value="OCCUPIED">Occupied</option>
                              <option value="RESERVED">Reserved</option>
                            </select>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                isOcc
                                  ? 'bg-[#FFF1D6] text-[#C2620A]'
                                  : isRes
                                  ? 'bg-[#EFE8FF] text-[#6D28D9]'
                                  : 'bg-[#E5F7EC] text-[#15803D]'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isOcc ? 'bg-[#F59E0B]' : isRes ? 'bg-[#7C3AED]' : 'bg-[#16A34A]'
                                }`}
                              />
                              {isOcc ? 'Occupied' : isRes ? 'Reserved' : 'Available'}
                            </span>
                          )}
                        </td>

                        {/* Actions (In-Row Save & Cancel when Editing) */}
                        <td className="py-2.5 px-3 text-right">
                          <div
                            className="inline-flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isRowEditing ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleSaveInlineEdit(table.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs shadow-2xs cursor-pointer"
                                  title="Save changes"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Save</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={handleCancelInlineEdit}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF1E6] hover:bg-[#EFE0CE] border border-[#DFC8B0] text-[#5A2912] font-bold text-xs cursor-pointer"
                                  title="Cancel editing"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Cancel</span>
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/restaurant/tables/${table.id}/order`)}
                                  className="px-2.5 py-1 rounded-lg bg-[#8B3E12] text-white font-bold hover:bg-[#6E2E0B] cursor-pointer"
                                >
                                  Order
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleShowQr(table)}
                                  className="p-1.5 rounded-lg bg-[#FAF1E6] border border-[#E5D2C0] text-[#5A2912] cursor-pointer"
                                  title="Table QR"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(table, 'list')}
                                  className="p-1.5 rounded-lg bg-[#FAF1E6] hover:bg-[#F2E2CE] border border-[#E5D2C0] text-[#5A2912] cursor-pointer"
                                  title="Edit Table Inline"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isOcc}
                                  onClick={() => handleDeleteTable(table)}
                                  className="p-1.5 rounded-lg bg-[#FFEBEB] border border-[#FACACA] text-[#DC2626] disabled:opacity-40 cursor-pointer"
                                  title="Delete Table"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN (Collapsible): Table Details Inspector Panel */}
        {showDetailsSidebar && (
          <aside className="lg:col-span-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-4">
            <div className="flex items-center justify-between border-b border-[#F2E5D7] pb-3">
              <div className="flex items-center gap-2 text-[16px] font-extrabold text-[#4A1D0A]">
                <DiningTableEmblem className="w-5 h-5 text-[#8B3E12]" />
                <span>Table Details</span>
              </div>
              <button
                type="button"
                onClick={() => setShowDetailsSidebar(false)}
                className="p-1 rounded-lg text-[#8C6D5B] hover:text-[#2B1409] hover:bg-[#FAF1E6] cursor-pointer"
                title="Close Table Details panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

          {!selectedTable ? (
            <div className="py-12 text-center space-y-2 text-xs text-[#8C6D5B]">
              <DiningTableEmblem className="w-8 h-8 mx-auto text-[#C8A98E]" />
              <p className="font-bold text-[#4A1D0A]">No Table Selected</p>
              <p>Click or right-click any dining table on the floor to inspect its live status and order.</p>
            </div>
          ) : detailsEditMode ? (
            /* IN-PLACE INLINE EDIT INSIDE TABLE DETAILS CARD */
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-extrabold text-[#4A1D0A] mb-1">
                  Table Name *
                </label>
                <input
                  type="text"
                  autoFocus
                  value={editDraft.name}
                  onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl bg-white border border-[#C87941] font-bold text-[#2B1409] focus:outline-none focus:ring-2 focus:ring-[#C87941]/25"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#4A1D0A] mb-1">
                    Table Code
                  </label>
                  <input
                    type="text"
                    value={editDraft.code}
                    onChange={(e) => setEditDraft((d) => ({ ...d, code: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl bg-white border border-[#C87941] font-bold text-[#2B1409] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#4A1D0A] mb-1">
                    Capacity (Seats) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={editDraft.capacity}
                    onChange={(e) => setEditDraft((d) => ({ ...d, capacity: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl bg-white border border-[#C87941] font-bold text-[#2B1409] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#4A1D0A] mb-1">
                  Area / Floor
                </label>
                <select
                  value={editDraft.area}
                  onChange={(e) => setEditDraft((d) => ({ ...d, area: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl bg-white border border-[#C87941] font-bold text-[#2B1409] focus:outline-none"
                >
                  {allDiningAreas.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#4A1D0A] mb-1">
                  Status
                </label>
                <select
                  disabled={Boolean(selectedTable.activeOrder || selectedTable.activeSession)}
                  value={editDraft.status}
                  onChange={(e) => setEditDraft((d) => ({ ...d, status: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl bg-white border border-[#C87941] font-bold text-[#2B1409] focus:outline-none disabled:opacity-60"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="OCCUPIED">Occupied</option>
                  <option value="RESERVED">Reserved</option>
                </select>
              </div>

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCancelInlineEdit}
                  className="h-9 rounded-xl bg-[#FAF1E6] hover:bg-[#EFE0CE] border border-[#E5D2C0] text-[#5A2912] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSaveInlineEdit(selectedTable.id)}
                  className="h-9 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold inline-flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Selected Table Code Pill + Status Badge */}
              <div className="flex items-center justify-between gap-2">
                <span className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#EA6A1F] to-[#D4510B] text-white text-sm font-black shadow-xs">
                  {selectedCode}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                    selectedStatus === 'OCCUPIED'
                      ? 'bg-[#FFF1D6] text-[#C2620A]'
                      : selectedStatus === 'RESERVED'
                      ? 'bg-[#EFE8FF] text-[#6D28D9]'
                      : 'bg-[#E5F7EC] text-[#15803D]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      selectedStatus === 'OCCUPIED'
                        ? 'bg-[#F59E0B]'
                        : selectedStatus === 'RESERVED'
                        ? 'bg-[#7C3AED]'
                        : 'bg-[#16A34A]'
                    }`}
                  />
                  {selectedStatus === 'OCCUPIED'
                    ? 'Occupied'
                    : selectedStatus === 'RESERVED'
                    ? 'Reserved'
                    : 'Available'}
                </span>
              </div>

              {/* 6 Live Key-Value Rows matching Reference Image */}
              <div className="divide-y divide-[#F5EBE0] text-xs">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <Tag className="w-3.5 h-3.5 text-[#8B3E12]" />
                    <span>Table Code</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">{selectedCode}</span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <Users className="w-3.5 h-3.5 text-[#8B3E12]" />
                    <span>Capacity</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">
                    {selectedTable.capacity || 4} Seats
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <Layers className="w-3.5 h-3.5 text-[#8B3E12]" />
                    <span>Area / Floor</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">
                    {selectedTable.area || 'Ground Floor'}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <FileText className="w-3.5 h-3.5 text-[#8B3E12]" />
                    <span>Current Order</span>
                  </span>
                  {selectedTable.activeOrder ? (
                    <button
                      type="button"
                      onClick={() => setOrderDetailsTable(selectedTable)}
                      className="font-extrabold text-[#C25216] hover:underline cursor-pointer"
                    >
                      {selectedTable.activeOrder.kotId}
                    </button>
                  ) : (
                    <span className="font-bold text-[#9C8171]">—</span>
                  )}
                </div>

                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <Users className="w-3.5 h-3.5 text-[#8B3E12]" />
                    <span>Guests</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">
                    {selectedStatus === 'OCCUPIED'
                      ? selectedTable.activeOrder?.guestCount ||
                        selectedTable.activeSession?.guestCount ||
                        selectedTable.capacity ||
                        4
                      : 0}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#6F5444] font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#8B3E12]" />
                    <span>Occupied For</span>
                  </span>
                  <span className="font-extrabold text-[#2B1409]">
                    {selectedOccupiedDuration}
                  </span>
                </div>
              </div>

              {/* Active Order Summary Pill if Occupied */}
              {selectedTable.activeOrder && (
                <div className="p-3 rounded-xl bg-[#FFF6EB] border border-[#F2D5B6] flex items-center justify-between text-xs">
                  <div>
                    <div className="font-extrabold text-[#4A1D0A]">
                      {selectedTable.activeOrder.items?.length || 0} Item
                      {(selectedTable.activeOrder.items?.length || 0) === 1 ? '' : 's'} Ordered
                    </div>
                    <div className="text-[11px] text-[#7D6252] flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-[#4A1D0A]">{selectedTable.activeOrder.customerName || 'Dine-in Guest'}</span>
                      {selectedTable.activeOrder.customerPhone && (
                        <span className="font-mono text-[10.5px]">· {selectedTable.activeOrder.customerPhone}</span>
                      )}
                      {selectedTable.activeOrder.orderSource === 'QR_TABLE' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9.5px] font-extrabold uppercase">
                          QR
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-[#15803D]">
                      ₹{Number(selectedTable.activeOrder.total || 0).toLocaleString('en-IN')}
                    </div>
                    <button
                      type="button"
                      onClick={() => setOrderDetailsTable(selectedTable)}
                      className="text-[10.5px] font-bold text-[#C25216] hover:underline cursor-pointer"
                    >
                      View Bill →
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Bottom Buttons: Change Status + Table Order */}
              <div className="pt-1 grid grid-cols-2 gap-2.5">
                {/* Change Status Dropdown Button */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDetailsStatusOpen((v) => !v)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF3EB] hover:bg-[#F3E4D3] border border-[#E5D2C0] text-[#3B1A0B] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Change Status</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6E391B]" />
                  </button>

                  {detailsStatusOpen && (
                    <div className="absolute bottom-[calc(100%+6px)] left-0 right-0 z-30 rounded-xl bg-white border border-[#E5D2C0] shadow-xl p-1.5 space-y-1 text-xs">
                      {[
                        { id: 'AVAILABLE', label: 'Available', dot: 'bg-[#16A34A]' },
                        { id: 'OCCUPIED', label: 'Occupied', dot: 'bg-[#F59E0B]' },
                        { id: 'RESERVED', label: 'Reserved', dot: 'bg-[#7C3AED]' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleChangeStatus(selectedTable, opt.id)}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#FFF3E6] font-bold text-[#2B1409] text-left cursor-pointer"
                        >
                          <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Table Order Button */}
                <button
                  type="button"
                  onClick={() => navigate(`/restaurant/tables/${selectedTable.id}/order`)}
                  className="h-10 px-3 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] hover:from-[#76320B] hover:to-[#592306] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Table Order</span>
                </button>
              </div>

              {/* Quick Utility Strip: QR Stand / Edit / Delete */}
              <div className="pt-2 border-t border-[#F5EBE0] flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleShowQr(selectedTable)}
                  className="inline-flex items-center gap-1 font-bold text-[#6E391B] hover:text-[#2B1409] cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QR Stand</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(selectedTable, 'details')}
                    className="inline-flex items-center gap-1 font-bold text-[#6E391B] hover:text-[#2B1409] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedStatus === 'OCCUPIED'}
                    onClick={() => handleDeleteTable(selectedTable)}
                    className="inline-flex items-center gap-1 font-bold text-[#DC2626] hover:text-[#991B1B] disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </aside>
        )}
      </div>

      {/* ── ROW 4: BOTTOM INLINE "ADD NEW DINING TABLE" (OR EDIT TABLE) BAR ── */}
      <div
        ref={createFormRef}
        className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 sm:p-5 shadow-[0_4px_20px_rgba(74,35,15,0.05)]"
      >
        <form
          onSubmit={handleSaveTable}
          className="flex flex-col xl:flex-row xl:items-end justify-between gap-4"
        >
          {/* Left Label Block */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white flex items-center justify-center shadow-sm shrink-0">
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-[15.5px] font-extrabold text-[#4A1D0A] leading-snug">
                Add New Dining Table
              </h2>
              <p className="text-xs text-[#7D6252] font-medium">
                Create and configure a new table instantly.
              </p>
            </div>
          </div>

          {/* Inline Inputs + Button */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 flex-1 items-end">
            {/* Table Name */}
            <div>
              <label className="block text-[11.5px] font-extrabold text-[#3B1A0B] mb-1">
                Table Name <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C6850] pointer-events-none">
                  <DiningTableEmblem className="w-4 h-4" />
                </span>
                <input
                  ref={nameInputRef}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Table 11"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FAF6F0] border border-[#E5D3C1] text-xs font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219]"
                />
              </div>
            </div>

            {/* Table Code */}
            <div>
              <label className="block text-[11.5px] font-extrabold text-[#3B1A0B] mb-1">
                Table Code <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Tag className="w-3.5 h-3.5 text-[#8C6850] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g. T-11"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FAF6F0] border border-[#E5D3C1] text-xs font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219]"
                />
              </div>
            </div>

            {/* Capacity (Seats) */}
            <div>
              <label className="block text-[11.5px] font-extrabold text-[#3B1A0B] mb-1">
                Capacity (Seats) <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-[#8C6850] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  required
                  type="number"
                  min="1"
                  max="50"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  placeholder="e.g. 4"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FAF6F0] border border-[#E5D3C1] text-xs font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219]"
                />
              </div>
            </div>

            {/* Dining Area */}
            <div>
              <label className="block text-[11.5px] font-extrabold text-[#3B1A0B] mb-1">
                Dining Area <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Layers className="w-3.5 h-3.5 text-[#8C6850] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={form.area}
                  onChange={(e) => {
                    if (e.target.value === '__ADD_AREA__') {
                      setAreasModalOpen(true);
                    } else {
                      setForm({ ...form, area: e.target.value });
                    }
                  }}
                  className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#FAF6F0] border border-[#E5D3C1] text-xs font-semibold text-[#2B1409] appearance-none cursor-pointer focus:outline-none focus:bg-white focus:border-[#B85219]"
                >
                  <option value="">Select Area</option>
                  {allDiningAreas.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                  <option value="__ADD_AREA__">+ Add New Area...</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#6E391B] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 h-10 px-4 rounded-xl bg-gradient-to-r from-[#B85014] to-[#8B3A0B] hover:from-[#A1440E] hover:to-[#722E07] text-white text-xs font-extrabold shadow-md inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] disabled:opacity-55 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Create Table</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ── FLOATING RIGHT-CLICK TABLE CONTEXT MENU (Exact Match to Reference Image) ── */}
      {contextMenu && (
        <div
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-50 w-[212px] rounded-2xl bg-[#FFFDFB] border border-[#EAD6C3] shadow-[0_18px_45px_rgba(38,16,5,0.24)] p-1.5 text-xs font-bold text-[#2B1409] animate-in fade-in zoom-in-95 duration-100"
        >
          {/* 1. Take Order */}
          <button
            type="button"
            onClick={() => {
              const t = contextMenu.table;
              setContextMenu(null);
              navigate(`/restaurant/tables/${t.id}/order`);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#FDEBD8] hover:bg-[#FBDDC0] text-[#B4460E] font-extrabold text-left transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 text-[#C84E10]" />
            <span>Take Order</span>
          </button>

          {/* 2. View Order Details */}
          <button
            type="button"
            onClick={() => {
              const t = contextMenu.table;
              setContextMenu(null);
              setOrderDetailsTable(t);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAF1E6] text-[#2B1409] text-left transition-colors cursor-pointer mt-0.5"
          >
            <FileText className="w-4 h-4 text-[#7A4B2A]" />
            <span>View Order Details</span>
          </button>

          {/* 3. Change Status > */}
          <div
            className="relative"
            onMouseEnter={() => setContextStatusSubmenu(true)}
            onMouseLeave={() => setContextStatusSubmenu(false)}
          >
            <button
              type="button"
              onClick={() => setContextStatusSubmenu((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#FAF1E6] text-[#2B1409] text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-[#7A4B2A]" />
                <span>Change Status</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#8C6D5B]" />
            </button>

            {contextStatusSubmenu && (
              <div className="absolute left-[calc(100%-4px)] top-0 w-40 rounded-xl bg-[#FFFDFB] border border-[#EAD6C3] shadow-xl p-1.5 space-y-0.5 z-50">
                {[
                  { id: 'AVAILABLE', label: 'Available', dot: 'bg-[#16A34A]' },
                  { id: 'OCCUPIED', label: 'Occupied', dot: 'bg-[#F59E0B]' },
                  { id: 'RESERVED', label: 'Reserved', dot: 'bg-[#7C3AED]' },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleChangeStatus(contextMenu.table, st.id)}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#FAF1E6] text-left font-bold cursor-pointer"
                  >
                    <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                    <span>{st.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 4. Move Order */}
          <button
            type="button"
            disabled={getEffectiveStatus(contextMenu.table) !== 'OCCUPIED'}
            onClick={() => {
              const t = contextMenu.table;
              setContextMenu(null);
              setMoveModalTable(t);
              setMoveTargetId(availableTablesForMove[0]?.id || '');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAF1E6] text-[#2B1409] text-left transition-colors disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#7A4B2A]" />
            <span>Move Order</span>
          </button>

          {/* 5. Merge Order */}
          <button
            type="button"
            disabled={getEffectiveStatus(contextMenu.table) !== 'OCCUPIED'}
            onClick={() => {
              const t = contextMenu.table;
              setContextMenu(null);
              setMergeModalTable(t);
              setMergeTargetId('');
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAF1E6] text-[#2B1409] text-left transition-colors disabled:opacity-40 cursor-pointer"
          >
            <GitMerge className="w-4 h-4 text-[#7A4B2A]" />
            <span>Merge Order</span>
          </button>

          <div className="my-1 border-t border-[#F2E5D7]" />

          {/* 6. Table Details & QR */}
          <button
            type="button"
            onClick={() => {
              const t = contextMenu.table;
              setSelectedTableId(t.id);
              handleShowQr(t);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAF1E6] text-[#2B1409] text-left transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4 text-[#7A4B2A]" />
            <span>Table Details & QR</span>
          </button>

          {/* 7. Edit Table */}
          <button
            type="button"
            onClick={() => handleStartEdit(contextMenu.table)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAF1E6] text-[#2B1409] text-left transition-colors cursor-pointer"
          >
            <Edit3 className="w-4 h-4 text-[#7A4B2A]" />
            <span>Edit Table</span>
          </button>

          {/* 8. Delete Table */}
          <button
            type="button"
            disabled={getEffectiveStatus(contextMenu.table) === 'OCCUPIED'}
            onClick={() => handleDeleteTable(contextMenu.table)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FFF0F0] text-[#DC2626] font-extrabold text-left transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-[#DC2626]" />
            <span>Delete Table</span>
          </button>
        </div>
      )}

      {/* ── MODAL 1: MANAGE DINING AREAS ── */}
      {areasModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1E0C04]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setAreasModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#FFFDFB] border border-[#E8D5C3] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F2E5D7] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FAF1E6] text-[#8B3E12] flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#3B1A0B]">Manage Dining Areas</h3>
                  <p className="text-[11px] text-[#7D6252]">
                    {brandFoodPanelText('Add café zones like Ground Floor, Balcony, Terrace, or Rooftop.', businessCategory)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAreasModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF1E6] text-[#7D6252]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDiningArea} className="flex items-center gap-2">
              <input
                type="text"
                value={newAreaInput}
                onChange={(e) => setNewAreaInput(e.target.value)}
                placeholder="e.g. Rooftop Lounge, Garden Patio..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#FAF6F0] border border-[#E5D3C1] text-xs font-medium text-[#2B1409] focus:outline-none focus:bg-white focus:border-[#B85219]"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white text-xs font-extrabold cursor-pointer"
              >
                + Add Area
              </button>
            </form>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {allDiningAreas.map((area) => (
                <div
                  key={area.name}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#FAF5EE] border border-[#EFE1D2] text-xs"
                >
                  <span className="font-extrabold text-[#3B1A0B]">{area.name}</span>
                  <div className="flex items-center gap-2.5">
                    <CountBadge count={area.count} className="px-2 py-0.5 rounded-md bg-white border border-[#E5D2C0] font-bold text-[#6E391B]">
                      {area.count} Table{area.count === 1 ? '' : 's'}
                    </CountBadge>
                    {area.count === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSavedAreas((prev) =>
                            prev.filter((x) => x.toLowerCase() !== area.name.toLowerCase()),
                          )
                        }
                        className="text-[#DC2626] hover:underline font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: VIEW ORDER DETAILS ── */}
      {orderDetailsTable && (
        <div
          className="fixed inset-0 z-50 bg-[#1E0C04]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setOrderDetailsTable(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#FFFDFB] border border-[#E8D5C3] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F2E5D7] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#3B1A0B]">
                  {orderDetailsTable.name} · Order Details
                </h3>
                <p className="text-[11px] text-[#7D6252]">
                  {orderDetailsTable.area || 'Ground Floor'} · {orderDetailsTable.capacity || 4} Seats
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOrderDetailsTable(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF1E6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!orderDetailsTable.activeOrder ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-[#7D6252]">
                  No active open order on <strong>{orderDetailsTable.name}</strong> right now.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const id = orderDetailsTable.id;
                    setOrderDetailsTable(null);
                    navigate(`/restaurant/tables/${id}/order`);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Start New Order</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAF3EB] px-3.5 py-2.5 rounded-xl">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#5A2912]">
                      {orderDetailsTable.activeOrder.kotId}
                    </span>
                    {orderDetailsTable.activeOrder.orderSource === 'QR_TABLE' && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
                        QR Order
                      </span>
                    )}
                  </div>
                  <span className="text-[#6F5444] font-semibold">
                    {orderDetailsTable.activeOrder.customerName || 'Walk-in Guest'}
                    {orderDetailsTable.activeOrder.customerPhone ? ` (${orderDetailsTable.activeOrder.customerPhone})` : ''} ·{' '}
                    {orderDetailsTable.activeOrder.time}
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-[#F3E6D8] text-xs">
                  {(orderDetailsTable.activeOrder.items || []).map((line) => (
                    <div key={line.id} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-[#2B1409]">{line.name}</span>
                        <span className="text-[#8C6D5B] ml-2">× {line.qty}</span>
                      </div>
                      <span className="font-extrabold text-[#2B1409]">
                        ₹{Number(line.total || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#EAD8C7] pt-3 space-y-1 text-xs">
                  <div className="flex justify-between text-[#6F5444]">
                    <span>Subtotal</span>
                    <span>
                      ₹{Number(orderDetailsTable.activeOrder.subtotal || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {Number(orderDetailsTable.activeOrder.discountAmount || 0) > 0 && <div className="flex justify-between text-[#15803D]"><span>Promo {orderDetailsTable.activeOrder.couponCode || 'discount'}</span><span>-₹{Number(orderDetailsTable.activeOrder.discountAmount).toLocaleString('en-IN')}</span></div>}
                  <div className="flex justify-between text-[#6F5444]">
                    <span>Tax / GST</span>
                    <span>
                      ₹{Number(orderDetailsTable.activeOrder.tax || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-[#2B1409] pt-1">
                    <span>Grand Total</span>
                    <span className="text-[#15803D]">
                      ₹{Number(orderDetailsTable.activeOrder.total || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const id = orderDetailsTable.id;
                      setOrderDetailsTable(null);
                      navigate(`/restaurant/tables/${id}/order`);
                    }}
                    className="py-2.5 rounded-xl bg-[#FAF1E6] border border-[#E5D2C0] text-[#4A200D] text-xs font-extrabold cursor-pointer"
                  >
                    + Add Items
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderDetailsTable(null);
                      navigate('/pos/tables');
                    }}
                    className="py-2.5 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white text-xs font-extrabold cursor-pointer"
                  >
                    Settle Bill →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL 3: MOVE ORDER TO ANOTHER TABLE ── */}
      {moveModalTable && (
        <div
          className="fixed inset-0 z-50 bg-[#1E0C04]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setMoveModalTable(null)}
        >
          <form
            onSubmit={handleConfirmMoveOrder}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFFDFB] border border-[#E8D5C3] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#F2E5D7] pb-3">
              <h3 className="text-base font-extrabold text-[#3B1A0B]">
                Move Order from {moveModalTable.name}
              </h3>
              <button type="button" onClick={() => setMoveModalTable(null)}>
                <X className="w-4 h-4 text-[#7D6252]" />
              </button>
            </div>

            {availableTablesForMove.length === 0 ? (
              <p className="text-xs text-[#7D6252] py-4">
                No Available tables right now to move this order to.
              </p>
            ) : (
              <div>
                <label className="block text-xs font-bold text-[#3B1A0B] mb-1.5">
                  Select Destination Available Table
                </label>
                <select
                  required
                  value={moveTargetId}
                  onChange={(e) => setMoveTargetId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF6F0] border border-[#E5D3C1] text-xs font-bold text-[#2B1409]"
                >
                  <option value="">Choose table...</option>
                  {availableTablesForMove.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code || 'Table'} · {t.area || 'Ground Floor'} · {t.capacity} Seats)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMoveModalTable(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF1E6] text-xs font-bold text-[#5A2912]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!moveTargetId || busy}
                className="px-4 py-2 rounded-xl bg-[#8B3E12] text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                Move Order
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL 4: MERGE ORDER INTO ANOTHER TABLE ── */}
      {mergeModalTable && (
        <div
          className="fixed inset-0 z-50 bg-[#1E0C04]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setMergeModalTable(null)}
        >
          <form
            onSubmit={handleConfirmMergeOrder}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFFDFB] border border-[#E8D5C3] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#F2E5D7] pb-3">
              <h3 className="text-base font-extrabold text-[#3B1A0B]">
                Merge {mergeModalTable.name} Order
              </h3>
              <button type="button" onClick={() => setMergeModalTable(null)}>
                <X className="w-4 h-4 text-[#7D6252]" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3B1A0B] mb-1.5">
                Merge into Target Table
              </label>
              <select
                required
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF6F0] border border-[#E5D3C1] text-xs font-bold text-[#2B1409]"
              >
                <option value="">Choose target table...</option>
                {occupiedTablesForMerge.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({getEffectiveStatus(t)} · {t.area || 'Ground Floor'})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMergeModalTable(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF1E6] text-xs font-bold text-[#5A2912]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!mergeTargetId || busy}
                className="px-4 py-2 rounded-xl bg-[#8B3E12] text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                Confirm Merge
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL 5: DINER SELF-ORDER QR STAND ── */}
      {qrModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1E0C04]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setQrModal(null)}
        >
          <div
            className="bg-[#FFFDFB] rounded-3xl p-6 shadow-2xl max-w-sm w-full border border-[#E8D5C3] text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F2E5D7]">
              <div className="text-left">
                <span className="text-[10px] font-extrabold text-[#9A5B2F] uppercase tracking-wider block">
                  {brandFoodPanelText('Café Table QR Stand', businessCategory)}
                </span>
                <h3 className="text-base font-black text-[#3B1A0B]">
                  {qrModal.tableName} {qrModal.tableCode ? `(${qrModal.tableCode})` : ''}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrModal(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF1E6] text-[#7D6252]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-white border border-[#EAD8C7] rounded-2xl inline-block shadow-xs">
              <img
                src={qrModal.image}
                alt={`Order QR for ${qrModal.tableName}`}
                className="w-48 h-48 object-contain mx-auto"
              />
            </div>

            <p className="text-[11px] text-[#6F5444] font-medium">
              Guests scan this QR in the HeyLane app to view your menu and send orders directly to this table.
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <a
                download={`table-${qrModal.tableCode || qrModal.tableName}.png`}
                href={qrModal.image}
                className="py-2.5 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download QR</span>
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 rounded-xl bg-[#FAF1E6] border border-[#E5D2C0] text-[#4A200D] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Stand</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
