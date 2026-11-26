import { create } from 'zustand';
import { tenantStorageKey } from '@/shared/api/tenantStorage';

// 8 Curated Preset Themes (Default is Classic Black & White)
export const CAFE_THEME_PRESETS = [
  {
    id: 'black-white',
    name: 'Classic Black & White',
    badge: 'Default',
    description: 'Deep night-green navbar (#0B3328), pure white sections & crisp black text',
    navBg: '#0B3328',
    navText: '#FFFFFF',
    navActiveBg: '#FFFFFF',
    navActiveText: '#0D0D0D',
    pageBg: '#F6F7F8',
    sectionBg: '#FFFFFF',
    textColor: '#0D0D0D',
    mutedTextColor: '#52525B',
    accentColor: '#111111',
    accentTextColor: '#FFFFFF',
    borderColor: '#E4E4E7',
  },
  {
    id: 'warm-espresso',
    name: 'Warm Espresso Café',
    badge: 'Café',
    description: 'Rich roasted espresso navbar with warm cream & amber accents',
    navBg: '#3B1808',
    navText: '#FFF8F2',
    navActiveBg: '#E9641B',
    navActiveText: '#FFFFFF',
    pageBg: '#FAF4EC',
    sectionBg: '#FFFFFF',
    textColor: '#2B1409',
    mutedTextColor: '#7D6252',
    accentColor: '#6E2E0B',
    accentTextColor: '#FFFFFF',
    borderColor: '#EEDFD5',
  },
  {
    id: 'royal-indigo',
    name: 'Royal Indigo',
    badge: 'Modern',
    description: 'Deep indigo header with crisp white cards & violet accents',
    navBg: '#1E1B4B',
    navText: '#F8FAFC',
    navActiveBg: '#6366F1',
    navActiveText: '#FFFFFF',
    pageBg: '#F4F6FF',
    sectionBg: '#FFFFFF',
    textColor: '#1E1B4B',
    mutedTextColor: '#5B618A',
    accentColor: '#4F46E5',
    accentTextColor: '#FFFFFF',
    borderColor: '#E0E7FF',
  },
  {
    id: 'emerald-forest',
    name: 'Emerald Forest',
    badge: 'Fresh',
    description: 'Deep forest green navigation with mint-tinted canvas',
    navBg: '#064E3B',
    navText: '#ECFDF5',
    navActiveBg: '#10B981',
    navActiveText: '#FFFFFF',
    pageBg: '#F2FBF7',
    sectionBg: '#FFFFFF',
    textColor: '#064E3B',
    mutedTextColor: '#4B7A6B',
    accentColor: '#059669',
    accentTextColor: '#FFFFFF',
    borderColor: '#D1FAE5',
  },
  {
    id: 'ocean-teal',
    name: 'Ocean Teal',
    badge: 'Calm',
    description: 'Coastal teal navbar with clean sky-white sections',
    navBg: '#0F4C5C',
    navText: '#F0FDFA',
    navActiveBg: '#0EA5E9',
    navActiveText: '#FFFFFF',
    pageBg: '#F2FAFC',
    sectionBg: '#FFFFFF',
    textColor: '#0E3A46',
    mutedTextColor: '#527985',
    accentColor: '#0284C7',
    accentTextColor: '#FFFFFF',
    borderColor: '#CFFAFE',
  },
  {
    id: 'crimson-velvet',
    name: 'Crimson Velvet',
    badge: 'Bold',
    description: 'Deep burgundy header with rose-tinted white surfaces',
    navBg: '#4C0519',
    navText: '#FFF1F2',
    navActiveBg: '#E11D48',
    navActiveText: '#FFFFFF',
    pageBg: '#FFF5F7',
    sectionBg: '#FFFFFF',
    textColor: '#4C0519',
    mutedTextColor: '#885160',
    accentColor: '#BE123C',
    accentTextColor: '#FFFFFF',
    borderColor: '#FFE4E6',
  },
  {
    id: 'golden-amber',
    name: 'Golden Amber',
    badge: 'Warm',
    description: 'Dark roasted mahogany navbar with golden honey highlights',
    navBg: '#451A03',
    navText: '#FFFBEB',
    navActiveBg: '#D97706',
    navActiveText: '#FFFFFF',
    pageBg: '#FFFDF5',
    sectionBg: '#FFFFFF',
    textColor: '#451A03',
    mutedTextColor: '#856046',
    accentColor: '#B45309',
    accentTextColor: '#FFFFFF',
    borderColor: '#FEF3C7',
  },
  {
    id: 'midnight-slate',
    name: 'Midnight Slate',
    badge: 'Pro',
    description: 'Cool slate-navy navigation with crisp architectural cards',
    navBg: '#0F172A',
    navText: '#F8FAFC',
    navActiveBg: '#3B82F6',
    navActiveText: '#FFFFFF',
    pageBg: '#F1F5F9',
    sectionBg: '#FFFFFF',
    textColor: '#0F172A',
    mutedTextColor: '#64748B',
    accentColor: '#1E293B',
    accentTextColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
];

export const DEFAULT_CAFE_THEME = CAFE_THEME_PRESETS[0]; // Classic Black & White

/** Compute whether a hex color is light or dark for automatic contrast */
export function isLightColor(hex = '#000000') {
  const clean = String(hex).replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

export function getContrastText(hex) {
  return isLightColor(hex) ? '#0D0D0D' : '#FFFFFF';
}

export function applyCafeThemeToDocument(theme) {
  if (typeof document === 'undefined' || !theme) return;
  const root = document.documentElement;
  root.style.setProperty('--cafe-nav-bg', theme.navBg || DEFAULT_CAFE_THEME.navBg);
  root.style.setProperty('--cafe-nav-text', theme.navText || getContrastText(theme.navBg));
  root.style.setProperty('--cafe-nav-active-bg', theme.navActiveBg || theme.accentColor || '#FFFFFF');
  root.style.setProperty('--cafe-nav-active-text', theme.navActiveText || getContrastText(theme.navActiveBg || theme.accentColor));
  root.style.setProperty('--cafe-page-bg', theme.pageBg || DEFAULT_CAFE_THEME.pageBg);
  root.style.setProperty('--cafe-section-bg', theme.sectionBg || DEFAULT_CAFE_THEME.sectionBg);
  root.style.setProperty('--cafe-text', theme.textColor || DEFAULT_CAFE_THEME.textColor);
  root.style.setProperty('--cafe-muted-text', theme.mutedTextColor || DEFAULT_CAFE_THEME.mutedTextColor);
  root.style.setProperty('--cafe-accent', theme.accentColor || DEFAULT_CAFE_THEME.accentColor);
  root.style.setProperty('--cafe-accent-text', theme.accentTextColor || getContrastText(theme.accentColor));
  root.style.setProperty('--cafe-border', theme.borderColor || DEFAULT_CAFE_THEME.borderColor);
}

function loadSavedTheme() {
  try {
    const key = tenantStorageKey('heylane_cafe_custom_theme');
    const migratedKey = tenantStorageKey('heylane_cafe_theme_nav_0b3328_v1');
    if (!localStorage.getItem(migratedKey)) {
      localStorage.setItem(migratedKey, '1');
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.id === 'black-white' && parsed?.navBg === '#0D0D0D') {
          localStorage.removeItem(key);
          return DEFAULT_CAFE_THEME;
        }
      }
    }
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_CAFE_THEME, ...parsed };
    }
  } catch { }
  return DEFAULT_CAFE_THEME;
}

// Initialize CSS vars immediately when module loads
const initialTheme = loadSavedTheme();
applyCafeThemeToDocument(initialTheme);

export const useCafeThemeStore = create((set) => ({
  theme: initialTheme,

  saveTheme: (nextTheme) => {
    const merged = {
      ...DEFAULT_CAFE_THEME,
      ...nextTheme,
      navText: nextTheme.navText || getContrastText(nextTheme.navBg),
      navActiveText: nextTheme.navActiveText || getContrastText(nextTheme.navActiveBg || nextTheme.accentColor),
      accentTextColor: nextTheme.accentTextColor || getContrastText(nextTheme.accentColor),
    };
    try {
      localStorage.setItem(tenantStorageKey('heylane_cafe_custom_theme'), JSON.stringify(merged));
    } catch { }
    applyCafeThemeToDocument(merged);
    set({ theme: merged });
  },

  resetTheme: () => {
    try {
      localStorage.removeItem(tenantStorageKey('heylane_cafe_custom_theme'));
    } catch { }
    applyCafeThemeToDocument(DEFAULT_CAFE_THEME);
    set({ theme: DEFAULT_CAFE_THEME });
  },

  reloadTheme: () => {
    const loaded = loadSavedTheme();
    applyCafeThemeToDocument(loaded);
    set({ theme: loaded });
  },
}));

// Listen for live unsaved preview theme updates when running inside CustomThemePage preview iframe
if (typeof window !== 'undefined' && window.location.search.includes('themePreview=1')) {
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type === 'HEYLANE_THEME_PREVIEW' && event.data.theme) {
      const previewTheme = event.data.theme;
      applyCafeThemeToDocument(previewTheme);
      useCafeThemeStore.setState({ theme: previewTheme });
    }
  });
}
