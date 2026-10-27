import React from 'react';

export function CreatorStatCard({ label, value, Icon, color = 'text-white' }) {
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
        <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${color}`} />
      </div>
      <div className="min-w-0">
        <span className="text-[10px] text-slate-500 font-bold block truncate uppercase tracking-wider">{label}</span>
        <span className={`text-base sm:text-lg font-black truncate block ${color}`}>{value}</span>
      </div>
    </div>
  );
}

export default CreatorStatCard;
