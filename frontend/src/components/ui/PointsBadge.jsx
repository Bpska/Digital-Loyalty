import React from "react";
import { Star, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function PointsBadge({
  points = 0,
  label = "BharatPoints",
  icon: Icon = Star,
  size = "default",
  className,
  ...props
}) {
  const isSm = size === "sm";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-bold bg-loyalty/15 text-loyalty border border-loyalty/30 select-none",
        isSm ? "text-[11px] px-2 py-0.5" : "text-xs px-2.5 py-1",
        className
      )}
      {...props}
    >
      <Icon className={cn("fill-current shrink-0", isSm ? "w-3 h-3" : "w-3.5 h-3.5")} />
      <span className="font-mono tabular-nums">{Number(points).toLocaleString("en-IN")}</span>
      {label && <span className="font-sans font-medium text-loyalty/90">{label}</span>}
    </span>
  );
}

export default PointsBadge;
