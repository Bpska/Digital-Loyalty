import React from "react";
import { BedDouble, User, AlertCircle, Sparkles } from "lucide-react";
import { MoneyText } from "@/components/ui/MoneyText";
import { cn } from "@/lib/utils";

export function RoomGridCard({
  roomNumber,
  category = "Standard Room",
  status = "available", // "available" | "occupied" | "cleaning" | "maintenance"
  guestName,
  checkoutDate,
  folioBalance,
  onClick,
  className,
}) {
  const statusStyles = {
    available: {
      border: "border-border hover:border-emerald-500",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
      label: "Ready / Vacant",
    },
    occupied: {
      border: "border-blue-300 hover:border-blue-500 bg-blue-50/20 dark:border-blue-800 dark:bg-blue-950/20",
      badge: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
      label: "Occupied",
    },
    cleaning: {
      border: "border-amber-300 hover:border-amber-500 bg-amber-50/20 dark:border-amber-800 dark:bg-amber-950/20",
      badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
      label: "Housekeeping",
    },
    maintenance: {
      border: "border-rose-300 hover:border-rose-500 bg-rose-50/20 dark:border-rose-800 dark:bg-rose-950/20",
      badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
      label: "Out of Order",
    },
  }[status] || {
    border: "border-border",
    badge: "bg-muted text-muted-foreground border-border",
    label: status,
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "p-4 rounded-xl border bg-surface shadow-xs cursor-pointer select-none transition-all flex flex-col justify-between h-36",
        statusStyles.border,
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="font-display font-bold text-xl text-foreground font-mono">
            {roomNumber}
          </span>
          <span className="text-[11px] text-muted-foreground truncate max-w-[120px]">
            {category}
          </span>
        </div>
        <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full border", statusStyles.badge)}>
          {statusStyles.label}
        </span>
      </div>

      <div className="space-y-1">
        {guestName ? (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground truncate">
            <User className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">{guestName}</span>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <BedDouble className="w-3.5 h-3.5" />
            <span>Ready for Check-in</span>
          </div>
        )}

        <div className="flex items-center justify-between text-xs pt-1 border-t border-border/40">
          <span className="text-[11px] text-muted-foreground">
            {checkoutDate ? `Due out: ${checkoutDate}` : "Clean inspection verified"}
          </span>
          {folioBalance !== undefined && (
            <span className="font-mono text-xs">
              <MoneyText amount={folioBalance} />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default RoomGridCard;
