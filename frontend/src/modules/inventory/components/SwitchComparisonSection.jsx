import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import SwitchComparisonPreview, { resolveSwitchImg } from './SwitchComparisonPreview';

function BulletListEditor({
  title,
  tone = 'cons',
  items = [],
  onChange,
  suggestions = [],
  placeholder = '',
}) {
  const [dragIdx, setDragIdx] = useState(null);

  const handleMove = (from, to) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const handleUpdate = (idx, value) => {
    const next = [...items];
    next[idx] = value;
    onChange(next);
  };

  const handleRemove = (idx) => {
    if (items.length <= 2) return;
    onChange(items.filter((_, i) => i !== idx));
  };

  const handleAdd = (text = '') => {
    if (items.length >= 5) return;
    onChange([...items, text]);
  };

  const isCons = tone === 'cons';

  return (
    <div
      className={`rounded-xl border p-3 space-y-2.5 ${
        isCons ? 'bg-slate-50/80 border-slate-200' : 'bg-emerald-50/50 border-emerald-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-extrabold uppercase tracking-wider ${
            isCons ? 'text-slate-700' : 'text-emerald-900'
          }`}
        >
          {title} ({items.filter((s) => String(s || '').trim()).length}/5)
        </span>
        <button
          type="button"
          onClick={() => handleAdd('')}
          disabled={items.length >= 5}
          className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#D8CABA] px-2 py-1 text-[10px] font-bold text-[#231812] hover:bg-[#FAF6F0] disabled:opacity-40"
        >
          <Plus className="w-3 h-3" /> Add
        </button>
      </div>

      <div className="space-y-1.5">
        {items.map((val, idx) => (
          <div
            key={idx}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIdx !== null) handleMove(dragIdx, idx);
              setDragIdx(null);
            }}
            className="flex items-center gap-1.5 bg-white rounded-lg border border-[#DECFC0] px-2 py-1"
          >
            <GripVertical className="w-3.5 h-3.5 text-[#9C8C80] cursor-grab shrink-0" />
            <input
              type="text"
              value={val}
              onChange={(e) => handleUpdate(idx, e.target.value)}
              placeholder={placeholder}
              className="flex-1 min-w-0 text-xs text-[#231812] bg-transparent focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleMove(idx, idx - 1)}
              disabled={idx === 0}
              className="p-0.5 text-[#8C6D5B] hover:text-[#231812] disabled:opacity-30"
              title="Move up"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleMove(idx, idx + 1)}
              disabled={idx === items.length - 1}
              className="p-0.5 text-[#8C6D5B] hover:text-[#231812] disabled:opacity-30"
              title="Move down"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              disabled={items.length <= 2}
              className="p-0.5 text-rose-500 hover:text-rose-700 disabled:opacity-30"
              title="Remove row (minimum 2)"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {!isCons && suggestions.length > 0 && items.length < 5 && (
        <div className="pt-1 flex flex-wrap gap-1">
          {suggestions
            .filter((s) => !items.some((x) => x.toLowerCase() === s.toLowerCase()))
            .slice(0, 4)
            .map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => {
                  const emptyIdx = items.findIndex((x) => !String(x || '').trim());
                  if (emptyIdx >= 0) {
                    handleUpdate(emptyIdx, sug);
                  } else {
                    handleAdd(sug);
                  }
                }}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50"
              >
                + {sug}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

/**
 * Collapsible "Switch comparison" section embedded in the Business Admin item add/edit form.
 */
export default function SwitchComparisonSection({
  enabled,
  onToggleEnabled,
  headline,
  onChangeHeadline,
  cons,
  onChangeCons,
  pros,
  onChangePros,
  alternativeProductIds,
  onChangeAlternatives,
  allProducts = [],
  currentProductId = null,
  currentProductName = '',
  currentProductImage = '',
  proSuggestions = [],
  statusMeta = null,
  validationErrors = [],
}) {
  const [expanded, setExpanded] = useState(Boolean(enabled));
  const [altSearch, setAltSearch] = useState('');
  const [dragAltIdx, setDragAltIdx] = useState(null);

  const selectableProducts = useMemo(() => {
    const q = altSearch.trim().toLowerCase();
    return allProducts
      .filter((p) => p.id !== currentProductId)
      .filter((p) => !q || p.name?.toLowerCase().includes(q) || p.categoryName?.toLowerCase().includes(q));
  }, [allProducts, currentProductId, altSearch]);

  const selectedAlternatives = useMemo(() => {
    const byId = new Map(allProducts.map((p) => [p.id, p]));
    return alternativeProductIds.map((id) => byId.get(id)).filter(Boolean);
  }, [allProducts, alternativeProductIds]);

  const toggleAlternative = (id) => {
    if (alternativeProductIds.includes(id)) {
      onChangeAlternatives(alternativeProductIds.filter((x) => x !== id));
    } else if (alternativeProductIds.length < 15) {
      onChangeAlternatives([...alternativeProductIds, id]);
    }
  };

  const moveAlternative = (from, to) => {
    if (to < 0 || to >= alternativeProductIds.length || from === to) return;
    const next = [...alternativeProductIds];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChangeAlternatives(next);
  };

  return (
    <div className="p-4 rounded-2xl bg-white border border-[#E5D7C6] space-y-3 shadow-xs">
      {/* Collapsible Section Header */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center">
            5
          </span>
          <span className="text-xs font-extrabold text-[#8D4B20] uppercase tracking-wider flex items-center gap-1.5">
            Switch Comparison
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
          </span>
          {statusMeta?.label && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${statusMeta.cls}`}>
              {statusMeta.label}
            </span>
          )}
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-[#7E6D62]" /> : <ChevronDown className="w-4 h-4 text-[#7E6D62]" />}
      </button>

      {expanded && (
        <div className="space-y-4 pt-1 border-t border-[#F0E6D8]">
          {/* Master Toggle */}
          <label className="flex items-center justify-between gap-3 pt-2 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#231812]">
                Show a Switch comparison for this item
              </div>
              <div className="text-[11px] text-[#7E6D62]">
                Lets shoppers compare "What it has today" vs. this item and swipe alternatives.
              </div>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onToggleEnabled(e.target.checked)}
              className="w-4 h-4 accent-emerald-700 cursor-pointer"
            />
          </label>

          {enabled && (
            <div className="space-y-4">
              {/* Inline validation errors */}
              {validationErrors.length > 0 && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 space-y-0.5 font-semibold">
                  {validationErrors.map((err, i) => (
                    <div key={i}>• {err}</div>
                  ))}
                </div>
              )}

              {/* Headline Input with live counter */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#231812]">Switch Headline *</label>
                  <span className="text-[10px] font-mono font-bold text-[#7E6D62]">
                    {headline.length}/120
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={headline}
                  onChange={(e) => onChangeHeadline(e.target.value)}
                  placeholder="e.g. TO HEALTHIER MUNCHIES"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF6F0] border border-[#D8CABA] text-xs font-semibold text-[#231812] focus:border-emerald-700 focus:outline-none"
                />
              </div>

              {/* Side-by-side Cons vs Pros editors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <BulletListEditor
                  title="What it has today"
                  tone="cons"
                  items={cons}
                  onChange={onChangeCons}
                  placeholder="e.g. Refined sugar & syrups"
                />
                <BulletListEditor
                  title="Why switch"
                  tone="pros"
                  items={pros}
                  onChange={onChangePros}
                  suggestions={proSuggestions}
                  placeholder="e.g. 100% organic jaggery"
                />
              </div>

              {/* Alternatives Multi-Select Picker (Existing Item List Reuse) */}
              <div className="rounded-xl border border-[#DECFC0] bg-[#FAF6F0] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#231812]">
                      Alternatives shown in the switch tray ({alternativeProductIds.length}/15)
                    </div>
                    <div className="text-[10px] text-[#7E6D62]">
                      Drag selected chips or use arrows to set tray order.
                    </div>
                  </div>
                </div>

                {/* Selected Chips */}
                {selectedAlternatives.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedAlternatives.map((alt, idx) => {
                      const img = resolveSwitchImg(alt.image);
                      return (
                        <div
                          key={alt.id}
                          draggable
                          onDragStart={() => setDragAltIdx(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragAltIdx !== null) moveAlternative(dragAltIdx, idx);
                            setDragAltIdx(null);
                          }}
                          className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 rounded-full pl-1.5 pr-2 py-1 text-[11px] font-semibold text-[#231812] shadow-2xs cursor-grab"
                        >
                          {img ? (
                            <img src={img} alt={alt.name} className="w-5 h-5 rounded-full object-cover" />
                          ) : (
                            <span className="w-5 h-5 rounded-full bg-[#F6EDE2] text-[10px] flex items-center justify-center">
                              {alt.icon || '☕'}
                            </span>
                          )}
                          <span className="max-w-[120px] truncate">{alt.name}</span>
                          <button
                            type="button"
                            onClick={() => toggleAlternative(alt.id)}
                            className="text-slate-400 hover:text-rose-600"
                            title="Remove alternative"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Search Box + Picker List */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#8C6D5B] absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={altSearch}
                    onChange={(e) => setAltSearch(e.target.value)}
                    placeholder="Search your products to add as alternatives..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg bg-white border border-[#DECFC0] text-xs text-[#231812] focus:outline-none"
                  />
                </div>

                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {selectableProducts.slice(0, 20).map((p) => {
                    const selected = alternativeProductIds.includes(p.id);
                    const img = resolveSwitchImg(p.image);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleAlternative(p.id)}
                        disabled={!selected && alternativeProductIds.length >= 15}
                        className={`flex items-center gap-2 p-1.5 rounded-lg border text-left text-xs transition-all ${
                          selected
                            ? 'bg-emerald-50 border-emerald-500 font-bold text-emerald-950'
                            : 'bg-white border-[#EAE0D2] text-[#231812] hover:border-[#C4966A]'
                        } disabled:opacity-40`}
                      >
                        {img ? (
                          <img src={img} alt={p.name} className="w-7 h-7 rounded-md object-cover shrink-0" />
                        ) : (
                          <div className="w-7 h-7 rounded-md bg-[#F6EDE2] flex items-center justify-center text-xs shrink-0">
                            {p.icon || '☕'}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[11px]">{p.name}</div>
                          <div className="text-[10px] text-[#7E6D62]">₹{p.sellingPrice || 0}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Shopper Preview */}
              <SwitchComparisonPreview
                productName={currentProductName}
                productImage={currentProductImage}
                headline={headline}
                cons={cons}
                pros={pros}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
