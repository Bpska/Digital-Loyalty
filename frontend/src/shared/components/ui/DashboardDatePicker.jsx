import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronDown, RefreshCw } from 'lucide-react';
import { dashboardDayKey, formatDashboardDate } from '@/shared/utils/dashboardDate';

export default function DashboardDatePicker({ date, scope, onChange, onRefresh }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(date);
  const [menuLeft, setMenuLeft] = useState(null);
  const root = useRef(null);
  const today = dashboardDayKey();
  useEffect(() => { setDraft(date); }, [date]);
  useLayoutEffect(() => {
    if (!open) return;
    const position = () => {
      const box = root.current?.getBoundingClientRect();
      if (!box) return;
      const viewport = document.documentElement.clientWidth;
      const width = Math.min(288, viewport - 32);
      setMenuLeft(Math.max(16, Math.min(box.right - width, viewport - width - 16)) - box.left);
    };
    position(); window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [open]);
  function choose(value, nextDate = today) { onChange(nextDate, value); setOpen(false); }
  return <div ref={root} className="relative">
    <button type="button" aria-label="Choose dashboard date" aria-expanded={open} onClick={() => setOpen(value => !value)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-sm" style={{ background: 'var(--cafe-section-bg, #FFFFFF)', borderColor: 'var(--cafe-border, #E4E4E7)', color: 'var(--cafe-text, #0D0D0D)' }}><CalendarDays className="h-4 w-4" /><span>{scope === 'allTime' ? 'All Time' : `${scope === 'thisWeek' ? 'Week of ' : ''}${formatDashboardDate(date)}`}</span><ChevronDown className="h-3.5 w-3.5" /></button>
    {open && <div role="dialog" aria-label="Dashboard date and period" className="absolute z-40 mt-2 w-72 max-w-[calc(100vw-32px)] space-y-3 rounded-2xl border p-4 shadow-xl" style={{ left: menuLeft ?? 0, background: 'var(--cafe-section-bg, #FFFFFF)', borderColor: 'var(--cafe-border, #E4E4E7)', color: 'var(--cafe-text, #0D0D0D)' }}>
      <p className="text-xs font-bold">View dashboard for a date</p>
      <form className="flex items-end gap-2" onSubmit={event => { event.preventDefault(); if (draft && draft <= today) choose('today', draft); }}><label className="min-w-0 flex-1 text-xs font-medium">Date<input aria-label="Dashboard date" type="date" required max={today} value={draft} onChange={event => setDraft(event.target.value)} className="mt-2 block min-h-10 w-full min-w-0 rounded-lg border px-2 text-sm" style={{ background: 'var(--cafe-page-bg, #F6F7F8)', borderColor: 'var(--cafe-border, #E4E4E7)', color: 'var(--cafe-text, #0D0D0D)' }} /></label><button type="submit" className="inline-flex min-h-10 items-center justify-center rounded-lg px-3 text-xs font-semibold" style={{ background: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, #FFFFFF)' }}>Apply</button></form>
      <div className="space-y-1 border-t pt-2" style={{ borderColor: 'var(--cafe-border, #E4E4E7)' }}>{[['today', 'Today'], ['thisWeek', 'This Week (Mon–Sun)'], ['allTime', 'All Time']].map(([value, label]) => <button type="button" key={value} onClick={() => choose(value)} className="flex min-h-10 w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold" style={scope === value && (value === 'allTime' || date === today) ? { background: 'var(--cafe-page-bg, #F6F7F8)' } : {}}><span>{label}</span>{scope === value && (value === 'allTime' || date === today) && <Check className="h-4 w-4" />}</button>)}</div>
      <button type="button" onClick={() => { setOpen(false); onRefresh?.(); }} className="inline-flex min-h-10 w-full items-center gap-2 rounded-lg border-t px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--cafe-border, #E4E4E7)' }}><RefreshCw className="h-4 w-4" />Refresh data</button>
      <p className="text-[11px] leading-4" style={{ color: 'var(--cafe-muted-text, #52525B)' }}>Sales and bookings follow this period. Inventory and team status show current records.</p>
    </div>}
  </div>;
}
