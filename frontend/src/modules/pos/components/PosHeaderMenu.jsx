import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, List } from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { staffCanNavigate } from '@/shared/auth/staffAccess';

/**
 * Compact, reusable Menu dropdown button for all POS & Billing System subsections.
 * Keeps top-right headers clean and spacious while providing one-click access to POS actions.
 */
export default function PosHeaderMenu({ items = [], extraAction = null }) {
  const navigate = useNavigate();
  const panel = useAuthStore(state => state.user?.staffPanel);
  const visibleItems = items.filter(item => !item.to || staffCanNavigate(panel, item.to));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      className="relative flex items-center gap-1.5 self-start xl:self-center"
      onClick={(e) => e.stopPropagation()}
    >
      {extraAction}

      {visibleItems.length > 0 && <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
          open
            ? 'bg-[#FFF3E4] border-[#C87941] text-[#6E2E0B] shadow-2xs'
            : 'bg-[#FFFDFB] hover:bg-[#FFF3E6] border-[#E5D2C0] text-[#4A200D] shadow-2xs'
        }`}
        title="Open POS & Billing menu"
      >
        <List className="w-3.5 h-3.5 text-[#8B3E12]" />
        <span>Menu</span>
        <ChevronDown
          className={`w-3 h-3 text-[#7D5E49] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>}

      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-52 rounded-2xl bg-[#FFFDFB] border border-[#E6D3C1] shadow-[0_14px_34px_rgba(45,20,7,0.16)] p-1.5 space-y-1">
          {visibleItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (item.onClick) item.onClick();
                  else if (item.to) navigate(item.to);
                }}
                className={`w-full h-8 px-2.5 rounded-xl text-[11.5px] font-extrabold flex items-center gap-2 transition-colors cursor-pointer text-left ${
                  item.highlight
                    ? 'bg-[#FDF2E6] hover:bg-[#F9E3CC] text-[#7A350E]'
                    : 'hover:bg-[#FAF1E6] text-[#3B1A0B]'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5 text-[#8B3E12] shrink-0" />}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
