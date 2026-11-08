/**
 * salonLoyaltyService.js
 * Comprehensive LocalStorage-backed Loyalty & VIP Rewards Management for Salon Panel.
 */

const STORAGE_KEYS = {
  SETTINGS: 'dlv_salon_loyalty_settings',
  TIERS: 'dlv_salon_loyalty_tiers',
  MEMBERS: 'dlv_salon_loyalty_members',
  COUPONS: 'dlv_salon_loyalty_coupons',
  TRANSACTIONS: 'dlv_salon_loyalty_transactions'
};

const DEFAULT_SETTINGS = {
  programName: 'Glamour VIP Salon Rewards',
  pointsPer100: 10, // 10 points for every ₹100 spent
  redemptionValue: 1.0, // 1 point = ₹1
  minRedeemPoints: 100, // min 100 points to start redeeming
  maxRedeemPercent: 50, // max 50% of bill can be covered by points
  pointsValidityDays: 365,
  welcomeBonusPoints: 50,
  enableAutoPointsOnPayment: true
};

const DEFAULT_TIERS = [
  {
    id: 'tier-silver',
    name: 'Silver Classic',
    minPoints: 0,
    multiplier: 1.0,
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-300',
    gradient: 'from-slate-400 to-slate-600',
    perks: 'Standard point accrual (10 pts per ₹100), digital appointment reminders, birthday surprise gift.'
  },
  {
    id: 'tier-gold',
    name: 'Gold Glamour',
    minPoints: 2500,
    multiplier: 1.25,
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    gradient: 'from-amber-400 to-yellow-600',
    perks: '1.25x points multiplier, 10% off on all hair spa & facial treatments, complimentary hair wash on haircut.'
  },
  {
    id: 'tier-platinum',
    name: 'Platinum Royalty',
    minPoints: 8000,
    multiplier: 1.5,
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    gradient: 'from-purple-600 to-rose-600',
    perks: '1.5x points multiplier, 15% flat discount on all services, zero waiting VIP chair priority, free scalp massage.'
  }
];

const DEFAULT_MEMBERS = [
  {
    id: 'mem-101',
    customerName: 'Aarav Sharma',
    phone: '9876543210',
    email: 'aarav.sharma@example.com',
    tier: 'Gold Glamour',
    tierId: 'tier-gold',
    pointsBalance: 3200,
    lifetimeEarned: 4500,
    lifetimeRedeemed: 1300,
    totalVisits: 14,
    totalSpend: 34500,
    joinedDate: '2026-02-15',
    lastVisitDate: '2026-11-07'
  },
  {
    id: 'mem-102',
    customerName: 'Priya Mukherjee',
    phone: '9812345678',
    email: 'priya.m@example.com',
    tier: 'Platinum Royalty',
    tierId: 'tier-platinum',
    pointsBalance: 9850,
    lifetimeEarned: 14200,
    lifetimeRedeemed: 4350,
    totalVisits: 28,
    totalSpend: 89000,
    joinedDate: '2025-11-10',
    lastVisitDate: '2026-11-07'
  },
  {
    id: 'mem-103',
    customerName: 'Ananya Verma',
    phone: '9765432109',
    email: 'ananya.v@example.com',
    tier: 'Silver Classic',
    tierId: 'tier-silver',
    pointsBalance: 650,
    lifetimeEarned: 650,
    lifetimeRedeemed: 0,
    totalVisits: 3,
    totalSpend: 6200,
    joinedDate: '2026-09-01',
    lastVisitDate: '2026-11-05'
  },
  {
    id: 'mem-104',
    customerName: 'Rohan Deshmukh',
    phone: '9923456781',
    email: 'rohan.d@example.com',
    tier: 'Silver Classic',
    tierId: 'tier-silver',
    pointsBalance: 1450,
    lifetimeEarned: 1450,
    lifetimeRedeemed: 0,
    totalVisits: 5,
    totalSpend: 13800,
    joinedDate: '2026-06-20',
    lastVisitDate: '2026-11-04'
  },
  {
    id: 'mem-105',
    customerName: 'Sneha Patel',
    phone: '9845123456',
    email: 'sneha.p@example.com',
    tier: 'Gold Glamour',
    tierId: 'tier-gold',
    pointsBalance: 4120,
    lifetimeEarned: 5600,
    lifetimeRedeemed: 1480,
    totalVisits: 18,
    totalSpend: 42000,
    joinedDate: '2026-01-18',
    lastVisitDate: '2026-11-07'
  },
  {
    id: 'mem-106',
    customerName: 'Kabir Malhotra',
    phone: '9833445566',
    email: 'kabir.m@example.com',
    tier: 'Silver Classic',
    tierId: 'tier-silver',
    pointsBalance: 820,
    lifetimeEarned: 820,
    lifetimeRedeemed: 0,
    totalVisits: 4,
    totalSpend: 7800,
    joinedDate: '2026-08-12',
    lastVisitDate: '2026-11-06'
  }
];

const DEFAULT_COUPONS = [
  {
    id: 'cpn-1',
    code: 'GLAMOUR20',
    discountType: 'PERCENT', // PERCENT or FIXED
    discountValue: 20,
    minSpend: 999,
    maxDiscount: 500,
    validTill: '2026-12-31',
    status: 'ACTIVE',
    usedCount: 42,
    description: 'Flat 20% off on all Premium Hair Spa, Facials & Salon Combos above ₹999.'
  },
  {
    id: 'cpn-2',
    code: 'HAIRCUT99',
    discountType: 'FIXED',
    discountValue: 99,
    minSpend: 399,
    maxDiscount: 99,
    validTill: '2026-11-30',
    status: 'ACTIVE',
    usedCount: 88,
    description: 'Flat ₹99 instant discount on Men & Women Designer Haircut & Grooming.'
  },
  {
    id: 'cpn-3',
    code: 'BRIDAL1500',
    discountType: 'FIXED',
    discountValue: 1500,
    minSpend: 6000,
    maxDiscount: 1500,
    validTill: '2027-03-31',
    status: 'ACTIVE',
    usedCount: 15,
    description: 'Special ₹1,500 privilege voucher on Bridal & Party Hair-Makeup packages.'
  },
  {
    id: 'cpn-4',
    code: 'FESTIVE15',
    discountType: 'PERCENT',
    discountValue: 15,
    minSpend: 1499,
    maxDiscount: 350,
    validTill: '2026-12-15',
    status: 'ACTIVE',
    usedCount: 63,
    description: 'Festive season 15% discount for families and couples grooming.'
  }
];

const DEFAULT_TRANSACTIONS = [
  {
    id: 'tx-1001',
    memberId: 'mem-101',
    customerName: 'Aarav Sharma',
    phone: '9876543210',
    type: 'EARNED', // EARNED | REDEEMED | BONUS
    points: 40,
    orderAmount: 399,
    bookingNumber: 'SLN-BK-1001',
    description: 'Points earned for Signature Haircut & Beard Grooming',
    date: '2026-11-07 11:45 AM'
  },
  {
    id: 'tx-1002',
    memberId: 'mem-102',
    customerName: 'Priya Mukherjee',
    phone: '9812345678',
    type: 'EARNED',
    points: 150,
    orderAmount: 999,
    bookingNumber: 'SLN-BK-1002',
    description: '1.5x VIP Royalty Points for Keratin Smooth Hair Spa',
    date: '2026-11-07 10:15 AM'
  },
  {
    id: 'tx-1003',
    memberId: 'mem-101',
    customerName: 'Aarav Sharma',
    phone: '9876543210',
    type: 'REDEEMED',
    points: -200,
    orderAmount: 850,
    bookingNumber: 'SLN-BK-995',
    description: 'Redeemed 200 points for ₹200 discount on Grooming package',
    date: '2026-10-25 04:30 PM'
  },
  {
    id: 'tx-1004',
    memberId: 'mem-105',
    customerName: 'Sneha Patel',
    phone: '9845123456',
    type: 'EARNED',
    points: 75,
    orderAmount: 599,
    bookingNumber: 'SLN-BK-1005',
    description: '1.25x Gold Points for Luxury Spa Pedicure',
    date: '2026-11-07 01:45 PM'
  }
];

export const salonLoyaltyService = {
  // Settings
  getSettings() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(newSettings) {
    try {
      const updated = { ...this.getSettings(), ...newSettings };
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
      return updated;
    } catch (err) {
      console.error('Failed to save salon loyalty settings:', err);
      return newSettings;
    }
  },

  // Tiers
  getTiers() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TIERS);
      return data ? JSON.parse(data) : DEFAULT_TIERS;
    } catch {
      return DEFAULT_TIERS;
    }
  },

  saveTiers(tiers) {
    try {
      localStorage.setItem(STORAGE_KEYS.TIERS, JSON.stringify(tiers));
      return tiers;
    } catch (err) {
      console.error('Failed to save tiers:', err);
      return tiers;
    }
  },

  // Members
  getMembers() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      return data ? JSON.parse(data) : DEFAULT_MEMBERS;
    } catch {
      return DEFAULT_MEMBERS;
    }
  },

  getMemberById(id) {
    const members = this.getMembers();
    return members.find((m) => m.id === id || m.phone === id) || null;
  },

  saveMember(memberData) {
    const members = this.getMembers();
    let updated;
    if (memberData.id) {
      updated = members.map((m) => (m.id === memberData.id ? { ...m, ...memberData } : m));
    } else {
      const newMember = {
        ...memberData,
        id: `mem-${Date.now()}`,
        pointsBalance: parseInt(memberData.pointsBalance, 10) || 50,
        lifetimeEarned: parseInt(memberData.pointsBalance, 10) || 50,
        lifetimeRedeemed: 0,
        totalVisits: 1,
        totalSpend: parseFloat(memberData.totalSpend) || 0,
        joinedDate: new Date().toISOString().split('T')[0],
        lastVisitDate: new Date().toISOString().split('T')[0]
      };
      updated = [newMember, ...members];
    }
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(updated));
    return updated;
  },

  // Issue Points
  issuePoints({ memberId, phone, points, reason, bookingNumber = null, orderAmount = 0 }) {
    const members = this.getMembers();
    const targetIdx = members.findIndex((m) => m.id === memberId || m.phone === phone);

    const pts = Math.max(1, parseInt(points, 10) || 0);

    let updatedMember = null;
    if (targetIdx !== -1) {
      const current = members[targetIdx];
      const newBalance = current.pointsBalance + pts;
      const newLifetime = current.lifetimeEarned + pts;
      const newSpend = current.totalSpend + (parseFloat(orderAmount) || 0);
      const newVisits = current.totalVisits + 1;

      // Check Tier upgrade
      const tiers = this.getTiers();
      let assignedTier = current.tier;
      let assignedTierId = current.tierId;
      if (newLifetime >= 8000) {
        assignedTier = 'Platinum Royalty';
        assignedTierId = 'tier-platinum';
      } else if (newLifetime >= 2500) {
        assignedTier = 'Gold Glamour';
        assignedTierId = 'tier-gold';
      }

      updatedMember = {
        ...current,
        pointsBalance: newBalance,
        lifetimeEarned: newLifetime,
        totalSpend: newSpend,
        totalVisits: newVisits,
        tier: assignedTier,
        tierId: assignedTierId,
        lastVisitDate: new Date().toISOString().split('T')[0]
      };
      members[targetIdx] = updatedMember;
    } else {
      // Create new member on the fly if walk-in
      updatedMember = {
        id: `mem-${Date.now()}`,
        customerName: reason.includes('Walk-in') ? 'Walk-in Member' : 'Loyalty Member',
        phone: phone || '9999999999',
        tier: 'Silver Classic',
        tierId: 'tier-silver',
        pointsBalance: pts,
        lifetimeEarned: pts,
        lifetimeRedeemed: 0,
        totalVisits: 1,
        totalSpend: parseFloat(orderAmount) || 0,
        joinedDate: new Date().toISOString().split('T')[0],
        lastVisitDate: new Date().toISOString().split('T')[0]
      };
      members.unshift(updatedMember);
    }

    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));

    // Record Transaction
    this.addTransaction({
      memberId: updatedMember.id,
      customerName: updatedMember.customerName,
      phone: updatedMember.phone,
      type: 'EARNED',
      points: pts,
      orderAmount: parseFloat(orderAmount) || 0,
      bookingNumber,
      description: reason || `Manual points issue (${pts} pts)`
    });

    return updatedMember;
  },

  // Redeem Points
  redeemPoints({ memberId, points, orderAmount = 0, bookingNumber = null }) {
    const members = this.getMembers();
    const targetIdx = members.findIndex((m) => m.id === memberId);
    if (targetIdx === -1) {
      throw new Error('Member not found.');
    }

    const current = members[targetIdx];
    const pts = Math.abs(parseInt(points, 10) || 0);

    if (current.pointsBalance < pts) {
      throw new Error(`Insufficient points balance! Available: ${current.pointsBalance} pts.`);
    }

    const updatedMember = {
      ...current,
      pointsBalance: current.pointsBalance - pts,
      lifetimeRedeemed: current.lifetimeRedeemed + pts,
      lastVisitDate: new Date().toISOString().split('T')[0]
    };
    members[targetIdx] = updatedMember;
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));

    // Calculate discount
    const settings = this.getSettings();
    const discountAmount = pts * (settings.redemptionValue || 1.0);

    // Record Transaction
    this.addTransaction({
      memberId: updatedMember.id,
      customerName: updatedMember.customerName,
      phone: updatedMember.phone,
      type: 'REDEEMED',
      points: -pts,
      orderAmount: parseFloat(orderAmount) || 0,
      bookingNumber,
      description: `Redeemed ${pts} pts for ₹${discountAmount.toFixed(0)} discount`
    });

    return { updatedMember, discountAmount };
  },

  // Transactions
  getTransactions() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      return data ? JSON.parse(data) : DEFAULT_TRANSACTIONS;
    } catch {
      return DEFAULT_TRANSACTIONS;
    }
  },

  addTransaction(txData) {
    const txs = this.getTransactions();
    const now = new Date();
    const formattedDate = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const newTx = {
      id: `tx-${Date.now()}`,
      date: formattedDate,
      ...txData
    };
    txs.unshift(newTx);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs));
    return newTx;
  },

  // Coupons
  getCoupons() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.COUPONS);
      return data ? JSON.parse(data) : DEFAULT_COUPONS;
    } catch {
      return DEFAULT_COUPONS;
    }
  },

  createCoupon(couponData) {
    const coupons = this.getCoupons();
    const code = (couponData.code || '').trim().toUpperCase();

    if (coupons.some((c) => c.code === code)) {
      throw new Error(`Coupon code "${code}" already exists!`);
    }

    const newCpn = {
      id: `cpn-${Date.now()}`,
      code,
      discountType: couponData.discountType || 'PERCENT',
      discountValue: parseFloat(couponData.discountValue) || 10,
      minSpend: parseFloat(couponData.minSpend) || 0,
      maxDiscount: parseFloat(couponData.maxDiscount) || 500,
      validTill: couponData.validTill || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'ACTIVE',
      usedCount: 0,
      description: couponData.description || 'Special salon discount coupon.'
    };
    coupons.unshift(newCpn);
    localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(coupons));
    return newCpn;
  },

  toggleCouponStatus(couponId) {
    const coupons = this.getCoupons();
    const updated = coupons.map((c) => (c.id === couponId ? { ...c, status: c.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE' } : c));
    localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(updated));
    return updated;
  },

  deleteCoupon(couponId) {
    const coupons = this.getCoupons();
    const updated = coupons.filter((c) => c.id !== couponId);
    localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(updated));
    return updated;
  },

  // Summary Metrics
  getLoyaltySummaryStats() {
    const members = this.getMembers();
    const coupons = this.getCoupons();

    const totalMembers = members.length;
    const totalPointsEarned = members.reduce((sum, m) => sum + (m.lifetimeEarned || 0), 0);
    const totalPointsRedeemed = members.reduce((sum, m) => sum + (m.lifetimeRedeemed || 0), 0);
    const totalActiveCoupons = coupons.filter((c) => c.status === 'ACTIVE').length;
    const platinumCount = members.filter((m) => m.tierId === 'tier-platinum').length;
    const goldCount = members.filter((m) => m.tierId === 'tier-gold').length;

    return {
      totalMembers,
      totalPointsEarned,
      totalPointsRedeemed,
      totalActiveCoupons,
      platinumCount,
      goldCount
    };
  }
};

