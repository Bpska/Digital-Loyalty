import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn("animate-pulse rounded bg-muted/80", className)}
      {...props}
    />
  );
}

export function TableSkeleton({ rows = 5, columns = 6, className }) {
  return (
    <div className={cn("w-full border border-border rounded-xl overflow-hidden bg-surface", className)}>
      <div className="h-10 bg-surface-container border-b border-border flex items-center px-4 gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-3 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="h-11 flex items-center px-4 gap-4">
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton key={c} className="h-3.5 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MetricSkeleton({ className }) {
  return (
    <div className={cn("p-5 rounded-xl border border-border bg-surface space-y-3", className)}>
      <div className="flex justify-between items-center">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </div>
      <Skeleton className="h-8 w-36" />
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  );
}

export default Skeleton;
