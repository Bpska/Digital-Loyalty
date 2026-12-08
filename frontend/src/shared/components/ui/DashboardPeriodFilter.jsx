import React from 'react';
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
  className = '',
}) {
  const maxDate = dashboardDayKey();

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <select
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          onChange(next);
          if (next === 'custom' && !customDate && onCustomDateChange) {
            onCustomDateChange(maxDate);
          }
        }}
        className="px-2.5 py-1 rounded-xl bg-[#FAF4EC] border border-[#E6D5C3] text-[11px] font-bold text-[#3B1A0B] focus:outline-none cursor-pointer"
        aria-label="Filter period"
      >
        <option value="today">{dayLabel}</option>
        <option value="yesterday">Previous Day</option>
        <option value="thisWeek">This Week</option>
        <option value="thisMonth">This Month</option>
        <option value="custom">Custom Date</option>
        {includeAllTime && <option value="allTime">All Time</option>}
      </select>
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
