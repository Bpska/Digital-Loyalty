import React from 'react';
import { cn } from '../../lib/utils';

export function Badge({
  children,
  className,
  variant = 'neutral',
  pulse = false,
  dot = false,
}) {
  const variants = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    suspended: 'bg-rose-50 text-rose-700 border-rose-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    teal: 'bg-heylane-teal-50 text-heylane-teal-800 border-heylane-teal-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
  };

  const dotColors = {
    neutral: 'bg-slate-400',
    active: 'bg-emerald-500',
    success: 'bg-emerald-500',
    pending: 'bg-amber-500',
    warning: 'bg-amber-500',
    suspended: 'bg-rose-500',
    danger: 'bg-rose-500',
    teal: 'bg-heylane-teal-600',
    sky: 'bg-sky-500',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border tracking-wide uppercase',
        variants[variant] || variants.neutral,
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0',
            dotColors[variant] || dotColors.neutral,
            pulse && 'animate-pulse'
          )}
        />
      )}
      {children}
    </span>
  );
}
