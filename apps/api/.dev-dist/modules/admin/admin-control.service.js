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
exports.AdminControlService = exports.callAction = exports.revokeAction = exports.keyAction = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../../database/prisma.service");
const health_service_1 = require("../health/health.service");
exports.keyAction = 'ADMIN_AGENT_KEY_CREATED';
exports.revokeAction = 'ADMIN_AGENT_KEY_REVOKED';
exports.callAction = 'ADMIN_AGENT_CALL';
const object = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
let AdminControlService = class AdminControlService {
    prisma;
    health;
    constructor(prisma, health) {
        this.prisma = prisma;
        this.health = health;
    }
    async overview() {
        const [health, agents, adminCount, sessionCount] = await Promise.all([
            this.health.readiness(),
            this.agents(),
            this.prisma.user.count({
                where: { platformRole: 'SUPER_ADMIN', isActive: true, deletedAt: null },
            }),
            this.prisma.authSession.count({
                where: {
                    revokedAt: null,
                    expiresAt: { gt: new Date() },
                    user: {
                        platformRole: 'SUPER_ADMIN',
                        isActive: true,
                        deletedAt: null,
                    },
                },
            }),
        ]);
        return {
            health,
            checkedAt: new Date().toISOString(),
            uptimeSeconds: Math.floor(process.uptime()),
            adminCount,
            sessionCount,
            mcp: {
                endpoint: '/api/v1/mcp',
                transport: 'Streamable HTTP / stdio bridge',
                enabledAgents: agents.items.filter((a) => a.status === 'active').length,
                lastActivityAt: agents.activity[0]?.createdAt || null,
            },
        };
    }
    async access(search = '') {
        return {
            roles: [
                {
                    id: 'SUPER_ADMIN',
                    name: 'Super administrator',
                    description: 'All master panel modules, role management and agent credentials.',
                },
                {
                    id: 'SUPPORT',
                    name: 'Support',
                    description: 'Account identity only. No access to the master panel.',
                },
                {
                    id: 'NONE',
                    name: 'Standard account',
                    description: 'Customer and assigned business permissions. No platform administration.',
                },
            ],
            items: await this.prisma.user.findMany({
                where: {
                    deletedAt: null,
                    ...(search.trim()
                        ? {
                            OR: [
                                {
                                    name: {
                                        contains: search.trim(),
                                        mode: 'insensitive',
                                    },
                                },
                                {
                                    email: {
                                        contains: search.trim(),
                                        mode: 'insensitive',
                                    },
                                },
                            ],
                        }
                        : {
                            platformRole: {
                                in: [client_1.PlatformRole.SUPER_ADMIN, client_1.PlatformRole.SUPPORT],
                            },
                        }),
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    platformRole: true,
                    isActive: true,
                    createdAt: true,
                },
                orderBy: { createdAt: 'desc' },
                take: 100,
            }),
        };
    }
    async updateAccess(actorId, userId, dto) {
        if (actorId === userId &&
            (dto.role !== 'SUPER_ADMIN' || dto.isActive === false))
            throw new common_1.ForbiddenException('You cannot remove your own administrator access');
        return this.prisma.$transaction(async (tx) => {
            const user = await tx.user.findFirst({
                where: { id: userId, deletedAt: null },
            });
            if (!user)
                throw new common_1.NotFoundException('Account not found');
            if (user.platformRole === 'SUPER_ADMIN' &&
                user.isActive &&
                (dto.role !== 'SUPER_ADMIN' || dto.isActive === false)) {
                const count = await tx.user.count({
                    where: {
                        platformRole: 'SUPER_ADMIN',
                        isActive: true,
                        deletedAt: null,
                    },
                });
                if (count <= 1)
                    throw new common_1.ForbiddenException('The last active super administrator must be retained');
            }
            const isActive = dto.isActive ?? user.isActive;
            const updated = await tx.user.update({
                where: { id: userId },
                data: { platformRole: dto.role, isActive },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    platformRole: true,
                    isActive: true,
                },
            });
            if (user.platformRole !== dto.role || !isActive)
                await tx.authSession.updateMany({
                    where: { userId, revokedAt: null },
                    data: {
                        revokedAt: new Date(),
                        revokeReason: 'Administrator access changed',
                    },
                });
            await tx.auditLog.create({
                data: {
                    id: (0, node_crypto_1.randomUUID)(),
                    actorId,
                    action: 'ADMIN_ACCESS_UPDATED',
                    entityType: 'User',
                    entityId: userId,
                    before: { role: user.platformRole, isActive: user.isActive },
                    after: { role: dto.role, isActive, reason: dto.reason },
                    requestId: (0, node_crypto_1.randomUUID)(),
                },
            });
            return updated;
        }, { isolationLevel: client_1.Prisma.TransactionIsolationLevel.Serializable });
    }
    async updateStatus(actorId, userId, isActive, reason) {
        if (typeof isActive !== 'boolean' || reason.trim().length < 5)
            throw new common_1.BadRequestException('A valid account status and reason are required');
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { platformRole: true },
        });
        if (!user)
            throw new common_1.NotFoundException('Account not found');
        return this.updateAccess(actorId, userId, {
            role: user.platformRole,
            isActive,
            reason,
        });
    }
    async createAgent(actorId, dto) {
        const id = (0, node_crypto_1.randomUUID)();
        const secret = (0, node_crypto_1.randomBytes)(32).toString('base64url');
        const token = `hl_agent_${id}.${secret}`;
        const expiresAt = new Date(Date.now() + dto.expiresInDays * 86400000).toISOString();
        await this.prisma.auditLog.create({
            data: {
                id,
                actorId,
                action: exports.keyAction,
                entityType: 'AgentCredential',
                entityId: id,
                requestId: (0, node_crypto_1.randomUUID)(),
                after: {
                    name: dto.name.trim(),
                    scopes: dto.scopes,
                    expiresAt,
                    tokenHash: (0, node_crypto_1.createHash)('sha256').update(token).digest('hex'),
                },
            },
        });
        return { id, token, name: dto.name.trim(), scopes: dto.scopes, expiresAt };
    }
    async agents() {
        const [keys, activity] = await Promise.all([
            this.prisma.auditLog.findMany({
                where: { action: exports.keyAction },
                orderBy: { createdAt: 'desc' },
                take: 200,
            }),
            this.prisma.auditLog.findMany({
                where: { action: exports.callAction },
                orderBy: { createdAt: 'desc' },
                take: 30,
            }),
        ]);
        const ids = keys.map((key) => key.id);
        const [revoked, lastUsed, owners] = await Promise.all([
            this.prisma.auditLog.findMany({
                where: { action: exports.revokeAction, entityId: { in: ids } },
                select: { entityId: true },
            }),
            this.prisma.auditLog.groupBy({
                by: ['entityId'],
                where: { action: exports.callAction, entityId: { in: ids } },
                _max: { createdAt: true },
            }),
            this.prisma.user.findMany({
                where: {
                    id: { in: keys.flatMap((key) => (key.actorId ? [key.actorId] : [])) },
                    platformRole: 'SUPER_ADMIN',
                    isActive: true,
                    deletedAt: null,
                },
                select: { id: true },
            }),
        ]);
        const revokedIds = new Set(revoked.map((key) => key.entityId));
        return {
            items: keys.map((key) => {
                const data = object(key.after);
                return {
                    id: key.id,
                    name: data.name,
                    scopes: data.scopes,
                    expiresAt: data.expiresAt,
                    createdAt: key.createdAt,
                    lastUsedAt: lastUsed.find((item) => item.entityId === key.id)?._max.createdAt ||
                        null,
                    status: revokedIds.has(key.id)
                        ? 'revoked'
                        : !owners.some((owner) => owner.id === key.actorId)
                            ? 'owner disabled'
                            : new Date(data.expiresAt).getTime() <= Date.now()
                                ? 'expired'
                                : 'active',
                };
            }),
            activity: activity.map((item) => ({
                id: item.id,
                agentId: item.entityId,
                createdAt: item.createdAt,
                ...object(item.after),
            })),
        };
    }
    async revokeAgent(actorId, id, reason) {
        if (!(await this.prisma.auditLog.findFirst({
            where: { id, action: exports.keyAction },
        })))
            throw new common_1.NotFoundException('Agent credential not found');
        await this.prisma.auditLog.create({
            data: {
                id: (0, node_crypto_1.randomUUID)(),
                actorId,
                action: exports.revokeAction,
                entityType: 'AgentCredential',
                entityId: id,
                after: { reason },
                requestId: (0, node_crypto_1.randomUUID)(),
            },
        });
        return { revoked: true };
    }
    async authenticateAgent(token) {
        const match = /^hl_agent_([0-9a-f-]{36})\.[A-Za-z0-9_-]{43}$/.exec(token);
        if (!match)
            throw new common_1.UnauthorizedException('Invalid agent credential');
        const key = await this.prisma.auditLog.findFirst({
            where: { id: match[1], action: exports.keyAction },
        });
        const data = object(key?.after ?? null);
        const actual = (0, node_crypto_1.createHash)('sha256').update(token).digest();
        const expected = Buffer.from(String(data.tokenHash || ''), 'hex');
        if (!key ||
            actual.length !== expected.length ||
            !(0, node_crypto_1.timingSafeEqual)(actual, expected) ||
            !Number.isFinite(new Date(data.expiresAt).getTime()) ||
            new Date(data.expiresAt).getTime() <= Date.now())
            throw new common_1.UnauthorizedException('Agent credential is invalid or expired');
        const [revoked, owner] = await Promise.all([
            this.prisma.auditLog.findFirst({
                where: { action: exports.revokeAction, entityId: key.id },
                select: { id: true },
            }),
            this.prisma.user.findFirst({
                where: {
                    id: key.actorId,
                    platformRole: 'SUPER_ADMIN',
                    isActive: true,
                    deletedAt: null,
                },
                select: { id: true },
            }),
        ]);
        if (revoked || !owner)
            throw new common_1.UnauthorizedException('Agent access has been revoked');
        return {
            id: key.id,
            ownerId: owner.id,
            name: String(data.name),
            scopes: data.scopes,
        };
    }
    async recordCall(agent, method, tool, success) {
        await this.prisma.auditLog.create({
            data: {
                id: (0, node_crypto_1.randomUUID)(),
                actorId: agent.ownerId,
                action: exports.callAction,
                entityType: 'AgentCredential',
                entityId: agent.id,
                after: { method, tool, success },
                requestId: (0, node_crypto_1.randomUUID)(),
            },
        });
    }
};
exports.AdminControlService = AdminControlService;
exports.AdminControlService = AdminControlService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        health_service_1.HealthService])
], AdminControlService);
//# sourceMappingURL=admin-control.service.js.map