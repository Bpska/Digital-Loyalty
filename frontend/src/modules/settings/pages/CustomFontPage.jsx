import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Type,
  Check,
  RotateCcw,
  Save,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import {
  CAFE_FONT_OPTIONS,
  DEFAULT_CAFE_FONT,
  useCafeFontStore,
  applyCafeFontToDocument,
  getFontById,
} from '@/shared/store/cafeFontStore';
import { useCafeThemeStore } from '@/shared/store/cafeThemeStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import LivePanelPreview from '../components/LivePanelPreview';

const MANUAL_FONT_SLOTS = [
  {
    key: 'headingFont',
    label: 'Heading Font Style',
    hint: 'Page titles, section headings & card headers',
  },
  {
    key: 'bodyFont',
    label: 'Description & Body Font Style',
    hint: 'Descriptions, table rows & helper text',
  },
  {
    key: 'uiFont',
    label: 'Buttons, Nav & Other UI Font',
    hint: 'Top navbar, buttons, badges & labels',
  },
];

export default function CustomFontPage() {
  const navigate = useNavigate();
  const { fontConfig: savedFont, saveFont, resetFont } = useCafeFontStore();
  const { theme: activeTheme } = useCafeThemeStore();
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

  // Draft font edited live before clicking Save
  const [draftFont, setDraftFont] = useState(() => ({ ...savedFont }));
  const [toastMsg, setToastMsg] = useState(null);

  useEffect(() => {
    setDraftFont({ ...savedFont });
  }, [savedFont]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleSelectFontPreset = (font) => {
    setDraftFont({
      presetId: font.id,
      headingFont: font.id,
      bodyFont: font.id,
      uiFont: font.id,
    });
  };

  const handleManualFontChange = (slotKey, fontId) => {
    setDraftFont((prev) => ({
      ...prev,
      presetId: 'custom',
      [slotKey]: fontId,
    }));
  };

  const handleSave = () => {
    saveFont(draftFont);
    applyCafeFontToDocument(draftFont);
    showToast(`✓ Font style saved and applied across your entire ${panelLabel}!`);
  };

  const handleResetDefault = () => {
    resetFont();
    setDraftFont({ ...DEFAULT_CAFE_FONT });
    showToast('✓ Reset to Default (Inter) font style!');
  };

  const hasUnsavedChanges = JSON.stringify(draftFont) !== JSON.stringify(savedFont);
  const activePreset = CAFE_FONT_OPTIONS.find((f) => f.id === draftFont.presetId);

  return (
    <div className="owner-page-container w-full max-w-[1580px] mx-auto pb-12 space-y-5">
      {/* ── PAGE HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <PageBreadcrumbTrail className="flex items-center gap-2 text-xs font-medium opacity-70 mb-1">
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
            <span className="font-bold">Custom Font</span>
          </PageBreadcrumbTrail>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-xs"
              style={{
                backgroundColor: activeTheme.accentColor,
                color: activeTheme.accentTextColor,
              }}
            >
              <Type className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black tracking-tight">Custom Font</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold border border-current/20 opacity-80">
              {activePreset ? activePreset.name : 'Custom Mix'}
            </span>
          </div>
          <p className="text-xs sm:text-sm opacity-75 mt-1">
            Choose from 8 font styles or set separate fonts for headings, descriptions & buttons. Inspect every section live before saving.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3.5 py-2 rounded-xl border border-current/20 bg-white/80 hover:bg-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            style={{
              backgroundColor: activeTheme.accentColor,
              color: activeTheme.accentTextColor,
            }}
            className="px-5 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-md hover:opacity-95 active:scale-[0.98] flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{hasUnsavedChanges ? 'Save Font' : 'Saved'}</span>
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

      {/* ── MAIN 2-COLUMN LAYOUT: FONT CONTROLS (LEFT) + LIVE WHOLE PANEL PREVIEW (RIGHT) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: 8 FONT STYLE OPTIONS + MANUAL HEADING/DESCRIPTION/UI SELECTORS */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. 8 Font Style Presets */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold">Font Style Options (8 Fonts)</h2>
                <p className="text-[11px] opacity-70">Click any font to preview it live on the right</p>
              </div>
              <Sparkles className="w-4 h-4 opacity-60" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CAFE_FONT_OPTIONS.map((font) => {
                const isSelected =
                  draftFont.presetId === font.id ||
                  (draftFont.headingFont === font.id &&
                    draftFont.bodyFont === font.id &&
                    draftFont.uiFont === font.id);

                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => handleSelectFontPreset(font)}
                    style={{ fontFamily: font.family }}
                    className={`relative text-left p-2.5 rounded-xl border-2 transition-all cursor-pointer bg-white ${
                      isSelected
                        ? 'border-slate-900 ring-2 ring-slate-900/10 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-base font-extrabold leading-none">Aa</span>
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-bold leading-tight truncate">
                      {font.name}
                    </div>
                    <div className="text-[10px] opacity-65 mt-0.5 truncate">
                      {font.category}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Manual Font Controls (Heading / Description / Other UI) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div>
              <h2 className="text-sm font-extrabold">Manual Font Controls</h2>
              <p className="text-[11px] opacity-70">
                Mix and match fonts for headings, descriptions & UI elements
              </p>
            </div>

            <div className="space-y-2.5">
              {MANUAL_FONT_SLOTS.map((slot) => {
                const selectedFontObj = getFontById(draftFont[slot.key]);
                return (
                  <div
                    key={slot.key}
                    className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold">{slot.label}</div>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200"
                        style={{ fontFamily: selectedFontObj.family }}
                      >
                        {selectedFontObj.name}
                      </span>
                    </div>
                    <div className="text-[10px] opacity-65">{slot.hint}</div>
                    <select
                      value={draftFont[slot.key]}
                      onChange={(e) => handleManualFontChange(slot.key, e.target.value)}
                      style={{ fontFamily: selectedFontObj.family }}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900/15 cursor-pointer"
                    >
                      {CAFE_FONT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name} ({opt.category})
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>

            {/* Save Button */}
            <div className="pt-1">
              <button
                type="button"
                onClick={handleSave}
                style={{
                  backgroundColor: activeTheme.accentColor,
                  color: activeTheme.accentTextColor,
                }}
                className="w-full py-2.5 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm hover:opacity-95 active:scale-[0.99] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save & Apply Font</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ZERO-FLICKER LIVE WHOLE BUSINESS PANEL PREVIEW */}
        <div className="lg:col-span-8 lg:sticky lg:top-20">
          <LivePanelPreview
            theme={activeTheme}
            fontConfig={draftFont}
            statusLabel={
              hasUnsavedChanges
                ? 'Previewing Unsaved Font'
                : 'Matches Active Panel Font'
            }
          />
        </div>
      </div>
    </div>
  );
}
