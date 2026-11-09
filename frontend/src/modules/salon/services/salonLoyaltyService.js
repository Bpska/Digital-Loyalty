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

const DEFAULT_MEMBERS = [];
const DEFAULT_COUPONS = [];
const DEFAULT_TRANSACTIONS = [];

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
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async fetchLiveMembers() {
    try {
      const res = await fetch('http://localhost:4000/api/v1/business/salon/loyalty/members');
      if (res.ok) {
        const live = await res.json();
        if (Array.isArray(live)) {
          localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(live));
          return live;
        }
      }
    } catch (_) {}
    return this.getMembers();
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

      try {
        fetch('http://localhost:4000/api/v1/business/salon/loyalty/members', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: newMember.customerName,
            phone: newMember.phone,
            email: newMember.email,
            tier: newMember.tier,
            pointsBalance: newMember.pointsBalance,
          }),
        }).catch(() => {});
      } catch (_) {}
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
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async fetchLiveCoupons() {
    try {
      const res = await fetch('http://localhost:4000/api/v1/business/salon/loyalty/coupons');
      if (res.ok) {
        const live = await res.json();
        if (Array.isArray(live)) {
          localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(live));
          return live;
        }
      }
    } catch (_) {}
    return this.getCoupons();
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

    try {
      fetch('http://localhost:4000/api/v1/business/salon/loyalty/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newCpn.code,
          discountType: newCpn.discountType,
          discountValue: newCpn.discountValue,
          minSpend: newCpn.minSpend,
          maxDiscount: newCpn.maxDiscount,
          validTill: newCpn.validTill,
          description: newCpn.description,
        }),
      }).catch(() => {});
    } catch (_) {}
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

