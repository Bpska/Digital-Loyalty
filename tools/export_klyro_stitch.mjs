import fs from 'node:fs';
import path from 'node:path';

const projectJsonPath = 'C:/Users/bpska/.gemini/antigravity-ide/brain/948fe402-fb1f-42c7-bb20-22a6379e9bf0/.system_generated/steps/257/output.txt';
const screensJsonPath = 'C:/Users/bpska/.gemini/antigravity-ide/brain/948fe402-fb1f-42c7-bb20-22a6379e9bf0/.system_generated/steps/240/output.txt';

const project = JSON.parse(fs.readFileSync(projectJsonPath, 'utf8'));
const screensData = JSON.parse(fs.readFileSync(screensJsonPath, 'utf8'));

const outDir = path.resolve('design');
const screensDir = path.join(outDir, 'screens');
const htmlDir = path.join(outDir, 'html');

fs.mkdirSync(screensDir, { recursive: true });
fs.mkdirSync(htmlDir, { recursive: true });

// Clean old files in screens and html if any
fs.readdirSync(screensDir).forEach(f => fs.unlinkSync(path.join(screensDir, f)));
fs.readdirSync(htmlDir).forEach(f => fs.unlinkSync(path.join(htmlDir, f)));

// 1. Export design_context.json
const designContext = {
  projectTitle: project.title,
  projectId: project.name,
  deviceType: project.deviceType,
  designTheme: project.designTheme,
  designMd: project.designTheme?.designMd,
  colors: project.designTheme?.namedColors,
  typography: project.designTheme?.typography,
  spacing: project.designTheme?.spacing,
  extractedAt: new Date().toISOString()
};

fs.writeFileSync(path.join(outDir, 'design_context.json'), JSON.stringify(designContext, null, 2), 'utf8');
console.log('Saved design/design_context.json');

// Categorization & slug helper
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/^klyro\s*business\s*[-–]?\s*/i, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

// Module mapping
function getModuleAndRoute(title) {
  const t = title.toLowerCase();
  if (t.includes('login')) return { module: 'auth', route: '/auth/login', layout: 'auth' };
  if (t.includes('create business wizard')) return { module: 'auth', route: '/onboarding/create-business', layout: 'auth' };
  if (t.includes('getting-started checklist')) return { module: 'auth', route: '/onboarding/getting-started', layout: 'app shell' };
  if (t.includes('erp & pos flow')) return { module: 'auth', route: '/onboarding/overview-flow', layout: 'auth' };

  if (t.includes('executive dashboard (today)')) return { module: 'dashboard', route: '/dashboard/today', layout: 'app shell' };
  if (t.includes('executive dashboard')) return { module: 'dashboard', route: '/dashboard', layout: 'app shell' };
  if (t.includes('branch comparison')) return { module: 'dashboard', route: '/dashboard/branches-comparison', layout: 'app shell' };

  if (t.includes('fast billing')) return { module: 'billing', route: '/pos/terminal', layout: 'focused billing layout' };
  if (t.includes('counter billing')) return { module: 'billing', route: '/pos/counter', layout: 'focused billing layout' };
  if (t.includes('clinic billing')) return { module: 'billing', route: '/pos/clinic', layout: 'focused billing layout' };
  if (t.includes('pharmacy billing')) return { module: 'billing', route: '/pos/pharmacy', layout: 'focused billing layout' };
  if (t.includes('offline billing')) return { module: 'billing', route: '/pos/offline-banner', layout: 'focused billing layout' };
  if (t.includes('tax & invoices')) return { module: 'billing', route: '/billing/invoices', layout: 'app shell' };

  if (t.includes('tables floor plan')) return { module: 'orders', route: '/restaurant/tables', layout: 'app shell' };
  if (t.includes('table t4 order')) return { module: 'orders', route: '/restaurant/tables/:id/order', layout: 'focused billing layout' };
  if (t.includes('live orders kanban')) return { module: 'orders', route: '/restaurant/live-orders', layout: 'app shell' };
  if (t.includes('kitchen display')) return { module: 'orders', route: '/restaurant/kds', layout: 'full-screen KDS' };

  if (t.includes('items inventory directory')) return { module: 'inventory', route: '/inventory/items', layout: 'app shell' };
  if (t.includes('add item')) return { module: 'inventory', route: '/inventory/items/new', layout: 'app shell / drawer' };
  if (t.includes('stock overview')) return { module: 'inventory', route: '/inventory/stock', layout: 'app shell' };
  if (t.includes('stock adjustment')) return { module: 'inventory', route: '/inventory/stock/adjust', layout: 'app shell / drawer' };
  if (t.includes('pharmacy expiry')) return { module: 'inventory', route: '/inventory/expiry', layout: 'app shell' };
  if (t.includes('suppliers directory')) return { module: 'inventory', route: '/inventory/suppliers', layout: 'app shell' };
  if (t.includes('purchase orders')) return { module: 'inventory', route: '/inventory/purchases', layout: 'app shell' };
  if (t.includes('goods receipt')) return { module: 'inventory', route: '/inventory/grn', layout: 'app shell' };

  if (t.includes('hotel front desk & room grid')) return { module: 'hotel', route: '/hotel/front-desk', layout: 'app shell' };
  if (t.includes('front desk today')) return { module: 'hotel', route: '/hotel/front-desk/today', layout: 'app shell' };
  if (t.includes('room assignment tape chart')) return { module: 'hotel', route: '/hotel/tape-chart', layout: 'app shell' };
  if (t.includes('rates & availability matrix')) return { module: 'hotel', route: '/hotel/rates-availability', layout: 'app shell' };
  if (t.includes('bulk update rates')) return { module: 'hotel', route: '/hotel/rates/bulk-update', layout: 'app shell / modal' };
  if (t.includes('hotel bookings list')) return { module: 'hotel', route: '/hotel/bookings', layout: 'app shell' };
  if (t.includes('booking detail')) return { module: 'hotel', route: '/hotel/bookings/:id', layout: 'app shell / drawer' };
  if (t.includes('check-out folio')) return { module: 'hotel', route: '/hotel/bookings/:id/folio', layout: 'app shell / drawer' };
  if (t.includes('housekeeping board')) return { module: 'hotel', route: '/hotel/housekeeping', layout: 'app shell' };
  if (t.includes('rooms & types')) return { module: 'hotel', route: '/hotel/rooms-types', layout: 'app shell' };
  if (t.includes('property settings')) return { module: 'hotel', route: '/hotel/settings', layout: 'app shell' };

  if (t.includes('customers & loyalty directory')) return { module: 'customers-loyalty', route: '/customers/loyalty', layout: 'app shell' };
  if (t.includes('customers directory')) return { module: 'customers-loyalty', route: '/customers', layout: 'app shell' };
  if (t.includes('customer profile')) return { module: 'customers-loyalty', route: '/customers/:id', layout: 'app shell' };
  if (t.includes('loyalty program settings')) return { module: 'customers-loyalty', route: '/loyalty/settings', layout: 'app shell' };
  if (t.includes('rewards catalogue')) return { module: 'customers-loyalty', route: '/loyalty/rewards', layout: 'app shell' };
  if (t.includes('offers & coupons')) return { module: 'customers-loyalty', route: '/loyalty/coupons', layout: 'app shell' };
  if (t.includes('check-ins & suspicious queue')) return { module: 'customers-loyalty', route: '/loyalty/checkins', layout: 'app shell' };
  if (t.includes('approvals queue')) return { module: 'customers-loyalty', route: '/loyalty/approvals', layout: 'app shell' };
  if (t.includes('qr codes & poster studio')) return { module: 'customers-loyalty', route: '/loyalty/posters', layout: 'app shell' };

  if (t.includes('marketing campaigns')) return { module: 'marketing', route: '/marketing/campaigns', layout: 'app shell' };
  if (t.includes('feedback & reviews')) return { module: 'marketing', route: '/marketing/reviews', layout: 'app shell' };

  if (t.includes('reports hub')) return { module: 'reports', route: '/reports', layout: 'app shell' };
  if (t.includes('sales report')) return { module: 'reports', route: '/reports/sales', layout: 'app shell' };
  if (t.includes('hotel performance report')) return { module: 'reports', route: '/reports/hotel', layout: 'app shell' };

  if (t.includes('business types & modules')) return { module: 'settings', route: '/settings/modules', layout: 'app shell' };
  if (t.includes('printers & terminals')) return { module: 'settings', route: '/settings/printers', layout: 'app shell' };
  if (t.includes('staff & roles')) return { module: 'settings', route: '/settings/staff', layout: 'app shell' };
  if (t.includes('audit log')) return { module: 'settings', route: '/settings/audit', layout: 'app shell' };

  if (t.includes('profile & security')) return { module: 'account', route: '/account/profile', layout: 'app shell' };
  if (t.includes('notifications panel')) return { module: 'account', route: '/account/notifications', layout: 'app shell / drawer' };
  if (t.includes('command palette')) return { module: 'account', route: '/shared/command-palette', layout: 'modal / overlay' };

  if (t.includes('items empty state')) return { module: 'states', route: '/states/empty-state', layout: 'app shell' };
  if (t.includes('permission denied')) return { module: 'states', route: '/states/permission-denied', layout: 'app shell' };
  if (t.includes('loading skeleton')) return { module: 'states', route: '/states/loading-error', layout: 'app shell' };

  return { module: 'general', route: '/general', layout: 'app shell' };
}

// Download assets
async function downloadUrl(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buffer);
}

async function run() {
  const screens = screensData.screens;
  console.log(`Processing ${screens.length} screens...`);

  const catalogue = [];

  for (let i = 0; i < screens.length; i++) {
    const s = screens[i];
    const nn = String(i + 1).padStart(2, '0');
    const slug = slugify(s.title);
    const pngName = `${nn}_${slug}.png`;
    const htmlName = `${nn}_${slug}.html`;

    const { module, route, layout } = getModuleAndRoute(s.title);

    console.log(`[${i + 1}/${screens.length}] Downloading: ${s.title}`);

    if (s.screenshot?.downloadUrl) {
      try {
        await downloadUrl(s.screenshot.downloadUrl, path.join(screensDir, pngName));
      } catch (err) {
        console.error(`Error downloading image for ${s.title}:`, err.message);
      }
    }

    if (s.htmlCode?.downloadUrl) {
      try {
        await downloadUrl(s.htmlCode.downloadUrl, path.join(htmlDir, htmlName));
      } catch (err) {
        console.error(`Error downloading html for ${s.title}:`, err.message);
      }
    }

    catalogue.push({
      number: nn,
      id: s.name,
      title: s.title,
      slug,
      pngName,
      htmlName,
      module,
      route,
      layout,
      width: s.width,
      height: s.height
    });
  }

  // Generate SCREENS.md
  let screensMd = `# Stitch Screen Catalogue — KLYRO Business Management Suite\n\n`;
  screensMd += `**Total Screens**: ${catalogue.length}  \n`;
  screensMd += `**Project ID**: \`${project.name}\`  \n`;
  screensMd += `**Platform**: Desktop (1280px–1920px+)  \n`;
  screensMd += `**Design System**: KLYRO Business Design System (Primary Teal \`#0F766E\` / Loyalty Saffron \`#F59E0B\` / Offer Coral \`#E5484D\`)\n\n`;

  screensMd += `| # | Screen Name | Module | Route Path | Layout Type | Screenshot | HTML Code |\n`;
  screensMd += `|---|---|---|---|---|---|---|\n`;

  for (const item of catalogue) {
    screensMd += `| ${item.number} | **${item.title}** | \`${item.module}\` | \`${item.route}\` | ${item.layout} | [\`${item.pngName}\`](screens/${item.pngName}) | [\`${item.htmlName}\`](html/${item.htmlName}) |\n`;
  }

  fs.writeFileSync(path.join(outDir, 'SCREENS.md'), screensMd, 'utf8');
  console.log('Generated design/SCREENS.md');

  // Generate COMPONENTS.md
  const componentsMd = generateComponentsMd(catalogue);
  fs.writeFileSync(path.join(outDir, 'COMPONENTS.md'), componentsMd, 'utf8');
  console.log('Generated design/COMPONENTS.md');
}

function generateComponentsMd(catalogue) {
  return `# Design Component Inventory & Reuse Mapping — KLYRO Business

This inventory catalogues all shared, atomic, and composite UI components derived from the 60 desktop screens of the **KLYRO Business Management Suite**. All components adhere strictly to design tokens defined in \`design/design_context.json\`.

---

## 1. Core Shell & Navigation
| Component | Description | Screens Used In |
|---|---|---|
| **AppShell** | Fixed 248px sidebar with collapsible module groups + active branch switcher + 56px top bar | All standard screens (Screens 03–05, 07, 10–13, 15–21, 23–25, 27–35, 38–45, 47–50, 52–60) |
| **BranchSwitcher** | Dropdown for multi-outlet switching (e.g. "Main Branch (Bhubaneswar)", "Cuttack Outlet") | AppShell top bar across all desktop views |
| **CommandPalette (Ctrl K)** | Global command modal for fast keyboard navigation, quick search, item/order jumping | Screen 46, AppShell global shortcut \`Ctrl+K\` |
| **NotificationsPanel** | Slide-out right drawer showing real-time operational notifications and alerts | Screen 24, AppShell bell icon trigger |
| **BreadcrumbNav** | Hierarchical trail (\`Home / Hotel / Rooms & Types\`) with click-through navigation | All AppShell page headers |
| **GlobalSearch** | Top bar persistent input (320px) with leading magnifier and trailing \`[Ctrl K]\` badge | AppShell header on all pages |
| **UserMenu** | Avatar profile trigger with role badge, tenant switch, dark mode toggle, and logout | AppShell top-right corner |

---

## 2. Layout & Page Foundations
| Component | Description | Screens Used In |
|---|---|---|
| **PageHeader** | Title + subtitle + contextual action buttons ("+ New Item", "Export CSV", "Bulk Update") | Screens 04, 05, 07, 10, 16–18, 20, 21, 25, 27–30, 32, 33, 38–45, 47–50, 52, 57–60 |
| **KPICard** | Metric cards displaying value, trend percentage, sub-label, and semantic sparkline | Screens 18, 27, 32, 33, 38, 39, 41, 49, 58 |
| **FilterBar** | Standardized bar with search input, status filter pills, date-range picker, and "More Filters" | Screens 07, 16, 20, 27, 28, 33, 40, 42, 43, 47, 48 |
| **Drawer (Sheet)** | 560px right-pinned inspection and edit drawer with close on \`Esc\` | Screens 11, 19, 23, 24, 56 |
| **ConfirmDialog** | Destructive and critical action confirmation modal (void order, delete, cancel booking) | Screens 01, 10, 17, 23, 43, 56 |
| **Tabs / SegmentedControl** | Surface-level tab switches for multi-view pages (e.g. "All", "Active", "Archived") | Screens 04, 05, 10, 13, 15–18, 27, 30, 33, 40, 42–45, 50, 57 |
| **Stepper** | Multi-step progress tracker for onboarding, setup, and purchase order lifecycles | Screen 36, Screen 53 |

---

## 3. Data Tables & Grids
| Component | Description | Screens Used In |
|---|---|---|
| **DataTable** | High-density 44px row table with sticky 40px headers, sorting, row selection, pagination | Screens 03, 07, 16, 20, 28, 33, 35, 40, 42, 47, 48, 52 |
| **DataTableBulkBar** | Floating bar appearing on selection: bulk export, bulk delete, bulk status change | Screens 28, 40, 42, 47 |
| **PaginationBar** | 48px sticky footer with items per page, current range (\`1–25 of 1,280\`), and chevron navigators | All DataTable views |

---

## 4. Operational & Vertical Domain Blocks
| Component | Description | Screens Used In |
|---|---|---|
| **FastBillingTerminal** | High-speed POS workspace with numpad, item grid, barcode search, tender options | Screen 08, Screen 14 |
| **PharmacyClinicBilling** | Batch number, expiry selection, dosage instructions, and doctor consultation lines | Screen 02, Screen 09 |
| **OfflineBanner** | Floating persistent warning showing unsynced offline transactions and reconnect button | Screen 26 |
| **FloorPlanGrid / TableTile** | Visual restaurant table layout with seat count, live status colors (free, seated, billed) | Screen 55, Screen 51 |
| **KitchenOrderCard** | KDS ticket with item timer, modifier list, course badges, and bump button | Screen 06 |
| **KanbanBoard** | Multi-column drag-and-drop order pipeline (\`New → Preparing → Ready → Delivered\`) | Screen 29 |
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
| **StatusChip** | Semantic pill badges: Active/Success (\`#DCFCE7\`), Pending/Warning (\`#FEF3C7\`), Danger (\`#FEF2F2\`), Info (\`#EFF6FF\`) | All data tables, KDS, bookings, orders, approvals |
| **MoneyText** | Currency display formatted via Indian numbering system (e.g. \`₹12,45,600.00\`) with tabular nums | All billing, financial, invoice, and KPI screens |
| **PointsBadge** | Saffron pill badge (\`#FEF3C7\`) with coin/star icon for customer points | Screens 07, 42, 44, 47, 59 |
| **OfferBadge** | Coral pill badge (\`#FEE2E2\`) for discounts, coupon tags, and promo flags | Screens 43, 44, 45 |
| **KeyHint** | Keyboard shortcut visual indicator (\`[F2]\`, \`[F12]\`, \`[Ctrl K]\`, \`[Esc]\`) | Billing screens 08, 14, 51; Command palette 46 |
| **EmptyState** | Centered illustration, explanatory message, and primary CTA for empty data lists | Screen 12, Screen 54 |
| **ErrorState** | Full-panel and inline error states with retry action | Screen 34, Screen 54 |
| **LoadingSkeleton** | Pulse-animated placeholder blocks matching exact table, card, and page shapes | Screen 54 |
| **PermissionMatrix** | Role-based capability grid (Owner, Manager, Cashier, Front desk, Kitchen) with toggle checkboxes | Screen 17, Screen 34 |
`;
}

run().catch(console.error);
