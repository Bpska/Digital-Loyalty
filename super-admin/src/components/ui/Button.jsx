import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export function Button({
  children,
  className,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loading = false,
  disabled = false,
  icon: Icon,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-heylane-teal-500/30 disabled:opacity-50 disabled:pointer-events-none select-none';

  const variants = {
    primary: 'bg-heylane-teal hover:bg-heylane-teal-800 text-white shadow-sm border border-heylane-teal-800',
    secondary: 'bg-white hover:bg-slate-50 text-heylane-text-primary border border-heylane-border shadow-sm',
    outline: 'bg-transparent border border-heylane-border hover:bg-slate-100 text-heylane-text-primary',
    ghost: 'hover:bg-slate-100 text-heylane-text-secondary hover:text-heylane-text-primary',
    danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm border border-red-700',
    amber: 'bg-heylane-amber-500 hover:bg-heylane-amber-600 text-white shadow-sm',
  };

  const sizes = {
    sm: 'text-sm px-3 py-1.5 rounded-xl gap-1.5',
    md: 'text-sm px-4 py-2.5 rounded-xl gap-2',
    lg: 'text-base px-4 py-2.5 rounded-lg gap-2.5',
    icon: 'p-2 rounded-md',
  };

  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || isLoading || loading}
      {...props}
    >
      {isLoading || loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      {children}
    </button>
  );
}
