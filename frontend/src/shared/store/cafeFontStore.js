import { create } from 'zustand';
import { tenantStorageKey } from '@/shared/api/tenantStorage';

export const CAFE_FONT_OPTIONS = [
  {
    id: 'inter',
    name: 'Inter',
    category: 'Modern Sans',
    badge: 'Default',
    description: 'Clean, crisp & highly readable interface font',
    family: "'Inter', system-ui, -apple-system, sans-serif",
    googleQuery: 'Inter:wght@400;500;600;700;800;900',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
  {
    id: 'plus-jakarta',
    name: 'Plus Jakarta Sans',
    category: 'Geometric Sans',
    badge: 'Warm',
    description: 'Smooth modern geometry ideal for hospitality & cafés',
    family: "'Plus Jakarta Sans', system-ui, sans-serif",
    googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
  {
    id: 'poppins',
    name: 'Poppins',
    category: 'Rounded Sans',
    badge: 'Friendly',
    description: 'Approachable rounded letterforms with bold headings',
    family: "'Poppins', system-ui, sans-serif",
    googleQuery: 'Poppins:wght@400;500;600;700;800;900',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
  {
    id: 'outfit',
    name: 'Outfit',
    category: 'Contemporary',
    badge: 'Sleek',
    description: 'Clean architectural display & UI typography',
    family: "'Outfit', system-ui, sans-serif",
    googleQuery: 'Outfit:wght@400;500;600;700;800;900',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
  {
    id: 'dm-sans',
    name: 'DM Sans',
    category: 'Minimalist',
    badge: 'Minimal',
    description: 'Low-contrast minimalist sans for clean dashboards',
    family: "'DM Sans', system-ui, sans-serif",
    googleQuery: 'DM+Sans:wght@400;500;600;700;800',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
  {
    id: 'playfair',
    name: 'Playfair Display',
    category: 'Editorial Serif',
    badge: 'Classic',
    description: 'High-contrast luxury café & bistro serif style',
    family: "'Playfair Display', Georgia, serif",
    googleQuery: 'Playfair+Display:wght@500;600;700;800;900',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
  {
    id: 'lora',
    name: 'Lora',
    category: 'Boutique Serif',
    badge: 'Elegant',
    description: 'Warm, balanced serif for artisan bakery & café brands',
    family: "'Lora', Georgia, serif",
    googleQuery: 'Lora:wght@400;500;600;700',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
  {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    category: 'Modern Tech',
    badge: 'Bold',
    description: 'Distinctive modern display font for sharp POS screens',
    family: "'Space Grotesk', system-ui, sans-serif",
    googleQuery: 'Space+Grotesk:wght@400;500;600;700',
    sampleHeading: 'Café Control Dashboard',
    sampleBody: 'Track sales, operations, inventory and grow your café business.',
  },
];

export const DEFAULT_CAFE_FONT = {
  presetId: 'inter',
  headingFont: 'inter',
  bodyFont: 'inter',
  uiFont: 'inter',
};

export function getFontById(id) {
  return CAFE_FONT_OPTIONS.find((f) => f.id === id) || CAFE_FONT_OPTIONS[0];
}

// Ensure all 8 Google Fonts are loaded into the given document (main or iframe)
export function ensureCafeFontsLoaded(targetDoc = typeof document !== 'undefined' ? document : null) {
  if (!targetDoc || !targetDoc.head) return;
  const linkId = 'heylane-cafe-google-fonts';
  if (targetDoc.getElementById(linkId)) return;

  const families = CAFE_FONT_OPTIONS.map((f) => `family=${f.googleQuery}`).join('&');
  const link = targetDoc.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
  targetDoc.head.appendChild(link);
}

export function applyCafeFontToDocument(fontConfig, targetDoc = typeof document !== 'undefined' ? document : null) {
  if (!targetDoc || !fontConfig) return;
  ensureCafeFontsLoaded(targetDoc);

  const heading = getFontById(fontConfig.headingFont);
  const body = getFontById(fontConfig.bodyFont);
  const ui = getFontById(fontConfig.uiFont);

  const root = targetDoc.documentElement;
  root.style.setProperty('--cafe-font-heading', heading.family);
  root.style.setProperty('--cafe-font-body', body.family);
  root.style.setProperty('--cafe-font-ui', ui.family);
}

function loadSavedFont() {
  try {
    const raw = localStorage.getItem(tenantStorageKey('heylane_cafe_custom_font'));
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_CAFE_FONT, ...parsed };
    }
  } catch {}
  return DEFAULT_CAFE_FONT;
}

const initialFont = loadSavedFont();
applyCafeFontToDocument(initialFont);

export const useCafeFontStore = create((set) => ({
  fontConfig: initialFont,

  saveFont: (nextFont) => {
    const merged = { ...DEFAULT_CAFE_FONT, ...nextFont };
    try {
      localStorage.setItem(tenantStorageKey('heylane_cafe_custom_font'), JSON.stringify(merged));
    } catch {}
    applyCafeFontToDocument(merged);
    set({ fontConfig: merged });
  },

  resetFont: () => {
    try {
      localStorage.removeItem(tenantStorageKey('heylane_cafe_custom_font'));
    } catch {}
    applyCafeFontToDocument(DEFAULT_CAFE_FONT);
    set({ fontConfig: DEFAULT_CAFE_FONT });
  },

  reloadFont: () => {
    const loaded = loadSavedFont();
    applyCafeFontToDocument(loaded);
    set({ fontConfig: loaded });
  },
}));

// Listen for live unsaved font preview updates inside the preview iframe
if (typeof window !== 'undefined' && window.location.search.includes('themePreview=1')) {
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.type === 'HEYLANE_FONT_PREVIEW' && event.data.fontConfig) {
      applyCafeFontToDocument(event.data.fontConfig);
      useCafeFontStore.setState({ fontConfig: event.data.fontConfig });
    }
  });
}
