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
exports.TenancyService = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const prisma_service_1 = require("../../database/prisma.service");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
let TenancyService = class TenancyService {
    prisma;
    tenantPrisma;
    constructor(prisma, tenantPrisma) {
        this.prisma = prisma;
        this.tenantPrisma = tenantPrisma;
    }
    listMemberships(userId) {
        return this.prisma.membership.findMany({
            where: { userId, isActive: true, deletedAt: null, business: { deletedAt: null } },
            select: {
                id: true,
                role: true,
                business: { select: { id: true, name: true, slug: true, category: true, status: true } },
            },
            orderBy: { createdAt: 'asc' },
        });
    }
    currentTenant(principal) {
        if (!principal.businessId) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'The current session is not associated with a business', common_1.HttpStatus.FORBIDDEN);
        }
        const businessId = principal.businessId;
        return this.tenantPrisma.forTenant(businessId, (transaction) => transaction.business.findUniqueOrThrow({
            where: { id: businessId },
            select: { id: true, name: true, slug: true, category: true, status: true, timezone: true, currency: true },
        }));
    }
    updateCurrentTenant(principal, name) {
        if (!principal.businessId) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.TENANT_MEMBERSHIP_REQUIRED, 'The current session is not associated with a business', common_1.HttpStatus.FORBIDDEN);
        }
        const businessId = principal.businessId;
        const trimmedName = name.trim();
        return this.tenantPrisma.forTenant(businessId, (transaction) => transaction.business.update({
            where: { id: businessId },
            data: { name: trimmedName },
            select: { id: true, name: true, slug: true, category: true, status: true, timezone: true, currency: true },
        }));
    }
    async listStaff(businessId) {
        const members = await this.prisma.membership.findMany({
            where: { businessId, deletedAt: null },
            include: {
                user: { select: { id: true, name: true, email: true, phone: true } },
            },
            orderBy: { createdAt: 'asc' },
        });
        const invites = await this.prisma.staffInvite.findMany({
            where: { businessId, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: 'desc' },
        });
        return {
            members: members.map((m) => ({
                id: m.id,
                userId: m.userId,
                name: m.user.name,
                email: m.user.email,
                phone: m.user.phone,
                role: m.role,
                isActive: m.isActive,
                createdAt: m.createdAt,
            })),
            invites: invites.map((inv) => ({
                id: inv.id,
                email: inv.email,
                phone: inv.phone,
                role: inv.role,
                status: 'PENDING',
                expiresAt: inv.expiresAt,
                createdAt: inv.createdAt,
            })),
        };
    }
    async inviteStaff(businessId, invitedById, data) {
        let user = await this.prisma.user.findFirst({
            where: { email: data.email.toLowerCase().trim() },
        });
        if (!user) {
            user = await this.prisma.user.create({
                data: {
                    id: (0, uuid_1.v7)(),
                    email: data.email.toLowerCase().trim(),
                    phone: data.phone || null,
                    name: data.name.trim(),
                },
            });
        }
        const membership = await this.prisma.membership.upsert({
            where: {
                businessId_userId: {
                    businessId,
                    userId: user.id,
                },
            },
            create: {
                id: (0, uuid_1.v7)(),
                businessId,
                userId: user.id,
                role: data.role,
                isActive: true,
            },
            update: {
                role: data.role,
                isActive: true,
                deletedAt: null,
            },
            include: {
                user: { select: { id: true, name: true, email: true, phone: true } },
            },
        });
        return {
            id: membership.id,
            userId: membership.userId,
            name: membership.user.name,
            email: membership.user.email,
            phone: membership.user.phone,
            role: membership.role,
            isActive: membership.isActive,
        };
    }
    async removeStaff(businessId, membershipId) {
        const result = await this.prisma.membership.updateMany({
            where: { id: membershipId, businessId },
            data: { isActive: false, deletedAt: new Date() },
        });
        if (result.count === 0) {
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, 'Staff membership not found', common_1.HttpStatus.NOT_FOUND);
        }
        return { success: true };
    }
    async getModules(businessId) {
        const settings = await this.prisma.moduleSetting.findMany({
            where: { businessId },
        });
        const map = {
            restaurant: true,
            hotel: true,
            retail: true,
            pharmacy: true,
            clinic: false,
        };
        for (const s of settings) {
            map[s.moduleKey] = s.enabled;
        }
        return map;
    }
    async toggleModule(businessId, moduleKey, enabled) {
        await this.prisma.moduleSetting.upsert({
            where: {
                businessId_moduleKey: {
                    businessId,
                    moduleKey,
                },
            },
            create: {
                id: (0, uuid_1.v7)(),
                businessId,
                moduleKey,
                enabled,
            },
            update: {
                enabled,
            },
        });
        return { moduleKey, enabled };
    }
    async getAuditLogs(businessId, limit = 50) {
        return this.prisma.auditLog.findMany({
            where: { businessId },
            orderBy: { createdAt: 'desc' },
            take: limit,
        });
    }
};
exports.TenancyService = TenancyService;
exports.TenancyService = TenancyService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        tenant_prisma_service_1.TenantPrismaService])
], TenancyService);
//# sourceMappingURL=tenancy.service.js.map