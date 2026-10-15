/**
 * Centralized i18n Dictionary for KLYRO Business Admin
 * English first, structured by domain and reusable component roles.
 */

export const i18n = {
  common: {
    appName: "KLYRO Business",
    searchPlaceholder: "Search items, bookings, customers... (Ctrl+K)",
    loading: "Loading...",
    noData: "No records found",
    errorTitle: "Something went wrong",
    errorRetry: "Try Again",
    save: "Save Changes",
    cancel: "Cancel",
    delete: "Delete",
    confirm: "Confirm",
    back: "Back",
    actions: "Actions",
    all: "All",
    status: "Status",
    filter: "Filter",
    exportCsv: "Export CSV",
    bulkActions: "Bulk Actions",
    apply: "Apply",
    reset: "Reset",
    close: "Close",
    print: "Print",
    shortcut: "Shortcut",
  },
  table: {
    showing: "Showing",
    to: "to",
    of: "of",
    results: "results",
    rowsPerPage: "Rows per page",
    page: "Page",
    selectedRows: "selected",
    density: "Density",
    densityCompact: "Compact",
    densityDefault: "Default",
    densityRelaxed: "Relaxed",
    columns: "Columns",
    selectAll: "Select all rows",
    totalRow: "Totals",
  },
  currency: {
    symbol: "₹",
    code: "INR",
    taxLabel: "GST 18%",
  },
  status: {
    active: "Active",
    inactive: "Inactive",
    pending: "Pending",
    confirmed: "Confirmed",
    inKitchen: "In Kitchen",
    preparing: "Preparing",
    ready: "Ready",
    served: "Served",
    delivered: "Delivered",
    checkedIn: "Checked In",
    checkedOut: "Checked Out",
    completed: "Completed",
    cancelled: "Cancelled",
    expired: "Expired",
    suspicious: "Suspicious",
    clean: "Clean",
    dirty: "Dirty",
    inspecting: "Inspecting",
    maintenance: "Maintenance",
  },
  shortcuts: {
    search: "Ctrl+K",
    addItem: "F2",
    holdBill: "F8",
    payBill: "F12",
    closeModal: "Esc",
    confirmEnter: "Enter",
  },
  roles: {
    owner: "Business Owner",
    manager: "Floor Manager",
    cashier: "Cashier / POS Operator",
    frontDesk: "Front Desk Receptionist",
    kitchen: "Kitchen Chef / KDS",
    staff: "General Staff",
  },
  hotel: {
    room: "Room",
    rate: "Rate",
    guest: "Guest",
    checkIn: "Check-in",
    checkOut: "Check-out",
    folio: "Guest Folio",
    nights: "Nights",
    occupancy: "Occupancy",
    housekeeping: "Housekeeping",
  },
  restaurant: {
    table: "Table",
    seats: "Seats",
    orderNo: "Order #",
    elapsed: "Elapsed",
    modifiers: "Modifiers",
    bump: "Bump Order",
  },
  inventory: {
    item: "Item",
    sku: "SKU",
    stock: "Current Stock",
    reorderLevel: "Reorder Level",
    batch: "Batch #",
    expiry: "Expiry Date",
  },
};

export const t = (keyPath, fallback = "") => {
  const keys = keyPath.split(".");
  let current = i18n;
  for (const k of keys) {
    if (current && typeof current === "object" && k in current) {
      current = current[k];
    } else {
      return fallback || keyPath;
    }
  }
  return typeof current === "string" ? current : fallback;
};
