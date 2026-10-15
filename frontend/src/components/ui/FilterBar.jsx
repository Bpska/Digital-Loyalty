import React from "react";
import { Search, Filter, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FilterBar({
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search records... (Ctrl+K)",
  statusOptions = [],
  activeStatus,
  onStatusChange,
  actions,
  className,
}) {
  return (
    <div className={cn("flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-surface p-3 rounded-xl border border-border shadow-xs", className)}>
      <div className="flex flex-1 items-center gap-2.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-muted-foreground pointer-events-none" />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 pl-9 pr-8 text-xs bg-background border-border"
          />
          {searchValue && (
            <button
              onClick={() => onSearchChange && onSearchChange("")}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status filter chips */}
        {statusOptions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {statusOptions.map((opt) => {
              const isSelected = activeStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onStatusChange && onStatusChange(opt.value)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-xs font-semibold select-none transition-colors whitespace-nowrap",
                    isSelected
                      ? "bg-primary text-white shadow-xs"
                      : "bg-surface-container text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  {opt.label}
                  {opt.count !== undefined && (
                    <span className={cn("ml-1.5 text-[10px] px-1.5 py-0.2 rounded-full font-mono", isSelected ? "bg-white/20" : "bg-muted")}>
                      {opt.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export default FilterBar;
