import React, { useState } from "react";
import { Lock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function RateGridCell({
  rate = 0,
  available = 0,
  stopSell = false,
  isWeekend = false,
  onChangeRate,
  className,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [val, setVal] = useState(rate);

  const handleBlur = () => {
    setIsEditing(false);
    if (onChangeRate && Number(val) !== rate) {
      onChangeRate(Number(val));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleBlur();
    if (e.key === "Escape") {
      setVal(rate);
      setIsEditing(false);
    }
  };

  return (
    <div
      className={cn(
        "p-2 text-center rounded border border-border/80 transition-all cursor-pointer min-w-[76px]",
        stopSell
          ? "bg-rose-50/60 text-rose-900 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900"
          : isWeekend
          ? "bg-surface-container"
          : "bg-surface hover:border-primary",
        className
      )}
      onClick={() => !stopSell && setIsEditing(true)}
    >
      {/* Rate Value */}
      {isEditing ? (
        <input
          autoFocus
          type="number"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full text-center font-mono font-bold text-xs bg-background border border-primary rounded px-1 py-0.5 focus:outline-none"
        />
      ) : (
        <div className="font-mono font-bold text-xs text-foreground flex items-center justify-center gap-1">
          {stopSell && <Lock className="w-2.5 h-2.5 text-rose-600 shrink-0" />}
          <span>₹{rate}</span>
        </div>
      )}

      {/* Availability / Inventory units */}
      <div className="mt-1 flex items-center justify-center gap-1 text-[10px] font-mono">
        {stopSell ? (
          <span className="text-rose-600 dark:text-rose-400 font-semibold uppercase tracking-wider text-[9px]">
            Closed
          </span>
        ) : (
          <span className={cn(available <= 2 ? "text-amber-600 font-bold" : "text-muted-foreground")}>
            {available} left
          </span>
        )}
      </div>
    </div>
  );
}

export default RateGridCell;
