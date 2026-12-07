import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowUpDown,
  Boxes,
  Building2,
  CheckCircle,
  Coffee,
  Copy,
  FileSpreadsheet,
  Filter,
  MoreVertical,
  PackagePlus,
  PackageSearch,
  Pill,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { billingApi } from '@/modules/inventory/api/inventoryApi';
import { hasPermission, PERMISSIONS } from "@/shared/lib/permissions";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import AddItemModal from '../components/AddItemModal';
import StockAdjustmentModal from '../components/StockAdjustmentModal';
import CsvImportModal from '../components/CsvImportModal';

const money = (val) => `₹${Number(val || 0).toFixed(2)}`;

export default function BusinessInventoryPage() {
  const [search, setSearch] = useState("");
  const [selectedPack, setSelectedPack] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL"); // 'ALL' | 'ACTIVE' | 'LOW_STOCK' | 'ARCHIVED'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [selectedItemForStock, setSelectedItemForStock] = useState(null);
  const [actionMessage, setActionMessage] = useState("");

  // Retrieve Current User & Role from LocalStorage
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const canAdjustStock = hasPermission(user, PERMISSIONS.INVENTORY_ADJUST);

  // Load Inventory Items
  const { data: itemsData, isLoading, isError, refetch } = useQuery({
    queryKey: ["businessInventory", search, statusFilter],
    queryFn: () =>
      billingApi.getCatalogueItems({
        ...(search.trim() && { search: search.trim() }),
        ...(statusFilter === "ARCHIVED" ? { isActive: "false" } : {}),
      }),
  });

  // Load Setup Data (Units, Tax Rates, Locations, Packs)
  const { data: setupData } = useQuery({
    queryKey: ["catalogueSetup"],
    queryFn: () => billingApi.getCatalogueSetup(),
  });

  const rawItems = useMemo(() => {
    const payload = itemsData?.data ?? itemsData ?? [];
    return Array.isArray(payload) ? payload : payload.items ?? [];
  }, [itemsData]);

  // Filter items by business pack & status
  const filteredItems = useMemo(() => {
    return rawItems.filter((item) => {
      // Pack filter
      if (selectedPack === "CAFE" && item.isVeg === null && item.kind !== "RECIPE") return false;
      if (selectedPack === "PHARMACY" && !item.tracksBatches && !item.requiresPrescription) return false;
      if (selectedPack === "CLINIC" && item.kind !== "SERVICE") return false;
      if (selectedPack === "HOTEL" && item.kind !== "ROOM_CHARGE") return false;

      // Status filter
      if (statusFilter === "LOW_STOCK") {
        const totalStock = item.variants?.[0]?.balances?.reduce((sum, b) => sum + Number(b.onHand || 0), 0) ?? 0;
        if (totalStock > 5) return false;
      }
      return true;
    });
  }, [rawItems, selectedPack, statusFilter]);

  const handleDuplicate = async (itemId) => {
    try {
      await billingApi.duplicateItem(itemId);
      setActionMessage("Item duplicated successfully.");
      refetch();
    } catch (err) {
      setActionMessage(err?.response?.data?.message || err?.message || "Could not duplicate item.");
    }
  };

  const handleExportCsv = async () => {
    try {
      const csv = await billingApi.exportItemsCsv();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `catalogue-export-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setActionMessage("Catalogue exported to CSV.");
    } catch (err) {
      setActionMessage("Failed to export items CSV.");
    }
  };

  const handleArchive = async (itemId) => {
    if (!window.confirm("Are you sure you want to archive this item?")) return;
    try {
      await billingApi.deleteItem(itemId);
      setActionMessage("Item archived.");
      refetch();
    } catch (err) {
      setActionMessage(err?.message || "Failed to archive item.");
    }
  };

  return (
    <div className="owner-page-container mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-900">
            <Boxes className="h-7 w-7 text-orange-500" /> Unified Inventory & Catalogue
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage products, stock batches, recipes, services, and price lists across all industry packs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={handleExportCsv}
            className="border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowUpDown className="mr-2 h-4 w-4 text-blue-600" /> Export CSV
          </Button>

          <Button
            variant="outline"
            onClick={() => setIsCsvModalOpen(true)}
            className="border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="mr-2 h-4 w-4 text-emerald-600" /> Import CSV
          </Button>

          <Button
            onClick={() => setIsAddModalOpen(true)}
            title="Add a new inventory item or product"
            className="bg-orange-500 text-xs font-bold hover:bg-orange-600 shadow-md shadow-orange-500/20"
          >
            <Plus className="mr-1.5 h-4 w-4" /> Add Item / Product
          </Button>
        </div>
      </div>

      {actionMessage && (
        <div className="flex items-center justify-between rounded-xl bg-orange-50 border border-orange-200 p-3 text-xs font-semibold text-orange-800">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage("")} className="text-orange-500 hover:text-orange-700 font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        {/* Pack Pills */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setSelectedPack("ALL")}
            className={`rounded-lg px-3 py-2 transition ${selectedPack === "ALL" ? "bg-slate-900 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            All Items {countSuffix(rawItems.length)}
          </button>
          <button
            onClick={() => setSelectedPack("RETAIL")}
            className={`flex items-center gap-1 rounded-lg px-3 py-2 transition ${selectedPack === "RETAIL" ? "bg-orange-500 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            <Boxes className="h-3.5 w-3.5" /> Kirana / Retail
          </button>
          <button
            onClick={() => setSelectedPack("CAFE")}
            className={`flex items-center gap-1 rounded-lg px-3 py-2 transition ${selectedPack === "CAFE" ? "bg-amber-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            <Coffee className="h-3.5 w-3.5" /> Café / Food
          </button>
          <button
            onClick={() => setSelectedPack("PHARMACY")}
            className={`flex items-center gap-1 rounded-lg px-3 py-2 transition ${selectedPack === "PHARMACY" ? "bg-blue-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            <Pill className="h-3.5 w-3.5" /> Pharmacy
          </button>
          <button
            onClick={() => setSelectedPack("CLINIC")}
            className={`flex items-center gap-1 rounded-lg px-3 py-2 transition ${selectedPack === "CLINIC" ? "bg-teal-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            <Stethoscope className="h-3.5 w-3.5" /> Clinic Services
          </button>
          <button
            onClick={() => setSelectedPack("HOTEL")}
            className={`flex items-center gap-1 rounded-lg px-3 py-2 transition ${selectedPack === "HOTEL" ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            <Building2 className="h-3.5 w-3.5" /> Hotel Charges
          </button>
        </div>

        {/* Search & Stock Filter */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Status</option>
            <option value="LOW_STOCK">⚠️ Low Stock (≤ 5)</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, barcode"
              className="h-10 pl-9 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="p-16 text-center text-sm font-semibold text-slate-500">Loading inventory items…</div>
        ) : isError ? (
          <div className="p-16 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-2 text-sm font-bold text-red-600">Failed to load inventory.</p>
            <Button onClick={() => refetch()} variant="outline" className="mt-3 text-xs">
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Retry
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center p-16 text-center">
            <PackageSearch className="h-12 w-12 text-slate-300" />
            <h2 className="mt-4 text-base font-bold text-slate-800">No inventory items found</h2>
            <p className="mt-1 text-xs text-slate-500">
              {search ? `No items matched "${search}"` : "Get started by adding your first product or importing a CSV catalogue."}
            </p>
            <Button onClick={() => setIsAddModalOpen(true)} className="mt-4 bg-orange-500 text-xs font-bold hover:bg-orange-600">
              <Plus className="mr-1.5 h-4 w-4" /> Add Item Now
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Item Name & SKU</th>
                  <th className="px-4 py-3.5">Pack Type</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Selling Price</th>
                  <th className="px-4 py-3.5">MRP</th>
                  <th className="px-4 py-3.5">GST Rate</th>
                  <th className="px-4 py-3.5">Stock on Hand</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const variant = item.variants?.[0];
                  const price = variant?.prices?.[0]?.price ?? item.mrp ?? 0;
                  const totalStock = variant?.balances?.reduce((sum, b) => sum + Number(b.onHand || 0), 0) ?? 0;

                  return (
                    <tr key={item.id} className="hover:bg-orange-50/30 transition">
                      {/* Name & SKU */}
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{item.name}</div>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                            {variant?.sku || "—"}
                          </span>
                          {variant?.barcode && <span>• Barcode: {variant.barcode}</span>}
                          {item.isVeg === true && <span className="text-emerald-600 font-bold">🟢 Veg</span>}
                          {item.isVeg === false && <span className="text-red-600 font-bold">🔴 Non-Veg</span>}
                          {item.requiresPrescription && (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                              Rx (Sched {item.drugSchedule || "H"})
                            </span>
                          )}
                          {item.isSwitchEligible && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                item.switchApproved
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {item.switchApproved ? "Live" : "In review"}
                            </span>
                          )}
                          {!item.isSwitchEligible && item.switchRejectionReason && (
                            <span
                              title={item.switchRejectionReason}
                              className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 max-w-[160px] truncate"
                            >
                              Rejected: {item.switchRejectionReason}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Kind */}
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                          {item.kind}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5 text-slate-600">
                        {item.category?.name || <span className="text-slate-400">—</span>}
                      </td>

                      {/* Selling Price */}
                      <td className="px-4 py-3.5 font-bold text-slate-900">{money(price)}</td>

                      {/* MRP */}
                      <td className="px-4 py-3.5 text-slate-600">{item.mrp ? money(item.mrp) : "—"}</td>

                      {/* Tax */}
                      <td className="px-4 py-3.5 text-slate-600">
                        {item.taxRate ? (Number(item.taxRate.rate) > 1 ? `${item.taxRate.rate}%` : `${(Number(item.taxRate.rate) * 100).toFixed(0)}%`) : "0% (Exempt)"}
                      </td>

                      {/* Stock */}
                      <td className="px-4 py-3.5">
                        {item.tracksStock ? (
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono font-bold ${totalStock <= 0 ? "text-red-600" : totalStock <= 5 ? "text-amber-600" : "text-emerald-700"}`}
                            >
                              {totalStock} {item.baseUnit?.code || "units"}
                            </span>
                            {totalStock <= 5 && (
                              <span className="rounded bg-amber-100 px-1 py-0.2 text-[9px] font-bold text-amber-800">
                                Low
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Non-tracked</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.tracksStock && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedItemForStock(item)}
                              disabled={!canAdjustStock}
                              className="h-7 text-[11px] font-bold border-slate-200 hover:bg-orange-50 hover:text-orange-600"
                            >
                              Adjust Stock
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDuplicate(item.id)}
                            title="Duplicate Item"
                            className="h-7 w-7 p-0 text-slate-400 hover:text-slate-700"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleArchive(item.id)}
                            title="Archive Item"
                            className="h-7 w-7 p-0 text-red-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Item Modal */}
      {isAddModalOpen && (
        <AddItemModal
          isOpen
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={() => {
            refetch();
            setActionMessage("Item added successfully to inventory!");
          }}
          setupData={setupData}
        />
      )}

      {/* Stock Adjustment Modal */}
      <StockAdjustmentModal
        isOpen={!!selectedItemForStock}
        item={selectedItemForStock}
        onClose={() => setSelectedItemForStock(null)}
        onSuccess={() => {
          refetch();
          setActionMessage("Stock updated successfully!");
        }}
        setupData={setupData}
      />

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onSuccess={() => {
          refetch();
          setActionMessage("CSV items imported successfully!");
        }}
        setupData={setupData}
      />
    </div>
  );
}
