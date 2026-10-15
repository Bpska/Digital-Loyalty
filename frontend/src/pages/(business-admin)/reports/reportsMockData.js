// Centralized Mock Data & Analytics Store for KLYRO Batch 7: Reports, Sales Analytics & Branch Comparison

export const STARRED_REPORTS = [
  {
    id: "rep-gstr",
    title: "GSTR-1 & GSTR-3B Tax Summary",
    category: "Statutory & GST",
    categoryColor: "teal",
    description: "B2B, B2C small, HSN summary, and input tax credit reconciliation",
    lastRun: "Yesterday 23:59 IST",
    formats: ["PDF", "XLSX"],
    route: "/reports/sales"
  },
  {
    id: "rep-zreport",
    title: "Daily Financial Day-End Z-Report",
    category: "Cashier Registers",
    categoryColor: "amber",
    description: "Cash drawer tally, card terminal batch settlement, and shift discrepancies",
    lastRun: "Today 18:00 (In Progress)",
    formats: ["Receipt Print", "PDF"],
    route: "/reports/sales"
  },
  {
    id: "rep-nightaudit",
    title: "Hotel Night Audit & Manager Flash",
    category: "Front Office & PMS",
    categoryColor: "indigo",
    description: "Room occupancy, ADR, RevPAR, guest ledger, and non-room folios",
    lastRun: "13 Oct Complete (Reconciled)",
    formats: ["PDF", "CSV"],
    route: "/reports/hotel"
  },
  {
    id: "rep-cogs",
    title: "Recipe & Beverage COGS Margin",
    category: "Kitchen & COGS",
    categoryColor: "emerald",
    description: "Theoretical vs actual food cost variance, recipe wastage, and gross contribution",
    lastRun: "Weekly MTD Cycle",
    formats: ["XLSX", "CSV"],
    route: "/reports"
  }
];

export const REPORT_CATEGORIES = [
  {
    id: "financial",
    name: "Financial & Statutory",
    icon: "account_balance",
    reports: [
      { id: "fin-1", name: "Consolidated Sales Register", desc: "Line-by-line itemized invoice register with tax split", freq: "Daily", format: "Excel/CSV" },
      { id: "fin-2", name: "GST Slab Analysis (0%, 5%, 12%, 18%)", desc: "Detailed breakdown of CGST, SGST, IGST liability", freq: "Monthly", format: "Excel" },
      { id: "fin-3", name: "Multi-Tender Settlement Log", desc: "Reconciliation of UPI, Credit Card, Cash, and Loyalty redemptions", freq: "Daily", format: "PDF/Excel" },
      { id: "fin-4", name: "Discounts & Bill Void Audit", desc: "Tamper logs for cashier discounts, bill reprints, and cancellations", freq: "Daily", format: "PDF" }
    ]
  },
  {
    id: "hotel",
    name: "Hotel PMS & Rooms",
    icon: "hotel",
    reports: [
      { id: "htl-1", name: "Occupancy & RevPAR Performance", desc: "Occupancy rate, Average Daily Rate (ADR), and Revenue per Available Room", freq: "Daily/MTD", format: "PDF/CSV" },
      { id: "htl-2", name: "Room Type Revenue Contribution", desc: "Deluxe, Sea-View, Suite revenue share and stay length", freq: "Weekly", format: "Excel" },
      { id: "htl-3", name: "Housekeeping & Turnaround Velocity", desc: "Cleaning duration, room inspection audit scores, and linen logs", freq: "Daily", format: "Excel" },
      { id: "htl-4", name: "Guest Ledger & Outstanding Folios", desc: "Unsettled stay balances, corporate credit lines, and OTA commission", freq: "Daily", format: "PDF" }
    ]
  },
  {
    id: "restaurant",
    name: "F&B & Kitchen Operations",
    icon: "restaurant",
    reports: [
      { id: "res-1", name: "Menu Item Engineering & Stars Matrix", desc: "Popularity vs profitability classification for dining catalog", freq: "Monthly", format: "Interactive" },
      { id: "res-2", name: "KDS Kitchen Turnaround & Prep Times", desc: "Average order ticket prep duration by kitchen station", freq: "Daily", format: "Excel" },
      { id: "res-3", name: "Kitchen Spoilage & Wastage Log", desc: "Wastage logs with cost impact and chef authorizations", freq: "Weekly", format: "PDF/Excel" },
      { id: "res-4", name: "Table Turnover Rate & Dining Velocity", desc: "Average dining session duration and revenue per seat hour", freq: "Weekly", format: "Excel" }
    ]
  },
  {
    id: "pharmacy",
    name: "Pharmacy & Clinic",
    icon: "medication",
    reports: [
      { id: "phr-1", name: "Schedule H & H1 Statutory Drug Register", desc: "Mandatory register with doctor registration and patient details", freq: "Daily Audit", format: "Statutory PDF" },
      { id: "phr-2", name: "FEFO Near-Expiry & Risk Statement", desc: "Batch aging, 30/60/90 day expirations, and supplier return eligibility", freq: "Weekly", format: "Excel/PDF" },
      { id: "phr-3", name: "Doctor Referral & Consultation Fee Log", desc: "Doctor OPD appointments, collection split, and hospital fees", freq: "Monthly", format: "Excel" },
      { id: "phr-4", name: "Narcotics & Regulated Substance Log", desc: "Strict stock balance ledger for scheduled anesthetic medications", freq: "Daily", format: "Encrypted PDF" }
    ]
  }
];

export const DAILY_SALES_TREND = [
  { date: "01 Oct", day: "Wed", gross: 94200, net: 84600, upi: 54600, card: 22600, cash: 11500, folio: 5500, orders: 124, aov: 760 },
  { date: "02 Oct", day: "Thu", gross: 142000, net: 128500, upi: 82500, card: 35500, cash: 14000, folio: 10000, orders: 182, aov: 780 },
  { date: "03 Oct", day: "Fri", gross: 88500, net: 79200, upi: 51200, card: 20400, cash: 12400, folio: 4500, orders: 118, aov: 750 },
  { date: "04 Oct", day: "Sat", gross: 154000, net: 138600, upi: 89300, card: 38500, cash: 16800, folio: 9400, orders: 198, aov: 778 },
  { date: "05 Oct", day: "Sun", gross: 168200, net: 151400, upi: 97500, card: 42000, cash: 18400, folio: 10300, orders: 216, aov: 778 },
  { date: "06 Oct", day: "Mon", gross: 92400, net: 83100, upi: 53600, card: 22200, cash: 11200, folio: 5400, orders: 122, aov: 757 },
  { date: "07 Oct", day: "Tue", gross: 96800, net: 87100, upi: 56100, card: 23200, cash: 11800, folio: 5700, orders: 128, aov: 756 },
  { date: "08 Oct", day: "Wed", gross: 104500, net: 94050, upi: 60600, card: 25100, cash: 12500, folio: 6300, orders: 136, aov: 768 },
  { date: "09 Oct", day: "Thu", gross: 112000, net: 100800, upi: 64900, card: 26900, cash: 13400, folio: 6800, orders: 145, aov: 772 },
  { date: "10 Oct", day: "Fri", gross: 138400, net: 124560, upi: 80200, card: 33200, cash: 16600, folio: 8400, orders: 178, aov: 777 },
  { date: "11 Oct", day: "Sat", gross: 176500, net: 158850, upi: 102300, card: 42400, cash: 21200, folio: 10600, orders: 228, aov: 774 },
  { date: "12 Oct", day: "Sun", gross: 184000, net: 165600, upi: 106700, card: 44200, cash: 22100, folio: 11000, orders: 238, aov: 773 },
  { date: "13 Oct", day: "Mon", gross: 142000, net: 127800, upi: 82300, card: 34100, cash: 17000, folio: 8600, orders: 185, aov: 767 },
  { date: "14 Oct", day: "Tue", gross: 149350, net: 134415, upi: 86600, card: 35800, cash: 17900, folio: 9050, orders: 194, aov: 769 }
];

export const TENDER_BREAKDOWN = [
  { name: "UPI Instant (PhonePe, GPay, Paytm)", percentage: 58.0, amount: 1068853.0, color: "#0F766E", icon: "qr_code_2" },
  { name: "EDC Card Terminals (Visa, RuPay)", percentage: 24.0, amount: 442284.0, color: "#2563EB", icon: "credit_card" },
  { name: "Physical Cash Register", percentage: 12.0, amount: 221142.0, color: "#D97706", icon: "payments" },
  { name: "Hotel Room Folio Postings", percentage: 6.0, amount: 110571.0, color: "#9333EA", icon: "hotel" }
];

export const CHANNEL_BREAKDOWN = [
  { name: "Restaurant Dining & KDS Orders", percentage: 42.0, revenue: 773997.0, bills: 1204, color: "#0F766E" },
  { name: "Hotel Rooms & Stay Tariffs", percentage: 36.0, revenue: 663426.0, bills: 412, color: "#0284C7" },
  { name: "Sanjeevani Pharmacy Dispensary", percentage: 18.0, revenue: 331713.0, bills: 692, color: "#16A34A" },
  { name: "Clinic Consultations & Procedures", percentage: 4.0, revenue: 73714.0, bills: 110, color: "#E11D48" }
];

export const BRANCH_COMPARISON_DATA = [
  {
    id: "branch-01",
    name: "Kalinga Residency — Puri",
    location: "Puri Beach Rd, Sea Facing",
    category: "Hospitality & Dining",
    color: "teal",
    isPrimary: true,
    grossRevenue: 924500.0,
    netRevenue: 832050.0,
    orderCount: 1240,
    aov: 745.0,
    salesPerSqFt: 616.0,
    grossMarginPercent: 68.4,
    cogsPercent: 31.6,
    growthRate: 14.2,
    status: "TOP_PERFORMER",
    channels: [
      { name: "Room Stay Tariffs", revenue: 482000.0 },
      { name: "Dining & Banquets", revenue: 384500.0 },
      { name: "Laundry & Mini-bar", revenue: 58000.0 }
    ]
  },
  {
    id: "branch-02",
    name: "Masala Brew Café & Kitchen",
    location: "Patia IT Corridor, Bhubaneswar",
    category: "Specialty F&B & QSR",
    color: "amber",
    isPrimary: false,
    grossRevenue: 512800.0,
    netRevenue: 461520.0,
    orderCount: 1840,
    aov: 278.0,
    salesPerSqFt: 512.0,
    grossMarginPercent: 64.2,
    cogsPercent: 35.8,
    growthRate: 24.8,
    status: "HIGHEST_GROWTH",
    channels: [
      { name: "Dine-in Tables", revenue: 318000.0 },
      { name: "Takeaway & Delivery", revenue: 164800.0 },
      { name: "Bakery Retailing", revenue: 30000.0 }
    ]
  },
  {
    id: "branch-03",
    name: "Sanjeevani Clinic & Pharmacy",
    location: "Saheed Nagar, Healthcare District",
    category: "Pharmacy & Clinic OPD",
    color: "blue",
    isPrimary: false,
    grossRevenue: 405550.0,
    netRevenue: 365080.0,
    orderCount: 942,
    aov: 430.0,
    salesPerSqFt: 405.0,
    grossMarginPercent: 42.5,
    cogsPercent: 57.5,
    growthRate: 8.6,
    status: "HIGH_RETENTION",
    channels: [
      { name: "Rx Dispensary", revenue: 318000.0 },
      { name: "Doctor Consultations", revenue: 64550.0 },
      { name: "Diagnostic Tests", revenue: 23000.0 }
    ]
  }
];

export const SCHEDULED_DISPATCHES = [
  {
    id: "disp-01",
    name: "Nightly Financial Day-End Digest",
    schedule: "Daily at 23:59 IST",
    recipients: "rakesh.proprietor@klyro.com, accounts@kalingagroup.in",
    format: "PDF & CSV Attached",
    status: "ACTIVE"
  },
  {
    id: "disp-02",
    name: "Weekly GSTR-1 Preliminary Tax Summary",
    schedule: "Every Monday at 09:00 IST",
    recipients: "taxadvisor@caodisha.com",
    format: "Excel (.xlsx)",
    status: "ACTIVE"
  },
  {
    id: "disp-03",
    name: "Monthly Multi-Branch Executive P&L",
    schedule: "1st of every month at 08:00 IST",
    recipients: "board@kalingahospitality.com",
    format: "Executive PDF",
    status: "ACTIVE"
  },
  {
    id: "disp-04",
    name: "Pharmacy Near-Expiry & FEFO Warning",
    schedule: "Every Friday at 17:00 IST",
    recipients: "pharmacy.head@sanjeevaniph.com",
    format: "Excel & Alert SMS",
    status: "ACTIVE"
  }
];
