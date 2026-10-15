import React from "react";
import { Users, Clock, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function FloorPlanTile({
  tableNumber,
  section = "Main Dining",
  seats = 4,
  status = "available", // "available" | "seated" | "billed" | "reserved"
  guestName,
  billAmount,
  elapsedMinutes,
  onClick,
  className,
}) {
  const statusStyles = {
    available: {
      bg: "bg-surface hover:border-emerald-500",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
      label: "Available",
    },
    seated: {
      bg: "bg-amber-50/50 border-amber-300 hover:border-amber-500 dark:bg-amber-950/20 dark:border-amber-800",
      badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
      label: "Occupied",
    },
    billed: {
      bg: "bg-blue-50/50 border-blue-300 hover:border-blue-500 dark:bg-blue-950/20 dark:border-blue-800",
      badge: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
      label: "Billed",
    },
    reserved: {
      bg: "bg-muted/60 border-muted hover:border-foreground/20",
      badge: "bg-muted text-muted-foreground border-border",
      label: "Reserved",
    },
  }[status] || {
    bg: "bg-surface",
    badge: "bg-muted text-muted-foreground",
    label: status,
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "p-4 rounded-xl border border-border shadow-xs cursor-pointer select-none transition-all flex flex-col justify-between h-36",
        statusStyles.bg,
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-display font-bold text-lg text-foreground">
          <span>Table {tableNumber}</span>
        </div>
        <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full border", statusStyles.badge)}>
          {statusStyles.label}
        </span>
      </div>

      <div className="space-y-1">
        {guestName ? (
          <div className="text-xs font-semibold text-foreground truncate">{guestName}</div>
        ) : (
          <div className="text-xs text-muted-foreground">{section}</div>
        )}

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {seats} Seats
          </span>
          {elapsedMinutes !== undefined && status === "seated" && (
            <span className="flex items-center gap-1 font-mono text-[11px] text-amber-600 dark:text-amber-400">
              <Clock className="w-3 h-3" />
              {elapsedMinutes}m
            </span>
          )}
          {billAmount !== undefined && status === "billed" && (
            <span className="font-mono font-bold text-primary">
              ₹{billAmount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default FloorPlanTile;
