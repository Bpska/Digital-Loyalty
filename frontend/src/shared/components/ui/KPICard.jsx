import React from "react";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KPICard({
  title,
  value,
  subtext,
  change,
  trend = "neutral", // "up" | "down" | "neutral"
  icon: Icon,
  badge,
  className,
}) {
  const isUp = trend === "up";
  const isDown = trend === "down";

  return (
    <Card className={cn("p-5 bg-surface border-border shadow-xs hover:shadow-sm transition-shadow", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider font-sans">
          {title}
        </span>
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="mt-3 space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-2xl font-display font-bold text-foreground tracking-tight tabular-nums">
            {value}
          </div>
          {badge}
        </div>

        <div className="flex items-center gap-2 text-xs font-sans">
          {change !== undefined && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-semibold font-mono text-[11px] px-1.5 py-0.5 rounded-full",
                isUp && "bg-primary-container text-on-primary-container",
                isDown && "bg-red-50 text-danger dark:bg-danger/10 dark:text-danger",
                trend === "neutral" && "bg-muted text-muted-foreground"
              )}
            >
              {isUp && <ArrowUpRight className="w-3 h-3" />}
              {isDown && <ArrowDownRight className="w-3 h-3" />}
              {trend === "neutral" && <Minus className="w-3 h-3" />}
              {change}
            </span>
          )}
          {subtext && <span className="text-muted-foreground text-[11px] truncate">{subtext}</span>}
        </div>
      </div>
    </Card>
  );
}

export default KPICard;
