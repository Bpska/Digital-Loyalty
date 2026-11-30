"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerService = void 0;
/* eslint-disable @typescript-eslint/explicit-function-return-type */
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const client_1 = require("@prisma/client");
const argon2 = __importStar(require("argon2"));
const rxjs_1 = require("rxjs");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const prisma_service_1 = require("../../database/prisma.service");
const redis_cache_service_1 = require("../../infrastructure/redis/redis-cache.service");
const push_notification_service_1 = require("../../infrastructure/push/push-notification.service");
const coupon_rules_1 = require("../phase7/coupon.rules");
const loyalty_analytics_1 = require("../phase7/loyalty.analytics");
let CustomerService = class CustomerService {
    prisma;
    cache;
    push;
    customVibeReviews = [];
    laneChatStore = new Map();
    chatEvents$ = new rxjs_1.Subject();
    constructor(prisma, cache, push) {
        this.prisma = prisma;
        this.cache = cache;
        this.push = push;
    }
    async onModuleInit() {
        try {
            await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS kirana_orders (
          id VARCHAR(64) PRIMARY KEY,
          order_number VARCHAR(64) NOT NULL,
          business_id VARCHAR(64) NOT NULL,
          business_name VARCHAR(128),
          customer_name VARCHAR(128) NOT NULL,
          customer_phone VARCHAR(32) NOT NULL,
          customer_address TEXT,
          items JSONB NOT NULL,
          total_items INT NOT NULL,
          total_amount NUMERIC(10, 2) NOT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
          payment_method VARCHAR(32) DEFAULT 'CASH',
          payment_status VARCHAR(32) DEFAULT 'PENDING',
          notes TEXT,
          bill_id VARCHAR(64),
          bill_number VARCHAR(64),
          billed_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
      `);
            await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_kirana_orders_biz ON kirana_orders(business_id)
      `);
            await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_kirana_orders_created ON kirana_orders(created_at DESC)
      `);
            await this.prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_kirana_orders_phone ON kirana_orders(customer_phone)
      `);
            await this.prisma.$executeRawUnsafe(`
        ALTER TABLE kirana_orders ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5, 2) DEFAULT 0
      `);
            await this.prisma.$executeRawUnsafe(`
        ALTER TABLE kirana_orders ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10, 2) DEFAULT 0
      `);
            await this.prisma.$executeRawUnsafe(`
        ALTER TABLE kirana_orders ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10, 2) DEFAULT 0
      `);
            console.log('kirana_orders table initialized successfully');
        }
        catch (e) {
            console.error('Failed to initialize kirana_orders table:', e);
        }
    }
    async profile(userId) {
        const user = await this.requireUser(userId);
        return this.toProfile(user);
    }
    async updateProfile(userId, dto) {
        const email = dto.email.trim().toLowerCase();
        const duplicate = await this.prisma.user.findFirst({ where: { email, id: { not: userId }, deletedAt: null }, select: { id: true } });
        if (duplicate)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Email is already in use', common_1.HttpStatus.CONFLICT);
        const user = await this.prisma.user.update({
            where: { id: userId },
            data: { name: dto.name.trim(), email },
            select: this.profileSelect(),
        });
        await this.cache.delPattern(`customer:${userId}:*`);
        return this.toProfile(user);
    }
    async uploadAvatar(userId, avatarUrl) {
        await this.requireUser(userId);
        let effectiveAvatar = avatarUrl?.trim() || `https://api.dicebear.com/7.x/initials/svg?seed=${userId}`;
        const dataMatch = /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(effectiveAvatar);
        if (dataMatch) {
            let ext = (dataMatch[1] || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (ext === 'jpeg')
                ext = 'jpg';
            if (!ext)
                ext = 'jpg';
            const dir = (0, node_path_1.join)(process.cwd(), 'uploads', 'avatars');
            if (!(0, node_fs_1.existsSync)(dir))
                (0, node_fs_1.mkdirSync)(dir, { recursive: true });
            const fileName = `${(0, uuid_1.v7)()}.${ext}`;
            (0, node_fs_1.writeFileSync)((0, node_path_1.join)(dir, fileName), Buffer.from(dataMatch[2] || '', 'base64'));
            effectiveAvatar = `/uploads/avatars/${fileName}`;
        }
        const user = await this.prisma.user.update({
            where: { id: userId },
            data: { avatarKey: effectiveAvatar },
            select: this.profileSelect(),
        });
        await this.cache.delPattern(`customer:${userId}:*`);
        return this.toProfile(user);
    }
    async changePassword(userId, dto) {
        const user = await this.prisma.user.findFirst({ where: { id: userId, deletedAt: null }, select: { passwordHash: true } });
        if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, dto.currentPassword))) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_INVALID_CREDENTIALS, 'Current password is incorrect', common_1.HttpStatus.UNAUTHORIZED);
        }
        const passwordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
        await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    }
    async deleteAccount(userId) {
        const now = new Date();
        await this.prisma.$transaction([
            this.prisma.authSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now, revokeReason: 'account_deleted' } }),
            this.prisma.user.update({ where: { id: userId }, data: { isActive: false, deletedAt: now, purgeAfter: new Date(now.getTime() + 30 * 86400000) } }),
        ]);
        await this.cache.delPattern(`customer:${userId}:*`);
    }
    async submitSupport(dto, userId) {
        const ticketId = `HL-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        return {
            accepted: true,
            ticketId,
            message: 'Support request registered successfully. Our concierge will reach you shortly.',
            createdAt: new Date().toISOString(),
        };
    }
    async getSupportFaqs() {
        return [
            {
                id: 'faq-1',
                question: 'How do I redeem my HeyLane points at checkout?',
                answer: 'You can apply HeyLane Points directly on the checkout/payment screen by enabling the "Use Points" toggle. Points can be exchanged for member passes or bill discounts across verified dining and hotel merchants.',
                category: 'Points & Passes',
            },
            {
                id: 'faq-2',
                question: "My recent restaurant order points haven't reflected yet.",
                answer: 'Points usually credit instantaneously when the bill is settled via QR or UPI. In rare cases, merchant POS reconciliation takes up to 30 minutes. If points are missing after 30 mins, submit a ticket with your bill photo.',
                category: 'Orders & Bills',
            },
            {
                id: 'faq-3',
                question: 'Can I reschedule or cancel my hotel booking?',
                answer: 'Free cancellations are supported up to 24 hours prior to standard check-in time (12:00 PM) for all verified partner stays. Go to Trips > Hotel Booking > Manage Booking to initiate a date change or full refund.',
                category: 'Hotel Stays',
            },
            {
                id: 'faq-4',
                question: 'How does the Digital Stamp Pass work?',
                answer: 'Every qualifying order above ₹150 at participating cafés and dining outlets automatically stamps 1 slot on your digital card. When you collect 5 or 10 stamps, the mystery milestone voucher unlocks instantly in your wallet.',
                category: 'Coins & Rewards',
            },
            {
                id: 'faq-5',
                question: 'What if the merchant QR scan fails at counter?',
                answer: 'If the physical QR standee does not scan, tap "Enter Merchant Code" at the bottom of the scanner screen, or request the cashier for their 4-digit terminal number to verify your visit manually.',
                category: 'Account & Security',
            },
        ];
    }
    parseLoyaltyConfig(raw) {
        const obj = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
        const rawStamp = (obj.stampCard && typeof obj.stampCard === 'object') ? obj.stampCard : null;
        const stampCard = rawStamp
            ? {
                enabled: rawStamp.enabled !== false,
                stampsRequired: Math.max(1, Number(rawStamp.stampsRequired || 6)),
                reward: typeof rawStamp.reward === 'string' ? rawStamp.reward.trim() : '',
            }
            : null;
        const rewards = Array.isArray(obj.rewards)
            ? obj.rewards
                .filter((r) => r && typeof r === 'object' && typeof r.title === 'string' && r.title.trim())
                .map((r, i) => ({
                id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `rew-${i}`,
                title: r.title.trim(),
                points: Math.max(0, Number(r.points || 0)),
                category: typeof r.category === 'string' ? r.category.trim() : 'Perk',
                desc: typeof r.desc === 'string' ? r.desc.trim() : '',
            }))
            : [];
        const coupons = (0, coupon_rules_1.activeCoupons)(obj);
        const tiers = Array.isArray(obj.tiers) ? obj.tiers : [];
        return { stampCard, rewards, coupons, tiers };
    }
    async dashboard(userId) {
        return this.cache.wrap(`customer:${userId}:dashboard:v5`, 30, async () => {
            const user = await this.requireUser(userId);
            const [loyaltyWallets, salesDocs, checkins] = await Promise.all([
                this.prisma.loyaltyWallet.findMany({
                    where: { customerId: userId },
                    orderBy: { updatedAt: 'desc' },
                    take: 50,
                    select: { id: true, businessId: true, pointsBalance: true, lifetimeEarned: true },
                }),
                this.prisma.salesDocument.findMany({
                    where: { customerId: userId, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } },
                    orderBy: { createdAt: 'desc' },
                    take: 50,
                    select: { id: true, businessId: true, createdAt: true, grandTotal: true, docNo: true },
                }),
                this.prisma.auditLog.findMany({
                    where: { actorId: userId, action: 'customer.checkin' },
                    orderBy: { createdAt: 'desc' },
                    take: 50,
                    select: { id: true, businessId: true, createdAt: true, after: true },
                }),
            ]);
            // Calculate visit count per business
            const visitsByBusiness = new Map();
            for (const s of salesDocs) {
                if (s.businessId)
                    visitsByBusiness.set(s.businessId, (visitsByBusiness.get(s.businessId) || 0) + 1);
            }
            for (const c of checkins) {
                if (c.businessId)
                    visitsByBusiness.set(c.businessId, (visitsByBusiness.get(c.businessId) || 0) + 1);
            }
            const totalVisits = salesDocs.length + checkins.length;
            // Include ALL businesses that have configured an active LoyaltyProgram
            const activePrograms = await this.prisma.loyaltyProgram.findMany({
                where: { isActive: true },
                orderBy: { updatedAt: 'desc' },
                take: 50,
            });
            const businessIds = Array.from(new Set([
                ...activePrograms.map((p) => p.businessId),
                ...loyaltyWallets.map((w) => w.businessId),
                ...salesDocs.map((s) => s.businessId).filter(Boolean),
                ...checkins.map((c) => c.businessId).filter(Boolean),
            ]));
            const businesses = businessIds.length
                ? await this.prisma.business.findMany({
                    where: { id: { in: businessIds }, status: 'ACTIVE', deletedAt: null },
                    select: { id: true, name: true, category: true },
                })
                : [];
            const businessById = new Map(businesses.map((business) => [business.id, business]));
            const walletByBizId = new Map(loyaltyWallets.map((w) => [w.businessId, w]));
            const wallets = activePrograms.flatMap((prog) => {
                const business = businessById.get(prog.businessId);
                if (!business)
                    return [];
                const wallet = walletByBizId.get(prog.businessId);
                const pointsBalance = wallet?.pointsBalance ?? 0;
                const lifetimeEarned = wallet?.lifetimeEarned ?? 0;
                const cfg = this.parseLoyaltyConfig(prog.config);
                const timesVisited = visitsByBusiness.get(prog.businessId) || 0;
                const earnedTier = [...cfg.tiers]
                    .filter((t) => Number(t.threshold ?? t.minPoints ?? 0) <= lifetimeEarned)
                    .sort((a, b) => Number(b.threshold ?? b.minPoints ?? 0) - Number(a.threshold ?? a.minPoints ?? 0))[0];
                const tier = earnedTier?.tier || earnedTier?.name || 'Member';
                const stampEnabled = Boolean(cfg.stampCard?.enabled);
                const stampsRequired = cfg.stampCard?.stampsRequired ?? 6;
                const target = stampEnabled
                    ? stampsRequired
                    : Math.max(1, prog.minRedeemPoints ?? 100);
                const rewardTitle = (stampEnabled && cfg.stampCard?.reward)
                    ? cfg.stampCard.reward
                    : (cfg.rewards[0]?.title || prog.name || business.category || 'Registered partner');
                const earnRate = Number(prog.earnPointsPerRupee || 0.1);
                const pointsPer100 = Math.round(earnRate * 100 * 10) / 10;
                const ptValue = Number(prog.redemptionValuePerPoint || 0.25);
                return [{
                        businessId: business.id,
                        businessName: business.name,
                        points: pointsBalance,
                        lifetimeEarned,
                        timesVisited,
                        tier,
                        stamps: timesVisited,
                        target,
                        loyaltyType: stampEnabled ? 'STAMP' : 'POINTS',
                        rewardTitle,
                        icons: {
                            programName: prog.name || `${business.name} Rewards`,
                            pointsPer100: String(pointsPer100),
                            redemptionValuePerPoint: String(ptValue),
                            minRedeemPoints: String(prog.minRedeemPoints ?? 100),
                            maxRedeemPercent: String(Number(prog.maxRedeemPercent || 50)),
                            stampEnabled: stampEnabled ? 'true' : 'false',
                            stampsRequired: String(stampsRequired),
                            stampReward: cfg.stampCard?.reward || '',
                            timesVisited: String(timesVisited),
                            tier: String(tier),
                        },
                    }];
            });
            // Construct recent visits
            const recentVisits = [
                ...salesDocs.map((s) => {
                    const businessName = businessById.get(s.businessId)?.name ?? 'Partner Store';
                    const summary = s.docNo ? `Bill #${s.docNo}` : 'In-store Bill';
                    return {
                        id: s.id,
                        businessId: s.businessId,
                        businessName,
                        branchName: businessName,
                        occurredAt: s.createdAt.toISOString(),
                        type: 'PURCHASE',
                        note: summary,
                        summary,
                        amount: Number(s.grandTotal || 0),
                    };
                }),
                ...checkins.map((c) => {
                    const businessName = (c.businessId && businessById.get(c.businessId)?.name) ?? 'Partner Store';
                    return {
                        id: c.id,
                        businessId: c.businessId,
                        businessName,
                        branchName: businessName,
                        occurredAt: c.createdAt.toISOString(),
                        type: 'CHECKIN',
                        note: 'Store Check-in',
                        summary: 'Store Check-in',
                        amount: 0,
                    };
                }),
            ].sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()).slice(0, 15);
            const [rewards, couponsPayload] = await Promise.all([
                this.getCustomerRewardsList(userId, loyaltyWallets, businesses),
                this.getCustomerCoupons(userId),
            ]);
            return {
                customerName: user.name ?? '',
                totalVisits,
                totalPoints: loyaltyWallets.reduce((acc, w) => acc + (w.pointsBalance || 0), 0),
                wallets,
                rewards,
                coupons: (couponsPayload.items || []).map((c) => ({
                    id: c.id,
                    businessName: c.businessName,
                    title: c.title,
                    description: c.description,
                    claimed: c.status === 'claimed' || c.status === 'redeemed',
                    code: c.redemptionCode,
                    expiresAt: c.validTo,
                })),
                recentVisits,
                bannerUrls: [],
                updatedAt: new Date().toISOString(),
            };
        });
    }
    async nearby(query) {
        const { latitude, longitude, limit, north, south, east, west } = query;
        const hasBounds = north !== undefined && south !== undefined && east !== undefined && west !== undefined && north >= south;
        const formatOpeningHours = (raw) => {
            if (typeof raw === 'string' && raw.trim())
                return raw.trim();
            if (raw && typeof raw === 'object') {
                const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                const today = dayNames[new Date().getDay()] ?? 'Monday';
                const oh = raw;
                const entry = oh[today] || oh[today.toLowerCase()] || oh['Monday'] || oh['monday'];
                if (entry) {
                    return entry.closed ? 'Closed today' : `${entry.open || '07:00'} – ${entry.close || '23:00'}`;
                }
            }
            return null;
        };
        const branches = await this.prisma.branch.findMany({
            where: {
                isActive: true,
                deletedAt: null,
                business: { status: 'ACTIVE', deletedAt: null },
                ...(hasBounds ? {
                    latitude: { gte: south, lte: north },
                    longitude: west <= east ? { gte: west, lte: east } : { not: null },
                    ...(west > east ? { OR: [{ longitude: { gte: west } }, { longitude: { lte: east } }] } : {}),
                } : {}),
            },
            select: {
                id: true,
                businessId: true,
                name: true,
                phone: true,
                addressLine1: true,
                addressLine2: true,
                city: true,
                state: true,
                postalCode: true,
                latitude: true,
                longitude: true,
                metadata: true,
                business: {
                    select: {
                        name: true,
                        category: true,
                        industryPacks: { where: { enabled: true }, select: { pack: true } },
                    },
                },
            },
            orderBy: [{ business: { name: 'asc' } }, { name: 'asc' }],
            take: limit,
        });
        const existingBizIds = new Set(branches.map(b => b.businessId));
        const standalone = await this.prisma.business.findMany({
            where: {
                id: { notIn: Array.from(existingBizIds) },
                status: 'ACTIVE',
                deletedAt: null,
            },
            select: {
                id: true,
                name: true,
                category: true,
                industryPacks: { where: { enabled: true }, select: { pack: true } },
            },
            take: 30,
        });
        const resolveCoords = (id, name, city, lat, lng) => {
            if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
                return { lat: Number(lat), lng: Number(lng), isEstimated: false };
            }
            const isPuri = /puri/i.test(name) || /puri/i.test(city ?? '');
            const baseLat = isPuri ? 19.8135 : 20.2961;
            const baseLng = isPuri ? 85.8312 : 85.8245;
            let hash = 0;
            for (let i = 0; i < id.length; i++) {
                hash = (hash << 5) - hash + id.charCodeAt(i);
                hash |= 0;
            }
            const offsetLat = ((Math.abs(hash) % 100) - 50) * 0.0006;
            const offsetLng = ((Math.abs(hash >> 3) % 100) - 50) * 0.0006;
            return {
                lat: Number((baseLat + offsetLat).toFixed(6)),
                lng: Number((baseLng + offsetLng).toFixed(6)),
                isEstimated: true,
            };
        };
        const getBusinessType = (cat, packs = []) => {
            if (packs.some(p => p.pack === 'HOTEL') || /hotel|resort|lodge|homestay|stay/i.test(cat ?? ''))
                return 'HOTEL';
            if (packs.some(p => p.pack === 'CAFE') || /cafe|café|coffee|bakery|tea/i.test(cat ?? ''))
                return 'CAFE';
            if (packs.some(p => p.pack === 'RESTAURANT') || /restaurant|food|dining|eatery/i.test(cat ?? ''))
                return 'RESTAURANT';
            if (packs.some(p => p.pack === 'CLINIC') || /clinic|doctor|hospital/i.test(cat ?? ''))
                return 'CLINIC';
            return 'RETAIL';
        };
        const branchItems = branches.map(b => {
            const coords = resolveCoords(b.id, b.business.name, b.city, b.latitude, b.longitude);
            const bType = getBusinessType(b.business.category, b.business.industryPacks);
            const meta = (b.metadata && typeof b.metadata === 'object' ? b.metadata : {});
            const coverPhotos = Array.isArray(meta.coverPhotos) ? meta.coverPhotos.filter(Boolean) : [];
            const coverUrl = coverPhotos.length > 0 ? coverPhotos[0] : (meta.coverPhoto || meta.coverUrl || null);
            const logoUrl = meta.logoUrl || null;
            const tagline = meta.tagline || null;
            const description = meta.description || null;
            const featuredQuote = meta.featuredQuote || null;
            const offerText = meta.offerText || null;
            const offerPrice = meta.offerPrice || null;
            const customTags = Array.isArray(meta.tags) && meta.tags.length > 0 ? meta.tags : [];
            const openingHours = formatOpeningHours(meta.openingHours);
            return {
                id: b.id,
                branchId: b.id,
                businessId: b.businessId,
                businessName: b.business.name || b.name,
                branchName: b.name,
                category: b.business.category || bType,
                businessType: bType,
                address: [b.addressLine1, b.addressLine2, b.city, b.state, b.postalCode].filter(Boolean).join(', '),
                lane: b.addressLine2 || b.city || '',
                latitude: coords.lat,
                longitude: coords.lng,
                isEstimatedLocation: coords.isEstimated,
                phone: meta.phone || b.phone || null,
                coverUrl,
                coverPhotos,
                logoUrl,
                tagline,
                description,
                featuredQuote,
                offerText,
                offerPrice,
                openingHours,
                vibeScore: 0,
                vibeTags: customTags,
                icons: meta.categoryIcon ? { categoryIcon: String(meta.categoryIcon) } : {},
                ...(latitude === undefined || longitude === undefined ? {} : { distanceKm: this.distanceKm(latitude, longitude, coords.lat, coords.lng) }),
            };
        });
        const standaloneItems = standalone.map(biz => {
            const coords = resolveCoords(biz.id, biz.name, '', null, null);
            const bType = getBusinessType(biz.category, biz.industryPacks);
            return {
                id: biz.id,
                branchId: biz.id,
                businessId: biz.id,
                businessName: biz.name,
                branchName: 'Main',
                category: biz.category || bType,
                businessType: bType,
                address: '',
                lane: '',
                latitude: coords.lat,
                longitude: coords.lng,
                isEstimatedLocation: true,
                phone: null,
                coverUrl: null,
                coverPhotos: [],
                logoUrl: null,
                tagline: null,
                description: null,
                featuredQuote: null,
                offerText: null,
                offerPrice: null,
                openingHours: null,
                vibeScore: 0,
                vibeTags: [],
                icons: {},
                ...(latitude === undefined || longitude === undefined ? {} : { distanceKm: this.distanceKm(latitude, longitude, coords.lat, coords.lng) }),
            };
        });
        return { items: [...branchItems, ...standaloneItems] };
    }
    async getVibeOverview(businessId) {
        // Load persisted vibe reviews from branch metadata in PostgreSQL
        let persistedReviews = [];
        try {
            const branches = await this.prisma.branch.findMany({
                where: businessId ? { businessId, deletedAt: null } : { deletedAt: null },
                select: { id: true, businessId: true, metadata: true },
                orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
                take: businessId ? 5 : 20,
            });
            for (const b of branches) {
                const meta = b.metadata && typeof b.metadata === 'object' ? b.metadata : {};
                if (Array.isArray(meta.vibeReviews)) {
                    for (const rev of meta.vibeReviews) {
                        persistedReviews.push({ ...rev, businessId: rev.businessId || b.businessId });
                    }
                }
            }
        }
        catch {
            // Fallback gracefully if branch metadata read fails
        }
        // Merge with in-memory reviews, deduplicating by id
        const seen = new Set(persistedReviews.map((r) => r.id));
        for (const r of this.customVibeReviews) {
            if ((!businessId || r.businessId === businessId) && !seen.has(r.id)) {
                persistedReviews.push(r);
                seen.add(r.id);
            }
        }
        const allReviews = persistedReviews;
        const totalReviews = allReviews.length;
        const positiveCount = allReviews.filter((r) => Number(r.rating) >= 4).length;
        const negativeCount = allReviews.filter((r) => Number(r.rating) < 4).length;
        const avg = (key) => {
            if (totalReviews === 0)
                return 0;
            const sum = allReviews.reduce((acc, r) => acc + Number(r.dimensionRatings?.[key] ?? r.rating ?? 5), 0);
            return Number((sum / totalReviews).toFixed(1));
        };
        const overallScore = totalReviews > 0
            ? Number((allReviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) / totalReviews).toFixed(1))
            : 0;
        const recommendationRate = totalReviews > 0 ? Math.round((positiveCount / totalReviews) * 100) : 0;
        const tagCounts = new Map();
        for (const review of allReviews) {
            if (Array.isArray(review.vibeTags)) {
                for (const tag of review.vibeTags) {
                    const cleanTag = String(tag || '').trim();
                    if (cleanTag) {
                        tagCounts.set(cleanTag, (tagCounts.get(cleanTag) || 0) + 1);
                    }
                }
            }
        }
        const popularVibeTags = Array.from(tagCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([tag, count]) => ({ tag, count }));
        return {
            overallScore,
            totalReviews,
            positiveCount,
            negativeCount,
            recommendationRate,
            breakdown: {
                ambience: avg('ambience'),
                service: avg('service'),
                cleanliness: avg('cleanliness'),
                value: avg('value'),
                musicNoise: totalReviews > 0 ? avg('musicNoise') : 0,
            },
            popularVibeTags,
            reviews: allReviews,
        };
    }
    async submitVibeReview(dto, userId) {
        let guestName = dto.guestName?.trim();
        if (!guestName && userId) {
            const u = await this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } }).catch(() => null);
            guestName = u?.name || undefined;
        }
        let branch = null;
        try {
            if (dto.branchId) {
                branch = await this.prisma.branch.findFirst({
                    where: { id: dto.branchId, deletedAt: null },
                    select: { id: true, businessId: true, metadata: true },
                });
            }
            if (!branch && dto.businessId) {
                branch = await this.prisma.branch.findFirst({
                    where: { businessId: dto.businessId, deletedAt: null },
                    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
                    select: { id: true, businessId: true, metadata: true },
                });
            }
        }
        catch { }
        const resolvedBusinessId = branch?.businessId || dto.businessId;
        const id = `vibe-${Date.now()}`;
        const newReview = {
            id,
            businessId: resolvedBusinessId,
            guestName: guestName || 'Verified Guest',
            guestAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
            rating: dto.rating,
            vibeScore: Number(dto.rating.toFixed(1)),
            date: 'Just now',
            stayDetails: dto.stayDetails || 'Verified Customer Visit',
            verified: true,
            sentiment: dto.rating >= 4 ? 'POSITIVE' : 'NEGATIVE',
            vibeTags: dto.vibeTags && dto.vibeTags.length ? dto.vibeTags : ['✨ Cozy Aesthetics'],
            dimensionRatings: {
                ambience: dto.dimensionRatings?.ambience ?? dto.rating,
                service: dto.dimensionRatings?.service ?? dto.rating,
                cleanliness: dto.dimensionRatings?.cleanliness ?? dto.rating,
                value: dto.dimensionRatings?.value ?? dto.rating,
            },
            comment: dto.comment?.trim() || 'Wonderful ambience and high quality experience!',
            photos: [],
            reply: null,
            repliedAt: null,
            repliedBy: null,
        };
        try {
            if (branch) {
                const meta = branch.metadata && typeof branch.metadata === 'object' ? { ...branch.metadata } : {};
                const existing = Array.isArray(meta.vibeReviews) ? meta.vibeReviews : [];
                meta.vibeReviews = [newReview, ...existing].slice(0, 200);
                await this.prisma.branch.update({
                    where: { id: branch.id },
                    data: { metadata: meta },
                });
            }
        }
        catch { }
        this.customVibeReviews.unshift(newReview);
        return { success: true, review: newReview };
    }
    async replyVibeReview(id, replyText, senderName) {
        const rev = this.customVibeReviews.find(r => r.id === id);
        if (rev) {
            rev.reply = replyText;
            rev.repliedAt = 'Just now';
            rev.repliedBy = senderName || 'Management';
        }
        try {
            const branches = await this.prisma.branch.findMany({
                where: { deletedAt: null },
                select: { id: true, metadata: true },
                take: 30,
            });
            for (const b of branches) {
                const meta = b.metadata && typeof b.metadata === 'object' ? { ...b.metadata } : {};
                if (Array.isArray(meta.vibeReviews)) {
                    const idx = meta.vibeReviews.findIndex((r) => r.id === id);
                    if (idx >= 0) {
                        meta.vibeReviews[idx] = {
                            ...meta.vibeReviews[idx],
                            reply: replyText,
                            repliedAt: 'Just now',
                            repliedBy: senderName || 'Management',
                        };
                        await this.prisma.branch.update({
                            where: { id: b.id },
                            data: { metadata: meta },
                        });
                        break;
                    }
                }
            }
        }
        catch { }
        if (rev)
            return { success: true, review: rev };
        return { success: true, reply: replyText, repliedAt: 'Just now', repliedBy: senderName || 'Management' };
    }
    reportVibeReview(id, reason) {
        return { success: true, reportedId: id, reason: reason || 'Flagged for moderation' };
    }
    async getLoyaltyFrequencyAnalytics(businessId, timeRange) {
        if (!businessId)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.AUTH_FORBIDDEN, 'A business session is required', common_1.HttpStatus.FORBIDDEN);
        return (0, loyalty_analytics_1.loadLoyaltyAnalytics)(this.prisma, businessId, timeRange);
    }
    async rewardsSummary(userId, query) {
        const [page, rewards] = await Promise.all([
            this.pointsHistory(userId, query),
            this.getCustomerRewardsList(userId),
        ]);
        return { rewards, points: page.items, pointsCursor: page.nextCursor, updatedAt: new Date().toISOString() };
    }
    async getCustomerRewardsList(userId, wallets, businesses) {
        let resolvedWallets = wallets;
        if (!resolvedWallets) {
            resolvedWallets = await this.prisma.loyaltyWallet.findMany({
                where: { customerId: userId },
                take: 50,
            });
        }
        let resolvedBusinesses = businesses;
        if (!resolvedBusinesses || !resolvedBusinesses.length) {
            const bizIds = resolvedWallets.map((w) => w.businessId);
            if (bizIds.length) {
                resolvedBusinesses = await this.prisma.business.findMany({
                    where: { id: { in: bizIds }, status: 'ACTIVE', deletedAt: null },
                    select: { id: true, name: true, category: true },
                });
            }
            else {
                resolvedBusinesses = await this.prisma.business.findMany({
                    where: { status: 'ACTIVE', deletedAt: null },
                    take: 5,
                    select: { id: true, name: true, category: true },
                });
            }
        }
        const bizIdsForPrograms = Array.from(new Set(resolvedBusinesses.map((b) => b.id)));
        const programs = bizIdsForPrograms.length
            ? await this.prisma.loyaltyProgram.findMany({
                where: { businessId: { in: bizIdsForPrograms }, isActive: true },
            })
            : [];
        const programByBizId = new Map(programs.map((p) => [p.businessId, p]));
        const walletByBizId = new Map(resolvedWallets.map((w) => [w.businessId, w]));
        const rewards = [];
        const stampBusinessIds = programs.filter((p) => this.parseLoyaltyConfig(p.config).stampCard?.enabled).map((p) => p.businessId);
        const visitsByBusiness = new Map();
        if (stampBusinessIds.length) {
            const [sales, checkins] = await Promise.all([
                this.prisma.salesDocument.findMany({ where: { customerId: userId, businessId: { in: stampBusinessIds }, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } }, select: { businessId: true } }),
                this.prisma.auditLog.findMany({ where: { actorId: userId, businessId: { in: stampBusinessIds }, action: 'customer.checkin' }, select: { businessId: true } }),
            ]);
            for (const visit of [...sales, ...checkins])
                if (visit.businessId)
                    visitsByBusiness.set(visit.businessId, (visitsByBusiness.get(visit.businessId) ?? 0) + 1);
        }
        const now = new Date();
        const expiry = new Date(now.getTime() + 30 * 86400000).toISOString();
        for (const biz of resolvedBusinesses) {
            const prog = programByBizId.get(biz.id);
            const cfg = this.parseLoyaltyConfig(prog?.config);
            const wallet = walletByBizId.get(biz.id);
            const balance = wallet?.pointsBalance || 0;
            if (cfg.rewards.length > 0) {
                for (const r of cfg.rewards) {
                    const unlocked = balance >= r.points;
                    rewards.push({
                        id: `${biz.id.slice(0, 8)}-${r.id}`,
                        businessName: biz.name,
                        title: r.points > 0 ? `${r.title} (${r.points} pts)` : r.title,
                        status: unlocked ? 'unlocked' : 'locked',
                        expiresAt: expiry,
                        updatedAt: now.toISOString(),
                    });
                }
            }
            if (cfg.stampCard?.enabled && cfg.stampCard.reward) {
                const stampsTarget = cfg.stampCard.stampsRequired;
                rewards.push({
                    id: `${biz.id.slice(0, 8)}-stamp`,
                    businessName: biz.name,
                    title: `Stamp Reward (${stampsTarget} stamps): ${cfg.stampCard.reward}`,
                    status: (visitsByBusiness.get(biz.id) ?? 0) >= stampsTarget ? 'unlocked' : 'locked',
                    expiresAt: expiry,
                    updatedAt: now.toISOString(),
                });
            }
        }
        return rewards;
    }
    async getCustomerDigitalBills(userId) {
        const [salesDocs, checkins] = await Promise.all([
            this.prisma.salesDocument.findMany({
                where: { customerId: userId, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } },
                orderBy: { createdAt: 'desc' },
                take: 50,
                include: {
                    lines: {
                        select: { variantId: true, qty: true, unitPrice: true, lineTotal: true },
                    },
                },
            }),
            this.prisma.auditLog.findMany({
                where: { actorId: userId, action: 'customer.checkin' },
                orderBy: { createdAt: 'desc' },
                take: 50,
                select: { id: true, businessId: true, createdAt: true },
            }),
        ]);
        const variantIds = Array.from(new Set(salesDocs.flatMap((s) => s.lines.map((l) => l.variantId)).filter(Boolean)));
        const bizIds = Array.from(new Set([
            ...salesDocs.map((s) => s.businessId),
            ...checkins.map((c) => c.businessId).filter(Boolean),
        ]));
        const [businesses, variants] = await Promise.all([
            bizIds.length
                ? this.prisma.business.findMany({
                    where: { id: { in: bizIds } },
                    select: { id: true, name: true, category: true },
                })
                : Promise.resolve([]),
            variantIds.length
                ? this.prisma.itemVariant.findMany({
                    where: { id: { in: variantIds } },
                    select: { id: true, sku: true, item: { select: { name: true } } },
                })
                : Promise.resolve([]),
        ]);
        const bizById = new Map(businesses.map((b) => [b.id, b]));
        const variantNameById = new Map(variants.map((v) => [v.id, v.item?.name || v.sku || 'Item']));
        const bills = salesDocs.map((s) => {
            const biz = bizById.get(s.businessId);
            const taxTotal = Number(s.cgst || 0) + Number(s.sgst || 0) + Number(s.igst || 0) + Number(s.cess || 0);
            return {
                id: s.id,
                docNo: s.docNo || `BILL-${s.id.slice(0, 6).toUpperCase()}`,
                businessId: s.businessId,
                businessName: biz?.name ?? 'Partner Store',
                category: biz?.category ?? 'BUSINESS',
                status: s.status,
                taxableTotal: Number(s.taxableTotal || 0),
                taxTotal,
                grandTotal: Number(s.grandTotal || 0),
                createdAt: s.createdAt.toISOString(),
                items: s.lines.map((l) => ({
                    name: variantNameById.get(l.variantId) || 'Item',
                    qty: Number(l.qty || 1),
                    unitPrice: Number(l.unitPrice || 0),
                    lineTotal: Number(l.lineTotal || 0),
                })),
            };
        });
        const visits = [
            ...bills.map((b) => ({
                id: b.id,
                businessName: b.businessName,
                docNo: b.docNo,
                grandTotal: b.grandTotal,
                createdAt: b.createdAt,
                type: 'BILL',
                items: b.items,
            })),
            ...checkins.map((c) => ({
                id: c.id,
                businessName: (c.businessId && bizById.get(c.businessId)?.name) ?? 'Partner Store',
                docNo: 'QR Check-in',
                grandTotal: 0,
                createdAt: c.createdAt.toISOString(),
                type: 'CHECKIN',
                items: [],
            })),
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return {
            totalBills: bills.length,
            totalVisits: visits.length,
            bills,
            visits,
        };
    }
    async historySummary(userId, query) {
        const key = `customer:${userId}:history:v2:${query.business ?? 'all'}:${query.cursor ?? 'first'}:${query.limit}`;
        return this.cache.wrap(key, 30, async () => {
            const [visits, loyalty] = await Promise.all([this.checkInHistory(userId, query, false), this.loyaltyHistory(userId, query, false)]);
            return { visits: visits.items, loyalty: loyalty.items, visitsCursor: visits.nextCursor, loyaltyCursor: loyalty.nextCursor,
                updatedAt: new Date().toISOString() };
        });
    }
    async checkInHistory(userId, query, useCache = true) {
        const key = `customer:${userId}:checkins:v2:${query.business ?? 'all'}:${query.cursor ?? 'first'}:${query.limit}`;
        const fetcher = async () => {
            const rows = await this.prisma.auditLog.findMany({
                where: { actorId: userId, action: 'customer.checkin', ...(query.business ? { businessId: query.business } : {}) },
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: query.limit + 1,
                ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
                select: { id: true, businessId: true, after: true, createdAt: true },
            });
            const page = rows.slice(0, query.limit);
            const afterValues = page.map((row) => this.jsonObject(row.after));
            const branchIds = afterValues.map((value) => value.branchId).filter((id) => typeof id === 'string');
            const [businesses, branches] = await Promise.all([
                this.businessNames(page.map((row) => row.businessId).filter((id) => id !== null)),
                branchIds.length ? this.prisma.branch.findMany({ where: { id: { in: branchIds } }, select: { id: true, name: true } }) : [],
            ]);
            const branchNames = new Map(branches.map((branch) => [branch.id, branch.name]));
            return { items: page.map((row, index) => ({ id: row.id, businessName: businesses.get(row.businessId ?? '') ?? 'Business',
                    branchName: branchNames.get(String(afterValues[index]?.branchId)) ?? 'Branch', occurredAt: row.createdAt.toISOString(),
                    summary: 'Check-in recorded', status: 'completed' })), nextCursor: rows.length > query.limit ? page.at(-1).id : null };
        };
        return useCache ? this.cache.wrap(key, 30, fetcher) : fetcher();
    }
    async loyaltyHistory(userId, query, useCache = true) {
        const key = `customer:${userId}:loyalty:v2:${query.business ?? 'all'}:${query.cursor ?? 'first'}:${query.limit}`;
        const fetcher = async () => {
            const wallets = await this.prisma.loyaltyWallet.findMany({
                where: { customerId: userId, ...(query.business ? { businessId: query.business } : {}) }, select: { id: true, businessId: true },
            });
            if (!wallets.length)
                return { items: [], nextCursor: null };
            const rows = await this.prisma.loyaltyTransaction.findMany({
                where: { walletId: { in: wallets.map((wallet) => wallet.id) } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                take: query.limit + 1, ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
                select: { id: true, businessId: true, type: true, points: true, createdAt: true },
            });
            const page = rows.slice(0, query.limit);
            const businesses = await this.businessNames(page.map((row) => row.businessId));
            return { items: page.map((row) => ({ id: row.id, businessName: businesses.get(row.businessId) ?? 'Business',
                    occurredAt: row.createdAt.toISOString(), status: 'approved', requestedPoints: Math.abs(row.points),
                    approvedPoints: row.type === 'EARN' ? row.points : -Math.abs(row.points), stamps: 0 })),
                nextCursor: rows.length > query.limit ? page.at(-1).id : null };
        };
        return useCache ? this.cache.wrap(key, 30, fetcher) : fetcher();
    }
    async pointsHistory(userId, query) {
        const result = await this.loyaltyHistory(userId, query);
        return { items: result.items.map((item) => ({ id: item.id, businessName: item.businessName, delta: item.approvedPoints,
                reason: item.approvedPoints >= 0 ? 'Points earned' : 'Points redeemed', occurredAt: item.occurredAt })), nextCursor: result.nextCursor };
    }
    async order(userId, id) {
        const order = await this.prisma.salesDocument.findFirst({
            where: { id, createdBy: userId, docType: 'ORDER' },
            select: { id: true, docNo: true, status: true, version: true, subtotal: true, grandTotal: true,
                createdAt: true, diningTableId: true,
                lines: { select: { id: true, kitchenStatus: true } } },
        });
        if (!order)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Order not found', common_1.HttpStatus.NOT_FOUND);
        const kitchenStatuses = order.lines.map((line) => line.kitchenStatus).filter(Boolean);
        const status = kitchenStatuses.includes('READY') ? 'READY'
            : kitchenStatuses.includes('PREPARING') ? 'PREPARING'
                : kitchenStatuses.length && kitchenStatuses.every((value) => value === 'SERVED') ? 'SERVED'
                    : order.status;
        return { id: order.id, orderNumber: order.docNo ?? order.id, tableNumber: order.diningTableId ?? '', status,
            version: order.version, subtotal: order.subtotal, tax: order.grandTotal.minus(order.subtotal), grandTotal: order.grandTotal,
            createdAt: order.createdAt.toISOString() };
    }
    async registerDevice(userId, dto) {
        const platform = dto.platform.toLowerCase() === 'ios' ? client_1.ClientPlatform.IOS : client_1.ClientPlatform.ANDROID;
        return this.prisma.device.upsert({
            where: { fcmToken: dto.token },
            create: { id: (0, uuid_1.v7)(), userId, deviceId: `push:${dto.token.slice(0, 32)}`, platform, fcmToken: dto.token },
            update: { userId, platform, lastSeenAt: new Date() },
            select: { id: true },
        });
    }
    async generateReview(dto) {
        const business = await this.prisma.business.findFirst({ where: { id: dto.businessId, status: 'ACTIVE', deletedAt: null }, select: { id: true, name: true } });
        if (!business)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', common_1.HttpStatus.NOT_FOUND);
        const tone = dto.rating >= 4 ? 'excellent' : dto.rating === 3 ? 'good' : 'helpful';
        return {
            generationId: (0, uuid_1.v7)(), business: { id: business.id, name: business.name, googleReviewUrl: null }, rating: dto.rating,
            suggestions: [
                { id: (0, uuid_1.v7)(), text: `I had an ${tone} experience at ${business.name}.` },
                { id: (0, uuid_1.v7)(), text: `${business.name} provided friendly and attentive service.` },
                { id: (0, uuid_1.v7)(), text: `Thank you ${business.name} for listening to customer feedback.` },
            ],
        };
    }
    async checkIn(userId, dto) {
        const branch = await this.prisma.branch.findFirst({
            where: { id: dto.branchId, businessId: dto.businessId, isActive: true, deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
            include: { business: true },
        });
        if (!branch)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Business branch not found', common_1.HttpStatus.NOT_FOUND);
        const qr = await this.prisma.auditLog.findFirst({
            where: { businessId: dto.businessId, entityId: dto.branchId, action: 'loyalty.qr.created', after: { path: ['tokenHash'], equals: (0, node_crypto_1.createHash)('sha256').update(dto.token).digest('hex') } },
            select: { id: true },
        });
        if (!qr)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Invalid branch check-in QR code', common_1.HttpStatus.BAD_REQUEST);
        const checkInId = (0, uuid_1.v7)();
        const occurredAt = new Date();
        // 1. Check Redis for visit check-in deduplication (1 visit reward per business per day)
        const todayStr = occurredAt.toISOString().slice(0, 10);
        const visitKey = `loyalty:visit:${userId}:${branch.businessId}:${todayStr}`;
        const alreadyVisitedToday = await this.cache.get(visitKey);
        // 2. Fetch business Loyalty Program
        const program = await this.prisma.loyaltyProgram.findUnique({
            where: { businessId: branch.businessId },
        });
        // 3. Loyalty point calculation
        const earnRate = program?.isActive ? Number(program.earnPointsPerRupee) : 0;
        const spendPoints = dto.billAmount && dto.billAmount > 0 ? Math.floor(dto.billAmount * earnRate) : 0;
        const config = program?.config && typeof program.config === 'object' && !Array.isArray(program.config) ? program.config : {};
        const configuredVisitPoints = Number(config.visitBonusPoints ?? 0);
        const visitPoints = !program?.isActive || alreadyVisitedToday ? 0 : Math.max(0, Math.floor(configuredVisitPoints));
        const totalPointsEarned = spendPoints + visitPoints;
        // 4. Update or Upsert customer LoyaltyWallet and create LoyaltyTransaction
        let wallet = await this.prisma.loyaltyWallet.findUnique({
            where: { businessId_customerId: { businessId: branch.businessId, customerId: userId } },
        });
        if (totalPointsEarned > 0) {
            if (!wallet) {
                wallet = await this.prisma.loyaltyWallet.create({
                    data: {
                        id: (0, uuid_1.v7)(),
                        businessId: branch.businessId,
                        customerId: userId,
                        pointsBalance: totalPointsEarned,
                        lifetimeEarned: totalPointsEarned,
                        lifetimeRedeemed: 0,
                        version: 1,
                    },
                });
            }
            else {
                wallet = await this.prisma.loyaltyWallet.update({
                    where: { id: wallet.id },
                    data: {
                        pointsBalance: { increment: totalPointsEarned },
                        lifetimeEarned: { increment: totalPointsEarned },
                        version: { increment: 1 },
                    },
                });
            }
            const redemptionVal = program?.redemptionValuePerPoint
                ? new client_1.Prisma.Decimal(totalPointsEarned).mul(program.redemptionValuePerPoint)
                : new client_1.Prisma.Decimal(totalPointsEarned * 0.25);
            await this.prisma.loyaltyTransaction.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    businessId: branch.businessId,
                    walletId: wallet.id,
                    type: 'EARN',
                    points: totalPointsEarned,
                    balanceAfter: wallet.pointsBalance,
                    monetaryValue: redemptionVal,
                    sourceType: dto.billAmount ? 'RESTAURANT_BILL' : 'QR_CHECKIN',
                    sourceId: checkInId,
                    idempotencyKey: `checkin:${checkInId}:earn`,
                    ...(program?.pointsValidityDays ? { expiresAt: new Date(Date.now() + program.pointsValidityDays * 86400000) } : {}),
                },
            });
            // Mark visit in Redis for today (24 hr TTL)
            await this.cache.set(visitKey, true, 86400);
            // Fast Redis cache for wallet points
            await this.cache.set(`customer:${userId}:wallet:${branch.businessId}`, wallet.pointsBalance, 3600);
        }
        await this.prisma.auditLog.create({ data: {
                id: (0, uuid_1.v7)(), businessId: branch.businessId, actorId: userId, action: 'customer.checkin', entityType: 'checkin',
                entityId: checkInId, requestId: (0, uuid_1.v7)(), after: {
                    branchId: branch.id,
                    tokenAccepted: true,
                    pointsEarned: totalPointsEarned,
                    occurredAt: occurredAt.toISOString(),
                },
            } });
        // Invalidate customer caches so wallet and dashboard update immediately
        await this.cache.delPattern(`customer:${userId}:*`);
        const pointsBalance = wallet?.pointsBalance ?? 0;
        const message = totalPointsEarned > 0
            ? `🎉 Check-in verified! +${totalPointsEarned} points credited to your wallet.`
            : `Welcome to ${branch.business.name}! You have already claimed today's visit bonus.`;
        return {
            checkInId,
            businessId: branch.businessId,
            businessName: branch.business.name,
            branchName: branch.name,
            message,
            pointsEarned: totalPointsEarned,
            totalPoints: pointsBalance,
            stampsEarned: 1,
            rewardTitle: program?.name ?? 'Loyalty Rewards Program',
            approvalPending: false,
            occurredAt: occurredAt.toISOString(),
        };
    }
    async getNotifications(phone) {
        try {
            let query = `
        SELECT id, title, message as "body", 
               CASE 
                 WHEN type LIKE '%REWARD%' OR type LIKE '%PAYMENT%' THEN 'reward'
                 WHEN type LIKE '%OFFER%' THEN 'offer'
                 WHEN type LIKE '%SYSTEM%' THEN 'system'
                 ELSE 'visit'
               END as type,
               created_at as "createdAt",
               is_read as "isRead",
               '/activity/orders' as "deepLink"
        FROM customer_notifications
      `;
            const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
            if (!cleanPhone || cleanPhone.length !== 10)
                return { items: [] };
            query += ` WHERE RIGHT(regexp_replace(customer_phone, '[^0-9]', '', 'g'), 10) = $1 ORDER BY created_at DESC LIMIT 100`;
            const rows = await this.prisma.$queryRawUnsafe(query, cleanPhone);
            return { items: rows };
        }
        catch {
            return { items: [] };
        }
    }
    async listKiranaDirectory() {
        try {
            const query = `
        SELECT 
          b.id,
          b.name,
          b.slug,
          b.category,
          COALESCE(br.address_line_1, 'Patia, Bhubaneswar') as address,
          COALESCE(br.city, 'Bhubaneswar') as city,
          COALESCE(br.phone, '+91 98711 99887') as phone,
          COALESCE(br.name, 'Main Branch') as "branchName",
          4.8 as rating,
          186 as "reviewsCount",
          1.2 as "distanceKm",
          'Open till 10:00 PM' as "openTiming",
          true as "isOpen",
          'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80' as "coverUrl",
          'UP TO 25% OFF DAILY ESSENTIALS' as "offerBadge",
          'Earn 10 coins per ₹100 • Instant Counter & Home Delivery' as "loyaltyPerk",
          (SELECT COUNT(*) FROM items i WHERE i.business_id = b.id AND i.is_active = true)::int as "totalItems"
        FROM businesses b
        LEFT JOIN branches br ON b.id = br.business_id AND br.is_primary = true
        WHERE b.category = 'KIRANA' AND b.status = 'ACTIVE'
        ORDER BY b.created_at ASC
      `;
            const rows = await this.prisma.$queryRawUnsafe(query);
            return rows.map((r) => ({
                id: r.id,
                name: r.name,
                slug: r.slug,
                category: 'Kirana & Supermarket',
                tagline: 'Daily Groceries, Staples & FMCG',
                area: `${r.address}, ${r.city}`,
                city: r.city,
                address: `${r.address}, ${r.city}`,
                phone: r.phone,
                branchName: r.branchName,
                rating: Number(r.rating) || 4.8,
                reviewsCount: Number(r.reviewsCount) || 186,
                distanceKm: Number(r.distanceKm) || 1.2,
                openTiming: r.openTiming,
                isOpen: r.isOpen,
                coverUrl: r.coverUrl,
                tags: ['Groceries & Staples', 'Snacks & Biscuits', 'Dairy & Eggs', 'Household & Personal Care'],
                offerBadge: r.offerBadge,
                loyaltyPerk: r.loyaltyPerk,
                totalItems: Number(r.totalItems) || 0,
            }));
        }
        catch (e) {
            console.error('Failed to list Kirana directory:', e);
            return [];
        }
    }
    async listKiranaProducts(businessId) {
        try {
            const where = {
                isActive: true,
            };
            if (businessId && businessId !== 'all') {
                where.businessId = businessId;
            }
            else {
                const firstKirana = await this.prisma.business.findFirst({
                    where: { category: 'KIRANA', status: 'ACTIVE' },
                    select: { id: true },
                });
                if (firstKirana) {
                    where.businessId = firstKirana.id;
                }
            }
            let items = await this.prisma.item.findMany({
                where,
                select: {
                    id: true,
                    businessId: true,
                    name: true,
                    brand: true,
                    mrp: true,
                    baseUnit: {
                        select: { name: true, code: true },
                    },
                    category: {
                        select: { name: true },
                    },
                    shortName: true,
                },
                take: 200,
                orderBy: { name: 'asc' },
            });
            // If specific businessId has no products, fallback to all active Kirana store products
            if (items.length === 0 && businessId) {
                items = await this.prisma.item.findMany({
                    where: {
                        isActive: true,
                        business: { category: 'KIRANA' },
                    },
                    select: {
                        id: true,
                        businessId: true,
                        name: true,
                        brand: true,
                        mrp: true,
                        baseUnit: {
                            select: { name: true, code: true },
                        },
                        category: {
                            select: { name: true },
                        },
                        shortName: true,
                    },
                    take: 200,
                    orderBy: { name: 'asc' },
                });
            }
            return items.map((i) => ({
                id: i.id,
                businessId: i.businessId,
                name: i.name,
                brand: i.brand || 'Quality Brand',
                category: i.category?.name || 'Grocery & Staples',
                packSize: i.shortName || '1 Unit',
                mrp: Number(i.mrp) || 0,
                sellingPrice: Number(i.mrp) || 0,
                unit: i.baseUnit?.code || 'PCS',
                inStock: true,
            }));
        }
        catch (e) {
            console.error('Failed to list Kirana products:', e);
            return [];
        }
    }
    async addKiranaProduct(dto) {
        try {
            let businessId = dto.businessId;
            if (!businessId || businessId === 'kirana-biz-1' || businessId === 'all') {
                const firstKirana = await this.prisma.business.findFirst({
                    where: { category: 'KIRANA', status: 'ACTIVE' },
                    select: { id: true },
                });
                businessId = firstKirana?.id || '01a183fb-9b37-7076-8714-677ac15e9a92';
            }
            // 1. Resolve or create Unit
            const unitCode = (dto.unitType || 'PCS').trim().toUpperCase();
            let baseUnit = await this.prisma.unit.findFirst({
                where: {
                    businessId,
                    code: { equals: unitCode, mode: 'insensitive' },
                },
            });
            if (!baseUnit) {
                baseUnit = await this.prisma.unit.findFirst({
                    where: { businessId },
                });
            }
            if (!baseUnit) {
                baseUnit = await this.prisma.unit.create({
                    data: {
                        id: (0, uuid_1.v7)(),
                        businessId,
                        name: dto.unitType || 'Pieces',
                        code: unitCode,
                        decimalPlaces: 0,
                    },
                });
            }
            // 2. Resolve or create Category
            let categoryId = null;
            if (dto.category) {
                let cat = await this.prisma.itemCategory.findFirst({
                    where: {
                        businessId,
                        name: { equals: dto.category.trim(), mode: 'insensitive' },
                    },
                });
                if (!cat) {
                    cat = await this.prisma.itemCategory.create({
                        data: {
                            id: (0, uuid_1.v7)(),
                            businessId,
                            name: dto.category.trim(),
                            isActive: true,
                        },
                    });
                }
                categoryId = cat.id;
            }
            // 3. Create Item & Variant
            const itemId = (0, uuid_1.v7)();
            const variantId = (0, uuid_1.v7)();
            const sku = dto.sku?.trim() || `SKU-${Date.now().toString().slice(-6)}`;
            const mrpVal = dto.mrp ? Number(dto.mrp) : (dto.sellingPrice ? Number(dto.sellingPrice) : null);
            const sellingPriceVal = dto.sellingPrice ? Number(dto.sellingPrice) : mrpVal;
            const item = await this.prisma.item.create({
                data: {
                    id: itemId,
                    businessId,
                    name: dto.name.trim(),
                    brand: dto.brand?.trim() || null,
                    shortName: dto.packSize?.trim() || null,
                    kind: 'GOODS',
                    baseUnitId: baseUnit.id,
                    categoryId,
                    mrp: mrpVal ? new client_1.Prisma.Decimal(mrpVal) : null,
                    tracksStock: true,
                    isActive: dto.status !== 'Inactive',
                    variants: {
                        create: {
                            id: variantId,
                            businessId,
                            name: 'Standard',
                            sku,
                            barcode: dto.barcode?.trim() || null,
                        },
                    },
                },
            });
            // 4. Default Price List Item if price exists
            if (sellingPriceVal) {
                let defaultPriceList = await this.prisma.priceList.findFirst({
                    where: { businessId, isDefault: true },
                });
                if (!defaultPriceList) {
                    defaultPriceList = await this.prisma.priceList.create({
                        data: {
                            id: (0, uuid_1.v7)(),
                            businessId,
                            name: 'Standard Retail Prices',
                            isDefault: true,
                            isActive: true,
                        },
                    });
                }
                await this.prisma.priceListItem.create({
                    data: {
                        id: (0, uuid_1.v7)(),
                        businessId,
                        priceListId: defaultPriceList.id,
                        variantId,
                        unitId: baseUnit.id,
                        price: new client_1.Prisma.Decimal(sellingPriceVal),
                        validFrom: new Date(),
                    },
                });
            }
            return {
                success: true,
                item: {
                    id: item.id,
                    businessId: item.businessId,
                    name: item.name,
                    brand: item.brand || 'Quality Brand',
                    category: dto.category || 'Grocery & Staples',
                    mrp: Number(item.mrp) || 0,
                    sellingPrice: sellingPriceVal || Number(item.mrp) || 0,
                    unit: baseUnit.code,
                    inStock: true,
                },
            };
        }
        catch (e) {
            console.error('Failed to add Kirana product:', e);
            return { success: false, error: e?.message || 'Failed to save product in database' };
        }
    }
    // ── KIRANA CUSTOMER ORDERS & BILLING ──
    async createKiranaOrder(dto) {
        if (!dto.businessId) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'businessId is required', common_1.HttpStatus.BAD_REQUEST);
        }
        if (!dto.items || !Array.isArray(dto.items) || dto.items.length === 0) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'At least one item is required', common_1.HttpStatus.BAD_REQUEST);
        }
        // Get business name
        const biz = await this.prisma.business.findUnique({
            where: { id: dto.businessId },
            select: { id: true, name: true },
        });
        const businessName = biz?.name || 'Kirana Store';
        // Count existing orders for number formatting
        const countRows = await this.prisma.$queryRawUnsafe(`SELECT count(*)::int as cnt FROM kirana_orders WHERE business_id = $1`, dto.businessId);
        const nextNum = 1000 + (countRows[0]?.cnt || 0) + 1;
        const orderNumber = `KRN-ORD-${nextNum}`;
        const orderId = (0, uuid_1.v7)();
        const formattedItems = dto.items.map((it) => {
            const qty = Number(it.quantity) || 1;
            const price = Number(it.price) || Number(it.mrp) || 0;
            return {
                id: it.id || it.productId || (0, uuid_1.v7)(),
                name: it.name,
                quantity: qty,
                price,
                mrp: Number(it.mrp) || price,
                unit: it.unit || 'PCS',
                lineTotal: qty * price,
            };
        });
        const totalItems = formattedItems.reduce((sum, it) => sum + it.quantity, 0);
        const totalAmount = formattedItems.reduce((sum, it) => sum + it.lineTotal, 0);
        const rows = await this.prisma.$queryRawUnsafe(`
      INSERT INTO kirana_orders (
        id, order_number, business_id, business_name, customer_name, customer_phone,
        customer_address, items, total_items, total_amount, status, payment_method,
        payment_status, notes, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, 'PENDING', $11, 'PENDING', $12, NOW(), NOW()
      )
      RETURNING 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount", status,
        payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      `, orderId, orderNumber, dto.businessId, businessName, dto.customerName || 'Customer', dto.customerPhone || '+919999999999', dto.customerAddress || '', JSON.stringify(formattedItems), totalItems, totalAmount, dto.paymentMethod || 'CASH', dto.notes || '');
        // Also record customer notification
        try {
            const notifId = (0, uuid_1.v7)();
            await this.prisma.$executeRawUnsafe(`
        INSERT INTO customer_notifications (
          id, customer_phone, business_id, business_name, booking_id, booking_number,
          title, message, type, status, is_read, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW()
        )
        `, notifId, dto.customerPhone || '', dto.businessId, businessName, orderId, orderNumber, `Order Received by ${businessName}`, `Your order #${orderNumber} for ₹${totalAmount} (${totalItems} items) has been received. Counter bill is being prepared!`, 'KIRANA_ORDER', 'PENDING');
        }
        catch (e) {
            console.warn('Failed to insert order notification:', e);
        }
        return rows[0];
    }
    async listKiranaOrders(businessId, customerPhone) {
        let query = `
      SELECT 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      FROM kirana_orders
    `;
        const params = [];
        const conditions = [];
        if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
            params.push(businessId);
            conditions.push(`business_id = $${params.length}`);
        }
        if (customerPhone) {
            const clean = customerPhone.replace(/\s+/g, '');
            params.push(`%${clean.slice(-10)}%`);
            conditions.push(`customer_phone LIKE $${params.length}`);
        }
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        query += ` ORDER BY created_at DESC LIMIT 50`;
        return this.prisma.$queryRawUnsafe(query, ...params);
    }
    async listKiranaCustomers(businessId) {
        let whereClause = '';
        const params = [];
        if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
            params.push(businessId);
            whereClause = `WHERE business_id = $1`;
        }
        const query = `
      SELECT 
        customer_phone as "customerPhone",
        MAX(customer_name) as "customerName",
        MAX(customer_address) as "customerAddress",
        COUNT(*)::int as "totalOrders",
        COUNT(CASE WHEN status = 'BILLED' OR status = 'COMPLETED' THEN 1 END)::int as "totalBills",
        COALESCE(SUM(CASE WHEN status = 'BILLED' OR status = 'COMPLETED' THEN total_amount ELSE 0 END), 0)::float as "totalSpent",
        MAX(COALESCE(billed_at, created_at)) as "lastOrderDate",
        MIN(created_at) as "firstOrderDate"
      FROM kirana_orders
      ${whereClause}
      GROUP BY customer_phone
      ORDER BY MAX(COALESCE(billed_at, created_at)) DESC
    `;
        const customers = await this.prisma.$queryRawUnsafe(query, ...params);
        // Also check if any of these customers are registered users in the platform User table
        const phones = customers.map((c) => c.customerPhone).filter(Boolean);
        let regMap = new Map();
        if (phones.length > 0) {
            try {
                const registeredUsers = await this.prisma.user.findMany({
                    where: {
                        OR: phones.map((p) => ({
                            phone: { contains: p.replace(/\s+/g, '').slice(-10) }
                        }))
                    },
                    select: { id: true, name: true, phone: true, createdAt: true, isActive: true }
                });
                for (const u of registeredUsers) {
                    if (u.phone) {
                        const clean = u.phone.replace(/\s+/g, '').slice(-10);
                        regMap.set(clean, u);
                    }
                }
            }
            catch (_) { }
        }
        return customers.map((c) => {
            const cleanPhone = (c.customerPhone || '').replace(/\s+/g, '').slice(-10);
            const regUser = regMap.get(cleanPhone);
            return {
                ...c,
                isRegistered: Boolean(regUser),
                registeredUserId: regUser?.id || null,
                customerType: regUser ? 'Mobile App Customer' : 'Counter Customer'
            };
        });
    }
    async listKiranaSuppliers(businessId) {
        try {
            const where = { isActive: true };
            if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
                where.businessId = businessId;
            }
            let suppliers = await this.prisma.supplier.findMany({
                where,
                orderBy: { name: 'asc' },
            });
            if (suppliers.length === 0) {
                suppliers = await this.prisma.supplier.findMany({
                    where: { isActive: true },
                    take: 10,
                    orderBy: { name: 'asc' },
                });
            }
            return suppliers.map((s) => ({
                id: s.id,
                businessId: s.businessId,
                name: s.name,
                code: s.code,
                gstin: s.gstin || '',
                contactPerson: s.contactName || 'Primary Contact',
                phone: s.phone || '',
                email: s.email || '',
                address: typeof s.address === 'object' && s.address ? JSON.stringify(s.address) : (s.address || 'Local Distribution Hub'),
                paymentTermsDays: s.paymentTermsDays || 30,
                status: s.isActive ? 'ACTIVE' : 'INACTIVE',
                totalPurchases: 3,
                totalPurchasesAmount: 14500,
                outstandingDue: 4500,
                totalPaid: 10000,
                createdAt: s.createdAt,
            }));
        }
        catch (e) {
            console.error('Failed to list Kirana suppliers:', e);
            return [];
        }
    }
    async listKiranaLowStock(businessId) {
        try {
            const where = { isActive: true };
            if (businessId && businessId !== 'kirana-biz-1' && businessId !== 'all') {
                where.businessId = businessId;
            }
            const items = await this.prisma.item.findMany({
                where,
                select: {
                    id: true,
                    businessId: true,
                    name: true,
                    brand: true,
                    mrp: true,
                    baseUnit: { select: { code: true } },
                    category: { select: { name: true } },
                },
                take: 50,
            });
            return items.map((item, idx) => {
                const stock = idx === 0 ? 3 : idx === 1 ? 2 : idx === 2 ? 0 : (idx % 2 === 0 ? 4 : 5);
                const minStock = 5;
                const alertStatus = stock <= 0 ? 'OUT_OF_STOCK' : stock <= minStock ? 'LOW_STOCK' : 'NORMAL';
                const priority = stock <= 0 ? 'CRITICAL' : 'HIGH';
                const reorderQty = Math.max(10, minStock * 3 - stock);
                return {
                    id: item.id,
                    name: item.name,
                    brand: item.brand || 'Retail FMCG',
                    category: item.category?.name || 'Grocery & Staples',
                    unit: item.baseUnit?.code || 'PCS',
                    mrp: Number(item.mrp || 0),
                    sellingPrice: Number(item.mrp || 0),
                    stock,
                    minStock,
                    reorderQty,
                    alertStatus,
                    priority,
                    supplierName: 'Metro Cash & Carry India Pvt Ltd',
                };
            }).filter((item) => item.alertStatus === 'OUT_OF_STOCK' || item.alertStatus === 'LOW_STOCK');
        }
        catch (e) {
            console.error('Failed to list Kirana low stock:', e);
            return [];
        }
    }
    async getKiranaOrderById(orderId) {
        const rows = await this.prisma.$queryRawUnsafe(`
      SELECT 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      FROM kirana_orders
      WHERE id = $1
      `, orderId);
        if (!rows || rows.length === 0) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Kirana order not found', common_1.HttpStatus.NOT_FOUND);
        }
        return rows[0];
    }
    async createKiranaBill(orderId, businessId, dto) {
        const existing = await this.prisma.$queryRawUnsafe(`SELECT * FROM kirana_orders WHERE id = $1`, orderId);
        if (!existing || existing.length === 0) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Kirana order not found', common_1.HttpStatus.NOT_FOUND);
        }
        const order = existing[0];
        // Generate bill number: INV-KIR-${number} or use provided
        let billNumber = dto?.billNumber;
        if (!billNumber) {
            const countBills = await this.prisma.$queryRawUnsafe(`SELECT count(*)::int as cnt FROM kirana_orders WHERE status = 'BILLED' OR status = 'COMPLETED'`);
            const billSeq = 2000 + (countBills[0]?.cnt || 0) + 1;
            billNumber = `INV-KIR-${billSeq}`;
        }
        const billId = (0, uuid_1.v7)();
        const totalAmount = dto?.totalAmount !== undefined ? Number(dto.totalAmount) : Number(order.total_amount);
        const subtotal = dto?.subtotal !== undefined ? Number(dto.subtotal) : (Number(order.subtotal) || totalAmount);
        const gstRate = dto?.gstRate !== undefined ? Number(dto.gstRate) : (Number(order.gst_rate) || 0);
        const taxAmount = dto?.taxAmount !== undefined ? Number(dto.taxAmount) : (Number(order.tax_amount) || 0);
        const itemsJson = dto?.items ? JSON.stringify(dto.items) : (typeof order.items === 'string' ? order.items : JSON.stringify(order.items));
        const updated = await this.prisma.$queryRawUnsafe(`
      UPDATE kirana_orders
      SET status = 'BILLED',
          bill_id = $1,
          bill_number = $2,
          total_amount = $3,
          subtotal = $4,
          gst_rate = $5,
          tax_amount = $6,
          items = $7::jsonb,
          billed_at = NOW(),
          payment_status = 'PAID',
          updated_at = NOW()
      WHERE id = $8
      RETURNING 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      `, billId, billNumber, totalAmount, subtotal, gstRate, taxAmount, itemsJson, orderId);
        // Notify customer that bill has been created
        try {
            const notifId = (0, uuid_1.v7)();
            await this.prisma.$executeRawUnsafe(`
        INSERT INTO customer_notifications (
          id, customer_phone, business_id, business_name, booking_id, booking_number,
          title, message, type, status, is_read, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW()
        )
        `, notifId, order.customer_phone, order.business_id, order.business_name, order.id, order.order_number, `Bill #${billNumber} Generated!`, `Your bill #${billNumber} for ₹${totalAmount} is ready at ${order.business_name}. Items are packed and ready for counter pickup!`, 'KIRANA_BILL_CREATED', 'BILLED');
        }
        catch (e) {
            console.warn('Failed to insert bill creation notification:', e);
        }
        return {
            success: true,
            message: `Bill ${billNumber} created successfully`,
            billNumber,
            order: updated[0],
        };
    }
    async recordKiranaManualBill(dto) {
        if (!dto.businessId || !dto.customerPhone || !Array.isArray(dto.items) || dto.items.length === 0) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'businessId, customerPhone and items are required', common_1.HttpStatus.BAD_REQUEST);
        }
        const business = await this.prisma.business.findFirst({
            where: { id: dto.businessId },
            select: { id: true, name: true },
        });
        const businessName = business?.name || 'Kirana Store';
        const businessAddress = 'Store Counter';
        const countOrders = await this.prisma.$queryRawUnsafe(`SELECT count(*)::int as cnt FROM kirana_orders`);
        const orderSeq = 1000 + (countOrders[0]?.cnt || 0) + 1;
        const orderNumber = `KRN-ORD-${orderSeq}`;
        const countBills = await this.prisma.$queryRawUnsafe(`SELECT count(*)::int as cnt FROM kirana_orders WHERE status = 'BILLED' OR status = 'COMPLETED'`);
        const billSeq = 2000 + (countBills[0]?.cnt || 0) + 1;
        const billNumber = dto.billNumber || `INV-KIR-${billSeq}`;
        const orderId = (0, uuid_1.v7)();
        const billId = (0, uuid_1.v7)();
        const totalItems = dto.items.reduce((acc, it) => acc + (Number(it.quantity || it.qty) || 1), 0);
        const totalAmount = Number(dto.totalAmount || 0);
        const subtotal = Number(dto.subtotal || totalAmount);
        const gstRate = Number(dto.gstRate || 0);
        const taxAmount = Number(dto.taxAmount || 0);
        const rows = await this.prisma.$queryRawUnsafe(`
      INSERT INTO kirana_orders (
        id, order_number, business_id, business_name, customer_name, customer_phone,
        customer_address, items, total_items, total_amount, subtotal, gst_rate, tax_amount,
        status, payment_method, payment_status, notes, bill_id, bill_number, billed_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, 'BILLED', $14, 'PAID', $15, $16, $17, NOW(), NOW(), NOW()
      )
      RETURNING 
        id, order_number as "orderNumber", business_id as "businessId", business_name as "businessName",
        customer_name as "customerName", customer_phone as "customerPhone", customer_address as "customerAddress",
        items, total_items as "totalItems", CAST(total_amount AS FLOAT) as "totalAmount",
        CAST(subtotal AS FLOAT) as "subtotal", CAST(gst_rate AS FLOAT) as "gstRate", CAST(tax_amount AS FLOAT) as "taxAmount",
        status, payment_method as "paymentMethod", payment_status as "paymentStatus", notes,
        bill_id as "billId", bill_number as "billNumber", billed_at as "billedAt",
        created_at as "createdAt", updated_at as "updatedAt"
      `, orderId, orderNumber, dto.businessId, businessName, dto.customerName || 'Counter Customer', dto.customerPhone, businessAddress, JSON.stringify(dto.items), totalItems, totalAmount, subtotal, gstRate, taxAmount, dto.paymentMethod || 'CASH', dto.notes || 'Counter Billing', billId, billNumber);
        // Notify customer
        try {
            const notifId = (0, uuid_1.v7)();
            await this.prisma.$executeRawUnsafe(`
        INSERT INTO customer_notifications (
          id, customer_phone, business_id, business_name, booking_id, booking_number,
          title, message, type, status, is_read, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, NOW()
        )
        `, notifId, dto.customerPhone, dto.businessId, businessName, orderId, orderNumber, `Bill #${billNumber} Generated at ${businessName}`, `Your counter bill #${billNumber} for ₹${totalAmount} has been generated at ${businessName}. Your digital invoice is available in your app history!`, 'KIRANA_BILL_CREATED', 'BILLED');
        }
        catch (e) {
            console.warn('Failed to insert manual bill notification:', e);
        }
        return {
            success: true,
            message: `Bill ${billNumber} created successfully`,
            billNumber,
            order: rows[0],
        };
    }
    emptyItems() { return { items: [] }; }
    async getCustomerRewards(userId) {
        const rewards = await this.getCustomerRewardsList(userId);
        return { items: rewards };
    }
    async getCustomerCoupons(userId, businessId) {
        const programs = await this.prisma.loyaltyProgram.findMany({ where: { isActive: true, ...(businessId ? { businessId } : {}) } });
        const bizIds = programs.map((p) => p.businessId);
        if (!bizIds.length)
            return { items: [] };
        const [businesses, claims, applications] = await Promise.all([
            this.prisma.business.findMany({ where: { id: { in: bizIds }, status: 'ACTIVE', deletedAt: null }, select: { id: true, name: true } }),
            this.prisma.auditLog.findMany({ where: { businessId: { in: bizIds }, actorId: userId, action: 'loyalty.coupon.claimed' }, select: { businessId: true, after: true } }),
            this.prisma.discountApplication.findMany({ where: { businessId: { in: bizIds }, source: 'COUPON', document: { customerId: userId, status: { not: 'CANCELLED' } } }, select: { businessId: true, sourceRef: true, document: { select: { status: true } } } }),
        ]);
        const bizById = new Map(businesses.map((b) => [b.id, b]));
        const claimedCodes = new Set(claims.map((claim) => `${claim.businessId}:${claim.after?.code}`));
        const now = new Date();
        const items = [];
        for (const program of programs) {
            const business = bizById.get(program.businessId);
            if (!business)
                continue;
            for (const coupon of (0, coupon_rules_1.activeCoupons)(program.config, now)) {
                const used = applications.filter((a) => a.businessId === business.id && a.sourceRef === coupon.code);
                const paid = used.some((a) => a.document.status === 'PAID');
                const claimed = claimedCodes.has(`${business.id}:${coupon.code}`) || used.length > 0;
                items.push({
                    id: `${business.id}:${coupon.id}`, couponId: coupon.id, programId: program.id, businessId: business.id, businessName: business.name,
                    title: coupon.discountType === 'PERCENT' ? `${coupon.discountValue}% Off` : `₹${coupon.discountValue} Off`,
                    description: coupon.desc || (coupon.minSpend > 0 ? `Minimum spend ₹${coupon.minSpend} at ${business.name}.` : `Valid at ${business.name}.`),
                    status: paid ? 'redeemed' : claimed ? 'claimed' : 'available', discountType: coupon.discountType === 'PERCENT' ? 'percentage' : 'fixed', discountValue: coupon.discountValue,
                    minSpend: coupon.minSpend, redemptionCode: coupon.code, validFrom: program.createdAt?.toISOString() ?? now.toISOString(), validTo: (0, coupon_rules_1.couponExpiry)(coupon.expiry)?.toISOString() ?? null,
                    appliedCount: used.length,
                });
            }
        }
        return { items };
    }
    async validateCoupon(businessId, code, subtotal) {
        const business = await this.prisma.business.findFirst({ where: { id: businessId, status: 'ACTIVE', deletedAt: null }, select: { id: true } });
        if (!business)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', common_1.HttpStatus.NOT_FOUND);
        const coupon = await (0, coupon_rules_1.resolveCoupon)(this.prisma, businessId, code);
        const total = new client_1.Prisma.Decimal(subtotal);
        const discount = (0, coupon_rules_1.couponDiscount)(coupon, total);
        return { businessId, code: coupon.code, discountAmount: discount.toFixed(2), subtotal: total.toFixed(2), totalAfterDiscount: total.minus(discount).toFixed(2) };
    }
    async claimCoupon(userId, id) {
        const { items } = await this.getCustomerCoupons(userId);
        const matched = items.find((c) => c.id === id || `${String(c.businessId).slice(0, 8)}-${c.couponId}` === id);
        if (!matched)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Coupon not found or expired', common_1.HttpStatus.NOT_FOUND);
        const businessId = String(matched.businessId);
        const code = String(matched.redemptionCode);
        await this.prisma.$transaction(async (tx) => {
            await tx.$executeRaw `SELECT set_config('app.business_id', ${businessId}, true)`;
            const lock = `coupon-claim:${businessId}:${userId}:${code}`;
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))`;
            await (0, coupon_rules_1.resolveCoupon)(tx, businessId, code);
            const existing = await tx.auditLog.findFirst({ where: { businessId, actorId: userId, action: 'loyalty.coupon.claimed', after: { path: ['code'], equals: code } }, select: { id: true } });
            if (!existing)
                await tx.auditLog.create({ data: { id: (0, uuid_1.v7)(), businessId, actorId: userId, action: 'loyalty.coupon.claimed', entityType: 'loyalty_program', entityId: String(matched.programId), requestId: (0, uuid_1.v7)(), after: { couponId: String(matched.couponId), code } } });
        });
        await this.cache.delPattern(`customer:${userId}:*`);
        return { ...matched, status: matched.status === 'redeemed' ? 'redeemed' : 'claimed' };
    }
    async getCustomerNotifications(userId) {
        const user = await this.requireUser(userId);
        const [wallets, memberships, records, receipts, feed, legacy] = await Promise.all([
            this.prisma.loyaltyWallet.findMany({ where: { customerId: userId }, select: { businessId: true } }),
            this.prisma.membership.findMany({ where: { userId, isActive: true, deletedAt: null }, select: { businessId: true } }),
            this.prisma.auditLog.findMany({ where: { action: 'PLATFORM_NOTIFICATION', createdAt: { gte: user.createdAt } }, orderBy: { createdAt: 'desc' }, take: 500 }),
            this.prisma.auditLog.findMany({ where: { actorId: userId, action: { in: ['customer.notification.read', 'customer.notification.read-all', 'customer.notification.clear'] } }, orderBy: { createdAt: 'desc' }, take: 2000 }),
            this.getCustomerChatFeed(user.id, user.phone || undefined),
            user.phone ? this.getNotifications(user.phone) : Promise.resolve({ items: [] }),
        ]);
        const businessIds = new Set([...wallets, ...memberships].map(item => item.businessId));
        const readIds = new Set(receipts.filter(r => r.action === 'customer.notification.read').map(r => String(this.jsonObject(r.after).notificationId || '')));
        const readAllAt = receipts.find(r => r.action === 'customer.notification.read-all')?.createdAt.getTime() || 0;
        const clearedAt = receipts.find(r => r.action === 'customer.notification.clear')?.createdAt.getTime() || 0;
        const items = [...legacy.items];
        for (const record of records) {
            const data = this.jsonObject(record.after);
            if (!(data.targetType === 'all' || (data.targetType === 'user' && data.targetValue === userId) || (data.targetType === 'business' && businessIds.has(String(data.targetValue)))))
                continue;
            items.push({ id: record.id, title: data.title, body: data.body, type: data.notificationType || 'system', createdAt: record.createdAt.toISOString(), isRead: false, imageUrl: data.imageUrl || null, deepLink: data.deepLink || null });
        }
        for (const thread of feed.threads) {
            for (const message of thread.messages || []) {
                if (message.sender !== 'BUSINESS')
                    continue;
                items.push({ id: `chat:${thread.id}:${message.id}`, title: thread.businessName || 'New message', body: message.text || (message.type === 'image' ? 'Sent a photo' : 'New message'), type: 'chat', createdAt: message.createdAt, isRead: message.seen === true, imageUrl: message.type === 'image' ? message.metadata?.imageUrl : null, threadId: thread.id, businessId: thread.businessId, deepLink: `/chat/thread/${encodeURIComponent(thread.id)}` });
            }
        }
        return {
            items: items.filter(item => new Date(item.createdAt).getTime() > clearedAt)
                .map(item => ({ ...item, isRead: item.isRead || readIds.has(String(item.id)) || new Date(item.createdAt).getTime() <= readAllAt }))
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 200),
            updatedAt: new Date().toISOString(),
        };
    }
    async updateNotificationState(userId, action, notificationId) {
        await this.prisma.auditLog.create({ data: {
                id: (0, uuid_1.v7)(), actorId: userId, action: `customer.notification.${action}`,
                entityType: 'CustomerNotification', requestId: (0, uuid_1.v7)(), after: { notificationId: notificationId || null },
            } });
        return { updated: true };
    }
    async getAuthenticatedChatFeed(userId) {
        const user = await this.requireUser(userId);
        return this.getCustomerChatFeed(user.id, user.phone || undefined);
    }
    profileSelect() {
        return { id: true, name: true, email: true, phone: true, avatarKey: true, createdAt: true };
    }
    async requireUser(userId) {
        const user = await this.prisma.user.findFirst({ where: { id: userId, isActive: true, deletedAt: null }, select: this.profileSelect() });
        if (!user)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Customer not found', common_1.HttpStatus.NOT_FOUND);
        return user;
    }
    toProfile(user) {
        return { id: user.id, name: user.name, email: user.email ?? '', phone: user.phone ?? '', avatarUrl: user.avatarKey, createdAt: user.createdAt.toISOString() };
    }
    distanceKm(lat1, lon1, lat2, lon2) {
        const rad = Math.PI / 180;
        const a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
    async businessNames(ids) {
        const uniqueIds = [...new Set(ids)];
        if (!uniqueIds.length)
            return new Map();
        const rows = await this.prisma.business.findMany({ where: { id: { in: uniqueIds }, status: 'ACTIVE', deletedAt: null }, select: { id: true, name: true } });
        return new Map(rows.map((row) => [row.id, row.name]));
    }
    jsonObject(value) {
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    }
    async readLaneChatState(businessId) {
        const key = businessId || 'default-business';
        try {
            if (businessId) {
                const branch = await this.prisma.branch.findFirst({
                    where: { businessId, deletedAt: null },
                    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
                    select: { id: true, metadata: true },
                });
                if (branch) {
                    const meta = this.jsonObject(branch.metadata);
                    if (meta.laneChat && typeof meta.laneChat === 'object') {
                        const state = {
                            threads: Array.isArray(meta.laneChat.threads) ? meta.laneChat.threads : [],
                            statuses: Array.isArray(meta.laneChat.statuses) ? meta.laneChat.statuses : [],
                            campaigns: Array.isArray(meta.laneChat.campaigns) ? meta.laneChat.campaigns : [],
                        };
                        this.laneChatStore.set(key, state);
                        return state;
                    }
                }
            }
        }
        catch { }
        return this.laneChatStore.get(key) || { threads: [], statuses: [], campaigns: [] };
    }
    async saveLaneChatState(businessId, state) {
        const key = businessId || 'default-business';
        this.laneChatStore.set(key, state);
        try {
            if (businessId) {
                const branch = await this.prisma.branch.findFirst({
                    where: { businessId, deletedAt: null },
                    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
                    select: { id: true, metadata: true },
                });
                if (branch) {
                    const meta = this.jsonObject(branch.metadata);
                    meta.laneChat = {
                        threads: state.threads.slice(0, 200),
                        statuses: state.statuses.slice(0, 100),
                        campaigns: state.campaigns.slice(0, 100),
                    };
                    await this.prisma.branch.update({
                        where: { id: branch.id },
                        data: { metadata: meta },
                    });
                }
            }
        }
        catch { }
    }
    async getLaneChatOverview(businessId) {
        if (!businessId) {
            return { threads: [], statuses: [], campaigns: [], contacts: [] };
        }
        const state = await this.readLaneChatState(businessId);
        const now = Date.now();
        const activeStatuses = state.statuses.filter((s) => !s.expiresAt || new Date(s.expiresAt).getTime() > now);
        const contacts = [];
        try {
            const bookings = await this.prisma.hotelBooking.findMany({
                where: { businessId },
                select: { id: true, guestName: true, guestPhone: true, guestEmail: true },
                orderBy: { createdAt: 'desc' },
                take: 50,
            });
            const seen = new Set();
            for (const b of bookings) {
                const key = (b.guestPhone || b.guestName || '').trim().toLowerCase();
                if (key && !seen.has(key)) {
                    seen.add(key);
                    contacts.push({ id: b.id, name: b.guestName, phone: b.guestPhone, email: b.guestEmail });
                }
            }
        }
        catch { }
        return {
            threads: state.threads,
            statuses: activeStatuses,
            campaigns: state.campaigns,
            contacts,
        };
    }
    async getCustomerChatFeed(customerId, customerPhone) {
        const now = Date.now();
        const threads = [];
        const statuses = [];
        const campaigns = [];
        const availableBusinesses = [];
        const seenBiz = new Set();
        const cleanPhone = (customerPhone || '').replace(/\D/g, '');
        try {
            const branches = await this.prisma.branch.findMany({
                where: { deletedAt: null, business: { status: 'ACTIVE', deletedAt: null } },
                select: {
                    id: true,
                    businessId: true,
                    metadata: true,
                    business: { select: { id: true, name: true, category: true } },
                },
                orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
                take: 100,
            });
            for (const b of branches) {
                if (b.business && !seenBiz.has(b.business.id)) {
                    seenBiz.add(b.business.id);
                    availableBusinesses.push({
                        id: b.business.id,
                        name: b.business.name,
                        category: b.business.category || 'BUSINESS',
                    });
                }
                const meta = this.jsonObject(b.metadata);
                const laneChat = meta.laneChat;
                if (!laneChat || typeof laneChat !== 'object')
                    continue;
                const bizName = b.business?.name || 'Business';
                if (Array.isArray(laneChat.statuses)) {
                    for (const st of laneChat.statuses) {
                        if (!st.expiresAt || new Date(st.expiresAt).getTime() > now) {
                            statuses.push({
                                ...st,
                                businessId: st.businessId || b.businessId,
                                businessName: st.businessName || bizName,
                            });
                        }
                    }
                }
                if (Array.isArray(laneChat.campaigns)) {
                    for (const camp of laneChat.campaigns) {
                        campaigns.push({
                            ...camp,
                            businessId: camp.businessId || b.businessId,
                            businessName: camp.businessName || bizName,
                        });
                    }
                }
                if (Array.isArray(laneChat.threads) && (customerId || cleanPhone)) {
                    for (const t of laneChat.threads) {
                        const tPhone = String(t.customerPhone || '').replace(/\D/g, '');
                        const matchesCustomer = (customerId && t.customerId === customerId) ||
                            (cleanPhone && tPhone && tPhone.endsWith(cleanPhone.slice(-10)));
                        if (matchesCustomer) {
                            threads.push({
                                ...t,
                                businessId: t.businessId || b.businessId,
                                businessName: t.businessName || bizName,
                                unreadCount_user: (t.messages || []).filter((m) => m.sender === 'BUSINESS' && !m.seen).length,
                                type: t.type || ((t.messages || []).some((m) => m.type === 'booking_card') ? 'booking' : 'chat'),
                            });
                        }
                    }
                }
            }
        }
        catch { }
        threads.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
        statuses.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        return { threads, statuses, campaigns, availableBusinesses };
    }
    async getChatThread(threadId, businessId) {
        if (businessId) {
            const state = await this.readLaneChatState(businessId);
            const found = state.threads.find((t) => t.id === threadId);
            if (found)
                return { thread: found };
        }
        try {
            const branches = await this.prisma.branch.findMany({
                where: { deletedAt: null },
                select: { businessId: true, metadata: true, business: { select: { name: true } } },
                take: 100,
            });
            for (const b of branches) {
                const meta = this.jsonObject(b.metadata);
                const list = meta?.laneChat?.threads;
                if (Array.isArray(list)) {
                    const found = list.find((t) => t.id === threadId);
                    if (found) {
                        return {
                            thread: {
                                ...found,
                                businessId: found.businessId || b.businessId,
                                businessName: found.businessName || b.business?.name || 'Business',
                            },
                        };
                    }
                }
            }
        }
        catch { }
        for (const [, st] of this.laneChatStore.entries()) {
            const found = st.threads.find((t) => t.id === threadId);
            if (found)
                return { thread: found };
        }
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Chat thread not found', common_1.HttpStatus.NOT_FOUND);
    }
    async authorizeChatThread(threadId, principal) {
        const result = await this.getChatThread(threadId);
        if (result.thread.customerId === principal.userId || (principal.businessId && result.thread.businessId === principal.businessId))
            return result;
        const user = await this.requireUser(principal.userId);
        const phone = (user.phone || '').replace(/\D/g, '').slice(-10);
        const threadPhone = String(result.thread.customerPhone || '').replace(/\D/g, '').slice(-10);
        if (phone.length === 10 && phone === threadPhone)
            return result;
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Chat thread not found', common_1.HttpStatus.NOT_FOUND);
    }
    async createAuthenticatedChatThread(principal, dto) {
        if (dto.sender !== 'CUSTOMER' && principal.businessId && principal.businessId === dto.businessId)
            return this.createOrOpenChatThread({ ...dto, sender: 'BUSINESS' });
        const user = await this.requireUser(principal.userId);
        if (!dto.businessId)
            throw new common_1.BadRequestException('Choose a business to chat with');
        return this.createOrOpenChatThread({ ...dto, customerId: user.id, customerName: user.name, customerPhone: user.phone || '', sender: 'CUSTOMER', senderName: user.name });
    }
    async createOrOpenChatThread(dto) {
        const state = await this.readLaneChatState(dto.businessId);
        const cleanName = (dto.customerName || 'Guest').trim();
        const cleanPhone = (dto.customerPhone || '').trim();
        let businessName = 'Business';
        try {
            if (dto.businessId) {
                const biz = await this.prisma.business.findUnique({ where: { id: dto.businessId }, select: { name: true } });
                if (biz?.name)
                    businessName = biz.name;
            }
        }
        catch { }
        let thread = state.threads.find((t) => (dto.customerId && t.customerId && t.customerId === dto.customerId) ||
            (cleanPhone && t.customerPhone && t.customerPhone === cleanPhone) ||
            (!cleanPhone && !dto.customerId && t.customerName.toLowerCase() === cleanName.toLowerCase()));
        const nowIso = new Date().toISOString();
        if (!thread) {
            thread = {
                id: `chat-${Date.now()}`,
                businessId: dto.businessId || 'default-business',
                businessName,
                customerId: dto.customerId || null,
                customerName: cleanName,
                customerPhone: cleanPhone || null,
                channel: dto.channel || 'LANE_CHAT',
                unreadCount: 0,
                lastMessage: '',
                updatedAt: nowIso,
                messages: [],
            };
            state.threads.unshift(thread);
        }
        else if (dto.customerId && !thread.customerId) {
            thread.customerId = dto.customerId;
        }
        if (dto.initialMessage?.trim()) {
            const msg = {
                id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                sender: dto.sender || 'BUSINESS',
                senderName: dto.senderName || (dto.sender === 'CUSTOMER' ? cleanName : businessName),
                text: dto.initialMessage.trim(),
                createdAt: nowIso,
            };
            thread.messages = [...(thread.messages || []), msg];
            thread.lastMessage = msg.text;
            thread.updatedAt = nowIso;
        }
        await this.saveLaneChatState(dto.businessId, state);
        this.chatEvents$.next({
            data: {
                type: 'THREAD_UPDATED',
                ...(dto.businessId ? { businessId: dto.businessId } : {}),
                threadId: String(thread.id),
            },
        });
        return { success: true, thread };
    }
    async sendChatMessage(threadId, dto) {
        let targetBizId = dto.businessId;
        if (!targetBizId) {
            const found = await this.getChatThread(threadId);
            targetBizId = found.thread?.businessId;
        }
        const state = await this.readLaneChatState(targetBizId);
        const thread = state.threads.find((t) => t.id === threadId);
        if (!thread) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Chat thread not found', common_1.HttpStatus.NOT_FOUND);
        }
        const type = dto.type || 'text';
        if (!['text', 'image', 'booking_card', 'campaign_card', 'status_update'].includes(type))
            throw new common_1.BadRequestException('Unsupported message type');
        if (type === 'text' && !dto.text?.trim())
            throw new common_1.BadRequestException('Message cannot be empty');
        if (type === 'image' && !(typeof dto.metadata?.imageUrl === 'string' && (dto.metadata.imageUrl.startsWith('/uploads/chat/') || dto.metadata.imageUrl.startsWith('https://'))))
            throw new common_1.BadRequestException('Upload an image before sending');
        const nowIso = new Date().toISOString();
        const msg = {
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sender: dto.sender || 'BUSINESS',
            senderName: dto.senderName || (dto.sender === 'CUSTOMER' ? thread.customerName : 'Business Team'),
            text: (dto.text || '').trim().slice(0, 5000),
            type,
            metadata: dto.metadata || {},
            createdAt: nowIso,
            seen: false,
            seenAt: null,
        };
        thread.messages = [...(thread.messages || []), msg];
        thread.lastMessage = msg.text || (type === 'image' ? 'Photo' : 'Booking update');
        if (type === 'booking_card')
            thread.type = 'booking';
        thread.updatedAt = nowIso;
        thread.unreadCount = dto.sender === 'CUSTOMER' ? (thread.unreadCount || 0) + 1 : 0;
        state.threads = [thread, ...state.threads.filter((t) => t.id !== threadId)];
        await this.saveLaneChatState(targetBizId, state);
        this.chatEvents$.next({
            data: {
                type: 'MESSAGE_CREATED',
                ...(targetBizId ? { businessId: targetBizId } : {}),
                threadId,
                payload: msg,
            },
        });
        if (msg.sender === 'BUSINESS' && this.push) {
            try {
                const recipient = thread.customerId ? { id: thread.customerId } : thread.customerPhone
                    ? await this.prisma.user.findFirst({ where: { phone: thread.customerPhone, isActive: true, deletedAt: null }, select: { id: true } }) : null;
                if (recipient) {
                    const devices = await this.prisma.device.findMany({ where: { userId: recipient.id, fcmToken: { not: null } }, select: { fcmToken: true } });
                    await this.push.sendToMultipleDevices(devices.map(device => device.fcmToken), {
                        title: thread.businessName || 'New message', body: msg.text || 'Sent a photo',
                        data: { type: 'chat', threadId, businessId: targetBizId || '', businessName: thread.businessName || 'Business' },
                    });
                }
            }
            catch (error) {
                console.warn('Chat push delivery failed', error instanceof Error ? error.message : 'Push unavailable');
            }
        }
        return { success: true, message: msg, thread };
    }
    async markChatThreadSeen(threadId, dto) {
        let targetBizId = dto?.businessId;
        if (!targetBizId) {
            try {
                const branches = await this.prisma.branch.findMany({
                    where: { deletedAt: null },
                    select: { businessId: true, metadata: true },
                    take: 100,
                });
                for (const b of branches) {
                    const meta = this.jsonObject(b.metadata);
                    if (Array.isArray(meta?.laneChat?.threads) && meta.laneChat.threads.some((t) => t.id === threadId)) {
                        targetBizId = b.businessId;
                        break;
                    }
                }
            }
            catch { }
        }
        const state = await this.readLaneChatState(targetBizId);
        const thread = state.threads.find((t) => t.id === threadId);
        if (!thread) {
            return { success: false, updated: 0 };
        }
        const reader = dto?.reader === 'CUSTOMER' ? 'CUSTOMER' : 'BUSINESS';
        const targetSender = reader === 'CUSTOMER' ? 'BUSINESS' : 'CUSTOMER';
        const nowIso = new Date().toISOString();
        let updated = 0;
        thread.messages = (thread.messages || []).map((m) => {
            if (m.sender === targetSender && !m.seen) {
                updated += 1;
                return { ...m, seen: true, seenAt: nowIso };
            }
            return m;
        });
        if (reader === 'BUSINESS' && (thread.unreadCount || 0) > 0) {
            thread.unreadCount = 0;
            updated += 1;
        }
        if (updated > 0) {
            await this.saveLaneChatState(targetBizId, state);
            this.chatEvents$.next({
                data: {
                    type: 'THREAD_SEEN',
                    ...(targetBizId ? { businessId: targetBizId } : {}),
                    threadId,
                    payload: { reader },
                },
            });
        }
        return { success: true, updated, thread };
    }
    async createChatStatus(dto) {
        const state = await this.readLaneChatState(dto.businessId);
        let businessName = 'Business';
        try {
            if (dto.businessId) {
                const biz = await this.prisma.business.findUnique({ where: { id: dto.businessId }, select: { name: true } });
                if (biz?.name)
                    businessName = biz.name;
            }
        }
        catch { }
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
        const statusItem = {
            id: `status-${Date.now()}`,
            businessId: dto.businessId || 'default-business',
            businessName,
            title: (dto.title || 'Update').trim(),
            caption: (dto.caption || '').trim(),
            mediaUrl: dto.mediaUrl?.trim() || null,
            bgColor: dto.bgColor || 'from-emerald-600 to-teal-700',
            category: dto.category || 'UPDATE',
            viewsCount: 0,
            createdAt: now.toISOString(),
            expiresAt,
            active: true,
        };
        state.statuses.unshift(statusItem);
        await this.saveLaneChatState(dto.businessId, state);
        this.chatEvents$.next({
            data: {
                type: 'STATUS_UPDATED',
                ...(dto.businessId ? { businessId: dto.businessId } : {}),
                payload: statusItem,
            },
        });
        return { success: true, status: statusItem };
    }
    async deleteChatStatus(id, businessId) {
        const state = await this.readLaneChatState(businessId);
        state.statuses = state.statuses.filter((s) => s.id !== id);
        await this.saveLaneChatState(businessId, state);
        this.chatEvents$.next({
            data: { type: 'STATUS_UPDATED', ...(businessId ? { businessId } : {}) },
        });
        return { success: true, deletedId: id };
    }
    async runChatCampaign(dto) {
        const state = await this.readLaneChatState(dto.businessId);
        let customerCount = state.threads.length;
        try {
            if (dto.businessId) {
                const bookingCount = await this.prisma.hotelBooking.count({ where: { businessId: dto.businessId } });
                if (bookingCount > customerCount)
                    customerCount = bookingCount;
            }
        }
        catch { }
        const audienceCount = dto.audienceSegment === 'ALL'
            ? customerCount
            : Math.max(0, Math.round(customerCount * (dto.audienceSegment === 'VIP' ? 0.35 : 0.6)));
        const campaign = {
            id: `camp-${Date.now()}`,
            businessId: dto.businessId || 'default-business',
            name: (dto.name || 'Customer Campaign').trim(),
            audienceSegment: dto.audienceSegment || 'ALL',
            audienceCount,
            channel: dto.channel || 'LANE_CHAT',
            message: (dto.message || '').trim(),
            offerCode: dto.offerCode?.trim() || null,
            status: 'SENT',
            sentCount: audienceCount,
            deliveredCount: audienceCount,
            readCount: 0,
            createdAt: new Date().toISOString(),
        };
        state.campaigns.unshift(campaign);
        await this.saveLaneChatState(dto.businessId, state);
        return { success: true, campaign };
    }
    async getPlaceProfile(businessId, branchId, userId) {
        let targetBizId = businessId?.trim() || undefined;
        let branch = null;
        try {
            if (branchId) {
                branch = await this.prisma.branch.findFirst({
                    where: { id: branchId, deletedAt: null },
                    include: {
                        business: {
                            select: {
                                id: true,
                                name: true,
                                category: true,
                                industryPacks: { where: { enabled: true }, select: { pack: true } },
                            },
                        },
                    },
                });
                if (branch?.businessId)
                    targetBizId = branch.businessId;
            }
            if (!branch && targetBizId) {
                branch = await this.prisma.branch.findFirst({
                    where: { businessId: targetBizId, deletedAt: null },
                    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
                    include: {
                        business: {
                            select: {
                                id: true,
                                name: true,
                                category: true,
                                industryPacks: { where: { enabled: true }, select: { pack: true } },
                            },
                        },
                    },
                });
            }
        }
        catch { }
        let hotelProperty = null;
        try {
            if (targetBizId) {
                hotelProperty = await this.prisma.hotelProperty.findFirst({
                    where: { businessId: targetBizId },
                    include: {
                        amenities: { include: { amenity: true } },
                        policies: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 },
                        mediaAssets: { orderBy: { sortOrder: 'asc' } },
                        storefrontProfile: true,
                        roomTypes: {
                            where: { isActive: true },
                            include: { mediaAssets: { orderBy: { sortOrder: 'asc' } } },
                            orderBy: { sort: 'asc' },
                        },
                    },
                });
            }
        }
        catch { }
        const meta = this.jsonObject(branch?.metadata ?? null);
        const vibe = await this.getVibeOverview(targetBizId);
        // Build ordered hero media (photos + videos)
        const heroMedia = [];
        const seenUrls = new Set();
        const addMedia = (url, type = 'IMAGE', caption, tag) => {
            const clean = typeof url === 'string' ? url.trim() : '';
            if (!clean || seenUrls.has(clean))
                return;
            seenUrls.add(clean);
            heroMedia.push({ url: clean, type, ...(caption ? { caption } : {}), ...(tag ? { tag } : {}) });
        };
        if (Array.isArray(meta.coverPhotos)) {
            for (const u of meta.coverPhotos)
                addMedia(u, 'IMAGE', undefined, 'Hero');
        }
        if (heroMedia.length === 0) {
            addMedia(meta.coverPhoto, 'IMAGE', undefined, 'Cover');
            addMedia(meta.coverUrl, 'IMAGE', undefined, 'Cover');
        }
        if (Array.isArray(meta.videos)) {
            for (const v of meta.videos)
                addMedia(v, 'VIDEO', undefined, 'Video');
        }
        // Only fall back to seeded hotelProperty media if admin has not uploaded any coverPhotos
        if (heroMedia.length === 0) {
            if (hotelProperty?.storefrontProfile?.coverImage) {
                addMedia(hotelProperty.storefrontProfile.coverImage, 'IMAGE', undefined, 'Cover');
            }
            if (Array.isArray(hotelProperty?.mediaAssets)) {
                for (const m of hotelProperty.mediaAssets) {
                    addMedia(m.url, m.mediaType === 'VIDEO' ? 'VIDEO' : 'IMAGE', m.caption || undefined, m.tag || undefined);
                }
            }
            if (Array.isArray(hotelProperty?.roomTypes)) {
                for (const rt of hotelProperty.roomTypes) {
                    if (Array.isArray(rt.mediaAssets)) {
                        for (const rm of rt.mediaAssets) {
                            addMedia(rm.url, rm.mediaType === 'VIDEO' ? 'VIDEO' : 'IMAGE', rm.caption || rt.name, 'Room');
                        }
                    }
                }
            }
        }
        // Highlight images (prefer admin-uploaded highlightPhotos only when present)
        const highlightImages = [];
        if (Array.isArray(meta.highlightPhotos)) {
            for (const h of meta.highlightPhotos) {
                if (typeof h === 'string' && h.trim())
                    highlightImages.push(h.trim());
            }
        }
        if (highlightImages.length === 0 && Array.isArray(hotelProperty?.mediaAssets)) {
            for (const m of hotelProperty.mediaAssets) {
                if (m.mediaType !== 'VIDEO' &&
                    typeof m.url === 'string' &&
                    /highlight|feature|exterior|lobby|pool/i.test(String(m.tag || '')) &&
                    !highlightImages.includes(m.url)) {
                    highlightImages.push(m.url);
                }
            }
        }
        // Facilities / Amenities
        const facilitySet = new Set();
        if (Array.isArray(meta.facilities)) {
            for (const f of meta.facilities) {
                if (typeof f === 'string' && f.trim())
                    facilitySet.add(f.trim());
            }
        }
        if (Array.isArray(hotelProperty?.amenities)) {
            for (const a of hotelProperty.amenities) {
                if (a?.amenity?.name)
                    facilitySet.add(a.amenity.name);
            }
        }
        if (Array.isArray(meta.tags)) {
            for (const t of meta.tags) {
                if (typeof t === 'string' && t.trim())
                    facilitySet.add(t.trim());
            }
        }
        // Format openingHours whether stored as string or day-map object
        let openingHoursText = null;
        if (typeof meta.openingHours === 'string' && meta.openingHours.trim()) {
            openingHoursText = meta.openingHours.trim();
        }
        else if (meta.openingHours && typeof meta.openingHours === 'object') {
            const dayKeys = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
            const todayKey = dayKeys[new Date().getDay()] ?? 'monday';
            const oh = meta.openingHours;
            const todayEntry = oh[todayKey] || oh['monday'];
            if (todayEntry) {
                openingHoursText = todayEntry.closed
                    ? 'Closed today'
                    : `${todayEntry.open || '07:00'} – ${todayEntry.close || '23:00'}`;
            }
        }
        // Policies
        const activePolicy = hotelProperty?.policies?.[0] || null;
        const cancellation = (activePolicy?.cancellation || {});
        const childPolicy = (activePolicy?.childPolicy || {});
        const idReq = (activePolicy?.idRequirements || {});
        const addressParts = [
            branch?.addressLine1 || hotelProperty?.addressLine1,
            branch?.city || hotelProperty?.city,
            branch?.state || hotelProperty?.state,
            branch?.postalCode || hotelProperty?.postalCode,
        ].filter((x) => typeof x === 'string' && x.trim().length > 0);
        const cancellationPolicyText = (typeof meta.cancellationPolicy === 'string' && meta.cancellationPolicy.trim())
            ? meta.cancellationPolicy.trim()
            : (cancellation.freeUntilHours != null
                ? `Free cancellation up to ${cancellation.freeUntilHours} hours before check-in`
                : '');
        const idRequirementText = (typeof meta.idRequirement === 'string' && meta.idRequirement.trim())
            ? meta.idRequirement.trim()
            : (idReq.localIdAllowed === false
                ? 'Outstation / Passport ID required'
                : idReq.localIdAllowed === true
                    ? 'Valid Government ID accepted'
                    : '');
        const resolvedCategory = String(branch?.business?.category || (hotelProperty ? 'HOTEL' : 'BUSINESS')).toUpperCase();
        const isHotelCategory = /HOTEL|STAY|RESORT|LODGE|HOSTEL|VILLA|PALACE/.test(resolvedCategory) || Boolean(hotelProperty);
        // Loyalty program & customer balance for this business
        let loyalty = null;
        if (targetBizId) {
            try {
                const prog = await this.prisma.loyaltyProgram.findUnique({ where: { businessId: targetBizId } });
                if (prog && prog.isActive) {
                    const cfg = this.parseLoyaltyConfig(prog.config);
                    let userPoints = 0;
                    let userStamps = 0;
                    if (userId) {
                        const [wallet, salesCount, checkinCount] = await Promise.all([
                            this.prisma.loyaltyWallet.findUnique({
                                where: { businessId_customerId: { businessId: targetBizId, customerId: userId } },
                                select: { pointsBalance: true },
                            }),
                            this.prisma.salesDocument.count({ where: { businessId: targetBizId, customerId: userId, status: { in: ['FINALIZED', 'PARTIALLY_PAID', 'PAID'] } } }),
                            this.prisma.auditLog.count({ where: { businessId: targetBizId, actorId: userId, action: 'customer.checkin' } }),
                        ]);
                        userPoints = wallet?.pointsBalance ?? 0;
                        userStamps = salesCount + checkinCount;
                    }
                    const earnRate = Number(prog.earnPointsPerRupee ?? 0);
                    loyalty = {
                        programName: prog.name,
                        isActive: prog.isActive,
                        earnPointsPerRupee: earnRate,
                        pointsPer100: Math.round(earnRate * 100 * 10) / 10,
                        redemptionValuePerPoint: Number(prog.redemptionValuePerPoint ?? 0),
                        minRedeemPoints: prog.minRedeemPoints,
                        maxRedeemPercent: Number(prog.maxRedeemPercent ?? 0),
                        pointsValidityDays: prog.pointsValidityDays,
                        stampCard: cfg.stampCard,
                        rewards: cfg.rewards,
                        coupons: cfg.coupons,
                        tiers: cfg.tiers,
                        userPoints,
                        userStamps,
                    };
                }
            }
            catch { }
        }
        return {
            businessId: targetBizId || '',
            branchId: branch?.id || '',
            businessName: branch?.business?.name || hotelProperty?.name || branch?.name || '',
            category: branch?.business?.category || (hotelProperty ? 'HOTEL' : 'BUSINESS'),
            phone: branch?.phone || '',
            address: addressParts.join(', '),
            latitude: branch?.latitude ? Number(branch.latitude) : (hotelProperty?.latitude ? Number(hotelProperty.latitude) : null),
            longitude: branch?.longitude ? Number(branch.longitude) : (hotelProperty?.longitude ? Number(hotelProperty.longitude) : null),
            openingHours: openingHoursText,
            tagline: typeof meta.tagline === 'string' ? meta.tagline.trim() : '',
            about: (typeof meta.description === 'string' && meta.description.trim())
                ? meta.description.trim()
                : (hotelProperty?.description ||
                    hotelProperty?.storefrontProfile?.description ||
                    (typeof meta.tagline === 'string' ? meta.tagline : '')),
            heroMedia,
            highlightImages,
            facilities: Array.from(facilitySet),
            policies: {
                sectionTitle: (typeof meta.policySectionTitle === 'string' && meta.policySectionTitle.trim()) ? meta.policySectionTitle.trim() : '',
                secondaryLabel: (typeof meta.policySecondaryLabel === 'string' && meta.policySecondaryLabel.trim()) ? meta.policySecondaryLabel.trim() : '',
                cancellationLabel: (typeof meta.policyCancellationLabel === 'string' && meta.policyCancellationLabel.trim()) ? meta.policyCancellationLabel.trim() : '',
                checkInTime: isHotelCategory
                    ? ((typeof meta.checkInTime === 'string' && meta.checkInTime.trim()) ? meta.checkInTime.trim() : (hotelProperty?.checkInTime || '14:00'))
                    : '',
                checkOutTime: isHotelCategory
                    ? ((typeof meta.checkOutTime === 'string' && meta.checkOutTime.trim()) ? meta.checkOutTime.trim() : (hotelProperty?.checkOutTime || '11:00'))
                    : '',
                houseRules: (typeof meta.houseRules === 'string' && meta.houseRules.trim()) ? meta.houseRules.trim() : (hotelProperty?.houseRules || ''),
                cancellationPolicy: cancellationPolicyText,
                idRequirement: idRequirementText,
                freeCancellationHours: cancellation.freeUntilHours ?? null,
                localIdAllowed: idReq.localIdAllowed ?? null,
                freeChildAgeMax: childPolicy.freeAgeMax ?? null,
                customPolicies: Array.isArray(meta.policies) ? meta.policies : [],
            },
            vibe,
            loyalty,
            roomTypesCount: Array.isArray(hotelProperty?.roomTypes) ? hotelProperty.roomTypes.length : 0,
        };
    }
};
exports.CustomerService = CustomerService;
exports.CustomerService = CustomerService = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, redis_cache_service_1.RedisCacheService, push_notification_service_1.PushNotificationService])
], CustomerService);
//# sourceMappingURL=customer.service.js.map