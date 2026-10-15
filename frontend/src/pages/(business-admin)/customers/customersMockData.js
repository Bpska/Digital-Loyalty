// Centralized Mock Data & Reactive State for KLYRO Customers & Loyalty Engine (Batch 5)

export const INITIAL_CUSTOMERS = [
  {
    id: 'CUST-7821',
    name: 'Rahul Patnaik',
    initials: 'RP',
    phone: '+91 94370 12384',
    email: 'rahul.patnaik@odishatech.in',
    city: 'Bhubaneswar / Puri',
    joinedDate: '12 Jan 2023',
    tenure: '3 yrs 9 mos',
    verified: true,
    tier: 'Gold',
    tierCode: 'gold',
    pointsBalance: 4850,
    lifetimeSpend: 142850,
    visitsCount: 38,
    avgOrderValue: 3759,
    lastVisitDate: 'Today, 14:15 IST',
    lastLocation: 'Kalinga Residency • Room 302',
    primaryUnit: 'Hotel & Rooftop Resto',
    status: 'ACTIVE',
    tags: ['VIP Gold', 'Corporate Frequent', 'Vegetarian'],
    preferredRoom: 'Room 302 / 207 (Oceanfront Balcony)',
    dietaryNotes: 'Strictly Pure Vegetarian • Jain friendly during festivals',
    recentTransactions: [
      {
        id: 'TXN-9021',
        date: 'Today, 09 Oct 2026',
        outlet: 'Kalinga Residency — Marine Drive',
        billNo: '#HTL-9402',
        amount: 8794,
        pointsEarned: 879,
        pointsRedeemed: 0,
        status: 'PAID'
      },
      {
        id: 'TXN-8842',
        date: '28 Sep 2026',
        outlet: 'Spice Route Rooftop Resto',
        billNo: '#POS-11942',
        amount: 3420,
        pointsEarned: 342,
        pointsRedeemed: 500,
        status: 'PAID'
      },
      {
        id: 'TXN-8610',
        date: '14 Sep 2026',
        outlet: 'Sanjeevani Clinic & MedStore',
        billNo: '#RX-44810',
        amount: 1250,
        pointsEarned: 125,
        pointsRedeemed: 0,
        status: 'PAID'
      },
      {
        id: 'TXN-8319',
        date: '02 Aug 2026',
        outlet: 'Kalinga Residency — Ocean Suite',
        billNo: '#HTL-8911',
        amount: 19500,
        pointsEarned: 1950,
        pointsRedeemed: 1000,
        status: 'PAID'
      }
    ],
    vouchers: [
      {
        code: 'GOLD-DINE-25',
        title: '25% Off Rooftop Candlelight Dinner',
        validTill: '31 Oct 2026',
        status: 'ACTIVE'
      },
      {
        code: 'SUITE-UPGRADE-FREE',
        title: 'Complimentary Sea View Suite Upgrade',
        validTill: '15 Nov 2026',
        status: 'ACTIVE'
      }
    ]
  },
  {
    id: 'KLY-8821',
    name: 'Ananya Sahoo',
    initials: 'AS',
    phone: '+91 98765 43210',
    email: 'ananya.sahoo@orissabiz.in',
    city: 'Puri, Odisha',
    joinedDate: '15 Mar 2025',
    tenure: '1 yr 7 mos',
    verified: true,
    tier: 'Gold',
    tierCode: 'gold',
    pointsBalance: 680,
    lifetimeSpend: 48200,
    visitsCount: 18,
    avgOrderValue: 2670,
    lastVisitDate: 'Thu, 9 Oct 2026, 13:24 IST',
    lastLocation: 'Spice Route Resto • Table T4',
    primaryUnit: 'Spice Route Resto',
    status: 'ACTIVE',
    tags: ['High Frequency', 'Family Diner'],
    preferredRoom: 'Deluxe Courtyard',
    dietaryNotes: 'Seafood lover • Prefers mild spice',
    recentTransactions: [
      {
        id: 'TXN-9019',
        date: 'Today, 09 Oct 2026',
        outlet: 'Spice Route Rooftop Resto',
        billNo: '#POS-12001',
        amount: 2840,
        pointsEarned: 284,
        pointsRedeemed: 0,
        status: 'PAID'
      },
      {
        id: 'TXN-8740',
        date: '22 Sep 2026',
        outlet: 'Spice Route Rooftop Resto',
        billNo: '#POS-11812',
        amount: 3100,
        pointsEarned: 310,
        pointsRedeemed: 200,
        status: 'PAID'
      }
    ],
    vouchers: [
      {
        code: 'FLAT10-RESTO',
        title: '₹200 Off Food Bill over ₹1,500',
        validTill: '20 Oct 2026',
        status: 'ACTIVE'
      }
    ]
  },
  {
    id: 'CUST-3901',
    name: 'Vikramaditya Singhania',
    initials: 'VS',
    phone: '+91 98110 55420',
    email: 'vikram.singhania@apexcapital.in',
    city: 'Kolkata, West Bengal',
    joinedDate: '05 May 2024',
    tenure: '2 yrs 5 mos',
    verified: true,
    tier: 'Platinum',
    tierCode: 'platinum',
    pointsBalance: 12400,
    lifetimeSpend: 284500,
    visitsCount: 42,
    avgOrderValue: 6773,
    lastVisitDate: 'Yesterday, 19:10 IST',
    lastLocation: 'Kalinga Residency • Penthouse 307',
    primaryUnit: 'Hotel PMS & Suites',
    status: 'ACTIVE',
    tags: ['Platinum VIP', 'High Spender', 'Airport Transfer'],
    preferredRoom: 'Royal Penthouse 307',
    dietaryNotes: 'High-protein diet • Espresso preference in morning',
    recentTransactions: [
      {
        id: 'TXN-8990',
        date: '08 Oct 2026',
        outlet: 'Kalinga Residency — Royal Penthouse',
        billNo: '#HTL-9418',
        amount: 32500,
        pointsEarned: 3250,
        pointsRedeemed: 0,
        status: 'PAID'
      }
    ],
    vouchers: [
      {
        code: 'PLAT-CHAUFFEUR',
        title: 'Free Chauffeur Airport Pick-up (BBI)',
        validTill: '31 Dec 2026',
        status: 'ACTIVE'
      }
    ]
  },
  {
    id: 'CUST-5512',
    name: 'Debashish Panda',
    initials: 'DP',
    phone: '+91 97760 88219',
    email: 'debashish.panda@odishagov.in',
    city: 'Cuttack, Odisha',
    joinedDate: '10 Feb 2025',
    tenure: '1 yr 8 mos',
    verified: true,
    tier: 'Silver',
    tierCode: 'silver',
    pointsBalance: 1820,
    lifetimeSpend: 26400,
    visitsCount: 14,
    avgOrderValue: 1885,
    lastVisitDate: '07 Oct 2026, 11:45 IST',
    lastLocation: 'Sanjeevani Clinic Pharmacy',
    primaryUnit: 'Sanjeevani Pharmacy',
    status: 'ACTIVE',
    tags: ['Pharmacy Recurring', 'Senior Citizen'],
    preferredRoom: 'Deluxe Room Ground Floor',
    dietaryNotes: 'Low sodium / diabetic friendly',
    recentTransactions: [
      {
        id: 'TXN-8812',
        date: '07 Oct 2026',
        outlet: 'Sanjeevani Clinic & MedStore',
        billNo: '#RX-44912',
        amount: 2150,
        pointsEarned: 215,
        pointsRedeemed: 150,
        status: 'PAID'
      }
    ],
    vouchers: []
  },
  {
    id: 'CUST-1049',
    name: 'Sunita Behera',
    initials: 'SB',
    phone: '+91 94399 22001',
    email: 'sunita.behera@utkaluni.edu',
    city: 'Bhubaneswar, Odisha',
    joinedDate: '20 Aug 2026',
    tenure: '2 mos',
    verified: true,
    tier: 'Bronze',
    tierCode: 'bronze',
    pointsBalance: 420,
    lifetimeSpend: 7650,
    visitsCount: 4,
    avgOrderValue: 1912,
    lastVisitDate: '06 Oct 2026, 20:30 IST',
    lastLocation: 'Spice Route Rooftop Resto',
    primaryUnit: 'Spice Route Resto',
    status: 'ACTIVE',
    tags: ['New Member', 'Student Offer'],
    preferredRoom: 'Superior Executive',
    dietaryNotes: 'Jain food preference',
    recentTransactions: [
      {
        id: 'TXN-8710',
        date: '06 Oct 2026',
        outlet: 'Spice Route Rooftop Resto',
        billNo: '#POS-11750',
        amount: 1840,
        pointsEarned: 184,
        pointsRedeemed: 0,
        status: 'PAID'
      }
    ],
    vouchers: []
  },
  {
    id: 'CUST-6120',
    name: 'Alok Choudhury',
    initials: 'AC',
    phone: '+91 93370 77123',
    email: 'alok.choudhury@gmail.com',
    city: 'Rourkela, Odisha',
    joinedDate: '18 Nov 2024',
    tenure: '1 yr 11 mos',
    verified: true,
    tier: 'Silver',
    tierCode: 'silver',
    pointsBalance: 2450,
    lifetimeSpend: 38900,
    visitsCount: 16,
    avgOrderValue: 2431,
    lastVisitDate: '05 Oct 2026, 17:15 IST',
    lastLocation: 'Kalinga Residency • Room 202',
    primaryUnit: 'Hotel PMS & Suites',
    status: 'ACTIVE',
    tags: ['Weekend Getaway', 'Direct Booking'],
    preferredRoom: 'Deluxe Room 202',
    dietaryNotes: 'Non-veg seafood enthusiast',
    recentTransactions: [],
    vouchers: []
  }
];

export const INITIAL_LOYALTY_TIERS = [
  {
    id: 'tier_bronze',
    name: 'Bronze Base',
    color: 'amber',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    minSpend: 0,
    pointsRate: '10 pts per ₹100 spent (1x)',
    multiplier: 1.0,
    activeMembers: 840,
    perks: ['Digital Stamp Card enrollment', 'Birthday bonus 200 pts', 'Standard receipt dispatch']
  },
  {
    id: 'tier_silver',
    name: 'Silver Explorer',
    color: 'slate',
    badgeClass: 'bg-slate-200 text-slate-800 border-slate-300',
    minSpend: 15000,
    pointsRate: '12 pts per ₹100 spent (1.2x)',
    multiplier: 1.2,
    activeMembers: 520,
    perks: ['Priority table seating', '10% discount on hotel food service', 'Extended 60-day point validity']
  },
  {
    id: 'tier_gold',
    name: 'Gold Elite VIP',
    color: 'yellow',
    badgeClass: 'bg-yellow-100 text-yellow-900 border-yellow-400 font-bold',
    minSpend: 50000,
    pointsRate: '15 pts per ₹100 spent (1.5x)',
    multiplier: 1.5,
    activeMembers: 340,
    perks: ['Guaranteed early check-in (12:00 PM)', 'Complimentary rooftop dessert', 'Dedicated front-desk fast lane']
  },
  {
    id: 'tier_platinum',
    name: 'Platinum Chairman VIP',
    color: 'teal',
    badgeClass: 'bg-teal-100 text-teal-900 border-teal-400 font-black',
    minSpend: 150000,
    pointsRate: '20 pts per ₹100 spent (2x)',
    multiplier: 2.0,
    activeMembers: 142,
    perks: ['Free Suite upgrade upon availability', 'Complimentary BBI airport transfer', 'Personal concierge line', 'Zero points expiration']
  }
];

export const INITIAL_PROGRAM_RULES = {
  currencyRate: 10, // ₹100 = 10 pts
  minBillAmount: 100,
  redemptionValue: 0.25, // 1 pt = ₹0.25
  maxRedemptionPerBillPercent: 50, // max 50% of bill payable via points
  stampsPerVisitThreshold: 500, // min ₹500 bill to earn 1 stamp
  totalStampsForReward: 6,
  stampRewardDescription: 'Free Chef Signature Starter or ₹400 Off Hotel Tariff',
  stampCooldownHours: 4,
  geofenceRadiusMeters: 150,
  expiryMonths: 12,
  allowMultiUnitAccrual: true
};

export const INITIAL_CAMPAIGNS = [
  {
    id: 'CMP-2026-08',
    title: 'Diwali Beach Festival — Early Stay & Dine Discount',
    channel: 'WhatsApp Cloud API',
    channelBadge: 'bg-emerald-100 text-emerald-800',
    audience: 'VIP Gold & Platinum Members (482 Guests)',
    status: 'ACTIVE',
    sentCount: 482,
    deliveredCount: 476,
    openRate: '92.4%',
    conversionsCount: 78,
    attributedRevenue: 284200,
    scheduledDate: 'Sent Yesterday, 11:00 IST',
    previewText: 'Hello {{name}}! Celebrate Diwali with ocean breeze at Kalinga Residency. Enjoy 25% off oceanfront suites + complimentary breakfast.'
  },
  {
    id: 'CMP-2026-07',
    title: 'Weekend Seafood Feast — 200 Bonus Loyalty Points',
    channel: 'WhatsApp Cloud API',
    channelBadge: 'bg-emerald-100 text-emerald-800',
    audience: 'All Foodie Segment / Dine-in Frequent (850 Guests)',
    status: 'COMPLETED',
    sentCount: 850,
    deliveredCount: 841,
    openRate: '88.1%',
    conversionsCount: 142,
    attributedRevenue: 145600,
    scheduledDate: 'Sent 04 Oct 2026, 17:30 IST',
    previewText: 'Fresh catch from Puri harbor! Visit Spice Route this Saturday or Sunday and earn 200 double bonus reward points on bills above ₹1,200.'
  },
  {
    id: 'CMP-2026-06',
    title: 'Sanjeevani Health & Wellness Checkup Alert',
    channel: 'SMS Broadcast (DLT Registered)',
    channelBadge: 'bg-blue-100 text-blue-800',
    audience: 'Clinic & Pharmacy Registered (620 Patients)',
    status: 'COMPLETED',
    sentCount: 620,
    deliveredCount: 605,
    openRate: '74.2%',
    conversionsCount: 88,
    attributedRevenue: 54400,
    scheduledDate: 'Sent 28 Sep 2026, 09:15 IST',
    previewText: 'Sanjeevani Clinic: Monthly diabetic & BP health screening camp this Sunday. Avail 15% flat off on diagnostic panels.'
  }
];
