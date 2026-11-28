import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Palette,
  Check,
  RotateCcw,
  Save,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import {
  CAFE_THEME_PRESETS,
  DEFAULT_CAFE_THEME,
  useCafeThemeStore,
  getContrastText,
  isLightColor,
  applyCafeThemeToDocument,
} from '@/shared/store/cafeThemeStore';
import { useCafeFontStore } from '@/shared/store/cafeFontStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import LivePanelPreview from '../components/LivePanelPreview';
import NavbarPositionCard from '../components/NavbarPositionCard';

const COLOR_PICKER_FIELDS = [
  {
    key: 'navBg',
    label: 'Top Nav Bar Color',
    hint: 'Header & navigation bar background',
  },
  {
    key: 'sectionBg',
    label: 'Section / Card Color',
    hint: 'Cards, panels & table boxes',
  },
  {
    key: 'pageBg',
    label: 'Page Background',
    hint: 'Main dashboard canvas behind cards',
  },
  {
    key: 'textColor',
    label: 'Text Color',
    hint: 'Headings, labels & numbers',
  },
  {
    key: 'accentColor',
    label: 'Button & Highlight Color',
    hint: 'Primary buttons, icons & active badges',
  },
];

export default function CustomThemePage() {
  const navigate = useNavigate();
  const { theme: savedTheme, saveTheme, resetTheme } = useCafeThemeStore();
  const { fontConfig: savedFont } = useCafeFontStore();
  const { businessCategory } = useMockSessionStore();
  const { user } = useAuthStore();

  const resolvedCat = String(
    businessCategory ||
    user?.businessCategory ||
    user?.business?.category ||
    (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
    'CAFE',
  ).toUpperCase();
  const isSalonPanel =
    resolvedCat === 'SALON' ||
    resolvedCat.includes('SALON') ||
    resolvedCat.includes('SPA') ||
    resolvedCat.includes('PARLOUR') ||
    resolvedCat.includes('BEAUTY');
  const isKiranaPanel =
    resolvedCat === 'KIRANA' ||
    resolvedCat === 'RETAIL' ||
    resolvedCat.includes('KIRANA') ||
    resolvedCat.includes('GROCERY') ||
    resolvedCat.includes('SUPERMARKET') ||
    resolvedCat.includes('RETAIL');
  const isHotelPanel =
    resolvedCat === 'HOTEL' ||
    resolvedCat === 'STAY' ||
    resolvedCat.includes('HOTEL') ||
    resolvedCat.includes('STAY') ||
    resolvedCat.includes('RESORT') ||
    resolvedCat.includes('LODGE');
  const dashboardRoute = isSalonPanel
    ? '/salon/dashboard'
    : isKiranaPanel
    ? '/kirana/dashboard'
    : isHotelPanel
    ? '/hotel/dashboard'
    : '/restaurant/dashboard';
  const panelLabel = isSalonPanel
    ? 'Salon Business Panel'
    : isKiranaPanel
    ? 'Kirana Business Panel'
    : isHotelPanel
    ? 'Hotel Business Panel'
    : 'Café Business Panel';

  // Draft theme edited live before clicking Save
  const [draftTheme, setDraftTheme] = useState(() => ({ ...savedTheme }));
  const [toastMsg, setToastMsg] = useState(null);

  useEffect(() => {
    setDraftTheme({ ...savedTheme });
  }, [savedTheme]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleSelectPreset = (preset) => {
    setDraftTheme({ ...preset });
  };

  const handleCustomColorChange = (key, value) => {
    setDraftTheme((prev) => {
      const next = { ...prev, id: 'custom', name: 'Custom Theme', [key]: value };
      if (key === 'navBg') {
        next.navText = getContrastText(value);
        if (!prev.id || prev.id === 'black-white') {
          next.navActiveBg = isLightColor(value) ? '#111111' : '#FFFFFF';
          next.navActiveText = getContrastText(next.navActiveBg);
        }
      }
      if (key === 'accentColor') {
        next.accentTextColor = getContrastText(value);
        next.navActiveBg = value;
        next.navActiveText = getContrastText(value);
        next.borderColor = `color-mix(in srgb, ${value} 18%, #E5E7EB)`;
      }
      if (key === 'textColor') {
        next.mutedTextColor = isLightColor(value) ? '#CBD5E1' : '#52525B';
      }
      return next;
    });
  };

  const handleSave = () => {
    saveTheme(draftTheme);
    applyCafeThemeToDocument(draftTheme);
    showToast(`✓ Theme saved and applied across your ${panelLabel}!`);
  };

  const handleResetDefault = () => {
    resetTheme();
    setDraftTheme({ ...DEFAULT_CAFE_THEME });
    showToast('✓ Reset to Default (Classic Black & White) theme!');
  };

  const hasUnsavedChanges = JSON.stringify(draftTheme) !== JSON.stringify(savedTheme);

  return (
    <div className="w-full max-w-[1580px] mx-auto pb-12 space-y-5">
      {/* ── PAGE HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium opacity-70 mb-1">
            <button
              type="button"
              onClick={() => navigate(dashboardRoute)}
              className="inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </button>
            <span>/</span>
            <span>Settings</span>
            <span>/</span>
            <span className="font-bold">Custom Theme</span>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: savedTheme.accentColor,
                color: savedTheme.accentTextColor,
              }}
            >
              <Palette className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black tracking-tight">Custom Theme</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold border border-current/20 opacity-80">
              {draftTheme.name || 'Custom Theme'}
            </span>
          </div>
          <p className="text-xs sm:text-sm opacity-75 mt-1">
            Pick one of the 8 color themes or choose custom colors below. Browse any section inside the live preview before saving.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3.5 py-2 rounded-xl border border-current/20 bg-white/80 hover:bg-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default (B&W)</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            style={{
              backgroundColor: draftTheme.accentColor,
              color: draftTheme.accentTextColor,
            }}
            className="px-5 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-md hover:opacity-95 active:scale-[0.98] flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{hasUnsavedChanges ? 'Save Theme' : 'Saved'}</span>
          </button>
        </div>
      </div>

      {/* ── TOAST BANNER ── */}
      {toastMsg && (
        <div className="rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md animate-in fade-in duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── MAIN 2-COLUMN LAYOUT: CONTROLS (LEFT) + LIVE WHOLE PANEL PREVIEW (RIGHT) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: 8 COLOR PRESETS + CUSTOM COLOR PICKER */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. 8 Preset Color Themes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold">Color Theme Options (8 Presets)</h2>
                <p className="text-[11px] opacity-70">Click any theme to preview it live</p>
              </div>
              <Sparkles className="w-4 h-4 opacity-60" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CAFE_THEME_PRESETS.map((preset) => {
                const isSelected = draftTheme.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`relative text-left p-2.5 rounded-xl border-2 transition-all cursor-pointer ${isSelected
                        ? 'border-slate-900 ring-2 ring-slate-900/10 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                      }`}
                    style={{ backgroundColor: '#FFFFFF', color: '#0D0D0D' }}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <div className="flex items-center -space-x-1">
                        <span
                          className="w-4 h-4 rounded-full border border-black/15 shadow-2xs"
                          style={{ backgroundColor: preset.navBg }}
                          title="Nav Bar"
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/15 shadow-2xs"
                          style={{ backgroundColor: preset.sectionBg }}
                          title="Section"
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/15 shadow-2xs"
                          style={{ backgroundColor: preset.accentColor }}
                          title="Accent"
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/15 shadow-2xs"
                          style={{ backgroundColor: preset.pageBg }}
                          title="Background"
                        />
                      </div>

                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <div className="text-[11.5px] font-extrabold leading-tight truncate">
                      {preset.name}
                    </div>
                    <div className="text-[9.5px] text-slate-500 mt-0.5 truncate">
                      {preset.badge}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Custom Color Picker */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div>
              <h2 className="text-sm font-extrabold">Custom Color Picker</h2>
              <p className="text-[11px] opacity-70">
                Customize Nav Bar, Sections, Background, Text & Icons
              </p>
            </div>

            <div className="space-y-2">
              {COLOR_PICKER_FIELDS.map((field) => {
                const value = draftTheme[field.key] || '#000000';
                return (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-slate-200/80 bg-slate-50/50"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold">{field.label}</div>
                      <div className="text-[10px] opacity-65 truncate">{field.hint}</div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10.5px] font-mono uppercase opacity-75 hidden sm:inline">
                        {value}
                      </span>
                      <label className="relative w-8 h-8 rounded-lg overflow-hidden border border-slate-300 shadow-2xs cursor-pointer block">
                        <input
                          type="color"
                          value={value}
                          onChange={(e) => handleCustomColorChange(field.key, e.target.value)}
                          className="absolute inset-0 w-11 h-11 -top-1.5 -left-1.5 cursor-pointer border-0 p-0"
                          aria-label={field.label}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Save Bar */}
            <div className="pt-1 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSave}
                style={{
                  backgroundColor: draftTheme.accentColor,
                  color: draftTheme.accentTextColor,
                }}
                className="flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm hover:opacity-95 active:scale-[0.99] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save & Apply Theme</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ZERO-FLICKER LIVE WHOLE BUSINESS PANEL PREVIEW */}
        <div className="lg:col-span-8 lg:sticky lg:top-20">
          <LivePanelPreview
            theme={draftTheme}
            fontConfig={savedFont}
            statusLabel={
              hasUnsavedChanges
                ? 'Interactive Preview (Unsaved Changes)'
                : 'Interactive Preview (Active Theme)'
            }
          />
        </div>
      </div>

      {/* Navigation Bar Position (Top Navbar Default / Side Navbar) */}
      <NavbarPositionCard />
    </div>
  );
}
