import React from 'react';
import { ChevronDown } from 'lucide-react';
import { dashboardDayKey } from '@/shared/utils/dashboardDate';

/**
 * Compact period filter control for dashboard graphs, pie charts, and financial ledgers.
 */
export default function DashboardPeriodFilter({
  value,
  onChange,
  customDate,
  onCustomDateChange,
  dayLabel = 'Today',
  includeAllTime = false,
  includeLastWeek = false,
  className = '',
}) {
  const maxDate = dashboardDayKey();
  const options = [
    ['today', dayLabel],
    ['yesterday', 'Previous Day'],
    ['thisWeek', 'This Week'],
    ...(includeLastWeek ? [['lastWeek', 'Last Week']] : []),
    ['thisMonth', 'This Month'],
    ['custom', 'Custom Date'],
    ...(includeAllTime ? [['allTime', 'All Time']] : []),
  ];

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {/* The pill is sized to the chosen text; the real dropdown lies invisibly on top of it. */}
      <span className="relative inline-flex h-7 items-center gap-1 rounded-full border border-[#E6D5C3] bg-[#FAF4EC] pl-3 pr-2 text-[11px] font-bold text-[#3B1A0B] focus-within:ring-2 focus-within:ring-[#D96B27]/40">
        <span aria-hidden="true" className="whitespace-nowrap">{options.find(([key]) => key === value)?.[1]}</span>
        <ChevronDown aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
        <select
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next);
            if (next === 'custom' && !customDate && onCustomDateChange) {
              onCustomDateChange(maxDate);
            }
          }}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
          aria-label="Filter period"
        >
          {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </span>
      {value === 'custom' && onCustomDateChange && (
        <input
          type="date"
          max={maxDate}
          value={customDate || maxDate}
          onChange={(e) => {
            if (e.target.value) onCustomDateChange(e.target.value);
          }}
          className="px-2 py-0.5 rounded-lg bg-[#FFFDFB] border border-[#E6D5C3] text-[11px] font-semibold text-[#3B1A0B] focus:outline-none"
          aria-label="Custom filter date"
        />
      )}
    </div>
  );
}
