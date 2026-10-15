import React from "react";
import { Tag, Percent } from "lucide-react";
import { cn } from "@/lib/utils";

export function OfferBadge({
  discount,
  code,
  icon: Icon = Tag,
  size = "default",
  className,
  ...props
}) {
  const isSm = size === "sm";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-bold bg-offer/15 text-offer border border-offer/30 select-none",
        isSm ? "text-[11px] px-2 py-0.5" : "text-xs px-2.5 py-1",
        className
      )}
      {...props}
    >
      <Icon className={cn("shrink-0", isSm ? "w-3 h-3" : "w-3.5 h-3.5")} />
      {discount && <span className="font-mono tabular-nums">{discount}</span>}
      {code && (
        <span className="font-mono uppercase px-1.5 py-0.2 rounded bg-offer/10 text-offer font-semibold text-[10px]">
          {code}
        </span>
      )}
    </span>
  );
}

export default OfferBadge;
