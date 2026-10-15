import React from "react";
import { Clock, Check, Utensils, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function KitchenOrderCard({
  ticketId,
  tableNumber,
  serverName,
  orderType = "Dine-In",
  elapsedMinutes = 0,
  items = [],
  onBump,
  className,
}) {
  const isDelayed = elapsedMinutes >= 15;

  return (
    <div
      className={cn(
        "rounded-xl border bg-surface overflow-hidden shadow-xs flex flex-col justify-between transition-shadow",
        isDelayed ? "border-rose-400 dark:border-rose-800" : "border-border",
        className
      )}
    >
      {/* Ticket Header */}
      <div
        className={cn(
          "px-4 py-2.5 border-b flex items-center justify-between text-xs",
          isDelayed
            ? "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
            : "bg-surface-container border-border text-foreground"
        )}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-sm">#{ticketId}</span>
          <span className="font-semibold text-primary">{tableNumber ? `Table ${tableNumber}` : orderType}</span>
        </div>

        <div className="flex items-center gap-1 font-mono text-xs font-semibold">
          {isDelayed ? <AlertTriangle className="w-3.5 h-3.5 text-rose-600 animate-bounce" /> : <Clock className="w-3.5 h-3.5" />}
          <span>{elapsedMinutes}m</span>
        </div>
      </div>

      {/* Items List */}
      <div className="p-4 space-y-3 flex-1 text-xs divide-y divide-border/40">
        {items.map((item, i) => (
          <div key={i} className="pt-2 first:pt-0 space-y-1">
            <div className="flex items-start justify-between font-medium text-foreground">
              <span className="space-x-1.5">
                <span className="font-mono font-bold text-primary">{item.quantity}×</span>
                <span className="font-semibold">{item.name}</span>
              </span>
              {item.course && (
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                  {item.course}
                </span>
              )}
            </div>

            {item.modifiers && item.modifiers.length > 0 && (
              <ul className="text-[11px] text-muted-foreground pl-5 list-disc space-y-0.5">
                {item.modifiers.map((mod, mi) => (
                  <li key={mi} className="text-amber-700 dark:text-amber-400 font-medium">
                    {mod}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Footer Bump Action */}
      <div className="p-3 bg-surface-container/60 border-t border-border flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground">
          {serverName ? `Server: ${serverName}` : `${items.length} line items`}
        </span>
        <Button
          onClick={onBump}
          size="sm"
          className="h-8 px-3 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-xs"
        >
          <Check className="w-3.5 h-3.5" />
          Bump Order
        </Button>
      </div>
    </div>
  );
}

export default KitchenOrderCard;
