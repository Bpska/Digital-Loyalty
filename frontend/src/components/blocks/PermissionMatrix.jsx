import React from "react";
import { Check, X, Shield, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_ROLES = [
  { id: "owner", title: "Business Owner" },
  { id: "manager", title: "Manager" },
  { id: "cashier", title: "Cashier" },
  { id: "frontDesk", title: "Front Desk" },
  { id: "kitchen", title: "Kitchen Staff" },
];

const DEFAULT_PERMISSIONS = [
  { id: "pos.billing", label: "Create Orders & Settle Bills", desc: "Access fast billing, held tabs, and accept payments" },
  { id: "pos.void", label: "Void Invoices & Issue Refunds", desc: "Cancel finalized invoices and credit back tenders" },
  { id: "hotel.frontdesk", label: "Manage Hotel Bookings & Rooms", desc: "Check-in guests, assign rooms, update folio charges" },
  { id: "hotel.rates", label: "Modify Room Rates & Stop-Sells", desc: "Edit ARI matrix, discounts, and promotions" },
  { id: "inventory.manage", label: "Inventory Adjustments & Stock", desc: "Create items, suppliers, purchase orders and GRN" },
  { id: "reports.financial", label: "View P&L and Sales Analytics", desc: "Export financial summaries and tax reports" },
  { id: "settings.roles", label: "Manage Staff Accounts & Roles", desc: "Invite members and update permission assignments" },
];

export function PermissionMatrix({
  roles = DEFAULT_ROLES,
  permissions = DEFAULT_PERMISSIONS,
  matrix = {
    owner: ["pos.billing", "pos.void", "hotel.frontdesk", "hotel.rates", "inventory.manage", "reports.financial", "settings.roles"],
    manager: ["pos.billing", "pos.void", "hotel.frontdesk", "hotel.rates", "inventory.manage", "reports.financial"],
    cashier: ["pos.billing"],
    frontDesk: ["hotel.frontdesk"],
    kitchen: [],
  },
  onTogglePermission,
  isReadOnly = false,
  className,
}) {
  return (
    <div className={cn("bg-surface rounded-xl border border-border shadow-xs overflow-hidden", className)}>
      <table className="w-full text-left text-xs border-collapse">
        <thead className="bg-surface-container border-b border-border text-muted-foreground uppercase font-semibold text-[11px] h-11">
          <tr>
            <th className="px-4 py-2 w-1/3">Permission Domain</th>
            {roles.map((role) => (
              <th key={role.id} className="px-3 py-2 text-center">
                {role.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {permissions.map((perm) => (
            <tr key={perm.id} className="hover:bg-surface-container/50 transition-colors">
              <td className="px-4 py-3">
                <div className="font-semibold text-foreground">{perm.label}</div>
                <div className="text-[11px] text-muted-foreground">{perm.desc}</div>
              </td>
              {roles.map((role) => {
                const isEnabled = (matrix[role.id] || []).includes(perm.id);
                const isOwner = role.id === "owner";

                return (
                  <td key={role.id} className="px-3 py-3 text-center">
                    <button
                      type="button"
                      disabled={isReadOnly || isOwner}
                      onClick={() =>
                        onTogglePermission && onTogglePermission(role.id, perm.id)
                      }
                      className={cn(
                        "w-6 h-6 rounded flex items-center justify-center mx-auto transition-colors",
                        isEnabled
                          ? "bg-primary text-white"
                          : "bg-surface-container text-muted-foreground border border-border",
                        isOwner ? "opacity-75 cursor-not-allowed" : "cursor-pointer"
                      )}
                    >
                      {isEnabled ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <X className="w-3 h-3 opacity-40" />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default PermissionMatrix;
