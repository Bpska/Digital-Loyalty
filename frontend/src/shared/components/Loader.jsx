import React from 'react';
import { Skeleton, MetricSkeleton, TableSkeleton } from '@/shared/components/ui/LoadingSkeleton';

export default function Loader() {
  return (
    <div
      className="flex min-h-screen w-full bg-background"
      role="status"
      aria-label="Loading"
      aria-busy="true"
    >
      {/* Desktop sidebar skeleton */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-surface p-4 gap-6">
        <div className="flex items-center gap-3 px-1">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        </div>

        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, groupIdx) => (
            <div key={groupIdx} className="space-y-2">
              <Skeleton className="h-2.5 w-24 mx-2" />
              {Array.from({ length: 4 }).map((_, itemIdx) => (
                <div key={itemIdx} className="flex items-center gap-3 px-2 py-2">
                  <Skeleton className="h-4 w-4 rounded" />
                  <Skeleton className="h-3.5 flex-1" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </aside>

      {/* Main content area skeleton */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar skeleton */}
        <header className="h-16 border-b border-border bg-surface px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-lg lg:hidden" />
            <Skeleton className="h-4 w-36 sm:w-52" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="hidden sm:block h-9 w-48 rounded-lg" />
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </header>

        {/* Page body skeleton */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Page heading & primary action */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-3.5 w-72 max-w-full" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-28 rounded-lg" />
              <Skeleton className="h-10 w-32 rounded-lg" />
            </div>
          </div>

          {/* KPI metric cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <MetricSkeleton key={i} />
            ))}
          </div>

          {/* Primary content / table skeleton */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-9 w-36 rounded-lg" />
            </div>
            <TableSkeleton rows={6} columns={5} />
          </div>
        </div>
      </div>

      <span className="sr-only">Loading page...</span>
    </div>
  );
}
