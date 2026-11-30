import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, ChevronsUpDown, Download } from 'lucide-react';
import { Button } from '../ui/Button';
import { exportToCsv } from '../../lib/utils';

export function DataTable({
  columns,
  data = [],
  loading = false,
  isLoading,
  searchPlaceholder = 'Search records...',
  filterComponent,
  exportFilename,
  onRowClick,
  pageSize = 10,
  // Server-side pagination props
  totalItems,
  currentPage,
  onPageChange,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortOrder, setSortOrder] = useState('asc');
  const [internalPage, setInternalPage] = useState(1);

  const isServerPaged = typeof onPageChange === 'function';
  const isLoadingState = isLoading || loading;

  // Client-side sort (only when not server-paged)
  const sortedData = useMemo(() => {
    if (!sortKey || isServerPaged) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return data;
    return [...data].sort((a, b) => {
      const valA = a[col.key];
      const valB = b[col.key];
      if (valA == null) return 1;
      if (valB == null) return -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }
      return sortOrder === 'asc'
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [data, sortKey, sortOrder, columns, isServerPaged]);

  // Client-side pagination (only when not server-paged)
  const activePage = isServerPaged ? (currentPage || 1) : internalPage;
  const totalCount = isServerPaged ? (totalItems || 0) : sortedData.length;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;
  const paginatedData = isServerPaged ? sortedData : sortedData.slice((internalPage - 1) * pageSize, internalPage * pageSize);

  const handleSort = (key) => {
    if (sortKey === key) {
      if (sortOrder === 'asc') setSortOrder('desc');
      else { setSortKey(null); setSortOrder('asc'); }
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const handlePageChange = (newPage) => {
    if (isServerPaged) {
      onPageChange(newPage);
    } else {
      setInternalPage(newPage);
    }
  };

  const handleExport = () => {
    if (!exportFilename) return;
    const rows = sortedData.map((item) => {
      const exportObj = {};
      columns.forEach((col) => {
        const header = col.label || col.header || col.key;
        exportObj[header] = item[col.key] ?? '';
      });
      return exportObj;
    });
    exportToCsv(exportFilename, rows);
  };

  return (
    <div className="space-y-3">
      {/* Actions Bar */}
      {(filterComponent || exportFilename) && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-4 pt-3">
          <div className="flex items-center gap-2">
            {filterComponent}
            {exportFilename && (
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={handleExport}
                disabled={!data.length}
              >
                Export CSV
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="border border-slate-200 rounded-lg overflow-x-auto bg-white shadow-sm">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-3 px-4 select-none ${col.sortable ? 'cursor-pointer hover:bg-slate-100 transition-colors' : ''} ${col.className || ''}`}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.label || col.header}</span>
                    {col.sortable && !isServerPaged && (
                      <span className="text-slate-400">
                        {sortKey === col.key ? (
                          sortOrder === 'asc' ? (
                            <ChevronUp className="w-3.5 h-3.5 text-brand-teal-700" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-brand-teal-700" />
                          )
                        ) : (
                          <ChevronsUpDown className="w-3.5 h-3.5" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoadingState ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  {columns.map((col, cIdx) => (
                    <td key={cIdx} className="py-3.5 px-4">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-1">
                    <p className="font-semibold text-slate-600">No records found</p>
                    <p className="text-xs">Try adjusting your search query or filters</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rIdx) => (
                <tr
                  key={row.id || rIdx}
                  onClick={() => onRowClick?.(row)}
                  className={`hover:bg-slate-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={`py-3 px-4 ${col.className || ''}`}>
                      {col.render
                        ? col.render(row[col.key], row)
                        : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!isLoadingState && totalCount > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <p>
            Showing{' '}
            <span className="font-semibold text-slate-800">
              {(activePage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-slate-800">
              {Math.min(activePage * pageSize, totalCount)}
            </span>{' '}
            of <span className="font-semibold text-slate-800">{totalCount}</span> entries
          </p>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={activePage <= 1}
              onClick={() => handlePageChange(activePage - 1)}
            >
              Previous
            </Button>
            <span className="px-2 font-medium">
              Page {activePage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={activePage >= totalPages}
              onClick={() => handlePageChange(activePage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
