import React, { useState, useMemo } from "react";
import {
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Download,
  Eye,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";

/**
 * Enterprise DataTable with high density (44px default row height),
 * sticky 40px headers, server/client sorting, row selection, bulk action bar,
 * totals row, column chooser, CSV export, and density switching.
 */
export function DataTable({
  columns = [],
  data = [],
  isLoading = false,
  emptyTitle = "No records found",
  emptyDescription = "There are no entries matching your current view.",
  emptyActionLabel,
  onEmptyAction,
  keyExtractor = (item, idx) => item.id || idx,
  initialSort = { key: null, direction: "asc" },
  onSortChange,
  selectable = true,
  selectedKeys = [],
  onSelectionChange,
  bulkActions,
  totals,
  pagination, // { page, pageSize, totalItems, onPageChange, onPageSizeChange }
  className,
}) {
  const [density, setDensity] = useState("default"); // "compact" | "default" | "relaxed"
  const [hiddenColumnKeys, setHiddenColumnKeys] = useState([]);
  const [showColumnChooser, setShowColumnChooser] = useState(false);
  const [sortState, setSortState] = useState(initialSort);

  // Column visibility
  const visibleColumns = useMemo(() => {
    return columns.filter((col) => !hiddenColumnKeys.includes(col.key));
  }, [columns, hiddenColumnKeys]);

  const toggleColumn = (key) => {
    setHiddenColumnKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Sorting
  const handleSort = (col) => {
    if (!col.sortable) return;
    const isCurrent = sortState.key === col.key;
    const direction = isCurrent && sortState.direction === "asc" ? "desc" : "asc";
    const nextSort = { key: col.key, direction };
    setSortState(nextSort);
    if (onSortChange) onSortChange(nextSort);
  };

  // Selection
  const allKeys = useMemo(() => data.map(keyExtractor), [data, keyExtractor]);
  const isAllSelected = allKeys.length > 0 && allKeys.every((k) => selectedKeys.includes(k));
  const isSomeSelected = selectedKeys.length > 0 && !isAllSelected;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      if (onSelectionChange) onSelectionChange([]);
    } else {
      if (onSelectionChange) onSelectionChange(allKeys);
    }
  };

  const toggleSelectRow = (key) => {
    if (selectedKeys.includes(key)) {
      if (onSelectionChange) onSelectionChange(selectedKeys.filter((k) => k !== key));
    } else {
      if (onSelectionChange) onSelectionChange([...selectedKeys, key]);
    }
  };

  // CSV Export Utility
  const handleExportCSV = () => {
    if (data.length === 0) return;
    const exportHeaders = visibleColumns.map((c) => c.title || c.key);
    const exportRows = data.map((item) =>
      visibleColumns.map((c) => {
        const val = typeof c.accessor === "function" ? c.accessor(item) : item[c.key];
        return typeof val === "string" ? `"${val.replace(/"/g, '""')}"` : val ?? "";
      })
    );

    const csvContent = [
      exportHeaders.join(","),
      ...exportRows.map((r) => r.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const rowHeightClass = {
    compact: "h-9 text-[11px]",
    default: "h-11 text-xs",
    relaxed: "h-14 text-sm",
  }[density];

  if (isLoading) {
    return <TableSkeleton rows={pagination?.pageSize || 6} columns={visibleColumns.length + (selectable ? 1 : 0)} />;
  }

  return (
    <div className={cn("space-y-2 bg-surface rounded-xl border border-border shadow-xs overflow-hidden", className)}>
      {/* Table Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-surface border-b border-border text-xs">
        <div className="flex items-center gap-2">
          {selectable && selectedKeys.length > 0 ? (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-primary font-mono">
                {selectedKeys.length} selected
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onSelectionChange && onSelectionChange([])}
                className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
              >
                Clear
              </Button>
            </div>
          ) : (
            <span className="text-muted-foreground text-xs font-medium">
              {pagination ? `Total ${pagination.totalItems ?? data.length} records` : `${data.length} records`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Density Switcher */}
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-surface-container">
            {["compact", "default", "relaxed"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider capitalize transition-colors",
                  density === d
                    ? "bg-surface text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Column Chooser Trigger */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowColumnChooser(!showColumnChooser)}
              className="h-7 px-2.5 text-xs gap-1.5 border-border"
            >
              <SlidersHorizontal className="w-3 h-3 text-muted-foreground" />
              <span>Columns</span>
            </Button>

            {showColumnChooser && (
              <div className="absolute right-0 top-8 z-30 w-48 bg-surface rounded-lg border border-border shadow-md p-2 space-y-1">
                <div className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                  Toggle Visibility
                </div>
                {columns.map((col) => {
                  const isVisible = !hiddenColumnKeys.includes(col.key);
                  return (
                    <button
                      key={col.key}
                      onClick={() => toggleColumn(col.key)}
                      className="w-full flex items-center justify-between px-2 py-1 rounded text-xs hover:bg-surface-container text-left"
                    >
                      <span>{col.title || col.key}</span>
                      {isVisible && <Check className="w-3.5 h-3.5 text-primary" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Export CSV Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="h-7 px-2.5 text-xs gap-1.5 border-border"
          >
            <Download className="w-3 h-3 text-muted-foreground" />
            <span>CSV</span>
          </Button>
        </div>
      </div>

      {/* Floating Bulk Action Bar */}
      {selectable && selectedKeys.length > 0 && bulkActions && (
        <div className="bg-primary/10 border-b border-primary/20 px-4 py-2 flex items-center justify-between animate-fade-in text-xs">
          <div className="font-medium text-primary">
            Apply action to <strong className="font-mono">{selectedKeys.length}</strong> selected rows:
          </div>
          <div className="flex items-center gap-2">{bulkActions}</div>
        </div>
      )}

      {/* Table Element */}
      {data.length === 0 ? (
        <div className="p-8">
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            actionLabel={emptyActionLabel}
            onAction={onEmptyAction}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-surface-container border-b border-border text-muted-foreground uppercase font-semibold text-[11px] sticky top-0 z-10 select-none">
              <tr className="h-10">
                {selectable && (
                  <th className="px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isSomeSelected;
                      }}
                      onChange={toggleSelectAll}
                      className="rounded border-border text-primary focus:ring-primary w-3.5 h-3.5"
                    />
                  </th>
                )}
                {visibleColumns.map((col) => {
                  const isSorted = sortState.key === col.key;
                  return (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col)}
                      className={cn(
                        "px-4 font-semibold tracking-wider transition-colors",
                        col.align === "right" ? "text-right" : "text-left",
                        col.sortable ? "cursor-pointer hover:text-foreground" : "",
                        col.className
                      )}
                    >
                      <div className={cn("inline-flex items-center gap-1.5", col.align === "right" ? "justify-end" : "justify-start")}>
                        <span>{col.title}</span>
                        {col.sortable && (
                          <span className="text-muted-foreground">
                            {isSorted ? (
                              sortState.direction === "asc" ? (
                                <ChevronUp className="w-3.5 h-3.5 text-primary" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-primary" />
                              )
                            ) : (
                              <ChevronsUpDown className="w-3 h-3 opacity-40" />
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-border/60 font-sans">
              {data.map((row, idx) => {
                const key = keyExtractor(row, idx);
                const isSelected = selectedKeys.includes(key);

                return (
                  <tr
                    key={key}
                    className={cn(
                      "transition-colors group hover:bg-surface-container/70",
                      rowHeightClass,
                      isSelected ? "bg-surface-highlight" : "bg-surface"
                    )}
                  >
                    {selectable && (
                      <td className="px-4 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(key)}
                          className="rounded border-border text-primary focus:ring-primary w-3.5 h-3.5"
                        />
                      </td>
                    )}
                    {visibleColumns.map((col) => {
                      const value =
                        typeof col.accessor === "function"
                          ? col.accessor(row)
                          : row[col.key];

                      return (
                        <td
                          key={col.key}
                          className={cn(
                            "px-4 text-foreground",
                            col.align === "right" ? "text-right font-mono" : "text-left",
                            col.cellClassName
                          )}
                        >
                          {col.render ? col.render(value, row) : value}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Totals Summary Row */}
              {totals && (
                <tr className="bg-surface-container/80 font-bold border-t-2 border-border h-11 text-xs">
                  {selectable && <td className="px-4" />}
                  {visibleColumns.map((col, idx) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 text-foreground",
                        col.align === "right" ? "text-right font-mono" : "text-left"
                      )}
                    >
                      {totals[col.key] !== undefined
                        ? totals[col.key]
                        : idx === 0
                        ? "Totals"
                        : ""}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Bar */}
      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-surface border-t border-border text-xs gap-3">
          <div className="text-muted-foreground font-medium">
            Showing{" "}
            <span className="font-mono font-semibold text-foreground">
              {Math.min(
                (pagination.page - 1) * pagination.pageSize + 1,
                pagination.totalItems
              )}
            </span>{" "}
            to{" "}
            <span className="font-mono font-semibold text-foreground">
              {Math.min(
                pagination.page * pagination.pageSize,
                pagination.totalItems
              )}
            </span>{" "}
            of{" "}
            <span className="font-mono font-semibold text-foreground">
              {pagination.totalItems}
            </span>{" "}
            records
          </div>

          <div className="flex items-center gap-3">
            {pagination.onPageSizeChange && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span>Per page:</span>
                <select
                  value={pagination.pageSize}
                  onChange={(e) =>
                    pagination.onPageSizeChange(Number(e.target.value))
                  }
                  className="rounded border border-border bg-surface px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {[10, 25, 50, 100].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => pagination.onPageChange(pagination.page - 1)}
                className="h-7 w-7 p-0 border-border"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              <span className="px-2 font-mono text-xs font-semibold text-foreground">
                {pagination.page}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  pagination.page * pagination.pageSize >= pagination.totalItems
                }
                onClick={() => pagination.onPageChange(pagination.page + 1)}
                className="h-7 w-7 p-0 border-border"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
