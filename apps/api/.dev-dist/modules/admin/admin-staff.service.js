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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminStaffService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const node_crypto_1 = require("node:crypto");
const argon2 = __importStar(require("argon2"));
const prisma_service_1 = require("../../database/prisma.service");
const permissions_1 = require("../../common/auth/permissions");
const userFields = {
    id: true,
    name: true,
    email: true,
    phone: true,
    isActive: true,
    platformRole: true,
};
const include = {
    user: { select: userFields },
    business: { select: { id: true, name: true, status: true } },
};
const descriptions = {
    OWNER: "Business ownership. Managed separately from staff assignments.",
    ADMIN: "Full business administration, settings, and operations.",
    MANAGER: "Operations, inventory, billing, and reports.",
    CASHIER: "Orders, checkout, billing discounts, and catalogue access.",
    KITCHEN: "Read and update orders.",
    STAFF: "Read orders, billing, and catalogue.",
};
let AdminStaffService = class AdminStaffService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(query) {
        const { page = 1, limit = 20 } = query;
        const search = query.search?.trim();
        const where = {
            deletedAt: null,
            user: { deletedAt: null },
            business: { deletedAt: null },
            ...(query.businessId ? { businessId: query.businessId } : {}),
            ...(query.role ? { role: query.role } : {}),
            ...(query.status ? { isActive: query.status === "ACTIVE" } : {}),
            ...(search
                ? {
                    OR: [
                        { user: { name: { contains: search, mode: "insensitive" } } },
                        { user: { email: { contains: search, mode: "insensitive" } } },
                        { user: { phone: { contains: search, mode: "insensitive" } } },
                        { business: { name: { contains: search, mode: "insensitive" } } },
                    ],
                }
                : {}),
        };
        const [items, total, active, businesses] = await Promise.all([
            this.prisma.membership.findMany({
                where,
                include,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.membership.count({ where }),
            this.prisma.membership.count({
                where: { AND: [where, { isActive: true }] },
            }),
            this.prisma.membership.groupBy({ by: ["businessId"], where }),
        ]);
        return {
            items,
            total,
            page,
            limit,
            summary: {
                assignments: total,
                active,
                inactive: total - active,
                businesses: businesses.length,
            },
            roles: this.roles(),
        };
    }
    roles() {
        return Object.values(client_1.MembershipRole).map((id) => ({
            id,
            name: id === "ADMIN"
                ? "Business admin"
                : id.charAt(0) + id.slice(1).toLowerCase(),
            description: descriptions[id],
            editable: id !== "OWNER",
            permissions: [...permissions_1.ROLE_PERMISSIONS[id]],
        }));
    }
    async options(dto) {
        const search = dto.search?.trim();
        const [businesses, users] = await Promise.all([
            this.prisma.business.findMany({
                where: {
                    deletedAt: null,
                    ...(dto.businessSearch
                        ? { name: { contains: dto.businessSearch, mode: "insensitive" } }
                        : {}),
                },
                select: { id: true, name: true, status: true },
                orderBy: { name: "asc" },
                take: 100,
            }),
            search && search.length >= 2
                ? this.prisma.user.findMany({
                    where: {
                        deletedAt: null,
                        isActive: true,
                        OR: [
                            { name: { contains: search, mode: "insensitive" } },
                            { email: { contains: search, mode: "insensitive" } },
                            { phone: { contains: search, mode: "insensitive" } },
                        ],
                    },
                    select: userFields,
                    orderBy: { name: "asc" },
                    take: 30,
                })
                : Promise.resolve([]),
        ]);
        return { businesses, users, roles: this.roles() };
    }
    async detail(id) {
        const membership = await this.prisma.membership.findFirst({
            where: {
                id,
                deletedAt: null,
                user: { deletedAt: null },
                business: { deletedAt: null },
            },
            include,
        });
        if (!membership)
            throw new common_1.NotFoundException("Staff assignment not found");
        const history = await this.prisma.auditLog.findMany({
            where: { entityType: "Membership", entityId: id },
            orderBy: { createdAt: "desc" },
            take: 50,
            select: {
                id: true,
                actorId: true,
                action: true,
                before: true,
                after: true,
                createdAt: true,
            },
        });
        return {
            membership,
            permissions: [...permissions_1.ROLE_PERMISSIONS[membership.role]],
            history,
        };
    }
    async create(actorId, dto) {
        // Hash outside the transaction. Existing accounts never have credentials overwritten.
        const passwordHash = dto.mode === "NEW"
            ? await argon2.hash(dto.password, { type: argon2.argon2id })
            : null;
        try {
            return await this.prisma.$transaction(async (tx) => {
                const business = await tx.business.findFirst({
                    where: { id: dto.businessId, deletedAt: null, status: "ACTIVE" },
                });
                if (!business)
                    throw new common_1.BadRequestException("Select an active business to add staff");
                let user;
                if (dto.mode === "NEW") {
                    const email = dto.email.trim().toLowerCase();
                    if (await tx.user.findUnique({
                        where: { email },
                        select: { id: true },
                    }))
                        throw new common_1.ConflictException("This email already has an account. Choose Assign existing account.");
                    user = await tx.user.create({
                        data: {
                            id: (0, node_crypto_1.randomUUID)(),
                            name: dto.name.trim(),
                            email,
                            passwordHash,
                            platformRole: "NONE",
                            isActive: true,
                        },
                        select: userFields,
                    });
                }
                else {
                    user = await tx.user.findFirst({
                        where: { id: dto.userId, deletedAt: null, isActive: true },
                        select: userFields,
                    });
                    if (!user)
                        throw new common_1.BadRequestException("Select an active account");
                }
                const existing = await tx.membership.findUnique({
                    where: {
                        businessId_userId: {
                            businessId: dto.businessId,
                            userId: user.id,
                        },
                    },
                });
                if (existing && !existing.deletedAt)
                    throw new common_1.ConflictException("This account already belongs to this business. Edit its staff assignment instead.");
                if (existing?.role === "OWNER")
                    throw new common_1.ForbiddenException("Business owner assignments cannot be replaced through staff management");
                const data = { role: dto.role, isActive: true, deletedAt: null };
                const membership = existing
                    ? await tx.membership.update({
                        where: { id: existing.id },
                        data,
                        include,
                    })
                    : await tx.membership.create({
                        data: {
                            id: (0, node_crypto_1.randomUUID)(),
                            businessId: dto.businessId,
                            userId: user.id,
                            ...data,
                        },
                        include,
                    });
                await this.revokeSessions(tx, user.id);
                await this.audit(tx, actorId, membership, existing ? "ADMIN_STAFF_RESTORED" : "ADMIN_STAFF_CREATED", existing
                    ? { role: existing.role, isActive: existing.isActive }
                    : null, dto.reason, dto.mode === "NEW");
                return membership;
            }, { isolationLevel: client_1.Prisma.TransactionIsolationLevel.Serializable });
        }
        catch (error) {
            this.translateConflict(error);
        }
    }
    async update(actorId, id, dto) {
        if (dto.role === undefined && dto.isActive === undefined)
            throw new common_1.BadRequestException("Choose a role or assignment status to change");
        try {
            return await this.prisma.$transaction(async (tx) => {
                const current = await tx.membership.findFirst({
                    where: {
                        id,
                        deletedAt: null,
                        user: { deletedAt: null },
                        business: { deletedAt: null },
                    },
                    include,
                });
                if (!current)
                    throw new common_1.NotFoundException("Staff assignment not found");
                if (current.role === "OWNER")
                    throw new common_1.ForbiddenException("Business owners are protected. Use the business ownership workflow.");
                if (dto.isActive === true &&
                    (!current.user.isActive || current.business.status !== "ACTIVE"))
                    throw new common_1.BadRequestException("The account and business must be active before enabling staff access");
                const role = dto.role ?? current.role, isActive = dto.isActive ?? current.isActive;
                if (role === current.role && isActive === current.isActive)
                    return current;
                const membership = await tx.membership.update({
                    where: { id },
                    data: { role, isActive },
                    include,
                });
                await this.revokeSessions(tx, membership.userId);
                await this.audit(tx, actorId, membership, "ADMIN_STAFF_UPDATED", { role: current.role, isActive: current.isActive }, dto.reason);
                return membership;
            }, { isolationLevel: client_1.Prisma.TransactionIsolationLevel.Serializable });
        }
        catch (error) {
            this.translateConflict(error);
        }
    }
    revokeSessions(tx, userId) {
        return tx.authSession.updateMany({
            where: { userId, revokedAt: null },
            data: {
                revokedAt: new Date(),
                revokeReason: "Business staff access changed",
            },
        });
    }
    audit(tx, actorId, member, action, before, reason, accountCreated = false) {
        return tx.auditLog.create({
            data: {
                id: (0, node_crypto_1.randomUUID)(),
                businessId: member.businessId,
                actorId,
                action,
                entityType: "Membership",
                entityId: member.id,
                ...(before ? { before } : {}),
                after: {
                    userId: member.userId,
                    role: member.role,
                    isActive: member.isActive,
                    reason: reason.trim(),
                    accountCreated,
                },
                requestId: (0, node_crypto_1.randomUUID)(),
            },
        });
    }
    translateConflict(error) {
        if (error instanceof client_1.Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2002")
                throw new common_1.ConflictException("This account or business assignment already exists. Refresh and try again.");
            if (error.code === "P2034")
                throw new common_1.ConflictException("Staff access changed in another request. Refresh and retry.");
        }
        throw error;
    }
};
exports.AdminStaffService = AdminStaffService;
exports.AdminStaffService = AdminStaffService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AdminStaffService);
//# sourceMappingURL=admin-staff.service.js.map