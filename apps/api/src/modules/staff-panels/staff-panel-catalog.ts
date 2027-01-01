// Keep in sync with the business navigation menus.
export const staffPanelCatalog = {
  "SALON": [
    {
      "id": "salon-overview",
      "label": "Salon Dashboard",
      "description": "Live revenue, KPIs, appointments & stylist analytics",
      "items": [
        {
          "id": "salon-dashboard",
          "label": "Salon Control Dashboard",
          "path": "/salon/dashboard",
          "description": "Real-time revenue, bookings, top services & payroll"
        }
      ]
    },
    {
      "id": "discovery-explore",
      "label": "Discovery & Storefront",
      "description": "Manage your public salon page & map visibility",
      "items": [
        {
          "id": "lane-map-global",
          "label": "Lane Map™ Explorer",
          "path": "/salon/lane-map",
          "description": "View live neighbourhood map & discovery pin"
        },
        {
          "id": "lane-vibe-global",
          "label": "Lane Vibe™ & Reviews",
          "path": "/salon/lane-vibe",
          "description": "Client ratings, salon ambience & feedback"
        },
        {
          "id": "salon-lane-chat",
          "label": "Lane Chat™",
          "path": "/salon/lane-chat",
          "description": "Client appointment messages & broadcasts"
        }
      ]
    },
    {
      "id": "salon-services",
      "label": "Services Catalog",
      "description": "Manage salon & spa services, durations & pricing",
      "items": [
        {
          "id": "salon-services-add",
          "label": "Add Service",
          "path": "/salon/services/new",
          "description": "Add haircut, facial, spa or grooming package"
        },
        {
          "id": "salon-services-all",
          "label": "All Services & Availability",
          "path": "/salon/services",
          "description": "Edit pricing, duration & toggle live status"
        }
      ]
    },
    {
      "id": "salon-bookings-section",
      "label": "Appointments",
      "description": "Chair slot capacity, approvals & in-service queue",
      "items": [
        {
          "id": "salon-bookings-new",
          "label": "Walk-in / Client Booking",
          "path": "/salon/book",
          "description": "Book an appointment slot for walk-in clients"
        },
        {
          "id": "salon-bookings-all",
          "label": "All Bookings & Slots",
          "path": "/salon/bookings",
          "description": "Approve, start & settle salon appointments"
        }
      ]
    },
    {
      "id": "salon-payments-section",
      "label": "Payments & Billing",
      "description": "Service settlements, online QR & cash receipts",
      "items": [
        {
          "id": "salon-payments-all",
          "label": "Payments & Receipts",
          "path": "/salon/payments",
          "description": "Browse settled salon bills, UPI QR & cash ledger"
        },
        {
          "id": "salon-counter-pos",
          "label": "Counter POS Checkout",
          "path": "/pos/counter",
          "description": "Fast salon retail & counter checkout"
        }
      ]
    },
    {
      "id": "salon-loyalty-section",
      "label": "VIP Loyalty & Offers",
      "description": "Grow repeat clients with Silver, Gold & Platinum perks",
      "items": [
        {
          "id": "salon-loyalty-members",
          "label": "VIP Client Members",
          "path": "/salon/loyalty/members",
          "description": "Registered salon clients, tiers & point balances"
        },
        {
          "id": "salon-loyalty-rules",
          "label": "Loyalty Rules & Tiers",
          "path": "/salon/loyalty/rules",
          "description": "Configure points accrual & VIP tier benefits"
        },
        {
          "id": "salon-loyalty-coupons",
          "label": "Offers & Promo Coupons",
          "path": "/salon/loyalty/coupons",
          "description": "Create grooming deals & seasonal discount codes"
        },
        {
          "id": "salon-loyalty-qr",
          "label": "Salon QR Check-in Poster",
          "path": "/salon/loyalty/qr",
          "description": "Printable counter QR standee for VIP check-ins"
        }
      ]
    },
    {
      "id": "salon-staff",
      "label": "Staff & Payroll",
      "description": "Stylist roster, monthly attendance & salary ledger",
      "items": [
        {
          "id": "salon-staff-add",
          "label": "Add Stylist / Staff",
          "path": "/salon/staff/new",
          "description": "Register stylists, therapists & base salary"
        },
        {
          "id": "salon-staff-all",
          "label": "All Staff Directory",
          "path": "/salon/staff",
          "description": "Manage team members, roles & specialties"
        },
        {
          "id": "salon-staff-attendance",
          "label": "Staff Attendance Calendar",
          "path": "/salon/staff/attendance",
          "description": "Mark daily present, half-day & off records"
        },
        {
          "id": "salon-staff-salary",
          "label": "Staff Salary & Payslips",
          "path": "/salon/staff/salary",
          "description": "Net payable salary, deductions & payouts"
        },
        {
          "id": "create-staff-panel",
          "label": "Staff Login Panels",
          "path": "/settings/staff-panels",
          "description": "Create restricted access panels for reception/staff"
        }
      ]
    }
  ],
  "CAFE": [
    {
      "id": "cafe-overview",
      "label": "Operations Dashboard",
      "description": "Live sales, KPIs, table occupancy & analytics",
      "items": [
        {
          "id": "cafe-dashboard",
          "label": "Café Control Dashboard",
          "path": "/restaurant/dashboard",
          "description": "Real-time sales, top items & operational metrics"
        }
      ]
    },
    {
      "id": "billing",
      "label": "POS & Billing System",
      "description": "Fast café counter billing, table tabs & invoices",
      "items": [
        {
          "id": "billing-items",
          "label": "Quick Item POS",
          "path": "/pos/items",
          "description": "Fast counter takeaway & beverage billing"
        },
        {
          "id": "billing-tables",
          "label": "Table Billing",
          "path": "/pos/tables",
          "description": "Settle open dine-in table orders & split bills"
        },
        {
          "id": "billing-history",
          "label": "Bill History",
          "path": "/pos/history",
          "description": "Browse settled café bills & reprints"
        }
      ]
    },
    {
      "id": "table-management",
      "label": "Table Management",
      "description": "Floor plan, QR table stands, live orders & KDS",
      "items": [
        {
          "id": "waiter-floor",
          "label": "Waiter View",
          "path": "/cafe/waiter",
          "description": "Phone screen: take orders, serve food and request the bill"
        },
        {
          "id": "tables-floor",
          "label": "Table Management",
          "path": "/restaurant/tables",
          "description": "Create tables, visual floor plan, live occupancy & table orders"
        },
        {
          "id": "live-orders",
          "label": "Live Orders Board",
          "path": "/restaurant/live-orders",
          "description": "Real-time incoming QR & dine-in order kanban"
        },
        {
          "id": "kds",
          "label": "Kitchen Display (KDS)",
          "path": "/restaurant/kds",
          "description": "Barista & kitchen preparation ticket screen"
        }
      ]
    },
    {
      "id": "inventory",
      "label": "Inventory System",
      "description": "Manage your café inventory",
      "items": [
        {
          "id": "stock-manage",
          "label": "Stock Management",
          "path": "/cafe/stock",
          "description": "Stock count, purchases, wastage and recipes"
        },
        {
          "id": "inventory-add",
          "label": "Add & View Menu",
          "path": "/inventory/items/new",
          "description": "Add menu items and see all of them"
        },
        {
          "id": "inventory-categories",
          "label": "Add Category",
          "path": "/inventory/categories",
          "description": "Create and manage item categories"
        }
      ]
    },
    {
      "id": "cafe-finance",
      "label": "Finance",
      "description": "Revenue, order value and period comparisons",
      "items": [
        {
          "id": "cafe-finance-revenue",
          "label": "Revenue",
          "path": "/restaurant/finance/revenue",
          "description": "Track revenue, sales mix and compare dates"
        },
        {
          "id": "cafe-finance-aov",
          "label": "Average Order Value",
          "path": "/restaurant/finance/average-order-value",
          "description": "Compare customer spending per order"
        }
      ]
    },
    {
      "id": "loyalty",
      "label": "Customer & Loyalty",
      "description": "Grow repeat guests with points, tiers & offers",
      "items": [
        {
          "id": "customers-dir",
          "label": "Customers Directory",
          "path": "/customers",
          "description": "View registered café guests & visit history"
        },
        {
          "id": "loyalty-coupons",
          "label": "Offers & Coupons",
          "path": "/loyalty/coupons",
          "description": "Create happy-hour deals & discount vouchers"
        },
        {
          "id": "customers-loyalty",
          "label": "Membership Tiers",
          "path": "/customers/loyalty",
          "description": "VIP coffee passes & member point balances"
        },
        {
          "id": "loyalty-rewards",
          "label": "Loyalty Settings & Rewards",
          "path": "/loyalty/settings",
          "description": "Configure points rules & redeemable perks"
        },
        {
          "id": "marketing-campaigns",
          "label": "Broadcast Campaigns",
          "path": "/marketing/campaigns",
          "description": "Send promotional updates to loyal customers"
        }
      ]
    },
    {
      "id": "discovery-explore",
      "label": "Discovery & Storefront",
      "description": "Manage your public café page & map visibility",
      "items": [
        {
          "id": "lane-vibe-global",
          "label": "Lane Vibe™ & Reviews",
          "path": "/lane-vibe",
          "description": "Customer ratings, ambience pulse & feedback"
        },
        {
          "id": "lane-map-global",
          "label": "Lane Map™ Explorer",
          "path": "/restaurant/lane-map",
          "description": "View live neighbourhood map & discovery pin"
        }
      ]
    },
    {
      "id": "cafe-staff-payroll",
      "label": "Staff & Payroll",
      "description": "Team directory, attendance, payroll & staff access",
      "items": [
        {
          "id": "cafe-staff-attendance",
          "label": "Staff Attendance Calendar",
          "path": "/restaurant/staff/attendance",
          "description": "Mark daily attendance, leave & weekly off"
        },
        {
          "id": "cafe-staff-all",
          "label": "All Staff Directory",
          "path": "/restaurant/staff",
          "description": "Manage your team and employee records"
        },
        {
          "id": "cafe-staff-salary",
          "label": "Staff Salary & Payslips",
          "path": "/restaurant/staff/salary",
          "description": "Monthly salary, deductions, payouts & payslips"
        },
        {
          "id": "cafe-staff-add",
          "label": "Add Staff",
          "path": "/restaurant/staff/new",
          "description": "Register employee details, role & monthly salary"
        },
        {
          "id": "create-staff-panel",
          "label": "Staff Login Panels",
          "path": "/settings/staff-panels",
          "description": "Create staff logins with selected feature access"
        }
      ]
    }
  ],
  "HOTEL": [
    {
      "id": "hotel-overview",
      "label": "Hotel Dashboard",
      "description": "Live occupancy, RevPAR, ADR, arrivals & folio analytics",
      "items": [
        {
          "id": "hotel-dashboard",
          "label": "Hotel Control Dashboard",
          "path": "/hotel/dashboard",
          "description": "Real-time occupancy, arrivals, departures & revenue"
        },
        {
          "id": "hotel-revenue-dashboard",
          "label": "Revenue Dashboard",
          "path": "/hotel/dashboard/revenue",
          "description": "Full revenue history, date ranges and detailed reports"
        }
      ]
    },
    {
      "id": "front-office",
      "label": "Front Desk",
      "description": "Reservations, check-in/out, housekeeping, maintenance & guest records",
      "items": [
        {
          "id": "hotel-frontdesk-dashboard",
          "label": "Front Desk Dashboard",
          "path": "/hotel/front-desk/dashboard",
          "description": "Multi-floor room status matrix & live reception desk"
        },
        {
          "id": "hotel-frontdesk-bookings",
          "label": "Bookings & Guests",
          "path": "/hotel/front-desk/bookings",
          "description": "Reservations, guest profiles, arrivals & check-in"
        },

        {
          "id": "hotel-frontdesk-checkout",
          "label": "Guest Check-out",
          "path": "/hotel/front-desk/check-out",
          "description": "Departures inspection, folio settlement & express out"
        },
        {
          "id": "hotel-frontdesk-allocation",
          "label": "Room Allocation",
          "path": "/hotel/front-desk/room-allocation",
          "description": "Assign or swap rooms for upcoming reservations"
        },
        {
          "id": "hotel-frontdesk-calendar",
          "label": "Booking Calendar",
          "path": "/hotel/front-desk/calendar",
          "description": "Interactive date-wise reservation & stay calendar"
        },

        {
          "id": "hotel-housekeeping",
          "label": "Housekeeping & Cleaning",
          "path": "/hotel/housekeeping",
          "description": "Clean/dirty status board & attendant room tasks"
        },
        {
          "id": "hotel-maintenance",
          "label": "Room Maintenance",
          "path": "/hotel/room-maintenance",
          "description": "Out-of-order rooms, AC/plumbing tickets & repairs"
        },
        {
          "id": "hotel-frontdesk-police",
          "label": "Police Register & e-KYC",
          "path": "/hotel/front-desk/police-register",
          "description": "Digital GRC, ID verification & statutory Form-C log"
        },
        {
          "id": "hotel-frontdesk-revenue-dash",
          "label": "Revenue Dashboard",
          "path": "/hotel/front-desk/revenue-dashboard",
          "description": "Revenue and reports for the latest seven days only"
        }
      ]
    },
    {
      "id": "rooms-inventory",
      "label": "Room Management",
      "description": "Rooms, categories, availability, rates & inspection",
      "items": [
        {
          "id": "hotel-rooms",
          "label": "Manage Rooms",
          "path": "/hotel/rooms",
          "description": "Room numbers, floors, bed layouts & live unit status"
        },
        {
          "id": "hotel-types",
          "label": "Room Types & Facilities",
          "path": "/hotel/room-types",
          "description": "Deluxe, Suite, AC/Non-AC categories & amenities"
        },
        {
          "id": "hotel-availability",
          "label": "Room Availability (ARI)",
          "path": "/hotel/room-availability",
          "description": "Date-wise room inventory, stop-sell & rate grid"
        },
        {
          "id": "hotel-tape-chart",
          "label": "14-Day Room Tape Chart",
          "path": "/hotel/tape-chart",
          "description": "Visual Gantt timeline across rooms & dates"
        },
        {
          "id": "hotel-inspection",
          "label": "Room Inspection",
          "path": "/hotel/room-inspection",
          "description": "Pre-arrival quality checklist & minibar verification"
        },
        {
          "id": "hotel-room-pricing",
          "label": "Room Pricing & Add-ons",
          "path": "/hotel/room-pricing",
          "description": "Base tariffs, extra bed charges & hourly stay rates"
        },
        {
          "id": "hotel-seasonal-pricing",
          "label": "Seasonal & Dynamic Pricing",
          "path": "/hotel/seasonal-pricing",
          "description": "Peak-season multipliers, weekend & festival tariffs"
        },
        {
          "id": "hotel-discounts-packages",
          "label": "Discounts & Stay Packages",
          "path": "/hotel/discounts-packages",
          "description": "Breakfast-inclusive plans, honeymoon & corporate deals"
        }
      ]
    },
    {
      "id": "billing-backoffice",
      "label": "Finance & Accounts",
      "description": "Guest folios, checkout bills, payouts & expenses",
      "items": [
        {
          "id": "finance-guest-bills",
          "label": "Guest Bills & Folios",
          "path": "/hotel/finance/guest-bills",
          "description": "Settle room folios, add food/laundry charges & receipts"
        },
        {
          "id": "finance-refunds-damage",
          "label": "Refunds, No-Shows & Damage",
          "path": "/hotel/finance/refunds-damage",
          "description": "Security deposit refunds, cancellations & damage claims"
        },
        {
          "id": "hotel-payouts",
          "label": "Payouts & Settlement Ledger",
          "path": "/hotel/payouts",
          "description": "Online booking settlements, gateway & commission ledger"
        },
        {
          "id": "hotel-expenses",
          "label": "Property Expenses",
          "path": "/hotel/operations/expenses",
          "description": "Track housekeeping supplies, utility & vendor expenses"
        }
      ]
    },
    {
      "id": "hotel-loyalty",
      "label": "VIP Loyalty & Offers",
      "description": "Reward repeat guests with VIP tiers, perks & promo codes",
      "items": [
        {
          "id": "customers-loyalty",
          "label": "VIP Guests & Points Ledger",
          "path": "/customers/loyalty",
          "description": "Repeat stay members, tier upgrades & point balances"
        },
        {
          "id": "loyalty-settings",
          "label": "Loyalty Program Rules",
          "path": "/loyalty/settings",
          "description": "Configure stay points accrual & complimentary upgrades"
        },
        {
          "id": "loyalty-rewards",
          "label": "Rewards & Stay Perks",
          "path": "/loyalty/rewards",
          "description": "Late check-out, spa vouchers & redeemable room perks"
        },
        {
          "id": "loyalty-coupons",
          "label": "Offers & Promo Coupons",
          "path": "/loyalty/coupons",
          "description": "Direct booking discount codes & seasonal promos"
        },
        {
          "id": "hotel-promotions",
          "label": "Hotel Campaigns & Deals",
          "path": "/hotel/promotions",
          "description": "Early-bird, last-minute & long-stay rate promotions"
        },
        {
          "id": "loyalty-checkins",
          "label": "Reception QR Check-in Poster",
          "path": "/loyalty/checkins",
          "description": "Printable front-desk QR standee for guest loyalty points"
        },
        {
          "id": "hotel-reviews",
          "label": "Guest Reviews & Feedback",
          "path": "/hotel/reviews",
          "description": "Respond to verified stay reviews & rating breakdown"
        }
      ]
    },
    {
      "id": "hotel-staff-payroll",
      "label": "Staff & Payroll",
      "description": "Team directory, attendance, payroll & staff access",
      "items": [
        {
          "id": "hotel-staff-add",
          "label": "Add Staff",
          "path": "/hotel/staff/new",
          "description": "Register employee details, role & monthly salary"
        },
        {
          "id": "hotel-staff-all",
          "label": "All Staff Directory",
          "path": "/hotel/staff",
          "description": "Manage your team and employee records"
        },
        {
          "id": "hotel-staff-attendance",
          "label": "Staff Attendance Calendar",
          "path": "/hotel/staff/attendance",
          "description": "Mark daily attendance, leave & weekly off"
        },
        {
          "id": "hotel-staff-salary",
          "label": "Staff Salary & Payslips",
          "path": "/hotel/staff/salary",
          "description": "Monthly salary, deductions, payouts & payslips"
        },
        {
          "id": "create-staff-panel",
          "label": "Staff Login Panels",
          "path": "/settings/staff-panels",
          "description": "Create staff logins with selected feature access"
        }
      ]
    },
    {
      "id": "discovery-explore",
      "label": "Discovery & Storefront",
      "description": "Manage your public hotel storefront, gallery & city pulse",
      "items": [
        {
          "id": "lane-map-global",
          "label": "Lane Map™ Explorer",
          "path": "/hotel/lane-map",
          "description": "View live neighbourhood map & hotel discovery pin"
        },
        {
          "id": "lane-vibe",
          "label": "Lane Vibe™ & Reviews",
          "path": "/hotel/lane-vibe",
          "description": "Guest ratings, stay ambience & reputation pulse"
        },
        {
          "id": "lane-chat",
          "label": "Lane Chat™ & Guest Inbox",
          "path": "/hotel/inbox",
          "description": "Direct guest messages, pre-arrival queries & broadcasts"
        }
      ]
    }
  ]
} as const;
