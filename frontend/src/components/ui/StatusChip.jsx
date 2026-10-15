import React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const statusChipVariants = cva(
  "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold select-none border transition-colors",
  {
    variants: {
      variant: {
        success:
          "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
        warning:
          "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
        danger:
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
        info:
          "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
        neutral:
          "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
        loyalty:
          "bg-loyalty/15 text-loyalty border-loyalty/30",
        offer:
          "bg-offer/15 text-offer border-offer/30",
      },
      size: {
        sm: "text-[11px] px-2 py-0.5",
        default: "text-xs px-2.5 py-0.5",
        lg: "text-xs px-3 py-1 font-bold",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "default",
    },
  }
);

export function StatusChip({
  children,
  variant,
  size,
  showDot = true,
  icon: Icon,
  className,
  ...props
}) {
  const dotColor = {
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    danger: "bg-rose-500",
    info: "bg-blue-500",
    neutral: "bg-slate-400",
    loyalty: "bg-loyalty",
    offer: "bg-offer",
  }[variant || "neutral"];

  return (
    <span className={cn(statusChipVariants({ variant, size }), className)} {...props}>
      {showDot && !Icon && (
        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColor)} />
      )}
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span className="truncate">{children}</span>
    </span>
  );
}

export default StatusChip;
