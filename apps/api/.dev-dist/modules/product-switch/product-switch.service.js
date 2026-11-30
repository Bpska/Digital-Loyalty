"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductSwitchService = exports.switchCacheKey = exports.SWITCH_CACHE_TTL_SECONDS = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const prisma_service_1 = require("../../database/prisma.service");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const redis_cache_service_1 = require("../../infrastructure/redis/redis-cache.service");
exports.SWITCH_CACHE_TTL_SECONDS = 300;
const switchCacheKey = (productId) => `product:switch:${productId}`;
exports.switchCacheKey = switchCacheKey;
let ProductSwitchService = class ProductSwitchService {
    prisma;
    tenantDb;
    cache;
    constructor(prisma, tenantDb, cache) {
        this.prisma = prisma;
        this.tenantDb = tenantDb;
        this.cache = cache;
    }
    extractMediaAndPrice(item) {
        const primaryVariant = Array.isArray(item.variants) ? item.variants[0] : null;
        const attrs = (primaryVariant?.attributes && typeof primaryVariant.attributes === 'object'
            ? primaryVariant.attributes
            : {});
        const menu = (attrs.menu && typeof attrs.menu === 'object' ? attrs.menu : {});
        const thumbUrl = String(menu.image || menu.imageUrl || menu.photo || '').trim();
        const galleryImages = [];
        if (thumbUrl)
            galleryImages.push(thumbUrl);
        if (Array.isArray(menu.gallery)) {
            for (const g of menu.gallery) {
                const clean = typeof g === 'string' ? g.trim() : '';
                if (clean && !galleryImages.includes(clean))
                    galleryImages.push(clean);
            }
        }
        const priceEntry = Array.isArray(primaryVariant?.prices) ? primaryVariant.prices[0] : null;
        const rawPrice = menu.discountedPrice ??
            priceEntry?.price ??
            menu.sellingPrice ??
            item.mrp ??
            0;
        const rawMrp = item.mrp ?? menu.sellingPrice ?? rawPrice;
        return {
            thumbUrl,
            galleryImages,
            price: Number(rawPrice) || 0,
            mrp: Number(rawMrp) || Number(rawPrice) || 0,
            description: String(menu.description || item.shortName || '').trim(),
            unit: item.baseUnit?.code || item.baseUnit?.name || String(menu.servingSize || 'unit'),
        };
    }
    normalizeBulletList(list, fieldLabel) {
        const cleaned = (Array.isArray(list) ? list : [])
            .map((s) => String(s || '').trim())
            .filter(Boolean);
        if (cleaned.length < 2 || cleaned.length > 5) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, `${fieldLabel} must contain between 2 and 5 items`, common_1.HttpStatus.BAD_REQUEST);
        }
        return cleaned;
    }
    toStringArray(json) {
        if (!Array.isArray(json))
            return [];
        return json.map((v) => String(v || '').trim()).filter(Boolean);
    }
    async getProductSwitch(productId) {
        const cacheKey = (0, exports.switchCacheKey)(productId);
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const item = await this.prisma.item.findFirst({
            where: { id: productId, isActive: true },
            include: {
                business: { select: { id: true, name: true, category: true } },
                category: { select: { id: true, name: true } },
                baseUnit: { select: { id: true, code: true, name: true } },
                variants: {
                    take: 3,
                    include: {
                        prices: {
                            where: { validTo: null, priceList: { isActive: true } },
                            orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
                            take: 3,
                        },
                    },
                },
                switchAlternatives: {
                    orderBy: { sortOrder: 'asc' },
                    include: {
                        alternativeProduct: {
                            include: {
                                baseUnit: { select: { id: true, code: true, name: true } },
                                variants: {
                                    take: 1,
                                    include: {
                                        prices: {
                                            where: { validTo: null, priceList: { isActive: true } },
                                            orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
                                            take: 1,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!item) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', common_1.HttpStatus.NOT_FOUND);
        }
        const media = this.extractMediaAndPrice(item);
        const live = Boolean(item.isSwitchEligible && item.switchApproved);
        const switchStory = live
            ? {
                headline: item.switchHeadline || '',
                cons: this.toStringArray(item.switchCons),
                pros: this.toStringArray(item.switchPros),
            }
            : null;
        const alternatives = live
            ? item.switchAlternatives
                .map((rel) => rel.alternativeProduct)
                .filter((alt) => Boolean(alt && alt.isActive))
                .map((alt) => {
                const altMedia = this.extractMediaAndPrice(alt);
                return {
                    id: alt.id,
                    name: alt.name,
                    thumbUrl: altMedia.thumbUrl,
                    price: altMedia.price,
                    mrp: altMedia.mrp,
                    unit: altMedia.unit,
                };
            })
            : [];
        const payload = {
            product: {
                id: item.id,
                businessId: item.businessId,
                businessName: item.business?.name || '',
                categoryId: item.categoryId,
                categoryName: item.category?.name || 'Menu',
                name: item.name,
                description: media.description,
                thumbUrl: media.thumbUrl,
                galleryImages: media.galleryImages,
                price: media.price,
                mrp: media.mrp,
                unit: media.unit,
            },
            switchStory,
            alternatives,
        };
        await this.cache.set(cacheKey, payload, exports.SWITCH_CACHE_TTL_SECONDS);
        return payload;
    }
    async getCategorySwitchItems(categoryId, page = 1, pageSize = 20) {
        const safePage = Math.max(1, page);
        const safeSize = Math.min(50, Math.max(1, pageSize));
        const where = {
            isActive: true,
            isSwitchEligible: true,
            switchApproved: true,
            ...(categoryId && categoryId.toLowerCase() !== 'all' ? { categoryId } : {}),
        };
        const [total, rows] = await Promise.all([
            this.prisma.item.count({ where }),
            this.prisma.item.findMany({
                where,
                include: {
                    business: { select: { id: true, name: true, category: true } },
                    category: { select: { id: true, name: true } },
                    baseUnit: { select: { id: true, code: true, name: true } },
                    variants: {
                        take: 1,
                        include: {
                            prices: {
                                where: { validTo: null, priceList: { isActive: true } },
                                orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
                                take: 1,
                            },
                        },
                    },
                },
                orderBy: [{ switchUpdatedAt: 'desc' }, { name: 'asc' }],
                skip: (safePage - 1) * safeSize,
                take: safeSize,
            }),
        ]);
        const items = rows.map((row) => {
            const media = this.extractMediaAndPrice(row);
            return {
                id: row.id,
                businessId: row.businessId,
                businessName: row.business?.name || '',
                categoryId: row.categoryId,
                categoryName: row.category?.name || 'Menu',
                name: row.name,
                thumbUrl: media.thumbUrl,
                price: media.price,
                mrp: media.mrp,
                unit: media.unit,
                switchHeadline: row.switchHeadline || '',
            };
        });
        return {
            items,
            page: safePage,
            pageSize: safeSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / safeSize)),
        };
    }
    async updateProductSwitch(businessId, actorId, requestId, productId, dto) {
        const enabled = Boolean(dto.enabled);
        const headline = enabled ? String(dto.headline || '').trim() : null;
        let cons = null;
        let pros = null;
        const altIds = [...new Set((dto.alternativeProductIds || []).filter(Boolean))];
        if (enabled) {
            if (!headline || headline.length > 120) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Switch headline is required and must be at most 120 characters', common_1.HttpStatus.BAD_REQUEST);
            }
            cons = this.normalizeBulletList(dto.cons, 'What it has today (cons)');
            pros = this.normalizeBulletList(dto.pros, 'Why switch (pros)');
            if (altIds.includes(productId)) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'A product cannot list itself as a Switch alternative', common_1.HttpStatus.BAD_REQUEST);
            }
            if (altIds.length > 15) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Maximum 15 alternative products are allowed', common_1.HttpStatus.BAD_REQUEST);
            }
        }
        const result = await this.tenantDb.forTenant(businessId, async (tx) => {
            const item = await tx.item.findFirst({
                where: { id: productId, businessId },
                include: { business: { select: { switchAutoApprove: true } } },
            });
            if (!item) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', common_1.HttpStatus.NOT_FOUND);
            }
            if (enabled && altIds.length > 0) {
                const validAlts = await tx.item.findMany({
                    where: { id: { in: altIds }, businessId },
                    select: { id: true },
                });
                if (validAlts.length !== altIds.length) {
                    throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'All alternative products must belong to your business', common_1.HttpStatus.BAD_REQUEST);
                }
            }
            const autoApproved = Boolean(item.business?.switchAutoApprove);
            const nextApproved = enabled ? autoApproved : false;
            const now = new Date();
            const updated = await tx.item.update({
                where: { id: productId },
                data: {
                    isSwitchEligible: enabled,
                    switchApproved: nextApproved,
                    switchRejectionReason: null,
                    switchUpdatedBy: actorId,
                    switchUpdatedAt: now,
                    ...(enabled
                        ? {
                            switchHeadline: headline,
                            switchCons: cons,
                            switchPros: pros,
                        }
                        : {}),
                },
            });
            await tx.productSwitchAlternative.deleteMany({ where: { productId } });
            if (enabled && altIds.length > 0) {
                await tx.productSwitchAlternative.createMany({
                    data: altIds.map((altId, index) => ({
                        productId,
                        alternativeProductId: altId,
                        sortOrder: index,
                    })),
                });
            }
            await tx.auditLog.create({
                data: {
                    id: (0, node_crypto_1.randomUUID)(),
                    businessId,
                    actorId,
                    action: 'PRODUCT_SWITCH_UPDATED',
                    entityType: 'Item',
                    entityId: productId,
                    before: {
                        isSwitchEligible: item.isSwitchEligible,
                        switchApproved: item.switchApproved,
                        switchHeadline: item.switchHeadline,
                    },
                    after: {
                        isSwitchEligible: updated.isSwitchEligible,
                        switchApproved: updated.switchApproved,
                        switchHeadline: updated.switchHeadline,
                        alternativeCount: enabled ? altIds.length : 0,
                    },
                    requestId: requestId || (0, node_crypto_1.randomUUID)(),
                },
            });
            return {
                productId: updated.id,
                enabled: updated.isSwitchEligible,
                approved: updated.switchApproved,
                autoApproved,
                status: !updated.isSwitchEligible ? 'OFF' : updated.switchApproved ? 'LIVE' : 'IN_REVIEW',
                switchStory: enabled ? { headline, cons, pros } : null,
                alternativeProductIds: enabled ? altIds : [],
            };
        });
        await this.cache.del((0, exports.switchCacheKey)(productId));
        return result;
    }
    async bulkSwitchTemplate(businessId, actorId, requestId, dto) {
        const headline = dto.headline.trim();
        const cons = this.normalizeBulletList(dto.cons, 'What it has today (cons)');
        const pros = this.normalizeBulletList(dto.pros, 'Why switch (pros)');
        const uniqueIds = [...new Set(dto.productIds)];
        const updatedIds = await this.tenantDb.forTenant(businessId, async (tx) => {
            const items = await tx.item.findMany({
                where: { id: { in: uniqueIds }, businessId },
                select: { id: true },
            });
            if (items.length !== uniqueIds.length) {
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'One or more selected products do not belong to your business', common_1.HttpStatus.BAD_REQUEST);
            }
            const now = new Date();
            await tx.item.updateMany({
                where: { id: { in: uniqueIds }, businessId },
                data: {
                    isSwitchEligible: true,
                    switchHeadline: headline,
                    switchCons: cons,
                    switchPros: pros,
                    // Per-product alternatives must still be configured individually before approval
                    switchApproved: false,
                    switchRejectionReason: null,
                    switchUpdatedBy: actorId,
                    switchUpdatedAt: now,
                },
            });
            await tx.auditLog.create({
                data: {
                    id: (0, node_crypto_1.randomUUID)(),
                    businessId,
                    actorId,
                    action: 'PRODUCT_SWITCH_BULK_TEMPLATE',
                    entityType: 'Item',
                    entityId: uniqueIds[0] ?? null,
                    after: { productIds: uniqueIds, headline, count: uniqueIds.length },
                    requestId: requestId || (0, node_crypto_1.randomUUID)(),
                },
            });
            return uniqueIds;
        });
        await Promise.all(updatedIds.map((id) => this.cache.del((0, exports.switchCacheKey)(id))));
        return {
            updatedCount: updatedIds.length,
            productIds: updatedIds,
            switchApproved: false,
        };
    }
    async listPending() {
        const rows = await this.prisma.item.findMany({
            where: { isSwitchEligible: true, switchApproved: false, isActive: true },
            include: {
                business: { select: { id: true, name: true, category: true, switchAutoApprove: true } },
                category: { select: { id: true, name: true } },
                baseUnit: { select: { id: true, code: true, name: true } },
                variants: {
                    take: 1,
                    include: {
                        prices: {
                            where: { validTo: null, priceList: { isActive: true } },
                            orderBy: [{ validFrom: 'desc' }, { id: 'asc' }],
                            take: 1,
                        },
                    },
                },
                switchAlternatives: {
                    orderBy: { sortOrder: 'asc' },
                    include: {
                        alternativeProduct: {
                            include: {
                                baseUnit: { select: { id: true, code: true, name: true } },
                                variants: { take: 1, include: { prices: { take: 1 } } },
                            },
                        },
                    },
                },
            },
            orderBy: [{ switchUpdatedAt: 'desc' }, { updatedAt: 'desc' }],
            take: 100,
        });
        return rows.map((row) => {
            const media = this.extractMediaAndPrice(row);
            return {
                id: row.id,
                name: row.name,
                thumbUrl: media.thumbUrl,
                price: media.price,
                mrp: media.mrp,
                unit: media.unit,
                business: {
                    id: row.business.id,
                    name: row.business.name,
                    vertical: row.business.category || 'GENERAL',
                    switchAutoApprove: row.business.switchAutoApprove,
                },
                categoryName: row.category?.name || 'Menu',
                headline: row.switchHeadline || '',
                cons: this.toStringArray(row.switchCons),
                pros: this.toStringArray(row.switchPros),
                submittedAt: (row.switchUpdatedAt || row.updatedAt).toISOString(),
                alternatives: row.switchAlternatives.map((rel) => {
                    const alt = rel.alternativeProduct;
                    const altMedia = this.extractMediaAndPrice(alt);
                    return {
                        id: alt.id,
                        name: alt.name,
                        thumbUrl: altMedia.thumbUrl,
                        price: altMedia.price,
                        mrp: altMedia.mrp,
                        unit: altMedia.unit,
                    };
                }),
            };
        });
    }
    async approve(actorId, requestId, productId) {
        const existing = await this.prisma.item.findUnique({ where: { id: productId } });
        if (!existing) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', common_1.HttpStatus.NOT_FOUND);
        }
        const updated = await this.prisma.item.update({
            where: { id: productId },
            data: {
                isSwitchEligible: true,
                switchApproved: true,
                switchRejectionReason: null,
                switchUpdatedBy: actorId,
                switchUpdatedAt: new Date(),
            },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, node_crypto_1.randomUUID)(),
                businessId: existing.businessId,
                actorId,
                action: 'PRODUCT_SWITCH_APPROVED',
                entityType: 'Item',
                entityId: productId,
                requestId: requestId || (0, node_crypto_1.randomUUID)(),
            },
        });
        await this.cache.del((0, exports.switchCacheKey)(productId));
        return { id: updated.id, approved: true };
    }
    async reject(actorId, requestId, productId, reason) {
        const existing = await this.prisma.item.findUnique({ where: { id: productId } });
        if (!existing) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Product not found', common_1.HttpStatus.NOT_FOUND);
        }
        const cleanReason = reason?.trim() || 'Rejected by moderator';
        const updated = await this.prisma.item.update({
            where: { id: productId },
            data: {
                isSwitchEligible: false,
                switchApproved: false,
                switchRejectionReason: cleanReason,
                switchUpdatedBy: actorId,
                switchUpdatedAt: new Date(),
            },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, node_crypto_1.randomUUID)(),
                businessId: existing.businessId,
                actorId,
                action: 'PRODUCT_SWITCH_REJECTED',
                entityType: 'Item',
                entityId: productId,
                after: { reason: cleanReason },
                requestId: requestId || (0, node_crypto_1.randomUUID)(),
            },
        });
        await this.cache.del((0, exports.switchCacheKey)(productId));
        return { id: updated.id, approved: false, reason: cleanReason };
    }
    async toggleBusinessAutoApprove(actorId, requestId, businessId, enabled) {
        const existing = await this.prisma.business.findUnique({ where: { id: businessId } });
        if (!existing) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Business not found', common_1.HttpStatus.NOT_FOUND);
        }
        const updated = await this.prisma.business.update({
            where: { id: businessId },
            data: { switchAutoApprove: enabled },
            select: { id: true, name: true, switchAutoApprove: true },
        });
        await this.prisma.auditLog.create({
            data: {
                id: (0, node_crypto_1.randomUUID)(),
                businessId,
                actorId,
                action: 'BUSINESS_SWITCH_AUTO_APPROVE_UPDATED',
                entityType: 'Business',
                entityId: businessId,
                before: { switchAutoApprove: existing.switchAutoApprove },
                after: { switchAutoApprove: updated.switchAutoApprove },
                requestId: requestId || (0, node_crypto_1.randomUUID)(),
            },
        });
        return updated;
    }
};
exports.ProductSwitchService = ProductSwitchService;
exports.ProductSwitchService = ProductSwitchService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        tenant_prisma_service_1.TenantPrismaService,
        redis_cache_service_1.RedisCacheService])
], ProductSwitchService);
//# sourceMappingURL=product-switch.service.js.map