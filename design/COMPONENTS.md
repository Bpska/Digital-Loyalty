# Design Component Inventory & Reuse Mapping — KLYRO Business

This inventory catalogues all shared, atomic, and composite UI components derived from the 60 desktop screens of the **KLYRO Business Management Suite**. All components adhere strictly to design tokens defined in `design/design_context.json`.

---

## 1. Core Shell & Navigation
| Component | Description | Screens Used In |
|---|---|---|
| **AppShell** | Fixed 248px sidebar with collapsible module groups + active branch switcher + 56px top bar | All standard screens (Screens 03–05, 07, 10–13, 15–21, 23–25, 27–35, 38–45, 47–50, 52–60) |
| **BranchSwitcher** | Dropdown for multi-outlet switching (e.g. "Main Branch (Bhubaneswar)", "Cuttack Outlet") | AppShell top bar across all desktop views |
| **CommandPalette (Ctrl K)** | Global command modal for fast keyboard navigation, quick search, item/order jumping | Screen 46, AppShell global shortcut `Ctrl+K` |
| **NotificationsPanel** | Slide-out right drawer showing real-time operational notifications and alerts | Screen 24, AppShell bell icon trigger |
| **BreadcrumbNav** | Hierarchical trail (`Home / Hotel / Rooms & Types`) with click-through navigation | All AppShell page headers |
| **GlobalSearch** | Top bar persistent input (320px) with leading magnifier and trailing `[Ctrl K]` badge | AppShell header on all pages |
| **UserMenu** | Avatar profile trigger with role badge, tenant switch, dark mode toggle, and logout | AppShell top-right corner |

---

## 2. Layout & Page Foundations
| Component | Description | Screens Used In |
|---|---|---|
| **PageHeader** | Title + subtitle + contextual action buttons ("+ New Item", "Export CSV", "Bulk Update") | Screens 04, 05, 07, 10, 16–18, 20, 21, 25, 27–30, 32, 33, 38–45, 47–50, 52, 57–60 |
| **KPICard** | Metric cards displaying value, trend percentage, sub-label, and semantic sparkline | Screens 18, 27, 32, 33, 38, 39, 41, 49, 58 |
| **FilterBar** | Standardized bar with search input, status filter pills, date-range picker, and "More Filters" | Screens 07, 16, 20, 27, 28, 33, 40, 42, 43, 47, 48 |
| **Drawer (Sheet)** | 560px right-pinned inspection and edit drawer with close on `Esc` | Screens 11, 19, 23, 24, 56 |
| **ConfirmDialog** | Destructive and critical action confirmation modal (void order, delete, cancel booking) | Screens 01, 10, 17, 23, 43, 56 |
| **Tabs / SegmentedControl** | Surface-level tab switches for multi-view pages (e.g. "All", "Active", "Archived") | Screens 04, 05, 10, 13, 15–18, 27, 30, 33, 40, 42–45, 50, 57 |
| **Stepper** | Multi-step progress tracker for onboarding, setup, and purchase order lifecycles | Screen 36, Screen 53 |

---

## 3. Data Tables & Grids
| Component | Description | Screens Used In |
|---|---|---|
| **DataTable** | High-density 44px row table with sticky 40px headers, sorting, row selection, pagination | Screens 03, 07, 16, 20, 28, 33, 35, 40, 42, 47, 48, 52 |
| **DataTableBulkBar** | Floating bar appearing on selection: bulk export, bulk delete, bulk status change | Screens 28, 40, 42, 47 |
| **PaginationBar** | 48px sticky footer with items per page, current range (`1–25 of 1,280`), and chevron navigators | All DataTable views |

---

## 4. Operational & Vertical Domain Blocks
| Component | Description | Screens Used In |
|---|---|---|
| **FastBillingTerminal** | High-speed POS workspace with numpad, item grid, barcode search, tender options | Screen 08, Screen 14 |
| **PharmacyClinicBilling** | Batch number, expiry selection, dosage instructions, and doctor consultation lines | Screen 02, Screen 09 |
| **OfflineBanner** | Floating persistent warning showing unsynced offline transactions and reconnect button | Screen 26 |
| **FloorPlanGrid / TableTile** | Visual restaurant table layout with seat count, live status colors (free, seated, billed) | Screen 55, Screen 51 |
| **KitchenOrderCard** | KDS ticket with item timer, modifier list, course badges, and bump button | Screen 06 |
| **KanbanBoard** | Multi-column drag-and-drop order pipeline (`New → Preparing → Ready → Delivered`) | Screen 29 |
| **HotelTapeChart** | Gantt-style horizontal timeline displaying rooms vs dates with draggable booking blocks | Screen 31 |
| **RoomGridCard** | Front-desk room card displaying room number, guest name, occupancy status, folio balance | Screen 04, Screen 32 |
| **RateAvailabilityGrid** | Matrix displaying room types vs calendar days with editable inline rate cells | Screen 25, Screen 01 |
| **HousekeepingCard** | Room clean/dirty status, assigned attendant, inspection state toggle | Screen 30 |
| **FolioReceiptPreview** | Itemized billing receipt showing GST breakdown, room charges, payments, and balance | Screen 23, Screen 56 |
| **QRPosterPreview** | Merchant QR standee generator with custom brand logo, primary colors, and download PDF | Screen 60 |
| **ReviewCard** | Feedback item showing star rating, customer name, branch, and reply action | Screen 58 |

---

## 5. Badges, Indicators & Micro-Components
| Component | Description | Screens Used In |
|---|---|---|
| **StatusChip** | Semantic pill badges: Active/Success (`#DCFCE7`), Pending/Warning (`#FEF3C7`), Danger (`#FEF2F2`), Info (`#EFF6FF`) | All data tables, KDS, bookings, orders, approvals |
| **MoneyText** | Currency display formatted via Indian numbering system (e.g. `₹12,45,600.00`) with tabular nums | All billing, financial, invoice, and KPI screens |
| **PointsBadge** | Saffron pill badge (`#FEF3C7`) with coin/star icon for customer points | Screens 07, 42, 44, 47, 59 |
| **OfferBadge** | Coral pill badge (`#FEE2E2`) for discounts, coupon tags, and promo flags | Screens 43, 44, 45 |
| **KeyHint** | Keyboard shortcut visual indicator (`[F2]`, `[F12]`, `[Ctrl K]`, `[Esc]`) | Billing screens 08, 14, 51; Command palette 46 |
| **EmptyState** | Centered illustration, explanatory message, and primary CTA for empty data lists | Screen 12, Screen 54 |
| **ErrorState** | Full-panel and inline error states with retry action | Screen 34, Screen 54 |
| **LoadingSkeleton** | Pulse-animated placeholder blocks matching exact table, card, and page shapes | Screen 54 |
| **PermissionMatrix** | Role-based capability grid (Owner, Manager, Cashier, Front desk, Kitchen) with toggle checkboxes | Screen 17, Screen 34 |
